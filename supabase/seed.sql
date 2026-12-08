-- GMAO simplifiée : données 100 % fictives (voir spec.md, section 6).
-- Rejouable : vide les tables puis les remplit. Les dates sont relatives au jour d'exécution,
-- pour que la situation de démo reste valable quel que soit le jour.
-- Personnes et numéros de série inventés ; marques réelles, modèles génériques.

begin;

truncate historique, prets, maintenances, favoris, equipements, utilisateurs, types_equipement, etablissements cascade;

-- ---------- Établissements ----------
insert into etablissements (code, nom) values
  ('HPMB', 'Hôpital Privé Marseille Beauregard'),
  ('HPVY', 'Hôpital Privé du Val d''Yerres'),
  ('HPMV', 'HPMV'),                       -- nom complet à fournir (spec.md, points ouverts)
  ('CLNP', 'Clinique des Pins');          -- établissement inventé

-- ---------- Types d'équipement ----------
insert into types_equipement (nom, type_maintenance_periodique, periodicite_jours) values
  ('Endoscope',           'controle_qualite', 90),
  ('Échographe',          'preventive',       365),
  ('Moniteur',            'preventive',       365),
  ('Pousse-seringue',     'preventive',       365),
  ('Bistouri électrique', 'preventive',       365);

-- ---------- Utilisateurs fictifs ----------
insert into utilisateurs (nom_affiche, role, etablissement_id) values
  ('Claire MOREAU',  'coordination', null),
  ('Julien FABRE',   'biomedical',   null),
  ('Sophie LAMBERT', 'resp_bloc',    (select id from etablissements where code = 'HPMB')),
  ('Claude (MCP)',   'mcp',          null);

insert into favoris (utilisateur_id, etablissement_id)
select u.id, e.id
from (values
  ('Claire MOREAU', 'HPMB'), ('Claire MOREAU', 'HPVY'),
  ('Julien FABRE', 'HPMB'), ('Julien FABRE', 'HPMV'),
  ('Sophie LAMBERT', 'HPMB')
) as f(nom, code)
join utilisateurs u on u.nom_affiche = f.nom
join etablissements e on e.code = f.code;

