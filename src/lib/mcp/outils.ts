import "server-only";
import { referentiels, listerEquipements, type LigneEquipement } from "../donnees";
import { aujourdhuiParis, echeancesMaintenance, formatDate, prochaineEcheance } from "../metier/calculs";
import { operateurMcp, preter, trouverEtablissement } from "../metier/operations";
import { disponibilitePret, type SituationEquipement } from "../metier/regles";
import { ETATS, LIBELLES_ETAT, type Etat } from "../referentiels";

// Les trois outils du serveur MCP, écrits en texte simple pour être lus par Claude.
// Ils réutilisent les mêmes lectures et les mêmes règles que les écrans : un refus est identique partout.

const norm = (x: string) =>
  x
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[_\s-]+/g, " ")
    .trim();

/** « endoscopes », « Endoscope » → nom exact du type, ou null. */
async function resoudreType(saisie: string): Promise<string | null> {
  const { types } = await referentiels();
  const s = norm(saisie).replace(/s$/, "");
  return types.find((t) => norm(t.nom).replace(/s$/, "") === s)?.nom ?? types.find((t) => norm(t.nom).includes(s))?.nom ?? null;
}

/** « en panne », « en_panne », « panne », « réformé » → état, ou null. */
function resoudreEtat(saisie: string): Etat | null {
  const s = norm(saisie);
  return (
    ETATS.find((e) => norm(e) === s || norm(LIBELLES_ETAT[e]) === s) ??
    ETATS.find((e) => norm(LIBELLES_ETAT[e]).includes(s)) ??
    null
  );
}

export function situation(l: LigneEquipement): SituationEquipement {
  return {
    numero_inventaire: l.numero_inventaire,
    etat: l.etat,
    etat_depuis: l.etat_depuis,
    etablissement: l.etablissement,
    prochaine_maintenance: l.prochaine_maintenance,
    dates_maintenances_a_faire: l.dates_maintenances_a_faire,
    pret_ouvert: l.pret ? { destination: l.pret.destination, retour_prevu: l.pret.retour_prevu } : null,
  };
}

function sansPrefixe(message: string): string {
  return message.replace(/^Refusé \([A-Z0-9]+\) : /, "");
}

/** « mardi 08/12/2026 » : permet à Claude de convertir « jusqu'à vendredi » en date sans se tromper. */
function dateDuJour(): string {
  const auj = aujourdhuiParis();
  const jour = new Intl.DateTimeFormat("fr-FR", { weekday: "long", timeZone: "UTC" }).format(new Date(`${auj}T12:00:00Z`));
  return `${jour} ${formatDate(auj)}`;
}

// ---------- equipements ----------

