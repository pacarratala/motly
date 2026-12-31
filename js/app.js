import { LECONS, MODULES, MOTS, PAR_MOT, TOTAL, installerCarnet, leconsDuModule } from "./mots.js";
import * as P from "./progression.js";
import { IDEES, chercherIdee } from "./idees.js";
import * as A from "./atelier.js";
import * as R from "./relier.js";
import { fichierAgenda, lienGoogleAgenda } from "./rappel.js";
import { quizLecon, quizRevision, quizMixte, creerQuestion, nouvelEtat, validerSeance, exemple, libelles, corriger, decouper, melanger } from "./quiz.js";

// Premier nom de l'application. À ne pas changer : la progression enregistrée serait perdue.
const CLE = "cinq-mots";
const CLE_SEANCE = "cinq-mots-seance";
const CLE_ATELIER = "cinq-mots-atelier";
const vue = document.getElementById("vue");
const jour = () => P.numeroJour();

// ---------- Stockage ----------

function lire(cle, valider) {
  try { return valider(JSON.parse(localStorage.getItem(cle))); } catch { return null; }
}

let progression = lire(CLE, (b) => P.validerSauvegarde(b, PAR_MOT, LECONS.length)) ?? P.progressionVide();
installerCarnet(progression.carnet);

function enregistrer(p) {
  progression = p;
  try {
    localStorage.setItem(CLE, JSON.stringify(p));
  } catch {
    alert("La progression n'a pas pu être enregistrée : le stockage du téléphone est plein ou bloqué.");
  }
}

// Séance interrompue : on peut quitter à tout moment et reprendre au même endroit.
function seanceEnCours() {
  const s = lire(CLE_SEANCE, validerSeance);
  return s && !progression.lecons.includes(s.lecon) ? s : null;
}
function garderSeance(s) {
  try { localStorage.setItem(CLE_SEANCE, JSON.stringify(s)); } catch { /* confort seulement */ }
}
const oublierSeance = () => localStorage.removeItem(CLE_SEANCE);

// ---------- Aides d'affichage ----------

const echapper = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const pluriel = (n, un, plusieurs = un + "s") => `${n} ${n > 1 ? plusieurs : un}`;
const phrase = (ex) => echapper(ex).replace(/\[(.+?)\]/, "<mark>$1</mark>");
const phraseTrou = (ex) => echapper(ex).replace(/\[(.+?)\]/, '<span class="trou" role="img" aria-label="mot manquant"></span>');
// Typographie française : espaces insécables et apostrophes courbes.
const typo = (html) => html.replace(/ ([?!:;»])/g, "\u00a0$1").replace(/« /g, "«\u00a0").replace(/'|&#39;/g, "’");
const sansAccent = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/['’\u00a0]/g, " ").toLowerCase();
const initiale = (m) => sansAccent(m.mot).replace(/^s /, "").match(/[a-z]/)?.[0] ?? "a";

const TRACES = {
  fermer: '<path d="M6 6l12 12M18 6L6 18"/>',
  retour: '<path d="M15 5l-7 7 7 7"/>',
  suite: '<path d="M9 5l7 7-7 7"/>',
  reglages: '<path d="M4 8h9M19 8h1M4 16h1M11 16h9"/><circle cx="16" cy="8" r="2.5"/><circle cx="8" cy="16" r="2.5"/>',
  jour: '<path d="M6 3.5h12v17l-6-4.5-6 4.5z"/>',
  lecons: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.5M4 12h.5M4 18h.5"/>',
  mots: '<path d="M5 5.5A2.5 2.5 0 0 1 7.5 3H19v15H7.5A2.5 2.5 0 0 0 5 20.5zM5 20.5A2.5 2.5 0 0 0 7.5 21H19v-3"/>',
  juste: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  suivi: '<path d="M5 20v-6M12 20V9M19 20V4"/>',
  son: '<path d="M5 9.5v5h3.5L13 18V6L8.5 9.5zM16.5 9a4 4 0 0 1 0 6"/>',
  exercer: '<path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19zM13.5 7l3.5 3.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  loupe: '<circle cx="11" cy="11" r="6"/><path d="M15.5 15.5L20 20"/>',
};
const icone = (nom) => `<svg class="icone" viewBox="0 0 24 24" aria-hidden="true">${TRACES[nom]}</svg>`;

const barreEtat = document.querySelector('meta[name="theme-color"]');

let quitter = null; // ce qu'un écran doit arrêter avant de disparaître : micro, chronomètre

// `genre` choisit la mise en page ; `onglet` affiche la navigation du bas.
function afficher(html, { genre = "", onglet = null } = {}) {
  quitter?.();
  quitter = null;
  vue.className = genre;
  vue.innerHTML = typo(html + (onglet ? navigation(onglet) : ""));
  window.scrollTo(0, 0);
  vue.querySelector("h1")?.focus({ preventScroll: true });
  accorderBarreEtat();
}

// La barre d'état du téléphone prend la couleur de la page.
function accorderBarreEtat() {
  barreEtat.content = getComputedStyle(document.body).backgroundColor;
}
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", accorderBarreEtat);

const navigation = (actif) => `
  <nav aria-label="Navigation principale">${[["#/", "jour", "Aujourd'hui"], ["#/lecons", "lecons", "Leçons"], ["#/exercer", "exercer", "S'exercer"], ["#/mots", "mots", "Dictionnaire"], ["#/suivi", "suivi", "Suivi"]]
    .map(([h, i, t]) => `<a href="${h}" ${h === actif ? 'aria-current="page"' : ""}>${icone(i)}<span>${t}</span></a>`).join("")}</nav>`;

// Une colonne de dictionnaire : un mot par ligne, séparés par un filet.
const colonne = (mots, href, mention = (m) => `<i>${m.nature}</i>`) => {
  const lignes = mots.slice(0, 5).map((m) => `<span class="ligne"><b>${m.mot}</b>${mention(m)}</span>`).join("");
  return href ? `<a class="colonne" href="${href}">${lignes}</a>` : `<div class="colonne">${lignes}</div>`;
};
const resteDe = (mots) => (mots.length > 5 ? `<p class="reste">et ${pluriel(mots.length - 5, "autre")}</p>` : "");

const ligne = (titre, contenu) => (contenu?.length ? `<div><dt>${titre}</dt><dd>${Array.isArray(contenu) ? contenu.join(", ") : contenu}</dd></div>` : "");
const details = (m, complet = false) => `
  <p class="def">${m.def}</p>
  ${m.ex ? `<p class="exemple">${phrase(m.ex)}</p>` : ""}
  ${complet && m.ex2 ? `<p class="exemple">${phrase(m.ex2)}</p>` : ""}
  <dl>
    ${complet && progression.phrases[m.mot] ? ligne("Ta phrase", `<span class="exemple">${phrase(progression.phrases[m.mot])}</span>`) : ""}
    ${ligne("On dit", m.avec)}
    ${ligne("Synonymes", m.syn)}
    ${ligne("Contraire", m.ant)}
    ${ligne("Famille", m.fam)}
    ${ligne("Emploi", m.reg)}
    ${ligne("À retenir", m.astuce)}
  </dl>`;

const nature = (m) => {
  const feminin = m.forme?.split(", ")[1];
  return `${m.phon ? `<span class="phon" aria-hidden="true">[${m.phon}]</span> ` : ""}<i>${m.nature}${feminin ? `, féminin ${feminin}` : ""}</i>`;
};

// Prononciation par la voix du téléphone.
const ecouter = (m) => ("speechSynthesis" in window
  ? `<button class="rond son" data-dire="${echapper(m.mot)}" aria-label="Écouter la prononciation">${icone("son")}</button>` : "");
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-dire]");
  if (!b) return;
  speechSynthesis.cancel();
  const parole = new SpeechSynthesisUtterance(b.dataset.dire);
  parole.lang = "fr-FR";
  parole.rate = 0.9;
  speechSynthesis.speak(parole);
});

const dansJours = (d) => (d <= 1 ? "demain" : `dans ${d} jours`);

// ---------- Aujourd'hui ----------

