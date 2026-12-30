// Recherche par idée : partir d'un mot banal et trouver plus précis dans le programme.
import { MOTS, PAR_MOT } from "./mots.js";

// Les mots banals (à gauche, le premier est affiché) et ce qui peut les remplacer.
// Les plus utiles à l'écrit d'abord : les premières idées sont proposées à l'écran.
export const IDEES = [
  ["dire, affirmer, parler, répondre", "énoncer, expliciter, rétorquer, objecter, alléguer, insinuer, marteler, stipuler, divulguer"],
  ["faire, créer, fabriquer", "élaborer, confectionner, instaurer, engendrer, amorcer, perpétrer"],
  ["problème, difficulté, obstacle, ennui, souci", "écueil, impasse, lacune, litige, désagrément, préjudice, épineux, achopper"],
  ["montrer, prouver, démontrer", "attester, étayer, corroborer, expliciter, probant, arborer"],
  ["important, essentiel, capital, principal", "prépondérant, substantiel, primauté, prévaloir, enjeu, éminent"],
  ["chose, élément, truc", "enjeu, procédé, modalité, atout, jalon, corollaire"],
  ["mais, pourtant, cependant, malgré, même si", "certes, nonobstant, quand bien même, a contrario, au demeurant, bémol"],
  ["donc, alors, en conclusion, finalement, bref", "dès lors, in fine, en substance, ipso facto, a fortiori"],
  ["demander", "solliciter, requérir, exhorter, gré, obligeance"],
  ["refuser, dire non, rejeter", "décliner, récuser, éconduire, réfuter, objecter, réticent"],
  ["accepter, dire oui, d'accord", "consentir, entériner, concéder, transiger, consensuel"],
  ["décider, choisir, décision, choix", "trancher, statuer, arbitrage, entériner, irrévocable"],
  ["aider, soutenir, aide", "épauler, prodiguer, renflouer, pallier, remédier, sollicitude"],
  ["changer, modifier, évoluer, changement", "infléchir, fluctuer, avenant"],
  ["commencer, lancer, démarrer, début", "amorcer, impulser, déployer, instaurer"],
  ["finir, terminer, arrêter, fin", "clore, parfaire, endiguer, tarir, abroger, in fine"],
  ["beaucoup, nombreux, trop, plein", "pléthore, foisonner, excédent, prolifique, recrudescence"],
  ["peu, petit, faible, léger", "infime, ténu, dérisoire, anodin, bribe, parcimonie"],
  ["grand, énorme, gros, très", "colossal, substantiel, paroxysme"],
  ["augmenter, monter, grandir, hausse", "exacerber, essor, recrudescence, étoffer, foisonner"],
  ["diminuer, baisser, réduire, baisse", "amoindrir, tempérer, édulcorer, endiguer, tarir"],
  ["causer, provoquer, entraîner, cause", "susciter, engendrer, induire, exacerber, imputable"],
  ["conséquence, résultat, effet, impact", "incidence, corollaire, retentissement, découler"],
  ["penser, croire, supposer, avis, imaginer", "présumer, postulat, conjecture, a priori, plausible, sceptique"],
  ["comprendre, expliquer, savoir", "appréhender, élucider, discerner, expliciter, vulgariser, inculquer"],
  ["voir, regarder, remarquer, trouver", "déceler, discerner, entrevoir, scruter"],
  ["clair, évident, simple", "limpide, flagrant, éloquent, concis"],
  ["compliqué, difficile, flou, confus", "abscons, opaque, équivoque, épineux, décousu, amalgame"],
  ["faux, mensonge, mentir, tromper, menteur", "fallacieux, leurrer, duplicité, sophisme, sournois, réfuter"],
  ["cacher, secret, éviter", "occulter, éluder, sous-jacent, divulguer, connivence"],
  ["honnête, juste, objectif", "intègre, probité, impartial, licite"],
  ["critiquer, reprocher, critique, reproche", "fustiger, dénigrer, grief, acerbe, déplorer"],
  ["féliciter, bravo, complimenter, compliment", "éloge, encenser, louable, émérite, plébisciter"],
  ["empêcher, bloquer, gêner, freiner", "entraver, contrecarrer, endiguer, dissuader, impasse"],
  ["convaincre, persuader, argument, preuve", "étayer, probant, corroborer, plaidoyer, exhorter, dissuader"],
  ["conseiller, proposer, recommander, idée", "préconiser, exhorter, motion, judicieux"],
  ["bon, bien, efficace, utile", "judicieux, probant, louable, efficient, atout"],
  ["mauvais, mal, dangereux, grave", "néfaste, déficient, préjudice, déplorer"],
  ["ensemble, équipe, travailler, collaborer", "concertation, de concert, fédérer, émulation, polyvalent"],
  ["diriger, organiser, chef, gérer, direction", "chapeauter, gouvernance, mandater, rationaliser, échelonner, ascendant"],
  ["argent, payer, cher, salaire, prix", "pécuniaire, onéreux, débourser, allouer, émoluments, renflouer"],
  ["manque, manquer, absence", "pénurie, lacune, déficient, tarir, à défaut de"],
  ["complet, précis, détaillé, soigné", "exhaustif, minutie, étoffer, parfaire"],
  ["vite, rapide, rapidement", "prompt, fulgurant, hâtif, incessamment, imminent"],
  ["bientôt, maintenant, déjà", "incessamment, d'ores et déjà, imminent"],
  ["reporter, retarder, attendre, hésiter, lent", "surseoir, atermoyer, tergiverser, procrastiner, languir, sine die"],
  ["durer, continuer, durable, prolonger", "pérenne, proroger, stagner, indéfectible"],
  ["court, bref, passager", "concis, éphémère, en substance"],
  ["vieux, dépassé, ancien", "obsolète, caduc"],
  ["débutant, nouveau, ignorant", "néophyte, lacune, inculquer"],
  ["doué, intelligent, compétent, expérimenté, expert", "perspicace, aguerri, émérite, érudit, polyvalent, éminent"],
  ["prudent, méfiant, douter, doute", "circonspect, sceptique, réticent, plausible"],
  ["naïf, innocent", "crédule, candeur, disculper, acquitter"],
  ["calme, tranquille, calmer, apaiser", "serein, flegmatique, conciliant, désamorcer, tempérer"],
  ["en colère, énervé, énerver, colère", "exaspérer, impétueux, acerbe"],
  ["triste, déçu, regretter, désolé, tristesse", "amertume, désarroi, déplorer, contrit"],
  ["content, heureux, joie", "euphorie, gré, serein"],
  ["gentil, aimable, poli, généreux", "affable, sollicitude, obligeance, altruiste, déférence, empathie"],
  ["hautain, méprisant, impoli", "condescendant, désinvolte, dénigrer"],
  ["bavard, long", "loquace, prolixe, redondant"],
  ["silencieux, timide, discret", "taciturne, réticent"],
  ["têtu, autoritaire, déterminé, ferme", "intransigeant, péremptoire, pugnace, coercition"],
  ["conflit, désaccord, dispute, contraire", "litige, dissension, controverse, clivage, grief, antinomique"],
  ["excuse, erreur, s'excuser, réparer, corriger", "déplorer, contrit, désagrément, remédier, pallier"],
  ["si, condition, peut-être, à condition", "le cas échéant, sous réserve de, pourvu que, dans la mesure où, à défaut de, préalable"],
  ["comme, pareil, même temps", "à l'instar de, homogène, concomitant"],
  ["différent, mélange, varié", "hétéroclite, amalgame, clivage, imbriquer"],
  ["loi, règle, interdit, autorisé, contrat", "enfreindre, déroger, licite, stipuler, promulguer, abroger, avenant"],
  ["inutile, répéter", "redondant, dérisoire, tautologie, marteler"],
  ["merci, remercier, s'il vous plaît", "gré, obligeance, solliciter"],
  ["inviter, réunion", "convier, consigner, quorum, clore, intervenant"],
].map(([banals, precis]) => ({ banals: banals.split(", "), precis: precis.split(", ") }));

