import type { LigneEquipement } from "@/lib/donnees";
import { formatDate } from "@/lib/metier/calculs";

/** Texte court de la situation de prêt d'un équipement, pour les listes. */
export function TextePret({ pret }: { pret: LigneEquipement["pret"] }) {
  if (!pret) return <span className="texte-discret">—</span>;
  return (
    <span className={pret.etat.enRetard ? "texte-alerte" : undefined}>
      Prêté à {pret.destination} jusqu&apos;au {formatDate(pret.retour_prevu)}
      {pret.etat.enRetard && <> · en retard de {pret.etat.jours} j</>}
    </span>
  );
}

/** Date de prochaine maintenance, signalée si la maintenance est dépassée. */
export function TexteMaintenance({ eq }: { eq: Pick<LigneEquipement, "prochaine_maintenance" | "maintenance"> }) {
  if (eq.maintenance.depassee) {
    return <span className="texte-alerte">Dépassée depuis le {formatDate(eq.maintenance.depuis)}</span>;
  }
  return <>{formatDate(eq.prochaine_maintenance)}</>;
}
