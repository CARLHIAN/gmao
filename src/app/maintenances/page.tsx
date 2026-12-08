import Link from "next/link";
import { Suspense } from "react";
import { EtiquetteEtat } from "@/components/Etiquette";
import { TitrePage } from "@/components/TitrePage";
import { listerEquipements, referentiels, type LigneEquipement } from "@/lib/donnees";
import { aujourdhuiParis, echeancesMaintenance, formatDate, joursEntre, prochaineEcheance } from "@/lib/metier/calculs";
import { baseConfiguree } from "@/lib/supabase";

const HORIZONS = [7, 15, 30, 60, 90];

export default function PageMaintenances({ searchParams }: PageProps<"/maintenances">) {
  return (
    <>
      <TitrePage titre="Maintenances" sousTitre="Maintenances en retard, en cours et à venir, pour tout le groupe ou un établissement" />
      <Suspense fallback={<p>Lecture des maintenances…</p>}>
        <Contenu searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Contenu({ searchParams }: { searchParams: PageProps<"/maintenances">["searchParams"] }) {
  const sp = await searchParams;
  const un = (k: string) => {
    const v = sp[k];
    return (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
  };
  if (!baseConfiguree()) return <p className="message-erreur">Base non configurée.</p>;

  const { etablissements } = await referentiels();
  const etablissement = etablissements.some((e) => e.code === un("etablissement")) ? un("etablissement") : undefined;
  const jours = HORIZONS.includes(Number(un("jours"))) ? Number(un("jours")) : 15;

  const lignes = await listerEquipements({ etablissement });
  const aujourdhui = aujourdhuiParis();
  const { en_retard, a_venir } = echeancesMaintenance(lignes, aujourdhui, jours);
  const en_cours = lignes.filter((l) => l.etat === "en_maintenance");

  return (
    <>
      <form method="get" className="filtres" aria-label="Filtrer les maintenances">
        <div className="am-champ">
          <label className="am-champ-label" htmlFor="m-etab">
            Établissement
          </label>
          <select id="m-etab" name="etablissement" className="am-champ-input" defaultValue={etablissement ?? ""}>
            <option value="">Tous</option>
            {etablissements.map((e) => (
              <option key={e.id} value={e.code}>
                {e.code} · {e.nom}
              </option>
            ))}
          </select>
        </div>
        <div className="am-champ">
          <label className="am-champ-label" htmlFor="m-jours">
            À venir dans
          </label>
          <select id="m-jours" name="jours" className="am-champ-input" defaultValue={String(jours)}>
            {HORIZONS.map((h) => (
              <option key={h} value={h}>
                {h} jours
              </option>
            ))}
          </select>
        </div>
        <div className="filtres-actions">
          <button type="submit" className="am-btn am-btn-principal">
            Filtrer
          </button>
        </div>
      </form>

      <Section
        titre="En retard"
        vide="Aucune maintenance en retard."
        lignes={en_retard}
        echeance={(l) => {
          if (!l.maintenance.depassee) return null;
          const j = joursEntre(l.maintenance.depuis, aujourdhui);
          return (
            <span className="texte-alerte echeance-texte">
              {formatDate(l.maintenance.depuis)} · {j} jour{j > 1 ? "s" : ""} de retard
            </span>
          );
        }}
      />
      <Section
        titre="En cours"
        vide="Aucun équipement en maintenance."
        lignes={en_cours}
        echeance={(l) => <span className="echeance-texte">en maintenance depuis le {formatDate(l.etat_depuis)}</span>}
      />
      <Section
        titre={`À venir dans les ${jours} jours`}
        vide="Aucune maintenance prévue sur cette période."
        lignes={a_venir}
        echeance={(l) => {
          const d = prochaineEcheance(l)!;
          const j = joursEntre(aujourdhui, d);
          return (
            <>
              {formatDate(d)} <span className="texte-discret">· {j === 0 ? "aujourd'hui" : `dans ${j} jour${j > 1 ? "s" : ""}`}</span>
            </>
          );
        }}
      />
    </>
  );
}

function Section({
  titre,
  vide,
  lignes,
  echeance,
}: {
  titre: string;
  vide: string;
  lignes: LigneEquipement[];
  echeance: (l: LigneEquipement) => React.ReactNode;
}) {
  return (
    <section className="section-maintenances" aria-label={titre}>
      <h2 className="section-titre">
        {titre} <span className="compteur-section">({lignes.length})</span>
      </h2>
      {lignes.length === 0 ? (
        <p className="texte-discret">{vide}</p>
      ) : (
        <div className="tableau-defilant">
          {/* Mêmes largeurs de colonnes pour les trois sections : les tableaux s'alignent les uns sous les autres. */}
          <table className="tableau tableau-liste tableau-maintenances">
            <colgroup>
              <col className="col-numero" />
              <col className="col-libelle" />
              <col className="col-marque" />
              <col className="col-etab" />
              <col className="col-etat" />
              <col className="col-echeance" />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">N° d&apos;inventaire</th>
                <th scope="col">Libellé</th>
                <th scope="col">Marque et modèle</th>
                <th scope="col">Établissement</th>
                <th scope="col">État</th>
                <th scope="col">Échéance</th>
              </tr>
            </thead>
            <tbody>
              {lignes.map((l) => (
                <tr key={l.id}>
                  <td>
                    <Link href={`/equipements/${l.numero_inventaire}?onglet=maintenances`} className="lien-fort">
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
                  <td className="col-libre">{echeance(l)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