-- ---------- Équipements ----------
-- pm = prochaine maintenance, en jours par rapport à aujourd'hui (négatif = dépassée)
-- depuis = depuis combien de jours l'équipement est dans son état actuel
-- Table de travail ordinaire (pas temporaire : l'éditeur SQL de Supabase valide instruction par instruction).
-- Elle est supprimée juste après l'insertion des équipements.
drop table if exists seed_eq;
create table seed_eq (
  inv text, libelle text, type text, categorie text, marque text, modele text, serie text,
  etab text, localisation text, etat text, depuis int, pm int, mes int
);

insert into seed_eq values
  -- HPMB · Beauregard
  ('HPMB-0101','Gastroscope diagnostique','Endoscope','Gastroscope','Olympus','GIF-H190','4810231','HPMB','Bloc B3 – Endoscopie','actif',200,40,900),
  ('HPMB-0102','Coloscope','Endoscope','Coloscope','Olympus','CF-HQ190L','4810232','HPMB','Bloc B3 – Endoscopie','actif',200,25,850),
  ('HPMB-0103','Duodénoscope','Endoscope','Duodénoscope','Olympus','TJF-Q190V','4810233','HPMB','Bloc B3 – Endoscopie','en_panne',6,30,700),   -- démo : refus R1 (en panne)
  ('HPMB-0104','Échoendoscope à ponction','Endoscope','Échoendoscope','Olympus','GF-UCT180','4810234','HPMB','Bloc B3 – Endoscopie','actif',150,-8,1200), -- démo : refus R1 (maintenance dépassée)
  ('HPMB-0105','Gastroscope thérapeutique','Endoscope','Gastroscope','Pentax','EG-2990i','4810235','HPMB','Bloc B3 – Endoscopie','actif',120,10,600),
  ('HPMB-0106','Coloscope','Endoscope','Coloscope','Fujifilm','EC-760R-V/L','4810236','HPMB','Bloc B3 – Endoscopie','en_maintenance',4,60,500),
  ('HPMB-0107','Bronchoscope','Endoscope','Bronchoscope','Olympus','BF-H190','4810237','HPMB','Réserve endoscopie','en_stock',30,70,400),
  ('HPMB-0108','Gastroscope diagnostique','Endoscope','Gastroscope','Olympus','GIF-H190','4810238','HPMB','Bloc B3 – Endoscopie','actif',90,85,300),   -- démo : prêt réussi
  ('HPMB-0109','Coloscope','Endoscope','Coloscope','Olympus','CF-HQ190L','4810239','HPMB','Bloc B3 – Endoscopie','actif',90,30,650),   -- prêté à HPVY (prêt en cours)
  ('HPMB-0110','Échographe','Échographe',null,'GE HealthCare','Logiq E10','5520101','HPMB','Radiologie','actif',300,120,1000),
  ('HPMB-0111','Moniteur multiparamétrique','Moniteur',null,'Philips','IntelliVue MX550','5520102','HPMB','SSPI','actif',300,150,1100),
  ('HPMB-0112','Moniteur multiparamétrique','Moniteur',null,'Philips','IntelliVue MX550','5520103','HPMB','SSPI','actif',300,-20,1100),
  ('HPMB-0113','Pousse-seringue','Pousse-seringue',null,'B. Braun','Perfusor Space','5520104','HPMB','Réanimation','actif',300,11,800),
  ('HPMB-0114','Bistouri électrique','Bistouri électrique',null,'Erbe','VIO 3','5520105','HPMB','Bloc opératoire','actif',300,60,700),
  -- HPVY · Val d'Yerres
  ('HPVY-0201','Gastroscope diagnostique','Endoscope','Gastroscope','Olympus','GIF-HQ190','4820201','HPVY','Plateau endoscopie','actif',180,50,950),
  ('HPVY-0202','Coloscope','Endoscope','Coloscope','Olympus','CF-H190L','4820202','HPVY','Plateau endoscopie','en_panne',12,20,900),
  ('HPVY-0203','Duodénoscope','Endoscope','Duodénoscope','Pentax','ED34-i10T2','4820203','HPVY','Plateau endoscopie','actif',160,5,500),
  ('HPVY-0204','Échoendoscope','Endoscope','Échoendoscope','Pentax','EG-3870UTK','4820204','HPVY','Plateau endoscopie','actif',160,-3,700),
  ('HPVY-0205','Coloscope','Endoscope','Coloscope','Fujifilm','EC-760ZP-V/L','4820205','HPVY','Plateau endoscopie','actif',100,80,300),
  ('HPVY-0206','Gastroscope','Endoscope','Gastroscope','Fujifilm','EG-760Z','4820206','HPVY','Plateau endoscopie','actif',100,35,300),
  ('HPVY-0207','Échographe','Échographe',null,'Philips','EPIQ 7','5530201','HPVY','Imagerie','actif',300,200,1300),
  ('HPVY-0208','Moniteur multiparamétrique','Moniteur',null,'GE HealthCare','Carescape B650','5530202','HPVY','Soins continus','actif',300,90,900),
  ('HPVY-0209','Pousse-seringue','Pousse-seringue',null,'Fresenius Kabi','Agilia SP','5530203','HPVY','Soins continus','actif',300,240,700),
  ('HPVY-0210','Bistouri électrique','Bistouri électrique',null,'Medtronic','Valleylab FT10','5530204','HPVY','Bloc opératoire','en_panne',9,130,1000),
  -- HPMV
  ('HPMV-0301','Gastroscope','Endoscope','Gastroscope','Olympus','GIF-1100','4830301','HPMV','Bloc – Endoscopie','actif',140,12,400),
  ('HPMV-0302','Coloscope','Endoscope','Coloscope','Olympus','CF-HQ1100DL','4830302','HPMV','Bloc – Endoscopie','en_panne',3,45,400),
  ('HPMV-0303','Duodénoscope','Endoscope','Duodénoscope','Olympus','TJF-Q190V','4830303','HPMV','Bloc – Endoscopie','actif',140,55,800),  -- prêté à CLNP, en retard
  ('HPMV-0304','Bronchoscope','Endoscope','Bronchoscope','Pentax','EB-J10','4830304','HPMV','Pneumologie','actif',140,65,600),
  ('HPMV-0305','Échoendoscope','Endoscope','Échoendoscope','Fujifilm','EG-580UT','4830305','HPMV','Bloc – Endoscopie','actif',140,14,900),
  ('HPMV-0306','Échographe','Échographe',null,'Canon Medical','Aplio i800','5540301','HPMV','Imagerie','en_maintenance',5,300,1100),
  ('HPMV-0307','Pousse-seringue','Pousse-seringue',null,'B. Braun','Perfusor Space','5540302','HPMV','Réserve biomédicale','en_stock',45,100,600),
  ('HPMV-0308','Bistouri électrique','Bistouri électrique',null,'Erbe','VIO 3','5540303','HPMV','Bloc opératoire','actif',300,3,500),
  -- CLNP · Clinique des Pins
  ('CLNP-0401','Gastroscope','Endoscope','Gastroscope','Pentax','EG29-i10','4840401','CLNP','Endoscopie','actif',130,75,500),
  ('CLNP-0402','Coloscope','Endoscope','Coloscope','Pentax','EC38-i10L','4840402','CLNP','Endoscopie','en_panne',15,15,500),
  ('CLNP-0403','Gastroscope','Endoscope','Gastroscope','Olympus','GIF-H185','4840403','CLNP','Endoscopie','actif',130,20,1500),
  ('CLNP-0404','Coloscope','Endoscope','Coloscope','Olympus','CF-H185L','4840404','CLNP','Endoscopie','reforme',60,null,2400),
  ('CLNP-0405','Cystoscope','Endoscope','Cystoscope','Olympus','CYF-VH','4840405','CLNP','Urologie','actif',130,9,700),
  ('CLNP-0406','Échographe','Échographe',null,'Samsung Medison','RS85','5550401','CLNP','Imagerie','actif',300,7,800),
  ('CLNP-0407','Moniteur multiparamétrique','Moniteur',null,'Mindray','BeneVision N12','5550402','CLNP','Ambulatoire','en_panne',20,180,600),
  ('CLNP-0408','Bistouri électrique','Bistouri électrique',null,'Erbe','VIO 300 D','5550403','CLNP','Bloc opératoire','actif',300,210,1400);

insert into equipements (numero_inventaire, libelle, type_id, categorie, marque, modele, numero_serie,
  etablissement_id, localisation, etat, etat_depuis, mise_en_service, prochaine_maintenance)
select s.inv, s.libelle, t.id, s.categorie, s.marque, s.modele, s.serie,
  e.id, s.localisation, s.etat, now() - make_interval(days => s.depuis),
  current_date - s.mes, current_date + s.pm
from seed_eq s
join types_equipement t on t.nom = s.type
join etablissements e on e.code = s.etab;

drop table seed_eq;

-- ---------- Maintenances ----------
-- Historique : deux maintenances périodiques faites et conformes (une et deux périodes avant la prochaine).
insert into maintenances (equipement_id, type, statut, date_prevue, date_realisation, resultat)
select q.id, t.type_maintenance_periodique, 'faite', d.jour, d.jour, 'conforme'
from equipements q
join types_equipement t on t.id = q.type_id
cross join lateral (values
  (q.prochaine_maintenance - t.periodicite_jours),
  (q.prochaine_maintenance - 2 * t.periodicite_jours)
) as d(jour)
where q.prochaine_maintenance is not null
  and d.jour <= current_date
  and d.jour >= q.mise_en_service;

-- Maintenances périodiques à faire : celles des 30 prochains jours et celles en retard.
insert into maintenances (equipement_id, type, statut, date_prevue)
select q.id, t.type_maintenance_periodique, 'a_faire', q.prochaine_maintenance
from equipements q
join types_equipement t on t.id = q.type_id
where q.prochaine_maintenance <= current_date + 30
  and q.etat <> 'reforme';

-- Réparations en cours pour les équipements en maintenance.
insert into maintenances (equipement_id, type, statut, date_prevue, commentaire)
select q.id, 'curative', 'en_cours', (q.etat_depuis)::date, 'Envoyé en réparation chez le fabricant'
from equipements q
where q.etat = 'en_maintenance';

-- ---------- Prêts ----------
insert into prets (equipement_id, etablissement_origine_id, destination_id, destination_service, debut, retour_prevu, retour_reel)
select q.id, q.etablissement_id, d.id, p.service, current_date + p.debut, current_date + p.retour_prevu,
  case when p.retour_reel is null then null else current_date + p.retour_reel end
from (values
  ('HPMB-0109', 'HPVY', 'Plateau endoscopie', -3, 4, null::int),    -- en cours
  ('HPMV-0303', 'CLNP', 'Endoscopie',        -12, -2, null::int),   -- en retard
  ('HPMB-0101', 'HPMV', 'Bloc – Endoscopie', -60, -50, -51),        -- rendu
  ('HPVY-0201', 'HPMB', 'Bloc B3 – Endoscopie', -40, -30, -29),     -- rendu
  ('CLNP-0403', 'HPVY', 'Plateau endoscopie', -90, -80, -78)        -- rendu
) as p(inv, dest, service, debut, retour_prevu, retour_reel)
join equipements q on q.numero_inventaire = p.inv
join etablissements d on d.code = p.dest;

-- ---------- Historique ----------
-- Création de chaque fiche.
insert into historique (equipement_id, utilisateur_id, quand, action, nouveau, detail)
select q.id, (select id from utilisateurs where nom_affiche = 'Julien FABRE'),
  q.mise_en_service::timestamptz + interval '9 hours', 'creation', 'actif', 'Fiche créée'
from equipements q;

-- Changement vers l'état actuel, pour les équipements qui ne sont pas actifs.
insert into historique (equipement_id, utilisateur_id, quand, action, ancien, nouveau, detail)
select q.id,
  (select id from utilisateurs where nom_affiche =
    case q.etat when 'en_panne' then 'Sophie LAMBERT' when 'en_stock' then 'Claire MOREAU' else 'Julien FABRE' end),
  q.etat_depuis, case when q.etat = 'en_stock' then 'remise_en_stock' else 'etat' end,
  'actif', q.etat,
  case q.etat
    when 'en_panne' then 'Panne signalée par le bloc'
    when 'en_maintenance' then 'Départ en réparation'
    when 'en_stock' then 'Remis en stock disponible'
    when 'reforme' then 'Équipement réformé'
  end
from equipements q
where q.etat <> 'actif';

-- Prêts et retours.
insert into historique (equipement_id, utilisateur_id, quand, action, detail)
select p.equipement_id, (select id from utilisateurs where nom_affiche = 'Claire MOREAU'),
  p.debut::timestamptz + interval '10 hours', 'pret',
  'Prêté à ' || d.code || ' jusqu''au ' || to_char(p.retour_prevu, 'DD/MM/YYYY')
from prets p join etablissements d on d.id = p.destination_id;

insert into historique (equipement_id, utilisateur_id, quand, action, detail)
select p.equipement_id, (select id from utilisateurs where nom_affiche = 'Claire MOREAU'),
  p.retour_reel::timestamptz + interval '15 hours', 'retour', 'Retour de ' || d.code
from prets p join etablissements d on d.id = p.destination_id
where p.retour_reel is not null;

-- Clôture des maintenances faites.
insert into historique (equipement_id, utilisateur_id, quand, action, detail)
select m.equipement_id, (select id from utilisateurs where nom_affiche = 'Julien FABRE'),
  m.date_realisation::timestamptz + interval '14 hours', 'maintenance_close',
  case m.type when 'controle_qualite' then 'Contrôle qualité' when 'preventive' then 'Maintenance préventive' else 'Maintenance curative' end
    || ' : conforme'
from maintenances m
where m.statut = 'faite';

commit;
