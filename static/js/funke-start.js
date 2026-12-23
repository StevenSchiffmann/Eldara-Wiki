// Der Funke, before the first paint: arrived from a sister site? Then the first picture is the dark with the light.
(function () {
  if (location.hash !== '#funke') return;
  history.replaceState(history.state, '', location.pathname + location.search);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) document.documentElement.dataset.funke = 'an';
})();
