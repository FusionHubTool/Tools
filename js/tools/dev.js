/* Developer tools. Everything here runs locally in the browser. */
(function () {
  'use strict';
  var T = FHT, el = FH.el, L = FHLib, $ = FH.$;
  var tool = document.body.dataset.tool;
  var input = $('#in');

  function output(text, message) {
    T.show(el('pre', { class: 'output', tabindex: '0', text: text }), el('p', { class: 'btn-row result' }, T.copyButton(function () { return text; })));
    T.status('success', message);
  }
  // Wires every [data-action] button to a handler, with shared error handling.
  function actions(map) {
    document.querySelectorAll('[data-action]').forEach(function (b) {
      b.addEventListener('click', async function () {
        T.clear();
        var name = b.dataset.action;
        if (name === 'clear') { document.querySelectorAll('.tool input[type=text],.tool textarea').forEach(function (f) { f.value = ''; }); return; }
        try { await map[name](); } catch (e) { T.status('error', e.message); }
      });
    });
  }
  function need() { if (!input.value) throw new Error('Enter some input first.'); return input.value; }

  var tools = {
    json: function () {
      var parse = function () {
        var s = need();
        try { return JSON.parse(s); } catch (e) { throw new Error('Invalid JSON: ' + e.message); }
      };
      actions({
        format: function () { output(JSON.stringify(parse(), null, 2), 'Valid JSON.'); },
        minify: function () { output(JSON.stringify(parse()), 'Valid JSON.'); },
        validate: function () { parse(); T.status('success', 'Valid JSON.'); }
      });
    },
    base64: function () {
      actions({
        encode: function () { output(L.toBase64(need(), $('#urlsafe').checked), 'Encoded.'); },
        decode: function () { output(L.fromBase64(need()), 'Decoded.'); }
      });
    },
    url: function () {
      actions({
        encode: function () { output(encodeURIComponent(need()), 'Encoded as a URL component.'); },
        decode: function () {
          var s = need(), out;
          try { out = decodeURIComponent(s); } catch (e) { throw new Error('The input contains an invalid % sequence.'); }
          output(out, 'Decoded.');
        }
      });
    },
    uuid: function () {
      actions({
        generate: function () {
          var n = Math.floor(Number($('#count').value));
          if (!(n >= 1 && n <= 100)) throw new Error('Choose a number from 1 to 100.');
          output(Array.from({ length: n }, function () { return L.uuid(crypto); }).join('\n'), n + ' version 4 UUID(s) generated.');
        }
      });
    },
    hash: function () {
      actions({
        hash: async function () {
          if (!window.crypto || !crypto.subtle) throw new Error('Hashing needs HTTPS (or localhost).');
          var data = new TextEncoder().encode(input.value);
          var digest = await crypto.subtle.digest($('#algo').value, data);
          output(Array.from(new Uint8Array(digest), function (b) { return b.toString(16).padStart(2, '0'); }).join(''), $('#algo').value + ' of ' + data.length + ' byte(s).');
        }
      });
    },
    jwt: function () {
      actions({
        decode: function () {
          var t = L.decodeJwt(need());
          var rows = [['Algorithm', t.header.alg || 'Not stated'], ['Signature', t.signed ? 'Present, NOT verified' : 'None (unsigned token)']];
          var expired = false;
          [['iat', 'Issued at'], ['nbf', 'Not before'], ['exp', 'Expires']].forEach(function (c) {
            var v = t.payload[c[0]];
            if (typeof v !== 'number') return;
            var d = new Date(v * 1000);
            if (isNaN(d)) return;
            if (c[0] === 'exp') expired = d < new Date();
            rows.push([c[1], d.toISOString() + (c[0] === 'exp' && expired ? ' (expired)' : '')]);
          });
          var json = JSON.stringify({ header: t.header, payload: t.payload }, null, 2);
          T.show(T.table(rows), el('div', { class: 'result' }, el('pre', { class: 'output', tabindex: '0', text: json })),
            el('p', { class: 'btn-row result' }, T.copyButton(function () { return json; }, 'Copy JSON')));
          T.status('warning', 'Decoded only. The signature was not verified, so do not trust these claims.' + (expired ? ' The token has expired.' : ''));
        }
      });
    },
    timestamp: function () {
      var run = function () {
        var r = L.parseTime(need()), d = r.date;
        var rows = [['Read as', r.unit], ['UTC (ISO 8601)', d.toISOString()], ['Your local time', d.toString()],
          ['Unix seconds', Math.floor(d.getTime() / 1000)], ['Unix milliseconds', d.getTime()]];
        T.show(T.table(rows), T.copyAll(rows));
        T.status('success', 'Converted.');
      };
      actions({ convert: run, now: function () { input.value = String(Math.floor(Date.now() / 1000)); run(); } });
    },
    regex: function () {
      var worker, timer;
      var stop = function () { if (worker) worker.terminate(); worker = null; clearTimeout(timer); };
      actions({
        test: function () {
          stop();
          var pattern = $('#pattern').value;
          if (!pattern) throw new Error('Enter a pattern first.');
          var text = input.value;
          if (text.length > 100000) throw new Error('Test text is limited to 100,000 characters.');
          try { new RegExp(pattern, $('#flags').value); } catch (e) { throw new Error(e.message); }
          // A worker lets a runaway pattern be stopped without freezing the page.
          try { worker = new Worker('../js/tools/regex-worker.js'); }
          catch (e) { throw new Error('The regex tester needs the site to be served over http(s).'); }
          T.status('loading', 'Matching…');
          timer = setTimeout(function () { stop(); T.status('error', 'Stopped after 2 seconds. The pattern may backtrack excessively.'); }, 2000);
          worker.onerror = function () { stop(); T.status('error', 'The regex worker could not start.'); };
          worker.onmessage = function (e) {
            stop();
            var m = e.data.matches;
            if (!m.length) return T.status('warning', 'No matches.');
            var preview = el('pre', { class: 'output', tabindex: '0' }), pos = 0;
            m.forEach(function (x) {
              preview.append(text.slice(pos, x.index), el('mark', { text: x.value }));
              pos = x.index + x.value.length;
            });
            preview.append(text.slice(pos));
            T.show(preview, el('div', { class: 'result' }, T.table(m.slice(0, 100).map(function (x, i) {
              return ['Match ' + (i + 1) + ' at ' + x.index, x.value + (x.groups.length ? '  |  groups: ' + x.groups.map(String).join(', ') : '')];
            }))));
            T.status('success', m.length + (e.data.truncated ? '+' : '') + ' match(es).');
          };
          worker.postMessage({ pattern: pattern, flags: $('#flags').value, text: text });
        }
      });
    }
  };
  tools[tool]();
})();
