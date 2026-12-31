// Accords et conjugaisons : dans une phrase à trou, toutes les réponses proposées prennent
// la forme attendue. Pour « Les analyses [corroborent] l'hypothèse », on propose « entravent »,
// pas « entraver ». La forme est déduite du mot entre crochets, rien n'est à saisir dans les cours.

const TERMINAISONS = { im: "ais ais ait ions iez aient", fu: "ai as a ons ez ont", co: "ais ais ait ions iez aient", su: "e es e ions iez ent" };
const PERSONNES = ["1s", "2s", "3s", "1p", "2p", "3p"];

// Verbes hors des deux premiers groupes : présent, radical du futur, participe passé, radical du subjonctif s'il est particulier.
const IRREGULIERS = {
  "clore": ["clos clos clôt closons closez closent", "clor", "clos"],
  "consentir": ["consens consens consent consentons consentez consentent", "consentir", "consenti"],
  "éconduire": ["éconduis éconduis éconduit éconduisons éconduisez éconduisent", "éconduir", "éconduit"],
  "enfreindre": ["enfreins enfreins enfreint enfreignons enfreignez enfreignent", "enfreindr", "enfreint"],
  "entrevoir": ["entrevois entrevois entrevoit entrevoyons entrevoyez entrevoient", "entreverr", "entrevu"],
  "induire": ["induis induis induit induisons induisez induisent", "induir", "induit"],
  "parfaire": ["parfais parfais parfait parfaisons parfaites parfont", "parfer", "parfait", "parfass"],
  "prévaloir": ["prévaux prévaux prévaut prévalons prévalez prévalent", "prévaudr", "prévalu"],
  "promouvoir": ["promeus promeus promeut promouvons promouvez promeuvent", "promouvr", "promu"],
  "requérir": ["requiers requiers requiert requérons requérez requièrent", "requerr", "requis"],
  "surseoir": ["sursois sursois sursoit sursoyons sursoyez sursoient", "surseoir", "sursis"],
};

const liste = (s) => new Set(s.split(" "));
// Verbes dont le participe passé ne s'accorde pas : jamais « stagnée » ou « découlés ».
const SANS_ACCORD = liste("achopper atermoyer découler déroger fluctuer foisonner languir prévaloir procrastiner remédier stagner statuer surseoir tergiverser transiger");
// Noms qu'on n'emploie guère au pluriel : ils n'ont rien à faire après « les » ou « des ».
const SANS_PLURIEL = liste("amertume ascendant candeur coercition complaisance concertation conjoncture connivence déférence désarroi duplicité émulation empathie essor euphorie gouvernance gré jurisprudence minutie obligeance parcimonie paroxysme pléthore primauté probité quorum recrudescence résilience sollicitude");
const TOUJOURS_PLURIEL = liste("émoluments");

const ranger = (temps, formes) => PERSONNES.map((p, i) => [`${temps}.${p}`, formes[i]]);
const ajouter = (radicaux, temps) => ranger(temps, TERMINAISONS[temps].split(" ").map((t, i) => (i === 3 || i === 4 ? radicaux[1] : radicaux[0]) + t));
const auPluriel = (s) => (/[sxz]$/.test(s) ? s : /al$/.test(s) ? s.replace(/al$/, "aux") : /eu$/.test(s) ? `${s}x` : `${s}s`);

