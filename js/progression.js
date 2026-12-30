// Progression et répétition espacée. Fonctions pures : aucune dépendance au navigateur.
import { ETAPES, auPropre } from "./atelier.js";
import { LIENS, RAISONNEMENTS } from "./relier.js";

// Nombre de jours avant la prochaine révision, selon le palier atteint.
export const INTERVALLES = [1, 3, 7, 16, 35, 90, 180];
export const PALIER_ACQUIS = 4; // à partir d'ici, le mot est considéré comme acquis
export const SERIE_REVISION = 20; // au-delà, la révision est découpée en plusieurs séries
export const SEUIL_BILAN = 0.8;

// Numéro du jour dans le fuseau local (insensible aux changements d'heure).
export function numeroJour(date = new Date()) {
  return Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
}

// mots     : suivi de chaque mot { palier, echeance, erreurs }
// journal  : activité par jour { r: réponses, j: justes, l: leçons }
// bilans   : dernier bilan de chaque module { jour, justes, total }
// carnet   : mots ajoutés par l'utilisateur
// phrases  : phrase écrite par l'utilisateur pour chaque mot, le mot reconnu entre crochets
// developpements : idées développées dans l'atelier { jour, sujet, textes }, la plus récente à la fin
// liens    : suivi de l'exercice « Relier » { niveau: réussites de suite, jour: dernier passage }
export function progressionVide() {
  return { version: 1, mots: {}, lecons: [], jours: [], derniereLecon: null, journal: {}, bilans: {}, carnet: [], phrases: {}, developpements: [], liens: {} };
}

function noterActivite(p, jour, { r = 0, j = 0, l = 0 }) {
  const a = p.journal[jour] ?? { r: 0, j: 0, l: 0 };
  return {
    ...p,
    jours: p.jours.includes(jour) ? p.jours : [...p.jours, jour],
    journal: { ...p.journal, [jour]: { r: a.r + r, j: a.j + j, l: a.l + l } },
  };
}

const nouveau = (jour) => ({ palier: 0, echeance: jour + INTERVALLES[0], erreurs: 0 });

// Fin d'une leçon : les mots entrent dans le cycle, première révision le lendemain.
export function terminerLecon(p, index, mots, jour) {
  const suivi = { ...p.mots };
  for (const mot of mots) if (!suivi[mot]) suivi[mot] = nouveau(jour);
  const lecons = p.lecons.includes(index) ? p.lecons : [...p.lecons, index];
  return noterActivite({ ...p, mots: suivi, lecons, derniereLecon: jour }, jour, { l: 1 });
}

// Mot manqué : il recule de deux paliers et revient dès le lendemain.
const manque = (s, jour) => ({ palier: Math.max(0, s.palier - 2), echeance: jour + INTERVALLES[0], erreurs: s.erreurs + 1 });

// Réponse à une révision : un palier de plus si c'est su.
export function noterRevision(p, mot, juste, jour) {
  const avant = p.mots[mot];
  if (!avant) return p;
  const palier = Math.min(avant.palier + 1, INTERVALLES.length - 1);
  const apres = juste ? { ...avant, palier, echeance: jour + INTERVALLES[palier] } : manque(avant, jour);
  return noterActivite({ ...p, mots: { ...p.mots, [mot]: apres } }, jour, { r: 1, j: juste ? 1 : 0 });
}

// Bilan de module : les mots sus gardent leur calendrier, les autres repassent en révision.
export function noterBilan(p, module, justes, total, rates, jour) {
  const suivi = { ...p.mots };
  for (const mot of rates) if (suivi[mot]) suivi[mot] = manque(suivi[mot], jour);
  return noterActivite({ ...p, mots: suivi, bilans: { ...p.bilans, [module]: { jour, justes, total } } }, jour, { r: total, j: justes });
}
export const bilanReussi = (b) => !!b && b.justes >= SEUIL_BILAN * b.total;

