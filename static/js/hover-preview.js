/* Eldara Wiki — B20 hover previews: a card with the first sentences of a linked page. Names
   without a page (.unresolved) say so in the same card, also on a tap. */
(function () {
  "use strict";

  // A finger opens links at once; for it only the undiscovered names have something to say.
  var coarse = window.matchMedia("(pointer: coarse)").matches;
  var selector = coarse ? ".unresolved" : "a.wikilink, .unresolved";
  var stylesheet = document.createElement("link");
  var scriptUrl = document.currentScript && document.currentScript.src;
  stylesheet.rel = "stylesheet";
  stylesheet.href = scriptUrl
    ? scriptUrl.replace(/js\/hover-preview\.js(?:\?.*)?$/, "css/hover-preview.css")
    : "static/css/hover-preview.css";
  document.head.appendChild(stylesheet);
  // The site may live under a sub-path (GitHub Pages: /Eldara-Wiki/); this script knows where.
  var baseUrl = scriptUrl ? scriptUrl.replace(/static\/js\/hover-preview\.js(?:\?.*)?$/, "") : "/";

  var previewPromise = null;
  var card = document.createElement("aside");
  var currentLink = null;
  var hideTimer = null;
  var hoverTimer = null;

  card.className = "hover-preview";
  card.setAttribute("role", "tooltip");
  card.hidden = true;
  document.body.appendChild(card);

  function getPreviews() {
    if (!previewPromise) {
      previewPromise = fetch(baseUrl + "previews.json")
        .then(function (response) {
          if (!response.ok) {
            return null;
          }
          return response.json();
        })
        .catch(function () {
          return null;
        });
    }
    return previewPromise;
  }

  function linkFor(target) {
    return target && target.closest ? target.closest(selector) : null;
  }

  function hideCard() {
    window.clearTimeout(hoverTimer);
    window.clearTimeout(hideTimer);
    currentLink = null;
    card.hidden = true;
    card.classList.remove("is-visible");
  }

  function positionCard(link) {
    var box = link.getBoundingClientRect();
    var gap = 8;
    var left = Math.max(8, Math.min(box.left, window.innerWidth - card.offsetWidth - 8));
    var top = box.bottom + gap;

    if (top + card.offsetHeight > window.innerHeight - 8) {
      top = box.top - card.offsetHeight - gap;
    }
    card.style.left = left + "px";
    card.style.top = Math.max(8, top) + "px";
  }

  function fillCard(link, heading, text) {
    var title = document.createElement("strong");
    var excerpt = document.createElement("span");
    title.textContent = heading;
    excerpt.textContent = text;
    card.replaceChildren(title, excerpt);
    card.hidden = false;
    card.classList.add("is-visible");
    link.setAttribute("aria-describedby", "eldara-hover-preview");
    card.id = "eldara-hover-preview";
    positionCard(link);
  }

  function showCard(link) {
    if (link.classList.contains("unresolved")) {
      fillCard(link, "Noch nicht entdeckt", "Zu diesem Namen gibt es im Archiv noch keinen Eintrag.");
      return;
    }
    var slug = link.href.split("#")[0].replace(baseUrl, "").replace(/^\/+|\/+$/g, "");

    if (!slug) {
      return;
    }
    getPreviews().then(function (previews) {
      var preview = previews && previews[slug];
      if (!preview || currentLink !== link) {
        return;
      }
      fillCard(link, preview.title || "", preview.excerpt || "");
    });
  }

  function requestCard(link, immediate) {
    if (!link) {
      return;
    }
    window.clearTimeout(hoverTimer);
    window.clearTimeout(hideTimer);
    currentLink = link;
    if (immediate) {
      showCard(link);
    } else {
      hoverTimer = window.setTimeout(function () { showCard(link); }, 300);
    }
  }

  document.addEventListener("mouseover", function (event) {
    var link = linkFor(event.target);
    if (link && link !== currentLink) {
      requestCard(link, false);
    }
  });

  document.addEventListener("mouseout", function (event) {
    var link = linkFor(event.target);
    if (link && !link.contains(event.relatedTarget)) {
      hideTimer = window.setTimeout(hideCard, 40);
    }
  });

  document.addEventListener("click", function (event) {
    var name = event.target.closest(".unresolved");
    if (name) {
      requestCard(name, true);
    } else if (coarse) {
      hideCard();
    }
  });

  document.addEventListener("focusin", function (event) {
    requestCard(linkFor(event.target), true);
  });
  document.addEventListener("focusout", function (event) {
    if (linkFor(event.target)) {
      hideTimer = window.setTimeout(hideCard, 40);
    }
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      hideCard();
    }
  });
  window.addEventListener("scroll", hideCard, { passive: true });
  window.addEventListener("resize", function () {
    if (currentLink && !card.hidden) {
      positionCard(currentLink);
    }
  });
}());
