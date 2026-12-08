/** Pictogrammes du menu de gauche (trait, 20 px, couleur du texte). Affichés seulement dans le nouveau visuel. */
const TRACES: Record<string, React.ReactNode> = {
  tableau: (
    <>
      <rect x="3" y="3" width="7" height="9" />
      <rect x="14" y="3" width="7" height="5" />
      <rect x="14" y="12" width="7" height="9" />
      <rect x="3" y="16" width="7" height="5" />
    </>
  ),
  equipements: (
    <>
      <rect x="3" y="4" width="18" height="13" />
      <path d="M8 21h8M12 17v4M7 11h3l2-3 2 5 1-2h2" />
    </>
  ),
  maintenances: (
    <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z" />
  ),
  aide: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.5" />
    </>
  ),
  didacticiel: (
    <>
      <path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z" />
    </>
  ),
};

export function NavIcone({ nom }: { nom: keyof typeof TRACES }) {
  return (
    <svg
      className="nav-icone"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {TRACES[nom]}
    </svg>
  );
}
