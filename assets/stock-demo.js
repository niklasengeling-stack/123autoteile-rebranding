/* Demo-Lagerabgleich für den Pitch — arbeitet mit Beispieldaten, keine echte Lagerabfrage.
   Struktur/Filter (Standort, Kategorie, Artikel/Bauteil-Tabs) sind an das bestehende
   CAR-Next-Interface angelehnt.

   Modi (über data-mode am #stock-result-Container, falls vorhanden):
   - kein #stock-result auf der Seite (Startseite) => "redirect": Eingabe/Enter/Button
     springt zur vollen Verfügbarkeits-Seite, statt inline ein Ergebnis zu zeigen.
   - data-mode="full" (Leistungen-Seite) => interaktives Tool mit Tabs, Beispielen,
     Standort-/Kategorie-Filtern und ausführlicher Ergebnis-Karte. */
document.addEventListener("DOMContentLoaded", function () {
  var input = document.getElementById("stock-artnr");
  var standortSelect = document.getElementById("stock-standort");
  var kategorieSelect = document.getElementById("stock-kategorie");
  var btn = document.getElementById("stock-check-btn");
  var result = document.getElementById("stock-result");
  if (!input || !btn) return;

  var mode = result ? (result.dataset.mode || "full") : "redirect";

  var demoData = {
    "0 986 424 815": {
      hersteller: "Bosch",
      bezeichnung: "Bremsscheibe, belüftet",
      kategorie: "Bremsen",
      specs: { "Achse": "Vorderachse", "Außendurchmesser": "312 mm", "Höhe": "51 mm", "Lochzahl": "5" },
      passend: "VW Golf VII 1.6 / 2.0 TDI (2012–2020)",
      oe: ["1K0615301AA", "5Q0615301D"],
      bestand: [
        { standort: "Dortmund", menge: 6 },
        { standort: "Dortmund-Barop", menge: 0 },
        { standort: "Dülmen", menge: 2 }
      ]
    },
    "GDB1330": {
      hersteller: "TRW",
      bezeichnung: "Bremsbelagsatz, mit Warnkontakt",
      kategorie: "Bremsen",
      specs: { "Achse": "Vorderachse", "Breite": "155,2 mm", "Höhe": "60,4 mm", "Dicke": "17,3 mm" },
      passend: "Ford Focus III / C-Max (2010–2018)",
      oe: ["1684836", "1699633"],
      bestand: [
        { standort: "Dortmund", menge: 0 },
        { standort: "Dortmund-Barop", menge: 2 },
        { standort: "Dülmen", menge: 5 }
      ]
    },
    "04E 129 620": {
      hersteller: "Mann-Filter (Art. C25114)",
      bezeichnung: "Luftfilter, Filterelement",
      kategorie: "Sonstige",
      specs: { "Länge": "246 mm", "Breite": "173 mm", "Höhe": "34 mm" },
      passend: "VW Golf VII / Audi A3 1.4 TSI / 1.6 TDI (2013–2019)",
      oe: ["04E 129 620"],
      bestand: [],
      lieferzeit: "2 Werktage"
    },
    "21652": {
      hersteller: "Sachs",
      bezeichnung: "Stoßdämpfer, Gasdruck",
      kategorie: "Stoßdämpfer",
      specs: { "Achse": "Hinterachse", "Einbaulänge": "405–615 mm", "Kolbenstangen-Ø": "11 mm" },
      passend: "Opel Astra J (2009–2015)",
      oe: ["13502037"],
      bestand: [
        { standort: "Dortmund", menge: 3 },
        { standort: "Dortmund-Barop", menge: 0 },
        { standort: "Dülmen", menge: 11 }
      ]
    }
  };

  /* Sucht zuerst exakt über die Artikelnummer, danach als Bauteil-Freitext
     (wortweise, inkl. Achse-Synonyme wie "vorne"/"hinten") — deckt beide
     "Verfügbarkeit"-Tabs ab. */
  function axisSynonyms(achse) {
    if (!achse) return "";
    var out = achse.toLowerCase();
    if (out.indexOf("vorder") !== -1) out += " vorne front";
    if (out.indexOf("hinter") !== -1) out += " hinten rear";
    return out;
  }

  function findMatch(query) {
    var q = (query || "").trim();
    if (!q) return null;
    if (demoData[q]) return { artnr: q, data: demoData[q] };

    var words = q.toLowerCase().split(/\s+/).filter(Boolean);
    var foundKey = Object.keys(demoData).find(function (key) {
      var d = demoData[key];
      var haystack = [d.hersteller, d.bezeichnung, d.kategorie, axisSynonyms(d.specs && d.specs["Achse"])]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return words.every(function (w) { return haystack.indexOf(w) !== -1; });
    });
    return foundKey ? { artnr: foundKey, data: demoData[foundKey] } : null;
  }

  function gesamtMenge(bestand) {
    return bestand.reduce(function (sum, b) { return sum + b.menge; }, 0);
  }

  function renderStockRows(bestand, hervorgehobenerStandort) {
    return bestand.map(function (b) {
      var selected = hervorgehobenerStandort && hervorgehobenerStandort !== "alle" && b.standort === hervorgehobenerStandort;
      return '<div class="' + (selected ? "is-selected" : "") + '"><span>' + b.standort + "</span><strong>" + b.menge + " Stk</strong></div>";
    }).join("");
  }

  function renderFull(data, artnr, standort, kategorie) {
    var menge = gesamtMenge(data.bestand);
    var hatBestand = menge > 0;
    var pillClass = hatBestand ? "stock-pill--ok" : "stock-pill--none";
    var pillText = hatBestand ? "Verfügbar" : (data.lieferzeit ? "Bestellware" : "Nicht auf Lager");

    var specsHtml = Object.keys(data.specs).map(function (key) {
      return "<div><span>" + key + "</span><strong>" + data.specs[key] + "</strong></div>";
    }).join("");

    var stockHtml = data.bestand.length
      ? '<div class="part-result__stock-label">Bestand je Standort</div><div class="part-result__stock">' + renderStockRows(data.bestand, standort) + "</div>"
      : '<div class="part-result__note">Aktuell an keinem Standort auf Lager — Lieferzeit ca. ' + data.lieferzeit + "</div>";

    var kategorieNote = "";
    if (kategorie && data.kategorie !== kategorie) {
      kategorieNote = '<div class="part-result__note">Hinweis: gewählte Kategorie „' + kategorie + '“ passt nicht zur Kategorie dieses Artikels („' + data.kategorie + '“) — Ergebnis trotzdem angezeigt.</div>';
    }

    return (
      '<div class="part-result">' +
      '<div class="part-result__head"><div>' +
      '<span class="part-result__hersteller">' + data.hersteller + "</span>" +
      "<h4>" + data.bezeichnung + "</h4>" +
      '<span class="part-result__artnr">Art.-Nr. ' + artnr + "</span>" +
      "</div>" +
      '<span class="stock-pill ' + pillClass + '">' + pillText + "</span>" +
      "</div>" +
      '<div class="part-result__specs">' + specsHtml + "</div>" +
      '<div class="part-result__fitment">Passend für (Beispiel): <strong>' + data.passend + "</strong></div>" +
      '<div class="part-result__oe">OE-/Vergleichsnummern: ' + data.oe.join(" · ") + "</div>" +
      stockHtml +
      kategorieNote +
      "</div>"
    );
  }

  function showResult(rawQuery) {
    var query = (rawQuery || "").trim();
    var standort = standortSelect ? standortSelect.value : "alle";
    var kategorie = kategorieSelect ? kategorieSelect.value : "";
    result.hidden = false;

    if (!query) {
      result.className = "stock-result stock-result--unknown";
      result.innerHTML = "Bitte eine Artikelnummer oder ein Bauteil eingeben, oder ein Beispiel anklicken.";
      return;
    }

    var match = findMatch(query);

    if (!match) {
      result.className = "stock-result stock-result--unknown";
      result.innerHTML = "Keine Beispieldaten für \"" + query + "\" hinterlegt — bitte eines der Beispiele anklicken.";
      return;
    }

    result.className = "stock-result";
    result.innerHTML = renderFull(match.data, match.artnr, standort, kategorie);
  }

  /* Handoff der Startseite (kein #stock-result vorhanden) zur vollen
     Verfügbarkeits-Seite: Artikel/Standort/Kategorie werden als
     URL-Parameter mitgegeben, damit "Mehr Filter" bzw. das Absenden der
     Suche nicht auf einer leeren Seite landet, sondern direkt den
     passenden Treffer zeigt. */
  var moreFiltersLink = document.getElementById("stock-more-filters");

  function buildToolUrl() {
    var params = new URLSearchParams();
    if (input.value.trim()) params.set("artnr", input.value.trim());
    if (standortSelect && standortSelect.value && standortSelect.value !== "alle") params.set("standort", standortSelect.value);
    if (kategorieSelect && kategorieSelect.value) params.set("kategorie", kategorieSelect.value);
    var query = params.toString();
    return "leistungen.html" + (query ? "?" + query : "") + "#verfuegbarkeit";
  }

  function updateMoreFiltersLink() {
    if (!moreFiltersLink) return;
    moreFiltersLink.href = buildToolUrl();
  }

  function handleSearch() {
    if (mode === "redirect") {
      if (!input.value.trim()) return;
      window.location.href = buildToolUrl();
      return;
    }
    showResult(input.value);
    updateMoreFiltersLink();
  }

  btn.addEventListener("click", handleSearch);

  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSearch();
    }
  });

  input.addEventListener("input", updateMoreFiltersLink);
  if (standortSelect) standortSelect.addEventListener("change", updateMoreFiltersLink);
  if (kategorieSelect) kategorieSelect.addEventListener("change", updateMoreFiltersLink);

  document.querySelectorAll(".example-chip").forEach(function (chip) {
    chip.addEventListener("click", function () {
      input.value = chip.dataset.artnr;
      if (standortSelect && chip.dataset.standort) standortSelect.value = chip.dataset.standort;
      if (kategorieSelect && chip.dataset.kategorie) kategorieSelect.value = chip.dataset.kategorie;
      if (mode === "redirect") {
        window.location.href = buildToolUrl();
        return;
      }
      showResult(chip.dataset.artnr);
      updateMoreFiltersLink();
    });
  });

  /* Artikelnummer-/Bauteil-Tabs auf der vollen Ansicht — rein UI-seitig,
     die Suche selbst (findMatch) deckt beide Fälle bereits ab. */
  var modeTabs = document.getElementById("stock-mode-tabs");
  var artnrLabel = document.getElementById("stock-artnr-label");
  if (modeTabs) {
    modeTabs.querySelectorAll(".tool-tab").forEach(function (tab) {
      tab.addEventListener("click", function () {
        modeTabs.querySelectorAll(".tool-tab").forEach(function (t) { t.classList.remove("is-active"); });
        tab.classList.add("is-active");
        if (tab.dataset.inputMode === "bauteil") {
          if (artnrLabel) artnrLabel.textContent = "Bauteil";
          input.placeholder = "z. B. Bremsscheibe vorne";
        } else {
          if (artnrLabel) artnrLabel.textContent = "Artikelnummer";
          input.placeholder = "z. B. 0 986 424 815";
        }
      });
    });
  }

  /* Beim Laden der vollen Ansicht: falls über den Link von der Startseite
     ein Artikel mitgegeben wurde, Felder vorbefüllen und Ergebnis sofort zeigen. */
  if (mode !== "redirect") {
    var urlParams = new URLSearchParams(window.location.search);
    var handoffArtnr = urlParams.get("artnr");
    if (handoffArtnr) {
      input.value = handoffArtnr;
      if (standortSelect && urlParams.get("standort")) standortSelect.value = urlParams.get("standort");
      if (kategorieSelect && urlParams.get("kategorie")) kategorieSelect.value = urlParams.get("kategorie");
      showResult(handoffArtnr);
    }
  }

  updateMoreFiltersLink();
});
