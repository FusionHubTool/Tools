/* Network Safety Checker: reports only what the browser can actually observe. */
(function () {
  'use strict';
  var T = FHT, el = FH.el, L = FHLib, $ = FH.$;

  function gather() {
    return new Promise(function (resolve) {
      if (!window.RTCPeerConnection) return resolve(null);
      var pc, seen = [], done = false;
      var finish = function (complete) {
        if (done) return; done = true;
        clearTimeout(timer);
        try { pc.close(); } catch (e) {}
        resolve({ candidates: seen, complete: complete });
      };
      var timer = setTimeout(function () { finish(false); }, 6000);
      try {
        pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
        pc.onicecandidate = function (e) {
          if (!e.candidate) return finish(true);
          var p = e.candidate.candidate.split(' ');
          if (p[4] && p[7]) seen.push({ address: p[4], type: p[7] });
        };
        pc.createDataChannel('probe');
        pc.createOffer().then(function (o) { return pc.setLocalDescription(o); }).catch(function () { finish(false); });
      } catch (e) { finish(false); }
    });
  }
  async function ip(url) {
    try { var d = await T.fetchJson(url); return L.ipVersion(d.ip || '') ? d.ip : null; } catch (e) { return null; }
  }
  var norm = function (a) { return L.ipVersion(a) === 6 ? new URL('http://[' + a + ']/').hostname : a; };

  var btn = $('#run');
  btn.addEventListener('click', function () {
    T.run(btn, 'Running checks. This takes a few seconds…', async function () {
      var r = await Promise.all([ip('https://api.ipify.org?format=json'), ip('https://api6.ipify.org?format=json'), gather()]);
      var web = r.slice(0, 2).filter(Boolean), rtc = r[2];
      var unique = function (list) { return list.filter(function (x, i) { return list.indexOf(x) === i; }); };
      var addrs = rtc ? unique(rtc.candidates.map(function (c) { return c.address; })) : [];
      var pub = addrs.filter(L.isPublicIp);
      var priv = addrs.filter(function (a) { return L.ipVersion(a) && !L.isPublicIp(a); });
      var webN = web.map(norm);
      // Compare only within an address family we actually learned from the web request.
      var comparable = pub.filter(function (a) { return web.some(function (w) { return L.ipVersion(w) === L.ipVersion(a); }); });
      var extra = comparable.filter(function (a) { return webN.indexOf(norm(a)) < 0; });
      var state, text;
      if (!rtc) { state = 'info'; text = 'WebRTC is unavailable or disabled, so nothing could be observed through it.'; }
      else if (!pub.length) { state = 'info'; text = 'No public address appeared through WebRTC in this test. The browser or network may be blocking it.'; }
      else if (!comparable.length) { state = 'info'; text = 'WebRTC showed a public address, but there is no web address of the same type to compare it with.'; }
      else if (extra.length) { state = 'warning'; text = 'WebRTC showed a public address that differs from the one web requests use. If you use a VPN, check whether this is your real address. Multiple connections or split tunnelling can also cause this.'; }
      else { state = 'success'; text = 'The public addresses seen through WebRTC match the ones web requests use. This does not show whether that address belongs to a VPN.'; }

      var rows = [
        ['Public address (web requests)', web.join(', ') || 'Could not be determined'],
        ['Public addresses via WebRTC', pub.join(', ') || 'None observed'],
        ['Local addresses via WebRTC', priv.join(', ') || (addrs.some(function (a) { return /\.local$/.test(a); }) ? 'Hidden by your browser (.local name)' : 'None observed')],
        ['This page’s connection', location.protocol === 'https:' ? 'HTTPS (protects this page in transit; says nothing about other sites)' : 'Not HTTPS'],
        ['DNS leak', 'Not tested: needs a dedicated DNS server'],
        ['VPN in use', 'Not determined'],
        ['Malware, breaches, dark web', 'Not checked']
      ];
      T.show(T.table(rows), T.copyAll(rows), el('p', { class: 'hint', text: rtc && !rtc.complete ? 'WebRTC gathering timed out, so its list may be incomplete.' : '' }));
      T.status(web.length || rtc ? state : 'error', web.length || rtc ? text : 'No check could be completed.');
    });
  });
})();
