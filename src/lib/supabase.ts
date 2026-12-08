import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Accès à la base, uniquement côté serveur, avec la clé service_role.
// `server-only` fait échouer le build si ce fichier est importé par un composant client :
// la clé ne peut donc jamais partir dans le navigateur.

let client: SupabaseClient | null = null;

export function baseConfiguree(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function db(): SupabaseClient {
  if (!client) {
    // Tolère l'URL de l'API REST affichée par le bouton « Connect » de Supabase (…/rest/v1/).
    const url = process.env.SUPABASE_URL?.trim().replace(/\/rest\/v1\/?$/, "").replace(/\/$/, "");
    const cle = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !cle) {
      throw new Error("Base non configurée : SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont requis.");
    }
    client = createClient(url, cle, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return client;
}
