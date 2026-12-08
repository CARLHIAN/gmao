import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { basculerFavori } from "@/app/actions";
import { TitrePage } from "@/components/TitrePage";
import { listerEquipements, referentiels, type LigneEquipement } from "@/lib/donnees";
import { visuelCourant } from "@/lib/visuel";
import { aujourdhuiParis } from "@/lib/metier/calculs";
import { ALERTES, LIBELLES_ALERTE, alertesGroupe, chiffresEtablissement, type Alerte } from "@/lib/metier/tableau";
import { ETATS, LIBELLES_ETAT, type Etat } from "@/lib/referentiels";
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

  const visuel = await visuelCourant();
  const donnees: Donnees = { etablissements, lignes, aujourdhui, alertes, mesEtabs, autres };
  return visuel === "nouveau" ? <TableauNouveau {...donnees} /> : <TableauClassique {...donnees} />;
}

type Etab = { code: string; nom: string };
type Donnees = {
  etablissements: Etab[];
  lignes: LigneEquipement[];
  aujourdhui: string;
  alertes: Record<Alerte, number>;
  mesEtabs: Etab[];
  autres: Etab[];
};

// ---------- Visuel « nouveau » ----------

function TableauNouveau({ etablissements, lignes, aujourdhui, alertes, mesEtabs, autres }: Donnees) {
  const total = lignes.length;

  return (
    <>
      <p className="tdb-date">
        {new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
          new Date(`${aujourdhui}T12:00:00Z`),
        )}{" "}
        · {total} équipements suivis dans {etablissements.length} établissements
      </p>

      <section aria-labelledby="titre-alertes" className="tdb-section">
        <h2 id="titre-alertes" className="tdb-titre">
          À traiter
        </h2>
        <div className="tdb-alertes">
          {ALERTES.map((a) => (
            <Link key={a} href={LIEN_ALERTE[a]} className={`tdb-alerte${alertes[a] > 0 ? " tdb-alerte-active" : ""}`}>
              <span className="tdb-alerte-libelle">{LIBELLES_ALERTE[a]}</span>
              <span className="tdb-alerte-chiffre">{alertes[a]}</span>
              <span className="tdb-alerte-lien">
                {alertes[a] > 0 ? "Voir la liste" : "Rien à signaler"} <span aria-hidden="true">→</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="titre-favoris" className="tdb-section">
        <h2 id="titre-favoris" className="tdb-titre">
          Mes établissements
        </h2>
        {mesEtabs.length === 0 ? (
          <p className="texte-discret">Aucun favori : ajoutez un établissement avec son étoile ci-dessous.</p>
        ) : (
          <div className="tdb-etabs">
            {mesEtabs.map((e) => {
              const c = chiffresEtablissement(lignes, e.code, aujourdhui);
              const base = `/equipements?etablissement=${e.code}`;
              return (
                <article key={e.code} className="tdb-etab" aria-labelledby={`etab-${e.code}`}>
                  <header className="tdb-etab-entete">
                    <h3 id={`etab-${e.code}`} className="tdb-etab-titre">
                      <Link href={base} className="tdb-etab-code">
                        {e.code}
                      </Link>
                      {e.nom !== e.code && <span className="tdb-etab-nom">{e.nom}</span>}
                    </h3>
                    <Etoile code={e.code} nom={e.nom} favori />
                  </header>
                  <Repartition lignes={lignes.filter((l) => l.etablissement === e.code)} fine />
                  <dl className="tdb-etab-chiffres">
                    <Chiffre libelle="Équipements" valeur={c.equipements} href={base} />
                    <Chiffre libelle="En panne" valeur={c.en_panne} href={`${base}&etat=en_panne`} alerte />
                    <Chiffre libelle="Maint. en retard" valeur={c.maintenances_en_retard} href={`${base}&alerte=maintenance_retard`} alerte />
                    <Chiffre libelle="Prêts en retard" valeur={c.prets_en_retard} href={`${base}&alerte=pret_retard`} alerte />
                  </dl>
                </article>
              );
            })}
          </div>
        )}

        {autres.length > 0 && (
          <div className="tdb-autres">
            <span className="texte-discret">Ajouter à mes établissements :</span>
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

      <section aria-labelledby="titre-parc" className="tdb-section">
        <h2 id="titre-parc" className="tdb-titre">
          Parc du groupe
        </h2>
        <div className="tdb-parc">
          <Repartition lignes={lignes} />
          <ul className="tdb-legende">
            {ETATS.filter((e) => e !== "reforme").map((etat) => {
              const n = lignes.filter((l) => l.etat === etat).length;
              return (
                <li key={etat}>
                  <span className={`tdb-pastille tdb-seg-${etat}`} aria-hidden="true" />
                  <Link href={`/equipements?etat=${etat}`}>
                    <strong>{n}</strong> {etat === "actif" && n > 1 ? "actifs" : LIBELLES_ETAT[etat].toLowerCase()}
                  </Link>
                  <span className="texte-discret"> · {total ? Math.round((n / total) * 100) : 0} %</span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </>
  );
}

/** Barre de répartition par état : bleu = en service, orange = à traiter (plein : panne, contour : maintenance), gris = en stock. */
function Repartition({ lignes, fine = false }: { lignes: { etat: Etat }[]; fine?: boolean }) {
  const total = lignes.length;
  const etats = ETATS.filter((e) => e !== "reforme");
  const resume = etats.map((e) => `${lignes.filter((l) => l.etat === e).length} ${LIBELLES_ETAT[e].toLowerCase()}`).join(", ");
  return (
    <div className={`tdb-barre${fine ? " tdb-barre-fine" : ""}`} role="img" aria-label={`Répartition par état : ${resume}`}>
      {total > 0 &&
        etats.map((e) => {
          const n = lignes.filter((l) => l.etat === e).length;
          return n ? <span key={e} className={`tdb-seg tdb-seg-${e}`} style={{ flexGrow: n }} /> : null;
        })}
    </div>
  );
}

// ---------- Visuel « classique » (par défaut) ----------

function TableauClassique({ lignes, aujourdhui, alertes, mesEtabs, autres }: Donnees) {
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
                    <ChiffreClassique libelle="Équipements" valeur={c.equipements} href={base} />
                    <ChiffreClassique libelle="En panne" valeur={c.en_panne} href={`${base}&etat=en_panne`} alerte />
                    <ChiffreClassique libelle="Maintenances en retard" valeur={c.maintenances_en_retard} href={`${base}&alerte=maintenance_retard`} alerte />
                    <ChiffreClassique libelle="Prêts en retard" valeur={c.prets_en_retard} href={`${base}&alerte=pret_retard`} alerte />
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


function ChiffreClassique({ libelle, valeur, href, alerte = false }: { libelle: string; valeur: number; href: string; alerte?: boolean }) {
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


function Chiffre({ libelle, valeur, href, alerte = false }: { libelle: string; valeur: number; href: string; alerte?: boolean }) {
  return (
    <div className="tdb-chiffre">
      <dt>{libelle}</dt>
      <dd>
        <Link href={href} className={alerte && valeur > 0 ? "tdb-chiffre-valeur tdb-chiffre-alerte" : valeur === 0 && alerte ? "tdb-chiffre-valeur tdb-chiffre-nul" : "tdb-chiffre-valeur"}>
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
