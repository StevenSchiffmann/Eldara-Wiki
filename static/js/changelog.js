/* Eldara Wiki — B22 "Neu seit der letzten Sitzung" panel (campaign hub).
 * Fetch failure or empty additions never shows an error box — the panel just stays quiet.
 */
(function () {
  "use strict";

  var TYPE_LABELS = {
    session: "Sitzungen",
    npc: "Personen",
    location: "Orte",
    quest: "Aufträge",
    event: "Ereignisse",
    faction: "Fraktionen",
  };

  var panel = document.querySelector("[data-changelog-panel]");
  if (!panel) {
    return;
  }
  var campaign = panel.getAttribute("data-campaign") || null;
  var scriptUrl = document.currentScript && document.currentScript.src;
  var baseUrl = scriptUrl ? scriptUrl.replace(/static\/js\/changelog\.js(?:\?.*)?$/, "") : "/";

  fetch(baseUrl + "changelog.json")
    .then(function (response) {
      return response.json();
    })
    .then(render)
    .catch(function () {
      // Silent — a missing changelog.json should not alarm players.
    });

  function render(data) {
    var additions = (data.additions || []).filter(function (entry) {
      return entry.campaign === campaign || entry.campaign === null;
    });

    // Without a baseline everything would count as new, and the panel would list the archive.
    if (data.baseline_session === null || additions.length === 0) {
      return;
    }

    var groups = {};
    var order = [];
    additions.forEach(function (entry) {
      var key = TYPE_LABELS[entry.type] ? entry.type : "_archiv";
      if (!groups[key]) {
        groups[key] = [];
        order.push(key);
      }
      groups[key].push(entry);
    });

    order.forEach(function (key) {
      var label = TYPE_LABELS[key] || "Archiv";
      var group = document.createElement("details");
      var groupHeading = document.createElement("summary");
      groupHeading.textContent = label + " (" + groups[key].length + ")";
      group.appendChild(groupHeading);

      var list = document.createElement("ul");
      groups[key].forEach(function (entry) {
        var item = document.createElement("li");
        var link = document.createElement("a");
        link.href = baseUrl + entry.slug + "/";
        link.textContent = entry.title;
        item.appendChild(link);
        list.appendChild(item);
      });
      group.appendChild(list);
      panel.appendChild(group);
    });
    panel.hidden = false;
  }
})();
