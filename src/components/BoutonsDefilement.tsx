"use client";

/** Défilement doux, sauf si l'utilisateur a demandé moins d'animations. */
function defiler(haut: number) {
  const doux = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: haut, behavior: doux ? "smooth" : "auto" });
}

function Fleche({ vers }: { vers: "haut" | "bas" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {vers === "haut" ? <path d="M12 19V5M5 12l7-7 7 7" /> : <path d="M12 5v14M5 12l7 7 7-7" />}
    </svg>
  );
}

/** Boutons flottants en bas à droite : aller tout en haut ou tout en bas de la page. */
export function BoutonsDefilement() {
  return (
    <div className="boutons-defilement" role="group" aria-label="Défilement de la page">
      <button type="button" className="bouton-defilement" onClick={() => defiler(0)} title="Haut de la page">
        <Fleche vers="haut" />
        <span>Haut</span>
      </button>
      <button
        type="button"
        className="bouton-defilement"
        onClick={() => defiler(document.documentElement.scrollHeight)}
        title="Bas de la page"
      >
        <Fleche vers="bas" />
        <span>Bas</span>
      </button>
    </div>
  );
}
