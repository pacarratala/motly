// Lancer avec : node --test
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { LECONS, MODULES, MOTS, PAR_MOT, installerCarnet } from "../js/mots.js";
import { IDEES, chercherIdee } from "../js/idees.js";
import * as A from "../js/atelier.js";
import * as R from "../js/relier.js";
import { premierRappel, lienGoogleAgenda, fichierAgenda } from "../js/rappel.js";
import * as P from "../js/progression.js";
import { accorder, formes, formesAttendues } from "../js/formes.js";
import { creerQuestion, libelles, corriger, decouper, quizLecon, quizRevision, categorie, sontProches, nouvelEtat, validerSeance } from "../js/quiz.js";
import { versionActuelle, versionAttendue, fichiersDuCache } from "../outils/version.mjs";

const simple = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/^s'/, "");
const crochets = (t) => [...t.matchAll(/\[(.+?)\]/g)].map(([, m]) => m);
const memeMot = (forme, mot) => simple(forme).slice(0, 3) === simple(mot).slice(0, 3);

test("contenu : 12 modules de 5 leçons de 5 mots, fiches complètes, sans doublon", () => {
  assert.equal(MODULES.length, 12);
  for (const m of MODULES) assert.equal(m.lecons.length, 5, m.titre);
  for (const l of LECONS) {
    assert.equal(l.mots.length, 5, l.titre);
    assert.ok(l.point.titre && l.point.texte.length > 150, l.titre);
  }
  assert.equal(PAR_MOT.size, 300);
  for (const m of MOTS) {
    for (const c of ["mot", "phon", "nature", "def", "ex", "ex2", "reg", "astuce"]) assert.ok(m[c]?.trim(), `${m.mot} : ${c}`);
    assert.ok(m.avec.length, `${m.mot} : emplois`);
    assert.match(m.nature, /^(verbe|adjectif|nom masculin|nom féminin|adverbe|préposition|locution (adverbiale|prépositive|conjonctive))$/, m.mot);
    assert.ok(Array.isArray(m.syn) && !m.syn.includes(m.mot), m.mot);
    for (const e of [m.ex, m.ex2]) {
      assert.equal(crochets(e).length, 1, `${m.mot} : un seul mot entre crochets`);
      assert.ok(memeMot(crochets(e)[0], m.mot), `${m.mot} / ${crochets(e)[0]}`);
    }
  }
});

test("mises en situation : les cinq mots de la leçon, une fois chacun", () => {
  for (const l of LECONS) {
    const { mots, morceaux } = decouper(l.texte);
    assert.equal(new Set(mots).size, 5, l.titre);
    for (const m of l.mots) assert.ok(mots.some((f) => memeMot(f, m.mot)), `${l.titre} : ${m.mot}`);
    assert.equal(morceaux.map((x) => ("blanc" in x ? `[${mots[x.blanc]}]` : x.texte)).join(""), l.texte);
  }
});

test("questions : 4 choix distincts, la bonne réponse, aucun synonyme parmi les leurres", () => {
  for (const m of MOTS) for (const type of ["sens", "mot", "trou"]) for (let i = 0; i < 5; i++) {
    const q = creerQuestion(m.mot, type, new Set(MOTS.slice(0, 30).map((x) => x.mot)), Math.random, i % 2 === 1);
    assert.equal(new Set(q.choix).size, 4);
    assert.ok(q.choix.includes(m.mot));
    for (const c of q.choix.filter((x) => x !== m.mot)) {
      assert.equal(categorie(PAR_MOT.get(c)), categorie(m));
      assert.ok(!sontProches(PAR_MOT.get(c), m), `${m.mot} / ${c}`);
      if (type === "trou") assert.notEqual(PAR_MOT.get(c).lecon, m.lecon);
    }
  }
});

