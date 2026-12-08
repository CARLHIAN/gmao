"use server";

import { cookies } from "next/headers";
import { COOKIE_UTILISATEUR } from "@/lib/utilisateurs";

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
