// Rappel quotidien : l'application ne peut pas envoyer de notification sans serveur,
// elle crée donc un rendez-vous répété dans l'agenda du téléphone.
const TITRE = "Motly : ma leçon du jour";
const deux = (n) => String(n).padStart(2, "0");
const horodater = (d) => `${d.getFullYear()}${deux(d.getMonth() + 1)}${deux(d.getDate())}T${deux(d.getHours())}${deux(d.getMinutes())}00`;

// Aujourd'hui si l'heure n'est pas passée, sinon demain.
export function premierRappel(heure, maintenant = new Date()) {
  const [h, m] = heure.split(":").map(Number);
  const d = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate(), h, m);
  if (d <= maintenant) d.setDate(d.getDate() + 1);
  return d;
}

export function lienGoogleAgenda(heure, adresse, maintenant, fuseau = Intl.DateTimeFormat().resolvedOptions().timeZone) {
  const debut = premierRappel(heure, maintenant);
  const fin = new Date(debut.getTime() + 600000);
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: "TEMPLATE", text: TITRE, dates: `${horodater(debut)}/${horodater(fin)}`, ctz: fuseau, recur: "RRULE:FREQ=DAILY", details: adresse,
  }).toString().replace(/\+/g, "%20")}`;
}

// Fichier d'agenda standard, avec l'alerte à l'heure dite. L'heure suit le fuseau du téléphone.
export function fichierAgenda(heure, adresse, maintenant = new Date()) {
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Motly//FR", "BEGIN:VEVENT", "UID:rappel-quotidien@motly",
    `DTSTAMP:${maintenant.toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART:${horodater(premierRappel(heure, maintenant))}`,
    "DURATION:PT10M", "RRULE:FREQ=DAILY", `SUMMARY:${TITRE}`, `DESCRIPTION:${adresse}`, "TRANSP:TRANSPARENT",
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${TITRE}`, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
}
