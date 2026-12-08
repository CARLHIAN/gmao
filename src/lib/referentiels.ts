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
/** Bleu plein = en service, bleu contour = disponible en stock, orange = à traiter, neutre = réformé. */
export const TON_ETAT: Record<Etat, "bleu" | "bleu-contour" | "orange" | "neutre"> = {
  actif: "bleu",
  en_stock: "bleu-contour",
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

/** Tons d'étiquette : orange = à traiter, bleu contour = en cours, bleu plein = fait ou conforme. */
export const TON_STATUT_MAINTENANCE: Record<string, "bleu" | "bleu-contour" | "orange"> = {
  a_faire: "orange",
  en_cours: "bleu-contour",
  faite: "bleu",
};

export const TON_RESULTAT: Record<string, "bleu" | "orange"> = {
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
