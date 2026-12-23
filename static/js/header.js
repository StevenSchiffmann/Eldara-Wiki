/* Header tools: fold-out nav on phones, theme switch. The buttons ship `hidden` and are only
   revealed here; without JS the nav stays open instead (frame.css). The search dialog has its own script (search.js). */
(function () {
  "use strict";
  var bar = document.querySelector(".header-bar");
  if (!bar) return;
  var root = document.documentElement;

  bar.querySelectorAll("[data-toggle]").forEach(function (b) { b.hidden = false; });

  function setMenu(open) {
    bar.classList.toggle("is-menu-open", open);
    bar.querySelector('[data-toggle="menu"]').setAttribute("aria-expanded", String(open));
  }

  bar.addEventListener("click", function (event) {
    var button = event.target.closest("[data-toggle]");
    if (!button) return;
    if (button.getAttribute("data-toggle") === "theme") {
      var next = root.dataset.theme === "light" ? "dark" : "light";
      root.dataset.theme = next;
      try { localStorage.setItem("eldara-theme", next); } catch (e) { /* private mode: session only */ }
      return;
    }
    setMenu(!bar.classList.contains("is-menu-open"));
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") setMenu(false);
  });
  document.addEventListener("click", function (event) {
    if (!event.target.closest(".site-header")) setMenu(false);
  });

  // The header floats over the stage and turns solid once the page moves (stage.css).
  var solid = false;
  var onScroll = function () {
    var next = window.scrollY > 24;
    if (next !== solid) { solid = next; document.body.classList.toggle("is-scrolled", solid); }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();
