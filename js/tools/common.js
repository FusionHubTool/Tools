/* Helpers for tool pages. */
(function () {
  'use strict';
  var el = FH.el;
  var T = {};
  T.status = function (kind, message) {
    var s = FH.$('#status');
    s.dataset.kind = kind || '';
    s.textContent = message || '';
  };
  T.show = function () {
    var r = FH.$('#result');
    r.replaceChildren.apply(r, arguments);
    r.hidden = false;
  };
  T.clear = function () { T.status(); var r = FH.$('#result'); r.replaceChildren(); r.hidden = true; };
  T.copyButton = function (getText, label) {
    var b = el('button', { type: 'button', class: 'btn btn--ghost btn--sm', text: label || 'Copy' });
    b.onclick = function () { FH.copy(getText(), b); };
    return b;
  };
  // rows: [label, value]. Values are always inserted as text, never HTML.
  T.table = function (rows, caption) {
    var body = el('tbody', {}, rows.map(function (r) {
      return el('tr', {}, [el('th', { scope: 'row', text: r[0] }), el('td', {}, r[1] instanceof Node ? r[1] : document.createTextNode(String(r[1])))]);
    }));
    return el('div', { class: 'table-wrap' }, el('table', {}, [el('caption', { class: 'sr-only', text: caption || 'Results' }), body]));
  };
  T.copyAll = function (rows) {
    return el('p', { class: 'btn-row result' }, T.copyButton(function () {
      return rows.filter(function (r) { return !(r[1] instanceof Node); }).map(function (r) { return r[0] + ': ' + r[1]; }).join('\n');
    }, 'Copy results'));
  };
  T.fetchJson = async function (url, options, timeout) {
    var ctl = new AbortController();
    var timer = setTimeout(function () { ctl.abort(); }, timeout || 8000);
    try {
      var res = await fetch(url, Object.assign({ signal: ctl.signal, referrerPolicy: 'origin', credentials: 'omit' }, options));
      var data = null;
      try { data = await res.json(); } catch (e) {}
      if (!res.ok) throw new Error(res.status === 429 ? 'The service rate limit was reached. Wait a minute and try again.' : (data && data.error) || 'The service returned HTTP ' + res.status + '.');
      if (!data) throw new Error('The service returned an unreadable response.');
      return data;
    } catch (e) {
      if (e.name === 'AbortError') throw new Error('The request timed out. Check your connection and try again.');
      if (e instanceof TypeError) throw new Error('Could not reach the service. You may be offline, or a browser extension may be blocking it.');
      throw e;
    } finally { clearTimeout(timer); }
  };
  // Runs an async action with loading state and error handling.
  T.run = async function (button, loading, action) {
    T.clear();
    button.disabled = true;
    T.status('loading', loading);
    try { await action(); }
    catch (e) { T.status('error', e.message || 'Something went wrong.'); }
    finally { button.disabled = false; }
  };
  window.FHT = T;
})();
