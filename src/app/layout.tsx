import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { ChoixUtilisateur } from "@/components/EnTete";
import { NavLien } from "@/components/NavLien";
import "../styles/almaviva-tokens.css";
import "../styles/almaviva-composants.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "GMAO · Almaviva Santé",
  description: "Équipements biomédicaux, maintenances et prêts entre établissements (données fictives).",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr">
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
              <NavLien href="/">Tableau de bord</NavLien>
              <NavLien href="/equipements">Équipements</NavLien>
              <NavLien href="/maintenances">Maintenances</NavLien>
            </nav>
          </aside>
          <div className="principal">
            <header className="en-tete">
              <Suspense fallback={<span className="en-tete-info">Chargement…</span>}>
                <ChoixUtilisateur />
              </Suspense>
            </header>
            <main className="contenu">{children}</main>
            <footer className="pied">
              GMAO simplifiée · Grand atelier Logimed · données 100 % fictives
            </footer>
          </div>
        </div>
      </body>
    </html>
  );
}