// Une seule action principale à la fois : réviser, puis faire le bilan, puis découvrir.
function accueil() {
  const j = jour();
  const aRevoir = P.motsARevoir(progression, j).map((m) => PAR_MOT.get(m));
  const enCours = seanceEnCours();
  const index = enCours?.lecon ?? P.prochaineLecon(progression, LECONS.length);
  const lecon = LECONS[index];
  const motsDe = (i) => MOTS.filter((m) => m.lecon === i);
  const lien = `#/lecon/${index}`;
  const prochaine = P.prochaineEcheance(progression);
  const serie = P.serie(progression, j);
  const debut = !progression.jours.length;
  const bilanDu = enCours?.bilan ?? MODULES.findIndex((_, i) => moduleFini(i) && !progression.bilans[i]);

  let bloc;
  if (aRevoir.length) {
    const serieEntiere = aRevoir.length <= P.SERIE_REVISION;
    bloc = {
      titre: `${pluriel(aRevoir.length, "mot")} à revoir`,
      texte: serieEntiere ? "Un passage rapide pour les fixer en mémoire." : `On commence par les ${P.SERIE_REVISION} plus urgents.`,
      corps: colonne(aRevoir, "#/revision") + resteDe(aRevoir),
      actions: `<a class="bouton" href="#/revision">Réviser</a>
        ${lecon ? `<a class="lien" href="${lien}">${enCours?.lecon !== undefined ? "Reprendre" : "Passer à"} la leçon « ${lecon.titre} »</a>` : ""}`,
    };
  } else if (bilanDu >= 0 && (enCours?.bilan !== undefined || progression.derniereLecon !== j)) {
    bloc = {
      titre: "L'heure du bilan",
      texte: `Tu as terminé le module « ${MODULES[bilanDu].titre} ». 25 questions pour vérifier ce qui reste, environ 6 minutes.`,
      corps: colonne(leconsDuModule(bilanDu).map((i) => ({ mot: LECONS[i].titre })), `#/bilan/${bilanDu}`, () => icone("juste")),
      actions: `<a class="bouton" href="#/bilan/${bilanDu}">${enCours ? "Reprendre le bilan" : "Commencer le bilan"}</a>
        ${lecon ? `<a class="lien" href="${lien}">Plus tard, passer à « ${lecon.titre} »</a>` : ""}`,
    };
  } else if (!lecon) {
    bloc = {
      titre: "Tout est découvert",
      texte: `Les ${TOTAL} mots du programme sont dans ta mémoire. Prochaine révision ${dansJours(prochaine - j)}. Continue avec les mots que tu croises.`,
      corps: colonne(motsDe(progression.lecons.at(-1)), "#/mots"),
      actions: '<a class="bouton second" href="#/ajouter">Ajouter un mot</a><a class="lien" href="#/developper">Développer une idée, 10 minutes</a>',
    };
  } else if (progression.derniereLecon === j && enCours?.lecon === undefined) {
    const derniere = progression.lecons.at(-1);
    bloc = {
      titre: "C'est fait pour aujourd'hui",
      texte: `Prochaine révision ${dansJours(prochaine - j)}.`,
      corps: colonne(motsDe(derniere), `#/relire/${derniere}`),
      actions: `<a class="bouton second" href="${lien}">Leçon suivante : ${lecon.titre}</a>
        <a class="lien" href="#/developper">${lireBrouillon() ? "Reprendre mon idée" : "Développer une idée"}, 10 minutes</a>`,
    };
  } else {
    bloc = {
      titre: lecon.titre,
      texte: debut ? "Cinq mots à découvrir, un petit quiz, puis des rappels au bon moment." : `Leçon ${index + 1} sur ${LECONS.length}, environ 8 minutes.`,
      corps: colonne(motsDe(index), lien),
      actions: `<a class="bouton" href="${lien}">${enCours?.lecon !== undefined ? "Reprendre la leçon" : "Découvrir ces cinq mots"}</a>`,
    };
  }

  const jours = P.semaine(progression, j);
  const faits = jours.filter((d) => d.fait).length;
  const date = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

  afficher(`
    <header class="tete">
      <p class="date">${date}</p>
      <span class="outils"><a class="rond" href="#/chercher" aria-label="Trouver le mot juste">${icone("loupe")}</a>
      <a class="rond" href="#/reglages" aria-label="Rappel et sauvegarde">${icone("reglages")}</a></span>
    </header>
    <div class="semaine">
      <ol role="img" aria-label="${pluriel(faits, "jour")} d'activité cette semaine">${jours.map((d, i) =>
        `<li class="${d.fait ? "fait" : ""} ${d.aujourdhui ? "auj" : ""}">${"LMMJVSD"[i]}</li>`).join("")}</ol>
      ${serie > 1 ? `<p>${serie} jours de suite</p>` : ""}
    </div>
    <section class="hero">
      <h1 tabindex="-1">${bloc.titre}</h1>
      <p>${bloc.texte}</p>
      ${bloc.corps}
    </section>
    <div class="actions">${bloc.actions}</div>`, { genre: "accueil", onglet: "#/" });
}

// ---------- Leçons ----------

const moduleFini = (i) => leconsDuModule(i).every((k) => progression.lecons.includes(k));

function sommaire() {
  const enCours = seanceEnCours();
  const suivante = enCours?.lecon ?? P.prochaineLecon(progression, LECONS.length);
  const ouvert = LECONS[suivante]?.module ?? MODULES.length - 1;
  const n = progression.lecons.length;
  const uneLecon = (i) => {
    const l = LECONS[i];
    const faite = progression.lecons.includes(i);
    const etat = faite ? "Terminée, à relire" : i === enCours?.lecon ? "En cours" : i === suivante ? "À suivre" : l.mots.slice(0, 2).map((m) => m.mot).join(", ") + "…";
    return `<li><a href="#/${faite ? "relire" : "lecon"}/${i}" class="${faite ? "faite" : ""} ${i === suivante ? "suivante" : ""}">
      <span class="numero">${i + 1}</span>
      <span class="intitule"><b>${l.titre}</b><small>${etat}</small></span>
      ${icone(faite ? "juste" : "suite")}</a></li>`;
  };
  const leBilan = (i) => {
    const b = progression.bilans[i];
    if (!moduleFini(i)) return '<li class="bilan"><span class="intitule"><b>Bilan du module</b><small>Après les cinq leçons</small></span></li>';
    const etat = enCours?.bilan === i ? "En cours" : !b ? "À passer" : `${b.justes} sur ${b.total}${P.bilanReussi(b) ? ", module acquis" : ", à retenter"}`;
    return `<li><a href="#/bilan/${i}" class="${P.bilanReussi(b) ? "faite" : "suivante"}"><span class="numero"></span>
      <span class="intitule"><b>Bilan du module</b><small>${etat}</small></span>${icone(P.bilanReussi(b) ? "juste" : "suite")}</a></li>`;
  };
  afficher(`
    <header class="titre"><h1 tabindex="-1">Leçons</h1>
      <p>${n ? `${pluriel(n, "leçon terminée", "leçons terminées")} sur ${LECONS.length}` : `${MODULES.length} modules, ${LECONS.length} leçons, ${TOTAL} mots. Commence par le thème qui te plaît.`}</p></header>
    <div class="modules">${MODULES.map((m, i) => {
      const l = leconsDuModule(i);
      return `<details ${i === ouvert ? "open" : ""}>
        <summary><span class="intitule"><small>Module ${i + 1}</small><b>${m.titre}</b></span><small>${l.filter((k) => progression.lecons.includes(k)).length} / ${l.length}</small></summary>
        <ol class="lecons">${l.map(uneLecon).join("")}${leBilan(i)}</ol></details>`;
    }).join("")}</div>`, { genre: "page", onglet: "#/lecons" });
}

// ---------- Fiches ----------

// Fait défiler les cinq fiches, au bouton ou en glissant le doigt.
function fiches(index, { depart = 0, fermer = "#/", dernier, surPas = () => {}, surFin }) {
  const mots = MOTS.filter((m) => m.lecon === index);
  const etapes = mots.length + 1; // les fiches, puis « le point »
  const montrer = (i, sens) => {
    surPas(i);
    if (i === mots.length) return lePoint();
    const m = mots[i];
    // L'onglet du bord descend le long de la page selon la place de la lettre dans l'alphabet.
    const rang = initiale(m).charCodeAt(0) - 97;
    afficher(`
      <header class="barre">
        <a class="rond" href="${fermer}" aria-label="Fermer la leçon">${icone("fermer")}</a>
        <div class="segments" role="img" aria-label="Mot ${i + 1} sur ${mots.length}">${segments(i)}</div>
      </header>
      <span class="onglet" style="--rang:${rang}" aria-hidden="true">${initiale(m).toUpperCase()}</span>
      <article class="fiche ${sens}">
        <h1 class="mot" tabindex="-1" style="--n:${m.mot.length}">${m.mot}</h1>
        <p class="nature">${nature(m)}${ecouter(m)}</p>
        ${details(m)}
      </article>
      <div class="actions cote">
        ${i ? `<button class="rond second" id="avant" aria-label="Mot précédent">${icone("retour")}</button>` : ""}
        <button class="bouton" id="apres">${i < mots.length - 1 ? "Mot suivant" : "Continuer"}</button>
      </div>`, { genre: "immersif" });
    const avancer = () => montrer(i + 1, "droite");
    const reculer = () => i && montrer(i - 1, "gauche");
    vue.querySelector("#avant")?.addEventListener("click", reculer);
    vue.querySelector("#apres").addEventListener("click", avancer);
    glisser(vue.querySelector(".fiche"), avancer, reculer);
  };
  const segments = (i) => Array.from({ length: etapes }, (_, k) => `<i class="${k <= i ? "plein" : ""}"></i>`).join("");
  // Après les fiches : une nuance, un piège ou une méthode qui relie les mots entre eux.
  const lePoint = () => {
    const { point } = LECONS[index];
    afficher(`
      <header class="barre">
        <a class="rond" href="${fermer}" aria-label="Fermer la leçon">${icone("fermer")}</a>
        <div class="segments" role="img" aria-label="Dernière étape avant le quiz">${segments(mots.length)}</div>
      </header>
      <article class="fiche point droite">
        <p class="nature"><i>Le point</i></p>
        <h1 tabindex="-1">${point.titre}</h1>
        <p class="def">${point.texte}</p>
      </article>
      <div class="actions cote">
        <button class="rond second" id="avant" aria-label="Revenir aux mots">${icone("retour")}</button>
        <button class="bouton" id="apres">${dernier}</button>
      </div>`, { genre: "immersif" });
    const reculer = () => montrer(mots.length - 1, "gauche");
    vue.querySelector("#avant").addEventListener("click", reculer);
    vue.querySelector("#apres").addEventListener("click", surFin);
    // Glisser ne lance jamais le quiz : on n'y entre que par le bouton.
    glisser(vue.querySelector(".fiche"), () => {}, reculer);
  };
  montrer(depart, "");
}

