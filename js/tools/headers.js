/* HTTP Header Checker and Security Header Checker. */
(function () {
  'use strict';
  var T = FHT, el = FH.el, L = FHLib, $ = FH.$;
  var security = document.body.dataset.tool === 'security-headers';
  var api = (window.FH_CONFIG || {}).headerApi;
  var labels = { present: ['Present', 'success'], weak: ['Review', 'warning'], missing: ['Missing', 'error'], info: ['Note', ''] };

  function render(status, headers, isHttps, finalUrl) {
    var meta = [finalUrl && ['Final URL', finalUrl], status && ['Status', status]].filter(Boolean);
    var parts = meta.length ? [T.table(meta, 'Response')] : [];
    if (security) {
      var checks = L.checkSecurityHeaders(headers, isHttps);
      parts.push(el('div', { class: 'result' }, T.table(checks.map(function (c) {
        var cell = el('div', {}, [el('span', { class: 'badge badge--' + labels[c.state][1], text: labels[c.state][0] }),
          el('div', { text: c.note }), el('code', { text: c.value })]);
        return [c.name, cell];
      }), 'Security header checks')));
      parts.push(el('p', { class: 'btn-row result' }, T.copyButton(function () {
        return checks.map(function (c) { return c.name + ': ' + labels[c.state][0] + (c.value ? ' — ' + c.value : ''); }).join('\n');
      }, 'Copy results')));
    } else {
      var rows = headers.map(function (h) { return [h[0], h[1]]; });
      parts.push(el('div', { class: 'result' }, T.table(rows, 'Response headers')), T.copyAll(rows));
    }
    T.show.apply(T, parts);
    T.status('success', security ? 'Headers analysed. A present header does not by itself make a site secure.' : headers.length + ' header(s) listed.');
  }

  var paste = $('#paste-form');
  paste.addEventListener('submit', function (e) {
    e.preventDefault();
    T.clear();
    var parsed = L.parseHeaders($('#raw').value);
    if (!parsed.headers.length) return T.status('error', 'No headers found. Paste lines such as “content-type: text/html”.');
    render(parsed.status, parsed.headers);
  });

  var form = $('#url-form');
  if (!api) { form.hidden = true; $('#no-api').hidden = false; return; }
  $('#paste-box').open = false;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var input = $('#url'), value = input.value.trim(), url;
    input.removeAttribute('aria-invalid');
    try {
      url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : 'https://' + value);
      if (!/^https?:$/.test(url.protocol) || url.hostname.indexOf('.') < 0 || url.username) throw 0;
    } catch (err) {
      T.clear(); input.setAttribute('aria-invalid', 'true');
      return T.status('error', 'Enter a public web address, for example https://example.com.');
    }
    T.run(form.querySelector('[type=submit]'), 'Requesting headers…', async function () {
      var d = await T.fetchJson(api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: url.href }) }, 15000);
      if (!Array.isArray(d.headers)) throw new Error('The inspection service returned an unexpected response.');
      render(String(d.status), d.headers, /^https:/.test(d.url), d.url);
    });
  });
})();
