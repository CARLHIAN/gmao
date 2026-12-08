// Règles métier de la GMAO (spec.md §3), en fonctions pures.
// Chaque fonction reçoit une photo de la situation et renvoie « autorisé » ou un refus
// qui cite la règle et le fait bloquant. Les écrans et le serveur MCP passent par ici :
// une règle n'est écrite qu'une fois.

import type { Etat } from "../referentiels";
import { LIBELLES_ETAT } from "../referentiels";
import { ajouterJours, formatDate, maintenanceDepassee, type DateISO } from "./calculs";

export type Role = "coordination" | "biomedical" | "resp_bloc" | "mcp";

export type Acteur = {
  role: Role;
  /** Code de l'établissement, pour un responsable de bloc. */
  etablissement: string | null;
};

export type SituationEquipement = {
  numero_inventaire: string;
  etat: Etat;
  etat_depuis: DateISO; // date (AAAA-MM-JJ) du dernier changement d'état
  etablissement: string; // code de l'établissement de rattachement
  prochaine_maintenance: DateISO | null;
  dates_maintenances_a_faire: DateISO[];
  pret_ouvert: { destination: string; retour_prevu: DateISO } | null;
};

export type CodeRegle = "R1" | "R2" | "R5" | "R6" | "R7" | "R8" | "R9" | "R11" | "ETAT" | "SAISIE";

export type Verdict = { ok: true } | { ok: false; code: CodeRegle; message: string };

const OK: Verdict = { ok: true };

function refus(code: CodeRegle, message: string): Verdict {
  return { ok: false, code, message: `Refusé (${code}) : ${message}` };
}

// ---------- R8 : droits par rôle ----------

export type Action = "pret" | "retour" | "transfert" | "etat" | "remise_en_stock" | "reforme" | "maintenance";

const DROITS: Record<Action, Role[]> = {
  pret: ["coordination", "biomedical", "mcp"],
  retour: ["coordination", "biomedical", "mcp"],
  transfert: ["coordination", "mcp"],
  etat: ["coordination", "biomedical", "resp_bloc", "mcp"],
  remise_en_stock: ["coordination", "biomedical", "mcp"],
  reforme: ["coordination", "biomedical", "mcp"],
  maintenance: ["coordination", "biomedical", "mcp"],
};

const LIBELLE_ACTION: Record<Action, string> = {
  pret: "prêter un équipement",
  retour: "enregistrer un retour de prêt",
  transfert: "transférer un équipement",
  etat: "changer l'état d'un équipement",
  remise_en_stock: "remettre un équipement en stock",
  reforme: "réformer un équipement",
  maintenance: "gérer les maintenances",
};

const QUI_PEUT: Record<Action, string> = {
  pret: "seuls la coordination et les biomédicaux le peuvent",
  retour: "seuls la coordination et les biomédicaux le peuvent",
  transfert: "seule la coordination le peut",
  etat: "tous les rôles le peuvent",
  remise_en_stock: "seuls la coordination et les biomédicaux le peuvent",
  reforme: "seuls la coordination et les biomédicaux le peuvent",
  maintenance: "seuls la coordination et les biomédicaux le peuvent",
};

export function verifierDroit(acteur: Acteur, action: Action, eq?: SituationEquipement): Verdict {
  if (!DROITS[action].includes(acteur.role)) {
    return refus("R8", `vous ne pouvez pas ${LIBELLE_ACTION[action]} : ${QUI_PEUT[action]}.`);
  }
  if (acteur.role === "resp_bloc" && eq && eq.etablissement !== acteur.etablissement) {
    return refus(
      "R8",
      `un responsable de bloc ne change l'état que des équipements de son établissement (${acteur.etablissement ?? "aucun"}) ; ${eq.numero_inventaire} est rattaché à ${eq.etablissement}.`,
    );
  }
  return OK;
}

// ---------- Prêt : R1, R2, R5, R7, R8 ----------

export type DemandePret = { destination: string; retour_prevu: DateISO };

const DATE_VALIDE = /^\d{4}-\d{2}-\d{2}$/;

