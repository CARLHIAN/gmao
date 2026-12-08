import type { Metadata } from "next";
import Link from "next/link";
import { TitrePage } from "@/components/TitrePage";
import { Didacticiel, type Etape } from "./Didacticiel";

export const metadata: Metadata = { title: "Didacticiel · GMAO · Almaviva Santé" };

/**
 * Les étapes du didacticiel. Elles s'appuient sur des équipements de démonstration choisis pour ne pas gêner
 * le scénario de démo (HPMB-0108 et l'assistant restent intacts).
 */
const ETAPES: Etape[] = [
  {
    titre: "Choisir qui vous êtes",
    objectif: "Comprendre que le rôle décide des actions proposées.",
    consignes: [
      "En haut à droite, dans « Vous êtes », choisissez Julien FABRE · Biomédical.",
      "Juste en dessous, l'interrupteur « Visuel » passe de Classique à Nouveau : essayez les deux, gardez celui que vous préférez.",
    ],
    resultat: "Le nom choisi reste affiché sur toutes les pages.",
  },
  {
    titre: "Lire le tableau de bord",
    objectif: "Repérer en un coup d'œil ce qui demande une action.",
    lien: { href: "/", texte: "Ouvrir le tableau de bord" },
    consignes: [
      "Lisez les trois alertes du groupe : maintenances en retard, maintenances dans les 15 jours, prêts en retard.",
      "Cliquez sur l'alerte « Maintenances en retard » : la liste filtrée s'ouvre.",
      "Revenez au tableau de bord et cliquez sur l'étoile d'une carte d'établissement pour l'ajouter ou la retirer de vos favoris.",
    ],
    resultat: "Les cartes affichées correspondent à vos établissements favoris.",
  },
  {
    titre: "Trouver un équipement",
    objectif: "Utiliser la recherche et les filtres de la liste.",
    lien: { href: "/equipements", texte: "Ouvrir la liste des équipements" },
    consignes: [
      "Tapez « Bronchoscope » dans Rechercher, puis cliquez sur Filtrer.",
      "Cliquez sur Réinitialiser, puis choisissez État : En panne et Filtrer.",
      "Repérez les dates en rouge dans la colonne Prochaine maintenance : elles sont dépassées.",
    ],
    resultat: "La liste se réduit aux équipements en panne, groupés par établissement.",
  },
  {
    titre: "Lire une fiche",
    objectif: "Trouver l'identité, la situation et l'historique d'un équipement.",
    lien: { href: "/equipements/HPMB-0105", texte: "Ouvrir la fiche HPMB-0105" },
    consignes: [
      "Lisez l'onglet Général : identification, rattachement, situation, maintenance.",
      "Ouvrez les onglets Maintenances, Prêts et Historique.",
      "Regardez la zone Actions : ce sont les actions permises à Julien FABRE pour cet équipement.",
    ],
    resultat: "Vous savez où trouver chaque information.",
  },
  {
    titre: "Prêter un équipement",
    objectif: "Enregistrer un prêt vers un autre établissement.",
    lien: { href: "/equipements/HPMB-0105", texte: "Ouvrir la fiche HPMB-0105" },
    consignes: [
      "Dépliez l'action Prêter.",
      "Choisissez l'établissement HPVY, une date de retour dans quelques jours et le service « Plateau endoscopie ».",
      "Validez.",
    ],
    resultat:
      "Un message confirme le prêt, l'action devient « Enregistrer le retour (prêté à HPVY) » et l'onglet Prêts compte un prêt de plus.",
  },
  {
    titre: "Voir un refus",
    objectif: "Comprendre comment l'application protège les règles.",
    lien: { href: "/equipements/HPMB-0103", texte: "Ouvrir la fiche HPMB-0103" },
    consignes: [
      "Cet endoscope est en panne. Dépliez Prêter, choisissez HPVY et une date de retour dans quelques jours, puis validez.",
      "Lisez le message rouge : il donne le code de la règle (R1) et la raison.",
      "Retournez sur HPMB-0105 : Prêter n'est plus proposé, puisqu'il est déjà prêté (un seul prêt à la fois, règle R2).",
    ],
    resultat: "Vous savez lire un refus et trouver la règle correspondante dans l'aide.",
  },
  {
    titre: "Enregistrer le retour",
    objectif: "Clore un prêt.",
    lien: { href: "/equipements/HPMB-0105", texte: "Ouvrir la fiche HPMB-0105" },
    consignes: ["Dépliez « Enregistrer le retour (prêté à HPVY) » et validez."],
    resultat: "L'action Prêter est de nouveau proposée ; l'onglet Prêts affiche la date de retour réelle.",
  },
  {
    titre: "Mener une maintenance de bout en bout",
    objectif: "Démarrer puis clore une maintenance, et voir l'effet sur l'état.",
    lien: { href: "/equipements/HPMB-0112", texte: "Ouvrir la fiche HPMB-0112" },
    consignes: [
      "Ce moniteur a une maintenance préventive en retard (bandeau rouge).",
      "Dépliez « Démarrer : Préventive prévue le … » et validez : l'équipement passe En maintenance.",
      "Dépliez « Clore : Préventive en cours », choisissez Conforme, ajoutez un commentaire et validez.",
    ],
    resultat:
      "L'équipement redevient Actif, le bandeau disparaît et la prochaine maintenance est recalculée : aujourd'hui + 365 jours.",
  },
  {
    titre: "Retrouver ce qui s'est passé",
    objectif: "Utiliser l'historique comme journal de bord.",
    lien: { href: "/equipements/HPMB-0112", texte: "Ouvrir la fiche HPMB-0112" },
    consignes: ["Ouvrez l'onglet Historique."],
    resultat:
      "Chaque étape apparaît avec Julien FABRE, la date et l'heure, et le changement d'état : Actif → En maintenance → Actif.",
  },
  {
    titre: "Changer de rôle",
    objectif: "Voir ce qu'un responsable de bloc peut faire.",
    lien: { href: "/equipements/HPMB-0105", texte: "Ouvrir la fiche HPMB-0105" },
    consignes: [
      "Dans « Vous êtes », choisissez Sophie LAMBERT · Responsable de bloc (elle dépend de HPMB).",
      "Sur la fiche HPMB-0105, seule l'action Changer l'état reste proposée.",
      "Ouvrez une fiche d'un autre établissement, par exemple HPVY-0205 : aucune action.",
      "Pour finir, revenez à Julien FABRE ou Claire MOREAU.",
    ],
    resultat: "Vous avez fait le tour : l'aide reste disponible dans la barre de gauche.",
  },
];

export default function PageDidacticiel() {
  return (
    <>
      <TitrePage titre="Didacticiel" sousTitre="Dix étapes pour prendre en main la GMAO, sur des équipements de démonstration" />
      <div className="aide-encart">
        <p>
          Gardez cette page ouverte dans un onglet et faites chaque étape dans un autre. Cochez « Étape faite » au fur et à
          mesure : votre progression est mémorisée dans ce navigateur. Les étapes modifient les données de démonstration ;
          elles sont réinitialisées à chaque rechargement du jeu de données. Besoin d&apos;un détail ? Consultez{" "}
          <Link href="/aide">l&apos;aide</Link>.
        </p>
      </div>
      <Didacticiel etapes={ETAPES} />
    </>
  );
}