function glisser(zone, versGauche, versDroite) {
  let x = null, y;
  zone.addEventListener("touchstart", (e) => {
    const t = e.touches[0];
    // Les bords sont réservés au geste retour d'Android.
    x = e.touches.length === 1 && t.clientX > 28 && t.clientX < innerWidth - 28 ? t.clientX : null;
    y = t.clientY;
  }, { passive: true });
  zone.addEventListener("touchend", (e) => {
    if (x === null) return;
    const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
    if (Math.abs(dx) > 56 && Math.abs(dx) > 2 * Math.abs(dy)) (dx < 0 ? versGauche : versDroite)();
  }, { passive: true });
}

function lecon(index) {
  if (!LECONS[index] || progression.lecons.includes(index)) return aller("#/");
  const cles = LECONS[index].mots.map((m) => m.mot);
  const vus = new Set([...Object.keys(progression.mots), ...cles]);
  const enCours = seanceEnCours();
  const reprise = enCours?.lecon === index ? enCours : null;

  const quiz = (etat) => jouer(etat, vus, {
    surEtape: (e) => garderSeance({ lecon: index, quiz: e }),
    surFin: (e) => situation(index, () => {
      enregistrer(P.terminerLecon(progression, index, cles, jour()));
      oublierSeance();
      ecrirePhrase(cles, "#/", () => bilan(e, cles, "Leçon terminée", "Rendez-vous demain pour une première révision."));
    }),
  });
  if (reprise?.quiz) return quiz(reprise.quiz);
  fiches(index, {
    depart: reprise?.fiche ?? 0,
    dernier: "Passer au quiz",
    surPas: (i) => garderSeance({ lecon: index, fiche: i }),
    surFin: () => quiz(nouvelEtat(quizLecon(cles, vus))),
  });
}

function relire(index) {
  if (!progression.lecons.includes(index)) return aller("#/lecons");
  fiches(index, { fermer: "#/lecons", dernier: "Terminer", surFin: () => aller("#/lecons") });
}

// ---------- Mise en situation ----------

// Un court texte à compléter avec les cinq mots de la leçon, tels qu'on les écrirait vraiment.
// La ponctuation reste collée au blanc qui la précède.
const COLLER = /(<button class="blanc[^>]*>[^<]*<\/button>|<b class="[^"]*">[^<]*<\/b>)([.,…)]+)/g;

function situation(index, surFin) {
  const { morceaux, mots } = decouper(LECONS[index].texte);
  const reserve = melanger(mots.map((_, i) => i));
  const places = Array(mots.length).fill(null); // blanc -> indice du mot posé
  let corrige = false;

  const dessiner = () => {
    const complet = places.every((x) => x !== null);
    const justes = places.filter((x, i) => mots[x] === mots[i]).length;
    const blanc = (i) => {
      const x = places[i];
      if (!corrige) return `<button class="blanc ${x === null ? "" : "pose"}" data-blanc="${i}" aria-label="${x === null ? `Blanc ${i + 1}` : `${mots[x]}, retirer`}">${x === null ? "" : mots[x]}</button>`;
      return mots[x] === mots[i] ? `<b class="juste">${mots[i]}</b>` : `<s>${mots[x]}</s> <b class="corrige">${mots[i]}</b>`;
    };
    afficher(`
      <header class="barre">
        <a class="rond" href="#/" aria-label="Quitter, la progression est gardée">${icone("fermer")}</a>
        <progress max="1" value="1" aria-label="Dernière étape"></progress>
      </header>
      <section class="question">
        <h1 tabindex="-1">${corrige ? (justes === mots.length ? "Texte parfait" : `${justes} sur ${mots.length} à leur place`) : "Mets les cinq mots en situation"}</h1>
        <p class="enonce situation">${morceaux.map((x) => ("blanc" in x ? blanc(x.blanc) : echapper(x.texte))).join("").replace(COLLER, '<span class="colle">$1$2</span>')}</p>
        ${corrige ? "" : `<div class="reserve" role="group" aria-label="Mots à placer">${reserve.map((i) => `<button data-mot="${i}" ${places.includes(i) ? "disabled" : ""}>${mots[i]}</button>`).join("")}</div>`}
      </section>
      <div class="actions cote">${corrige ? '<button class="bouton" id="suite">Terminer la leçon</button>' : `<button class="bouton" id="verifier" ${complet ? "" : "disabled"}>Vérifier</button>`}</div>`, { genre: "quiz texte" });
    vue.querySelectorAll("[data-mot]").forEach((b) => b.addEventListener("click", () => {
      places[places.indexOf(null)] = +b.dataset.mot;
      dessiner();
    }));
    vue.querySelectorAll(".pose").forEach((b) => b.addEventListener("click", () => { places[b.dataset.blanc] = null; dessiner(); }));
    vue.querySelector("#verifier")?.addEventListener("click", () => { corrige = true; dessiner(); });
    vue.querySelector("#suite")?.addEventListener("click", surFin);
  };
  dessiner();
}

// ---------- À toi d'écrire ----------

// Employer un mot soi-même le fixe mieux que le reconnaître. Toujours facultatif.
function ecrirePhrase(cles, fermer, surFin) {
  const seul = cles.length === 1;
  const brouillons = Object.fromEntries(cles.map((c) => [c, P.sansCrochets(progression.phrases[c] ?? "")]));
  let choisi = cles[0];
  afficher(`
    <header class="barre"><a class="rond" href="${fermer}" aria-label="Fermer">${icone("fermer")}</a></header>
    <header class="titre"><h1 tabindex="-1">À toi d'écrire</h1>
      <p>${seul ? "Place ce mot" : "Choisis un mot et place-le"} dans une phrase tirée de ton travail ou de ton quotidien. Tu la retrouveras en révision.</p></header>
    <div class="reserve" role="group" aria-label="Mot à employer">${cles.map((c) => `<button data-choix="${echapper(c)}">${echapper(c)}</button>`).join("")}</div>
    <p class="calme" id="sens"></p>
    <form class="champs">
      <label>Ta phrase<textarea id="phrase" rows="3" maxlength="240" enterkeyhint="done"></textarea></label>
      <p class="calme" id="note" role="status"></p>
      <button class="bouton" id="garder">Garder ma phrase</button>
      <button type="button" class="lien" id="copier">Copier pour la faire relire</button>
      ${seul ? "" : '<button type="button" class="lien" id="passer">Passer</button>'}
    </form>`, { genre: "page" });
  const champ = document.getElementById("phrase");
  const note = document.getElementById("note");
  const garder = document.getElementById("garder");
  const copier = document.getElementById("copier");
  const actualiser = () => {
    const texte = P.nettoyer(champ.value, 240);
    const existe = !!progression.phrases[choisi];
    brouillons[choisi] = champ.value;
    copier.hidden = !texte;
    garder.disabled = !texte && !existe;
    garder.textContent = !texte && existe ? "Retirer ma phrase" : "Garder ma phrase";
    note.textContent = texte.length > 10 && !P.reperer(texte, choisi).includes("[") ? typo(`Je ne retrouve pas « ${choisi} » dans ta phrase. Tu peux la garder quand même.`) : "";
  };
  const choisir = (c) => {
    choisi = c;
    vue.querySelectorAll("[data-choix]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.choix === c));
    document.getElementById("sens").textContent = typo(PAR_MOT.get(c).def);
    champ.value = brouillons[c];
    actualiser();
  };
  vue.querySelectorAll("[data-choix]").forEach((b) => b.addEventListener("click", () => choisir(b.dataset.choix)));
  champ.addEventListener("input", actualiser);
  // La touche « Terminé » du clavier garde la phrase : elle tient sur une ligne.
  champ.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); if (!garder.disabled) garder.click(); } });
  copier.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(`Corrige cette phrase si besoin, et dis-moi si « ${choisi} » y est bien employé : ${P.nettoyer(champ.value, 240)}`);
      note.textContent = typo("Copié. Colle le message à une personne de confiance ou à un assistant comme Claude.");
    } catch { note.textContent = "La copie n'a pas fonctionné. Sélectionne ta phrase à la main."; }
  });
  vue.querySelector(".champs").addEventListener("submit", (e) => {
    e.preventDefault();
    enregistrer(P.noterPhrase(progression, choisi, champ.value));
    surFin(choisi);
  });
  vue.querySelector("#passer")?.addEventListener("click", () => surFin(null));
  choisir(choisi);
}

function phraseDuMot(i) {
  const m = MOTS[i];
  if (!m || !progression.mots[m.mot]) return aller("#/mots");
  ecrirePhrase([m.mot], "#/mots", (mot) => { aOuvrir = mot; aller("#/mots"); });
}

// ---------- S'exercer ----------

// Tout ce qui se pratique librement, en plus des leçons et des révisions prévues.
function exercer() {
  const vus = Object.keys(progression.mots).length;
  const acquis = R.maitrises(progression.liens);
  const lignes = [
    ["#/relier", "Relier", acquis ? `${acquis} enchaînement${acquis > 1 ? "s" : ""} sur ${Object.keys(R.LIENS).length} maîtrisé${acquis > 1 ? "s" : ""}` : "Choisir le bon enchaînement entre deux idées", "3 min"],
    ["#/developper", "Développer une idée", lireBrouillon() ? "En cours, à reprendre" : "Quatre phrases, une minute à l'oral, trois relances", "10 min"],
    vus && ["#/entrainement", "Revoir mes mots", "Les moins bien ancrés, sans changer tes révisions", "4 min"],
    ["#/chercher", "Trouver le mot juste", "Remplacer un mot ordinaire par un mot précis", ""],
  ].filter(Boolean);
  afficher(`
    <header class="titre"><h1 tabindex="-1">S'exercer</h1>
      <p>Pour garder le fil et trouver tes mots, quand tu en as envie.</p></header>
    <div class="exercices">${lignes.map(([h, titre, texte, duree]) => `<a href="${h}"><span class="intitule"><b>${titre}</b><small>${texte}</small></span>${duree ? `<i>${duree}</i>` : icone("loupe")}</a>`).join("")}</div>`, { genre: "page", onglet: "#/exercer" });
}

