// Valeurs calculées, jamais stockées (spec.md §2, « Valeurs calculées »).
// Fonctions pures : aucune dépendance à la base ni à l'heure système, la date du jour est passée en paramètre.
// Les dates sont des chaînes ISO « AAAA-MM-JJ », comparables directement.

export type DateISO = string;

/** La date du jour en heure de Paris, au format AAAA-MM-JJ. */
export function aujourdhuiParis(maintenant: Date = new Date()): DateISO {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(maintenant);
}

/** Nombre de jours de `a` à `b` (positif si b est après a). */
export function joursEntre(a: DateISO, b: DateISO): number {
  const ms = Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

/** « 2026-12-08 » → « 08/12/2026 ». */
export function formatDate(d: DateISO | null | undefined): string {
  if (!d) return "—";
  const [a, m, j] = d.slice(0, 10).split("-");
  return `${j}/${m}/${a}`;
}

export type MaintenanceDepassee = { depassee: false } | { depassee: true; depuis: DateISO };

/**
 * Maintenance dépassée : la prochaine maintenance est passée, ou une maintenance « à faire »
 * a une date prévue passée. `depuis` est la plus ancienne de ces dates.
 */
export function maintenanceDepassee(
  prochaineMaintenance: DateISO | null,
  datesAFaire: DateISO[],
  aujourdhui: DateISO,
): MaintenanceDepassee {
  const candidates = [prochaineMaintenance, ...datesAFaire].filter(
    (d): d is DateISO => d !== null && d < aujourdhui,
  );
  if (candidates.length === 0) return { depassee: false };
  return { depassee: true, depuis: candidates.sort()[0] };
}

export type EtatPret = { enRetard: false } | { enRetard: true; jours: number };

/** Un prêt ouvert dont la date de retour prévue est passée est « en retard » (règle R2). */
export function etatPret(retourPrevu: DateISO, retourReel: DateISO | null, aujourdhui: DateISO): EtatPret {
  if (retourReel !== null || retourPrevu >= aujourdhui) return { enRetard: false };
  return { enRetard: true, jours: joursEntre(retourPrevu, aujourdhui) };
}
