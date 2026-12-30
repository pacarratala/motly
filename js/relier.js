// « Relier » : choisir le bon enchaînement entre deux idées, puis remettre un raisonnement dans l'ordre.
// Contenu et fonctions pures ; l'écran est dans app.js.

// Le lien logique et ce que fait chaque enchaînement. La clé sert aussi à la progression : ne pas la modifier.
export const LIENS = {
  "en effet": ["Cause", "Il justifie ce que tu viens d'affirmer."],
  "puisque": ["Cause", "Il rappelle une raison que l'autre connaît déjà."],
  "d'autant plus que": ["Cause", "Il ajoute une raison qui renforce la première."],
  "c'est pourquoi": ["Conséquence", "Il passe de la raison à ce qu'elle entraîne."],
  "dès lors": ["Conséquence", "À partir de ce fait, la suite s'impose."],
  "si bien que": ["Conséquence", "Il relie un fait à son résultat, dans la même phrase."],
  "or": ["Fait nouveau", "Il apporte un fait qui change la conclusion attendue."],
  "en revanche": ["Opposition", "Il met deux aspects en balance, sans annuler le premier."],
  "au contraire": ["Opposition", "Il remplace ce que tu viens de nier par son inverse."],
  "pourtant": ["Opposition", "La suite surprend : on attendait autre chose."],
  "certes": ["Concession", "Tu accordes un point avant de défendre le tien. Un « mais » ou un « toutefois » suit."],
  "bien que": ["Concession", "Un obstacle qui n'a pas empêché la suite. Le verbe est au subjonctif."],
  "cela dit": ["Concession", "Tu maintiens ton idée, avec une réserve."],
  "quand bien même": ["Concession", "Même dans ce cas imaginé, rien ne changerait. Le verbe est au conditionnel."],
  "en outre": ["Ajout", "Il ajoute un argument qui va dans le même sens."],
  "d'ailleurs": ["Ajout", "Il glisse un argument de plus, presque en passant."],
  "par exemple": ["Illustration", "Il passe de l'idée générale à un cas concret."],
  "notamment": ["Illustration", "Il cite les cas les plus marquants d'un ensemble."],
  "en l'occurrence": ["Illustration", "Il applique une idée générale au cas dont on parle."],
  "autrement dit": ["Reformulation", "Tu redis la même idée plus clairement."],
  "en somme": ["Conclusion", "Il résume en une phrase tout ce qui précède."],
  "faute de quoi": ["Condition", "Il annonce ce qui arrivera si ce n'est pas fait."],
  "à condition que": ["Condition", "Il pose une limite à ton accord. Le verbe est au subjonctif."],
  "pour en revenir à": ["Retour au fil", "Tu fermes une parenthèse et tu reprends ton sujet."],
};

