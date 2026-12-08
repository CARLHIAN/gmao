import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { BoutonsDefilement } from "@/components/BoutonsDefilement";
import { ChoixUtilisateur, ChoixVisuel } from "@/components/EnTete";
import { NavIcone } from "@/components/NavIcone";
import { NavLien } from "@/components/NavLien";
import { SCRIPT_VISUEL } from "@/lib/visuel-commun";
import "../styles/almaviva-tokens.css";
import "../styles/almaviva-composants.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "GMAO · Almaviva Santé",
  description: "Équipements biomédicaux, maintenances et prêts entre établissements (données fictives).",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-visuel est posé par le script avant l'affichage : React ne doit pas s'en étonner.
    <html lang="fr" data-visuel="classique" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_VISUEL }} />
      </head>
      <body>
        <div className="app">
          <aside className="barre-laterale">
            {/* La charte interdit le logo en blanc : il est posé dans une réserve blanche. */}
            <div className="barre-laterale-logo">
              <Image src="/marque/almaviva-sante-logo.svg" alt="Almaviva Santé" width={124} height={60} priority />
              <span className="barre-laterale-app">GMAO</span>
            </div>
            <nav aria-label="Navigation principale">
              <p className="nav-groupe">Parc</p>
              <NavLien href="/">
                <NavIcone nom="tableau" />
                Tableau de bord
              </NavLien>
              <NavLien href="/equipements">
                <NavIcone nom="equipements" />
                Équipements
              </NavLien>
              <NavLien href="/maintenances">
                <NavIcone nom="maintenances" />
                Maintenances
              </NavLien>
              <p className="nav-groupe">Aide</p>
              <NavLien href="/aide" exact>
                <NavIcone nom="aide" />
                Aide
              </NavLien>
              <NavLien href="/aide/didacticiel">
                <NavIcone nom="didacticiel" />
                Didacticiel
              </NavLien>
            </nav>
          </aside>
          <div className="principal">
            <header className="en-tete">
              <div className="en-tete-reglages">
                <Suspense fallback={<span className="en-tete-info">Chargement…</span>}>
                  <ChoixUtilisateur />
                </Suspense>
                <Suspense fallback={null}>
                  <ChoixVisuel />
                </Suspense>
              </div>
            </header>
            <main className="contenu">{children}</main>
            <footer className="pied">
              GMAO simplifiée · Grand atelier Logimed · données 100 % fictives
            </footer>
          </div>
        </div>
        <BoutonsDefilement />
      </body>
    </html>
  );
}
