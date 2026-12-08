"use client";

import { useRef } from "react";
import { choisirUtilisateur } from "@/app/actions";

type Option = { id: string; libelle: string; nom: string; role: string };

/** Initiales d'un nom affiché : « Claire MOREAU » → « CM ». */
function initiales(nom: string): string {
  return nom
    .split(/[\s-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((m) => m[0]!.toUpperCase())
    .join("");
}

/**
 * Sélecteur d'utilisateur fictif. Visuel classique : libellé et liste. Nouveau visuel : carte avec pastille d'initiales
 * et rôle sous la liste (la pastille et le rôle sont masqués en classique).
 */
export function SelecteurUtilisateur({
  options,
  courant,
}: {
  options: Option[];
  courant: string;
}) {
  const form = useRef<HTMLFormElement>(null);
  const actuel = options.find((o) => o.id === courant);
  return (
    <form
      ref={form}
      action={choisirUtilisateur}
      className="selecteur-utilisateur"
    >
      {actuel && (
        <span className="avatar" aria-hidden="true">
          {initiales(actuel.nom)}
        </span>
      )}
      <div className="selecteur-utilisateur-champ">
        <label htmlFor="utilisateur" className="selecteur-utilisateur-label">
          Vous êtes
        </label>
        <select
          id="utilisateur"
          name="id"
          defaultValue={courant}
          className="am-champ-input"
          onChange={() => form.current?.requestSubmit()}
        >
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.libelle}
            </option>
          ))}
        </select>
      </div>
    </form>
  );
}
