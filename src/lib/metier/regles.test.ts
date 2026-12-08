import { describe, expect, it } from "vitest";
import {
  disponibilitePret,
  effetsCloture,
  verifierClotureMaintenance,
  verifierDemarrageMaintenance,
  verifierOuvertureMaintenance,
  type SituationMaintenance,
  verifierChangementEtat,
  verifierPret,
  verifierRemiseEnStock,
  verifierRetour,
  verifierTransfert,
  type Acteur,
  type SituationEquipement,
  type Verdict,
} from "./regles";

const AUJ = "2026-12-08";

const coordination: Acteur = { role: "coordination", etablissement: null };
const biomedical: Acteur = { role: "biomedical", etablissement: null };
const respBlocHPMB: Acteur = { role: "resp_bloc", etablissement: "HPMB" };
const mcp: Acteur = { role: "mcp", etablissement: null };

/** Un endoscope actif, à jour, non prêté, rattaché à HPMB. */
function endoscope(modif: Partial<SituationEquipement> = {}): SituationEquipement {
  return {
    numero_inventaire: "HPMB-0150",
    etat: "actif",
    etat_depuis: "2026-06-01",
    etablissement: "HPMB",
    prochaine_maintenance: "2027-01-15",
    dates_maintenances_a_faire: [],
    pret_ouvert: null,
    ...modif,
  };
}

function code(v: Verdict) {
  return v.ok ? "OK" : v.code;
}

function message(v: Verdict) {
  return v.ok ? "" : v.message;
}

const pretHPVY = { destination: "HPVY", retour_prevu: "2026-12-12" };

describe("R1 — prêt impossible si l'équipement n'est pas disponible", () => {
  it("Étant donné HPMB-0142 en panne depuis le 02/12/2026, quand on le prête à HPVY, alors c'est refusé en citant la panne", () => {
    const v = verifierPret(
      coordination,
      endoscope({ numero_inventaire: "HPMB-0142", etat: "en_panne", etat_depuis: "2026-12-02" }),
      pretHPVY,
      AUJ,
    );
    expect(code(v)).toBe("R1");
    expect(message(v)).toBe("Refusé (R1) : HPMB-0142 est en panne depuis le 02/12/2026.");
  });

  it("refuse aussi un équipement en maintenance ou réformé", () => {
    expect(code(verifierPret(coordination, endoscope({ etat: "en_maintenance" }), pretHPVY, AUJ))).toBe("R1");
    expect(code(verifierPret(coordination, endoscope({ etat: "reforme" }), pretHPVY, AUJ))).toBe("R1");
  });

  it("Étant donné une prochaine maintenance au 30/11/2026, quand on le prête le 08/12, alors c'est refusé : maintenance dépassée", () => {
    const v = verifierPret(coordination, endoscope({ prochaine_maintenance: "2026-11-30" }), pretHPVY, AUJ);
    expect(code(v)).toBe("R1");
    expect(message(v)).toContain("maintenance de HPMB-0150 est dépassée depuis le 30/11/2026");
  });

  it("refuse si une maintenance à faire est en retard, même avec une prochaine date future", () => {
    const v = verifierPret(coordination, endoscope({ dates_maintenances_a_faire: ["2026-12-01"] }), pretHPVY, AUJ);
    expect(code(v)).toBe("R1");
  });

  it("accepte un équipement actif ou en stock, à jour de maintenance", () => {
    expect(code(verifierPret(coordination, endoscope(), pretHPVY, AUJ))).toBe("OK");
    expect(code(verifierPret(coordination, endoscope({ etat: "en_stock" }), pretHPVY, AUJ))).toBe("OK");
  });
});

describe("R2 — un seul prêt ouvert à la fois", () => {
  it("Étant donné HPMB-0150 prêté à HPVY jusqu'au 12/12, quand on le prête à HPMV, alors c'est refusé", () => {
    const v = verifierPret(
      coordination,
      endoscope({ pret_ouvert: { destination: "HPVY", retour_prevu: "2026-12-12" } }),
      { destination: "HPMV", retour_prevu: "2026-12-20" },
      AUJ,
    );
    expect(code(v)).toBe("R2");
    expect(message(v)).toContain("déjà prêté à HPVY jusqu'au 12/12/2026");
  });

  it("le retour d'un équipement non prêté est refusé, celui d'un équipement prêté est accepté", () => {
    expect(code(verifierRetour(coordination, endoscope()))).toBe("R2");
    expect(code(verifierRetour(coordination, endoscope({ pret_ouvert: { destination: "HPVY", retour_prevu: "2026-12-12" } })))).toBe("OK");
  });
});

describe("R5 — pas de prêt à son propre établissement", () => {
  it("Quand on prête un équipement de HPMB vers HPMB, alors c'est refusé", () => {
    expect(code(verifierPret(coordination, endoscope(), { destination: "HPMB", retour_prevu: "2026-12-12" }, AUJ))).toBe("R5");
  });
});

