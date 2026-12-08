import "server-only";
import { db } from "../supabase";
import type { Etat } from "../referentiels";
import { LIBELLES_ETAT } from "../referentiels";
import { aujourdhuiParis, formatDate } from "./calculs";
import {
  verifierChangementEtat,
  verifierPret,
  verifierRemiseEnStock,
  verifierRetour,
  verifierTransfert,
  type Acteur,
  type Role,
  type SituationEquipement,
  type Verdict,
} from "./regles";

// Opérations qui modifient la base. Chacune lit la situation réelle, demande son verdict
// à la règle métier, puis écrit le changement et sa ligne d'historique (R4).
// Appelées par les Server Actions des écrans et, au lot 3, par les outils MCP.

export type Operateur = Acteur & { id: string; nom: string };

export type Resultat = { ok: true; message: string } | { ok: false; code: string; message: string };

function depuisVerdict(v: Extract<Verdict, { ok: false }>): Resultat {
  return { ok: false, code: v.code, message: v.message };
}

function erreurTechnique(quoi: string, detail: string): Resultat {
  return { ok: false, code: "TECHNIQUE", message: `${quoi} impossible : ${detail}` };
}

/** Charge un utilisateur fictif et le code de son établissement (pour R8). */
export async function chargerOperateur(utilisateurId: string): Promise<Operateur | null> {
  // Relation explicite : utilisateurs et établissements sont aussi reliés par la table des favoris.
  const { data, error } = await db()
    .from("utilisateurs")
    .select("id, nom_affiche, role, etablissements!utilisateurs_etablissement_id_fkey(code)")
    .eq("id", utilisateurId)
    .maybeSingle();
  if (error) throw new Error(`Lecture de l'utilisateur impossible : ${error.message}`);
  if (!data) return null;
  const u = data as unknown as { id: string; nom_affiche: string; role: Role; etablissements: { code: string } | null };
  return { id: u.id, nom: u.nom_affiche, role: u.role, etablissement: u.etablissements?.code ?? null };
}

/** L'utilisateur sous lequel le serveur MCP agit : « Claude (MCP) ». */
export async function operateurMcp(): Promise<Operateur> {
  const { data, error } = await db().from("utilisateurs").select("id").eq("role", "mcp").limit(1).maybeSingle();
  if (error || !data) throw new Error("Utilisateur « Claude (MCP) » absent : avez-vous exécuté le seed ?");
  return (await chargerOperateur(data.id))!;
}

type Etablissement = { id: string; code: string; nom: string };

/** Retrouve un établissement par son code (« HPVY ») ou une partie de son nom (« Val d'Yerres »). */
export async function trouverEtablissement(saisie: string): Promise<Etablissement | null> {
  const s = saisie.trim();
  if (!s) return null;
  const { data, error } = await db().from("etablissements").select("id, code, nom");
  if (error) throw new Error(`Lecture des établissements impossible : ${error.message}`);
  const tous = (data ?? []) as Etablissement[];
  const norm = (x: string) =>
    x.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  return (
    tous.find((e) => e.code.toLowerCase() === s.toLowerCase()) ??
    tous.find((e) => norm(e.nom).includes(norm(s))) ??
    null
  );
}

type Chargement = { id: string; etablissement_id: string; situation: SituationEquipement; pret_id: string | null };

async function chargerSituation(numeroInventaire: string): Promise<Chargement | null> {
  const { data, error } = await db()
    .from("equipements")
    .select(
      `id, numero_inventaire, etat, etat_depuis, prochaine_maintenance, etablissement_id,
       etablissements!equipements_etablissement_id_fkey(code),
       maintenances(date_prevue, statut),
       prets!prets_equipement_id_fkey(id, retour_prevu, retour_reel, destination:etablissements!prets_destination_id_fkey(code))`,
    )
    .eq("numero_inventaire", numeroInventaire.trim().toUpperCase())
    .maybeSingle();
  if (error) throw new Error(`Lecture de l'équipement impossible : ${error.message}`);
  if (!data) return null;
  const b = data as unknown as {
    id: string;
    numero_inventaire: string;
    etat: Etat;
    etat_depuis: string;
    prochaine_maintenance: string | null;
    etablissement_id: string;
    etablissements: { code: string };
    maintenances: { date_prevue: string; statut: string }[];
    prets: { id: string; retour_prevu: string; retour_reel: string | null; destination: { code: string } | null }[];
  };
  const ouvert = b.prets.find((p) => p.retour_reel === null) ?? null;
  return {
    id: b.id,
    etablissement_id: b.etablissement_id,
    pret_id: ouvert?.id ?? null,
    situation: {
      numero_inventaire: b.numero_inventaire,
      etat: b.etat,
      etat_depuis: aujourdhuiParis(new Date(b.etat_depuis)),
      etablissement: b.etablissements.code,
      prochaine_maintenance: b.prochaine_maintenance,
      dates_maintenances_a_faire: b.maintenances.filter((m) => m.statut === "a_faire").map((m) => m.date_prevue),
      pret_ouvert: ouvert ? { destination: ouvert.destination?.code ?? "?", retour_prevu: ouvert.retour_prevu } : null,
    },
  };
}

function introuvable(numero: string): Resultat {
  return { ok: false, code: "SAISIE", message: `Aucun équipement ne porte le numéro d'inventaire « ${numero} ».` };
}

async function tracer(
  equipementId: string,
  op: Operateur,
  action: string,
  detail: string,
  ancien: string | null = null,
  nouveau: string | null = null,
): Promise<string | null> {
  const { error } = await db()
    .from("historique")
    .insert({ equipement_id: equipementId, utilisateur_id: op.id, action, ancien, nouveau, detail });
  return error ? error.message : null;
}

// ---------- Prêt ----------