test("phrase à trou : toutes les réponses ont la forme attendue", () => {
  for (const m of MOTS) for (const second of [false, true]) {
    const ex = second ? m.ex2 : m.ex;
    const cles = formesAttendues(m, ex);
    assert.ok(cles.length, `forme non reconnue : ${ex}`);
    const q = creerQuestion(m.mot, "trou", new Set(), Math.random, second);
    assert.equal(q.type, "trou", m.mot);
    const lus = libelles(q);
    assert.equal(new Set(lus).size, 4, m.mot);
    // La bonne réponse est exactement ce que dit la phrase, et les autres sont à la même forme.
    assert.equal(lus[q.choix.indexOf(m.mot)], crochets(ex)[0].toLowerCase().replace(/’/g, "'"), ex);
    q.choix.forEach((c, i) => assert.equal(lus[i], accorder(PAR_MOT.get(c), cles.slice(0, 1)), `${ex} / ${c}`));
  }
});

test("accords : cas particuliers", () => {
  const f = (mot, cle) => formes(PAR_MOT.get(mot))[cle];
  assert.deepEqual(["étayer", "tempérer", "marteler", "alléguer", "perpétrer", "requérir"].map((v) => f(v, "pr.3s")), ["étaie", "tempère", "martèle", "allègue", "perpètre", "requiert"]);
  assert.deepEqual([f("proroger", "pr.1p"), f("amorcer", "im.3s"), f("amorcer", "im.1p"), f("déroger", "ppr")], ["prorogeons", "amorçait", "amorcions", "dérogeant"]);
  assert.deepEqual([f("impartial", "mp"), f("enjeu", "mp"), f("concis", "mp"), f("caduc", "fs")], ["impartiaux", "enjeux", "concis", "caduque"]);
  assert.deepEqual([f("stagner", "pp.fs"), f("probité", "fp"), f("lacune", "mp")], [undefined, undefined, undefined]);
  const cles = (mot, phrase) => formesAttendues(PAR_MOT.get(mot), phrase);
  assert.deepEqual(cles("enfreindre", "Il a [enfreint] la loi."), ["pp.ms"]);
  assert.deepEqual(cles("enfreindre", "Quiconque [enfreint] la loi"), ["pr.3s"]);
  assert.deepEqual(cles("abroger", "Le texte a été [abrogé]."), ["passif"]);
  assert.deepEqual(cles("étayer", "Ces chiffres [étayaient] ma thèse."), ["im.3p"]);
  // Élision : pas de « l'postulat » ni de « le essor ».
  for (let i = 0; i < 40; i++) {
    for (const x of libelles(creerQuestion("essor", "trou", new Set(), Math.random, false, "On salue l'[essor] du vélo."))) assert.match(x, /^[aeiouéèêhœ]/);
    for (const x of libelles(creerQuestion("postulat", "trou", new Set(), Math.random, false, "On part du [postulat] inverse."))) assert.match(x, /^[^aeiouéèêœ]/);
  }
  const q = creerQuestion("à défaut de", "trou", new Set(), Math.random, false, "[À défaut d’]accord, on votera.");
  assert.ok(libelles(q).includes("à défaut d'") && !libelles(q).some((x) => x.endsWith(" de")));
  // Forme inconnue dans une phrase personnelle : on revient à l'exemple de la fiche.
  const r = creerQuestion("étayer", "trou", new Set(), Math.random, true, "Il [étayassait] son avis.");
  assert.deepEqual([r.type, r.phrase, libelles(r).includes("étayer")], ["trou", undefined, true]);
});

test("quiz de leçon : chaque mot deux fois, la phrase à trou n'est pas celle de la fiche", () => {
  const mots = LECONS[0].mots.map((m) => m.mot);
  const q = quizLecon(mots, new Set(mots));
  assert.equal(q.length, 10);
  for (const m of mots) assert.deepEqual(q.filter((x) => x.mot === m).map((x) => [x.type, x.second]), [["sens", false], ["trou", true]]);
});

test("réponse écrite : accents et féminin tolérés, faute signalée", () => {
  const m = PAR_MOT.get("prépondérant");
  assert.equal(corriger(" Prépondérant ", m), "exact");
  assert.equal(corriger("prépondérante", m), "exact");
  assert.equal(corriger("preponderant", m), "accent");
  assert.equal(corriger("prépondérent", m), "faux");
  assert.equal(corriger("d’ores et déjà", PAR_MOT.get("d'ores et déjà")), "exact");
  assert.equal(corriger("sous jacent", PAR_MOT.get("sous-jacent")), "exact");
});

