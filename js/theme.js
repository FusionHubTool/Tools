/* Runs in <head> so the correct theme is applied before first paint. */
(function () {
  var root = document.documentElement;
  root.classList.replace('no-js', 'js');
  var saved;
  try { saved = localStorage.getItem('fh-theme'); } catch (e) {}
  if (saved !== 'light' && saved !== 'dark') {
    saved = window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  root.dataset.theme = saved;
})();