export function verifierPret(
  acteur: Acteur,
  eq: SituationEquipement,
  demande: DemandePret,
  aujourdhui: DateISO,
): Verdict {
  const droit = verifierDroit(acteur, "pret");
  if (!droit.ok) return droit;

  // R1 : l'équipement doit être disponible
  if (eq.etat === "en_panne" || eq.etat === "en_maintenance" || eq.etat === "reforme") {
    const depuis = eq.etat === "reforme" ? "" : ` depuis le ${formatDate(eq.etat_depuis)}`;
    return refus("R1", `${eq.numero_inventaire} est ${LIBELLES_ETAT[eq.etat].toLowerCase()}${depuis}.`);
  }
  const maintenance = maintenanceDepassee(eq.prochaine_maintenance, eq.dates_maintenances_a_faire, aujourdhui);
  if (maintenance.depassee) {
    return refus("R1", `la maintenance de ${eq.numero_inventaire} est dépassée depuis le ${formatDate(maintenance.depuis)}.`);
  }

  // R2 : un seul prêt ouvert
  if (eq.pret_ouvert) {
    return refus(
      "R2",
      `${eq.numero_inventaire} est déjà prêté à ${eq.pret_ouvert.destination} jusqu'au ${formatDate(eq.pret_ouvert.retour_prevu)}.`,
    );
  }

  // R5 : pas de prêt à son propre établissement
  if (demande.destination === eq.etablissement) {
    return refus("R5", `${eq.numero_inventaire} est déjà rattaché à ${eq.etablissement} : un prêt se fait vers un autre établissement.`);
  }

  // R7 : date de retour prévue valide et future
  if (!DATE_VALIDE.test(demande.retour_prevu) || Number.isNaN(Date.parse(demande.retour_prevu))) {
    return refus("R7", "indiquez une date de retour prévue valide.");
  }
  if (demande.retour_prevu <= aujourdhui) {
    return refus("R7", `la date de retour prévue (${formatDate(demande.retour_prevu)}) doit être postérieure à aujourd'hui.`);
  }

  return OK;
}

/**
 * L'équipement peut-il être prêté, indépendamment de la destination et de la date ?
 * C'est la règle de prêt elle-même (R1, R2), appliquée avec les droits de la coordination.
 */
export function disponibilitePret(eq: SituationEquipement, aujourdhui: DateISO): Verdict {
  return verifierPret(
    { role: "coordination", etablissement: null },
    eq,
    { destination: "\u0000autre", retour_prevu: "9999-12-31" },
    aujourdhui,
  );
}

// ---------- Retour de prêt ----------

export function verifierRetour(acteur: Acteur, eq: SituationEquipement): Verdict {
  const droit = verifierDroit(acteur, "retour");
  if (!droit.ok) return droit;
  if (!eq.pret_ouvert) return refus("R2", `${eq.numero_inventaire} n'a aucun prêt en cours.`);
  return OK;
}

// ---------- Transfert : R6, R8 ----------

export function verifierTransfert(acteur: Acteur, eq: SituationEquipement, destination: string): Verdict {
  const droit = verifierDroit(acteur, "transfert");
  if (!droit.ok) return droit;
  if (eq.etat === "reforme") return refus("R6", `${eq.numero_inventaire} est réformé : il ne se transfère pas.`);
  if (eq.pret_ouvert) {
    return refus(
      "R6",
      `${eq.numero_inventaire} est prêté à ${eq.pret_ouvert.destination} : enregistrez d'abord son retour.`,
    );
  }
  if (destination === eq.etablissement) {
    return refus("SAISIE", `${eq.numero_inventaire} est déjà rattaché à ${eq.etablissement}.`);
  }
  return OK;
}

// ---------- Changement d'état manuel : R8, et transitions autorisées ----------

/**
 * Transitions manuelles autorisées. Les passages en et hors « en maintenance » se font
 * par le cycle de maintenance (règle R9, lot 4) ; la remise en stock a sa propre action (R11).
 */
const TRANSITIONS: Record<Etat, Etat[]> = {
  actif: ["en_panne", "reforme"],
  en_panne: ["actif", "reforme"],
  en_stock: ["actif", "reforme"],
  en_maintenance: [],
  reforme: [],
};

export function transitionsManuelles(etat: Etat): Etat[] {
  return TRANSITIONS[etat];
}

export function verifierChangementEtat(acteur: Acteur, eq: SituationEquipement, nouvel: Etat): Verdict {
  const droit = verifierDroit(acteur, nouvel === "reforme" ? "reforme" : "etat", eq);
  if (!droit.ok) return droit;
  if (nouvel === eq.etat) return refus("ETAT", `${eq.numero_inventaire} est déjà ${LIBELLES_ETAT[nouvel].toLowerCase()}.`);
  if (!TRANSITIONS[eq.etat].includes(nouvel)) {
    const raison =
      eq.etat === "en_maintenance"
        ? " : il sortira de maintenance à la clôture de sa maintenance."
        : eq.etat === "reforme"
          ? " : un équipement réformé ne change plus d'état."
          : nouvel === "en_stock"
            ? " : utilisez « Remettre en stock »."
            : ".";
    return refus(
      "ETAT",
      `${eq.numero_inventaire} ne peut pas passer de « ${LIBELLES_ETAT[eq.etat]} » à « ${LIBELLES_ETAT[nouvel]} »${raison}`,
    );
  }
  if (nouvel === "reforme" && eq.pret_ouvert) {
    return refus("ETAT", `${eq.numero_inventaire} est prêté à ${eq.pret_ouvert.destination} : enregistrez d'abord son retour.`);
  }
  return OK;
}

// ---------- Remise en stock : R11, R8 ----------

