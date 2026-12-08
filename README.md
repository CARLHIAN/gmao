# GMAO simplifiée · Almaviva Santé

Projet 5 du Grand atelier Logimed : savoir où est chaque équipement biomédical, dans quel état, quand passe sa prochaine maintenance, et le prêter ou le transférer sans erreur. **Toutes les données sont fictives.**

- En production : https://gmao-eta.vercel.app
- Pourquoi : [intent.md](intent.md)
- Quoi et comment : [spec.md](spec.md)

## Stack

Next.js 16 (App Router, Cache Components) · Supabase (PostgreSQL) · Vercel · serveur MCP (`/api/mcp`, lot 3) · charte Almaviva Santé (`src/styles/`).

## Démarrer en local

1. Installer les dépendances : `npm install`
2. Copier `.env.example` en `.env.local` et renseigner `SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY` (Supabase › Project Settings › API).
3. Dans Supabase › SQL Editor, exécuter dans l'ordre `supabase/migrations/0001_schema.sql` et `0002_droits_service_role.sql` (une fois), puis `supabase/seed.sql`. Rien ne doit être sélectionné dans l'éditeur au moment de cliquer sur Run : sinon, seule la sélection est exécutée.
4. La clé à utiliser est la **secret key** (`sb_secret_…`, ou l'ancienne `service_role`), et l'URL est celle du projet, sans `/rest/v1/`.
5. Lancer : `npm run dev`, puis ouvrir http://localhost:3000

`supabase/seed.sql` est rejouable : relancez-le pour remettre les données de démo à zéro.

## Scripts

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production |
| `npm run lint` | ESLint |
| `npm test` | Tests Vitest des règles métier |

## Sécurité

L'application lit et écrit la base uniquement côté serveur, avec la clé `service_role` (jamais exposée au navigateur, jamais commitée). RLS est activée sur toutes les tables, sans politique : la clé publique ne donne accès à rien. Il n'y a pas d'authentification réelle : le sélecteur d'utilisateur fictif est un garde-fou d'interface (spec, règle R8).

## Serveur MCP

Adresse : `https://gmao-eta.vercel.app/api/mcp`. Trois outils : `equipements`, `preter`, `maintenances_a_venir`.
Les actions sont faites au nom de « Claude (MCP) » et passent par les mêmes règles que l'interface.

Protection : variable `MCP_TOKEN` (dans `.env.local` et dans Vercel). Le jeton est accepté
en en-tête `Authorization: Bearer <jeton>` ou en paramètre `?cle=<jeton>`. Sans `MCP_TOKEN`, le serveur refuse tout (401).