export async function outilEquipements(p: { type?: string; etablissement?: string; etat?: string }): Promise<string> {
  const criteres: string[] = [];
  let type: string | undefined;
  let etablissement: string | undefined;
  let etat: Etat | undefined;

  if (p.type?.trim()) {
    const t = await resoudreType(p.type);
    if (!t) return `Type d'équipement inconnu : « ${p.type} ». Types connus : ${(await referentiels()).types.map((x) => x.nom).join(", ")}.`;
    type = t;
    criteres.push(`type ${t}`);
  }
  if (p.etablissement?.trim()) {
    const e = await trouverEtablissement(p.etablissement);
    if (!e) return `Établissement inconnu : « ${p.etablissement} ». Établissements : ${(await referentiels()).etablissements.map((x) => `${x.code} (${x.nom})`).join(", ")}.`;
    etablissement = e.code;
    criteres.push(`établissement ${e.code}`);
  }
  if (p.etat?.trim()) {
    const e = resoudreEtat(p.etat);
    if (!e) return `État inconnu : « ${p.etat} ». États possibles : ${ETATS.map((x) => LIBELLES_ETAT[x]).join(", ")}.`;
    etat = e;
    criteres.push(`état ${LIBELLES_ETAT[e]}`);
  }

  const lignes = await listerEquipements({ type, etablissement, etat });
  const titre = `Au ${dateDuJour()} : ${lignes.length} équipement(s)${criteres.length ? ` (${criteres.join(", ")})` : ""}${etat ? "" : ", réformés exclus"}.`;
  if (lignes.length === 0) return titre;

  const aujourdhui = aujourdhuiParis();
  const comptes = new Map<string, Map<Etat, number>>();
  let pretables = 0;
  const detail = lignes.map((l) => {
    const parEtat = comptes.get(l.etablissement) ?? new Map<Etat, number>();
    parEtat.set(l.etat, (parEtat.get(l.etat) ?? 0) + 1);
    comptes.set(l.etablissement, parEtat);

    const v = disponibilitePret(situation(l), aujourdhui);
    if (v.ok) pretables++;
    const pret = l.pret
      ? ` · prêté à ${l.pret.destination} jusqu'au ${formatDate(l.pret.retour_prevu)}${l.pret.etat.enRetard ? ` (EN RETARD de ${l.pret.etat.jours} j)` : ""}`
      : "";
    const prochaine = l.prochaine_maintenance ? ` · prochaine maintenance ${formatDate(l.prochaine_maintenance)}` : "";
    return `- ${l.numero_inventaire} · ${l.type} ${l.marque} ${l.modele} · ${l.etablissement} · ${LIBELLES_ETAT[l.etat]}${pret}${prochaine} · ${
      v.ok ? "PRÊTABLE" : `non prêtable : ${sansPrefixe(v.message)}`
    }`;
  });

  const decompte = [...comptes.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([code, parEtat]) => `- ${code} : ${ETATS.filter((e) => parEtat.has(e)).map((e) => `${parEtat.get(e)} ${LIBELLES_ETAT[e].toLowerCase()}`).join(", ")}`);

  return [titre, `Prêtables maintenant : ${pretables}.`, "", "Décompte par établissement :", ...decompte, "", "Détail :", ...detail].join("\n");
}

// ---------- preter ----------

/** Accepte AAAA-MM-JJ ou JJ/MM/AAAA. */
export function lireDate(saisie: string): string | null {
  const s = saisie.trim();
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  const iso = m ? s : (m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s)) ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : null;
  if (!iso) return null;
  const d = new Date(`${iso}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso ? iso : null;
}

export async function outilPreter(p: { equipement: string; destination: string; retour_prevu: string; service?: string }): Promise<{ texte: string; refus: boolean }> {
  const date = lireDate(p.retour_prevu);
  if (!date) return { texte: `Refusé (SAISIE) : date de retour illisible « ${p.retour_prevu} ». Format attendu : AAAA-MM-JJ.`, refus: true };
  const r = await preter(await operateurMcp(), p.equipement.trim().toUpperCase(), p.destination, date, p.service);
  return { texte: r.message, refus: !r.ok };
}

// ---------- maintenances_a_venir ----------

export async function outilMaintenancesAVenir(p: { jours?: number; etablissement?: string }): Promise<string> {
  const jours = Math.min(Math.max(Math.round(p.jours ?? 15), 0), 365);
  let etablissement: string | undefined;
  if (p.etablissement?.trim()) {
    const e = await trouverEtablissement(p.etablissement);
    if (!e) return `Établissement inconnu : « ${p.etablissement} ».`;
    etablissement = e.code;
  }
  const aujourdhui = aujourdhuiParis();
  const { en_retard, a_venir } = echeancesMaintenance(await listerEquipements({ etablissement }), aujourdhui, jours);
  const portee = etablissement ? ` à ${etablissement}` : "";

  const ligne = (l: LigneEquipement, quand: string) => `- ${l.numero_inventaire} · ${l.type} ${l.marque} ${l.modele} · ${l.etablissement} · ${LIBELLES_ETAT[l.etat]} · ${quand}`;
  return [
    `Maintenances${portee} au ${dateDuJour()}, sur les ${jours} prochains jours.`,
    "",
    `En retard (${en_retard.length}) :`,
    ...(en_retard.length ? en_retard.map((l) => ligne(l, `prévue le ${l.maintenance.depassee ? formatDate(l.maintenance.depuis) : "?"}, non faite`)) : ["- aucune"]),
    "",
    `À venir (${a_venir.length}) :`,
    ...(a_venir.length ? a_venir.map((l) => ligne(l, `le ${formatDate(prochaineEcheance(l)!)}`)) : ["- aucune"]),
  ].join("\n");
}