function conjuguer(verbe) {
  const inf = verbe.replace(/^(s'|se )/, "");
  let present, futur, participe, subjonctif, nous; // `nous` : radical devant a et o
  if (IRREGULIERS[inf]) {
    const [p, f, pp, s] = IRREGULIERS[inf];
    [present, futur, participe] = [p.split(" "), f, pp];
    nous = present[3].slice(0, -3);
    subjonctif = s ? [s, s] : [present[5].slice(0, -3), nous];
  } else if (inf.endsWith("er")) {
    const radical = inf.slice(0, -2);
    nous = radical.replace(/g$/, "ge").replace(/c$/, "ç");
    // Devant un e muet : étayer donne étaie, tempérer donne tempère, marteler donne martèle.
    const muet = radical.replace(/y$/, "i").replace(/[eé](?=([^aeiouyéèê]|gu|qu|ch|gn|[bcdfgptv][lr])$)/, "è");
    present = [`${muet}e`, `${muet}es`, `${muet}e`, `${nous}ons`, `${radical}ez`, `${muet}ent`];
    futur = /é[^aeiouyéèê]+u?$/.test(radical) ? inf : `${muet}er`;
    participe = `${radical}é`;
    subjonctif = [muet, radical];
  } else if (inf.endsWith("ir") && !inf.endsWith("oir")) {
    const radical = inf.slice(0, -1);
    nous = `${radical}ss`;
    present = [`${radical}s`, `${radical}s`, `${radical}t`, `${nous}ons`, `${nous}ez`, `${nous}ent`];
    [futur, participe, subjonctif] = [inf, radical, [nous, nous]];
  } else return { inf };
  const accord = SANS_ACCORD.has(inf) ? {} : { passif: participe, "pp.fs": `${participe}e`, "pp.mp": auPluriel(participe), "pp.fp": `${participe}es` };
  return {
    inf, "pp.ms": participe, ...accord, ppr: `${nous}ant`,
    ...Object.fromEntries([
      ...ranger("pr", present),
      ...ajouter([nous, nous.replace(/ge$/, "g").replace(/ç$/, "c")], "im"),
      ...ajouter([futur, futur], "fu"), ...ajouter([futur, futur], "co"), ...ajouter(subjonctif, "su"),
    ]),
  };
}

function decliner(m) {
  const [ms, fs = ms.endsWith("e") ? ms : `${ms}e`] = m.forme?.split(", ") ?? [m.mot];
  return { ms, fs, mp: auPluriel(ms), fp: auPluriel(fs) };
}

function formesDuNom(m) {
  if (m.forme) return decliner(m);
  const g = m.nature.endsWith("féminin") ? "f" : "m";
  if (TOUJOURS_PLURIEL.has(m.mot)) return { [`${g}p`]: m.mot };
  return SANS_PLURIEL.has(m.mot) ? { [`${g}s`]: m.mot } : { [`${g}s`]: m.mot, [`${g}p`]: auPluriel(m.mot) };
}

// « à défaut de » devient « à défaut d' », « à défaut du » : les autres locutions en « de » suivent.
const formesInvariables = ({ mot }) => ({
  base: mot,
  ...(mot.endsWith(" de") && Object.fromEntries(["d'", "du", "des"].map((f) => [f, mot.replace(/de$/, f)]))),
});

const FORMES = new WeakMap();
export function formes(m) {
  if (!FORMES.has(m)) {
    const genre = m.nature.split(" ")[0];
    FORMES.set(m, genre === "verbe" ? conjuguer(m.mot) : genre === "adjectif" ? decliner(m) : genre === "nom" ? formesDuNom(m) : formesInvariables(m));
  }
  return FORMES.get(m);
}

const AUXILIAIRE = /(?<!\p{L})(ai|as|a|avons|avez|ont|avais|avait|avions|aviez|avaient|aurai|auras|aura|aurons|aurez|auront|aurait|auraient|ait|aient|avoir|ayant|suis|es|est|sommes|êtes|sont|étais|était|étions|étiez|étaient|sera|serai|seras|serons|serez|seront|serait|seraient|soit|soient|fut|furent|être|été|étant)( [\p{L}'-]+){0,2} $/iu;
// « a réfuté », mais pas « a été réfuté ».
const AVOIR = /(?<!\p{L})(ai|as|a|avons|avez|ont|avais|avait|avions|aviez|avaient|aurai|auras|aura|aurons|aurez|auront|aurait|auraient|ait|aient|avoir|ayant)( (?!été )[\p{L}'-]+){0,2} $/iu;
const lisser = (s) => s.normalize("NFC").replace(/’/g, "'");

// Les formes possibles du mot entre crochets, la plus probable en premier. Vide si aucune n'est reconnue.
// « pérenne » peut être masculin ou féminin, « amorce » une première ou une troisième personne.
export function formesAttendues(m, phrase) {
  const [avant, mot] = lisser(phrase).split(/[[\]]/);
  if (!mot) return [];
  const cles = Object.entries(formes(m)).filter(([c, f]) => c !== "passif" && f.toLowerCase() === mot.toLowerCase()).map(([c]) => c);
  // « il a enfreint » ou « quiconque enfreint » : l'auxiliaire tranche.
  const participes = cles.filter((c) => c.startsWith("pp."));
  if (!participes.length) return cles;
  if (participes.length < cles.length && !AUXILIAIRE.test(avant)) return cles.filter((c) => !participes.includes(c));
  // « a été réfuté » : au passif, un verbe comme « stagner » ne conviendrait pas.
  return participes[0] === "pp.ms" && formes(m).passif && !AVOIR.test(avant) ? ["passif"] : participes;
}

// Le mot `c` à cette même place, ou null s'il n'a pas une forme unique qui convienne à toutes les lectures.
export function accorder(c, cles) {
  const f = new Set(cles.map((cle) => formes(c)[cle] ?? formes(c).base));
  return f.size === 1 ? [...f][0] ?? null : null;
}

// « l'[essor] », « le [postulat] » : le mot doit aussi se lire correctement après ce qui précède.
export function seLitApres(phrase, forme, feminin) {
  const avant = lisser(phrase).split("[")[0].toLowerCase();
  const voyelle = /^[aeiouyàâéèêëîïôûœh]/.test(forme) && !forme.startsWith("hâti");
  if (/'$/.test(avant)) return voyelle;
  const precedent = avant.match(/(?<!\p{L})(\p{L}+) $/u)?.[1];
  if (["cet", "bel", "nouvel", "vieil"].includes(precedent)) return voyelle;
  if (["mon", "ton", "son"].includes(precedent) && feminin) return voyelle;
  return !(voyelle && ["le", "la", "de", "du", "au", "ce", "ne", "me", "te", "se", "je", "que", "ma", "ta", "sa", "beau", "nouveau", "vieux"].includes(precedent));
}
