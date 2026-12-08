// Choix du visuel de l'application (« classique » par défaut, ou « nouveau »), partagé entre serveur et navigateur.

export type Visuel = "classique" | "nouveau";

export const COOKIE_VISUEL = "gmao_visuel";

export function lireVisuel(valeur: string | undefined | null): Visuel {
  return valeur === "nouveau" ? "nouveau" : "classique";
}

/**
 * Script exécuté avant l'affichage : pose data-visuel sur <html> d'après le cookie,
 * pour que la page s'affiche directement dans le bon visuel (sans clignotement).
 */
export const SCRIPT_VISUEL = `(function(){try{var m=document.cookie.match(/(?:^|; )${COOKIE_VISUEL}=([^;]*)/);document.documentElement.dataset.visuel=m&&m[1]==="nouveau"?"nouveau":"classique";}catch(e){}})();`;
