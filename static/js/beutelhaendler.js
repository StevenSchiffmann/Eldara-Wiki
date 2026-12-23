/* The archive's side of the Beutelhändler: storage, loading, and what the archive asks of every
   page (keyboard, screen readers, less motion). The game itself is Steven's own project; its
   script (static/beutelhaendler/app.js) is taken over by tools/beutelhaendler.py and keeps its
   functions global, so the few that need more are extended here by name. */
(function () {
  "use strict";
  var root = document.querySelector("[data-beutel]");
  var status = root.querySelector(".haendler-status");
  var KEY = "dnd-beutelhaendler-v1";
  status.textContent = "Der Händler packt aus …";

  // The one place where players and inventories are read and written. `laden` gives back the text
  // `speichern` was last called with, or null; both may answer with a promise. A page that keeps
  // inventories elsewhere sets its own window.beutelSpeicher before this script runs.
  window.beutelSpeicher = window.beutelSpeicher || {
    laden: function () { try { return localStorage.getItem(KEY); } catch (e) { return null; } },
    speichern: function (stand) { localStorage.setItem(KEY, stand); }
  };

  var stand; // what app.js reads through beutelLesen()
  window.beutelLesen = function () { return stand; };
  window.beutelSchreiben = function (text) { // throws or rejects: the app warns the players
    var done = window.beutelSpeicher.speichern(text);
    if (done && done.catch) done.catch(function () { toast("Achtung: Das Inventar wurde nicht gespeichert!"); });
  };
  window.addEventListener("storage", function (event) { // a second window; app.js reads right after
    if (event.key === KEY) stand = event.newValue;
  });

  function file(name) {
    return fetch(root.dataset.beutel + name + "?v=" + root.dataset.version).then(function (answer) {
      if (!answer.ok) throw new Error(name + ": " + answer.status);
      return answer.json();
    });
  }

  // Pictures and texts of the goods. Whoever is faster than they are waits for them at the bag.
  var goods = null, unpacked = false;
  function unpack() {
    goods = goods || file("ware.json").then(function (ware) {
      Object.assign(ICONS, ware.icons);
      ITEMS.forEach(function (item, index) { item.d = ware.texts[index]; });
      unpacked = true;
      document.documentElement.dataset.beutel = "offen";
    });
    goods.catch(function () { goods = null; }); // the next click tries again
    return goods;
  }

  function withGoods(action) {
    return function (argument) {
      if (unpacked) return action(argument);
      var slow = setTimeout(function () { toast("Der Händler packt noch aus …"); }, 600);
      return unpack().finally(function () { clearTimeout(slow); }).then(function () { action(argument); }, function () {
        toast("Die Ware ist gerade nicht erreichbar. Prüfe die Verbindung und versuche es noch einmal.");
      });
    };
  }

  function adapt() {
    var app = {
      nav: nav, showBag: showBag, spin: spin, showReveal: showReveal, closeReveal: closeReveal,
      openModal: openModal, syncInert: syncInert, detailHtml: detailHtml, cardHtml: cardHtml
    };
    var strip = $("#strip"), art = $("#reveal-art");
    var calm = window.matchMedia("(prefers-reduced-motion: reduce)");

    // The stall is a part of the page: a new view starts at its own top, not at the page's.
    nav = withGoods(function (view) { app.nav(view); root.scrollIntoView(); });
    showBag = withGoods(app.showBag);

    // Space belongs to the archive while its search, header or footer has the focus.
    spin = function () {
      if (!document.activeElement.closest("dialog, .site-header, .site-footer")) app.spin();
    };

    strip.animate = function (frames, options) {
      return Element.prototype.animate.call(strip, frames, calm.matches ? Object.assign({}, options, { duration: 1 }) : options);
    };

    // The item won is a button with a name: focus goes there, so it is read out at once.
    art.setAttribute("role", "button");
    art.tabIndex = 0;
    showReveal = function (won) {
      var item = won.item;
      app.showReveal(won);
      art.insertAdjacentHTML("beforeend", '<span class="visually-hidden"><span lang="en">' + esc(item.n) + "</span>, " +
        TIER[item.r].n + (item.c ? ", verflucht" : "") + ", Wert " + fmtMoney(item.v) + ". Beschreibung zeigen</span>");
      art.focus({ preventScroll: true });
    };
    closeReveal = function () { app.closeReveal(); $("#open-btn").focus({ preventScroll: true }); };
    openModal = function (html) {
      app.openModal(html);
      $("#modal").setAttribute("aria-label", $("#modal-box h2, #modal-box .detail-name").textContent);
    };
    syncInert = function () {
      app.syncInert();
      $$(".site-header, .site-footer").forEach(function (part) { part.inert = $("main").inert; });
    };

    // The goods are written in English.
    detailHtml = function (item, actions) {
      return app.detailHtml(item, actions).replace(/class="detail-(name|desc)"/g, '$& lang="en"');
    };
    cardHtml = function (item, options) {
      return app.cardHtml(item, options).replace('class="card-name"', '$& lang="en"');
    };

    $(".tabs").setAttribute("aria-label", "Beutelhändler");
  }

  function script(url) {
    return new Promise(function (resolve, reject) {
      var tag = document.createElement("script");
      tag.src = url;
      tag.onload = resolve;
      tag.onerror = reject;
      document.body.append(tag);
    });
  }

  // A save that cannot be read must stop the start: the app writes right away, and would put an
  // empty inventory over the full one.
  Promise.all([file("daten.json"), window.beutelSpeicher.laden()]).then(function (loaded) {
    window.ITEMS = loaded[0].items;
    window.ICONS = loaded[0].icons;
    window.SOURCES = loaded[0].sources;
    stand = loaded[1] || '{"players":[{"name":"Spieler 1"}],"sound":false}'; // starts silent
    status.replaceWith(root.querySelector("template").content);
    return script(root.dataset.beutel + "app.js?v=" + root.dataset.version);
  }).then(function () {
    adapt();
    unpack().catch(function () {}); // reported once a bag is opened
    var asked = location.hash.slice(1); // the landing page links to single bags
    if (BAGS.some(function (bag) { return bag.id === asked; })) showBag(asked);
  }).catch(function (error) {
    status.textContent = "Der Händler ist gerade nicht erreichbar. Prüfe die Verbindung und lade die Seite neu.";
    root.replaceChildren(status);
    console.error(error);
  });
}());
