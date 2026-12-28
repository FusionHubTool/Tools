/* AI Assistant panel. Talks only to our own endpoint; no third-party widget. */
(function () {
  'use strict';
  var $ = FH.$, el = FH.el;
  var api = (window.FH_CONFIG || {}).assistantApi;
  var panel = $('#assistant');
  if (!panel || !panel.showModal) {
    document.querySelectorAll('[data-assistant-open]').forEach(function (b) { b.hidden = true; });
    return;
  }
  var history = [], busy = false;
  var log = $('#chat-log'), input = $('#chat-input'), form = $('#chat-form');
  $(api ? '#assistant-on' : '#assistant-off').hidden = false;
  if (!api) FH.wireSearch($('#assistant-search'), $('#assistant-search-results'), $('#assistant-search-status'), false);

  function say(who, text) {
    var m = el('p', { class: 'msg msg--' + who }, [el('span', { class: 'sr-only', text: who === 'user' ? 'You: ' : 'Assistant: ' }), text]);
    log.append(m);
    log.scrollTop = log.scrollHeight;
    return m;
  }
  document.querySelectorAll('[data-assistant-open]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (!panel.open) panel.showModal();
      if (api && !log.children.length) say('assistant', 'Hi. Ask me which tool to use, or what a result means.');
      (api ? input : $('#assistant-search')).focus();
    });
  });
  $('[data-assistant-close]').addEventListener('click', function () { panel.close(); });

  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); }
  });
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text || busy) return;
    busy = true;
    input.value = '';
    say('user', text);
    history.push({ role: 'user', content: text });
    var wait = say('assistant', 'Thinking…');
    var ctl = new AbortController(), timer = setTimeout(function () { ctl.abort(); }, 30000);
    try {
      var res = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'omit',
        signal: ctl.signal, body: JSON.stringify({ messages: history.slice(-7) }) });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok || !data.reply) throw new Error(data.error || 'The assistant is unavailable right now.');
      wait.lastChild.textContent = data.reply;
      history.push({ role: 'assistant', content: data.reply });
    } catch (err) {
      history.pop();
      input.value = text;
      wait.classList.add('msg--error');
      wait.lastChild.textContent = err.name === 'AbortError' || err instanceof TypeError ? 'Could not reach the assistant. Try again.' : err.message;
    } finally {
      clearTimeout(timer);
      busy = false;
      log.scrollTop = log.scrollHeight;
    }
  });
})();
