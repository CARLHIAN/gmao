# Spec — GMAO simplifiée

Complète `intent.md`. Les décisions marquées **[hypothèse]** ont été tranchées pendant l'entretien du 8 décembre 2026 et restent à confirmer avec Nathalie et Anthony.

---

## 1. Architecture

| Brique | Choix |
|---|---|
| Application | Next.js (App Router), TypeScript |
| Base | Supabase (PostgreSQL), région Europe |
| Accès à la base | **Uniquement côté serveur** (Server Components, Server Actions, route `/api/mcp`) avec la clé `service_role`. Le navigateur ne parle jamais directement à Supabase. RLS activée sur toutes les tables, sans politique : la clé publique ne donne accès à rien. |
| Règles métier | Fonctions TypeScript dans `src/lib/metier/`, appelées par les écrans **et** par les outils MCP |
| Tests | Vitest sur les règles métier |
| Design | `tokens.css` et `components/bundle.css` du design system Almaviva, copiés dans le projet |
| Hébergement | Vercel, redéploiement automatique à chaque push sur `main` |
| MCP | `mcp-handler`, route `src/app/api/mcp/route.ts`, protégée par `MCP_TOKEN` |
| Fuseau | « Aujourd'hui » s'entend en heure de Paris (`Europe/Paris`) |

### Variables d'environnement

| Nom | Où | Rôle |
|---|---|---|
| `SUPABASE_URL` | `.env.local` et Vercel | URL du projet Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | `.env.local` et Vercel | Clé serveur. **Jamais** préfixée `NEXT_PUBLIC_`, jamais commitée |
| `MCP_TOKEN` | `.env.local` et Vercel | Secret que Claude envoie en `Authorization: Bearer …` |

---

## 2. Modèle de données

### `etablissements`
| Colonne | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `code` | text unique | `HPMB`, `HPVY`, `HPMV`, `CLNP` |
| `nom` | text | |

Données : HPMB « Hôpital Privé Marseille Beauregard », HPVY « Hôpital Privé du Val d'Yerres », HPMV « HPMV » **[nom complet à fournir]**, CLNP « Clinique des Pins » (inventée).

### `types_equipement`
| Colonne | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `nom` | text unique | Endoscope, Échographe, Moniteur, Pousse-seringue, Bistouri électrique |
| `type_maintenance_periodique` | text null | `controle_qualite` ou `preventive` |
| `periodicite_jours` | int null | ex. 90 pour les endoscopes critiques, 365 pour un échographe **[hypothèse]** |

### `utilisateurs` (fictifs, sans mot de passe)
| Colonne | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `nom_affiche` | text | « Claire MOREAU » |
| `role` | text | `coordination`, `biomedical`, `resp_bloc`, `mcp` |
| `etablissement_id` | uuid null FK | Obligatoire pour `resp_bloc` |

Données : Claire MOREAU (coordination), Julien FABRE (biomédical), Sophie LAMBERT (resp_bloc, HPMB), Claude (MCP) (rôle `mcp`, mêmes droits que la coordination).

### `favoris`
`utilisateur_id` FK, `etablissement_id` FK, clé primaire sur le couple.

### `equipements`
| Colonne | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `numero_inventaire` | text unique | `HPMB-0142` : code de l'établissement de création + numéro sur 4 chiffres. Généré à la création, **jamais modifié**, même après transfert |
| `libelle` | text | |
| `type_id` | uuid FK | |
| `categorie` | text null | Gastroscope, Coloscope, Duodénoscope, Échoendoscope… |
| `marque` | text | Marques réelles autorisées (Olympus, Pentax, Fujifilm…) |
| `modele` | text | |
| `numero_serie` | text unique | Inventé |
| `etablissement_id` | uuid FK | Rattachement. Change seulement par transfert |
| `localisation` | text null | « Bloc B3 – Endoscopie » |
| `etat` | text | `actif`, `en_stock`, `en_panne`, `en_maintenance`, `reforme` |
| `etat_depuis` | timestamptz | Date du dernier changement d'état |
| `mise_en_service` | date null | |
| `prochaine_maintenance` | date null | |
| `notes` | text null | |

