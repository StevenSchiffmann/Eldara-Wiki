/* Eldara Wiki — the map table: Leaflet in a <dialog>, opened from any [data-map-open]. Without
   this script such a card is a plain link to the picture of the map. Leaflet and
   map-markers.json load with the first map. The open map stands in the address
   (?karte=kharvos): Back closes it or returns to the map before, and the link opens it. */
(function () {
  "use strict";

  var cards = Array.from(document.querySelectorAll("[data-map-open]"));
  if (!cards.length) return;

  var baseUrl = document.currentScript.src.replace(/static\/js\/map\.js.*$/, "");
  // The maps are about 1500 px wide: beyond this they only blur, on a dense screen even sooner.
  var SHARPEST = Math.log2(window.devicePixelRatio > 1.5 ? 1.25 : 1.5);
  var READABLE = Math.log2(0.7); // below this the painted names are too small
  var MARGIN = 8;
  var loading = null;
  var dialog = null;
  var table = null; // the Leaflet map

  function load() {
    loading = loading || Promise.all([
      fetch(baseUrl + "map-markers.json").then(function (response) { return response.json(); }),
      new Promise(function (resolve, reject) {
        var style = document.createElement("link");
        style.rel = "stylesheet";
        style.href = baseUrl + "static/vendor/leaflet/leaflet.css";
        var script = document.createElement("script");
        script.src = baseUrl + "static/vendor/leaflet/leaflet.js";
        script.onload = resolve;
        script.onerror = reject;
        document.head.append(style, script);
      })
    ]).then(function (loaded) { return loaded[0]; });
    return loading;
  }

  function nameOf(id) {
    return id.charAt(0).toUpperCase() + id.slice(1);
  }

  function asked() {
    return new URLSearchParams(window.location.search).get("karte");
  }

  function address(id) {
    var url = new URL(window.location.href);
    if (id) url.searchParams.set("karte", id);
    else url.searchParams.delete("karte");
    return url.href;
  }

  // The history entry counts the maps opened since the page itself, so closing can step back
  // over all of them. A map opened by its link has no page behind it and counts 0.
  function steps() {
    return (window.history.state || {}).karten || 0;
  }

  function go(id) {
    if (id === asked()) return;
    window.history.pushState({ karten: asked() ? steps() && steps() + 1 : 1 }, "", address(id));
    show();
  }

  function leave() {
    if (steps()) {
      window.history.go(-steps());
    } else {
      window.history.replaceState(null, "", address());
      show();
    }
  }

  // Makes the page match its address.
  function show() {
    var id = asked();
    if (!id) {
      if (dialog && dialog.open) dialog.close();
      return;
    }
    load().then(function (maps) {
      if (id !== asked()) return;
      if (!maps[id]) {
        leave();
        return;
      }
      if (!dialog) build(maps);
      if (!dialog.open) {
        dialog.showModal();
        dialog.focus(); // not its first link, which is another map
      }
      draw(maps[id], id);
    }).catch(function (error) {
      console.error("Karte nicht geladen:", error);
      loading = null;
      var card = cards.find(function (each) { return each.dataset.mapId === id; });
      if (card) window.location.replace(card.href);
    });
  }

  function build(maps) {
    dialog = document.createElement("dialog");
    dialog.className = "map-table nacht";
    dialog.tabIndex = -1;
    dialog.innerHTML =
      '<div class="map-bar"><nav aria-label="Karten"><ul>' +
      Object.keys(maps).sort(function (a, b) {
        return maps[a].depth - maps[b].depth || a.localeCompare(b, "de");
      }).map(function (id) {
        return '<li><a href="?karte=' + id + '" data-map-id="' + id + '">' + nameOf(id) + "</a></li>";
      }).join("") +
      '</ul></nav><button class="map-close" type="button"><span class="visually-hidden">Karte schließen</span>' +
      '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>' +
      '</button></div><div class="map-canvas"></div>';
    document.body.append(dialog);

    dialog.querySelector(".map-close").addEventListener("click", leave);
    dialog.addEventListener("cancel", function (event) {
      event.preventDefault();
      leave();
    });
    // Also when the browser closes it by itself (a second Esc cannot be prevented).
    dialog.addEventListener("close", function () {
      if (table) table.remove();
      table = null;
      if (asked()) leave();
    });
    dialog.addEventListener("click", function (event) {
      var link = event.target.closest("a[href]");
      if (!link) return;
      var pushed = event.detail && link.closest(".map-canvas") && table.dragging.moved();
      if (pushed) event.preventDefault(); // a sign was only the handle to push the map
      else if (link.dataset.mapId) follow(event, link);
    });
  }

  function follow(event, link) {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    go(link.dataset.mapId);
  }

  function draw(map, id) {
    var L = window.L;
    var bounds = [[0, 0], [map.height, map.width]];
    var canvas = dialog.querySelector(".map-canvas");
    var moving = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (table) table.remove();
    dialog.setAttribute("aria-label", "Karte von " + nameOf(id));
    dialog.querySelectorAll(".map-bar a").forEach(function (link) {
      if (link.dataset.mapId === id) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });

    table = L.map(canvas, {
      crs: L.CRS.Simple,
      attributionControl: false,
      zoomControl: false,
      zoomAnimation: moving,
      inertia: moving,
      zoomSnap: 0,
      zoomDelta: 0.5,
      minZoom: -5,
      maxBounds: bounds
    });
    L.control.zoom({ position: "bottomright", zoomInTitle: "Näher heran", zoomOutTitle: "Weiter weg" }).addTo(table);
    // The card's picture is here at once; the full one covers it when it has come.
    if (map.card) L.imageOverlay(baseUrl + map.card, bounds).addTo(table);
    L.imageOverlay(baseUrl + map.image, bounds).addTo(table);

    var signs = map.markers.map(function (marker) {
      var link = document.createElement("a");
      link.className = "map-sign map-sign--" + marker.sign.side + (marker.sign.painted ? " map-sign--painted" : "");
      link.draggable = false;
      link.append(document.createElement("span"));
      link.firstChild.textContent = marker.sign.name;
      if (marker.target_map) {
        link.href = "?karte=" + marker.target_map;
        link.dataset.mapId = marker.target_map;
        link.setAttribute("aria-label", "Karte von " + marker.sign.name);
      } else {
        link.href = baseUrl + marker.target_slug + "/";
      }
      var at = [marker.sign.y, marker.sign.x];
      link.addEventListener("focus", function () {
        if (link.matches(":focus-visible")) table.panInside(at, { padding: [100, 70] });
      });
      return { link: link, marker: L.marker(at, { icon: L.divIcon({ className: "map-stake", html: link, iconSize: [0, 0] }), interactive: false, keyboard: false }) };
    });

    // The whole map, or on a small screen as much of it as is large enough to read; but always
    // with every sign in the picture.
    var whole = Math.min(SHARPEST, table.getBoundsZoom(bounds));
    var zoom = Math.max(whole, Math.min(READABLE, table.getBoundsZoom(bounds, true)));
    table.setView([map.height / 2, map.width / 2], zoom, { animate: false });
    signs.forEach(function (sign) { sign.marker.addTo(table); });
    var room = needed(signs, map, zoom);
    while (zoom > whole && (room.width > canvas.clientWidth || room.height > canvas.clientHeight)) {
      zoom = Math.max(whole, zoom - 0.02);
      room = needed(signs, map, zoom);
    }
    var scale = Math.pow(2, zoom);
    table.setView([
      map.height - within(room.y / scale, canvas.clientHeight / scale, map.height),
      within(room.x / scale, canvas.clientWidth / scale, map.width)
    ], zoom, { animate: false });
    table.setMinZoom(whole);
    table.setMaxZoom(SHARPEST);
    if (!dialog.contains(document.activeElement)) dialog.focus(); // the sign that was followed is gone
  }

  // The box around all signs at this zoom, in screen pixels from the map's top left corner.
  function needed(signs, map, zoom) {
    var scale = Math.pow(2, zoom), left = Infinity, right = 0, top = Infinity, bottom = 0;
    signs.forEach(function (sign) {
      var at = sign.marker.getLatLng(), box = sign.link.getBoundingClientRect();
      var stake = sign.link.parentNode.getBoundingClientRect();
      left = Math.min(left, at.lng * scale + box.left - stake.left);
      right = Math.max(right, at.lng * scale + box.right - stake.left);
      top = Math.min(top, (map.height - at.lat) * scale + box.top - stake.top);
      bottom = Math.max(bottom, (map.height - at.lat) * scale + box.bottom - stake.top);
    });
    if (!signs.length) return { x: map.width * scale / 2, y: map.height * scale / 2, width: 0, height: 0 };
    return { x: (left + right) / 2, y: (top + bottom) / 2, width: right - left + 2 * MARGIN, height: bottom - top + 2 * MARGIN };
  }

  // The middle of a view that does not look past the map's edge.
  function within(middle, view, length) {
    return view >= length ? length / 2 : Math.min(Math.max(middle, view / 2), length - view / 2);
  }

  cards.forEach(function (card) {
    card.addEventListener("click", function (event) { follow(event, card); });
  });
  window.addEventListener("popstate", show);
  show();
}());
