/* Ver- und Entschlüsselung der Beitragsmappe.
   AES-256-GCM, Schlüssel aus dem Passwort per PBKDF2-SHA-256.
   Aufbau von mappe.dat: "BM01" | Runden (4) | Salz (16) | IV (12) | verschlüsselter Inhalt */
(function (welt) {
  "use strict";
  var KOPF = 36, RUNDEN = 600000, enc = new TextEncoder(), dec = new TextDecoder();

  function schluessel(passwort, salz, runden) {
    return crypto.subtle.importKey("raw", enc.encode(passwort.trim().normalize("NFC")), "PBKDF2", false, ["deriveKey"])
      .then(function (k) {
        return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: salz, iterations: runden }, k,
          { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
      });
  }
  function kopf(puffer) {
    var b = new Uint8Array(puffer);
    if (b.length < KOPF + 16 || dec.decode(b.slice(0, 4)) !== "BM01") throw new Error("format");
    return { alles: b, kopf: b.slice(0, KOPF), runden: new DataView(b.buffer, b.byteOffset).getUint32(4), salz: b.slice(8, 24), iv: b.slice(24, 36) };
  }
  // dateien: { name: Uint8Array }
  function packen(dateien) {
    var namen = Object.keys(dateien), liste = enc.encode(JSON.stringify(namen.map(function (n) { return [n, dateien[n].length]; })));
    var summe = 4 + liste.length + namen.reduce(function (s, n) { return s + dateien[n].length; }, 0);
    var aus = new Uint8Array(summe), p = 4 + liste.length;
    new DataView(aus.buffer).setUint32(0, liste.length); aus.set(liste, 4);
    namen.forEach(function (n) { aus.set(dateien[n], p); p += dateien[n].length; });
    return aus;
  }
  function auspacken(b) {
    var l = new DataView(b.buffer, b.byteOffset).getUint32(0), p = 4 + l, aus = {};
    JSON.parse(dec.decode(b.slice(4, p))).forEach(function (e) { aus[e[0]] = b.slice(p, p + e[1]); p += e[1]; });
    return aus;
  }
  function verschluesseln(dateien, passwort) {
    var k = new Uint8Array(KOPF);
    k.set(enc.encode("BM01")); new DataView(k.buffer).setUint32(4, RUNDEN); crypto.getRandomValues(k.subarray(8));
    return schluessel(passwort, k.slice(8, 24), RUNDEN).then(function (s) {
      return crypto.subtle.encrypt({ name: "AES-GCM", iv: k.slice(24, 36), additionalData: k }, s, packen(dateien));
    }).then(function (c) {
      var aus = new Uint8Array(KOPF + c.byteLength); aus.set(k); aus.set(new Uint8Array(c), KOPF); return aus;
    });
  }
  function entschluesseln(paket, s) {
    return crypto.subtle.decrypt({ name: "AES-GCM", iv: paket.iv, additionalData: paket.kopf }, s, paket.alles.slice(KOPF))
      .then(function (k) { return auspacken(new Uint8Array(k)); });
  }
  welt.Schutz = { schluessel: schluessel, kopf: kopf, verschluesseln: verschluesseln, entschluesseln: entschluesseln };
})(typeof window === "undefined" ? globalThis : window);