// ---------- Relier ----------

function relier() {
  const file = R.tirerSerie(progression.liens);
  const cles = file.filter((q) => q.type === "lien").map((q) => q.cle);
  const total = file.length;
  const rates = new Set();
  let reussies = 0;

  const poser = () => {
    const q = file.shift();
    if (!q) return finir();
    const lien = q.type === "lien";
    afficher(`
      <header class="barre">
        <a class="rond" href="#/${provenance}" aria-label="Quitter, la progression est gardée">${icone("fermer")}</a>
        <progress max="${total}" value="${reussies}" aria-label="Avancement"></progress>
      </header>
      <section class="question">
        <h1 tabindex="-1">${lien ? "Quel enchaînement convient ?" : "Touche les phrases dans l'ordre"}${q.reprise ? " <small>Deuxième chance</small>" : ""}</h1>
        ${lien ? `<p class="enonce">${phraseTrou(q.texte)}</p>` : ""}
        <div class="choix">${lien
          ? q.choix.map((c, i) => `<button class="option terme" data-i="${i}"><span>${c}</span></button>`).join("")
          : `${q.ordre.map((k) => `<button class="option ordre" data-k="${k}" aria-pressed="false"><span class="rang" aria-hidden="true"></span><span>${q.phrases[k]}</span></button>`).join("")}
            <button class="bouton" id="verifier" disabled>Vérifier</button>`}</div>
      </section>
      <div id="verdict" role="status"></div>`, { genre: "quiz" });
    const boutons = [...vue.querySelectorAll(".option")];

    const conclure = (juste, texte) => {
      if (!q.reprise) {
        if (!juste) rates.add(q.cle);
        enregistrer(P.noterLien(progression, q.cle, juste, jour()));
      }
      if (juste) reussies++;
      else file.push(R.refaire(q));
      vue.querySelector("progress").value = reussies;
      verdict(juste, juste ? "Exact" : "Pas tout à fait", texte, poser);
    };

    if (lien) {
      boutons.forEach((b) => b.addEventListener("click", () => {
        const juste = marquer(boutons, b, (x) => q.choix[x.dataset.i] === q.cle);
        vue.querySelector(".enonce").innerHTML = typo(phrase(q.texte));
        conclure(juste, `${R.LIENS[q.cle][0]}. ${R.LIENS[q.cle][1]}`);
      }));
      return;
    }

    let choisis = [];
    const verifier = document.getElementById("verifier");
    boutons.forEach((b) => b.addEventListener("click", () => {
      const k = +b.dataset.k;
      choisis = choisis.includes(k) ? choisis.filter((x) => x !== k) : [...choisis, k];
      for (const x of boutons) {
        const rang = choisis.indexOf(+x.dataset.k) + 1;
        x.querySelector(".rang").textContent = rang || "";
        x.setAttribute("aria-pressed", rang > 0);
        if (rang) x.setAttribute("aria-label", `${rang}. ${x.lastElementChild.textContent}`);
        else x.removeAttribute("aria-label");
      }
      verifier.disabled = choisis.length < q.phrases.length;
    }));
    verifier.addEventListener("click", () => {
      const juste = choisis.every((k, i) => k === i);
      vue.querySelector(".choix").outerHTML = typo(`<ol class="plan">${q.phrases.map((t, i) => `<li><small>${A.ETAPES[i].nom}</small><b>${t}</b></li>`).join("")}</ol>`);
      vue.querySelector("h1").textContent = q.cle.replace(/'/g, "’");
      window.scrollTo(0, 0);
      conclure(juste, juste ? "Chaque phrase appelle la suivante : le fil tient." : "Voici l'ordre attendu. Chaque étape répond à la question que pose la précédente.");
    });
  };

  const finir = () => {
    const liens = cles.map((c) => ({ mot: c })).sort((a, b) => rates.has(b.mot) - rates.has(a.mot));
    afficher(`
      <section class="hero">
        <h1 tabindex="-1">${rates.size ? "Série terminée" : "Sans faute"}</h1>
        <p>${total - rates.size} sur ${total} du premier coup. ${rates.size ? "Ce que tu as manqué reviendra en premier." : "Essaie d'en placer un dans ta prochaine conversation."}</p>
        ${colonne(liens, null, (m) => (rates.has(m.mot) ? '<i class="rouge">à retravailler</i>' : `<i>${R.LIENS[m.mot][0].toLowerCase()}</i>`))}
      </section>
      <div class="actions"><button class="bouton" id="encore">Une autre série</button><a class="lien" href="#/${provenance}">Terminer</a></div>`, { genre: "accueil fin" });
    vue.querySelector("#encore").addEventListener("click", relier);
  };
  poser();
}

// ---------- Développer une idée ----------

// Quatre phrases qui s'enchaînent, une minute à voix haute, puis trois relances.
// Le brouillon est gardé à chaque frappe : on peut quitter et reprendre.
const lireBrouillon = () => lire(CLE_ATELIER, A.validerBrouillon);
function garderBrouillon(b) {
  try { localStorage.setItem(CLE_ATELIER, JSON.stringify(b)); } catch { /* confort seulement */ }
}

async function copierRetour(d, note) {
  try {
    await navigator.clipboard.writeText(A.demandeDeRetour(d));
    note.textContent = typo("Copié. Colle le message dans Claude : il te fera un retour, puis jouera ton interlocuteur.");
  } catch { note.textContent = "La copie n'a pas fonctionné. Sélectionne ton texte à la main."; }
}

function developper() {
  const b = lireBrouillon();
  if (!b) choisirIdee();
  else if (b.etape < 4) ecrireEtape(b);
  else if (b.etape === 4) oral(b);
  else relancer(b);
}

function choisirIdee(brouillon = null) {
  const faits = progression.developpements;
  let sujet = brouillon?.sujet ?? A.choisirSujet(faits.map((d) => d.sujet));
  afficher(`
    <header class="barre"><a class="rond" href="#/${provenance}" aria-label="Retour">${icone("retour")}</a></header>
    <header class="titre"><h1 tabindex="-1">Développer une idée</h1>
      <p>Quatre phrases qui s'enchaînent, une minute à voix haute, puis trois relances. Environ 10 minutes.</p></header>
    <form class="champs">
      <label>Le sujet, à remplacer par le tien si tu veux<textarea id="sujet" rows="3" maxlength="160" enterkeyhint="done"></textarea></label>
      <button class="bouton" id="commencer">Commencer</button>
      <button type="button" class="lien" id="autre">Proposer un autre sujet</button>
    </form>
    ${faits.length ? `<section class="mesure faits"><h2>Mes développements</h2>${faits.map((d, i) => `
      <details><summary><b>${echapper(d.sujet)}</b><small>${enDate(d.jour).replace(/ \d{4}$/, "")}</small></summary>
        <p class="def">${echapper(A.enTexte(d.textes))}</p>
        <div class="gestes"><button class="lien" data-copier="${i}">Copier pour un retour</button><button class="lien" data-supprimer="${i}">Supprimer</button></div>
        <p class="calme" role="status"></p></details>`).reverse().join("")}</section>` : ""}`, { genre: "page" });
  const champ = document.getElementById("sujet");
  const bouton = document.getElementById("commencer");
  champ.value = typo(sujet);
  champ.addEventListener("input", () => { bouton.disabled = !champ.value.trim(); });
  champ.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); if (!bouton.disabled) bouton.click(); } });
  document.getElementById("autre").addEventListener("click", () => {
    sujet = A.choisirSujet(faits.map((d) => d.sujet), sujet);
    champ.value = typo(sujet);
    bouton.disabled = false;
  });
  vue.querySelector("form").addEventListener("submit", (e) => {
    e.preventDefault();
    // Le sujet proposé est gardé sous sa forme d'origine, pour ne pas être proposé deux fois.
    const choisi = champ.value === typo(sujet) ? sujet : A.auPropre(champ.value, 160);
    ecrireEtape({ sujet: choisi, textes: brouillon?.textes ?? A.ETAPES.map(() => ""), etape: 0 });
  });
  vue.querySelectorAll("[data-copier]").forEach((x) => x.addEventListener("click", () => copierRetour(faits[x.dataset.copier], x.closest("details").querySelector("[role=status]"))));
  vue.querySelectorAll("[data-supprimer]").forEach((x) => x.addEventListener("click", () => {
    if (!confirm("Supprimer ce développement ?")) return;
    enregistrer(P.retirerDeveloppement(progression, +x.dataset.supprimer));
    choisirIdee(brouillon);
  }));
}

const barreAtelier = (n) => `
  <header class="barre">
    <a class="rond" href="#/${provenance}" aria-label="Quitter, ton texte est gardé">${icone("fermer")}</a>
    <div class="segments" role="img" aria-label="Étape ${n + 1} sur 6">${Array.from({ length: 6 }, (_, k) => `<i class="${k <= n ? "plein" : ""}"></i>`).join("")}</div>
  </header>`;

