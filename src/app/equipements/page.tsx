import Link from "next/link";
import { Fragment, Suspense } from "react";
import { TextePret, TexteMaintenance } from "@/components/Alertes";
import { EtiquetteEtat } from "@/components/Etiquette";
import { TitrePage } from "@/components/TitrePage";
import { lireFiltres, listerEquipements, referentiels } from "@/lib/donnees";
import { LIBELLES_ALERTE } from "@/lib/metier/tableau";
import { ETATS, LIBELLES_ETAT } from "@/lib/referentiels";
import { baseConfiguree } from "@/lib/supabase";

export default function PageEquipements({ searchParams }: PageProps<"/equipements">) {
  return (
    <>
      <TitrePage titre="Équipements" sousTitre="Le parc de tous les établissements, filtrable par type, établissement et état" />
      <Suspense fallback={<p>Lecture des équipements…</p>}>
        <Liste searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Liste({ searchParams }: { searchParams: PageProps<"/equipements">["searchParams"] }) {
  const filtres = lireFiltres(await searchParams);
  if (!baseConfiguree()) return <p className="message-erreur">Base non configurée.</p>;

  const [{ etablissements, types }, lignes] = await Promise.all([referentiels(), listerEquipements(filtres)]);
  // Regroupement par établissement (sections du nouveau visuel) ; à l'intérieur, ordre du numéro d'inventaire.
  const groupes = etablissements
    .map((e) => ({ code: e.code, nom: e.nom, lignes: lignes.filter((l) => l.etablissement === e.code) }))
    .filter((g) => g.lignes.length > 0);
  const filtreActif = Boolean(filtres.type || filtres.etablissement || filtres.etat || filtres.q || filtres.reformes || filtres.alerte);

  return (
    <>
      <form method="get" className="filtres" role="search" aria-label="Filtrer les équipements">
        <div className="am-champ">
          <label className="am-champ-label" htmlFor="f-q">
            Rechercher
          </label>
          <input
            id="f-q"
            name="q"
            type="search"
            className="am-champ-input"
            defaultValue={filtres.q}
            aria-describedby="f-q-aide"
          />
          <p id="f-q-aide" className="am-champ-msg">
            Libellé, marque, modèle, n° de série ou d&apos;inventaire
          </p>
        </div>
        <div className="am-champ">
          <label className="am-champ-label" htmlFor="f-type">
            Type
          </label>
          <select id="f-type" name="type" className="am-champ-input" defaultValue={filtres.type ?? ""}>
            <option value="">Tous</option>
            {types.map((t) => (
              <option key={t.id} value={t.nom}>
                {t.nom}
              </option>
            ))}
          </select>
        </div>
        <div className="am-champ">
          <label className="am-champ-label" htmlFor="f-etab">
            Établissement
          </label>
          <select id="f-etab" name="etablissement" className="am-champ-input" defaultValue={filtres.etablissement ?? ""}>
            <option value="">Tous</option>
            {etablissements.map((e) => (
              <option key={e.id} value={e.code}>
                {e.code} · {e.nom}
              </option>
            ))}
          </select>
        </div>
        <div className="am-champ">
          <label className="am-champ-label" htmlFor="f-etat">
            État
          </label>
          <select id="f-etat" name="etat" className="am-champ-input" defaultValue={filtres.etat ?? ""}>
            <option value="">Tous sauf réformés</option>
            {ETATS.map((e) => (
              <option key={e} value={e}>
                {LIBELLES_ETAT[e]}
              </option>
            ))}
          </select>
        </div>
        {filtres.alerte && (
          <p className="filtre-alerte">
            <input type="hidden" name="alerte" value={filtres.alerte} />
            Alerte : <strong>{LIBELLES_ALERTE[filtres.alerte]}</strong>
          </p>
        )}
        <label className="case" htmlFor="f-reformes">
          <input id="f-reformes" type="checkbox" name="reformes" value="1" defaultChecked={filtres.reformes} />
          Inclure les réformés
        </label>
        <div className="filtres-actions">
          <button type="submit" className="am-btn am-btn-principal">
            Filtrer
          </button>
          {filtreActif && (
            <Link href="/equipements" className="am-btn am-btn-discret">
              Réinitialiser
            </Link>
          )}
        </div>
      </form>

      <p className="compteur" aria-live="polite">
        {lignes.length} équipement{lignes.length > 1 ? "s" : ""}
      </p>

      {lignes.length === 0 ? (
        <p>Aucun équipement ne correspond à ces filtres.</p>
      ) : (
        <div className="tableau-defilant">
          <table className="tableau tableau-liste">
            <thead>
              <tr>
                <th scope="col">N° d&apos;inventaire</th>
                <th scope="col">Libellé</th>
                <th scope="col">Marque et modèle</th>
                <th scope="col">Établissement</th>
                <th scope="col">État</th>
                <th scope="col">Prêt</th>
                <th scope="col">Prochaine maintenance</th>
              </tr>
            </thead>
            <tbody>
              {groupes.map((g) => (
                <Fragment key={g.code}>
                  {/* Ligne de section : visible seulement dans le nouveau visuel. */}
                  <tr className="tableau-section">
                    <th colSpan={7} scope="colgroup">
                      {g.code} <span className="tableau-section-nom">· {g.nom}</span>
                      <span className="tableau-section-compte">
                        {g.lignes.length} équipement{g.lignes.length > 1 ? "s" : ""}
                      </span>
                    </th>
                  </tr>
                  {g.lignes.map((l) => (
                    <tr key={l.id}>
                      <td>
                        <Link href={`/equipements/${l.numero_inventaire}`} className="lien-fort">
                          {l.numero_inventaire}
                        </Link>
                      </td>
                      <td className="col-libre">
                        {l.libelle}
                        <span className="texte-discret ligne-sous">{l.type}</span>
                      </td>
                      <td>
                        {l.marque} {l.modele}
                      </td>
                      <td title={l.etablissement_nom}>{l.etablissement}</td>
                      <td>
                        <EtiquetteEtat etat={l.etat} />
                      </td>
                      <td className="col-libre">
                        <TextePret pret={l.pret} />
                      </td>
                      <td>
                        <TexteMaintenance eq={l} />
                      </td>
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