// [phrase, avec la bonne réponse entre crochets ; trois réponses qui ne conviennent pas]
export const PHRASES = [
  ["Je préfère les réunions du matin. [En effet], tout le monde y est plus attentif.", "en revanche, pourtant, faute de quoi"],
  ["Ce projet me semble risqué. [En effet], personne n'a encore vérifié les coûts.", "en somme, c'est pourquoi, en revanche"],
  ["[Puisque] tu connais déjà le dossier, je passe directement aux chiffres.", "bien que, tandis que, si bien que"],
  ["Nous pouvons commencer, [puisque] tout le monde est là.", "si bien que, bien que, faute de quoi"],
  ["Il faut décider aujourd'hui, [d'autant plus que] le fournisseur ferme demain.", "bien que, si bien que, à condition que"],
  ["Cette formation me tente, [d'autant plus que] l'entreprise la finance.", "quand bien même, bien que, faute de quoi"],
  ["Les délais ont doublé en un an. [C'est pourquoi] je propose de changer de prestataire.", "en effet, pourtant, par exemple"],
  ["Je retiens mieux ce que j'écris. [C'est pourquoi] je prends toujours des notes.", "pourtant, en revanche, autrement dit"],
  ["Le client a refusé le devis. [Dès lors], il faut revoir notre offre.", "en effet, pourtant, par exemple"],
  ["Personne ne s'est porté volontaire. [Dès lors], il a fallu tirer au sort.", "en effet, certes, notamment"],
  ["Le train a eu deux heures de retard, [si bien que] j'ai manqué le début de la réunion.", "puisque, bien que, à condition que"],
  ["Son idée tenait en un dessin, [si bien que] tout le monde a compris.", "bien que, quand bien même, faute de quoi"],
  ["Nous comptions sur ce budget. [Or], il vient d'être supprimé.", "en effet, par exemple, c'est pourquoi"],
  ["Il faut trois signatures pour valider. [Or], nous n'en avons que deux.", "en somme, autrement dit, en effet"],
  ["Je suis à l'aise à l'écrit. [En revanche], parler en public me demande un effort.", "en effet, autrement dit, c'est pourquoi"],
  ["Le train est plus cher. [En revanche], il me laisse le temps de travailler.", "par exemple, en effet, faute de quoi"],
  ["Cette critique n'a pas cassé mon élan. [Au contraire], elle m'a donné envie de continuer.", "pourtant, par exemple, faute de quoi"],
  ["Ce silence n'est pas un désaccord. [Au contraire], il montre que chacun réfléchit.", "pourtant, c'est pourquoi, faute de quoi"],
  ["Tout était prêt depuis la veille. [Pourtant], rien ne s'est passé comme prévu.", "en effet, c'est pourquoi, en somme"],
  ["Je connais cette règle par cœur. [Pourtant], je me trompe à chaque fois.", "c'est pourquoi, autrement dit, en effet"],
  ["[Certes], cette solution coûte cher, mais elle nous fera gagner un an.", "c'est pourquoi, faute de quoi, au contraire"],
  ["[Certes], il débute dans le métier ; il a toutefois une vraie rigueur.", "dès lors, faute de quoi, au contraire"],
  ["[Bien que] le sujet soit technique, son exposé était très clair.", "puisque, d'autant plus que, si bien que"],
  ["Il a gardé son calme, [bien que] la question ait été brutale.", "puisque, si bien que, autrement dit"],
  ["L'idée me plaît beaucoup. [Cela dit], il faudra convaincre le reste de l'équipe.", "en effet, par exemple, autrement dit"],
  ["Ce restaurant est excellent. [Cela dit], il faut réserver trois semaines à l'avance.", "en somme, faute de quoi, au contraire"],
  ["[Quand bien même] nous doublerions le budget, le délai resterait trop court.", "puisque, à condition que, d'autant plus que"],
  ["Je tiendrais ma promesse, [quand bien même] personne ne le saurait.", "puisque, d'autant plus que, faute de quoi"],
  ["Ce logiciel est gratuit. [En outre], il fonctionne sans connexion.", "faute de quoi, en effet, autrement dit"],
  ["Le quartier est calme. [En outre], l'école est à cinq minutes.", "c'est pourquoi, autrement dit, au contraire"],
  ["Je ne crois pas à cette rumeur. [D'ailleurs], personne n'a pu citer sa source.", "en revanche, c'est pourquoi, faute de quoi"],
  ["Elle connaît très bien le Portugal. [D'ailleurs], elle y a vécu trois ans.", "pourtant, en somme, faute de quoi"],
  ["Certaines habitudes font gagner du temps. [Par exemple], je prépare ma journée la veille.", "en revanche, autrement dit, au contraire"],
  ["On peut réduire ses trajets. [Par exemple], deux réunions sur trois se font très bien à distance.", "pourtant, au contraire, faute de quoi"],
  ["Plusieurs services sont concernés, [notamment] la comptabilité et les achats.", "en revanche, si bien que, faute de quoi"],
  ["J'ai beaucoup appris de mes erreurs, [notamment] de la première.", "puisque, c'est pourquoi, bien que"],
  ["Il faut l'accord d'un responsable, [en l'occurrence] celui de la directrice.", "en revanche, si bien que, faute de quoi"],
  ["En cas de doute, on vérifie. [En l'occurrence], un simple appel aurait suffi.", "au contraire, faute de quoi, c'est pourquoi"],
  ["Le dossier est en attente de validation. [Autrement dit], rien n'avancera avant lundi.", "pourtant, par exemple, au contraire"],
  ["Il m'a répondu qu'il y réfléchirait. [Autrement dit], c'est non.", "en outre, par exemple, faute de quoi"],
  ["Le prix est correct, l'équipe est sérieuse et le délai nous convient. [En somme], c'est une bonne offre.", "pourtant, or, par exemple"],
  ["J'ai écouté, reformulé, puis proposé une date. [En somme], j'ai fait mon travail.", "au contraire, en revanche, faute de quoi"],
  ["Il faut confirmer avant midi, [faute de quoi] la réservation sera annulée.", "notamment, bien que, à condition que"],
  ["Donne un exemple précis, [faute de quoi] ton idée restera abstraite.", "bien que, si bien que, à condition que"],
  ["J'accepte ce délai, [à condition que] le programme soit fixé dès aujourd'hui.", "puisque, si bien que, d'autant plus que"],
  ["Tu peux partir plus tôt, [à condition que] le rapport soit terminé.", "puisque, si bien que, faute de quoi"],
  ["C'est une autre question, et elle mérite une réunion. [Pour en revenir à] notre budget, il manque un chiffre.", "à l'instar de, grâce à, au lieu de"],
  ["Nous parlions des délais avant cette parenthèse. [Pour en revenir à] ce sujet, je propose une date.", "à défaut de, grâce à, malgré"],
].map(([texte, faux]) => ({ cle: texte.match(/\[(.+?)\]/)[1].toLowerCase(), texte, faux: faux.split(", ") }));

