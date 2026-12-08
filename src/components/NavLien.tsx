"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLien({ href, children }: { href: string; children: React.ReactNode }) {
  const chemin = usePathname();
  const actif = href === "/" ? chemin === "/" : chemin.startsWith(href);
  return (
    <Link href={href} className={actif ? "nav-lien nav-lien-actif" : "nav-lien"} aria-current={actif ? "page" : undefined}>
      {children}
    </Link>
  );
}
