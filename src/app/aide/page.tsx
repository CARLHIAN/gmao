import type { Metadata } from "next";
import Link from "next/link";
import { Etiquette, EtiquetteEtat } from "@/components/Etiquette";
import { TitrePage } from "@/components/TitrePage";

export const metadata: Metadata = { title: "Aide · GMAO · Almaviva Santé" };

const SOMMAIRE = [
  ["demarrer", "Démarrer"],
  ["ecrans", "Les écrans"],
  ["etiquettes", "Lire les étiquettes"],
  ["actions", "Les actions sur une fiche"],
  ["droits", "Qui peut faire quoi"],
  ["refus", "Comprendre un refus"],
  ["assistant", "L'assistant Claude (MCP)"],
  ["questions", "Questions fréquentes"],
] as const;

/** Page d'aide : référence de l'application, à lire dans l'ordre ou par le sommaire. Contenu statique. */
export default function Aide() {
  return (
    <>
      <TitrePage titre="Aide" sousTitre="Tout ce qu'il faut savoir pour utiliser la GMAO du Grand atelier Logimed" />

      <div className="aide-encart">
        <p>
          <strong>Première visite ?</strong> Suivez le <Link href="/aide/didacticiel">didacticiel pas à pas</Link> : dix
          étapes d&apos;environ une minute chacune, sur de vrais équipements de démonstration.
        </p>
      </div>

      <div className="aide">
        <nav className="aide-sommaire" aria-label="Sommaire de l'aide">
          <p className="aide-sommaire-titre">Sommaire</p>
          <ol>
            {SOMMAIRE.map(([id, titre]) => (
              <li key={id}>
                <a href={`#${id}`}>{titre}</a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="aide-texte">
          <section id="demarrer" className="aide-section">
            <h2>Démarrer</h2>
            <p>
              La GMAO suit les équipements biomédicaux des quatre établissements (HPMB, HPMV, HPVY, CLNP) : leur état, leurs
              maintenances et leurs prêts d&apos;un site à l&apos;autre. Toutes les données sont fictives.
            </p>
            <ol>
              <li>
                <strong>Choisissez qui vous êtes</strong> dans la liste « Vous êtes », en haut à droite. Il n&apos;y a pas de
                mot de passe : le choix décide des actions proposées (voir <a href="#droits">Qui peut faire quoi</a>).
              </li>
              <li>
                <strong>Choisissez le visuel</strong> avec l&apos;interrupteur juste en dessous : « Classique » ou
                « Nouveau ». Le choix est mémorisé dans votre navigateur et s&apos;applique à toutes les pages.
              </li>
              <li>
                <strong>Naviguez</strong> avec la barre bleue de gauche : Tableau de bord, Équipements, Maintenances, Aide.
              </li>
            </ol>
          </section>

          <section id="ecrans" className="aide-section">
            <h2>Les écrans</h2>
            <dl className="aide-definitions">
              <div>
                <dt>
                  <Link href="/">Tableau de bord</Link>
                </dt>
                <dd>
                  Trois alertes pour tout le groupe (maintenances en retard, maintenances dans les 15 jours, prêts en retard)
                  et une carte par établissement favori. Cliquez sur une alerte pour ouvrir la liste correspondante ; cliquez
                  sur l&apos;étoile d&apos;une carte pour ajouter ou retirer l&apos;établissement de vos favoris.
                </dd>
              </div>
              <div>
                <dt>
                  <Link href="/equipements">Équipements</Link>
                </dt>
                <dd>
                  La liste du parc, groupée par établissement. Filtrez par type, établissement et état, ou cherchez un
                  libellé, une marque, un modèle, un numéro de série ou d&apos;inventaire, puis cliquez sur « Filtrer ». Les
                  équipements réformés sont masqués, sauf si vous cochez « Inclure les réformés ». Les filtres restent dans
                  l&apos;adresse de la page : vous pouvez la copier pour la partager.
                </dd>
              </div>
              <div>
                <dt>Fiche équipement</dt>
                <dd>
                  S&apos;ouvre en cliquant sur un numéro d&apos;inventaire. En haut : l&apos;identité de l&apos;équipement et un
                  bandeau rouge si une maintenance ou un prêt est en retard. Au milieu : les actions possibles. En bas, quatre
                  onglets : Général, Maintenances, Prêts et Historique (qui a fait quoi, et quand).
                </dd>
              </div>
              <div>
                <dt>
                  <Link href="/maintenances">Maintenances</Link>
                </dt>
                <dd>
                  Trois tableaux : en retard, en cours, et à venir (15 jours par défaut, réglable). Filtrable par
                  établissement.
                </dd>
              </div>
            </dl>
          </section>

          <section id="etiquettes" className="aide-section">
            <h2>Lire les étiquettes</h2>
            <p>Le code couleur est le même partout : orange signale ce qu&apos;il faut traiter, bleu ce qui est en ordre.</p>
            <table className="tableau aide-tableau">
              <thead>
                <tr>
                  <th scope="col">Étiquette</th>
                  <th scope="col">Signification</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <EtiquetteEtat etat="actif" />
                  </td>
                  <td>En service, utilisable.</td>
                </tr>
                <tr>
                  <td>
                    <EtiquetteEtat etat="en_stock" />
                  </td>
                  <td>En réserve, disponible, prêtable.</td>
                </tr>
                <tr>
                  <td>
                    <EtiquetteEtat etat="en_panne" />
                  </td>
                  <td>Inutilisable, à réparer. Ne se prête pas.</td>
                </tr>
                <tr>
                  <td>
                    <EtiquetteEtat etat="en_maintenance" />
                  </td>
                  <td>Une maintenance est en cours. On en sort en clôturant la maintenance.</td>
                </tr>
                <tr>
                  <td>
                    <EtiquetteEtat etat="reforme" />
                  </td>
                  <td>Sorti du parc, définitivement. Masqué par défaut dans la liste.</td>
                </tr>
                <tr>
                  <td>
                    <Etiquette ton="orange" className="etiquette-etat">
                      À faire
                    </Etiquette>{" "}
                    <Etiquette ton="bleu-contour" className="etiquette-etat">
                      En cours
                    </Etiquette>{" "}
                    <Etiquette ton="bleu" className="etiquette-etat">
                      Faite
                    </Etiquette>
                  </td>
                  <td>Statut d&apos;une maintenance (onglet Maintenances de la fiche).</td>
                </tr>
                <tr>
                  <td>
                    <Etiquette ton="bleu" className="etiquette-etat">
                      Conforme
                    </Etiquette>{" "}
                    <Etiquette ton="orange" className="etiquette-etat">
                      Non conforme
                    </Etiquette>
                  </td>
                  <td>Résultat d&apos;une maintenance terminée.</td>
                </tr>
              </tbody>
            </table>
            <p>Une date de maintenance en rouge est dépassée.</p>
          </section>

          <section id="actions" className="aide-section">
            <h2>Les actions sur une fiche</h2>
            <p>
              Chaque action est un bloc à déplier : cliquez sur son titre, remplissez le formulaire, validez. Seules les
              actions possibles pour l&apos;équipement et pour votre rôle sont affichées.
            </p>
            <dl className="aide-definitions">
              <div>
                <dt>Prêter</dt>
                <dd>
                  Envoie l&apos;équipement à un autre établissement jusqu&apos;à une date de retour (obligatoire, après
                  aujourd&apos;hui). Il reste rattaché à son établissement d&apos;origine.
                </dd>
              </div>
              <div>
                <dt>Enregistrer le retour</dt>
                <dd>Clôt le prêt en cours : l&apos;équipement est de nouveau disponible.</dd>
              </div>
              <div>
                <dt>Nouvelle maintenance</dt>
                <dd>Planifie une maintenance (contrôle qualité, préventive ou curative) pour aujourd&apos;hui ou plus tard.</dd>
              </div>
              <div>
                <dt>Démarrer</dt>
                <dd>Lance une maintenance planifiée : l&apos;équipement passe « En maintenance ».</dd>
              </div>
              <div>
                <dt>Clore</dt>
                <dd>
                  Termine la maintenance en cours. Conforme : l&apos;équipement redevient actif et, pour une maintenance
                  périodique, sa prochaine échéance est recalculée. Non conforme : il passe en panne.
                </dd>
              </div>
              <div>
                <dt>Changer l&apos;état</dt>
                <dd>Déclare une panne, une remise en service ou une réforme. Un commentaire est conseillé.</dd>
              </div>
              <div>
                <dt>Transférer</dt>
                <dd>
                  Change l&apos;établissement de rattachement, définitivement. Le numéro d&apos;inventaire ne change pas.
                </dd>
              </div>
              <div>
                <dt>Remettre en stock</dt>
                <dd>Passe un équipement actif, non prêté, en réserve.</dd>
              </div>
            </dl>
            <p>Chaque action réussie s&apos;inscrit dans l&apos;onglet Historique, avec votre nom, la date et l&apos;heure.</p>
          </section>

          <section id="droits" className="aide-section">
            <h2>Qui peut faire quoi</h2>
            <table className="tableau aide-tableau">
              <thead>
                <tr>
                  <th scope="col">Action</th>
                  <th scope="col">Coordination</th>
                  <th scope="col">Biomédical</th>
                  <th scope="col">Responsable de bloc</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Changer l&apos;état (panne, remise en service)</td>
                  <td>Oui</td>
                  <td>Oui</td>
                  <td>Oui, pour son établissement</td>
                </tr>
                <tr>
                  <td>Maintenances (planifier, démarrer, clore)</td>
                  <td>Oui</td>
                  <td>Oui</td>
                  <td>Non</td>
                </tr>
                <tr>
                  <td>Prêt et retour</td>
                  <td>Oui</td>
                  <td>Oui</td>
                  <td>Non</td>
                </tr>
                <tr>
                  <td>Remise en stock, réforme</td>
                  <td>Oui</td>
                  <td>Oui</td>
                  <td>Non</td>
                </tr>
                <tr>
                  <td>Transfert</td>
                  <td>Oui</td>
                  <td>Non</td>
                  <td>Non</td>
                </tr>
              </tbody>
            </table>
            <p>
              Utilisateurs de démonstration : Claire MOREAU (coordination), Julien FABRE (biomédical), Sophie LAMBERT
              (responsable de bloc à HPMB). L&apos;assistant Claude a les droits de la coordination.
            </p>
          </section>

          <section id="refus" className="aide-section">
            <h2>Comprendre un refus</h2>
            <p>
              Quand une action n&apos;est pas permise, l&apos;application la refuse avec un message rouge qui donne le code
              de la règle et la raison, par exemple : « Refusé (R1) : HPMB-0103 est en panne depuis le 02/12/2026. »
            </p>
            <table className="tableau aide-tableau">
              <thead>
                <tr>
                  <th scope="col">Code</th>
                  <th scope="col">La règle</th>
                  <th scope="col">Que faire</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>R1</td>
                  <td>On ne prête qu&apos;un équipement actif ou en stock, à jour de maintenance.</td>
                  <td>Réparer, terminer la maintenance, ou choisir un autre équipement.</td>
                </tr>
                <tr>
                  <td>R2</td>
                  <td>Un seul prêt à la fois.</td>
                  <td>Enregistrer d&apos;abord le retour du prêt en cours.</td>
                </tr>
                <tr>
                  <td>R5</td>
                  <td>Pas de prêt à son propre établissement.</td>
                  <td>Choisir un autre établissement.</td>
                </tr>
                <tr>
                  <td>R6</td>
                  <td>Pas de transfert d&apos;un équipement prêté ou réformé.</td>
                  <td>Enregistrer d&apos;abord son retour.</td>
                </tr>
                <tr>
                  <td>R7</td>
                  <td>La date de retour est obligatoire et après aujourd&apos;hui.</td>
                  <td>Corriger la date.</td>
                </tr>
                <tr>
                  <td>R8</td>
                  <td>L&apos;action n&apos;est pas permise à votre rôle.</td>
                  <td>Demander à la coordination ou au biomédical.</td>
                </tr>
                <tr>
                  <td>R9</td>
                  <td>
                    Cycle de maintenance : une seule en cours, pas dans le passé, pas sur un équipement prêté ou réformé.
                  </td>
                  <td>Lire la raison donnée : retour du prêt, date, maintenance déjà en cours.</td>
                </tr>
                <tr>
                  <td>R11</td>
                  <td>Seul un équipement actif et non prêté se remet en stock.</td>
                  <td>Remettre en service ou enregistrer le retour d&apos;abord.</td>
                </tr>
              </tbody>
            </table>
          </section>

          <section id="assistant" className="aide-section">
            <h2>L&apos;assistant Claude (MCP)</h2>
            <p>
              Claude peut consulter le parc et prêter un équipement en langage courant, via trois outils de
              l&apos;application : liste des équipements, prêt, maintenances à venir. Il passe par les mêmes règles que
              vous : s&apos;il demande un prêt interdit, l&apos;application le refuse et il vous cite la raison. Ses actions
              apparaissent dans l&apos;historique sous le nom « Claude (MCP) ».
            </p>
            <p>Exemples de questions :</p>
            <ul>
              <li>« Combien d&apos;endoscopes sont en panne, par établissement ? »</li>
              <li>« Quelles maintenances sont à faire à Beauregard dans les 15 prochains jours ? »</li>
              <li>« Prête un endoscope disponible de Beauregard au bloc du Val d&apos;Yerres jusqu&apos;à vendredi. »</li>
            </ul>
          </section>

          <section id="questions" className="aide-section">
            <h2>Questions fréquentes</h2>
            <dl className="aide-definitions">
              <div>
                <dt>Je ne vois pas le bouton « Prêter ».</dt>
                <dd>
                  Votre rôle ne le permet pas (responsable de bloc), ou l&apos;équipement est déjà prêté : l&apos;action
                  proposée est alors « Enregistrer le retour ».
                </dd>
              </div>
              <div>
                <dt>Comment sortir un équipement de l&apos;état « En maintenance » ?</dt>
                <dd>En clôturant sa maintenance en cours : il n&apos;y a pas de changement d&apos;état manuel depuis cet état.</dd>
              </div>
              <div>
                <dt>Un équipement prêté change-t-il d&apos;établissement ?</dt>
                <dd>Non. Seul le transfert change l&apos;établissement de rattachement.</dd>
              </div>
              <div>
                <dt>Je me suis trompé, puis-je annuler ?</dt>
                <dd>
                  Il n&apos;y a pas d&apos;annulation : faites l&apos;action inverse (par exemple remettre en service après
                  une panne déclarée par erreur). Les deux actions restent dans l&apos;historique.
                </dd>
              </div>
              <div>
                <dt>Les données sont-elles réelles ?</dt>
                <dd>Non, elles sont 100 % fictives et peuvent être réinitialisées à tout moment.</dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </>
  );
}
