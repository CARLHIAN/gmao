"use client";

import { createContext, useContext, useState, useTransition } from "react";
import {
  actionChangerEtat,
  actionPreter,
  actionRemettreEnStock,
  actionRetour,
  actionTransferer,
  type EtatFormulaire,
} from "@/app/equipements/[numero]/actions";
import type { Resultat } from "@/lib/metier/operations";
import { LIBELLES_ETAT, type Etat } from "@/lib/referentiels";

type Etab = { code: string; nom: string };

export type ProprietesPanneau = {
  numero: string;
  etat: Etat;
  etablissement: string;
  pretOuvert: { destination: string } | null;
  etablissements: Etab[];
  transitions: Etat[];
  demain: string;
};

/**
 * Actions sur un équipement. Les formulaires proposés dépendent de la situation (pas de « retour »
 * sans prêt en cours), mais jamais du rôle ni des règles : c'est le serveur qui décide et qui
 * explique un refus, exactement comme il le fera pour Claude via le serveur MCP.
 */
/** Dernière action réussie, affichée au niveau du panneau : le bloc qui l'a déclenchée peut disparaître (ex. « Prêter »). */
const SignalerSucces = createContext<(message: string) => void>(() => {});

export function PanneauActions(p: ProprietesPanneau) {
  const autres = p.etablissements.filter((e) => e.code !== p.etablissement);
  const [succes, setSucces] = useState<string | null>(null);
  return (
    <SignalerSucces.Provider value={setSucces}>
    <section className="panneau-actions" aria-labelledby="titre-actions">
      <h2 id="titre-actions" className="section-titre">
        Actions
      </h2>
      {succes && (
        <p role="status" className="resultat resultat-ok resultat-panneau">
          {succes}
        </p>
      )}
      <div className="actions-liste">
        {p.pretOuvert ? (
          <BlocAction titre={`Enregistrer le retour (prêté à ${p.pretOuvert.destination})`} action={actionRetour} numero={p.numero}>
            <p className="texte-discret">Le retour est daté d&apos;aujourd&apos;hui et clôt le prêt.</p>
            <BoutonEnvoi libelle="Enregistrer le retour" />
          </BlocAction>
        ) : (
          <BlocAction titre="Prêter" action={actionPreter} numero={p.numero}>
            <Choix id="pret-destination" nom="destination" libelle="Établissement emprunteur" options={autres} />
            <div className="am-champ">
              <label className="am-champ-label" htmlFor="pret-retour">
                Retour prévu le
              </label>
              <input id="pret-retour" name="retour_prevu" type="date" min={p.demain} required className="am-champ-input" />
            </div>
            <div className="am-champ">
              <label className="am-champ-label" htmlFor="pret-service">
                Service emprunteur (facultatif)
              </label>
              <input id="pret-service" name="service" type="text" className="am-champ-input" maxLength={80} />
            </div>
            <BoutonEnvoi libelle="Prêter" principal />
          </BlocAction>
        )}

        {/* key : le formulaire repart de zéro quand l'état change (sinon le choix précédent glisse sur une autre option). */}
        <BlocAction key={`etat-${p.etat}`} titre="Changer l'état" action={actionChangerEtat} numero={p.numero}>
          {p.transitions.length === 0 ? (
            <p className="texte-discret">
              {p.etat === "en_maintenance"
                ? "L'équipement sortira de maintenance à la clôture de sa maintenance."
                : "Un équipement réformé ne change plus d'état."}
            </p>
          ) : (
            <>
              <div className="am-champ">
                <label className="am-champ-label" htmlFor="etat-nouvel">
                  Nouvel état
                </label>
                <select id="etat-nouvel" name="etat" className="am-champ-input" required defaultValue="">
                  <option value="" disabled>
                    Choisir…
                  </option>
                  {p.transitions.map((e) => (
                    <option key={e} value={e}>
                      {LIBELLES_ETAT[e]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="am-champ">
                <label className="am-champ-label" htmlFor="etat-commentaire">
                  Commentaire (facultatif)
                </label>
                <input id="etat-commentaire" name="commentaire" type="text" className="am-champ-input" maxLength={200} />
              </div>
              <BoutonEnvoi libelle="Changer l'état" />
            </>
          )}
        </BlocAction>

        <BlocAction key={`transfert-${p.etablissement}`} titre="Transférer" action={actionTransferer} numero={p.numero}>
          <p className="texte-discret">Définitif : l&apos;établissement de rattachement change, le numéro d&apos;inventaire reste.</p>
          <Choix id="transfert-destination" nom="destination" libelle="Nouvel établissement" options={autres} />
          <BoutonEnvoi libelle="Transférer" />
        </BlocAction>

        {p.etat === "actif" && !p.pretOuvert && (
          <BlocAction titre="Remettre en stock" action={actionRemettreEnStock} numero={p.numero}>
            <p className="texte-discret">L&apos;équipement passe « En stock », disponible pour un prêt.</p>
            <BoutonEnvoi libelle="Remettre en stock" />
          </BlocAction>
        )}
      </div>
    </section>
    </SignalerSucces.Provider>
  );
}

function BlocAction({
  titre,
  action,
  numero,
  children,
}: {
  titre: string;
  action: (etat: EtatFormulaire, f: FormData) => Promise<Resultat>;
  numero: string;
  children: React.ReactNode;
}) {
  const [refus, setRefus] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();
  const signaler = useContext(SignalerSucces);
  return (
    <details className="bloc-action">
      <summary>{titre}</summary>
      <form
        className="bloc-action-form"
        aria-busy={enCours}
        onSubmit={(e) => {
          // Soumission sans réinitialiser le formulaire : après un refus, la saisie reste à corriger.
          // Un succès est remonté au panneau tout de suite : ce bloc peut disparaître juste après.
          e.preventDefault();
          const donnees = new FormData(e.currentTarget);
          demarrer(async () => {
            const r = await action(null, donnees);
            if (r.ok) {
              setRefus(null);
              signaler(r.message);
            } else {
              setRefus(r.message);
            }
          });
        }}
      >
        <input type="hidden" name="numero" value={numero} />
        <fieldset disabled={enCours}>{children}</fieldset>
        {refus && (
          <p role="alert" className="resultat resultat-refus">
            {refus}
          </p>
        )}
      </form>
    </details>
  );
}

function Choix({ id, nom, libelle, options }: { id: string; nom: string; libelle: string; options: Etab[] }) {
  return (
    <div className="am-champ">
      <label className="am-champ-label" htmlFor={id}>
        {libelle}
      </label>
      <select id={id} name={nom} className="am-champ-input" required defaultValue="">
        <option value="" disabled>
          Choisir…
        </option>
        {options.map((e) => (
          <option key={e.code} value={e.code}>
            {e.code} · {e.nom}
          </option>
        ))}
      </select>
    </div>
  );
}

function BoutonEnvoi({ libelle, principal = false }: { libelle: string; principal?: boolean }) {
  return (
    <button type="submit" className={`am-btn ${principal ? "am-btn-principal" : "am-btn-secondaire"}`}>
      {libelle}
    </button>
  );
}
