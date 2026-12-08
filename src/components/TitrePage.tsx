/** Titre de page à la manière du composant TitrePage de la charte : filet vertical, titre en haut de casse, sous-titre. */
export function TitrePage({ titre, sousTitre }: { titre: string; sousTitre?: string }) {
  return (
    <div className="titre-page-bloc">
      <span className="titre-page-filet" aria-hidden="true" />
      <div>
        <h1 className="titre-page">{titre}</h1>
        {sousTitre && <p className="sous-titre-page">{sousTitre}</p>}
      </div>
    </div>
  );
}
