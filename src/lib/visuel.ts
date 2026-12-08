import "server-only";
import { cookies } from "next/headers";
import { COOKIE_VISUEL, lireVisuel, type Visuel } from "./visuel-commun";

/** Visuel choisi par l'utilisateur (cookie). À appeler dans un composant rendu sous <Suspense>. */
export async function visuelCourant(): Promise<Visuel> {
  return lireVisuel((await cookies()).get(COOKIE_VISUEL)?.value);
}
