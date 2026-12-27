/* Pure logic shared by tools and tests (no DOM access). */
(function (global) {
  'use strict';
  var L = {};

  L.ipVersion = function (s) {
    if (/^((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/.test(s)) return 4;
    if (s.indexOf(':') > -1 && /^[0-9a-f:.]+$/i.test(s)) {
      try { new URL('http://[' + s + ']/'); return 6; } catch (e) {}
    }
    return 0;
  };

  L.isPublicIp = function (s) {
    var v = L.ipVersion(s);
    if (v === 4) {
      var p = s.split('.').map(Number), a = p[0], b = p[1];
      return !(a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b <= 127) ||
        (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && (b === 168 || b === 0)) ||
        (a === 198 && (b === 18 || b === 19 || (b === 51 && p[2] === 100))) || (a === 203 && b === 0 && p[2] === 113));
    }
    if (v === 6) {
      var h = new URL('http://[' + s + ']/').hostname.slice(1, -1);
      // Global unicast is 2000::/3. Exclude documentation and 6to4 (which can wrap private IPv4).
      return /^[23]/.test(h.split(':')[0]) && h.split(':')[0].length === 4 && !/^(2001:db8:|2002:)/.test(h);
    }
    return false;
  };

  L.parseHeaders = function (text) {
    var out = [], status = '';
    String(text).split(/\r?\n/).forEach(function (line) {
      line = line.replace(/^\s*<\s/, '');
      if (/^HTTP\/[\d.]+\s+\d{3}/i.test(line.trim())) { out = []; status = line.trim(); return; }
      var m = /^\s*([!#$%&'*+\-.^_`|~0-9A-Za-z]+):\s?(.*)$/.exec(line);
      if (m) out.push([m[1].toLowerCase(), m[2].trim()]);
    });
    return { status: status, headers: out };
  };

  /* Presence and basic sanity only. Deliberately no score or grade. */
  L.checkSecurityHeaders = function (headers, isHttps) {
    var get = function (n) {
      return headers.filter(function (h) { return h[0] === n; }).map(function (h) { return h[1]; }).join(', ');
    };
    var rows = [];
    var add = function (name, state, value, note) { rows.push({ name: name, state: state, value: value, note: note }); };
    var v = get('strict-transport-security'), age = /max-age\s*=\s*"?(\d+)/i.exec(v);
    if (isHttps === false) add('Strict-Transport-Security', 'info', v, 'Browsers ignore this header over plain HTTP.');
    else if (!v) add('Strict-Transport-Security', 'missing', '', 'Tells browsers to use HTTPS on later visits.');
    else if (!age || Number(age[1]) < 15552000) add('Strict-Transport-Security', 'weak', v, 'max-age is missing or under 180 days.');
    else add('Strict-Transport-Security', 'present', v, 'HTTPS is enforced for the stated period.');

    var csp = get('content-security-policy');
    if (!csp) add('Content-Security-Policy', 'missing', get('content-security-policy-report-only'), 'Restricts where scripts and other content load from. A report-only policy is not enforced.');
    else if (/'unsafe-inline'|'unsafe-eval'|(^|;)\s*(default|script)-src[^;]*\s\*(\s|;|$)/.test(csp)) add('Content-Security-Policy', 'weak', csp, 'Contains a permissive source. Review it; nonces or hashes may offset unsafe-inline.');
    else add('Content-Security-Policy', 'present', csp, 'A policy is set. This check does not prove it is strict.');

    v = get('x-content-type-options');
    add('X-Content-Type-Options', !v ? 'missing' : v.toLowerCase() === 'nosniff' ? 'present' : 'weak', v, 'Should be “nosniff”.');
    v = get('x-frame-options');
    if (/frame-ancestors/i.test(csp)) add('Framing protection', 'present', 'CSP frame-ancestors', 'Controlled by Content-Security-Policy.');
    else add('Framing protection', !v ? 'missing' : /^(deny|sameorigin)$/i.test(v) ? 'present' : 'weak', v, 'X-Frame-Options or CSP frame-ancestors limits clickjacking.');
    v = get('referrer-policy');
    add('Referrer-Policy', !v ? 'missing' : /unsafe-url\s*$/i.test(v) ? 'weak' : 'present', v, 'Limits the address details shared with other sites.');
    v = get('permissions-policy');
    add('Permissions-Policy', v ? 'present' : 'missing', v, 'Restricts browser features such as camera and location.');
    return rows;
  };

  L.toBase64 = function (text, urlSafe) {
    var bytes = new TextEncoder().encode(text), bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    var out = btoa(bin);
    return urlSafe ? out.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : out;
  };
  L.fromBase64 = function (b64) {
    var s = b64.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(s) || s.replace(/=+$/, '').length % 4 === 1) throw new Error('This is not valid Base64.');
    var bin = atob(s);
    var bytes = Uint8Array.from(bin, function (c) { return c.charCodeAt(0); });
    try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
    catch (e) { throw new Error('Decoded data is binary, not UTF-8 text.'); }
  };

  L.decodeJwt = function (token) {
    var parts = token.trim().replace(/^Bearer\s+/i, '').split('.');
    if (parts.length !== 3) throw new Error(parts.length === 5 ? 'This looks like an encrypted token (JWE), which cannot be decoded here.' : 'A JWT has three parts separated by dots.');
    var read = function (p, what) {
      try {
        var o = JSON.parse(L.fromBase64(p));
        if (!o || typeof o !== 'object' || Array.isArray(o)) throw 0;
        return o;
      } catch (e) { throw new Error('The ' + what + ' is not a Base64URL-encoded JSON object.'); }
    };
    return { header: read(parts[0], 'header'), payload: read(parts[1], 'payload'), signed: parts[2].length > 0 };
  };

  L.uuid = function (c) {
    if (c.randomUUID) return c.randomUUID();
    var b = c.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.from(b, function (x) { return x.toString(16).padStart(2, '0'); }).join('');
    return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-');
  };

  L.parseTime = function (input) {
    var s = input.trim(), ms, unit = 'date string';
    if (/^-?\d+(\.\d+)?$/.test(s)) {
      var n = Number(s), a = Math.abs(n);
      if (a < 1e11) { ms = n * 1000; unit = 'seconds'; }
      else if (a < 1e14) { ms = n; unit = 'milliseconds'; }
      else if (a < 1e17) { ms = n / 1000; unit = 'microseconds'; }
      else { ms = n / 1e6; unit = 'nanoseconds'; }
    } else ms = Date.parse(s);
    var d = new Date(ms);
    if (!s || isNaN(d.getTime())) throw new Error('Enter a Unix timestamp or a date such as 2026-03-01T12:00:00Z.');
    return { date: d, unit: unit };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = L;
  else global.FHLib = L;
})(this);
