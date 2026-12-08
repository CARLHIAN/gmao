export type Etat = "actif" | "en_stock" | "en_panne" | "en_maintenance" | "reforme";

export const ETATS: Etat[] = ["actif", "en_stock", "en_panne", "en_maintenance", "reforme"];

export const LIBELLES_ETAT: Record<Etat, string> = {
  actif: "Actif",
  en_stock: "En stock",
  en_panne: "En panne",
  en_maintenance: "En maintenance",
  reforme: "Réformé",
};
