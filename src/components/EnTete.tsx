import { connection } from "next/server";
import { baseConfiguree } from "@/lib/supabase";
import { LIBELLES_ROLE, utilisateurCourant, utilisateursSelectionnables } from "@/lib/utilisateurs";
import { visuelCourant } from "@/lib/visuel";
import { SelecteurUtilisateur } from "./SelecteurUtilisateur";
import { SelecteurVisuel } from "./SelecteurVisuel";

/** Sélecteur d'utilisateur fictif. Lit un cookie et la base : à rendre dans un <Suspense>. */
export async function ChoixUtilisateur() {
  await connection(); // lu à chaque requête, jamais figé au build
  if (!baseConfiguree()) return <span className="en-tete-info">Base non configurée</span>;
  const donnees = await Promise.all([utilisateursSelectionnables(), utilisateurCourant()]).catch(() => null);
  if (!donnees) return <span className="en-tete-info">Utilisateurs indisponibles</span>;
  const [tous, courant] = donnees;
  const options = tous.map((u) => ({
    id: u.id,
    libelle: `${u.nom_affiche} · ${LIBELLES_ROLE[u.role]}`,
    nom: u.nom_affiche,
    role: LIBELLES_ROLE[u.role],
  }));
  return <SelecteurUtilisateur key={courant.id} options={options} courant={courant.id} />;
}

/** Interrupteur de visuel, avec la valeur du cookie. À rendre dans un <Suspense>. */
export async function ChoixVisuel() {
  return <SelecteurVisuel initial={await visuelCourant()} />;
}
