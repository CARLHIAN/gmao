export type Etat = "actif" | "en_stock" | "en_panne" | "en_maintenance" | "reforme";

export const ETATS: Etat[] = ["actif", "en_stock", "en_panne", "en_maintenance", "reforme"];

export const LIBELLES_ETAT: Record<Etat, string> = {
  actif: "Actif",
  en_stock: "En stock",
  en_panne: "En panne",
  en_maintenance: "En maintenance",
  reforme: "Réformé",
};

/**
 * Ton de l'étiquette d'état, constant dans toute l'application (règle de la charte) :
 * bleu = en service, orange = à traiter, neutre = hors circuit.
 */
export const TON_ETAT: Record<Etat, "bleu" | "orange" | "neutre"> = {
  actif: "bleu",
  en_stock: "neutre",
  en_panne: "orange",
  en_maintenance: "orange",
  reforme: "neutre",
};

export const LIBELLES_TYPE_MAINTENANCE: Record<string, string> = {
  controle_qualite: "Contrôle qualité",
  preventive: "Préventive",
  curative: "Curative",
};

export const LIBELLES_STATUT_MAINTENANCE: Record<string, string> = {
  a_faire: "À faire",
  en_cours: "En cours",
  faite: "Faite",
};

export const LIBELLES_RESULTAT: Record<string, string> = {
  conforme: "Conforme",
  non_conforme: "Non conforme",
};

/** Tons d'étiquette, même logique que TON_ETAT : orange = à traiter, bleu = en ordre ou en cours, neutre = clos. */
export const TON_STATUT_MAINTENANCE: Record<string, "bleu" | "orange" | "neutre"> = {
  a_faire: "orange",
  en_cours: "bleu",
  faite: "neutre",
};

export const TON_RESULTAT: Record<string, "bleu" | "orange" | "neutre"> = {
  conforme: "bleu",
  non_conforme: "orange",
};

export const LIBELLES_ACTION: Record<string, string> = {
  creation: "Création",
  etat: "Changement d'état",
  pret: "Prêt",
  retour: "Retour de prêt",
  transfert: "Transfert",
  remise_en_stock: "Remise en stock",
  maintenance_ouverte: "Maintenance ouverte",
  maintenance_close: "Maintenance close",
};

/** Libellé lisible d'une valeur d'historique (un état, ou un code d'établissement laissé tel quel). */
export function libelleValeur(v: string | null): string {
  if (!v) return "";
  return (LIBELLES_ETAT as Record<string, string>)[v] ?? v;
}