export const normaliser = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/[’\u00a0]/g, (c) => (c === "’" ? "'" : " ")).toLowerCase().replace(/\s+/g, " ").trim();

// Le mot tapé, puis sans marque de féminin ou de pluriel.
const variantes = (t) => [...new Set([t, t.replace(/s$/, ""), t.replace(/es?$/, ""), t.replace(/x$/, "")])].filter((v) => v.length > 1);
const contientMot = (texte, v) => ` ${normaliser(texte).replace(/[^\p{L}\p{N}]+/gu, " ")} `.includes(` ${v} `);

// Mots du programme et du carnet, du plus proche au plus lointain.
export function chercherIdee(saisie, max = 20) {
  const t = normaliser(saisie);
  if (t.length < 2) return [];
  const v = variantes(t);
  const trouves = new Set();
  const ajouter = (test) => MOTS.forEach((m) => test(m) && trouves.add(m));
  // Le mot lui-même, puis les idées, les idées en cours de frappe, les synonymes et enfin les définitions.
  ajouter((m) => v.includes(normaliser(m.mot)));
  const idees = (test) => IDEES.filter((i) => i.banals.some((b) => test(normaliser(b)))).forEach((i) => i.precis.forEach((p) => trouves.add(PAR_MOT.get(p))));
  idees((b) => v.includes(b));
  const ideeTrouvee = IDEES.some((i) => i.banals.some((b) => v.includes(normaliser(b))));
  ajouter((m) => t.length > 2 && normaliser(m.mot).startsWith(t));
  if (t.length > 2 && !ideeTrouvee) idees((b) => b.startsWith(t));
  ajouter((m) => m.syn.some((s) => v.some((x) => contientMot(s, x))));
  if (t.length > 3 && !ideeTrouvee) ajouter((m) => v.some((x) => contientMot(m.def, x)));
  return [...trouves].slice(0, max);
}
