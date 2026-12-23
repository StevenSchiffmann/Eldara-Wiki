/* Eldara Wiki — the search dialog. "/" or any [data-search-open] opens it; Enter goes straight
   to the first hit. The archive has about a hundred pages, so every keystroke simply looks at
   all of them: names first, then the text, then names that are spelled almost like it. */
(function () {
  "use strict";

  var SHOWN = 12;
  var TYPE_LABELS = {
    npc: "Personen",
    player: "Gefährten",
    location: "Orte",
    session: "Sitzungen",
    quest: "Aufträge",
    event: "Ereignisse",
    faction: "Fraktionen",
    lore: "Überlieferungen",
    timeline: "Zeitlinie",
    artifact: "Artefakte",
    creature: "Kreaturen",
    campaign_hub: "Kampagnen",
    landing: "Archiv",
    merchant: "Mitspielen"
  };

  // One spelling for everything typed or written: Beröa = Beroa = Beroea, Il'Shar = Ilshar.
  function fold(text) {
    return text.toLowerCase().normalize("NFD").replace(/[\p{M}'’]/gu, "").replace(/ß/g, "ss").replace(/([aou])e/g, "$1");
  }

  // At the table a session is also "Session 02".
  function words(text) {
    return (fold(text).match(/[\p{L}\p{N}]+/gu) || []).map(function (word) {
      return word === "session" ? "sitzung" : word.replace(/^0+(?=\d)/, "");
    });
  }

  // Edits between two words; two swapped letters count once.
  function distance(a, b) {
    var rows = [];
    for (var i = 0; i <= a.length; i++) {
      rows[i] = [i];
      for (var j = 1; j <= b.length; j++) {
        rows[i][j] = i === 0 ? j : Math.min(
          rows[i - 1][j] + 1,
          rows[i][j - 1] + 1,
          rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
          i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? rows[i - 2][j - 2] + 1 : Infinity
        );
      }
    }
    return rows[a.length][b.length];
  }

  function matches(written, asked) {
    return written.startsWith(asked) || (asked.length > 3 && written.includes(asked));
  }

  function prepare(entries) {
    var names = new Set(), all = new Set();
    var pages = entries.map(function (entry) {
      var title = words(entry.title), text = new Map();
      title.forEach(function (word) { names.add(word); all.add(word); });
      // The landing page and the campaign pages only list what stands on the others.
      words(/^(landing|campaign_hub)$/.test(entry.type) ? "" : entry.text).forEach(function (word) { text.set(word, (text.get(word) || 0) + 1); all.add(word); });
      return { entry: entry, title: title, text: text };
    });
    return { pages: pages, names: Array.from(names), all: Array.from(all) };
  }

  // An asked word, and the archive's words that are spelled almost like it. Those only count
  // where nothing matches it as typed: a found name is not blurred by its neighbours.
  function term(word, archive, loose) {
    var limit = loose ? Math.floor(word.length * 0.4) : word.length < 4 ? 0 : word.length < 8 ? 1 : 2;
    function almost(written) {
      return Math.abs(written.length - word.length) <= limit && distance(word, written) <= limit;
    }
    function found(list) { return list.some(function (written) { return matches(written, word); }); }
    var known = found(archive.all);
    return {
      word: word,
      known: known,
      names: found(archive.names) ? [] : archive.names.filter(almost),
      text: known ? [] : archive.all.filter(almost)
    };
  }

  function score(page, asked) {
    var word = asked.word, best = 0;
    page.title.forEach(function (written) {
      if (matches(written, word)) best = Math.max(best, written === word ? 60 : written.startsWith(word) ? 50 : 40);
      // The shorter the name, the more likely it is the one that was meant.
      else if (asked.names.includes(written)) best = Math.max(best, 9 - distance(word, written) - page.title.length / 10);
    });
    page.text.forEach(function (count, written) {
      if (matches(written, word)) best = Math.max(best, (written === word ? 12 : written.startsWith(word) ? 10 : 4) + Math.min(count, 5) / 5);
      else if (asked.text.includes(written)) best = Math.max(best, 2);
    });
    return best;
  }

  // Every asked word has to be on the page. If no page has them all, `close` says so and the
  // hits are the names that come nearest.
  function search(archive, query, loose) {
    var asked = words(query), whole = asked.join(" ");
    if (!whole) return { hits: [], terms: [], close: false };
    var terms = asked.map(function (word) { return term(word, archive, loose); });
    var hits = archive.pages.map(function (page) {
      var points = terms.map(function (each) { return score(page, each); });
      var title = page.title.join(" ");
      return {
        entry: page.entry,
        points: !loose && points.includes(0) ? 0 : points.reduce(function (a, b) { return a + b; }) +
          (page.title.join("") === asked.join("") ? 1000 : title.startsWith(whole) ? 500 : title.includes(" " + whole) ? 200 : 0)
      };
    }).filter(function (hit) { return hit.points > 0; }).sort(function (a, b) {
      return b.points - a.points || a.entry.title.localeCompare(b.entry.title, "de", { numeric: true });
    });
    if (!hits.length && !loose) return search(archive, query, true);
    if (loose) hits = hits.filter(function (hit) { return hit.points * 2 >= hits[0].points; }).slice(0, 5);
    return { hits: hits, terms: terms, close: Boolean(loose) || terms.some(function (each) { return !each.known; }) };
  }

  if (typeof document === "undefined") { // updater/tests/test_search_js.py
    module.exports = { fold: fold, prepare: prepare, search: search };
    return;
  }
  window.eldaraSearch = { prepare: prepare, search: search }; // the register of persons (filters.js) finds the same way

  var root = document.querySelector("[data-search-root]");
  if (!root) return;

  var form = root.querySelector(".search-form");
  var input = root.querySelector("#site-search-input");
  var results = root.querySelector("#search-results");
  var status = root.querySelector("#search-status");
  var baseUrl = root.getAttribute("data-base-url");
  var previews = {};
  var loading = null;
  var debounceTimer = null;

  function load() {
    // The opening line of a page comes from the previews. Without them the hits still work.
    loading = loading || Promise.all([
      fetch(baseUrl + "search-index.json").then(function (response) {
        if (!response.ok) throw new Error("Suchindex nicht geladen: " + response.status);
        return response.json();
      }),
      fetch(baseUrl + "previews.json")
        .then(function (response) { return response.ok ? response.json() : {}; })
        .catch(function () { return {}; })
    ]).then(function (loaded) {
      previews = loaded[1];
      return prepare(loaded[0]);
    });
    loading.catch(function () { loading = null; }); // the next keystroke tries again
    return loading;
  }

  function escapeHtml(value) {
    return value.replace(/[&<>"]/g, function (character) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[character];
    });
  }

  function isAsked(written, terms) {
    return words(written).some(function (word) {
      return terms.some(function (each) {
        return matches(word, each.word) || each.names.includes(word) || each.text.includes(word);
      });
    });
  }

  function mark(text, terms) {
    return text.split(/([\p{L}\p{N}'’]+)/u).map(function (part, index) {
      return index % 2 && isAsked(part, terms) ? "<mark>" + escapeHtml(part) + "</mark>" : escapeHtml(part);
    }).join("");
  }

  // Who is asked for by name gets the first line of the page; a word from the text gets the
  // sentence it stands in.
  function line(hit, terms) {
    var text = hit.entry.text, opening = (previews[hit.entry.slug] || {}).excerpt || text.slice(0, 260);
    var named = terms.every(function (each) { return isAsked(hit.entry.title, [each]); });
    if (named || isAsked(opening, terms)) return opening;
    var word = /[\p{L}\p{N}'’]+/gu, found;
    while ((found = word.exec(text)) && !isAsked(found[0], terms));
    if (!found) return opening;
    var before = text.slice(Math.max(0, found.index - 400), found.index);
    var lead = before.slice(before.search(/[^.!?]*$/)).trimStart();
    if (lead.length > 90) lead = "… " + lead.slice(-50).replace(/^\S*\s/, "");
    return lead + text.slice(found.index, found.index + 260);
  }

  function render(found) {
    var hits = found.hits.slice(0, SHOWN), groups = {};
    hits.forEach(function (hit) {
      var label = TYPE_LABELS[hit.entry.type] || "Weitere Einträge";
      (groups[label] = groups[label] || []).push(hit);
    });
    results.innerHTML =
      (found.close && hits.length ? '<p class="search-note">So steht es nicht im Archiv. Am nächsten kommt:</p>' : "") +
      Object.keys(groups).map(function (label) {
        return '<section class="search-group"><h2>' + label + "</h2><ul>" + groups[label].map(function (hit) {
          return '<li><a class="search-result" href="' + escapeHtml(baseUrl + (hit.entry.slug ? hit.entry.slug + "/" : "")) + '">' +
            "<strong>" + mark(hit.entry.title, found.terms) + "</strong>" +
            "<span>" + mark(line(hit, found.terms), found.terms) + "</span></a></li>";
        }).join("") + "</ul></section>";
      }).join("");
    results.scrollTop = 0;
    status.textContent = found.hits.length > SHOWN ? "Die ersten " + SHOWN + " von " + found.hits.length + " Treffern" : hits.length + " Treffer";
  }

  function empty(text) {
    results.innerHTML = text ? '<p class="search-note">' + text + "</p>" : "";
    status.textContent = "";
  }

  function run() {
    window.clearTimeout(debounceTimer);
    if (!words(input.value).length) {
      empty("");
      return Promise.resolve();
    }
    return load().then(function (archive) {
      var found = search(archive, input.value);
      if (found.hits.length) render(found);
      else empty("Das Archiv schweigt zu diesem Namen.");
    }, function () {
      empty("Das Archiv ist gerade nicht erreichbar. Prüfe die Verbindung und tippe weiter.");
    });
  }

  function open() {
    if (root.open) return;
    root.showModal();
    input.select();
    load().catch(function () {}); // reported once something is typed
  }

  document.querySelectorAll("[data-search-open]").forEach(function (button) {
    button.hidden = false;
    button.addEventListener("click", open);
  });

  document.addEventListener("keydown", function (event) {
    var active = document.activeElement;
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName) || active.isContentEditable;
    if (event.key === "/" && !typing && !event.ctrlKey && !event.metaKey && !document.querySelector("dialog[open]")) {
      event.preventDefault();
      open();
    }
  });

  // A click on the dialog itself lands beside its content.
  root.addEventListener("click", function (event) {
    if (event.target === root || event.target.closest("[data-search-close]")) root.close();
  });

  input.addEventListener("input", function () {
    window.clearTimeout(debounceTimer);
    debounceTimer = window.setTimeout(run, 80);
  });
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    run().then(function () {
      var first = results.querySelector(".search-result");
      if (first) window.location.href = first.href;
    });
  });
  root.addEventListener("keydown", function (event) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    var stops = [input].concat(Array.from(results.querySelectorAll(".search-result")));
    var at = stops.indexOf(document.activeElement);
    event.preventDefault();
    stops[(at + (event.key === "ArrowDown" ? 1 : stops.length - 1)) % stops.length].focus();
  });
}());
