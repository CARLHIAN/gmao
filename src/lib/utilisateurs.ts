import "server-only";
import { cookies } from "next/headers";
import { db } from "./supabase";

export type Role = "coordination" | "biomedical" | "resp_bloc" | "mcp";

export type Utilisateur = {
  id: string;
  nom_affiche: string;
  role: Role;
  etablissement_id: string | null;
};

export const COOKIE_UTILISATEUR = "gmao_utilisateur";

export const LIBELLES_ROLE: Record<Role, string> = {
  coordination: "Coordination groupe",
  biomedical: "Biomédical",
  resp_bloc: "Responsable de bloc",
  mcp: "Claude (MCP)",
};

/** Les utilisateurs fictifs qu'on peut choisir à l'écran (« Claude (MCP) » est réservé au serveur MCP). */
export async function utilisateursSelectionnables(): Promise<Utilisateur[]> {
  const { data, error } = await db()
    .from("utilisateurs")
    .select("id, nom_affiche, role, etablissement_id")
    .neq("role", "mcp")
    .order("nom_affiche");
  if (error) throw new Error(`Lecture des utilisateurs impossible : ${error.message}`);
  return data as Utilisateur[];
}

/** L'utilisateur choisi dans le cookie, ou par défaut le premier de la coordination. */
export async function utilisateurCourant(): Promise<Utilisateur> {
  const id = (await cookies()).get(COOKIE_UTILISATEUR)?.value;
  const tous = await utilisateursSelectionnables();
  const choisi = tous.find((u) => u.id === id) ?? tous.find((u) => u.role === "coordination") ?? tous[0];
  if (!choisi) throw new Error("Aucun utilisateur fictif en base : avez-vous exécuté le seed ?");
  return choisi;
}

/** Codes des établissements favoris d'un utilisateur. */
export async function favorisDe(utilisateurId: string): Promise<string[]> {
  const { data, error } = await db()
    .from("favoris")
    .select("etablissements(code)")
    .eq("utilisateur_id", utilisateurId);
  if (error) throw new Error(`Lecture des favoris impossible : ${error.message}`);
  return (data as unknown as { etablissements: { code: string } | null }[])
    .map((f) => f.etablissements?.code)
    .filter((c): c is string => Boolean(c));
}