function ecrireEtape(b) {
  garderBrouillon(b);
  const i = b.etape;
  const e = A.ETAPES[i];
  afficher(`
    ${barreAtelier(i)}
    <section class="question">
      <p class="calme">${echapper(b.sujet)}</p>
      ${i ? `<ol class="fil" aria-label="Ce que tu as déjà dit">${b.textes.slice(0, i).map((t) => `<li>${echapper(t)}</li>`).join("")}</ol>` : ""}
      <p class="nature etape"><i>${e.nom}</i></p>
      <h1 class="consigne" tabindex="-1">${e.consigne}</h1>
      <p class="calme">${e.aide}</p>
      <div class="champs"><textarea id="texte" rows="3" maxlength="400" aria-label="Ta phrase" enterkeyhint="done"></textarea></div>
      <div class="reserve formules" role="group" aria-label="Débuts de phrase à insérer">${e.formules.map((f) => `<button data-formule="${echapper(f)}">${f}</button>`).join("")}</div>
      <details class="manque"><summary>Il me manque un mot${icone("plus")}</summary>
        <label class="recherche">${icone("loupe")}<input type="search" id="banal" placeholder="dire, problème, important…" aria-label="Mot ordinaire à remplacer" autocomplete="off" autocapitalize="off" enterkeyhint="search"></label>
        <div class="reserve" id="mots-trouves" role="group" aria-label="Mots à insérer"></div>
        <p class="calme" id="sens-trouve" role="status"></p></details>
      <details class="manque"><summary>Voir un exemple${icone("plus")}</summary><p class="exemple">${e.exemple}</p></details>
    </section>
    <div class="actions cote">
      <button class="rond second" id="avant" aria-label="${i ? "Étape précédente" : "Changer de sujet"}">${icone("retour")}</button>
      <button class="bouton" id="apres">${i < 3 ? "Continuer" : "Passer à l'oral"}</button>
    </div>`, { genre: "quiz texte atelier" });
  const champ = document.getElementById("texte");
  const apres = document.getElementById("apres");
  const noter = () => {
    b.textes[i] = champ.value;
    apres.disabled = !champ.value.trim();
    garderBrouillon(b);
  };
  champ.value = b.textes[i];
  noter();
  champ.addEventListener("input", noter);
  champ.addEventListener("keydown", (ev) => { if (ev.key === "Enter" && !ev.isComposing) { ev.preventDefault(); champ.blur(); } });
  const placer = (ajout) => {
    const r = A.inserer(champ.value, champ.selectionStart, champ.selectionEnd, ajout);
    if (r.texte.length > champ.maxLength) return;
    champ.value = r.texte;
    champ.focus();
    champ.setSelectionRange(r.position, r.position);
    noter();
  };
  vue.querySelectorAll("[data-formule]").forEach((x) => x.addEventListener("click", () => placer(x.dataset.formule)));
  const sens = document.getElementById("sens-trouve");
  document.getElementById("banal").addEventListener("input", (ev) => {
    const t = ev.target.value.trim();
    const mots = chercherIdee(t, 8);
    const zone = document.getElementById("mots-trouves");
    zone.innerHTML = typo(mots.map((m, k) => `<button data-k="${k}">${m.mot}</button>`).join(""));
    sens.textContent = t.length > 2 && !mots.length ? "Rien pour ce mot. Essaie un synonyme plus simple." : "";
    zone.querySelectorAll("button").forEach((x) => x.addEventListener("click", () => {
      const m = mots[x.dataset.k];
      placer(m.mot);
      sens.textContent = typo(`${m.mot} : ${m.def}`);
    }));
  });
  document.getElementById("avant").addEventListener("click", () => (i ? ecrireEtape({ ...b, etape: i - 1 }) : choisirIdee(b)));
  apres.addEventListener("click", () => {
    b.textes[i] = A.auPropre(champ.value);
    if (i < 3) ecrireEtape({ ...b, etape: i + 1 });
    else oral({ ...b, etape: 4 });
  });
}

// À l'oral, seuls les premiers mots de chaque phrase restent visibles : de quoi retrouver le fil sans lire.
function oral(b) {
  garderBrouillon(b);
  const DUREE_MAX = 180;
  const minutes = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const plan = `<ol class="plan">${A.ETAPES.map((e, i) => `<li><small>${e.nom}</small><b>${echapper(A.amorce(b.textes[i]))}</b></li>`).join("")}</ol>`;
  const ecran = (titre, texte, actions) => afficher(`${barreAtelier(4)}
    <section class="question"><h1 class="consigne" tabindex="-1">${titre}</h1><p class="calme">${texte}</p>
      <p class="chrono" id="chrono" role="timer" hidden>0:00</p>${plan}</section>
    <div class="actions">${actions}</div>`, { genre: "quiz texte atelier" });

  const pret = () => {
    ecran("Dis-le à voix haute", "Vise une minute, sans lire. Ces débuts de phrase suffisent à retrouver ton fil.", `
      <p class="calme" id="note" role="status">L'enregistrement reste sur ce téléphone et s'efface quand tu quittes cet écran.</p>
      <button class="bouton" id="micro">Parler et m'enregistrer</button>
      <button class="lien" id="sans">Parler sans m'enregistrer</button>
      <button class="lien" id="avant">Revenir à mes phrases</button>`);
    vue.querySelector("#micro").addEventListener("click", () => parler(true));
    vue.querySelector("#sans").addEventListener("click", () => parler(false));
    vue.querySelector("#avant").addEventListener("click", () => ecrireEtape({ ...b, etape: 3 }));
  };

  const parler = async (avecMicro) => {
    const zone = vue.querySelector(".actions");
    const chrono = document.getElementById("chrono");
    zone.querySelectorAll("button").forEach((x) => { x.disabled = true; });
    let flux = null, magneto = null, veille = null, fini = false;
    const morceaux = [];
    const couper = () => flux?.getTracks().forEach((t) => t.stop());
    if (avecMicro) {
      try {
        flux = await navigator.mediaDevices.getUserMedia({ audio: true });
        magneto = new MediaRecorder(flux);
        magneto.addEventListener("dataavailable", (e) => morceaux.push(e.data));
      } catch { couper(); magneto = null; }
    }
    if (!zone.isConnected) return couper(); // écran quitté pendant la demande d'accès au micro
    navigator.wakeLock?.request("screen").then((v) => { if (fini) v.release(); else veille = v; }).catch(() => {});
    const debut = Date.now();
    const secondes = () => Math.min(DUREE_MAX, Math.round((Date.now() - debut) / 1000));
    const arreter = () => { fini = true; clearInterval(horloge); veille?.release(); if (magneto?.state === "recording") magneto.stop(); couper(); };
    const horloge = setInterval(() => {
      chrono.textContent = minutes(secondes());
      if (secondes() >= DUREE_MAX) terminer();
    }, 250);
    const terminer = () => {
      if (fini) return;
      const duree = secondes();
      if (!magneto) { arreter(); return bilanOral(duree, null); }
      magneto.addEventListener("stop", () => { if (zone.isConnected) bilanOral(duree, new Blob(morceaux, { type: magneto.mimeType })); });
      arreter();
    };
    quitter = arreter;
    magneto?.start();
    chrono.hidden = false;
    vue.querySelector("h1").textContent = magneto ? "Enregistrement en cours" : "À toi de parler";
    zone.innerHTML = typo(`${avecMicro && !magneto ? '<p class="calme">Le micro n\'est pas disponible : on continue sans enregistrer.</p>' : ""}<button class="bouton" id="fini">J'ai fini</button>`);
    zone.querySelector("#fini").addEventListener("click", terminer);
  };

  const bilanOral = (duree, son) => {
    const url = son && URL.createObjectURL(son);
    ecran(duree >= 45 ? "Tu as tenu la durée" : "Un bon début",
      `${pluriel(duree, "seconde")}. ${duree >= 45 ? (son ? "Réécoute-toi : as-tu suivi les quatre étapes dans l'ordre ?" : "As-tu suivi les quatre étapes dans l'ordre ?") : "Pour tenir plus longtemps, ajoute des détails à ton exemple : où, quand, avec qui."}`, `
      ${url ? `<audio controls src="${url}"></audio>` : ""}
      <button class="bouton" id="apres">Passer aux relances</button>
      <button class="lien" id="encore">Recommencer</button>`);
    quitter = () => url && URL.revokeObjectURL(url);
    vue.querySelector("#apres").addEventListener("click", () => relancer({ ...b, etape: 5 }));
    vue.querySelector("#encore").addEventListener("click", pret);
  };
  pret();
}

// Dans une vraie conversation, on est interrompu : trois relances, et de quoi revenir à son idée.
function relancer(b) {
  garderBrouillon(b);
  const relances = A.tirerRelances();
  const poser = (i) => {
    const r = relances[i];
    afficher(`${barreAtelier(5)}
      <section class="question">
        <p class="nature"><i>Relance ${i + 1} sur ${relances.length}</i></p>
        <h1 class="consigne" tabindex="-1">« ${r.question} »</h1>
        <p class="calme">Réponds à voix haute, en deux ou trois phrases, puis reviens à ton idée.</p>
        <dl><div><dt>Ton idée</dt><dd class="exemple">${echapper(b.textes[0])}</dd></div>
          <div><dt>Pour partir</dt><dd class="exemple">${r.formules.join("<br>")}</dd></div></dl>
      </section>
      <div class="actions"><button class="bouton" id="apres">J'ai répondu</button></div>`, { genre: "quiz texte atelier" });
    vue.querySelector("#apres").addEventListener("click", () => (i < relances.length - 1 ? poser(i + 1) : conclure()));
  };
  const conclure = () => {
    enregistrer(P.noterDeveloppement(progression, b, jour()));
    localStorage.removeItem(CLE_ATELIER);
    afficher(`
      <section class="hero"><h1 tabindex="-1">Idée développée</h1>
        <p>Relis l'ensemble : chaque phrase doit appeler la suivante. Tu la retrouveras dans « Développer une idée ».</p>
        <p class="def">${echapper(A.enTexte(b.textes))}</p></section>
      <div class="actions"><p class="calme" id="note" role="status">Motly ne juge pas ton raisonnement. Pour un avis, copie ton texte et colle-le dans Claude.</p>
        <button class="bouton second" id="copier">Copier pour un retour</button><a class="lien" href="#/${provenance}">Terminer</a></div>`, { genre: "accueil fin atelier" });
    vue.querySelector("#copier").addEventListener("click", () => copierRetour(b, document.getElementById("note")));
  };
  poser(0);
}

