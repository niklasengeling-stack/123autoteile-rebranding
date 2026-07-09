/* Newsletter-Anmeldung — reine Demo-Logik, keine echte Anbindung an ein
   Newsletter-Tool. Zeigt nach "Absenden" nur eine Erfolgsmeldung im UI.
   Läuft sowohl für die große Sektion auf der Startseite als auch für die
   kompakte Zeile im Footer aller Seiten (beide teilen sich die Klasse
   ".newsletter-form", unterschieden über data-newsletter). */
document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll(".newsletter-form").forEach(function (form) {
    var success = form.parentElement.querySelector(".newsletter-success");
    var btn = form.querySelector("button");
    var defaultLabel = btn ? btn.textContent : "";

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var input = form.querySelector('input[type="email"]');
      if (!input || !input.value.trim()) return;

      if (btn) {
        btn.disabled = true;
        btn.textContent = "Wird angemeldet …";
      }

      setTimeout(function () {
        if (btn) {
          btn.disabled = false;
          btn.textContent = defaultLabel;
        }
        form.reset();
        if (success) {
          success.textContent = "Danke! Demo-Anmeldung erfolgreich — hier würde die echte Bestätigungsmail folgen.";
          success.style.display = "block";
        }
      }, 500);
    });
  });
});
