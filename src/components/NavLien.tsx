"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

function LienActif({ href, children }: { href: string; children: React.ReactNode }) {
  const chemin = usePathname();
  const actif = href === "/" ? chemin === "/" : chemin.startsWith(href);
  return (
    <Link href={href} className={actif ? "nav-lien nav-lien-actif" : "nav-lien"} aria-current={actif ? "page" : undefined}>
      {children}
    </Link>
  );
}

/**
 * Lien de navigation surligné quand il est actif.
 * L'URL n'est pas connue au pré-rendu des routes dynamiques : le lien non surligné sert de repli
 * dans le cadre statique, puis le surlignage apparaît dès que l'URL est connue.
 */
export function NavLien({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <Link href={href} className="nav-lien">
          {children}
        </Link>
      }
    >
      <LienActif href={href}>{children}</LienActif>
    </Suspense>
  );
}