export function motsARevoir(p, jour) {
  return Object.keys(p.mots)
    .filter((m) => p.mots[m].echeance <= jour)
    .sort((a, b) => p.mots[a].echeance - p.mots[b].echeance || p.mots[a].palier - p.mots[b].palier);
}

export function prochaineEcheance(p) {
  const e = Object.values(p.mots).map((m) => m.echeance);
  return e.length ? Math.min(...e) : null;
}

export function prochaineLecon(p, total) {
  for (let i = 0; i < total; i++) if (!p.lecons.includes(i)) return i;
  return null;
}

// ---------- Carnet ----------

// Texte saisi ou importé : aucun caractère qui pourrait être lu comme du HTML ou comme un blanc de quiz.
export const nettoyer = (s, max) => String(s ?? "").replace(/[<>&"`[\]\\]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
export const NATURES = ["verbe", "adjectif", "nom masculin", "nom féminin", "adverbe", "locution"];

function motDuCarnet(c) {
  const mot = nettoyer(c?.mot, 40);
  const def = nettoyer(c?.def, 200);
  if (!mot || !def || !NATURES.includes(c.nature)) return null;
  let ex = nettoyer(c.ex, 240);
  // Le mot repéré dans l'exemple permet d'en faire une phrase à trou.
  const i = ex.toLowerCase().indexOf(mot.toLowerCase());
  if (i >= 0) ex = `${ex.slice(0, i)}[${ex.slice(i, i + mot.length)}]${ex.slice(i + mot.length)}`;
  return { mot, nature: c.nature, def, ex };
}

export function ajouterAuCarnet(p, saisie, jour) {
  const c = motDuCarnet(saisie);
  if (!c || p.mots[c.mot] || p.carnet.some((x) => x.mot === c.mot)) return null;
  return noterActivite({ ...p, carnet: [...p.carnet, c], mots: { ...p.mots, [c.mot]: nouveau(jour) } }, jour, {});
}

export function retirerDuCarnet(p, mot) {
  if (!p.carnet.some((c) => c.mot === mot)) return p;
  const { [mot]: _, ...mots } = p.mots;
  const { [mot]: __, ...phrases } = p.phrases;
  return { ...p, mots, phrases, carnet: p.carnet.filter((c) => c.mot !== mot) };
}

// ---------- Phrases personnelles ----------

// Même longueur que l'original, pour que les positions correspondent.
const aplatir = (s) => [...s.normalize("NFC")].map((c) => (c === "’" ? "'" : c.normalize("NFD")[0].toLowerCase())).join("");
const litteral = (s) => s.replace(/[.*+?^${}()|\\]/g, "\\$&"); // un mot du carnet peut contenir un point ou une parenthèse

// Met le mot entre crochets dans la phrase, même conjugué ou accordé : « Il a [étayé] son avis ».
// Sans correspondance sûre, la phrase est rendue telle quelle.
export function reperer(phrase, mot) {
  const texte = phrase.normalize("NFC");
  const plat = aplatir(texte);
  const cible = aplatir(mot).replace(/^s'/, "");
  const entourer = (i, n) => `${texte.slice(0, i)}[${texte.slice(i, i + n)}]${texte.slice(i + n)}`;
  if (/[ -]/.test(cible)) {
    // « à défaut de » devient aussi « à défaut d' » ou « à défaut du ».
    const fin = cible.endsWith(" de") ? "(?:'|(?:e|u|es)(?!\\p{L}))" : "(?:e|s|es)?(?!\\p{L})";
    const t = new RegExp(`(?<!\\p{L})${litteral(cible.replace(/ de$/, " d"))}${fin}`, "u").exec(plat);
    return t ? entourer(t.index, t[0].length) : texte;
  }
  const debut = cible.slice(0, Math.max(4, cible.length - 3));
  for (const { 0: forme, index } of plat.matchAll(/[\p{L}-]+/gu)) {
    const proche = cible.length <= 4 ? new RegExp(`^${litteral(cible)}(e|s|es)?$`).test(forme)
      : forme.startsWith(debut) && forme.length <= cible.length + 5;
    if (proche) return entourer(index, forme.length);
  }
  return texte;
}

export const sansCrochets = (s) => s.replace(/[[\]]/g, "");

// Une phrase vide efface la précédente.
export function noterPhrase(p, mot, saisie) {
  const { [mot]: _, ...phrases } = p.phrases;
  const texte = nettoyer(saisie, 240);
  return { ...p, phrases: texte ? { ...phrases, [mot]: reperer(texte, mot) } : phrases };
}

// ---------- Développements ----------

function unDeveloppement(d) {
  const sujet = auPropre(d?.sujet, 160);
  const textes = Array.isArray(d?.textes) ? d.textes.map((t) => auPropre(t)) : [];
  return sujet && textes.length === ETAPES.length && textes.every(Boolean) && entier(d.jour) ? { jour: d.jour, sujet, textes } : null;
}

export function noterDeveloppement(p, { sujet, textes }, jour) {
  const d = unDeveloppement({ jour, sujet, textes });
  return d ? noterActivite({ ...p, developpements: [...p.developpements, d] }, jour, {}) : p;
}
export const retirerDeveloppement = (p, i) => ({ ...p, developpements: p.developpements.filter((_, k) => k !== i) });

// ---------- Relier ----------

export function noterLien(p, cle, juste, jour) {
  const niveau = juste ? (p.liens[cle]?.niveau ?? 0) + 1 : 0;
  return noterActivite({ ...p, liens: { ...p.liens, [cle]: { niveau, jour } } }, jour, {});
}

// ---------- Suivi ----------

// Jours consécutifs d'activité. La série tient encore si la séance du jour n'est pas faite.
export function serie(p, jour) {
  const faits = new Set(p.jours);
  let j = faits.has(jour) ? jour : jour - 1;
  let n = 0;
  while (faits.has(j)) { n++; j--; }
  return n;
}

const lundiDe = (jour) => jour - ((jour + 3) % 7); // le jour 0 (1er janvier 1970) était un jeudi

// Les `n` dernières semaines, la plus ancienne d'abord, chacune du lundi au dimanche.
export function semaines(p, jour, n) {
  const faits = new Set(p.jours);
  const debut = lundiDe(jour) - 7 * (n - 1);
  return Array.from({ length: n }, (_, s) => Array.from({ length: 7 }, (_, i) => {
    const j = debut + 7 * s + i;
    return { fait: faits.has(j), aujourdhui: j === jour, futur: j > jour };
  }));
}
export const semaine = (p, jour) => semaines(p, jour, 1)[0];

export function repartition(p) {
  const r = { nouveaux: 0, enCours: 0, acquis: 0 };
  for (const { palier } of Object.values(p.mots)) r[palier >= PALIER_ACQUIS ? "acquis" : palier >= 2 ? "enCours" : "nouveaux"]++;
  return r;
}

// Taux de réussite sur les `n` derniers jours, ou null s'il n'y a pas encore de réponse.
export function reussite(p, jour, n = 30) {
  let r = 0, j = 0;
  for (const [d, a] of Object.entries(p.journal)) if (+d > jour - n && +d <= jour) { r += a.r; j += a.j; }
  return r ? { reponses: r, taux: j / r } : null;
}

// Révisions prévues aujourd'hui (retards compris) et les jours suivants.
export function chargeAVenir(p, jour, n = 7) {
  const c = Array(n).fill(0);
  for (const { echeance } of Object.values(p.mots)) if (echeance < jour + n) c[Math.max(0, echeance - jour)]++;
  return c;
}

// Jour où toutes les leçons seront vues, au rythme des quatre dernières semaines.
export function projection(p, jour, total) {
  const restantes = total - p.lecons.length;
  const faites = Object.entries(p.journal).filter(([d, a]) => a.l && +d > jour - 28 && +d <= jour);
  if (restantes <= 0 || !faites.length) return null;
  const premier = Math.min(...faites.map(([d]) => +d));
  // Au moins une semaine d'observation : trois leçons le premier jour ne font pas un rythme.
  const rythme = faites.reduce((s, [, a]) => s + a.l, 0) / Math.max(7, jour - premier + 1);
  return { jour: jour + Math.ceil(restantes / rythme), parSemaine: rythme * 7 };
}

// Mots sur lesquels on bute : au moins deux erreurs et pas encore acquis.
export function motsFragiles(p, n = 10) {
  return Object.keys(p.mots)
    .filter((m) => p.mots[m].erreurs >= 2 && p.mots[m].palier < PALIER_ACQUIS)
    .sort((a, b) => p.mots[b].erreurs - p.mots[a].erreurs)
    .slice(0, n);
}

// Entraînement libre : les mots fragiles, puis les moins bien ancrés.
export function motsAEntrainer(p, n = 10) {
  const fragiles = motsFragiles(p, n);
  const autres = Object.keys(p.mots).filter((m) => !fragiles.includes(m)).sort((a, b) => p.mots[a].palier - p.mots[b].palier);
  return [...fragiles, ...autres].slice(0, n);
}

// ---------- Sauvegarde ----------

const entier = (n) => Number.isInteger(n) && n >= 0;

// Contrôle d'une sauvegarde importée. Renvoie une progression propre, ou null si invalide.
export function validerSauvegarde(brut, motsConnus, totalLecons) {
  if (!brut || typeof brut !== "object" || brut.version !== 1) return null;
  if (!brut.mots || typeof brut.mots !== "object" || !Array.isArray(brut.lecons) || !Array.isArray(brut.jours)) return null;
  const carnet = [];
  for (const c of Array.isArray(brut.carnet) ? brut.carnet : []) {
    const m = motDuCarnet(c);
    if (m && !carnet.some((x) => x.mot === m.mot)) carnet.push(m);
  }
  const mots = {};
  for (const [mot, s] of Object.entries(brut.mots)) {
    if (!motsConnus.has(mot) && !carnet.some((c) => c.mot === mot)) continue;
    if (!s || !entier(s.palier) || !entier(s.echeance) || s.palier >= INTERVALLES.length) return null;
    mots[mot] = { palier: s.palier, echeance: s.echeance, erreurs: entier(s.erreurs) ? s.erreurs : 0 };
  }
  const journal = {};
  for (const [d, a] of Object.entries(brut.journal ?? {})) {
    if (/^\d+$/.test(d) && a && [a.r, a.j, a.l].every(entier)) journal[d] = { r: a.r, j: a.j, l: a.l };
  }
  const bilans = {};
  for (const [m, b] of Object.entries(brut.bilans ?? {})) {
    if (/^\d+$/.test(m) && b && [b.jour, b.justes, b.total].every(entier)) bilans[m] = { jour: b.jour, justes: b.justes, total: b.total };
  }
  const phrases = {};
  for (const [mot, texte] of Object.entries(brut.phrases ?? {})) {
    const t = mots[mot] && typeof texte === "string" && nettoyer(sansCrochets(texte), 240);
    if (t) phrases[mot] = reperer(t, mot);
  }
  const liens = {};
  for (const [cle, s] of Object.entries(brut.liens ?? {})) {
    if ((Object.hasOwn(LIENS, cle) || Object.hasOwn(RAISONNEMENTS, cle)) && s && entier(s.niveau) && entier(s.jour)) liens[cle] = { niveau: s.niveau, jour: s.jour };
  }
  return {
    version: 1,
    mots,
    lecons: [...new Set(brut.lecons)].filter((i) => entier(i) && i < totalLecons),
    jours: [...new Set(brut.jours)].filter(entier),
    derniereLecon: entier(brut.derniereLecon) ? brut.derniereLecon : null,
    journal,
    bilans,
    carnet: carnet.filter((c) => mots[c.mot]),
    phrases,
    developpements: (Array.isArray(brut.developpements) ? brut.developpements : []).map(unDeveloppement).filter(Boolean),
    liens,
  };
}
