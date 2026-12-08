"use client";

import { useRef } from "react";
import { choisirUtilisateur } from "@/app/actions";

type Option = { id: string; libelle: string };

export function SelecteurUtilisateur({ options, courant }: { options: Option[]; courant: string }) {
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action={choisirUtilisateur} className="selecteur-utilisateur">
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
    </form>
  );
}
