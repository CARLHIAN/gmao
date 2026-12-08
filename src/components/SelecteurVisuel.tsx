"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { COOKIE_VISUEL, type Visuel } from "@/lib/visuel-commun";

/** Pose le visuel sur <html> (styles immédiats) et le garde un an dans un cookie. */
function appliquerVisuel(v: Visuel) {
  document.documentElement.dataset.visuel = v;
  document.cookie = `${COOKIE_VISUEL}=${v}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
}

/**
 * Interrupteur « Classique / Nouveau ». Le choix est gardé un an dans un cookie et s'applique à toutes les pages :
 * immédiatement pour les styles (attribut data-visuel sur <html>), puis côté serveur pour le tableau de bord.
 */
export function SelecteurVisuel({ initial }: { initial: Visuel }) {
  const [visuel, setVisuel] = useState<Visuel>(initial);
  const [, demarrer] = useTransition();
  const router = useRouter();
  const nouveau = visuel === "nouveau";

  function choisir(suivant: Visuel) {
    if (suivant === visuel) return;
    setVisuel(suivant);
    appliquerVisuel(suivant);
    demarrer(() => router.refresh());
  }

  const basculer = () => choisir(nouveau ? "classique" : "nouveau");

  return (
    <>
      {/* Nouveau visuel : contrôle segmenté « Classique | Nouveau » (masqué en classique). */}
      <div className="segments-visuel" role="group" aria-label="Visuel">
        {(["classique", "nouveau"] as const).map((v) => (
          <button
            key={v}
            type="button"
            className={`segment${visuel === v ? " segment-actif" : ""}`}
            aria-pressed={visuel === v}
            onClick={() => choisir(v)}
          >
            {v === "classique" ? "Classique" : "Nouveau"}
          </button>
        ))}
      </div>
      <div className="selecteur-visuel">
        <span className="selecteur-visuel-label" id="libelle-visuel">
          Visuel
        </span>
        <span
          className={`selecteur-visuel-option${nouveau ? "" : " selecteur-visuel-option-active"}`}
          aria-hidden="true"
        >
          Classique
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={nouveau}
          aria-labelledby="libelle-visuel"
          aria-describedby="etat-visuel"
          className="interrupteur"
          onClick={basculer}
        >
          <span className="interrupteur-curseur" />
        </button>
        <span
          className={`selecteur-visuel-option${nouveau ? " selecteur-visuel-option-active" : ""}`}
          aria-hidden="true"
        >
          Nouveau
        </span>
        <span id="etat-visuel" className="sr-only">
          {nouveau ? "Nouveau visuel" : "Visuel classique"}
        </span>
      </div>
    </>
  );
}
