"use server";

import { cookies } from "next/headers";
import { refresh } from "next/cache";
import { db } from "@/lib/supabase";
import { COOKIE_UTILISATEUR, favorisDe, utilisateurCourant } from "@/lib/utilisateurs";

/** Mémorise l'utilisateur fictif choisi dans l'en-tête. Pas une authentification : un simple sélecteur. */
export async function choisirUtilisateur(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  (await cookies()).set(COOKIE_UTILISATEUR, id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}

/** Ajoute ou retire un établissement des favoris de l'utilisateur fictif courant. */
export async function basculerFavori(formData: FormData) {
  const code = String(formData.get("etablissement") ?? "");
  const u = await utilisateurCourant();
  const { data: etab } = await db().from("etablissements").select("id").eq("code", code).maybeSingle();
  if (!etab) return;
  const favoris = await favorisDe(u.id);
  const requete = favoris.includes(code)
    ? db().from("favoris").delete().eq("utilisateur_id", u.id).eq("etablissement_id", etab.id)
    : db().from("favoris").insert({ utilisateur_id: u.id, etablissement_id: etab.id });
  const { error } = await requete;
  if (error) throw new Error(`Mise à jour des favoris impossible : ${error.message}`);
  refresh();
}
