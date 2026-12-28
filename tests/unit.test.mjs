// Run: node --test tests/unit.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import L from '../js/lib.js';
import worker, { assertPublicUrl, inspect } from '../server/worker.js';

test('IP validation and public/private split', () => {
  for (const ip of ['8.8.8.8', '1.1.1.1', '2001:4860:4860::8888']) assert.ok(L.isPublicIp(ip), ip);
  for (const ip of ['10.0.0.1', '127.0.0.1', '192.168.1.1', '172.16.0.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '224.0.0.1', '::1', '::', 'fe80::1', 'fd00::1', '::ffff:127.0.0.1', '::ffff:10.0.0.1', '64:ff9b::a00:1', '2002:a00:1::', '2001:db8::1'])
    assert.equal(L.isPublicIp(ip), false, ip);
  for (const s of ['', '256.1.1.1', '1.2.3', 'abc', '8.8.8.8/../x', 'fe80::1%eth0']) assert.equal(L.ipVersion(s), 0, s);
});

test('header parsing takes the last response of a redirect chain', () => {
  const p = L.parseHeaders('HTTP/2 301\nlocation: /x\n\nHTTP/2 200\nContent-Type: text/html\n');
  assert.equal(p.status, 'HTTP/2 200');
  assert.deepEqual(p.headers, [['content-type', 'text/html']]);
});

test('security header states', () => {
  const state = (h, n, https) => L.checkSecurityHeaders(h, https).find((r) => r.name === n).state;
  assert.equal(state([], 'Content-Security-Policy'), 'missing');
  assert.equal(state([['strict-transport-security', 'max-age=60']], 'Strict-Transport-Security'), 'weak');
  assert.equal(state([['strict-transport-security', 'max-age=31536000']], 'Strict-Transport-Security'), 'present');
  assert.equal(state([], 'Strict-Transport-Security', false), 'info');
  assert.equal(state([['content-security-policy', "default-src *"]], 'Content-Security-Policy'), 'weak');
  assert.equal(state([['content-security-policy', "frame-ancestors 'none'"]], 'Framing protection'), 'present');
});

test('base64, JWT, UUID and time', () => {
  assert.equal(L.fromBase64(L.toBase64('héllo ✓')), 'héllo ✓');
  assert.throws(() => L.fromBase64('%%%'));
  assert.throws(() => L.fromBase64('/w=='), /binary/);
  const part = (o) => L.toBase64(JSON.stringify(o), true);
  assert.equal(L.decodeJwt(`${part({ alg: 'HS256' })}.${part({ sub: '1' })}.sig`).payload.sub, '1');
  assert.throws(() => L.decodeJwt('a.b'));
  assert.match(L.uuid({ getRandomValues: (a) => webcrypto.getRandomValues(a) }), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.equal(L.parseTime('0').date.toISOString(), '1970-01-01T00:00:00.000Z');
  assert.equal(L.parseTime('1700000000000').unit, 'milliseconds');
  assert.throws(() => L.parseTime('nonsense'));
});

test('SSRF guard rejects internal targets', async () => {
  const pub = async () => ['93.184.216.34'];
  for (const u of ['file:///etc/passwd', 'ftp://example.com', 'http://localhost', 'http://127.0.0.1', 'http://2130706433', 'http://0x7f.1', 'http://[::1]', 'http://[::ffff:127.0.0.1]', 'http://169.254.169.254/latest', 'http://example.com:8080', 'http://a:b@example.com', 'http://router.local', 'http://db.internal.'])
    await assert.rejects(assertPublicUrl(u, pub), u);
  await assert.rejects(assertPublicUrl('http://evil.example', async () => ['93.184.216.34', '10.0.0.1']));
  await assertPublicUrl('https://example.com', pub);
});

test('redirects are re-validated', async () => {
  const fetcher = async () => new Response(null, { status: 302, headers: { location: 'http://127.0.0.1/' } });
  await assert.rejects(inspect('https://example.com', { fetcher, resolve: async () => ['93.184.216.34'] }), /Private/);
});

test('endpoint enforces origin, method, body and rate limit', async () => {
  const call = (init) => worker.fetch(new Request('https://api.test/', init), { ALLOWED_ORIGINS: 'https://site.test' });
  assert.equal((await call({ method: 'POST', headers: { origin: 'https://evil.test' } })).status, 403);
  const headers = { origin: 'https://site.test' };
  assert.equal((await call({ method: 'GET', headers })).status, 405);
  assert.equal((await call({ method: 'POST', headers, body: 'nope' })).status, 400);
  let last;
  for (let i = 0; i < 25; i++) last = await call({ method: 'POST', headers, body: '{}' });
  assert.equal(last.status, 429);
});

test('assistant validates input and calls the model with a server-side system prompt', async () => {
  let sent;
  const env = { ALLOWED_ORIGINS: 'https://site.test', AI: { run: async (model, input) => { sent = input; return { response: ' Use the JSON Formatter. ' }; } } };
  const call = (body, e = env, ip = 'a') => worker.fetch(new Request('https://api.test/assistant', { method: 'POST', headers: { origin: 'https://site.test', 'cf-connecting-ip': ip }, body: JSON.stringify(body) }), e);
  const ok = await call({ messages: [{ role: 'user', content: 'format json?' }] });
  assert.deepEqual(await ok.json(), { reply: 'Use the JSON Formatter.' });
  assert.equal(sent.messages[0].role, 'system');
  assert.match(sent.messages[0].content, /JSON Formatter/);
  for (const messages of [[], [{ role: 'system', content: 'x' }], [{ role: 'user', content: 'x'.repeat(1001) }], [{ role: 'assistant', content: 'x' }]])
    assert.equal((await call({ messages })).status, 400);
  assert.equal((await call({ messages: [{ role: 'user', content: 'hi' }] }, { ALLOWED_ORIGINS: 'https://site.test' })).status, 503);
});
