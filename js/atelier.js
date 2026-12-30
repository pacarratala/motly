// « Développer une idée » : passer d'une affirmation courte à un raisonnement qui se tient,
// puis le dire à voix haute et le défendre. Contenu et fonctions pures ; les écrans sont dans app.js.

// `formules` : débuts de phrase à toucher pour les insérer. Une seule fonction par étape.
export const ETAPES = [
  {
    nom: "J'affirme", consigne: "Quelle est ton idée ?", aide: "Une seule phrase, courte et nette.",
    formules: ["Je pense que", "À mon sens,", "J'ai la conviction que", "Ce qui me frappe, c'est que"],
    exemple: "Je pense que le télétravail me rend plus efficace.",
  },
  {
    nom: "J'explique", consigne: "Pourquoi ?", aide: "Donne ta raison principale, une seule.",
    formules: ["En effet,", "Cela tient au fait que", "La raison principale, c'est que", "Autrement dit,"],
    exemple: "En effet, je suis moins interrompu et je garde ma concentration plus longtemps.",
  },
  {
    nom: "J'illustre", consigne: "Un exemple ?", aide: "Un fait vécu ou précis : un lieu, un moment, un chiffre.",
    formules: ["Par exemple,", "Concrètement,", "La semaine dernière,", "Je pense notamment à"],
    exemple: "La semaine dernière, j'ai terminé en une matinée un dossier qui m'aurait pris deux jours au bureau.",
  },
  {
    nom: "Je nuance et je conclus", consigne: "Et donc ?", aide: "Reconnais une limite, puis reviens à ton idée.",
    formules: ["Certes,", "Cela dit,", "C'est pourquoi", "Dès lors,", "En somme,"],
    exemple: "Certes, les échanges sont moins spontanés ; c'est pourquoi deux jours par semaine me semblent un bon équilibre.",
  },
];

export const SUJETS = [
  "Une réunion doit-elle toujours avoir un ordre du jour ?",
  "Faut-il répondre à ses messages professionnels le soir ?",
  "Vaut-il mieux travailler seul ou en équipe ?",
  "Qu'est-ce qui fait un bon responsable ?",
  "Faut-il dire à un collègue que son travail ne convient pas ?",
  "Vaut-il mieux finir vite ou finir parfaitement ?",
  "Un appel vaut-il mieux qu'un long message ?",
  "Apprend-on davantage de ses erreurs ou de ses réussites ?",
  "Faut-il aimer son métier pour bien le faire ?",
  "La semaine de quatre jours est-elle une bonne idée ?",
  "Faut-il changer de métier plusieurs fois dans sa vie ?",
  "Quelle habitude de travail conseillerais-tu à quelqu'un qui débute ?",
  "Les bureaux ouverts facilitent-ils vraiment les échanges ?",
  "Faut-il parler de son salaire avec ses collègues ?",
  "L'intelligence artificielle nous fait-elle gagner du temps ?",
  "Faut-il limiter le temps passé sur son téléphone ?",
  "Les réseaux sociaux rapprochent-ils les gens ?",
  "Vaut-il mieux lire sur papier ou sur écran ?",
  "Un film peut-il être meilleur que le livre dont il est tiré ?",
  "Faut-il toujours dire la vérité à ses amis ?",
  "Peut-on être ami avec quelqu'un qui pense tout le contraire ?",
  "Vaut-il mieux vivre en ville ou à la campagne ?",
  "Faut-il planifier ses vacances ou improviser ?",
  "Peut-on se passer de voiture au quotidien ?",
  "Cuisiner soi-même, est-ce une contrainte ou un plaisir ?",
  "Le sport devrait-il occuper plus de place dans nos journées ?",
  "Faut-il acheter moins, mais mieux ?",
  "Vaut-il mieux acheter ou louer son logement ?",
  "L'argent change-t-il les gens ?",
  "L'école prépare-t-elle bien à la vie adulte ?",
  "Peut-on apprendre une langue sans vivre dans le pays ?",
  "Faut-il suivre l'actualité tous les jours ?",
  "S'ennuyer, est-ce utile ?",
  "La première impression est-elle la bonne ?",
  "Faut-il savoir dire non plus souvent ?",
  "Quel objet du quotidien mériterait d'être mieux conçu ?",
];

