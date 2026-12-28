/* Category and text filtering on the All tools page. */
(function () {
  'use strict';
  var input = FH.$('#filter'), status = FH.$('#filter-status');
  var chips = Array.from(document.querySelectorAll('[data-filter]'));
  var active = 'all';
  function apply() {
    var words = input.value.toLowerCase().trim().split(/\s+/).filter(Boolean), shown = 0;
    document.querySelectorAll('.zone').forEach(function (zone) {
      var here = 0;
      zone.querySelectorAll('.tool-card').forEach(function (card) {
        var ok = (active === 'all' || active === zone.id) && words.every(function (w) { return card.dataset.words.indexOf(w) > -1; });
        card.hidden = !ok;
        if (ok) here++;
      });
      zone.hidden = !here;
      zone.querySelector('.tool-grid').classList.toggle('is-filtered', words.length > 0);
      shown += here;
    });
    status.textContent = words.length || active !== 'all' ? (shown ? shown + ' tool(s) shown' : 'No tool matches. Clear the filter or pick another category.') : '';
  }
  function choose(name) {
    active = name;
    chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c.dataset.filter === name)); });
    apply();
  }
  chips.forEach(function (c) { c.addEventListener('click', function () { choose(c.dataset.filter); }); });
  input.addEventListener('input', apply);
  // A category link in the header must always reveal its section.
  window.addEventListener('hashchange', function () {
    input.value = '';
    choose('all');
    var target = document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView();
  });
})();