### `maintenances`
| Colonne | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `equipement_id` | uuid FK | |
| `type` | text | `controle_qualite`, `preventive`, `curative` |
| `statut` | text | `a_faire`, `en_cours`, `faite` |
| `date_prevue` | date | |
| `date_realisation` | date null | Renseignée à la clôture |
| `resultat` | text null | `conforme`, `non_conforme` (à la clôture) |
| `commentaire` | text null | |

### `prets`
| Colonne | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `equipement_id` | uuid FK | |
| `etablissement_origine_id` | uuid FK | Rattachement au moment du prêt |
| `destination_id` | uuid FK | Établissement emprunteur |
| `destination_service` | text null | « Bloc opératoire » |
| `debut` | date | |
| `retour_prevu` | date | |
| `retour_reel` | date null | null = prêt ouvert |

Index unique partiel : un seul prêt avec `retour_reel is null` par équipement (filet de sécurité de la règle R2 en base).

### `historique`
| Colonne | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `equipement_id` | uuid FK | |
| `utilisateur_id` | uuid FK | |
| `quand` | timestamptz | |
| `action` | text | `etat`, `pret`, `retour`, `transfert`, `remise_en_stock`, `maintenance_ouverte`, `maintenance_close`, `creation` |
| `ancien` | text null | Ancien état ou ancien établissement |
| `nouveau` | text null | |
| `detail` | text null | Phrase lisible |

### Valeurs calculées (jamais stockées)
- **Prêté** : il existe un prêt avec `retour_reel is null`.
- **Prêt en retard** : prêt ouvert et `retour_prevu < aujourd'hui`.
- **Maintenance dépassée** : `prochaine_maintenance < aujourd'hui`, ou une maintenance `a_faire` dont `date_prevue < aujourd'hui`.

---

## 3. Règles métier (Given / When / Then)

Chaque règle a au moins un test Vitest. Un refus renvoie un code (`R1`…) et un message lisible qui cite le fait bloquant.

**R1 — Prêt impossible si l'équipement n'est pas disponible**
- *Étant donné* l'endoscope HPMB-0142 en panne depuis le 02/12/2026, *quand* on le prête à HPVY, *alors* le prêt est refusé : « Refusé (R1) : HPMB-0142 est en panne depuis le 02/12/2026. »
- Même refus pour `en_maintenance` et `reforme`.
- *Étant donné* un endoscope actif dont la prochaine maintenance était le 30/11/2026, *quand* on le prête le 08/12/2026, *alors* le prêt est refusé : « maintenance dépassée depuis le 30/11/2026 ».
- Un équipement `actif` ou `en_stock`, à jour de maintenance, est prêtable.

**R2 — Un seul prêt ouvert à la fois ; le retard est calculé**
- *Étant donné* HPMB-0150 prêté à HPVY jusqu'au 12/12, *quand* on le prête à HPMV, *alors* c'est refusé : « déjà prêté à HPVY jusqu'au 12/12/2026 ».
- *Étant donné* un prêt ouvert avec retour prévu le 05/12, *quand* on l'affiche le 08/12, *alors* il apparaît « En retard (3 jours) ».

**R3 — Transfert et prêt**
- *Étant donné* HPMB-0150 rattaché à HPMB, *quand* on le prête à HPVY, *alors* son rattachement reste HPMB.
- *Quand* on le transfère à HPVY, *alors* son rattachement devient HPVY et son numéro d'inventaire reste HPMB-0150.

**R4 — Traçabilité**
- *Étant donné* Julien FABRE sélectionné, *quand* il passe HPMB-0142 d'actif à en panne, *alors* une ligne d'historique enregistre Julien FABRE, la date et l'heure, « actif » → « en_panne ».
- Les changements d'état automatiques (R9) et les actions MCP (utilisateur « Claude (MCP) ») sont tracés de la même façon.

**R5 — Pas de prêt à son propre établissement**
- *Quand* on prête un équipement rattaché à HPMB vers HPMB, *alors* c'est refusé.

**R6 — Transfert impossible si prêté ou réformé**
- *Étant donné* un équipement prêté, *quand* on le transfère, *alors* c'est refusé : « enregistrez d'abord son retour ».
- Un équipement réformé ne se transfère pas.

**R7 — Date de retour prévue**
- Obligatoire, et strictement postérieure à aujourd'hui. Sinon : refus.

