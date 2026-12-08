import { LIBELLES_ETAT, TON_ETAT, type Etat } from "@/lib/referentiels";

/** Étiquette de la charte (composant Etiquette) : DIN haut de casse, tons neutre, bleu ou orange (texte noir). */
export function Etiquette({
  ton = "neutre",
  className,
  children,
}: {
  ton?: "neutre" | "bleu" | "orange";
  className?: string;
  children: React.ReactNode;
}) {
  return <span className={`am-etiquette am-etiquette-${ton}${className ? ` ${className}` : ""}`}>{children}</span>;
}

/** Étiquette d'état. Classe « etiquette-etat » : largeur commune à tous les états dans le nouveau visuel. */
export function EtiquetteEtat({ etat }: { etat: Etat }) {
  return (
    <Etiquette ton={TON_ETAT[etat]} className="etiquette-etat">
      {LIBELLES_ETAT[etat]}
    </Etiquette>
  );
}
