import m01 from "./cours/01.js";
import m02 from "./cours/02.js";
import m03 from "./cours/03.js";
import m04 from "./cours/04.js";
import m05 from "./cours/05.js";
import m06 from "./cours/06.js";
import m07 from "./cours/07.js";
import m08 from "./cours/08.js";
import m09 from "./cours/09.js";
import m10 from "./cours/10.js";
import m11 from "./cours/11.js";
import m12 from "./cours/12.js";

// Le programme : 12 modules de 5 leçons, 5 mots par leçon. Le contenu est dans js/cours/.
// Dans les exemples (`ex`, `ex2`) et la mise en situation (`texte`), le mot étudié est entre
// crochets : il est mis en valeur dans la fiche et remplacé par un blanc dans les exercices.
// `mot` est l'identifiant utilisé dans la progression : ne pas le modifier après coup.
// De même, ajouter les nouveaux modules à la fin : la progression retient le numéro des leçons.
export const MODULES = [m01, m02, m03, m04, m05, m06, m07, m08, m09, m10, m11, m12];
export const LECONS = MODULES.flatMap((m, i) => m.lecons.map((l) => ({ ...l, module: i })));
export const leconsDuModule = (i) => LECONS.flatMap((l, k) => (l.module === i ? [k] : []));

// Liste à plat, avec le numéro de leçon de chaque mot. Les mots du carnet s'y ajoutent.
export const MOTS = LECONS.flatMap((l, i) => l.mots.map((m) => ({ syn: [], ...m, lecon: i })));
export const TOTAL = MOTS.length;
export const PAR_MOT = new Map(MOTS.map((m) => [m.mot, m]));

// Remplace les mots personnels de l'utilisateur, qui suivent les mêmes révisions que les autres.
export function installerCarnet(carnet) {
  MOTS.length = TOTAL;
  for (const [mot, m] of PAR_MOT) if (m.perso) PAR_MOT.delete(mot);
  for (const c of carnet) {
    if (PAR_MOT.has(c.mot)) continue;
    const m = { syn: [], ...c, perso: true };
    MOTS.push(m);
    PAR_MOT.set(m.mot, m);
  }
}