// Raisonnements en quatre temps : j'affirme, j'explique, j'illustre, je nuance ou je conclus.
export const RAISONNEMENTS = {
  "Les réunions debout": [
    "Je trouve les réunions debout plus efficaces.",
    "En effet, personne n'a envie qu'elles s'éternisent.",
    "La dernière, par exemple, a duré douze minutes au lieu d'une heure.",
    "Certes, ce format ne convient pas à tous les sujets ; pour un point rapide, il est imbattable.",
  ],
  "Les notes à la main": [
    "À mon sens, on retient mieux ce qu'on écrit à la main.",
    "Cela tient au fait qu'on ne peut pas tout noter : il faut choisir.",
    "Concrètement, mes notes d'hier tiennent en dix lignes, et je m'en souviens encore.",
    "Le clavier reste plus rapide, j'en conviens, mais la vitesse n'est pas le but.",
  ],
  "Savoir dire non": [
    "Savoir dire non est une forme de respect.",
    "En acceptant tout, on finit en effet par décevoir ceux à qui l'on a promis.",
    "J'ai vécu ce cas au printemps : trois oui de trop, et deux dossiers rendus en retard.",
    "C'est pourquoi je préfère désormais un non clair à un oui fragile.",
  ],
  "Réfléchir en marchant": [
    "Je règle mieux mes problèmes en marchant.",
    "La raison en est simple : loin de l'écran, l'esprit se remet à relier les idées.",
    "Ainsi, la semaine dernière, j'ai trouvé le plan d'une présentation entre deux arrêts de bus.",
    "Cela ne remplace pas le travail au bureau ; c'en est plutôt le complément.",
  ],
  "Le train ou l'avion": [
    "Pour aller à Lyon, je choisis toujours le train.",
    "L'avion semble plus rapide ; or, il faut compter les contrôles et les trajets.",
    "La dernière fois, par exemple, ils m'auraient coûté une heure de plus.",
    "Dès lors, le calcul est vite fait.",
  ],
  "Apprendre un peu chaque jour": [
    "Dix minutes par jour valent mieux que deux heures le dimanche.",
    "La mémoire, en effet, a besoin de rappels rapprochés.",
    "J'ai fait l'essai avec l'espagnol : un mois de petites séances m'a plus appris qu'un trimestre de cours.",
    "Le dimanche n'est pas perdu pour autant : il sert à parler, une fois les mots en place.",
  ],
  "Cuisiner soi-même": [
    "Cuisiner soi-même n'est pas une perte de temps.",
    "Au contraire, c'est souvent plus rapide que de se faire livrer.",
    "Une omelette, par exemple, demande dix minutes, quand un livreur en met quarante.",
    "Certes, il faut avoir fait les courses ; mais une liste par semaine y suffit.",
  ],
  "Le bureau ouvert": [
    "Le bureau ouvert ne favorise pas toujours les échanges.",
    "Pour ne gêner personne, chacun finit en effet par mettre un casque.",
    "Dans mon ancienne équipe, par exemple, nous nous écrivions d'une table à l'autre.",
    "En somme, on a supprimé les murs, mais pas la distance.",
  ],
  "Demander de l'aide": [
    "Demander de l'aide tôt fait gagner du temps à tout le monde.",
    "Une erreur repérée le premier jour se corrige en effet en quelques minutes.",
    "La même, découverte la veille du rendu, m'a déjà coûté une nuit.",
    "Autrement dit, la question qui paraît naïve est souvent la plus rentable.",
  ],
  "Les messages du soir": [
    "Je ne réponds plus aux messages après vingt heures.",
    "En effet, une réponse tardive en appelle une autre, et la soirée y passe.",
    "C'est ce qui m'est arrivé en mars, pendant trois semaines de suite.",
    "Cela dit, je fais une exception pour les vraies urgences, qui sont rares.",
  ],
  "Relire sur papier": [
    "Pour relire un texte important, je l'imprime.",
    "Sur écran, en effet, l'œil glisse et laisse passer des fautes.",
    "Hier encore, j'en ai trouvé quatre sur une page que je croyais parfaite.",
    "Ce n'est pas très écologique, je l'admets ; je réserve donc ce réflexe aux textes qui comptent.",
  ],
  "Voyager sans plan": [
    "Un voyage trop organisé laisse peu de place à la surprise.",
    "En effet, quand chaque heure est prévue, on n'ose plus s'arrêter.",
    "À Porto, par exemple, c'est en me trompant de rue que j'ai trouvé le meilleur endroit du séjour.",
    "Je garde donc une demi-journée vide, quitte à réserver tout le reste.",
  ],
};

