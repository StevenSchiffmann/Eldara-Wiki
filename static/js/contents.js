/* "Auf dieser Seite" beside a long text: marks the section being read. Without JS it is a
   plain list of links. */
(function () {
  "use strict";
  var links = Array.prototype.slice.call(document.querySelectorAll(".rail-contents a"));
  var headings = links.map(function (link) { return document.getElementById(link.hash.slice(1)); });
  var current = null;
  var waiting = false;

  function mark() {
    waiting = false;
    var line = window.innerHeight * 0.4;
    var next = null;
    headings.forEach(function (heading, i) {
      if (heading.getBoundingClientRect().top < line) next = links[i];
    });
    if (next === current) return;
    if (current) current.removeAttribute("aria-current");
    if (next) next.setAttribute("aria-current", "true");
    current = next;
  }

  function request() {
    if (!waiting) { waiting = true; requestAnimationFrame(mark); }
  }

  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", request);
  request();
})();
