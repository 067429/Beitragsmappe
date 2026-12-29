/* Speichert die Beitragsmappe auf dem Gerät, damit sie ohne Internet läuft.
   Der Inhalt (mappe.dat) bleibt dabei verschlüsselt.
   Änderungen erscheinen beim zweiten Öffnen mit Internet. */
var SPEICHER = "beitragsmappe-2";
var DATEIEN = ["index.html", "start.css", "start.js", "schutz.js", "mappe.dat", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(SPEICHER).then(function (c) {
    return Promise.all(DATEIEN.map(function (d) {
      return fetch(d, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(d); return c.put(d, r); });
    }));
  }).then(function () { return self.skipWaiting(); }));
});

/* Löscht auch den Speicher der alten Version ohne Passwort */
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (k) {
    return Promise.all(k.filter(function (n) { return n.indexOf("beitragsmappe-") === 0 && n !== SPEICHER; })
      .map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  if (u.search === "?frisch" || /verwaltung\.(html|js)$/.test(u.pathname)) return;   // Verwaltung immer direkt aus dem Netz
  var basis = self.registration.scope, ziel = r.mode === "navigate" ? new URL("index.html", basis).href : u.origin + u.pathname;
  if (!DATEIEN.some(function (d) { return new URL(d, basis).href === ziel; })) return;
  e.respondWith(caches.open(SPEICHER).then(function (c) {
    return c.match(ziel).then(function (da) {
      var frisch = fetch(ziel, { cache: "no-cache" }).then(function (a) {
        if (a.ok) return c.put(ziel, a.clone()).then(function () { return a; });
        return a;
      });
      if (da) { e.waitUntil(frisch.catch(function () {})); return da; }
      return frisch;
    });
  }));
});
