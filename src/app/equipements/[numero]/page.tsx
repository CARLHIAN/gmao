import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TexteMaintenance } from "@/components/Alertes";
import { Etiquette, EtiquetteEtat, EtiquetteValeur } from "@/components/Etiquette";
import { PanneauActions } from "@/components/PanneauActions";
import { lireFiche, referentiels, type Fiche } from "@/lib/donnees";
import { aujourdhuiParis, formatDate } from "@/lib/metier/calculs";
import { transitionsManuelles } from "@/lib/metier/regles";
import {
  LIBELLES_ACTION,
  LIBELLES_RESULTAT,
  TON_RESULTAT,
  TON_STATUT_MAINTENANCE,
  LIBELLES_STATUT_MAINTENANCE,
  LIBELLES_TYPE_MAINTENANCE,
} from "@/lib/referentiels";
import { baseConfiguree } from "@/lib/supabase";

const ONGLETS = [
  { id: "general", libelle: "Général" },
  { id: "maintenances", libelle: "Maintenances" },
  { id: "prets", libelle: "Prêts" },
  { id: "historique", libelle: "Historique" },
] as const;
type Onglet = (typeof ONGLETS)[number]["id"];

export default function PageFiche({ params, searchParams }: PageProps<"/equipements/[numero]">) {
  return (
    <>
      <nav className="fil-ariane" aria-label="Fil d'Ariane">
        <Link href="/equipements">Équipements</Link> › Fiche
      </nav>
      <Suspense fallback={<p>Lecture de la fiche…</p>}>
        <ContenuFiche params={params} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ContenuFiche({
  params,
  searchParams,
}: Pick<PageProps<"/equipements/[numero]">, "params" | "searchParams">) {
  const [{ numero }, sp] = await Promise.all([params, searchParams]);
  if (!baseConfiguree()) return <p className="message-erreur">Base non configurée.</p>;

  const [fiche, { etablissements }] = await Promise.all([lireFiche(decodeURIComponent(numero)), referentiels()]);
  if (!fiche) notFound();
  const aujourdhui = aujourdhuiParis();
  const demain = new Date(Date.parse(`${aujourdhui}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

  const demande = Array.isArray(sp.onglet) ? sp.onglet[0] : sp.onglet;
  const onglet: Onglet = ONGLETS.some((o) => o.id === demande) ? (demande as Onglet) : "general";
  const comptes: Partial<Record<Onglet, number>> = {
    maintenances: fiche.maintenances.length,
    prets: fiche.prets.length,
    historique: fiche.historique.length,
  };
  const base = `/equipements/${fiche.numero_inventaire}`;

  return (
    <>
      <section className="fiche-entete" aria-labelledby="titre-fiche">
        <h1 id="titre-fiche">
          {fiche.marque} {fiche.modele} · {fiche.libelle} <span className="fiche-numero">{fiche.numero_inventaire}</span>
        </h1>
        <div className="fiche-etiquettes">
          <Etiquette>{fiche.type}</Etiquette>
          <EtiquetteEtat etat={fiche.etat} />
        </div>
        <ul className="fiche-meta">
          <li>
            {fiche.etablissement} · {fiche.etablissement_nom}
            {fiche.localisation && <> › {fiche.localisation}</>}
          </li>
          <li>N° de série {fiche.numero_serie}</li>
          {fiche.mise_en_service && <li>En service depuis le {formatDate(fiche.mise_en_service)}</li>}
        </ul>
      </section>

      <Bandeaux fiche={fiche} />

      <PanneauActions
        numero={fiche.numero_inventaire}
        etat={fiche.etat}
        etablissement={fiche.etablissement}
        pretOuvert={fiche.pret ? { destination: fiche.pret.destination } : null}
        etablissements={etablissements.map((e) => ({ code: e.code, nom: e.nom }))}
        transitions={transitionsManuelles(fiche.etat)}
        demain={demain}
        aujourdhui={aujourdhui}
        maintenancesOuvertes={fiche.maintenances
          .filter((m) => m.statut !== "faite")
          .sort((a, b) => (a.statut === b.statut ? a.date_prevue.localeCompare(b.date_prevue) : a.statut === "en_cours" ? -1 : 1))
          .map((m) => ({ id: m.id, type: m.type, statut: m.statut as "a_faire" | "en_cours", date_prevue: m.date_prevue }))}
      />

      <nav className="onglets" aria-label="Sections de la fiche">
        {ONGLETS.map((o) => (
          <Link
            key={o.id}
            href={o.id === "general" ? base : `${base}?onglet=${o.id}`}
            className="onglet"
            aria-current={o.id === onglet ? "page" : undefined}
            scroll={false}
          >
            {o.libelle}
            {comptes[o.id] !== undefined && <span className="compte-onglet">{comptes[o.id]}</span>}
          </Link>
        ))}
      </nav>

      {onglet === "general" && <OngletGeneral fiche={fiche} />}
      {onglet === "maintenances" && <OngletMaintenances fiche={fiche} />}
      {onglet === "prets" && <OngletPrets fiche={fiche} />}
      {onglet === "historique" && <OngletHistorique fiche={fiche} />}
    </>
  );
}

/** Bandeaux rouges : maintenance dépassée, prêt en retard (comme dans la GMAO actuelle). */
function Bandeaux({ fiche }: { fiche: Fiche }) {
  const ouvertes = fiche.maintenances.filter((m) => m.statut !== "faite").length;
  return (
    <>
      {fiche.maintenance.depassee && (
        <div className="bandeau-alerte" role="status">
          <p>
            <strong>Maintenance dépassée</strong> depuis le {formatDate(fiche.maintenance.depuis)}
            {ouvertes > 0 && (
              <>
                {" "}
                · {ouvertes} maintenance{ouvertes > 1 ? "s" : ""} ouverte{ouvertes > 1 ? "s" : ""}
              </>
            )}
            . Cet équipement ne peut pas être prêté.
          </p>
        </div>
      )}
      {fiche.pret?.etat.enRetard && (
        <div className="bandeau-alerte" role="status">
          <p>
            <strong>Prêt en retard</strong> de {fiche.pret.etat.jours} jour{fiche.pret.etat.jours > 1 ? "s" : ""} : prêté à{" "}
            {fiche.pret.destination}, retour prévu le {formatDate(fiche.pret.retour_prevu)}.
          </p>
        </div>
      )}
    </>
  );
}

/**
 * Onglet Général, en quatre groupes. Visuel classique : les groupes s'effacent (display: contents) et les champs
 * forment une seule grille, comme avant. Nouveau visuel : un bloc titré par groupe, une ligne libellé / valeur par champ.
 */
function OngletGeneral({ fiche }: { fiche: Fiche }) {
  const pret = fiche.pret
    ? `Prêté à ${fiche.pret.destination}${fiche.pret.destination_service ? ` (${fiche.pret.destination_service})` : ""} jusqu'au ${formatDate(fiche.pret.retour_prevu)}`
    : "Aucun";
  return (
    <div className="grille-infos infos-groupes">
      <GroupeInfos titre="Identification">
        <Info libelle="Libellé">{fiche.libelle}</Info>
        <Info libelle="Type">
          {fiche.type}
          {fiche.categorie && <> · {fiche.categorie}</>}
        </Info>
        <Info libelle="Marque et modèle">
          {fiche.marque} {fiche.modele}
        </Info>
        <Info libelle="N° d'inventaire">{fiche.numero_inventaire}</Info>
        <Info libelle="N° de série">{fiche.numero_serie}</Info>
        <Info libelle="Mise en service">{formatDate(fiche.mise_en_service)}</Info>
      </GroupeInfos>
      <GroupeInfos titre="Rattachement">
        <Info libelle="Établissement">
          {fiche.etablissement} · {fiche.etablissement_nom}
        </Info>
        <Info libelle="Localisation">{fiche.localisation ?? "—"}</Info>
      </GroupeInfos>
      <GroupeInfos titre="Situation">
        <Info libelle="État">
          <EtiquetteEtat etat={fiche.etat} />
        </Info>
        <Info libelle="Prêt en cours">{pret}</Info>
      </GroupeInfos>
      <GroupeInfos titre="Maintenance">
        <Info libelle="Prochaine maintenance">
          <TexteMaintenance eq={fiche} />
        </Info>
        <Info libelle="Périodicité">{fiche.periodicite_jours ? `Tous les ${fiche.periodicite_jours} jours` : "—"}</Info>
      </GroupeInfos>
      {fiche.notes && (
        <GroupeInfos titre="Notes">
          <Info libelle="Notes">{fiche.notes}</Info>
        </GroupeInfos>
      )}
    </div>
  );
}

function GroupeInfos({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <section className="infos-groupe" aria-label={titre}>
      <h3 className="infos-groupe-titre">{titre}</h3>
      <dl className="infos-liste">{children}</dl>
    </section>
  );
}

function Info({ libelle, children }: { libelle: string; children: React.ReactNode }) {
  return (
    <div className="info">
      <dt>{libelle}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function OngletMaintenances({ fiche }: { fiche: Fiche }) {
  if (fiche.maintenances.length === 0) return <p>Aucune maintenance enregistrée.</p>;
  return (
    <div className="tableau-defilant">
      <table className="tableau">
        <thead>
          <tr>
            <th scope="col">Type</th>
            <th scope="col">Statut</th>
            <th scope="col">Date prévue</th>
            <th scope="col">Réalisée le</th>
            <th scope="col">Résultat</th>
            <th scope="col">Commentaire</th>
          </tr>
        </thead>
        <tbody>
          {fiche.maintenances.map((m) => (
            <tr key={m.id}>
              <td>{LIBELLES_TYPE_MAINTENANCE[m.type]}</td>
              <td>
                <Etiquette ton={TON_STATUT_MAINTENANCE[m.statut]} className="etiquette-etat">
                  {LIBELLES_STATUT_MAINTENANCE[m.statut]}
                </Etiquette>
              </td>
              <td>{formatDate(m.date_prevue)}</td>
              <td>{formatDate(m.date_realisation)}</td>
              <td>
                {m.resultat ? (
                  <Etiquette ton={TON_RESULTAT[m.resultat]} className="etiquette-etat">
                    {LIBELLES_RESULTAT[m.resultat]}
                  </Etiquette>
                ) : (
                  "—"
                )}
              </td>
              <td>{m.commentaire ?? ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function OngletPrets({ fiche }: { fiche: Fiche }) {
  if (fiche.prets.length === 0) return <p>Cet équipement n&apos;a jamais été prêté.</p>;
  return (
    <div className="tableau-defilant">
      <table className="tableau">
        <thead>
          <tr>
            <th scope="col">De</th>
            <th scope="col">Vers</th>
            <th scope="col">Début</th>
            <th scope="col">Retour prévu</th>
            <th scope="col">Retour réel</th>
            <th scope="col">Situation</th>
          </tr>
        </thead>
        <tbody>
          {fiche.prets.map((p) => (
            <tr key={p.id}>
              <td>{p.origine}</td>
              <td>
                {p.destination}
                {p.destination_service && <span className="texte-discret ligne-sous">{p.destination_service}</span>}
              </td>
              <td>{formatDate(p.debut)}</td>
              <td>{formatDate(p.retour_prevu)}</td>
              <td>{formatDate(p.retour_reel)}</td>
              <td>
                {p.retour_reel ? (
                  <Etiquette>Rendu</Etiquette>
                ) : p.etat.enRetard ? (
                  <span className="texte-alerte">En retard de {p.etat.jours} j</span>
                ) : (
                  <Etiquette ton="bleu">En cours</Etiquette>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const formatQuand = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  dateStyle: "short",
  timeStyle: "short",
});

function OngletHistorique({ fiche }: { fiche: Fiche }) {
  return (
    <div className="tableau-defilant">
      <table className="tableau">
        <thead>
          <tr>
            <th scope="col">Quand</th>
            <th scope="col">Qui</th>
            <th scope="col">Action</th>
            <th scope="col">Changement</th>
            <th scope="col">Détail</th>
          </tr>
        </thead>
        <tbody>
          {fiche.historique.map((h) => (
            <tr key={h.id}>
              <td className="lien-fort">{formatQuand.format(new Date(h.quand))}</td>
              <td>{h.utilisateur}</td>
              <td>{LIBELLES_ACTION[h.action] ?? h.action}</td>
              <td>
                {(h.ancien || h.nouveau) && (
                  <span className="changement">
                    {h.ancien && (
                      <>
                        <EtiquetteValeur valeur={h.ancien} />
                        <span className="changement-fleche" aria-label="devient">
                          →
                        </span>
                      </>
                    )}
                    <EtiquetteValeur valeur={h.nouveau} />
                  </span>
                )}
              </td>
              <td>{h.detail ?? ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