describe("R7 — date de retour prévue", () => {
  it("refuse une date passée, du jour ou invalide", () => {
    expect(code(verifierPret(coordination, endoscope(), { destination: "HPVY", retour_prevu: "2026-12-01" }, AUJ))).toBe("R7");
    expect(code(verifierPret(coordination, endoscope(), { destination: "HPVY", retour_prevu: AUJ }, AUJ))).toBe("R7");
    expect(code(verifierPret(coordination, endoscope(), { destination: "HPVY", retour_prevu: "vendredi" }, AUJ))).toBe("R7");
  });
  it("accepte demain", () => {
    expect(code(verifierPret(coordination, endoscope(), { destination: "HPVY", retour_prevu: "2026-12-09" }, AUJ))).toBe("OK");
  });
});

describe("R3 et R6 — transfert", () => {
  it("la coordination transfère un équipement non prêté vers un autre établissement", () => {
    expect(code(verifierTransfert(coordination, endoscope(), "HPVY"))).toBe("OK");
  });
  it("Étant donné un équipement prêté, quand on le transfère, alors c'est refusé : enregistrez d'abord son retour", () => {
    const v = verifierTransfert(coordination, endoscope({ pret_ouvert: { destination: "HPVY", retour_prevu: "2026-12-12" } }), "HPMV");
    expect(code(v)).toBe("R6");
    expect(message(v)).toContain("enregistrez d'abord son retour");
  });
  it("un équipement réformé ne se transfère pas", () => {
    expect(code(verifierTransfert(coordination, endoscope({ etat: "reforme" }), "HPVY"))).toBe("R6");
  });
  it("refuse un transfert vers l'établissement actuel", () => {
    expect(code(verifierTransfert(coordination, endoscope(), "HPMB"))).toBe("SAISIE");
  });
});

describe("R8 — droits par rôle", () => {
  it("Étant donné Julien FABRE (biomédical), quand il transfère, alors c'est refusé : seule la coordination le peut", () => {
    const v = verifierTransfert(biomedical, endoscope(), "HPVY");
    expect(code(v)).toBe("R8");
    expect(message(v)).toBe("Refusé (R8) : vous ne pouvez pas transférer un équipement : seule la coordination le peut.");
  });
  it("un responsable de bloc ne prête pas", () => {
    expect(code(verifierPret(respBlocHPMB, endoscope(), pretHPVY, AUJ))).toBe("R8");
  });
  it("un responsable de bloc change l'état d'un équipement de son établissement, pas d'un autre", () => {
    expect(code(verifierChangementEtat(respBlocHPMB, endoscope(), "en_panne"))).toBe("OK");
    expect(code(verifierChangementEtat(respBlocHPMB, endoscope({ etablissement: "HPVY" }), "en_panne"))).toBe("R8");
  });
  it("un responsable de bloc ne réforme pas", () => {
    expect(code(verifierChangementEtat(respBlocHPMB, endoscope(), "reforme"))).toBe("R8");
  });
  it("Claude (MCP) a les droits de la coordination", () => {
    expect(code(verifierTransfert(mcp, endoscope(), "HPVY"))).toBe("OK");
    expect(code(verifierPret(mcp, endoscope(), pretHPVY, AUJ))).toBe("OK");
  });
});

describe("Changement d'état manuel", () => {
  it("actif ↔ en panne, en stock → actif", () => {
    expect(code(verifierChangementEtat(biomedical, endoscope(), "en_panne"))).toBe("OK");
    expect(code(verifierChangementEtat(biomedical, endoscope({ etat: "en_panne" }), "actif"))).toBe("OK");
    expect(code(verifierChangementEtat(biomedical, endoscope({ etat: "en_stock" }), "actif"))).toBe("OK");
  });
  it("refuse de rester dans le même état", () => {
    expect(code(verifierChangementEtat(biomedical, endoscope(), "actif"))).toBe("ETAT");
  });
  it("la sortie de maintenance passe par la clôture de la maintenance", () => {
    const v = verifierChangementEtat(biomedical, endoscope({ etat: "en_maintenance" }), "actif");
    expect(code(v)).toBe("ETAT");
    expect(message(v)).toContain("clôture de sa maintenance");
  });
  it("un équipement réformé ne change plus d'état", () => {
    expect(code(verifierChangementEtat(coordination, endoscope({ etat: "reforme" }), "actif"))).toBe("ETAT");
  });
  it("on ne réforme pas un équipement prêté", () => {
    const v = verifierChangementEtat(coordination, endoscope({ pret_ouvert: { destination: "HPVY", retour_prevu: "2026-12-12" } }), "reforme");
    expect(code(v)).toBe("ETAT");
  });
});

describe("R11 — remise en stock", () => {
  it("seul un équipement actif et non prêté est remis en stock", () => {
    expect(code(verifierRemiseEnStock(biomedical, endoscope()))).toBe("OK");
    expect(code(verifierRemiseEnStock(biomedical, endoscope({ etat: "en_panne" })))).toBe("R11");
    expect(code(verifierRemiseEnStock(biomedical, endoscope({ pret_ouvert: { destination: "HPVY", retour_prevu: "2026-12-12" } })))).toBe("R11");
  });
  it("un responsable de bloc ne remet pas en stock", () => {
    expect(code(verifierRemiseEnStock(respBlocHPMB, endoscope()))).toBe("R8");
  });
});

