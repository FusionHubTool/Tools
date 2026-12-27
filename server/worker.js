/*
 * Header inspection endpoint (Cloudflare Worker; also runs under Node 20+ for tests).
 * POST {"url": "https://example.com"} -> {url, status, headers, redirects}
 * SSRF controls: http(s) on default ports only, no credentials, public addresses only
 * (checked by DNS-over-HTTPS on every redirect hop), response bodies never returned.
 */
import lib from '../js/lib.js';

const MAX_REDIRECTS = 5;
const LIMIT = 20; // requests per client per minute, per isolate
const hits = new Map();

export class Refused extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

export async function resolveHost(host) {
  const answers = [];
  for (const type of ['A', 'AAAA']) {
    const res = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(host)}&type=${type}`,
      { headers: { accept: 'application/dns-json' }, signal: AbortSignal.timeout(4000) });
    if (!res.ok) throw new Refused('DNS lookup failed.', 502);
    for (const a of (await res.json()).Answer || []) if (a.type === 1 || a.type === 28) answers.push(a.data);
  }
  return answers;
}

export async function assertPublicUrl(raw, resolve = resolveHost) {
  let url;
  try { url = new URL(raw); } catch { throw new Refused('That is not a valid URL.'); }
  if (!['http:', 'https:'].includes(url.protocol)) throw new Refused('Only http and https are supported.');
  if (url.username || url.password) throw new Refused('URLs with credentials are not allowed.');
  if (url.port) throw new Refused('Only the default ports are allowed.');
  const host = url.hostname.replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (lib.ipVersion(host)) {
    if (!lib.isPublicIp(host)) throw new Refused('Private and reserved addresses cannot be inspected.');
    return url;
  }
  if (!host.includes('.') || /\.(localhost|local|internal|home\.arpa|lan|intranet)$/i.test(host)) throw new Refused('Internal host names cannot be inspected.');
  const addresses = await resolve(host);
  if (!addresses.length) throw new Refused('That host name does not resolve.');
  if (!addresses.every(lib.isPublicIp)) throw new Refused('That host resolves to a private or reserved address.');
  return url;
}

export async function inspect(raw, { fetcher = fetch, resolve = resolveHost } = {}) {
  let url = await assertPublicUrl(raw, resolve);
  const redirects = [];
  const signal = AbortSignal.timeout(10000);
  for (;;) {
    const options = { redirect: 'manual', signal, headers: { 'user-agent': 'FusionHub-HeaderCheck/2.0' } };
    let res = await fetcher(url.href, { ...options, method: 'HEAD' });
    if (res.status === 405 || res.status === 501) res = await fetcher(url.href, { ...options, method: 'GET' });
    res.body?.cancel();
    const location = res.headers.get('location');
    if (res.status >= 300 && res.status < 400 && location) {
      if (redirects.length >= MAX_REDIRECTS) throw new Refused('Too many redirects.', 502);
      redirects.push(url.href);
      url = await assertPublicUrl(new URL(location, url).href, resolve);
      continue;
    }
    return { url: url.href, status: res.status, redirects, headers: [...res.headers].slice(0, 100).map(([k, v]) => [k, v.slice(0, 4000)]) };
  }
}

function limited(key, now = Date.now()) {
  if (hits.size > 5000) hits.clear();
  const list = (hits.get(key) || []).filter((t) => now - t < 60000);
  list.push(now);
  hits.set(key, list);
  return list.length > LIMIT;
}

export default {
  async fetch(request, env = {}) {
    const allowed = (env.ALLOWED_ORIGINS || 'https://fusionhubtool.github.io').split(',').map((s) => s.trim());
    const origin = request.headers.get('origin') || '';
    const headers = { 'content-type': 'application/json', 'cache-control': 'no-store', vary: 'Origin' };
    const reply = (status, body) => new Response(body === null ? null : JSON.stringify(body), { status, headers });
    if (!allowed.includes(origin)) return reply(403, { error: 'This origin is not allowed.' });
    headers['access-control-allow-origin'] = origin;
    if (request.method === 'OPTIONS') {
      Object.assign(headers, { 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type' });
      return reply(204, null);
    }
    if (request.method !== 'POST') return reply(405, { error: 'Use POST.' });
    if (limited(request.headers.get('cf-connecting-ip') || 'local')) return reply(429, { error: 'Too many requests. Wait a minute.' });
    let target;
    try {
      const text = await request.text();
      if (text.length > 4096) return reply(413, { error: 'Request is too large.' });
      target = JSON.parse(text).url;
      if (typeof target !== 'string' || target.length > 2048) throw 0;
    } catch { return reply(400, { error: 'Send JSON with a "url" field.' }); }
    try { return reply(200, await inspect(target)); }
    catch (e) {
      if (e instanceof Refused) return reply(e.status, { error: e.message });
      return reply(502, { error: e.name === 'TimeoutError' ? 'The site took too long to respond.' : 'The site could not be reached.' });
    }
  }
};