test("révision espacée : intervalles croissants, deux paliers perdus en cas d'erreur", () => {
  let j = 1000;
  let p = P.terminerLecon(P.progressionVide(), 0, ["étayer"], j);
  assert.deepEqual(P.motsARevoir(p, j), []);
  const ecarts = [];
  for (let i = 0; i < 8; i++) {
    const e = p.mots["étayer"].echeance;
    ecarts.push(e - j);
    j = e;
    assert.deepEqual(P.motsARevoir(p, j), ["étayer"]);
    assert.equal(quizRevision(["étayer"], p, new Set()).length, 1);
    p = P.noterRevision(p, "étayer", true, j);
  }
  assert.deepEqual(ecarts, [1, 3, 7, 16, 35, 90, 180, 180]);
  p = P.noterRevision(p, "étayer", false, j);
  assert.deepEqual(p.mots["étayer"], { palier: 4, echeance: j + 1, erreurs: 1 });
});

test("bilan de module : note gardée, mots manqués remis en révision le lendemain", () => {
  let p = P.terminerLecon(P.progressionVide(), 0, ["étayer", "réfuter"], 1000);
  p = P.noterBilan(p, 0, 20, 25, ["étayer"], 1010);
  assert.ok(P.bilanReussi(p.bilans[0]));
  assert.ok(!P.bilanReussi({ justes: 19, total: 25 }));
  assert.ok(!P.bilanReussi(undefined));
  assert.deepEqual([p.mots["étayer"].echeance, p.mots["réfuter"].echeance], [1011, 1001]);
  assert.deepEqual(P.reussite(p, 1010), { reponses: 25, taux: 0.8 });
});

test("suivi : charge à venir, projection et mots fragiles", () => {
  let p = P.progressionVide();
  assert.equal(P.projection(p, 1000, 60), null);
  for (let i = 0; i < 10; i++) p = P.terminerLecon(p, i, LECONS[i].mots.map((m) => m.mot), 1000 + i);
  assert.equal(P.projection(p, 1009, 60).jour, 1059);
  assert.equal(P.chargeAVenir(p, 1009).reduce((a, b) => a + b), 50);
  assert.deepEqual(P.chargeAVenir(p, 1009).slice(0, 3), [45, 5, 0]);
  for (let i = 0; i < 2; i++) p = P.noterRevision(p, "réfuter", false, 1010 + i);
  assert.deepEqual(P.motsFragiles(p), ["réfuter"]);
  assert.equal(P.motsAEntrainer(p).length, 10);
  assert.deepEqual(P.repartition(p), { nouveaux: 50, enCours: 0, acquis: 0 });
});

test("carnet : le mot suit les révisions, texte nettoyé, retrait complet", () => {
  const saisie = { mot: "sérendipité", nature: "nom féminin", def: "Faire une <b>découverte</b> par hasard.", ex: "La sérendipité a donné la pénicilline." };
  let p = P.ajouterAuCarnet(P.progressionVide(), saisie, 1000);
  assert.equal(p.mots["sérendipité"].echeance, 1001);
  assert.ok(!/[<>]/.test(p.carnet[0].def));
  assert.equal(p.carnet[0].ex, "La [sérendipité] a donné la pénicilline.");
  assert.equal(P.ajouterAuCarnet(p, saisie, 1000), null);
  assert.equal(P.ajouterAuCarnet(p, { mot: "x", nature: "verbe", def: " " }, 1000), null);
  assert.deepEqual(P.validerSauvegarde(JSON.parse(JSON.stringify(p)), PAR_MOT, 60), p);
  installerCarnet(p.carnet);
  assert.equal(creerQuestion("sérendipité", "trou").choix.length, 4);
  installerCarnet([{ mot: "xylo", nature: "verbe", def: "d", ex: "" }]);
  assert.ok(!PAR_MOT.has("sérendipité"));
  assert.equal(creerQuestion("xylo", "trou").type, "mot");
  installerCarnet([]);
  assert.equal(MOTS.length, 300);
  p = P.retirerDuCarnet(p, "sérendipité");
  assert.deepEqual([p.mots, p.carnet], [{}, []]);
});

