// Fabrication des questions. Fonctions pures, le hasard est injectable pour les tests.
import { LECONS, MODULES, MOTS, PAR_MOT } from "./mots.js";

// Du plus facile au plus exigeant : reconnaître le sens, retrouver le mot,
// le placer dans une phrase, l'écrire de mémoire.
export const TYPES = ["sens", "mot", "trou", "ecrire"];
const TYPE_PAR_PALIER = ["mot", "trou", "sens", "ecrire", "trou", "ecrire", "mot"];

// verbe, adjectif, nom ou locution (avec les adverbes, prépositions et conjonctions)
export const categorie = (m) => {
  const c = m.nature.split(" ")[0];
  return ["verbe", "adjectif", "nom"].includes(c) ? c : "locution";
};

// Deux mots trop proches ne doivent pas figurer dans la même question :
// les deux réponses seraient défendables.
export function sontProches(a, b) {
  return a.syn.includes(b.mot) || b.syn.includes(a.mot) || a.syn.some((s) => b.syn.includes(s));
}

export function melanger(liste, hasard = Math.random) {
  const t = [...liste];
  for (let i = t.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1));
    [t[i], t[j]] = [t[j], t[i]];
  }
  return t;
}

// L'exemple d'une question : le premier (celui de la fiche) ou le second.
export const exemple = (m, second) => (second && m.ex2) || m.ex || "";

// `vus` : mots déjà rencontrés, proposés en priorité pour que la bonne réponse
// ne se devine pas parce que c'est la seule familière.
export function creerQuestion(mot, type, vus = new Set(), hasard = Math.random, second = false, phrase = null) {
  const m = PAR_MOT.get(mot);
  // `phrase` : la phrase de l'utilisateur remplace l'exemple si le mot y a été reconnu.
  if (type === "trou" && phrase?.includes("[")) return { ...creerQuestion(mot, "sens", vus, hasard), type, phrase };
  if (type === "trou" && !exemple(m, second).includes("[")) type = "mot"; // mot du carnet sans exemple exploitable
  if (type === "ecrire") return { mot, type, second, choix: [] };
  const possibles = MOTS.filter((c) => c.mot !== mot && !sontProches(c, m)
    // Dans une phrase à trou, deux mots du même thème pourraient convenir.
    && (type !== "trou" || c.lecon === undefined || c.lecon !== m.lecon));
  const leurres = possibles
    .filter((c) => categorie(c) === categorie(m))
    .map((c) => ({ c, rang: hasard() + (vus.has(c.mot) ? 0 : 0.6) }))
    .sort((a, b) => a.rang - b.rang)
    .slice(0, 3)
    .map(({ c }) => c);
  return { mot, type, second, choix: melanger([m, ...leurres], hasard).map((c) => c.mot) };
}

// Quiz de leçon : le sens de chaque mot, puis chaque mot dans une phrase encore jamais lue.
export function quizLecon(mots, vus, hasard = Math.random) {
  return [
    ...melanger(mots, hasard).map((m) => creerQuestion(m, "sens", vus, hasard)),
    ...melanger(mots, hasard).map((m) => creerQuestion(m, "trou", vus, hasard, true)),
  ];
}

// Révision : une question par mot, de plus en plus exigeante à mesure que le mot s'ancre.
export function quizRevision(mots, progression, vus, hasard = Math.random) {
  return melanger(mots, hasard).map((m) => {
    const { palier } = progression.mots[m];
    return creerQuestion(m, TYPE_PAR_PALIER[palier], vus, hasard, palier >= 4, palier >= 4 ? progression.phrases?.[m] : null);
  });
}

// Bilan de module et entraînement libre : tous les types d'effort, sauf le plus facile.
export function quizMixte(mots, vus, hasard = Math.random) {
  return melanger(mots, hasard).map((m, i) => creerQuestion(m, ["trou", "mot", "ecrire"][i % 3], vus, hasard, hasard() < 0.5));
}

const simplifier = (s) => s.toLowerCase().replace(/[’']/g, "'").replace(/[\s-]+/g, " ").trim();
const sansAccent = (s) => simplifier(s).normalize("NFD").replace(/\p{M}/gu, "");

// Réponse écrite : "exact", "accent" (bon mot, accent oublié) ou "faux".
export function corriger(saisie, m) {
  const formes = [m.mot, ...(m.forme?.split(", ") ?? [])];
  if (formes.some((f) => simplifier(f) === simplifier(saisie))) return "exact";
  return formes.some((f) => sansAccent(f) === sansAccent(saisie)) ? "accent" : "faux";
}

// La mise en situation, découpée en texte et en blancs numérotés.
export function decouper(texte) {
  const mots = [];
  const morceaux = texte.split(/\[(.+?)\]/).map((t, i) => (i % 2 ? { blanc: mots.push(t) - 1 } : { texte: t }));
  return { morceaux, mots };
}

export const nouvelEtat = (questions) =>
  ({ file: questions.map((q) => ({ ...q, reprise: false })), total: questions.length, justes: 0, reussies: 0, rates: [] });

// Contrôle d'une séance interrompue (leçon ou bilan), relue depuis le stockage. Null si elle est inutilisable.
export const ETAPES_FICHES = 6; // les cinq fiches, puis « le point »
export function validerSeance(s) {
  if (!s) return null;
  const cle = LECONS[s.lecon] ? { lecon: s.lecon } : MODULES[s.bilan] ? { bilan: s.bilan } : null;
  if (!cle) return null;
  if (s.fiche !== undefined) return "lecon" in cle && Number.isInteger(s.fiche) && s.fiche >= 0 && s.fiche < ETAPES_FICHES ? { ...cle, fiche: s.fiche } : null;
  const q = s.quiz;
  const valide = q && Array.isArray(q.file) && Array.isArray(q.rates)
    && [q.total, q.justes, q.reussies].every(Number.isInteger)
    && q.rates.every((m) => PAR_MOT.has(m))
    && q.file.every((x) => x && PAR_MOT.has(x.mot) && TYPES.includes(x.type) && Array.isArray(x.choix)
      && (x.type === "ecrire" || x.choix.includes(x.mot)) && x.choix.every((c) => PAR_MOT.has(c)));
  return valide ? { ...cle, quiz: q } : null;
}