export function verifierRemiseEnStock(acteur: Acteur, eq: SituationEquipement): Verdict {
  const droit = verifierDroit(acteur, "remise_en_stock");
  if (!droit.ok) return droit;
  if (eq.etat !== "actif") {
    return refus("R11", `seul un équipement actif peut être remis en stock ; ${eq.numero_inventaire} est ${LIBELLES_ETAT[eq.etat].toLowerCase()}.`);
  }
  if (eq.pret_ouvert) {
    return refus("R11", `${eq.numero_inventaire} est prêté à ${eq.pret_ouvert.destination} : enregistrez d'abord son retour.`);
  }
  return OK;
}

// ---------- Cycle de maintenance : R9, R8 ----------

export type TypeMaintenance = "controle_qualite" | "preventive" | "curative";
export type StatutMaintenance = "a_faire" | "en_cours" | "faite";
export type ResultatMaintenance = "conforme" | "non_conforme";

export type SituationMaintenance = {
  id: string;
  type: TypeMaintenance;
  statut: StatutMaintenance;
  date_prevue: DateISO;
};

export const TYPES_MAINTENANCE: TypeMaintenance[] = ["controle_qualite", "preventive", "curative"];

/** Maintenance périodique propre au type d'équipement (ex. contrôle qualité tous les 90 jours pour un endoscope). */
export type Periodicite = { type: "controle_qualite" | "preventive"; jours: number } | null;

function refusHorsCircuit(eq: SituationEquipement): Verdict | null {
  if (eq.etat === "reforme") return refus("R9", `${eq.numero_inventaire} est réformé : il n'a plus de maintenance.`);
  return null;
}

export function verifierOuvertureMaintenance(
  acteur: Acteur,
  eq: SituationEquipement,
  demande: { type: string; date_prevue: string },
  aujourdhui: DateISO,
): Verdict {
  const droit = verifierDroit(acteur, "maintenance");
  if (!droit.ok) return droit;
  const hors = refusHorsCircuit(eq);
  if (hors) return hors;
  if (!(TYPES_MAINTENANCE as string[]).includes(demande.type)) return refus("SAISIE", "choisissez le type de maintenance.");
  if (!DATE_VALIDE.test(demande.date_prevue) || Number.isNaN(Date.parse(demande.date_prevue))) {
    return refus("SAISIE", "indiquez une date prévue valide.");
  }
  if (demande.date_prevue < aujourdhui) {
    return refus("SAISIE", `la date prévue (${formatDate(demande.date_prevue)}) ne peut pas être passée.`);
  }
  return OK;
}

export function verifierDemarrageMaintenance(
  acteur: Acteur,
  eq: SituationEquipement,
  m: SituationMaintenance,
  autreEnCours: boolean,
): Verdict {
  const droit = verifierDroit(acteur, "maintenance");
  if (!droit.ok) return droit;
  const hors = refusHorsCircuit(eq);
  if (hors) return hors;
  if (m.statut !== "a_faire") {
    return refus("R9", `cette maintenance est déjà ${m.statut === "en_cours" ? "en cours" : "faite"}.`);
  }
  if (autreEnCours) return refus("R9", `${eq.numero_inventaire} a déjà une maintenance en cours : clôturez-la d'abord.`);
  if (eq.pret_ouvert) {
    return refus("R9", `${eq.numero_inventaire} est prêté à ${eq.pret_ouvert.destination} : enregistrez d'abord son retour.`);
  }
  return OK;
}

export function verifierClotureMaintenance(
  acteur: Acteur,
  eq: SituationEquipement,
  m: SituationMaintenance,
  resultat: string,
): Verdict {
  const droit = verifierDroit(acteur, "maintenance");
  if (!droit.ok) return droit;
  const hors = refusHorsCircuit(eq);
  if (hors) return hors;
  if (m.statut === "faite") return refus("R9", "cette maintenance est déjà close.");
  if (resultat !== "conforme" && resultat !== "non_conforme") return refus("SAISIE", "indiquez le résultat : conforme ou non conforme.");
  if (eq.pret_ouvert) {
    return refus("R9", `${eq.numero_inventaire} est prêté à ${eq.pret_ouvert.destination} : enregistrez d'abord son retour.`);
  }
  return OK;
}

/**
 * R9 : effets de la clôture. Conforme → actif, et la prochaine échéance est recalculée si la maintenance
 * est la maintenance périodique du type d'équipement. Non conforme → en panne. Une curative ne recalcule rien.
 */
export function effetsCloture(
  m: SituationMaintenance,
  resultat: ResultatMaintenance,
  dateRealisation: DateISO,
  periodicite: Periodicite,
): { etat: Etat; prochaine_maintenance?: DateISO } {
  if (resultat === "non_conforme") return { etat: "en_panne" };
  if (periodicite && m.type === periodicite.type) {
    return { etat: "actif", prochaine_maintenance: ajouterJours(dateRealisation, periodicite.jours) };
  }
  return { etat: "actif" };
}
