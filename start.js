/* Anmeldung. Der Inhalt liegt nur verschlüsselt in mappe.dat und wird erst hier,
   auf dem Gerät und mit dem richtigen Passwort, lesbar.
   Gemerkt wird nie das Passwort, sondern ein nicht auslesbarer Schlüssel mit Ablaufzeit. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var paket, dec = new TextDecoder(), bis = 0;
  var TYP = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", svg: "image/svg+xml", woff: "font/woff" };

  /* ---------- Schlüsselablage ---------- */
  function ablage(tun) {
    return new Promise(function (ja, nein) {
      var a = indexedDB.open("beitragsmappe", 1);
      a.onupgradeneeded = function () { a.result.createObjectStore("sitzung"); };
      a.onerror = function () { nein(a.error); };
      a.onsuccess = function () {
        var db = a.result, t = db.transaction("sitzung", "readwrite"), r = tun(t.objectStore("sitzung"));
        t.oncomplete = function () { db.close(); ja(r && r.result); };
        t.onerror = t.onabort = function () { db.close(); nein(t.error); };
      };
    });
  }
  var lesen = function () { return ablage(function (s) { return s.get("schluessel"); }).catch(function () {}); };
  var merken = function (w) { return ablage(function (s) { return s.put(w, "schluessel"); }).catch(function () {}); };
  var vergessen = function () { return ablage(function (s) { return s.delete("schluessel"); }).catch(function () {}); };
  var text = function (b) { return Array.from(b).join(); };

  function formular(meldung) {
    $("anmeldung").hidden = false;
    $("fehler").textContent = meldung || "";
  }

  /* ---------- Mappe anzeigen ---------- */
  function zeigen(dateien) {
    var adressen = {};
    Object.keys(dateien).forEach(function (n) {
      var typ = TYP[n.split(".").pop().toLowerCase()];
      if (typ) adressen[n] = URL.createObjectURL(new Blob([dateien[n]], { type: typ }));
    });
    window.MAPPE_DATEIEN = adressen;
    var stil = document.createElement("style");
    stil.textContent = dec.decode(dateien["design.css"]).replace(/url\("([^"]+)"\)/g, function (m, n) { return adressen[n] ? 'url("' + adressen[n] + '")' : m; });
    document.head.appendChild(stil);
    $("startdesign").remove();
    document.body.className = "";
    document.body.innerHTML = dec.decode(dateien["mappe.html"]);
    ["daten.js", "app.js"].forEach(function (n) {
      var s = document.createElement("script"); s.textContent = dec.decode(dateien[n]); document.body.appendChild(s);
    });
    return ((window.BEITRAGSMAPPE || {}).angemeldetStunden || 12) * 3600000;
  }

  window.mappeAbmelden = function () { return vergessen().then(function () { location.reload(); }); };
  window.mappeSitzungPruefen = function () { if (bis && Date.now() > bis) window.mappeAbmelden(); };
  addEventListener("pageshow", function (e) { if (e.persisted) location.reload(); });

  /* ---------- Ablauf ---------- */
  function laden() {
    return fetch("mappe.dat").then(function (r) { if (!r.ok) throw new Error("laden"); return r.arrayBuffer(); })
      .then(function (b) { paket = Schutz.kopf(b); });
  }
  if (!window.crypto || !crypto.subtle) { formular("Bitte die Seite über https:// öffnen."); $("oeffnen").disabled = true; return; }

  var bereit = laden().then(lesen).then(function (s) {
    if (!s || s.salz !== text(paket.salz) || Date.now() > s.bis) return s ? vergessen().then(function () { formular(); }) : formular();
    return Schutz.entschluesseln(paket, s.key).then(function (d) { bis = s.bis; zeigen(d); },
      function () { return vergessen().then(function () { formular(); }); });
  }).catch(function () { formular("Die Mappe konnte nicht geladen werden. Bitte Internet prüfen."); });

  $("zeigen").addEventListener("click", function () {
    var p = $("passwort"), auf = p.type === "password";
    p.type = auf ? "text" : "password"; this.textContent = auf ? "Verbergen" : "Anzeigen"; p.focus();
  });
  $("anmeldung").addEventListener("submit", function (e) {
    e.preventDefault();
    var k = $("oeffnen"), key; k.disabled = true; k.textContent = "Wird geöffnet …"; $("fehler").textContent = "";
    bereit.then(function () { return paket || laden(); }).then(function () {
      return Schutz.schluessel($("passwort").value, paket.salz, paket.runden);
    }).then(function (s) { key = s; return Schutz.entschluesseln(paket, s); }).then(function (d) {
      $("passwort").blur();
      bis = Date.now() + zeigen(d);
      return merken({ key: key, salz: text(paket.salz), bis: bis });
    }).catch(function () {
      k.disabled = false; k.textContent = "Öffnen";
      $("fehler").textContent = paket ? "Das Passwort stimmt nicht." : "Die Mappe konnte nicht geladen werden. Bitte Internet prüfen.";
      $("passwort").select();
    });
  });

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("offline.js", { updateViaCache: "none" }).catch(function () {});
})();
