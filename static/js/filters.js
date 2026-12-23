/* The register of persons: one field over name, role, people, place and faction, plus status
   and place. The field finds what the big search finds, slips of the pen included (search.js).
   The filter stands in the address (?ort=Kharvos&status=tot): it is there again on the way
   back from a person, and it can be sent to someone. */
(function () {
  "use strict";

  var tools = document.querySelector("[data-people-tools]");
  var list = document.querySelector("[data-people]");
  if (!tools || !list) return;

  var people = Array.prototype.slice.call(list.children);
  var count = tools.querySelector("[data-people-count]");
  var none = document.querySelector("[data-people-none]");

  var archive = window.eldaraSearch.prepare(people.map(function (person) {
    return { title: person.querySelector(".face-name").textContent, text: person.dataset.words, person: person };
  }));
  var fields = Array.prototype.filter.call(tools.elements, function (field) { return field.name; });

  function read() {
    var query = new URLSearchParams(window.location.search);
    fields.forEach(function (field) {
      field.value = query.get(field.name) || "";
      if (field.selectedIndex === -1) field.value = ""; // an old link names a place that is gone
    });
    update();
  }

  function write() {
    var url = new URL(window.location.href);
    fields.forEach(function (field) {
      if (field.value) url.searchParams.set(field.name, field.value);
      else url.searchParams.delete(field.name);
    });
    window.history.replaceState(window.history.state, "", url);
  }

  function update() {
    var found = window.eldaraSearch.search(archive, tools.elements.wort.value);
    var named = found.hits.map(function (hit) { return hit.entry.person; });
    var status = tools.elements.status.value;
    var place = tools.elements.ort ? tools.elements.ort.value : "";
    var shown = people.filter(function (person) {
      var fits = (!found.terms.length || named.includes(person)) &&
        (!status || person.dataset.status === status) &&
        (!place || person.dataset.place.indexOf(place) !== -1);
      person.hidden = !fits;
      return fits;
    }).length;
    count.textContent = (found.close && shown ? "Am nächsten kommt: " : "") +
      (shown === people.length ? shown + " Personen" : shown + " von " + people.length + " Personen");
    none.hidden = shown > 0;
  }

  tools.hidden = false;
  tools.addEventListener("input", update);
  tools.addEventListener("change", write); // a chosen option, or the text field once it is left
  tools.addEventListener("submit", function (event) { event.preventDefault(); });
  read();
  window.addEventListener("pageshow", read); // the browser restores old fields after this script
}());
