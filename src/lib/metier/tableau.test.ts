import { describe, expect, it } from "vitest";
import { alertesGroupe, chiffresEtablissement, releveDeAlerte, type LigneSynthese } from "./tableau";

const AUJ = "2026-12-08";

function ligne(modif: Partial<LigneSynthese> = {}): LigneSynthese {
  return {
    etablissement: "HPMB",
    etat: "actif",
    prochaine_maintenance: "2027-03-01",
    dates_maintenances_a_faire: [],
    maintenance: { depassee: false },
    pret: null,
    ...modif,
  };
}

const parc: LigneSynthese[] = [
  ligne(),
  ligne({ etat: "en_panne" }),
  ligne({ prochaine_maintenance: "2026-11-30", maintenance: { depassee: true, depuis: "2026-11-30" } }),
  ligne({ prochaine_maintenance: "2026-12-20" }),
  ligne({ etablissement: "HPMV", pret: { etat: { enRetard: true, jours: 4 } } }),
  ligne({ etablissement: "HPMV", pret: { etat: { enRetard: false } } }),
];

describe("tableau de bord", () => {
  it("compte par établissement les équipements, les pannes, les maintenances et les prêts en retard", () => {
    expect(chiffresEtablissement(parc, "HPMB", AUJ)).toEqual({
      equipements: 4,
      en_panne: 1,
      maintenances_en_retard: 1,
      prets_en_retard: 0,
    });
    expect(chiffresEtablissement(parc, "HPMV", AUJ).prets_en_retard).toBe(1);
  });

  it("donne les trois alertes du groupe", () => {
    expect(alertesGroupe(parc, AUJ)).toEqual({ maintenance_retard: 1, maintenance_15j: 1, pret_retard: 1 });
  });

  it("une maintenance dans 15 jours compte, pas dans 16, et une maintenance en retard n'est pas « à venir »", () => {
    expect(releveDeAlerte(ligne({ prochaine_maintenance: "2026-12-23" }), "maintenance_15j", AUJ)).toBe(true);
    expect(releveDeAlerte(ligne({ prochaine_maintenance: "2026-12-24" }), "maintenance_15j", AUJ)).toBe(false);
    expect(releveDeAlerte(parc[2], "maintenance_15j", AUJ)).toBe(false);
  });
});
