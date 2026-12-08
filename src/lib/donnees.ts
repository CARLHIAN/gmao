import "server-only";
import { aujourdhuiParis, etatPret, maintenanceDepassee, type EtatPret, type MaintenanceDepassee } from "./metier/calculs";
import { ALERTES, releveDeAlerte, type Alerte } from "./metier/tableau";
import { ETATS, type Etat } from "./referentiels";
import { db } from "./supabase";

// Lectures en base pour les écrans et, plus tard, les outils MCP.

export type Etablissement = { id: string; code: string; nom: string };
export type TypeEquipement = {
  id: string;
  nom: string;
  type_maintenance_periodique: "controle_qualite" | "preventive" | null;
  periodicite_jours: number | null;
};

export async function referentiels(): Promise<{ etablissements: Etablissement[]; types: TypeEquipement[] }> {
  const [e, t] = await Promise.all([
    db().from("etablissements").select("id, code, nom").order("code"),
    db().from("types_equipement").select("id, nom, type_maintenance_periodique, periodicite_jours").order("nom"),
  ]);
  if (e.error) throw new Error(`Lecture des établissements impossible : ${e.error.message}`);
  if (t.error) throw new Error(`Lecture des types impossible : ${t.error.message}`);
  return { etablissements: e.data as Etablissement[], types: t.data as TypeEquipement[] };
}

// ---------- Liste ----------

export type Filtres = {
  type?: string; // nom du type
  etablissement?: string; // code
  etat?: Etat;
  q?: string;
  reformes?: boolean; // inclure les réformés (masqués par défaut)
  alerte?: Alerte; // ouvert depuis une alerte du tableau de bord
};

export type PretOuvert = {
  destination: string;
  destination_service: string | null;
  debut: string;
  retour_prevu: string;
  etat: EtatPret;
};

export type LigneEquipement = {
  id: string;
  numero_inventaire: string;
  libelle: string;
  categorie: string | null;
  marque: string;
  modele: string;
  numero_serie: string;
  type: string;
  etablissement: string;
  etablissement_nom: string;
  localisation: string | null;
  etat: Etat;
  etat_depuis: string; // date AAAA-MM-JJ du dernier changement d'état
  prochaine_maintenance: string | null;
  dates_maintenances_a_faire: string[];
  maintenance: MaintenanceDepassee;
  pret: PretOuvert | null;
};

