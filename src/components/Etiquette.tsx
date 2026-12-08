import { LIBELLES_ETAT, TON_ETAT, type Etat } from "@/lib/referentiels";

/** Étiquette de la charte : DIN haut de casse, tons neutre, bleu, bleu-contour (fond blanc, filet bleu) ou orange (texte noir). */
export type TonEtiquette = "neutre" | "bleu" | "bleu-contour" | "orange";

export function Etiquette({
  ton = "neutre",
  className,
  children,
}: {
  ton?: TonEtiquette;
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

/** Valeur d'un changement d'historique : un état devient son étiquette d'état, un code d'établissement une étiquette neutre. */
export function EtiquetteValeur({ valeur }: { valeur: string | null }) {
  if (!valeur) return <span className="valeur-vide">—</span>;
  if (valeur in LIBELLES_ETAT) return <EtiquetteEtat etat={valeur as Etat} />;
  return <Etiquette className="etiquette-etat">{valeur}</Etiquette>;
}
