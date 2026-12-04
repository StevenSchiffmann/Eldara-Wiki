/* Motion for every page (base.html loads it; .js-film is set only without reduced motion).
   Scroll films (landing page): each [data-film] section is a tall track with a sticky stage;
   the scroll position inside the track picks the frame of a pre-rendered image sequence
   (<base>/d/001.webp … for wide screens, <base>/m/… for portrait phones), drawn to a canvas.
   Between two frames the next one is blended in, so 81 frames still scrub smoothly.
   The section gets --p (0…1) for the CSS text beats. Also drives [data-reveal],
   [data-parallax], the background loops (video[data-loop]) and the stage's --scroll
   (0 at the top, 1 one screen down). Reduced motion: nothing here runs; the stills stay. */
(function () {
  "use strict";
  var root = document.documentElement;
  if (!root.classList.contains("js-film")) return;
  root.classList.add("js-reveal"); // hide [data-reveal] only once this script is surely running

  var films = Array.prototype.map.call(document.querySelectorAll("[data-film]"), setup);
  var parallax = document.querySelectorAll("[data-parallax]");
  var stage = document.querySelector(".stage");
  var active = new Set();
  var ticking = false;

  function setup(section) {
    var canvas = section.querySelector(".film-canvas");
    var film = {
      section: section,
      canvas: canvas,
      ctx: canvas.getContext("2d"),
      base: section.getAttribute("data-film"),
      count: parseInt(section.getAttribute("data-frames"), 10) || 1,
      frames: [],
      variant: null,
      target: 0,
      shown: -1,
      p: 0,
      w: 0,
      h: 0,
    };
    return film;
  }

  function pad(n) { return ("00" + n).slice(-3); }

  // Coarse frames first (every 8th, then 4th, 2nd, all): scrubbing works almost at once
  // and only gets finer while the rest arrives.
  function load(film) {
    var variant = window.innerWidth / window.innerHeight < 0.8 ? "m" : "d";
    if (film.variant === variant) return;
    film.variant = variant;
    film.frames = new Array(film.count);
    var order = [];
    [8, 4, 2, 1].forEach(function (step) {
      for (var i = 0; i < film.count; i += step) if (order.indexOf(i) < 0) order.push(i);
    });
    if (order.indexOf(film.count - 1) < 0) order.splice(1, 0, film.count - 1);
    var next = 0;
    function pump() {
      if (next >= order.length) return;
      var i = order[next++];
      var img = new Image();
      img.decoding = "async";
      img.onload = function () {
        if (film.variant !== variant) return;
        film.frames[i] = img;
        film.shown = -1;
        if (!film.ready) { film.ready = true; film.section.classList.add("is-film-ready"); }
        request();
        pump();
      };
      img.onerror = pump;
      img.src = film.base + variant + "/" + pad(i + 1) + ".webp";
    }
    for (var k = 0; k < 4; k++) pump();
  }

  function nearest(film, i, dir) {
    for (var d = 0; d < film.count; d++) {
      var j = i + d * dir;
      if (j >= 0 && j < film.count && film.frames[j]) return film.frames[j];
    }
    return null;
  }

  function resize(film) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.round(film.canvas.clientWidth * dpr);
    var h = Math.round(film.canvas.clientHeight * dpr);
    if (w !== film.w || h !== film.h) {
      film.canvas.width = film.w = w;
      film.canvas.height = film.h = h;
      film.shown = -1;
    }
  }

  function cover(film, img, alpha) {
    var s = Math.max(film.w / img.naturalWidth, film.h / img.naturalHeight);
    var dw = img.naturalWidth * s;
    var dh = img.naturalHeight * s;
    film.ctx.globalAlpha = alpha;
    film.ctx.drawImage(img, (film.w - dw) / 2, (film.h - dh) / 2, dw, dh);
  }

  function draw(film) {
    var f = film.p * (film.count - 1);
    var i = Math.floor(f);
    var t = f - i;
    var key = Math.round(f * 24); // redraw only when the blend visibly changes
    if (key === film.shown) return;
    var a = nearest(film, i, -1);
    if (!a) return;
    film.shown = key;
    cover(film, a, 1);
    var b = t > 0.02 ? film.frames[Math.min(i + 1, film.count - 1)] : null;
    if (b && b !== a) cover(film, b, t);
    film.ctx.globalAlpha = 1;
  }

  function progress(film) {
    var rect = film.section.getBoundingClientRect();
    var span = rect.height - window.innerHeight;
    return span > 0 ? Math.min(1, Math.max(0, -rect.top / span)) : 0;
  }

  function frame() {
    ticking = false;
    var moving = false;
    active.forEach(function (film) {
      film.target = progress(film);
      // Eased follow, like a camera on a dolly: never jumps, settles within ~0.3 s.
      var d = film.target - film.p;
      film.p = Math.abs(d) < 0.0005 ? film.target : film.p + d * 0.14;
      if (film.p !== film.target) moving = true;
      film.section.style.setProperty("--p", film.p.toFixed(4));
      film.section.classList.toggle("is-past-intro", film.p > 0.14);
      film.section.classList.toggle("is-finale", film.p > 0.8);
      resize(film);
      draw(film);
    });
    var vh = window.innerHeight;
    if (stage) stage.style.setProperty("--scroll", Math.min(1, window.scrollY / vh).toFixed(3));
    parallax.forEach(function (el) {
      var r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      var shift = (r.top + r.height / 2 - vh / 2) * -parseFloat(el.getAttribute("data-parallax"));
      el.style.transform = "translate3d(0," + shift.toFixed(1) + "px,0) scale(1.12)";
    });
    if (moving) request();
  }

  function request() {
    if (!ticking) { ticking = true; requestAnimationFrame(frame); }
  }

  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      var film = films.find(function (f) { return f.section === entry.target; });
      if (entry.isIntersecting) { load(film); active.add(film); } else { active.delete(film); }
    });
    request();
  }, { rootMargin: "150% 0px" });
  films.forEach(function (film) { seen.observe(film.section); });

  var reveal = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) { entry.target.classList.add("is-visible"); reveal.unobserve(entry.target); }
    });
  }, { rootMargin: "0px 0px -12% 0px" });
  document.querySelectorAll("[data-reveal]").forEach(function (el) { reveal.observe(el); });

  // Background loops get their source only here, so a reader who asked for less motion or
  // is saving data never downloads them. They play while their watch target is on screen
  // (the page head for the fixed stage) and fade in over the still once they really run.
  var saveData = navigator.connection && navigator.connection.saveData;
  function start(video) {
    if (!video.getAttribute("src")) video.src = video.getAttribute("data-loop");
    var playing = video.play();
    if (playing) playing.catch(function () { /* autoplay refused: the still stays */ });
  }
  var hover = window.matchMedia("(hover: hover)").matches;
  document.querySelectorAll("video[data-loop]").forEach(function (video) {
    var media = video.getAttribute("data-loop-media");
    if (saveData || (media && !window.matchMedia(media).matches)) return;
    video.addEventListener("playing", function () { video.classList.add("is-playing"); });
    // Tiles wake up only under the cursor; on touch screens they stay still.
    if (video.hasAttribute("data-loop-hover")) {
      var tile = video.closest(".tile, a");
      if (!hover || !tile) return;
      tile.addEventListener("pointerenter", function () { start(video); });
      tile.addEventListener("pointerleave", function () { video.pause(); });
      return;
    }
    var watch = document.querySelector(video.getAttribute("data-loop-watch")) || video;
    new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) {
        start(video);
      } else {
        video.pause();
      }
    }).observe(watch);
  });

  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", function () {
    films.forEach(function (film) { if (active.has(film)) load(film); });
    request();
  });
  request();
})();