/** Lit les filtres depuis les paramètres d'URL, en ignorant les valeurs inconnues. */
export function lireFiltres(sp: Record<string, string | string[] | undefined>): Filtres {
  const un = (k: string) => {
    const v = sp[k];
    return (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
  };
  const etat = un("etat");
  const alerte = un("alerte");
  return {
    type: un("type"),
    etablissement: un("etablissement"),
    etat: etat && (ETATS as string[]).includes(etat) ? (etat as Etat) : undefined,
    q: un("q"),
    reformes: un("reformes") === "1",
    alerte: alerte && (ALERTES as string[]).includes(alerte) ? (alerte as Alerte) : undefined,
  };
}

/** Retire les caractères qui ont un sens dans la syntaxe de filtre de Supabase (PostgREST). */
function nettoyerRecherche(q: string): string {
  return q.replace(/[,()*%\\:"']/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}

const SELECT_LISTE = `
  id, numero_inventaire, libelle, categorie, marque, modele, numero_serie, localisation, etat, etat_depuis, prochaine_maintenance,
  types_equipement!inner(nom),
  etablissements!equipements_etablissement_id_fkey!inner(code, nom),
  maintenances(date_prevue, statut),
  prets!prets_equipement_id_fkey(debut, retour_prevu, retour_reel, destination_service, destination:etablissements!prets_destination_id_fkey(code))
`;

type BrutListe = {
  id: string;
  numero_inventaire: string;
  libelle: string;
  categorie: string | null;
  marque: string;
  modele: string;
  numero_serie: string;
  localisation: string | null;
  etat: Etat;
  etat_depuis: string;
  prochaine_maintenance: string | null;
  types_equipement: { nom: string };
  etablissements: { code: string; nom: string };
  maintenances: { date_prevue: string; statut: string }[];
  prets: {
    debut: string;
    retour_prevu: string;
    retour_reel: string | null;
    destination_service: string | null;
    destination: { code: string } | null;
  }[];
};

function versLigne(b: BrutListe, aujourdhui: string): LigneEquipement {
  const ouvert = b.prets.find((p) => p.retour_reel === null) ?? null;
  return {
    id: b.id,
    numero_inventaire: b.numero_inventaire,
    libelle: b.libelle,
    categorie: b.categorie,
    marque: b.marque,
    modele: b.modele,
    numero_serie: b.numero_serie,
    type: b.types_equipement.nom,
    etablissement: b.etablissements.code,
    etablissement_nom: b.etablissements.nom,
    localisation: b.localisation,
    etat: b.etat,
    etat_depuis: aujourdhuiParis(new Date(b.etat_depuis)),
    prochaine_maintenance: b.prochaine_maintenance,
    dates_maintenances_a_faire: b.maintenances.filter((m) => m.statut === "a_faire").map((m) => m.date_prevue),
    maintenance:
      b.etat === "reforme"
        ? { depassee: false }
        : maintenanceDepassee(
            b.prochaine_maintenance,
            b.maintenances.filter((m) => m.statut === "a_faire").map((m) => m.date_prevue),
            aujourdhui,
          ),
    pret: ouvert
      ? {
          destination: ouvert.destination?.code ?? "?",
          destination_service: ouvert.destination_service,
          debut: ouvert.debut,
          retour_prevu: ouvert.retour_prevu,
          etat: etatPret(ouvert.retour_prevu, null, aujourdhui),
        }
      : null,
  };
}

export async function listerEquipements(f: Filtres): Promise<LigneEquipement[]> {
  let requete = db().from("equipements").select(SELECT_LISTE).order("numero_inventaire");
  if (f.type) requete = requete.eq("types_equipement.nom", f.type);
  if (f.etablissement) requete = requete.eq("etablissements.code", f.etablissement);
  if (f.etat) requete = requete.eq("etat", f.etat);
  else if (!f.reformes) requete = requete.neq("etat", "reforme");
  const q = f.q ? nettoyerRecherche(f.q) : "";
  if (q) {
    const motif = `%${q}%`;
    requete = requete.or(
      ["libelle", "categorie", "marque", "modele", "numero_serie", "numero_inventaire"]
        .map((c) => `${c}.ilike.${motif}`)
        .join(","),
    );
  }
  const { data, error } = await requete;
  if (error) throw new Error(`Lecture des équipements impossible : ${error.message}`);
  const aujourdhui = aujourdhuiParis();
  const lignes = (data as unknown as BrutListe[]).map((b) => versLigne(b, aujourdhui));
  return f.alerte ? lignes.filter((l) => releveDeAlerte(l, f.alerte!, aujourdhui)) : lignes;
}

// ---------- Fiche ----------

export type Maintenance = {
  id: string;
  type: "controle_qualite" | "preventive" | "curative";
  statut: "a_faire" | "en_cours" | "faite";
  date_prevue: string;
  date_realisation: string | null;
  resultat: "conforme" | "non_conforme" | null;
  commentaire: string | null;
};

export type Pret = {
  id: string;
  origine: string;
  destination: string;
  destination_service: string | null;
  debut: string;
  retour_prevu: string;
  retour_reel: string | null;
  etat: EtatPret;
};

export type LigneHistorique = {
  id: string;
  quand: string;
  action: string;
  ancien: string | null;
  nouveau: string | null;
  detail: string | null;
  utilisateur: string;
};

export type Fiche = LigneEquipement & {
  mise_en_service: string | null;
  notes: string | null;
  periodicite_jours: number | null;
  maintenances: Maintenance[];
  prets: Pret[];
  historique: LigneHistorique[];
};

export async function lireFiche(numeroInventaire: string): Promise<Fiche | null> {
  const { data, error } = await db()
    .from("equipements")
    .select(
      `${SELECT_LISTE}, mise_en_service, notes, type_id,
       historique(id, quand, action, ancien, nouveau, detail, utilisateurs(nom_affiche))`,
    )
    .eq("numero_inventaire", numeroInventaire)
    .maybeSingle();
  if (error) throw new Error(`Lecture de la fiche impossible : ${error.message}`);
  if (!data) return null;

  const brut = data as unknown as BrutListe & {
    id: string;
    mise_en_service: string | null;
    notes: string | null;
    type_id: string;
    historique: {
      id: string;
      quand: string;
      action: string;
      ancien: string | null;
      nouveau: string | null;
      detail: string | null;
      utilisateurs: { nom_affiche: string } | null;
    }[];
  };

  const [maint, prets, type] = await Promise.all([
    db()
      .from("maintenances")
      .select("id, type, statut, date_prevue, date_realisation, resultat, commentaire")
      .eq("equipement_id", brut.id)
      .order("date_prevue", { ascending: false }),
    db()
      .from("prets")
      .select(
        `id, debut, retour_prevu, retour_reel, destination_service,
         origine:etablissements!prets_etablissement_origine_id_fkey(code),
         destination:etablissements!prets_destination_id_fkey(code)`,
      )
      .eq("equipement_id", brut.id)
      .order("debut", { ascending: false }),
    db().from("types_equipement").select("periodicite_jours").eq("id", brut.type_id).single(),
  ]);
  if (maint.error) throw new Error(`Lecture des maintenances impossible : ${maint.error.message}`);
  if (prets.error) throw new Error(`Lecture des prêts impossible : ${prets.error.message}`);

  const aujourdhui = aujourdhuiParis();
  type BrutPret = {
    id: string;
    debut: string;
    retour_prevu: string;
    retour_reel: string | null;
    destination_service: string | null;
    origine: { code: string } | null;
    destination: { code: string } | null;
  };

  return {
    ...versLigne(brut, aujourdhui),
    mise_en_service: brut.mise_en_service,
    notes: brut.notes,
    periodicite_jours: type.data?.periodicite_jours ?? null,
    maintenances: maint.data as Maintenance[],
    prets: (prets.data as unknown as BrutPret[]).map((p) => ({
      id: p.id,
      origine: p.origine?.code ?? "?",
      destination: p.destination?.code ?? "?",
      destination_service: p.destination_service,
      debut: p.debut,
      retour_prevu: p.retour_prevu,
      retour_reel: p.retour_reel,
      etat: etatPret(p.retour_prevu, p.retour_reel, aujourdhui),
    })),
    historique: brut.historique
      .map((h) => ({
        id: h.id,
        quand: h.quand,
        action: h.action,
        ancien: h.ancien,
        nouveau: h.nouveau,
        detail: h.detail,
        utilisateur: h.utilisateurs?.nom_affiche ?? "?",
      }))
      .sort((a, b) => b.quand.localeCompare(a.quand)),
  };
}