test("leçons dans l'ordre, puis plus rien", () => {
  let p = P.progressionVide();
  for (let i = 0; i < 20; i++) {
    assert.equal(P.prochaineLecon(p, 20), i);
    p = P.terminerLecon(p, i, [], 1);
  }
  assert.equal(P.prochaineLecon(p, 20), null);
});

test("série de jours", () => {
  const p = { ...P.progressionVide(), jours: [5, 7, 8, 9] };
  assert.equal(P.serie(p, 9), 3);
  assert.equal(P.serie(p, 10), 3);
  assert.equal(P.serie(p, 11), 0);
});

test("numéro de jour : +1 chaque jour, y compris aux changements d'heure", () => {
  for (let i = 0; i < 800; i++) {
    const a = P.numeroJour(new Date(2026, 0, 1 + i, 0, 5));
    assert.equal(P.numeroJour(new Date(2026, 0, 1 + i, 23, 55)), a);
    assert.equal(P.numeroJour(new Date(2026, 0, 2 + i, 0, 5)), a + 1);
  }
});

test("semaine : du lundi au dimanche", () => {
  const mardi = P.numeroJour(new Date(2026, 11, 29));
  const s = P.semaine({ ...P.progressionVide(), jours: [mardi - 1, mardi - 2] }, mardi);
  assert.deepEqual(s.map((d) => d.aujourdhui), [false, true, false, false, false, false, false]);
  assert.deepEqual(s.map((d) => d.fait), [true, false, false, false, false, false, false]);
});

test("leçon interrompue : reprise fidèle, données abîmées ignorées", () => {
  const mots = LECONS[0].mots.map((m) => m.mot);
  const quiz = nouvelEtat(quizLecon(mots, new Set(mots)));
  for (const s of [{ lecon: 3, fiche: 5 }, { lecon: 0, quiz }, { bilan: 11, quiz }]) assert.deepEqual(validerSeance(JSON.parse(JSON.stringify(s))), s);
  for (const s of [null, {}, { lecon: 60, fiche: 0 }, { lecon: 0, fiche: 6 }, { bilan: 2, fiche: 1 }, { lecon: 0 }, { lecon: 0, quiz: { ...quiz, file: [{ mot: "xyz" }] } }]) assert.equal(validerSeance(s), null);
});

