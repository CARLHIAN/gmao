"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

export type Etape = {
  titre: string;
  objectif: string;
  consignes: string[];
  resultat: string;
  lien?: { href: string; texte: string };
};

/* Progression mémorisée dans le navigateur (localStorage), lue via un petit magasin externe. */
const CLE = "gmao_didacticiel";
const abonnes = new Set<() => void>();

function lire(): string {
  try {
    return localStorage.getItem(CLE) ?? "";
  } catch {
    return "";
  }
}

function ecrire(faites: number[]) {
  try {
    localStorage.setItem(CLE, faites.join(","));
  } catch {
    /* navigateur sans stockage : la progression n'est simplement pas gardée */
  }
  abonnes.forEach((f) => f());
}

function abonner(f: () => void) {
  abonnes.add(f);
  window.addEventListener("storage", f);
  return () => {
    abonnes.delete(f);
    window.removeEventListener("storage", f);
  };
}

export function Didacticiel({ etapes }: { etapes: Etape[] }) {
  const brut = useSyncExternalStore(abonner, lire, () => "");
  const faites = brut ? brut.split(",").map(Number) : [];
  const total = etapes.length;
  const nbFaites = faites.filter((i) => i < total).length;
  const prochaine = etapes.findIndex((_, i) => !faites.includes(i));

  function basculer(i: number) {
    ecrire(faites.includes(i) ? faites.filter((x) => x !== i) : [...faites, i].sort((a, b) => a - b));
  }

  return (
    <div className="didacticiel">
      <div className="didacticiel-progression" role="status">
        <div className="didacticiel-progression-texte">
          <strong>
            {nbFaites} / {total}
          </strong>{" "}
          étapes faites
          {nbFaites === total && <> · Bravo, vous avez terminé le didacticiel.</>}
        </div>
        <div className="didacticiel-barre" aria-hidden="true">
          <span style={{ width: `${(nbFaites / total) * 100}%` }} />
        </div>
        {nbFaites > 0 && (
          <button type="button" className="am-btn am-btn-discret" onClick={() => ecrire([])}>
            Recommencer
          </button>
        )}
      </div>

      <ol className="didacticiel-etapes">
        {etapes.map((e, i) => {
          const faite = faites.includes(i);
          const classe = `didacticiel-etape${faite ? " didacticiel-etape-faite" : ""}${i === prochaine ? " didacticiel-etape-courante" : ""}`;
          return (
            <li key={e.titre} className={classe}>
              <div className="didacticiel-numero" aria-hidden="true">
                {faite ? "✓" : i + 1}
              </div>
              <div className="didacticiel-corps">
                <h2 className="didacticiel-titre">
                  <span className="sr-only">Étape {i + 1} : </span>
                  {e.titre}
                </h2>
                <p className="didacticiel-objectif">{e.objectif}</p>
                <ol className="didacticiel-consignes">
                  {e.consignes.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ol>
                <p className="didacticiel-resultat">
                  <strong>Ce que vous devez voir :</strong> {e.resultat}
                </p>
                <div className="didacticiel-pied">
                  {e.lien && (
                    <Link href={e.lien.href} target="_blank" className="am-btn am-btn-secondaire">
                      {e.lien.texte} ↗
                    </Link>
                  )}
                  <label className="didacticiel-case">
                    <input type="checkbox" checked={faite} onChange={() => basculer(i)} />
                    Étape faite
                  </label>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
