// Met à jour la version du cache hors ligne d'après le contenu des fichiers.
// Usage : node outils/version.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";

const racine = new URL("../", import.meta.url);
const sw = new URL("sw.js", racine);

export function fichiersDuCache() {
  const liste = readFileSync(sw, "utf8").match(/FICHIERS = \[([\s\S]*?)\]/)[1];
  return [...liste.matchAll(/"(.+?)"/g)].map(([, f]) => (f === "./" ? "index.html" : f));
}

export function versionAttendue() {
  const h = createHash("sha256");
  // Les fins de ligne sont ignorées : git peut les convertir sous Windows.
  for (const f of fichiersDuCache()) h.update(f).update(readFileSync(new URL(f, racine), "latin1").replaceAll("\r\n", "\n"));
  return h.digest("hex").slice(0, 10);
}

export const versionActuelle = () => readFileSync(sw, "utf8").match(/VERSION = "(.*?)"/)[1];

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const v = versionAttendue();
  writeFileSync(sw, readFileSync(sw, "utf8").replace(/VERSION = ".*?"/, `VERSION = "${v}"`));
  console.log(`Version du cache : ${v}`);
}