export const NIVEAU_ACQUIS = 2; // réussi deux fois de suite
export const maitrises = (suivi) => Object.keys(LIENS).filter((c) => suivi[c]?.niveau >= NIVEAU_ACQUIS).length;

const melanger = (liste, hasard) => {
  const t = [...liste];
  for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(hasard() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; }
  return t;
};

// Les ratés d'abord, puis ce qui n'a jamais été vu, puis le plus ancien.
const parPriorite = (cles, suivi, hasard) => {
  const rang = (c) => (!suivi[c] ? 0.5 : suivi[c].niveau);
  return melanger(cles, hasard).sort((a, b) => rang(a) - rang(b) || (suivi[a]?.jour ?? 0) - (suivi[b]?.jour ?? 0));
};

const questionLien = (cle, hasard) => {
  const p = melanger(PHRASES.filter((x) => x.cle === cle), hasard)[0];
  return { type: "lien", cle, texte: p.texte, choix: melanger([cle, ...p.faux], hasard) };
};

// Les phrases mélangées ne sont jamais présentées dans le bon ordre.
const questionOrdre = (cle, hasard) => {
  const ordre = melanger([0, 1, 2, 3], hasard);
  return { type: "ordre", cle, phrases: RAISONNEMENTS[cle], ordre: ordre.every((x, i) => x === i) ? [2, 0, 3, 1] : ordre };
};

export const refaire = (q, hasard = Math.random) => ({ ...(q.type === "lien" ? questionLien : questionOrdre)(q.cle, hasard), reprise: true });

// Une série de sept : cinq enchaînements et deux raisonnements.
export function tirerSerie(suivi, hasard = Math.random) {
  const liens = parPriorite(Object.keys(LIENS), suivi, hasard).slice(0, 5).map((c) => questionLien(c, hasard));
  const [a, b] = parPriorite(Object.keys(RAISONNEMENTS), suivi, hasard).map((c) => questionOrdre(c, hasard));
  return [...liens.slice(0, 3), a, ...liens.slice(3), b];
}