**R8 — Droits par rôle (garde-fou d'interface, pas une sécurité réelle)**

| Action | coordination / mcp | biomedical | resp_bloc |
|---|---|---|---|
| Changer l'état (actif ↔ en panne) | oui | oui | oui, si l'équipement est rattaché à son établissement |
| Ouvrir, démarrer, clore une maintenance | oui | oui | non |
| Prêt, retour | oui | oui | non |
| Transfert | oui | non | non |
| Remise en stock | oui | oui | non |
| Réformer | oui | oui | non |

- *Étant donné* Julien FABRE (biomédical), *quand* il transfère un équipement, *alors* c'est refusé : « seule la coordination peut transférer ».

**Changements d'état manuels** (décidé au lot 2)

| Depuis | Vers (manuellement) |
|---|---|
| Actif | En panne, Réformé (et En stock par l'action « Remettre en stock », R11) |
| En panne | Actif, Réformé |
| En stock | Actif, Réformé |
| En maintenance | aucun : on en sort par la clôture de la maintenance (R9) |
| Réformé | aucun |

On ne réforme pas un équipement prêté (enregistrer d'abord son retour). Un prêt ne change pas l'état : un équipement en stock prêté reste « En stock ».

**R9 — Cycle de maintenance et état**
- Démarrer une maintenance (`a_faire` → `en_cours`) passe l'équipement en `en_maintenance`.
- Clore avec `conforme` : l'équipement passe `actif`. Si la maintenance est du type périodique de son type d'équipement, `prochaine_maintenance` = date de réalisation + périodicité.
- Clore avec `non_conforme` : l'équipement passe `en_panne`.
- Une maintenance curative ne recalcule pas `prochaine_maintenance`.
- Précisions décidées au lot 4 :
  - On planifie une maintenance (statut `a_faire`) pour aujourd'hui ou plus tard, jamais dans le passé.
  - Une seule maintenance `en_cours` à la fois par équipement.
  - On ne démarre pas et on ne clôt pas la maintenance d'un équipement prêté : il faut d'abord enregistrer son retour.
  - Un équipement réformé n'a plus de maintenance.
  - La date de réalisation est celle du jour de la clôture.
  - La prochaine échéance affichée est la plus proche entre `prochaine_maintenance` et les maintenances planifiées `a_faire`.
- *Étant donné* un endoscope (contrôle qualité tous les 90 jours) dont le contrôle est en cours, *quand* on le clôt conforme le 08/12/2026, *alors* il redevient actif et sa prochaine échéance est le 08/03/2027.

**R10 — Unicité**
- Le numéro de série et le numéro d'inventaire sont uniques. Une création en doublon est refusée.

**R11 — Remise en stock**
- Seul un équipement `actif` sans prêt ouvert peut être remis `en_stock`. Un équipement en panne doit d'abord repasser `actif` (après réparation) ; un équipement prêté doit d'abord être rendu.
- Un équipement `en_stock` repasse `actif` par un simple changement d'état.

---

## 4. Écrans

Mise en page inspirée de la GMAO actuelle : barre latérale bleue (`bleu-almaviva`) avec le logo, en-tête avec recherche et sélecteur d'utilisateur fictif, contenu sur fond `surface`.

1. **Tableau de bord** `/`
   - Cartes des établissements favoris de l'utilisateur (étoile pour ajouter ou retirer) : nombre d'équipements, en panne, maintenances en retard, prêts en retard.
   - Trois alertes chiffrées groupe : maintenances en retard, maintenances dans 15 jours, prêts en retard. Un clic ouvre la liste filtrée.
2. **Équipements** `/equipements`
   - Filtres type, établissement, état (réformés masqués par défaut) et recherche libre (libellé, marque, modèle, n° de série, n° d'inventaire). Filtres dans l'URL.
   - Colonnes : n° d'inventaire, libellé, marque et modèle, établissement, état (étiquette), prêt en cours, prochaine maintenance (en rouge si dépassée).
3. **Fiche équipement** `/equipements/[numero]`
   - En-tête : libellé, n° d'inventaire, étiquettes type et état, établissement et localisation, n° de série.
   - Bandeau d'alerte si maintenance dépassée ou prêt en retard.
   - Boutons d'action selon le rôle : changer l'état, nouvelle maintenance, prêter, enregistrer le retour, transférer, remettre en stock.
   - Onglets : Général, Maintenances, Prêts, Historique.
   - Les refus s'affichent dans un message d'erreur lisible, avec le code de la règle.
4. **Maintenances** `/maintenances` : à venir (15 jours par défaut) et en retard, filtrables par établissement.
5. **Nouvel équipement** `/equipements/nouveau` : formulaire, numéro d'inventaire généré.

Hors V1 : planning annuel, scanner, export PDF, onglets de fiches multiples, photos, documents.

---

## 5. Outils MCP (`/api/mcp`)

Authentification : en-tête `Authorization: Bearer <MCP_TOKEN>`. Sans clé valide, réponse 401. Toutes les actions sont faites sous l'utilisateur « Claude (MCP) ».

| Outil | Paramètres | Réponse |
|---|---|---|
| `equipements` | `type?`, `etablissement?` (code ou nom), `etat?` | Liste (n° d'inventaire, libellé, marque, modèle, établissement, état, prêt en cours, prochaine maintenance) + décompte par établissement et par état |
| `preter` | `equipement` (n° d'inventaire), `destination` (code ou nom d'établissement), `retour_prevu` (date AAAA-MM-JJ), `service?` | Le prêt créé, ou le refus avec son code et son message |
| `maintenances_a_venir` | `jours?` (15 par défaut), `etablissement?` | Deux listes : à venir dans le délai, en retard |

Les outils appellent les fonctions de `src/lib/metier/`, jamais la base directement.

---

## 6. Données fictives (seed)

- 4 établissements, 5 types, 4 utilisateurs.
- Environ 40 équipements : environ 25 endoscopes (Olympus, Pentax, Fujifilm), environ 15 autres équipements.
- Situation de démo garantie :
  - des endoscopes en panne sur au moins trois sites ;
  - au moins deux endoscopes actifs et à jour à HPMB (pour le prêt réussi) ;
  - un endoscope en panne à HPMB (refus R1) ;
  - un endoscope à la maintenance dépassée à HPMB (second refus R1) ;
  - un prêt ouvert déjà en retard ;
  - des maintenances dans les 15 prochains jours ;
  - un historique de quelques mois sur la plupart des fiches.
- Dates relatives à la date du seed, pour que la démo reste valable quel que soit le jour.

---

## 7. Lots de travail (en solo, dans l'ordre)

Chaque lot se termine par un push sur `main`, donc un déploiement Vercel vérifié.

| Lot | Contenu | Fini quand |
|---|---|---|
| **0. Socle** | Projet Next.js, charte (tokens, mise en page, sélecteur d'utilisateur), dépôt GitHub, projet Vercel, schéma et seed Supabase | Page d'accueil Almaviva en ligne qui affiche le nombre d'équipements lu en base |
| **1. Consulter** | Liste filtrée, recherche, fiche en lecture (onglets Général, Maintenances, Prêts, Historique) | On retrouve n'importe quel équipement et son passé |
| **2. Prêter et transférer** | Fonctions métier R1 à R8, R11 et leurs tests ; prêt, retour, transfert, remise en stock, changement d'état depuis la fiche | Tous les tests passent ; un prêt refusé affiche sa règle |
| **3. Serveur MCP** | Les 3 outils, la clé `MCP_TOKEN`, la connexion depuis Claude | Le scénario de démo marche depuis Claude, en production |
| **4. Maintenances** | R9, ouverture, démarrage, clôture, page Maintenances | Clore un contrôle conforme recalcule la prochaine date |
| **5. Tableau de bord** | Favoris, alertes chiffrées | Le tableau de bord reflète le seed |
| **6. Démo** | Relecture, réinitialisation du seed, répétition chronométrée | 3 minutes sans accroc |

Le serveur MCP passe avant les maintenances : dès le lot 3, la démo imposée est jouable, même si le reste n'est pas fini.

---

## 8. Points ouverts

- Nom complet de l'établissement HPMV.
- Périodicités réelles par type d'équipement (90 et 365 jours sont des hypothèses).
- Types « Nouvel endoscope » et « Retour suite réparation » vus dans la GMAO actuelle : à ajouter ou non.
- Droits par rôle : à confirmer avec Nathalie.
