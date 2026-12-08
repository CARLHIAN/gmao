import { LIBELLES_ETAT, TON_ETAT, type Etat } from "@/lib/referentiels";

/** Étiquette de la charte (composant Etiquette) : DIN haut de casse, tons neutre, bleu ou orange (texte noir). */
export function Etiquette({ ton = "neutre", children }: { ton?: "neutre" | "bleu" | "orange"; children: React.ReactNode }) {
  return <span className={`am-etiquette am-etiquette-${ton}`}>{children}</span>;
}

export function EtiquetteEtat({ etat }: { etat: Etat }) {
  return <Etiquette ton={TON_ETAT[etat]}>{LIBELLES_ETAT[etat]}</Etiquette>;
}