test("couleurs : textes lisibles en clair et en sombre (contraste d'au moins 4,5)", () => {
  const css = readFileSync(new URL("../style.css", import.meta.url), "utf8");
  const lum = (h) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const blocs = css.split("prefers-color-scheme: dark").map((b) => Object.fromEntries([...b.matchAll(/--(\w+): (#\w{6})/g)].map(([, n, v]) => [n, v]).reverse()));
  for (const b of blocs) for (const texte of ["encre", "gris", "rouge", "juste"]) {
    const [x, y] = [lum(b[texte]), lum(b.fond)].sort((m, n) => n - m);
    assert.ok((x + 0.05) / (y + 0.05) >= 4.5, `${texte} ${b[texte]} / ${b.fond}`);
  }
});

test("sauvegarde : une copie de l'ancienne version reste lisible", () => {
  const ancienne = { version: 1, mots: { "étayer": { palier: 2, echeance: 1000 } }, lecons: [0], jours: [990] };
  const p = P.validerSauvegarde(ancienne, PAR_MOT, 60);
  assert.deepEqual(p.mots["étayer"], { palier: 2, echeance: 1000, erreurs: 0 });
  assert.deepEqual([p.journal, p.bilans, p.carnet], [{}, {}, []]);
});

test("sauvegarde : aller-retour fidèle, fichiers invalides refusés", () => {
  const p = P.terminerLecon(P.progressionVide(), 0, ["étayer", "réfuter"], 1000);
  assert.deepEqual(P.validerSauvegarde(JSON.parse(JSON.stringify(p)), PAR_MOT, 20), p);
  const mauvais = [null, 3, [], {}, { version: 2 }, { ...p, lecons: "x" }, { ...p, mots: { "étayer": { palier: 99, echeance: 1 } } }, { ...p, mots: { "étayer": { palier: 0, echeance: "<b>" } } }];
  for (const m of mauvais) assert.equal(P.validerSauvegarde(m, PAR_MOT, 20), null);
});

test("hors ligne : fichiers présents et version à jour (sinon : node outils/version.mjs)", () => {
  for (const f of fichiersDuCache()) assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), f);
  assert.equal(versionActuelle(), versionAttendue());
});

test("phrases : le mot est retrouvé conjugué ou accordé, sinon la phrase reste intacte", () => {
  const cas = [
    ["Il a étayé son avis.", "étayer", "Il a [étayé] son avis."],
    ["Ces chiffres étayent ma thèse.", "étayer", "Ces chiffres [étayent] ma thèse."],
    ["Une part prépondérante du budget", "prépondérant", "Une part [prépondérante] du budget"],
    ["Cela s’est avéré faux.", "s'avérer", "Cela s’est [avéré] faux."],
    ["Dans la réunion, d’ores et déjà, tout est prêt.", "d'ores et déjà", "Dans la réunion, [d’ores et déjà], tout est prêt."],
    ["De bon gré, malgré la grève", "gré", "De bon [gré], malgré la grève"],
    ["À défaut d’accord, on votera.", "à défaut de", "[À défaut d’]accord, on votera."],
    ["Une cause sous-jacente", "sous-jacent", "Une cause [sous-jacente]"],
    ["Un mot (rare", "mot (rare", "Un [mot (rare]"],
    ["Rien à voir ici.", "étayer", "Rien à voir ici."],
  ];
  for (const [saisie, mot, attendu] of cas) assert.equal(P.reperer(saisie, mot), attendu);
  // Les exemples du programme servent de banc d'essai : aucun mauvais repérage.
  let ok = 0;
  for (const m of MOTS) for (const ex of [m.ex, m.ex2]) {
    const r = P.reperer(P.sansCrochets(ex), m.mot);
    if (r.includes("[")) { ok++; assert.equal(r, ex.normalize("NFC")); }
  }
  assert.ok(ok >= 570, `${ok} exemples reconnus sur 600`);
});

test("phrases : gardées, relues, utilisées en révision et effacées", () => {
  const mots = LECONS[0].mots.map((m) => m.mot);
  let p = P.terminerLecon(P.progressionVide(), 0, mots, 1000);
  p = P.noterPhrase(p, "étayer", "J'ai <i>étayé</i> mon avis [avec] des faits.");
  assert.equal(p.phrases["étayer"], "J'ai i [étayé] /i mon avis avec des faits.");
  assert.deepEqual(P.validerSauvegarde(JSON.parse(JSON.stringify(p)), PAR_MOT, 60), p);
  const q = creerQuestion("étayer", "trou", new Set(), Math.random, true, p.phrases["étayer"]);
  assert.deepEqual([q.type, q.phrase, q.choix.length, q.choix.includes("étayer")], ["trou", p.phrases["étayer"], 4, true]);
  assert.equal(creerQuestion("étayer", "trou", new Set(), Math.random, true, "Sans le mot").phrase, undefined);
  p.mots["étayer"].palier = 4;
  assert.equal(quizRevision(["étayer"], p, new Set())[0].phrase, p.phrases["étayer"]);
  assert.deepEqual(P.noterPhrase(p, "étayer", " ").phrases, {});
});

test("recherche par idée : mots connus, résultats pertinents", () => {
  for (const { banals, precis } of IDEES) {
    for (const mot of precis) assert.ok(PAR_MOT.has(mot), mot);
    for (const b of banals) assert.ok(precis.every((mot) => chercherIdee(b, 99).some((m) => m.mot === mot)), b);
  }
  assert.equal(chercherIdee("dire")[0].mot, "énoncer");
  assert.equal(chercherIdee("PROBLEMES")[0].mot, "écueil");
  assert.equal(chercherIdee("etayer")[0].mot, "étayer");
  assert.deepEqual([chercherIdee(""), chercherIdee("d"), chercherIdee("zzzz")], [[], [], []]);
});

test("rappel : premier rendez-vous à venir, répété chaque jour", () => {
  const midi = new Date(2026, 11, 31, 12, 0);
  assert.equal(premierRappel("08:00", midi).getTime(), new Date(2027, 0, 1, 8, 0).getTime());
  assert.equal(premierRappel("18:30", midi).getTime(), new Date(2026, 11, 31, 18, 30).getTime());
  const u = new URL(lienGoogleAgenda("23:55", "https://x/", midi, "Europe/Paris"));
  assert.deepEqual([u.searchParams.get("dates"), u.searchParams.get("recur")], ["20261231T235500/20270101T000500", "RRULE:FREQ=DAILY"]);
  const ics = fichierAgenda("08:00", "https://pacarratala.github.io/motly/", midi);
  for (const l of ["DTSTART:20270101T080000", "RRULE:FREQ=DAILY", "TRIGGER:PT0M"]) assert.ok(ics.includes(`\r\n${l}\r\n`), l);
  assert.ok(ics.split("\r\n").every((l) => Buffer.byteLength(l) <= 75));
});

test("développer : sujets, étapes et relances complets", () => {
  assert.equal(new Set(A.SUJETS).size, A.SUJETS.length);
  for (const s of A.SUJETS) assert.ok(s.endsWith("?") && s.length <= 160, s);
  assert.equal(A.ETAPES.length, 4);
  for (const e of A.ETAPES) assert.ok(e.formules.length >= 4 && e.formules.some((f) => e.exemple.startsWith(f)), e.nom);
  const tirage = A.tirerRelances(() => 0.99);
  assert.deepEqual(tirage.map((r, i) => A.RELANCES[i].includes(r)), [true, true, true]);
  assert.equal(A.choisirSujet(A.SUJETS.slice(1)), A.SUJETS[0]);
  assert.notEqual(A.choisirSujet(A.SUJETS, A.SUJETS[0], () => 0), A.SUJETS[0]);
});

test("développer : insertion d'une formule ou d'un mot dans la phrase", () => {
  const cas = [
    ["", 0, 0, "Je pense que", "Je pense que ", 13],
    ["c'est utile", 0, 0, "En effet,", "En effet, c'est utile", 10],
    ["Il faut agir.", 13, 13, "Dès lors,", "Il faut agir. Dès lors, ", 24],
    ["Il faut agir,", 13, 13, "Je pense que", "Il faut agir, je pense que ", 27],
    ["Voici un problème.", 9, 17, "écueil", "Voici un écueil.", 15],
    ["C'est l'", 8, 8, "enjeu", "C'est l'enjeu ", 14],
  ];
  for (const [texte, d, f, ajout, attendu, position] of cas) assert.deepEqual(A.inserer(texte, d, f, ajout), { texte: attendu, position });
  assert.equal(A.amorce("La semaine dernière, j'ai terminé, en une matinée"), "La semaine dernière, j'ai terminé…");
  assert.equal(A.enTexte(["Un", "Deux.", "Trois ?"]), "Un. Deux. Trois ?");
});

test("développer : brouillon repris, développement gardé, relu et supprimé", () => {
  const textes = ["Un", "Deux", "Trois <b>", "Quatre"];
  assert.deepEqual(A.validerBrouillon({ sujet: "S ?", textes, etape: 5 }), { sujet: "S ?", textes, etape: 5 });
  assert.equal(A.validerBrouillon({ sujet: "S ?", textes: ["Un", " ", "", ""], etape: 4 }).etape, 1);
  for (const b of [null, {}, { sujet: "S", textes: ["a"], etape: 0 }, { sujet: "S", textes, etape: 6 }, { sujet: "", textes, etape: 0 }]) assert.equal(A.validerBrouillon(b), null);
  const p = P.noterDeveloppement(P.progressionVide(), { sujet: "S ?", textes, etape: 5 }, 1000);
  assert.deepEqual([p.developpements, p.jours], [[{ jour: 1000, sujet: "S ?", textes }], [1000]]);
  assert.deepEqual(P.validerSauvegarde(JSON.parse(JSON.stringify(p)), PAR_MOT, 60), p);
  assert.deepEqual(P.retirerDeveloppement(p, 0).developpements, []);
  assert.deepEqual(P.validerSauvegarde({ ...p, developpements: [3, { sujet: "x" }] }, PAR_MOT, 60).developpements, []);
  assert.deepEqual(P.noterDeveloppement(p, { sujet: "S", textes: ["", "", "", ""] }, 1001), p);
});

test("relier : deux phrases par enchaînement, réponses distinctes et sans indice grammatical", () => {
  for (const c of Object.keys(R.LIENS)) assert.equal(R.PHRASES.filter((p) => p.cle === c).length, 2, c);
  for (const { cle, texte, faux } of R.PHRASES) {
    assert.ok(R.LIENS[cle], cle);
    assert.equal(crochets(texte).length, 1, texte);
    const choix = [cle, ...faux];
    assert.equal(new Set(choix).size, 4, texte);
    const suite = texte.split("]")[1];
    // « bien que, » ou « puisque il » trahiraient la mauvaise réponse.
    if (/^,/.test(suite)) assert.ok(choix.every((c) => !/que$/.test(c)), texte);
    if (/^ [aeiouyhéèêàâîôœ]/i.test(suite)) assert.ok(choix.every((c) => !/(que| de)$/.test(c)), texte);
  }
  for (const [titre, phrases] of Object.entries(R.RAISONNEMENTS)) assert.equal(new Set(phrases).size, 4, titre);
});

test("relier : série de sept, les ratés d'abord, raisonnements toujours mélangés", () => {
  for (let i = 0; i < 200; i++) {
    const s = R.tirerSerie({});
    assert.deepEqual(s.map((q) => q.type), ["lien", "lien", "lien", "ordre", "lien", "lien", "ordre"]);
    assert.equal(new Set(s.map((q) => q.cle)).size, 7);
    for (const q of s) {
      if (q.type === "lien") assert.ok(q.choix.includes(q.cle) && q.choix.length === 4);
      else { assert.notDeepEqual(q.ordre, [0, 1, 2, 3]); assert.deepEqual([...q.ordre].sort(), [0, 1, 2, 3]); }
    }
    assert.ok(R.refaire(s[3]).reprise);
  }
  const vus = Object.fromEntries(Object.keys(R.LIENS).map((c) => [c, { niveau: 2, jour: 1000 }]));
  vus["or"] = { niveau: 0, jour: 1000 };
  vus["certes"] = { niveau: 2, jour: 900 };
  assert.deepEqual(R.tirerSerie(vus).slice(0, 2).map((q) => q.cle), ["or", "certes"]);
  assert.equal(R.maitrises(vus), 23);
});

test("relier : suivi enregistré, remis à zéro après une erreur, relu depuis une sauvegarde", () => {
  let p = P.noterLien(P.noterLien(P.progressionVide(), "or", true, 1000), "or", true, 1001);
  assert.deepEqual([p.liens, p.jours], [{ or: { niveau: 2, jour: 1001 } }, [1000, 1001]]);
  assert.deepEqual(P.validerSauvegarde(JSON.parse(JSON.stringify(p)), PAR_MOT, 60), p);
  p = P.noterLien(p, "or", false, 1002);
  assert.deepEqual(p.liens.or, { niveau: 0, jour: 1002 });
  assert.deepEqual(P.validerSauvegarde({ ...p, liens: { inconnu: { niveau: 1, jour: 1 }, or: { niveau: "x", jour: 1 } } }, PAR_MOT, 60).liens, {});
});
