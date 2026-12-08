import { connection } from "next/server";
import { Suspense } from "react";
import { TitrePage } from "@/components/TitrePage";
import { ETATS, LIBELLES_ETAT, type Etat } from "@/lib/referentiels";
import { baseConfiguree, db } from "@/lib/supabase";

export default function Accueil() {
  return (
    <>
      <TitrePage titre="Tableau de bord" sousTitre="Le parc d'équipements du groupe, lu en direct dans la base" />
      <Suspense fallback={<p>Lecture de la base…</p>}>
        <EtatDuParc />
      </Suspense>
    </>
  );
}

type Ligne = { etat: Etat; etablissements: { code: string; nom: string } | null };

async function EtatDuParc() {
  await connection(); // lu à chaque requête, jamais figé au build
  if (!baseConfiguree()) {
    return (
      <div className="encadre-info">
        <h2 className="section-titre">Base non configurée</h2>
        <p>
          Renseignez <code>SUPABASE_URL</code> et <code>SUPABASE_SERVICE_ROLE_KEY</code> dans <code>.env.local</code> (en
          local) ou dans les variables d&apos;environnement du projet Vercel, puis rechargez la page.
        </p>
      </div>
    );
  }

  const { data, error } = await db().from("equipements").select("etat, etablissements(code, nom)");
  if (error) {
    return <p className="message-erreur">Lecture des équipements impossible : {error.message}</p>;
  }

  const lignes = data as unknown as Ligne[];
  const parEtat = new Map<Etat, number>(ETATS.map((e) => [e, 0]));
  const parEtab = new Map<string, { nom: string; total: number; panne: number }>();
  for (const l of lignes) {
    parEtat.set(l.etat, (parEtat.get(l.etat) ?? 0) + 1);
    const code = l.etablissements?.code ?? "?";
    const e = parEtab.get(code) ?? { nom: l.etablissements?.nom ?? "?", total: 0, panne: 0 };
    e.total += 1;
    if (l.etat === "en_panne") e.panne += 1;
    parEtab.set(code, e);
  }

  return (
    <>
      <div className="grille-cartes">
        <div className="carte">
          <p className="carte-chiffre">{lignes.length}</p>
          <p className="carte-libelle">équipements au total</p>
        </div>
        {ETATS.map((etat) => (
          <div className="carte" key={etat}>
            <p className="carte-chiffre">{parEtat.get(etat)}</p>
            <p className="carte-libelle">{LIBELLES_ETAT[etat]}</p>
          </div>
        ))}
      </div>

      <h2 className="section-titre">Par établissement</h2>
      <table className="tableau">
        <thead>
          <tr>
            <th scope="col">Code</th>
            <th scope="col">Établissement</th>
            <th scope="col" className="nombre">Équipements</th>
            <th scope="col" className="nombre">En panne</th>
          </tr>
        </thead>
        <tbody>
          {[...parEtab.entries()]
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([code, e]) => (
              <tr key={code}>
                <td>{code}</td>
                <td>{e.nom}</td>
                <td className="nombre">{e.total}</td>
                <td className="nombre">{e.panne}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </>
  );
}
