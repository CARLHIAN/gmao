-- Droits de l'application sur les tables.
-- Les projets Supabase récents n'accordent plus automatiquement de droits sur les tables créées en SQL.
-- On les donne au seul rôle serveur (service_role, utilisé par la clé secrète sb_secret_…).
-- Les rôles publics (anon, authenticated) ne reçoivent rien : la clé publishable n'accède à aucune donnée.

grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;

-- Pour les tables créées plus tard par de nouvelles migrations.
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
