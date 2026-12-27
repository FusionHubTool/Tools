/* Shared behaviour: theme, menu, search, copy, consent. */
(function () {
  'use strict';
  var root = document.documentElement;
  var base = root.dataset.base || '';
  var cfg = window.FH_CONFIG || {};
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') n.textContent = attrs[k]; else n.setAttribute(k, attrs[k]);
    });
    [].concat(children || []).forEach(function (c) { n.append(c); });
    return n;
  }

  function copy(text, button) {
    var done = function (msg) {
      var old = button.textContent;
      button.textContent = msg;
      setTimeout(function () { button.textContent = old; }, 1500);
    };
    if (!navigator.clipboard) return done('Copy unavailable');
    navigator.clipboard.writeText(text).then(function () { done('Copied'); }, function () { done('Copy failed'); });
  }
  window.FH = { el: el, copy: copy, $: $ };

  // Theme
  var toggle = $('[data-theme-toggle]');
  function labelTheme() {
    if (toggle) toggle.setAttribute('aria-label', 'Switch to ' + (root.dataset.theme === 'dark' ? 'light' : 'dark') + ' theme');
  }
  if (toggle) toggle.addEventListener('click', function () {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    store.set('fh-theme', root.dataset.theme);
    labelTheme();
  });
  labelTheme();

  // Mobile menu
  var menuBtn = $('.menu-btn'), menu = $('.nav__menu');
  function setMenu(open) {
    menu.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  }
  if (menuBtn) {
    menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); }
    });
  }

  // Search
  function wireSearch(input, list, status, showAll) {
    function render() {
      var words = input.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
      var hits = (window.FH_TOOLS || []).filter(function (t) {
        var hay = (t.name + ' ' + t.desc + ' ' + t.category + ' ' + t.keywords).toLowerCase();
        return words.every(function (w) { return hay.indexOf(w) > -1; });
      });
      if (!words.length && !showAll) hits = [];
      list.replaceChildren.apply(list, hits.map(function (t) {
        return el('li', {}, el('a', { href: base + t.url }, [t.name, el('small', { text: t.category + ' · ' + t.desc })]));
      }));
      list.hidden = !hits.length;
      status.textContent = words.length ? (hits.length ? hits.length + ' tool(s) found' : 'No tool matches “' + input.value.trim() + '”.') : '';
    }
    input.addEventListener('input', render);
    input.addEventListener('keydown', function (e) {
      var first = list.querySelector('a');
      if (e.key === 'Enter' && first) { e.preventDefault(); first.click(); }
      if (e.key === 'ArrowDown' && first) { e.preventDefault(); first.focus(); }
    });
    render();
  }
  var dialog = $('#search-dialog'), opener = $('[data-search-open]');
  if (dialog && dialog.showModal) {
    wireSearch($('#dialog-search'), $('#dialog-results'), $('#dialog-status'), true);
    var open = function () { if (!dialog.open) dialog.showModal(); $('#dialog-search').focus(); };
    opener.addEventListener('click', open);
    $('[data-search-close]').addEventListener('click', function () { dialog.close(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) { e.preventDefault(); open(); }
    });
  } else if (opener) { opener.hidden = true; }
  if ($('#hero-search')) wireSearch($('#hero-search'), $('#hero-results'), $('#hero-status'), false);

  // Analytics, only with consent
  function loadAnalytics() {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    // Report the path only, so nothing typed or shared in a query string is sent.
    window.gtag('config', cfg.analyticsId, { page_location: location.origin + location.pathname });
    document.head.append(el('script', { src: 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(cfg.analyticsId), async: '' }));
  }
  function askConsent() {
    if ($('.consent')) return;
    var box = el('aside', { class: 'panel consent', 'aria-label': 'Analytics consent' });
    var choose = function (v) {
      var was = store.get('fh-consent');
      store.set('fh-consent', v);
      box.remove();
      if (v === 'yes' && was !== 'yes') loadAnalytics();
      if (v === 'no' && was === 'yes') location.reload();
    };
    var yes = el('button', { type: 'button', class: 'btn btn--sm', text: 'Allow' });
    var no = el('button', { type: 'button', class: 'btn btn--sm btn--ghost', text: 'Decline' });
    yes.onclick = function () { choose('yes'); };
    no.onclick = function () { choose('no'); };
    box.append(el('p', { text: 'Allow Google Analytics to count visits? Tools work either way.' }), el('div', { class: 'btn-row' }, [yes, no]));
    document.body.append(box);
  }
  if (cfg.analyticsId) {
    var consent = store.get('fh-consent');
    if (consent === 'yes') loadAnalytics(); else if (consent !== 'no') askConsent();
    var again = $('[data-consent-open]');
    if (again) { again.hidden = false; again.addEventListener('click', askConsent); }
  }

  // Chat, only on request
  var chat = $('[data-chat]');
  if (chat && cfg.botsonicToken) chat.addEventListener('click', function () {
    chat.disabled = true;
    window.botsonic_widget = 'Botsonic';
    window.Botsonic = window.Botsonic || function () { (window.Botsonic.q = window.Botsonic.q || []).push(arguments); };
    var s = el('script', { src: 'https://widget.writesonic.com/CDN/botsonic.min.js', async: '' });
    s.onload = function () { $('#chat-status').textContent = 'Chat loaded. Look for the chat button at the corner of the screen.'; };
    s.onerror = function () { chat.disabled = false; $('#chat-status').textContent = 'The chat service could not be loaded.'; s.remove(); };
    document.head.append(s);
    window.Botsonic('init', { serviceBaseUrl: 'https://api.botsonic.ai', token: cfg.botsonicToken });
  });
})();
