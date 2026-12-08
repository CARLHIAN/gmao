-- GMAO simplifiée : schéma (voir spec.md, section 2).
-- À exécuter une fois dans Supabase > SQL Editor, avant supabase/seed.sql.


create table etablissements (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  nom text not null
);

create table types_equipement (
  id uuid primary key default gen_random_uuid(),
  nom text not null unique,
  type_maintenance_periodique text check (type_maintenance_periodique in ('controle_qualite', 'preventive')),
  periodicite_jours int check (periodicite_jours > 0)
);

create table utilisateurs (
  id uuid primary key default gen_random_uuid(),
  nom_affiche text not null,
  role text not null check (role in ('coordination', 'biomedical', 'resp_bloc', 'mcp')),
  etablissement_id uuid references etablissements(id),
  constraint resp_bloc_a_un_etablissement check (role <> 'resp_bloc' or etablissement_id is not null)
);

create table favoris (
  utilisateur_id uuid not null references utilisateurs(id) on delete cascade,
  etablissement_id uuid not null references etablissements(id) on delete cascade,
  primary key (utilisateur_id, etablissement_id)
);

create table equipements (
  id uuid primary key default gen_random_uuid(),
  numero_inventaire text not null unique,
  libelle text not null,
  type_id uuid not null references types_equipement(id),
  categorie text,
  marque text not null,
  modele text not null,
  numero_serie text not null unique,
  etablissement_id uuid not null references etablissements(id),
  localisation text,
  etat text not null default 'actif'
    check (etat in ('actif', 'en_stock', 'en_panne', 'en_maintenance', 'reforme')),
  etat_depuis timestamptz not null default now(),
  mise_en_service date,
  prochaine_maintenance date,
  notes text
);

create index equipements_etablissement_idx on equipements (etablissement_id);
create index equipements_etat_idx on equipements (etat);

create table maintenances (
  id uuid primary key default gen_random_uuid(),
  equipement_id uuid not null references equipements(id) on delete cascade,
  type text not null check (type in ('controle_qualite', 'preventive', 'curative')),
  statut text not null default 'a_faire' check (statut in ('a_faire', 'en_cours', 'faite')),
  date_prevue date not null,
  date_realisation date,
  resultat text check (resultat in ('conforme', 'non_conforme')),
  commentaire text,
  constraint faite_a_un_resultat check (statut <> 'faite' or (resultat is not null and date_realisation is not null))
);

create index maintenances_equipement_idx on maintenances (equipement_id);

create table prets (
  id uuid primary key default gen_random_uuid(),
  equipement_id uuid not null references equipements(id) on delete cascade,
  etablissement_origine_id uuid not null references etablissements(id),
  destination_id uuid not null references etablissements(id),
  destination_service text,
  debut date not null,
  retour_prevu date not null,
  retour_reel date,
  constraint pas_vers_soi_meme check (destination_id <> etablissement_origine_id),       -- R5
  constraint retour_apres_debut check (retour_prevu > debut)                             -- R7
);

-- R2 en base : un seul prêt ouvert par équipement (filet de sécurité derrière la règle applicative).
create unique index prets_un_seul_ouvert on prets (equipement_id) where retour_reel is null;

create table historique (
  id uuid primary key default gen_random_uuid(),
  equipement_id uuid not null references equipements(id) on delete cascade,
  utilisateur_id uuid not null references utilisateurs(id),
  quand timestamptz not null default now(),
  action text not null check (action in (
    'creation', 'etat', 'pret', 'retour', 'transfert', 'remise_en_stock',
    'maintenance_ouverte', 'maintenance_close'
  )),
  ancien text,
  nouveau text,
  detail text
);

create index historique_equipement_idx on historique (equipement_id, quand desc);

-- Sécurité : RLS activée partout, sans aucune politique.
-- La clé publique (anon) ne peut donc rien lire ni écrire ; seule l'application,
-- côté serveur avec la clé service_role, accède aux données.
alter table etablissements enable row level security;
alter table types_equipement enable row level security;
alter table utilisateurs enable row level security;
alter table favoris enable row level security;
alter table equipements enable row level security;
alter table maintenances enable row level security;
alter table prets enable row level security;
alter table historique enable row level security;
