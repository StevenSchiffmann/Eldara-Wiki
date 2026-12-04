/* Header tools: fold-out nav and search on phones, theme switch, "/" jumps to search.
   The buttons ship `hidden` and are only revealed here, so without JS the header keeps
   its full nav and search field (header-bar has no .is-enhanced). */
(function () {
  "use strict";
  var bar = document.querySelector(".header-bar");
  if (!bar) return;
  var root = document.documentElement;
  var input = document.getElementById("site-search-input");

  bar.classList.add("is-enhanced");
  bar.querySelectorAll("[data-toggle]").forEach(function (b) { b.hidden = false; });

  function setOpen(name, open) {
    bar.classList.toggle("is-" + name + "-open", open);
    var button = bar.querySelector('[data-toggle="' + name + '"]');
    if (button) button.setAttribute("aria-expanded", String(open));
  }

  bar.addEventListener("click", function (event) {
    var button = event.target.closest("[data-toggle]");
    if (!button) return;
    var name = button.getAttribute("data-toggle");
    if (name === "theme") {
      var next = root.dataset.theme === "light" ? "dark" : "light";
      root.dataset.theme = next;
      try { localStorage.setItem("eldara-theme", next); } catch (e) { /* private mode: session only */ }
      return;
    }
    var open = !bar.classList.contains("is-" + name + "-open");
    setOpen(name === "menu" ? "search" : "menu", false);
    setOpen(name, open);
    if (name === "search" && open && input) input.focus();
  });

  document.addEventListener("keydown", function (event) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
    if (event.key === "/" && !typing && input) {
      event.preventDefault();
      setOpen("search", true);
      input.focus();
    } else if (event.key === "Escape") {
      setOpen("menu", false);
      setOpen("search", false);
    }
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
