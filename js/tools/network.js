/* My IP, IP Location, Network Provider. */
(function () {
  'use strict';
  var T = FHT, el = FH.el, L = FHLib, $ = FH.$;
  var tool = document.body.dataset.tool;

  if (tool === 'my-ip') {
    var btn = $('#refresh');
    var one = async function (url) {
      try {
        var d = await T.fetchJson(url);
        return L.ipVersion(d.ip || '') ? d.ip : null;
      } catch (e) { return null; }
    };
    var load = function () {
      return T.run(btn, 'Looking up your public IP address…', async function () {
        var found = await Promise.all([one('https://api.ipify.org?format=json'), one('https://api6.ipify.org?format=json')]);
        var v4 = found[0] && L.ipVersion(found[0]) === 4 ? found[0] : null;
        var v6 = found[1] && L.ipVersion(found[1]) === 6 ? found[1] : null;
        var main = v4 || v6;
        if (!main) throw new Error('Could not detect your IP address. The lookup service may be blocked or unavailable.');
        T.show(el('p', { class: 'big-value', id: 'main-ip', text: main }),
          el('div', { class: 'btn-row' }, [T.copyButton(function () { return main; }, 'Copy address'),
            el('a', { class: 'btn btn--ghost btn--sm', href: 'IPlo.html#ip=' + encodeURIComponent(main), text: 'See approximate location' })]),
          el('div', { class: 'result' }, T.table([['IPv4', v4 || 'Not detected'], ['IPv6', v6 || 'Not detected']])));
        T.status('success', 'Address detected.');
      });
    };
    btn.addEventListener('click', load);
    load();
    return;
  }

  // Both lookup tools share two providers; the second is used if the first fails.
  var providers = [
    { name: 'FreeIPAPI', url: function (ip) { return 'https://free.freeipapi.com/api/v1/json/' + ip; },
      read: function (d) {
        if (!d.ipAddress) throw new Error('No data for that address.');
        return { ip: d.ipAddress, country: d.countryName, region: d.regionName, city: d.cityName, postal: d.zipCode,
          lat: d.latitude, lon: d.longitude, asn: d.asn, org: d.asnOrganization, tz: (d.timeZones || [])[0], proxy: d.isProxy };
      } },
    { name: 'ipwho.is', url: function (ip) { return 'https://ipwho.is/' + ip; },
      read: function (d) {
        if (d.success === false || !d.ip) throw new Error(d.message || 'No data for that address.');
        var c = d.connection || {};
        return { ip: d.ip, country: d.country, region: d.region, city: d.city, postal: d.postal, lat: d.latitude, lon: d.longitude,
          asn: c.asn, org: c.org, isp: c.isp, tz: d.timezone && d.timezone.id };
      } }
  ];
  if (tool === 'provider') providers.reverse(); // ipwho.is separates ISP and organisation

  var form = $('#lookup-form'), input = $('#ip'), submit = form.querySelector('[type=submit]');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ip = input.value.trim();
    input.removeAttribute('aria-invalid');
    var fail = function (m) { T.clear(); input.setAttribute('aria-invalid', 'true'); T.status('error', m); input.focus(); };
    if (!L.ipVersion(ip)) return fail('Enter a valid IPv4 or IPv6 address, for example 8.8.8.8.');
    if (!L.isPublicIp(ip)) return fail('That is a private or reserved address. It has no public location or provider.');
    T.run(submit, 'Looking up ' + ip + '…', async function () {
      var lastError, data, source;
      for (var i = 0; i < providers.length && !data; i++) {
        try {
          data = providers[i].read(await T.fetchJson(providers[i].url(encodeURIComponent(ip).replace(/%3A/g, ':'))));
          source = providers[i].name;
        } catch (err) { lastError = err; }
      }
      if (!data) throw lastError;
      var has = function (v) { return v !== undefined && v !== null && v !== '' && v !== '-'; };
      var asn = has(data.asn) ? 'AS' + String(data.asn).replace(/^AS/i, '') : '';
      var coords = has(data.lat) && has(data.lon) ? data.lat + ', ' + data.lon : '';
      var rows = (tool === 'provider'
        ? [['IP address', data.ip], ['Internet provider', data.isp], ['Network organisation', data.org], ['ASN', asn], ['Country', data.country], ['Region', data.region], ['City (approximate)', data.city]]
        : [['IP address', data.ip], ['Country', data.country], ['Region', data.region], ['City (approximate)', data.city], ['Postal code', data.postal], ['Coordinates (approximate)', coords], ['Time zone', data.tz], ['Network', [data.org, asn].filter(has).join(' · ')], ['Listed as proxy', data.proxy === true ? 'Yes, according to ' + source : '']]
      ).filter(function (r) { return has(r[1]); });
      T.show(T.table(rows), T.copyAll(rows), el('p', { class: 'hint', text: 'Source: ' + source + '. Location is an estimate from registry data, not a physical position.' }));
      T.status('success', 'Lookup complete.');
    });
  });
  var shared = /^#ip=(.+)$/.exec(location.hash);
  if (shared) {
    try { input.value = decodeURIComponent(shared[1]); form.requestSubmit(); } catch (e) {}
  }
})();