// ---------- Révision, bilan de module, entraînement ----------

const motsVus = () => new Set(Object.keys(progression.mots));

function revision() {
  const mots = P.motsARevoir(progression, jour()).slice(0, P.SERIE_REVISION);
  if (!mots.length) return aller("#/");
  const vus = motsVus();
  jouer(nouvelEtat(quizRevision(mots, progression, vus)), vus, {
    surReponse: (mot, juste) => enregistrer(P.noterRevision(progression, mot, juste, jour())),
    surFin: (e) => bilan(e, mots, "Révision terminée",
      e.rates.length ? "Les mots manqués reviennent demain, les autres plus tard." : "Ces mots reviendront plus tard, de plus en plus espacés."),
  });
}

function bilanDeModule(i) {
  if (!MODULES[i] || !moduleFini(i)) return aller("#/lecons");
  const cles = MOTS.filter((m) => LECONS[m.lecon]?.module === i).map((m) => m.mot);
  const vus = motsVus();
  const enCours = seanceEnCours();
  jouer(enCours?.bilan === i ? enCours.quiz : nouvelEtat(quizMixte(cles, vus)), vus, {
    surEtape: (e) => garderSeance({ bilan: i, quiz: e }),
    surFin: (e) => {
      enregistrer(P.noterBilan(progression, i, e.justes, e.total, e.rates, jour()));
      oublierSeance();
      const reussi = P.bilanReussi(progression.bilans[i]);
      bilan(e, cles, reussi ? "Module acquis" : "Encore un effort",
        reussi ? "Les mots manqués repassent en révision demain." : "Il faut 20 bonnes réponses sur 25. Révise quelques jours, puis retente le bilan depuis l'onglet Leçons.");
    },
  });
}

// Sans effet sur le calendrier des révisions : on peut s'entraîner autant qu'on veut.
function entrainement() {
  const mots = P.motsAEntrainer(progression);
  if (!mots.length) return aller("#/");
  const vus = motsVus();
  jouer(nouvelEtat(quizMixte(mots, vus)), vus, {
    surFin: (e) => bilan(e, mots, "Entraînement terminé", "Tes révisions prévues ne changent pas."),
  });
}

// ---------- Quiz ----------

const CONSIGNES = {
  sens: "Que signifie ce mot ?",
  mot: "Quel est ce mot ?",
  trou: "Complète la phrase",
  ecrire: "Écris ce mot de mémoire",
};

// Seules la bonne réponse et l'éventuelle erreur restent : l'œil va droit à l'essentiel.
function marquer(boutons, choisi, estBon) {
  for (const x of boutons) {
    x.disabled = true;
    if (estBon(x)) { x.classList.add("juste"); x.insertAdjacentHTML("beforeend", icone("juste")); }
    else if (x === choisi) { x.classList.add("faux"); x.insertAdjacentHTML("beforeend", icone("fermer")); }
    else x.hidden = true;
  }
  return estBon(choisi);
}

function verdict(juste, titre, texte, surSuite) {
  const zone = document.getElementById("verdict");
  zone.className = juste ? "juste" : "faux";
  zone.innerHTML = typo(`
    <h2>${icone(juste ? "juste" : "fermer")}${titre}</h2>
    <p class="exemple">${texte}</p>
    <button class="bouton" id="suite">Continuer</button>`);
  vue.style.setProperty("--verdict", `${zone.offsetHeight}px`);
  const suite = document.getElementById("suite");
  // Un double appui sur une réponse ne doit pas faire sauter l'explication.
  const ouvert = performance.now();
  suite.addEventListener("click", () => performance.now() - ouvert > 350 && surSuite());
  suite.focus({ preventScroll: true });
}

// Pose les questions ; une question ratée revient en fin de série jusqu'à être réussie.
// `surReponse` n'est appelé qu'au premier essai, le seul qui compte pour la note.
function jouer(etat, vus, { surEtape = () => {}, surReponse = () => {}, surFin }) {
  const poser = () => {
    if (!etat.file.length) return surFin(etat);
    surEtape(etat);
    const q = etat.file.shift();
    const m = PAR_MOT.get(q.mot);
    const ex = q.phrase ?? exemple(m, q.second);
    const reponses = libelles(q);
    const enonce = {
      sens: `<div class="carton"><p class="mot" style="--n:${m.mot.length}">${m.mot}</p><p class="nature">${nature(m)}${ecouter(m)}</p></div>`,
      mot: `<p class="enonce">${m.def}</p>`,
      trou: `<p class="enonce">${phraseTrou(ex)}</p>`,
      ecrire: `<p class="enonce">${m.def}</p><p class="nature"><i>${m.nature}</i>, commence par « ${m.mot[0]} »</p>`,
    }[q.type];

    afficher(`
      <header class="barre">
        <a class="rond" href="#/" aria-label="Quitter, la progression est gardée">${icone("fermer")}</a>
        <progress max="${etat.total}" value="${etat.reussies}" aria-label="Avancement"></progress>
      </header>
      <section class="question">
        <h1 tabindex="-1">${CONSIGNES[q.type]}${q.reprise ? " <small>Deuxième chance</small>" : ""}</h1>
        ${enonce}
        ${q.type === "ecrire" ? `<form class="ecrit"><input id="reponse" aria-label="Ta réponse" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done">
          <button class="bouton">Valider</button><button type="button" class="lien" id="passer">Je ne sais plus</button></form>` : ""}
        <div class="choix">${q.choix.map((c, i) => `<button class="option ${q.type === "sens" ? "" : "terme"}" data-i="${i}">
          <span>${q.type === "sens" ? PAR_MOT.get(c).def : reponses[i]}</span></button>`).join("")}</div>
      </section>
      <div id="verdict" role="status"></div>`, { genre: "quiz" });

    const boutons = [...vue.querySelectorAll(".option")];
    const choisir = (b) => {
      const juste = marquer(boutons, b, (x) => q.choix[x.dataset.i] === q.mot);
      conclure(juste, juste ? "Exact" : "Pas tout à fait");
    };
    const conclure = (juste, titre) => {
      if (!q.reprise) {
        if (juste) etat.justes++;
        else etat.rates.push(q.mot);
        surReponse(q.mot, juste);
      }
      if (juste) etat.reussies++;
      else etat.file.push({ ...creerQuestion(q.mot, q.type, vus), reprise: true });
      surEtape(etat);
      vue.querySelector("progress").value = etat.reussies;
      if (q.type === "trou") vue.querySelector(".enonce").innerHTML = typo(phrase(ex));

      // La réponse était accordée à la phrase : on rappelle le mot tel qu'il est dans le dictionnaire.
      const rappel = q.type === "trou" ? `<b>${m.mot}</b><br>${m.def}` : phrase(progression.phrases[q.mot] ?? (m.ex || m.def));
      verdict(juste, titre, rappel, poser);
    };
    boutons.forEach((b) => b.addEventListener("click", () => choisir(b)));

    const formulaire = vue.querySelector(".ecrit");
    if (!formulaire) return;
    const champ = vue.querySelector("#reponse");
    champ.focus();
    const rendre = (saisie) => {
      const note = saisie === null ? "faux" : corriger(saisie, m);
      const donne = echapper(saisie ?? "").trim();
      formulaire.outerHTML = typo(`<p class="ecrite">${note === "exact" ? "" : donne ? `<s>${donne}</s> ` : ""}<b class="${note === "faux" ? "corrige" : "juste"}">${m.mot}</b></p>`);
      conclure(note !== "faux", { exact: "Exact", accent: "Juste, attention à l'orthographe", faux: "Pas tout à fait" }[note]);
    };
    formulaire.addEventListener("submit", (e) => { e.preventDefault(); if (champ.value.trim()) rendre(champ.value); });
    vue.querySelector("#passer").addEventListener("click", () => rendre(null));
  };
  poser();
}

function bilan(etat, cles, titre, message) {
  const rates = new Set(etat.rates);
  // Les mots manqués en premier : ce sont eux qui méritent un dernier regard.
  const mots = cles.map((c) => PAR_MOT.get(c)).sort((a, b) => rates.has(b.mot) - rates.has(a.mot));
  const reste = P.motsARevoir(progression, jour()).length;
  const sansFaute = !rates.size;
  afficher(`
    <section class="hero">
      <h1 tabindex="-1">${sansFaute ? "Sans faute" : titre}</h1>
      <p>${sansFaute ? `${titre}. ` : `${etat.justes} sur ${etat.total} du premier coup. `}${message}</p>
      ${colonne(mots, null, (m) => (rates.has(m.mot) ? "<i class=\"rouge\">à retravailler</i>" : icone("juste")))}
      ${resteDe(mots)}
    </section>
    <div class="actions">
      ${reste ? `<a class="bouton" href="#/revision">Réviser ${reste > P.SERIE_REVISION ? "la suite" : pluriel(reste, "mot")}</a><a class="lien" href="#/">Terminer</a>` : '<a class="bouton" href="#/">Terminer</a>'}
    </div>`, { genre: "accueil fin" });
}