// Trois relances par séance : une qui creuse, une qui contredit, une qui fait perdre le fil.
export const RELANCES = [
  [
    { question: "Qu'est-ce qui te fait dire ça ?", formules: ["Ce qui me fait dire ça, c'est que…", "Il y a surtout une raison :"] },
    { question: "Tu aurais un autre exemple ?", formules: ["Un autre cas me vient en tête :", "On le voit aussi quand…"] },
    { question: "Qu'est-ce que tu entends par là, exactement ?", formules: ["Ce que je veux dire, c'est que…", "Autrement dit,"] },
    { question: "Concrètement, ça change quoi ?", formules: ["La conséquence, c'est que…", "Prenons un cas précis :"] },
  ],
  [
    { question: "Je ne suis pas d'accord, c'est souvent l'inverse.", formules: ["C'est vrai dans certains cas. Pour autant,", "Je comprends, mais…"] },
    { question: "Tu n'exagères pas un peu ?", formules: ["Je nuance :", "Peut-être sur ce point. En revanche,"] },
    { question: "Et ceux qui vivent exactement le contraire ?", formules: ["Je te rejoins sur un point :", "Leur situation est différente, parce que…"] },
    { question: "Tout le monde ne peut pas faire comme toi.", formules: ["J'en conviens. Cela dit,", "Certes, mais…"] },
  ],
  [
    { question: "Au fait, ça me rappelle tout autre chose…", formules: ["Pour revenir à ce que je disais,", "Gardons ça pour après. Là où je voulais en venir, c'est que…"] },
    { question: "Attends, je ne te suis plus. Tu disais quoi ?", formules: ["Je reprends :", "L'idée tient en une phrase :"] },
    { question: "Je t'ai coupé la parole. Tu en étais où ?", formules: ["Je disais donc que…", "Je reprends là où j'en étais :"] },
    { question: "D'accord, mais où veux-tu en venir ?", formules: ["Là où je veux en venir, c'est que…", "En somme,"] },
  ],
];

const auHasard = (liste, hasard) => liste[Math.floor(hasard() * liste.length)];

// Un sujet jamais traité tant qu'il en reste, et différent de celui qui est affiché.
export function choisirSujet(faits, actuel = null, hasard = Math.random) {
  const autres = SUJETS.filter((s) => s !== actuel);
  const neufs = autres.filter((s) => !faits.includes(s));
  return auHasard(neufs.length ? neufs : autres, hasard);
}

export const tirerRelances = (hasard = Math.random) => RELANCES.map((r) => auHasard(r, hasard));

// Texte libre : gardé tel quel, sur une ligne. Toujours l'échapper à l'affichage.
export const auPropre = (s, max = 400) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, max).trim() : "");

// Insère un mot ou une formule à la place du curseur, avec les espaces et la majuscule qui conviennent.
export function inserer(texte, debut, fin, ajout) {
  const avant = texte.slice(0, debut).trimEnd();
  const apres = texte.slice(fin).trimStart();
  const enTete = !avant || /[.!?…]$/.test(avant);
  const mot = (enTete ? ajout[0].toUpperCase() : ajout[0].toLowerCase()) + ajout.slice(1);
  const colle = /['’]$/.test(avant) || !avant;
  const tete = `${avant}${colle ? "" : " "}${mot}${/^[.,…)]/.test(apres) ? "" : " "}`;
  return { texte: tete + apres, position: tete.length };
}

// Les premiers mots d'une phrase, pour la retrouver sans la lire.
export function amorce(texte, n = 5) {
  const mots = texte.split(" ");
  return mots.length > n ? `${mots.slice(0, n).join(" ").replace(/[,;:.]+$/, "")}…` : texte;
}

export const enTexte = (textes) => textes.map((t) => (/[.!?…]$/.test(t) ? t : `${t}.`)).join(" ");

export const demandeDeRetour = ({ sujet, textes }) => `Je m'entraîne à développer mes idées sans perdre le fil.

Sujet : ${sujet}
Mon développement : ${enTexte(textes)}

1. Dis-moi si mes phrases s'enchaînent logiquement et, sinon, à quel endroit on perd le fil.
2. Propose-moi trois formulations plus précises, sans changer mon style.
3. Joue ensuite mon interlocuteur : pose-moi une question à la fois, pendant cinq échanges, et signale-moi si je m'éloigne du sujet.`;

// Exercice interrompu, relu depuis le stockage. `etape` : 0 à 3 pour l'écriture, 4 pour l'oral, 5 pour les relances.
export function validerBrouillon(b) {
  const sujet = auPropre(b?.sujet, 160);
  if (!sujet || !Array.isArray(b.textes) || b.textes.length !== ETAPES.length || !b.textes.every((t) => typeof t === "string")) return null;
  if (!Number.isInteger(b.etape) || b.etape < 0 || b.etape > 5) return null;
  const vide = b.textes.findIndex((t) => !auPropre(t));
  return { sujet, textes: b.textes, etape: vide < 0 ? b.etape : Math.min(b.etape, vide) };
}