describe("disponibilité au prêt (utilisée par l'outil MCP « equipements »)", () => {
  it("un endoscope actif, à jour et non prêté est disponible", () => {
    expect(code(disponibilitePret(endoscope(), AUJ))).toBe("OK");
  });
  it("donne la raison quand il ne l'est pas", () => {
    expect(message(disponibilitePret(endoscope({ etat: "en_panne", etat_depuis: "2026-12-02" }), AUJ))).toContain("en panne depuis le 02/12/2026");
    expect(code(disponibilitePret(endoscope({ pret_ouvert: { destination: "HPVY", retour_prevu: "2026-12-12" } }), AUJ))).toBe("R2");
    expect(code(disponibilitePret(endoscope({ prochaine_maintenance: "2026-12-01" }), AUJ))).toBe("R1");
  });
});

describe("R9 — cycle de maintenance", () => {
  const cq = (modif: Partial<SituationMaintenance> = {}): SituationMaintenance => ({
    id: "m1",
    type: "controle_qualite",
    statut: "a_faire",
    date_prevue: "2026-12-10",
    ...modif,
  });
  const periodicite = { type: "controle_qualite" as const, jours: 90 };

  it("étant donné un endoscope, quand on clôt son contrôle qualité conforme le 08/12/2026, alors il est actif et la prochaine échéance est le 08/03/2027", () => {
    expect(effetsCloture(cq({ statut: "en_cours" }), "conforme", AUJ, periodicite)).toEqual({
      etat: "actif",
      prochaine_maintenance: "2027-03-08",
    });
  });
  it("une clôture non conforme met l'équipement en panne sans recalculer l'échéance", () => {
    expect(effetsCloture(cq(), "non_conforme", AUJ, periodicite)).toEqual({ etat: "en_panne" });
  });
  it("une curative ne recalcule pas l'échéance", () => {
    expect(effetsCloture(cq({ type: "curative" }), "conforme", AUJ, periodicite)).toEqual({ etat: "actif" });
  });
  it("une préventive sur un type à contrôle qualité ne recalcule pas l'échéance", () => {
    expect(effetsCloture(cq({ type: "preventive" }), "conforme", AUJ, periodicite)).toEqual({ etat: "actif" });
  });

  it("un responsable de bloc ne gère pas les maintenances (R8)", () => {
    expect(code(verifierOuvertureMaintenance(respBlocHPMB, endoscope(), { type: "curative", date_prevue: AUJ }, AUJ))).toBe("R8");
    expect(code(verifierDemarrageMaintenance(respBlocHPMB, endoscope(), cq(), false))).toBe("R8");
  });
  it("on ouvre une maintenance pour aujourd'hui ou plus tard, pas dans le passé", () => {
    expect(code(verifierOuvertureMaintenance(biomedical, endoscope(), { type: "curative", date_prevue: AUJ }, AUJ))).toBe("OK");
    expect(code(verifierOuvertureMaintenance(biomedical, endoscope(), { type: "curative", date_prevue: "2026-12-07" }, AUJ))).toBe("SAISIE");
    expect(code(verifierOuvertureMaintenance(biomedical, endoscope(), { type: "autre", date_prevue: AUJ }, AUJ))).toBe("SAISIE");
  });
  it("un équipement réformé n'a plus de maintenance", () => {
    expect(code(verifierOuvertureMaintenance(coordination, endoscope({ etat: "reforme" }), { type: "curative", date_prevue: AUJ }, AUJ))).toBe("R9");
  });
  it("on ne démarre ni une maintenance déjà en cours, ni une seconde en même temps, ni sur un équipement prêté", () => {
    expect(code(verifierDemarrageMaintenance(biomedical, endoscope(), cq(), false))).toBe("OK");
    expect(code(verifierDemarrageMaintenance(biomedical, endoscope(), cq({ statut: "en_cours" }), false))).toBe("R9");
    expect(code(verifierDemarrageMaintenance(biomedical, endoscope(), cq(), true))).toBe("R9");
    expect(
      message(verifierDemarrageMaintenance(biomedical, endoscope({ pret_ouvert: { destination: "HPVY", retour_prevu: "2026-12-12" } }), cq(), false)),
    ).toContain("enregistrez d'abord son retour");
  });
  it("on clôt une maintenance à faire ou en cours, avec un résultat, mais pas deux fois", () => {
    expect(code(verifierClotureMaintenance(biomedical, endoscope(), cq(), "conforme"))).toBe("OK");
    expect(code(verifierClotureMaintenance(biomedical, endoscope(), cq({ statut: "faite" }), "conforme"))).toBe("R9");
    expect(code(verifierClotureMaintenance(biomedical, endoscope(), cq(), ""))).toBe("SAISIE");
  });
});
