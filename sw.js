// Fonctionnement hors ligne : tous les fichiers sont copiés à l'installation.
// VERSION est calculée par `node outils/version.mjs`, à relancer après chaque modification.
const VERSION = "2efec30168";
const CACHE = `cinq-mots-${VERSION}`;
const FICHIERS = [
  "./",
  "style.css",
  "js/app.js",
  "js/mots.js",
  "js/cours/01.js",
  "js/cours/02.js",
  "js/cours/03.js",
  "js/cours/04.js",
  "js/cours/05.js",
  "js/cours/06.js",
  "js/cours/07.js",
  "js/cours/08.js",
  "js/cours/09.js",
  "js/cours/10.js",
  "js/cours/11.js",
  "js/cours/12.js",
  "js/atelier.js",
  "js/formes.js",
  "js/idees.js",
  "js/progression.js",
  "js/quiz.js",
  "js/rappel.js",
  "js/relier.js",
  "manifest.webmanifest",
  "icones/icone-192.png",
  "icones/icone-512.png",
  "icones/icone-masque-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: "reload" }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((cles) => Promise.all(cles.filter((c) => c.startsWith("cinq-mots-") && c !== CACHE).map((c) => caches.delete(c))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE)
    .then((c) => c.match(e.request.mode === "navigate" ? "./" : e.request))
    .then((r) => r ?? fetch(e.request)));
});
