import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { basculerFavori } from "@/app/actions";
import { TitrePage } from "@/components/TitrePage";
import { listerEquipements, referentiels } from "@/lib/donnees";
import { aujourdhuiParis } from "@/lib/metier/calculs";
import { ALERTES, LIBELLES_ALERTE, alertesGroupe, chiffresEtablissement, type Alerte } from "@/lib/metier/tableau";
import { ETATS, LIBELLES_ETAT } from "@/lib/referentiels";
import { baseConfiguree } from "@/lib/supabase";
import { favorisDe, utilisateurCourant } from "@/lib/utilisateurs";

export default function Accueil() {
  return (
    <>
      <TitrePage titre="Tableau de bord" sousTitre="Les alertes du groupe et vos établissements favoris, lus en direct dans la base" />
      <Suspense fallback={<p>Lecture de la base…</p>}>
        <TableauDeBord />
      </Suspense>
    </>
  );
}

/** Lien vers la liste filtrée qu'ouvre chaque alerte. */
const LIEN_ALERTE: Record<Alerte, string> = {
  maintenance_retard: "/equipements?alerte=maintenance_retard",
  maintenance_15j: "/equipements?alerte=maintenance_15j",
  pret_retard: "/equipements?alerte=pret_retard",
};

async function TableauDeBord() {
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

  const utilisateur = await utilisateurCourant();
  const [{ etablissements }, lignes, favoris] = await Promise.all([
    referentiels(),
    listerEquipements({}),
    favorisDe(utilisateur.id),
  ]);
  const aujourdhui = aujourdhuiParis();
  const alertes = alertesGroupe(lignes, aujourdhui);
  const mesEtabs = etablissements.filter((e) => favoris.includes(e.code));
  const autres = etablissements.filter((e) => !favoris.includes(e.code));

  return (
    <>
      <section aria-labelledby="titre-alertes">
        <h2 id="titre-alertes" className="section-titre">
          Alertes du groupe
        </h2>
        <div className="grille-cartes">
          {ALERTES.map((a) => (
            <Link key={a} href={LIEN_ALERTE[a]} className={`carte carte-lien${alertes[a] > 0 ? " carte-alerte" : ""}`}>
              <span className="carte-chiffre">{alertes[a]}</span>
              <span className="carte-libelle">{LIBELLES_ALERTE[a]}</span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="titre-favoris">
        <h2 id="titre-favoris" className="section-titre">
          Mes établissements
        </h2>
        {mesEtabs.length === 0 ? (
          <p className="texte-discret">Aucun favori : ajoutez un établissement avec son étoile ci-dessous.</p>
        ) : (
          <div className="grille-favoris">
            {mesEtabs.map((e) => {
              const c = chiffresEtablissement(lignes, e.code, aujourdhui);
              const base = `/equipements?etablissement=${e.code}`;
              return (
                <article key={e.code} className="carte carte-etab" aria-labelledby={`etab-${e.code}`}>
                  <header className="carte-etab-entete">
                    <h3 id={`etab-${e.code}`} className="carte-etab-titre">
                      <span className="carte-etab-code">{e.code}</span>
                      {e.nom !== e.code && <span className="carte-etab-nom">{e.nom}</span>}
                    </h3>
                    <Etoile code={e.code} nom={e.nom} favori />
                  </header>
                  <dl className="carte-etab-chiffres">
                    <Chiffre libelle="Équipements" valeur={c.equipements} href={base} />
                    <Chiffre libelle="En panne" valeur={c.en_panne} href={`${base}&etat=en_panne`} alerte />
                    <Chiffre libelle="Maintenances en retard" valeur={c.maintenances_en_retard} href={`${base}&alerte=maintenance_retard`} alerte />
                    <Chiffre libelle="Prêts en retard" valeur={c.prets_en_retard} href={`${base}&alerte=pret_retard`} alerte />
                  </dl>
                </article>
              );
            })}
          </div>
        )}

        {autres.length > 0 && (
          <div className="autres-etabs">
            <p className="texte-discret">Autres établissements :</p>
            <ul>
              {autres.map((e) => (
                <li key={e.code}>
                  <Etoile code={e.code} nom={e.nom} favori={false} />
                  <Link href={`/equipements?etablissement=${e.code}`}>
                    {e.code}
                    {e.nom !== e.code && ` · ${e.nom}`}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section aria-labelledby="titre-parc">
        <h2 id="titre-parc" className="section-titre">
          Parc du groupe
        </h2>
        <div className="grille-cartes grille-etats">
          {ETATS.filter((e) => e !== "reforme").map((etat) => (
            <Link key={etat} href={`/equipements?etat=${etat}`} className="carte carte-lien">
              <span className="carte-chiffre">{lignes.filter((l) => l.etat === etat).length}</span>
              <span className="carte-libelle">{LIBELLES_ETAT[etat]}</span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}

function Chiffre({ libelle, valeur, href, alerte = false }: { libelle: string; valeur: number; href: string; alerte?: boolean }) {
  return (
    <div className="chiffre">
      <dt>{libelle}</dt>
      <dd>
        <Link href={href} className={alerte && valeur > 0 ? "chiffre-valeur texte-alerte" : "chiffre-valeur"}>
          {valeur}
        </Link>
      </dd>
    </div>
  );
}

/** Étoile qui ajoute ou retire l'établissement des favoris. Un formulaire : marche aussi sans JavaScript. */
function Etoile({ code, nom, favori }: { code: string; nom: string; favori: boolean }) {
  return (
    <form action={basculerFavori} className="form-etoile">
      <input type="hidden" name="etablissement" value={code} />
      <button
        type="submit"
        className={`etoile${favori ? " etoile-active" : ""}`}
        aria-pressed={favori}
        aria-label={favori ? `Retirer ${nom} des favoris` : `Ajouter ${nom} aux favoris`}
        title={favori ? "Retirer des favoris" : "Ajouter aux favoris"}
      >
        {favori ? "★" : "☆"}
      </button>
    </form>
  );
}
