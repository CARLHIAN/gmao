// Chiffres du tableau de bord (spec.md §4.1), en fonctions pures.
// Ils sont calculés depuis les mêmes lignes que la liste des équipements : un chiffre et la liste
// qu'ouvre son lien ne peuvent pas diverger.

import type { Etat } from "../referentiels";
import { echeancesMaintenance, type DateISO, type EtatPret, type MaintenanceDepassee } from "./calculs";

export type LigneSynthese = {
  etablissement: string;
  etat: Etat;
  prochaine_maintenance: DateISO | null;
  dates_maintenances_a_faire: DateISO[];
  maintenance: MaintenanceDepassee;
  pret: { etat: EtatPret } | null;
};

export type ChiffresEtablissement = {
  equipements: number;
  en_panne: number;
  maintenances_en_retard: number;
  prets_en_retard: number;
};

export type Alerte = "maintenance_retard" | "maintenance_15j" | "pret_retard";

export const ALERTES: Alerte[] = ["maintenance_retard", "maintenance_15j", "pret_retard"];

export const LIBELLES_ALERTE: Record<Alerte, string> = {
  maintenance_retard: "Maintenances en retard",
  maintenance_15j: "Maintenances dans les 15 jours",
  pret_retard: "Prêts en retard",
};

/** L'équipement relève-t-il de cette alerte ? Sert au chiffre comme au filtre de la liste. */
export function releveDeAlerte(l: LigneSynthese, alerte: Alerte, aujourdhui: DateISO): boolean {
  switch (alerte) {
    case "maintenance_retard":
      return l.maintenance.depassee;
    case "maintenance_15j":
      return echeancesMaintenance([l], aujourdhui, 15).a_venir.length === 1;
    case "pret_retard":
      return l.pret?.etat.enRetard === true;
  }
}

export function chiffresEtablissement(lignes: LigneSynthese[], code: string, aujourdhui: DateISO): ChiffresEtablissement {
  const siens = lignes.filter((l) => l.etablissement === code);
  return {
    equipements: siens.length,
    en_panne: siens.filter((l) => l.etat === "en_panne").length,
    maintenances_en_retard: siens.filter((l) => releveDeAlerte(l, "maintenance_retard", aujourdhui)).length,
    prets_en_retard: siens.filter((l) => releveDeAlerte(l, "pret_retard", aujourdhui)).length,
  };
}

export function alertesGroupe(lignes: LigneSynthese[], aujourdhui: DateISO): Record<Alerte, number> {
  return Object.fromEntries(
    ALERTES.map((a) => [a, lignes.filter((l) => releveDeAlerte(l, a, aujourdhui)).length]),
  ) as Record<Alerte, number>;
}
