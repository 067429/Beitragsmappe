/* Verwaltung: läuft komplett auf dem Gerät. Es wird nichts verschickt. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var dateien, passwort, ersetzt = null, enc = new TextEncoder(), dec = new TextDecoder();
  var WORTE = ("Adler Ahorn Ampel Anker Apfel Arena Asche Atlas Bagger Balken Balkon Ballon Banane Becher Berg Besen Biber Biene Birke Birne Blatt Blitz Block Blume Bogen Boje Bremse Brief Brille Brot Bruder Brunnen Butter Dachs Daumen Decke Delfin Diesel Distel Donner Dose Drache Eiche Eimer Eisen Elch Ente Erbse Esel Eule Fabrik Faden Fahne Falke Farbe Feder Feile Felsen Fenster Ferien Feuer Fichte Finger Fisch Flagge Flasche Flieder Flocke Fluss Forelle Fuchs Funke Gabel Garten Gewitter Giebel Gitarre Glocke Granit Grille Gurke Hafen Hafer Hagel Hammer Handtuch Harfe Hase Hebel Hecht Hecke Helm Hering Herbst Himmel Hirsch Hobel Honig Hose Hotel Hummel Husky Igel Insel Jacke Jaguar Kabel Kaffee Kajak Kakao Kamel Kamin Kanal Kanne Karotte Karte Kasten Kater Kegel Keller Kerze Kessel Kette Kiefer Kiesel Kino Kirsche Kissen Klavier Klee Koffer Kohle Komet Kompass Koralle Korb Kran Kreide Krone Kuchen Kugel Kupfer Lachs Lampe Laterne Laub Lava Leiter Lerche Linse Luchs Magnet Mandel Mantel Marder Marmor Maske Matrose Mauer Melone Messing Mond Moos Motor Muschel Nadel Nebel Nelke Nest Nordwind Nuss Oase Ofen Olive Orange Orgel Otter Palme Panda Papier Paprika Pedal Pelikan Perle Pfeffer Pfeil Pinsel Pirat Planet Pokal Polster Pumpe Quarz Quelle Rabe Radio Rakete Raupe Regal Regen Reifen Rettich Ring Ritter Robbe Roggen Rosine Rucksack Ruder Salat Salbei Sattel Schal Schaufel Schere Schiene Schnee Schuppen Segel Seife Seil Sichel Silber Socke Sofa Sommer Sonne Spaten Specht Spiegel Stiefel Storch Strand Tafel Tanne Tasse Taube Teller Tiger Tinte Tisch Tomate Tonne Traktor Traube Trommel Tulpe Tunnel Turm Ufer Vase Ventil Vulkan Waffel Wagen Wald Walnuss Wecker Welle Weste Wiese Winter Wolke Wurzel Zange Zebra Zelt Ziegel Zimt Zitrone Zucker Zunder Zwiebel").split(" ");

  document.querySelectorAll("[data-zeigen]").forEach(function (b) {
    b.onclick = function () { var p = $(b.dataset.zeigen), a = p.type === "password"; p.type = a ? "text" : "password"; b.textContent = a ? "Verbergen" : "Anzeigen"; };
  });

  $("auf").addEventListener("submit", function (e) {
    e.preventDefault();
    var k = $("aufknopf"), paket; k.disabled = true; $("auffehler").textContent = "";
    fetch("mappe.dat?frisch", { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); })
      .then(function (b) { paket = Schutz.kopf(b); return Schutz.schluessel($("alt").value, paket.salz, paket.runden); })
      .then(function (s) { return Schutz.entschluesseln(paket, s); })
      .then(function (d) {
        dateien = d; passwort = $("alt").value;
        $("daten").value = dec.decode(d["daten.js"]); bilderZeigen();
        $("auf").hidden = true; $("bereich").hidden = false;
      }).catch(function () { $("auffehler").textContent = paket ? "Das Passwort stimmt nicht." : "Keine Verbindung. Bitte Internet prüfen."; })
      .then(function () { k.disabled = false; });
  });

  $("vorschlag").onclick = function () {
    var z = crypto.getRandomValues(new Uint32Array(5)), t = [0, 1, 2, 3].map(function (i) { return WORTE[z[i] % WORTE.length]; });
    $("neu").value = t.join("-") + "-" + (10 + z[4] % 90);
  };

  /* ---------- Bilder ---------- */
  function bilderZeigen() {
    $("bilder").textContent = "";
    Object.keys(dateien).filter(function (n) { return /\.(png|jpe?g|webp)$/i.test(n); }).forEach(function (n) {
      var f = document.createElement("figure"), i = new Image(), c = document.createElement("figcaption"), b = document.createElement("button");
      i.src = URL.createObjectURL(new Blob([dateien[n]])); i.alt = ""; c.textContent = n;
      b.type = "button"; b.className = "neben"; b.textContent = "Ersetzen"; b.setAttribute("aria-label", n + " ersetzen");
      b.onclick = function () { ersetzt = n; $("datei").click(); };
      f.append(i, c, b); $("bilder").appendChild(f);
    });
  }
  $("dazu").onclick = function () { ersetzt = null; $("datei").click(); };
  $("datei").onchange = function () {
    var d = this.files[0]; this.value = ""; if (!d) return;
    var i = new Image(); i.src = URL.createObjectURL(d);
    i.onerror = function () { melden("Dieses Bild lässt sich nicht öffnen."); };
    i.onload = function () {
      // Große Fotos verkleinern, damit die Mappe schnell bleibt
      var f = Math.min(1, 1400 / Math.max(i.width, i.height)), c = document.createElement("canvas");
      c.width = Math.round(i.width * f); c.height = Math.round(i.height * f);
      var name = ersetzt || "bild-" + d.name.replace(/\.[^.]*$/, "").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, "-") + ".jpg";
      var png = /\.png$/i.test(name), x = c.getContext("2d");
      if (!png) { x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); }
      x.drawImage(i, 0, 0, c.width, c.height);
      c.toBlob(function (b) {
        b.arrayBuffer().then(function (p) {
          dateien[name] = new Uint8Array(p); bilderZeigen();
          melden(ersetzt ? "Bild ersetzt. Zum Übernehmen unten mappe.dat erstellen." : "Bild hinzugefügt. Trage bei bild: den Namen " + name + " ein.", true);
        });
      }, png ? "image/png" : "image/jpeg", .88);
    };
  };

  /* ---------- Speichern ---------- */
  function melden(t, gut) { $("meldung").textContent = t; $("meldung").className = gut ? "fehler ok" : "fehler"; }
  function pruefen(t) {
    var w = {}; new Function("window", t)(w); var D = w.BEITRAGSMAPPE;
    if (!D || !Array.isArray(D.beispiele) || !D.beispiele.length || !Array.isArray(D.intervalle) || !D.intervalle.length) throw new Error("Beispiele oder Intervalle fehlen.");
    D.beispiele.forEach(function (b) { if (!b || typeof b.monatsbeitrag !== "number" || !(b.monatsbeitrag >= 0)) throw new Error("Bei „" + ((b && b.titel) || "?") + "“ ist der Monatsbeitrag keine Zahl."); });
    D.intervalle.forEach(function (i) { if (!i || !(i.monate >= 1)) throw new Error("Ein Intervall hat keine gültige Anzahl Monate."); });
    var fehlt = D.beispiele.filter(function (b) { return b.bild && !dateien[b.bild]; })[0];
    if (fehlt) throw new Error("Das Bild „" + fehlt.bild + "“ gibt es nicht.");
  }
  $("erstellen").onclick = function () {
    var t = $("daten").value, neu = $("neu").value.trim(), k = this;
    if (neu && neu.length < 12) return melden("Das neue Passwort braucht mindestens 12 Zeichen.");
    try {
      try { pruefen(t); } catch (f) {
        if (!(f instanceof SyntaxError)) throw f;
        t = t.replace(/[“”„]/g, '"'); pruefen(t); $("daten").value = t;   // vom iPad umgewandelte Anführungszeichen
      }
    } catch (f) {
      return melden(f instanceof SyntaxError ? "Tippfehler in den Texten: Meist fehlt ein Komma oder ein Anführungszeichen." : f.message);
    }
    k.disabled = true;
    dateien["daten.js"] = enc.encode(t);
    Schutz.verschluesseln(dateien, neu || passwort).then(function (b) {
      var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([b], { type: "application/octet-stream" })); a.download = "mappe.dat";
      document.body.appendChild(a); a.click(); a.remove();
      melden("Fertig. Lade mappe.dat jetzt bei GitHub hoch." + (neu ? " Danach gilt das neue Passwort. Schreib es dir auf, es lässt sich nicht wiederherstellen." : ""), true);
    }).catch(function () { melden("Das hat nicht geklappt. Bitte Seite neu laden."); }).then(function () { k.disabled = false; });
  };
})();
