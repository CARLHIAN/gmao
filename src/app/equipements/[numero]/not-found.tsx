import Link from "next/link";

export default function FicheIntrouvable() {
  return (
    <div className="encadre-info">
      <h2 className="section-titre">Équipement introuvable</h2>
      <p>Aucun équipement ne porte ce numéro d&apos;inventaire. Vérifiez le numéro, ou retrouvez l&apos;équipement dans la liste.</p>
      <p>
        <Link href="/equipements">Retour à la liste des équipements</Link>
      </p>
    </div>
  );
}