// ---------- Mon dictionnaire ----------

let aOuvrir = null; // mot à montrer déplié en revenant au dictionnaire
let aChercher = ""; // recherche transmise du dictionnaire aux 300 mots

const entree = (m, mention, plus = "") => `
      <details data-cle="${echapper(sansAccent(`${m.mot} ${m.def} ${m.syn.join(" ")}`))}" data-mot="${echapper(m.mot)}">
        <summary><b>${m.mot}</b><small>${mention}</small></summary>
        <div class="fiche"><p class="nature">${nature(m)}${ecouter(m)}</p>${details(m, true)}${plus}</div>
      </details>`;

function mesMots() {
  const vus = MOTS.filter((m) => progression.mots[m.mot]).sort((a, b) => a.mot.localeCompare(b.mot, "fr"));
  const acquis = vus.filter((m) => progression.mots[m.mot].palier >= P.PALIER_ACQUIS).length;
  if (!vus.length) {
    return afficher(`
      <header class="titre"><h1 tabindex="-1">Mon dictionnaire</h1>
        <p>Il est encore vierge. Les mots des leçons viendront s'y ranger, et tu peux y ajouter ceux que tu croises.</p></header>
      <p class="alphabet" aria-hidden="true">${[..."abcdefghijklmnopqrstuvwxyz"].map((l) => `<span>${l}</span>`).join("")}</p>
      <div class="actions"><a class="bouton" href="#/lecon/${seanceEnCours()?.lecon ?? 0}">Découvrir mes premiers mots</a><a class="lien" href="#/ajouter">Ajouter un mot</a></div>`,
    { genre: "page", onglet: "#/mots" });
  }
  const etat = (m) => {
    const { palier, echeance } = progression.mots[m.mot];
    if (palier >= P.PALIER_ACQUIS) return "<i>acquis</i>";
    const d = echeance - jour();
    return d <= 0 ? '<i class="rouge">à revoir</i>' : `<i>revient ${dansJours(d)}</i>`;
  };
  const lettres = [...new Set(vus.map(initiale))];
  afficher(`
    <header class="titre"><h1 tabindex="-1">Mon dictionnaire</h1>
      <p>${pluriel(vus.length, "mot")}${acquis ? `, dont ${pluriel(acquis, "acquis", "acquis")}` : ""}</p>
      <a class="rond ajout" href="#/ajouter" aria-label="Ajouter un mot">${icone("plus")}</a></header>
    <label class="recherche">${icone("loupe")}<input type="search" id="filtre" placeholder="Chercher un mot ou un sens" aria-label="Chercher un mot ou un sens" autocomplete="off" enterkeyhint="search"></label>
    ${lettres.map((l) => `<section class="lettre"><h2>${l.toUpperCase()}</h2><div>${vus.filter((m) => initiale(m) === l).map((m) => entree(m, etat(m), `<div class="gestes">
        <a class="lien" href="#/phrase/${MOTS.indexOf(m)}">${progression.phrases[m.mot] ? "Modifier ma phrase" : "Écrire ma phrase"}</a>
        ${m.perso ? `<button class="lien" data-retirer="${echapper(m.mot)}">Retirer de mon dictionnaire</button>` : ""}</div>`)).join("")}</div></section>`).join("")}
    <p class="calme" id="ailleurs"><a class="lien" href="#/chercher">Chercher dans les ${TOTAL} mots</a></p>`, { genre: "page", onglet: "#/mots" });
  vue.querySelectorAll("[data-retirer]").forEach((b) => b.addEventListener("click", () => {
    if (!confirm(`Retirer « ${b.dataset.retirer} » et son suivi ?`)) return;
    enregistrer(P.retirerDuCarnet(progression, b.dataset.retirer));
    installerCarnet(progression.carnet);
    mesMots();
  }));
  document.getElementById("filtre").addEventListener("input", (e) => {
    const t = sansAccent(e.target.value.trim());
    let n = 0;
    vue.querySelectorAll("details").forEach((d) => { d.hidden = !d.dataset.cle.includes(t); if (!d.hidden) n++; });
    vue.querySelectorAll(".lettre").forEach((s) => { s.hidden = !s.querySelector("details:not([hidden])"); });
    aChercher = e.target.value.trim();
    document.querySelector("#ailleurs a").textContent = `${n ? "" : "Aucun de tes mots ne correspond. "}Chercher dans les ${TOTAL} mots`;
  });
  aChercher = "";
  const cible = aOuvrir && [...vue.querySelectorAll("details")].find((d) => d.dataset.mot === aOuvrir);
  aOuvrir = null;
  if (cible) { cible.open = true; cible.querySelector("summary").scrollIntoView({ block: "start" }); }
}

// ---------- Trouver le mot juste ----------

// On part d'un mot banal, « dire » ou « problème », pour trouver plus précis pendant qu'on écrit.
function chercher() {
  afficher(`
    <header class="barre"><a class="rond" href="#/${provenance}" aria-label="Retour">${icone("retour")}</a></header>
    <header class="titre"><h1 tabindex="-1">Trouver le mot juste</h1>
      <p>Tape un mot ordinaire, Motly te propose plus précis.</p></header>
    <label class="recherche">${icone("loupe")}<input type="search" id="idee" placeholder="dire, problème, important…" aria-label="Mot ordinaire à remplacer" autocomplete="off" autocapitalize="off" enterkeyhint="search"></label>
    <div id="resultats" class="resultats" aria-live="polite"></div>`, { genre: "page" });
  const champ = document.getElementById("idee");
  const zone = document.getElementById("resultats");
  const montrer = () => {
    const t = champ.value.trim();
    const mots = chercherIdee(t);
    zone.innerHTML = typo(t.length < 2
      ? `<div class="reserve" role="group" aria-label="Idées de recherche">${IDEES.slice(0, 24).map((x) => `<button data-idee="${echapper(x.banals[0])}">${x.banals[0]}</button>`).join("")}</div>`
      : mots.map((m) => entree(m, progression.mots[m.mot] ? "<i>déjà vu</i>" : `<i>leçon ${m.lecon + 1}</i>`)).join("")
        || '<p class="calme">Rien pour ce mot. Essaie un synonyme plus simple.</p>');
    zone.querySelectorAll("[data-idee]").forEach((b) => b.addEventListener("click", () => { champ.value = b.dataset.idee; montrer(); window.scrollTo(0, 0); }));
  };
  champ.addEventListener("input", montrer);
  champ.value = aChercher;
  aChercher = "";
  montrer();
}

// Les mots croisés dans la vie rejoignent les mêmes révisions que ceux du programme.
function ajouter() {
  afficher(`
    <header class="barre"><a class="rond" href="#/mots" aria-label="Retour au dictionnaire">${icone("retour")}</a></header>
    <header class="titre"><h1 tabindex="-1">Ajouter un mot</h1>
      <p>Un mot lu ou entendu ? Il entrera dans tes révisions dès demain.</p></header>
    <form class="champs">
      <label>Mot<input id="c-mot" maxlength="40" autocapitalize="off" autocomplete="off" required></label>
      <label>Nature<select id="c-nature">${P.NATURES.map((n) => `<option>${n}</option>`).join("")}</select></label>
      <label>Définition<textarea id="c-def" rows="2" maxlength="200" required></textarea></label>
      <label>Phrase d'exemple, avec le mot tel quel (facultatif)<textarea id="c-ex" rows="2" maxlength="240"></textarea></label>
      <p class="rouge" id="message" role="alert"></p>
      <button class="bouton">Ajouter</button>
    </form>`, { genre: "page" });
  const champ = (id) => document.getElementById(`c-${id}`).value;
  vue.querySelector(".champs").addEventListener("submit", (e) => {
    e.preventDefault();
    const mot = P.nettoyer(champ("mot"), 40);
    const message = document.getElementById("message");
    const connu = PAR_MOT.get(mot) ?? PAR_MOT.get(mot.toLowerCase());
    if (connu) {
      message.textContent = connu.perso ? "Ce mot est déjà dans ton dictionnaire." : `Ce mot est au programme, leçon ${connu.lecon + 1}.`;
      return;
    }
    const p = P.ajouterAuCarnet(progression, { mot, nature: champ("nature"), def: champ("def"), ex: champ("ex") }, jour());
    if (!p) { message.textContent = "Il manque le mot ou sa définition."; return; }
    enregistrer(p);
    installerCarnet(p.carnet);
    aller("#/mots");
  });
}

// ---------- Suivi ----------

const enDate = (j) => new Date(j * 86400000).toLocaleDateString("fr-FR", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });

function suivi() {
  const j = jour();
  const vus = Object.keys(progression.mots).length;
  if (!vus) {
    return afficher(`
      <header class="titre"><h1 tabindex="-1">Suivi</h1>
        <p>Après ta première leçon, tu verras ici ce que tu retiens, ta régularité et la date d'arrivée.</p></header>
      <div class="actions"><a class="bouton" href="#/lecon/${seanceEnCours()?.lecon ?? 0}">Commencer</a></div>`, { genre: "page", onglet: "#/suivi" });
  }
  const n = progression.lecons.length;
  const proj = P.projection(progression, j, LECONS.length);
  const r = P.repartition(progression);
  const taux = P.reussite(progression, j);
  const charge = P.chargeAVenir(progression, j);
  const max = Math.max(...charge, 1);
  const calendrier = P.semaines(progression, j, 12);
  const actifs = calendrier.flat().filter((d) => d.fait).length;
  const fragiles = P.motsFragiles(progression).map((m) => PAR_MOT.get(m));
  const parts = [["acquis", r.acquis, "acquis"], ["enCours", r.enCours, "en consolidation"], ["nouveaux", r.nouveaux, "tout frais"]];
  const nomJour = (i) => (i === 0 ? "auj." : new Date((j + i) * 86400000).toLocaleDateString("fr-FR", { timeZone: "UTC", weekday: "short" }));

  afficher(`
    <header class="titre"><h1 tabindex="-1">Suivi</h1></header>
    <section class="mesure"><h2>Le programme</h2>
      <p class="chiffre">${n}<small> ${n > 1 ? "leçons" : "leçon"} sur ${LECONS.length}</small></p>
      <progress max="${LECONS.length}" value="${n}" aria-label="${n} leçons sur ${LECONS.length}"></progress>
      <p>${n === LECONS.length ? "Programme terminé." : proj ? `À ton rythme, environ ${pluriel(Math.max(1, Math.round(proj.parSemaine)), "leçon")} par semaine, tu auras tout vu vers le ${enDate(proj.jour)}.` : "Reprends une leçon pour estimer la date d'arrivée."}</p>
    </section>
    <section class="mesure"><h2>Ce que tu retiens</h2>
      <p class="chiffre">${r.acquis}<small> ${r.acquis > 1 ? "mots acquis" : "mot acquis"} sur ${vus} ${vus > 1 ? "découverts" : "découvert"}</small></p>
      <div class="parts" aria-hidden="true">${parts.filter(([, x]) => x).map(([c, x]) => `<i class="${c}" style="flex:${x}"></i>`).join("")}</div>
      <ul class="legende">${parts.map(([c, x, t]) => `<li><i class="${c}"></i>${x} ${t}</li>`).join("")}</ul>
      <p>Un mot est acquis après quatre révisions réussies, soit environ un mois.</p>
    </section>
    <section class="mesure"><h2>Tes réponses, sur 30 jours</h2>
      ${taux ? `<p class="chiffre">${Math.round(taux.taux * 100)} %<small> de bonnes réponses</small></p>
      <p>${taux.taux < 0.7 ? "C'est un peu juste : fais une pause dans les nouvelles leçons et révise quelques jours." : taux.taux > 0.95 ? "Très solide. Tu peux accélérer les leçons si tu en as envie." : "Bon équilibre : assez difficile pour progresser, assez facile pour durer."}</p>` : "<p>Les premiers résultats arriveront avec ta première révision.</p>"}
    </section>
    <section class="mesure"><h2>Ta régularité, sur 12 semaines</h2>
      <p class="chiffre">${actifs}<small> ${actifs > 1 ? "jours d'activité" : "jour d'activité"}</small></p>
      <div class="calendrier" role="img" aria-label="${pluriel(actifs, "jour")} d'activité en 12 semaines">${calendrier.map((s) => `<span>${s.map((d) => `<i class="${d.fait ? "fait" : ""} ${d.aujourdhui ? "auj" : ""} ${d.futur ? "futur" : ""}"></i>`).join("")}</span>`).join("")}</div>
    </section>
    <section class="mesure"><h2>Révisions des 7 prochains jours</h2>
      <ol class="charge">${charge.map((c, i) => `<li><span>${c}</span><i style="--v:${c / max}"></i><small>${nomJour(i)}</small></li>`).join("")}</ol>
    </section>
    <section class="mesure"><h2>Mots qui te résistent</h2>
      ${fragiles.length ? colonne(fragiles, null, (m) => `<i>${progression.mots[m.mot].erreurs} erreurs</i>`) + resteDe(fragiles) : "<p>Aucun pour l'instant. Un mot apparaît ici après deux erreurs.</p>"}
      <div class="actions"><a class="bouton second" href="#/entrainement">S'entraîner sur ${pluriel(Math.min(10, vus), "mot")}</a></div>
    </section>`, { genre: "page suivi", onglet: "#/suivi" });
}

// ---------- Sauvegarde ----------

function reglages() {
  afficher(`
    <header class="barre"><a class="rond" href="#/" aria-label="Retour à l'accueil">${icone("retour")}</a></header>
    <header class="titre"><h1 tabindex="-1">Réglages</h1></header>
    <section class="mesure"><h2>Rappel quotidien</h2>
      <p>Motly ajoute un rendez-vous de dix minutes, répété chaque jour, dans l'agenda de ton téléphone.</p>
      <div class="champs"><label>Heure du rappel<input type="time" id="heure" value="08:00" required></label></div>
      <div class="empile"><button class="bouton" id="google">Ajouter à Google Agenda</button>
        <button class="lien" id="ics">Utiliser un autre agenda</button></div>
      <p id="message-rappel" role="status"></p></section>
    <section class="mesure"><h2>Sauvegarde</h2>
      <p>Ta progression n'existe que sur ce téléphone. Garde une copie de temps en temps, et avant de changer d'appareil.</p>
    <div class="empile">
      <button class="bouton" id="exporter">Télécharger une copie</button>
      <label class="bouton second">Restaurer une copie<input type="file" id="importer" accept=".json,application/json"></label>
    </div>
    <p class="calme" id="message" role="status">Restaurer remplace la progression actuelle par celle du fichier.</p></section>`, { genre: "page" });

  const telecharger = (contenu, type, nom) => {
    const url = URL.createObjectURL(new Blob([contenu], { type }));
    Object.assign(document.createElement("a"), { href: url, download: nom }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };
  const heure = () => document.getElementById("heure").value || "08:00";
  const adresseMotly = location.origin + location.pathname;
  const messageRappel = document.getElementById("message-rappel");
  vue.querySelector("#google").addEventListener("click", () => {
    window.open(lienGoogleAgenda(heure(), adresseMotly), "_blank", "noopener");
    messageRappel.textContent = "Avant d'enregistrer, vérifie la répétition chaque jour et mets la notification à 0 minute, sinon elle sonne en avance.";
  });
  vue.querySelector("#ics").addEventListener("click", () => {
    telecharger(fichierAgenda(heure(), adresseMotly), "text/calendar", "motly-rappel.ics");
    messageRappel.textContent = "Ouvre le fichier téléchargé pour ajouter le rappel à ton agenda.";
  });

  vue.querySelector("#exporter").addEventListener("click", () => {
    const d = new Date();
    const date = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
    telecharger(JSON.stringify(progression, null, 2), "application/json", `motly-${date}.json`);
  });

  document.getElementById("importer").addEventListener("change", async (e) => {
    const fichier = e.target.files[0];
    if (!fichier) return;
    const message = document.getElementById("message");
    let p = null;
    try { p = P.validerSauvegarde(JSON.parse(await fichier.text()), PAR_MOT, LECONS.length); } catch { /* fichier illisible */ }
    e.target.value = "";
    if (!p) { message.textContent = "Ce fichier n'est pas une sauvegarde de Motly. Rien n'a été modifié."; return; }
    const n = pluriel(Object.keys(p.mots).length, "mot");
    if (!confirm(`Remplacer la progression actuelle par cette copie (${n}) ?`)) return;
    enregistrer(p);
    installerCarnet(p.carnet);
    oublierSeance();
    message.textContent = `Progression restaurée : ${n}.`;
  });
}

// ---------- Navigation ----------
// Chaque écran a son adresse, pour que le bouton retour d'Android ramène à l'accueil.

const ROUTES = { "": accueil, lecon, relire, revision, lecons: sommaire, mots: mesMots, phrase: phraseDuMot, chercher, ajouter, exercer, relier, developper, suivi, bilan: bilanDeModule, entrainement, reglages };
const adresse = () => {
  const [, nom = "", numero] = location.hash.split("/");
  return { ecran: Object.hasOwn(ROUTES, nom) ? nom : "", numero: Number.parseInt(numero, 10) };
};
const aller = (h) => location.replace(h);
// Le dernier onglet affiché : c'est là que ramènent les exercices et la recherche.
let provenance = "";
const router = () => {
  const { ecran, numero } = adresse();
  if (["", "lecons", "exercer", "mots", "suivi"].includes(ecran)) provenance = ecran;
  ROUTES[ecran](numero);
};

window.addEventListener("hashchange", router);

// L'historique ne garde jamais plus que « accueil > écran » : sans cela, le bouton
// retour pressé depuis l'accueil relancerait une leçon déjà terminée.
const surAccueil = () => adresse().ecran === "";
let accueilDessous = false;
document.addEventListener("click", (e) => {
  const lien = e.target.closest('a[href^="#/"]');
  if (!lien) return;
  e.preventDefault();
  const cible = lien.getAttribute("href");
  if (cible === "#/") {
    if (surAccueil()) return;
    if (accueilDessous) { accueilDessous = false; history.back(); } else aller(cible);
  } else if (surAccueil()) {
    accueilDessous = true;
    location.hash = cible;
  } else aller(cible);
});
window.addEventListener("popstate", () => { if (surAccueil()) accueilDessous = false; });

// L'application peut rester ouverte en arrière-plan jusqu'au lendemain.
let dernierJour = jour();
document.addEventListener("visibilitychange", () => {
  if (document.hidden || jour() === dernierJour) return;
  dernierJour = jour();
  if (surAccueil()) accueil();
});

router();

navigator.storage?.persist?.();
if ("serviceWorker" in navigator) {
  // Une nouvelle version s'applique aussitôt, sauf au milieu d'une séance.
  const dejaInstallee = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (dejaInstallee && surAccueil()) location.reload();
  });
  navigator.serviceWorker.register("sw.js");
}
