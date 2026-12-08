import { describe, expect, it } from "vitest";
import { aujourdhuiParis, echeancesMaintenance, etatPret, prochaineEcheance, formatDate, joursEntre, maintenanceDepassee } from "./calculs";

describe("aujourdhuiParis", () => {
  it("donne la date de Paris, pas celle d'UTC", () => {
    // 23 h 30 UTC le 8 décembre = 0 h 30 le 9 décembre à Paris (UTC+1 en hiver)
    expect(aujourdhuiParis(new Date("2026-12-08T23:30:00Z"))).toBe("2026-12-09");
    expect(aujourdhuiParis(new Date("2026-12-08T10:00:00Z"))).toBe("2026-12-08");
  });
});

describe("joursEntre et formatDate", () => {
  it("compte les jours, y compris au changement d'heure", () => {
    expect(joursEntre("2026-12-05", "2026-12-08")).toBe(3);
    expect(joursEntre("2026-03-28", "2026-03-30")).toBe(2);
  });
  it("formate en JJ/MM/AAAA", () => {
    expect(formatDate("2026-12-08")).toBe("08/12/2026");
    expect(formatDate(null)).toBe("—");
  });
});

describe("maintenance dépassée", () => {
  const auj = "2026-12-08";

  it("Étant donné une prochaine maintenance au 30/11, le 08/12, alors elle est dépassée depuis le 30/11", () => {
    expect(maintenanceDepassee("2026-11-30", [], auj)).toEqual({ depassee: true, depuis: "2026-11-30" });
  });

  it("n'est pas dépassée le jour même ni avant", () => {
    expect(maintenanceDepassee("2026-12-08", [], auj)).toEqual({ depassee: false });
    expect(maintenanceDepassee("2027-01-15", [], auj)).toEqual({ depassee: false });
    expect(maintenanceDepassee(null, [], auj)).toEqual({ depassee: false });
  });

  it("est dépassée si une maintenance à faire a une date prévue passée, même avec une prochaine date future", () => {
    expect(maintenanceDepassee("2027-02-01", ["2026-12-01"], auj)).toEqual({ depassee: true, depuis: "2026-12-01" });
  });

  it("retient la date la plus ancienne", () => {
    expect(maintenanceDepassee("2026-12-03", ["2026-11-20", "2026-12-10"], auj)).toEqual({
      depassee: true,
      depuis: "2026-11-20",
    });
  });
});

describe("prêt en retard (R2)", () => {
  const auj = "2026-12-08";

  it("Étant donné un prêt ouvert avec retour prévu le 05/12, le 08/12, alors il est en retard de 3 jours", () => {
    expect(etatPret("2026-12-05", null, auj)).toEqual({ enRetard: true, jours: 3 });
  });

  it("n'est pas en retard le jour du retour prévu", () => {
    expect(etatPret("2026-12-08", null, auj)).toEqual({ enRetard: false });
  });

  it("un prêt rendu n'est jamais en retard", () => {
    expect(etatPret("2026-12-05", "2026-12-07", auj)).toEqual({ enRetard: false });
  });
});

describe("échéances de maintenance", () => {
  const auj = "2026-12-08";
  const eq = (n: string, pm: string | null, depuis?: string) => ({
    n,
    prochaine_maintenance: pm,
    maintenance: depuis ? ({ depassee: true, depuis } as const) : ({ depassee: false } as const),
  });

  it("sépare les maintenances en retard de celles à venir dans le délai, triées par date", () => {
    const r = echeancesMaintenance(
      [
        eq("a", "2026-12-20"),
        eq("b", "2026-11-30", "2026-11-30"),
        eq("c", "2026-12-08"),
        eq("d", "2027-03-01"),
        eq("e", "2026-12-05", "2026-12-05"),
        eq("f", null),
      ],
      auj,
      15,
    );
    expect(r.en_retard.map((e) => e.n)).toEqual(["b", "e"]);
    expect(r.a_venir.map((e) => e.n)).toEqual(["c", "a"]);
  });

  it("tient compte d'une maintenance planifiée avant l'échéance périodique", () => {
    const e = { ...eq("a", "2027-03-01"), dates_maintenances_a_faire: ["2026-12-10"] };
    expect(echeancesMaintenance([e], auj, 15).a_venir).toHaveLength(1);
    expect(prochaineEcheance(e)).toBe("2026-12-10");
  });

  it("inclut le dernier jour du délai", () => {
    expect(echeancesMaintenance([eq("a", "2026-12-23")], auj, 15).a_venir).toHaveLength(1);
    expect(echeancesMaintenance([eq("a", "2026-12-24")], auj, 15).a_venir).toHaveLength(0);
  });
});