export async function preter(
  op: Operateur,
  numero: string,
  destinationSaisie: string,
  retourPrevu: string,
  service?: string,
): Promise<Resultat> {
  const ch = await chargerSituation(numero);
  if (!ch) return introuvable(numero);
  const destination = await trouverEtablissement(destinationSaisie);
  if (!destination) {
    return { ok: false, code: "SAISIE", message: `Établissement de destination inconnu : « ${destinationSaisie} ».` };
  }

  const aujourdhui = aujourdhuiParis();
  const v = verifierPret(op, ch.situation, { destination: destination.code, retour_prevu: retourPrevu }, aujourdhui);
  if (!v.ok) return depuisVerdict(v);

  const { error } = await db().from("prets").insert({
    equipement_id: ch.id,
    etablissement_origine_id: ch.etablissement_id,
    destination_id: destination.id,
    destination_service: service?.trim() || null,
    debut: aujourdhui,
    retour_prevu: retourPrevu,
  });
  if (error) {
    // L'index unique de la base protège R2 si deux prêts arrivent en même temps.
    if (error.code === "23505") return { ok: false, code: "R2", message: `Refusé (R2) : ${ch.situation.numero_inventaire} vient d'être prêté par ailleurs.` };
    return erreurTechnique("Enregistrement du prêt", error.message);
  }
  const detail = `Prêté à ${destination.code}${service?.trim() ? ` (${service.trim()})` : ""} jusqu'au ${formatDate(retourPrevu)}`;
  const trace = await tracer(ch.id, op, "pret", detail);
  return {
    ok: true,
    message: `${ch.situation.numero_inventaire} est prêté à ${destination.code} (${destination.nom}) jusqu'au ${formatDate(retourPrevu)}.${trace ? ` Attention, historique non enregistré : ${trace}` : ""}`,
  };
}

// ---------- Retour ----------

export async function enregistrerRetour(op: Operateur, numero: string): Promise<Resultat> {
  const ch = await chargerSituation(numero);
  if (!ch) return introuvable(numero);
  const v = verifierRetour(op, ch.situation);
  if (!v.ok) return depuisVerdict(v);

  const aujourdhui = aujourdhuiParis();
  const { error } = await db().from("prets").update({ retour_reel: aujourdhui }).eq("id", ch.pret_id!);
  if (error) return erreurTechnique("Enregistrement du retour", error.message);
  const de = ch.situation.pret_ouvert!.destination;
  const trace = await tracer(ch.id, op, "retour", `Retour de ${de}`);
  return {
    ok: true,
    message: `Retour de ${ch.situation.numero_inventaire} enregistré (prêté à ${de}).${trace ? ` Attention, historique non enregistré : ${trace}` : ""}`,
  };
}

// ---------- Transfert ----------

export async function transferer(op: Operateur, numero: string, destinationSaisie: string): Promise<Resultat> {
  const ch = await chargerSituation(numero);
  if (!ch) return introuvable(numero);
  const destination = await trouverEtablissement(destinationSaisie);
  if (!destination) {
    return { ok: false, code: "SAISIE", message: `Établissement de destination inconnu : « ${destinationSaisie} ».` };
  }
  const v = verifierTransfert(op, ch.situation, destination.code);
  if (!v.ok) return depuisVerdict(v);

  const { error } = await db().from("equipements").update({ etablissement_id: destination.id }).eq("id", ch.id);
  if (error) return erreurTechnique("Transfert", error.message);
  const ancien = ch.situation.etablissement;
  const trace = await tracer(ch.id, op, "transfert", `Transféré de ${ancien} à ${destination.code}`, ancien, destination.code);
  return {
    ok: true,
    message: `${ch.situation.numero_inventaire} est désormais rattaché à ${destination.code} (${destination.nom}). Son numéro d'inventaire ne change pas.${trace ? ` Attention, historique non enregistré : ${trace}` : ""}`,
  };
}

// ---------- Changement d'état et remise en stock ----------

async function changerEtatEnBase(
  ch: Chargement,
  op: Operateur,
  nouvel: Etat,
  action: "etat" | "remise_en_stock",
  detail: string,
): Promise<Resultat> {
  const { error } = await db()
    .from("equipements")
    .update({ etat: nouvel, etat_depuis: new Date().toISOString() })
    .eq("id", ch.id);
  if (error) return erreurTechnique("Changement d'état", error.message);
  const trace = await tracer(ch.id, op, action, detail, ch.situation.etat, nouvel);
  return {
    ok: true,
    message: `${ch.situation.numero_inventaire} : ${LIBELLES_ETAT[ch.situation.etat]} → ${LIBELLES_ETAT[nouvel]}.${trace ? ` Attention, historique non enregistré : ${trace}` : ""}`,
  };
}

export async function changerEtat(op: Operateur, numero: string, nouvel: Etat, commentaire?: string): Promise<Resultat> {
  const ch = await chargerSituation(numero);
  if (!ch) return introuvable(numero);
  const v = verifierChangementEtat(op, ch.situation, nouvel);
  if (!v.ok) return depuisVerdict(v);
  const detail =
    commentaire?.trim() ||
    (nouvel === "en_panne" ? "Panne signalée" : nouvel === "reforme" ? "Équipement réformé" : "Remis en service");
  return changerEtatEnBase(ch, op, nouvel, "etat", detail);
}

export async function remettreEnStock(op: Operateur, numero: string): Promise<Resultat> {
  const ch = await chargerSituation(numero);
  if (!ch) return introuvable(numero);
  const v = verifierRemiseEnStock(op, ch.situation);
  if (!v.ok) return depuisVerdict(v);
  return changerEtatEnBase(ch, op, "en_stock", "remise_en_stock", "Remis en stock disponible");
}
