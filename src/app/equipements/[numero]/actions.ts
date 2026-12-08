"use server";

import { refresh } from "next/cache";
import { ETATS, type Etat } from "@/lib/referentiels";
import {
  changerEtat,
  chargerOperateur,
  cloreMaintenance,
  demarrerMaintenance,
  ouvrirMaintenance,
  enregistrerRetour,
  preter,
  remettreEnStock,
  transferer,
  type Operateur,
  type Resultat,
} from "@/lib/metier/operations";
import { utilisateurCourant } from "@/lib/utilisateurs";

// Server Actions de la fiche équipement. L'opérateur est l'utilisateur fictif choisi dans l'en-tête.

export type EtatFormulaire = Resultat | null;

const texte = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

async function operateur(): Promise<Operateur> {
  const u = await utilisateurCourant();
  const op = await chargerOperateur(u.id);
  if (!op) throw new Error("Utilisateur fictif introuvable.");
  return op;
}

async function executer(travail: (op: Operateur) => Promise<Resultat>): Promise<Resultat> {
  try {
    const r = await travail(await operateur());
    if (r.ok) refresh();
    return r;
  } catch (e) {
    return { ok: false, code: "TECHNIQUE", message: e instanceof Error ? e.message : "Erreur inattendue." };
  }
}

export async function actionPreter(_: EtatFormulaire, f: FormData): Promise<Resultat> {
  return executer((op) => preter(op, texte(f, "numero"), texte(f, "destination"), texte(f, "retour_prevu"), texte(f, "service")));
}

export async function actionRetour(_: EtatFormulaire, f: FormData): Promise<Resultat> {
  return executer((op) => enregistrerRetour(op, texte(f, "numero")));
}

export async function actionTransferer(_: EtatFormulaire, f: FormData): Promise<Resultat> {
  return executer((op) => transferer(op, texte(f, "numero"), texte(f, "destination")));
}

export async function actionChangerEtat(_: EtatFormulaire, f: FormData): Promise<Resultat> {
  const etat = texte(f, "etat");
  if (!(ETATS as string[]).includes(etat)) {
    return { ok: false, code: "SAISIE", message: "Choisissez le nouvel état." };
  }
  return executer((op) => changerEtat(op, texte(f, "numero"), etat as Etat, texte(f, "commentaire")));
}

export async function actionRemettreEnStock(_: EtatFormulaire, f: FormData): Promise<Resultat> {
  return executer((op) => remettreEnStock(op, texte(f, "numero")));
}

export async function actionOuvrirMaintenance(_: EtatFormulaire, f: FormData): Promise<Resultat> {
  return executer((op) => ouvrirMaintenance(op, texte(f, "numero"), texte(f, "type"), texte(f, "date_prevue"), texte(f, "commentaire")));
}

export async function actionDemarrerMaintenance(_: EtatFormulaire, f: FormData): Promise<Resultat> {
  return executer((op) => demarrerMaintenance(op, texte(f, "numero"), texte(f, "maintenance_id")));
}

export async function actionCloreMaintenance(_: EtatFormulaire, f: FormData): Promise<Resultat> {
  return executer((op) =>
    cloreMaintenance(op, texte(f, "numero"), texte(f, "maintenance_id"), texte(f, "resultat"), texte(f, "commentaire")),
  );
}
