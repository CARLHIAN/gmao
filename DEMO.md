# Démo — GMAO simplifiée (3 minutes)

Production : https://gmao-eta.vercel.app · Serveur MCP : `/api/mcp` (outils `equipements`, `preter`, `maintenances_a_venir`).

## Avant la démo (le jour même)

1. **Réinitialiser les données** : dans Supabase, ouvrir **SQL Editor**, coller tout `supabase/seed.sql`, ne rien sélectionner, puis **Run**.
   Les dates du seed sont relatives au jour où on le lance : il faut le relancer le jour de la démo.
2. **Navigateur** : ouvrir https://gmao-eta.vercel.app, choisir **Claire MOREAU · Coordination groupe** en haut à droite.
   Garder un deuxième onglet sur `/equipements/HPMB-0103`.
3. **Claude** : ouvrir une **nouvelle session** dans l'onglet Code, dans le dossier `C:\Projet_Claude\Design`.
   Taper `/mcp` : **gmao** doit être « connecté ».
   Pendant la répétition, répondre **« Toujours autoriser »** quand Claude demande d'utiliser un outil gmao : pas d'interruption le jour J.
4. Taille de police : agrandir le navigateur et la conversation (Ctrl +) pour la salle.

## Déroulé

| Temps | Où | Ce qu'on fait | Ce qu'on dit |
|---|---|---|---|
| 0:00 – 0:40 | Application | **Tableau de bord** : les 3 alertes, les cartes HPMB et HPVY (favoris de Claire). Clic sur **Prêts en retard** → HPMV-0303, prêté à la Clinique des Pins, en retard. | « Le parc biomédical des 4 établissements, en direct depuis Supabase. Chaque chiffre ouvre la liste qui le justifie. » |
| 0:40 – 1:00 | Application | **Équipements**, filtre Type = Endoscope. Ouvrir **HPMB-0103** : en panne depuis le 02/12. | « Un endoscope en panne à Beauregard. Retenez-le. » |
| 1:00 – 1:50 | Claude | Prompt 1 (ci-dessous). Claude appelle `equipements`, donne le décompte, choisit un endoscope prêtable de HPMB et appelle `preter`. | « Claude utilise les outils MCP de l'application, pas la base directement. » |
| 1:50 – 2:30 | Claude | Prompt 2 : prêt de HPMB-0103. **Refus R1** cité par l'application. | « C'est l'application qui refuse, avec la règle et la raison. Claude ne peut pas la contourner. » |
| 2:30 – 3:00 | Application | Recharger le tableau de bord, ouvrir la fiche de l'endoscope prêté → onglet **Historique** : « Claude (MCP) · Prêt ». | « Tout est tracé, y compris les actions de Claude. » |

### Prompt 1 (imposé par l'atelier)

> Combien d'endoscopes sont en panne, par établissement ? Prête un endoscope disponible de Beauregard au bloc d'un autre site jusqu'à vendredi.

Réponse attendue : 1 endoscope en panne sur chacun des 4 sites (CLNP, HPMB, HPMV, HPVY), puis le prêt d'un endoscope prêtable de HPMB (HPMB-0101, 0102, 0105, 0107 ou 0108) jusqu'au vendredi qui suit.
Si Claude demande quel site choisir, répondre : « Val d'Yerres ».

### Prompt 2 (la règle qui refuse)

> Prête maintenant HPMB-0103 au bloc du Val d'Yerres jusqu'à vendredi.

Réponse attendue : `Refusé (R1) : HPMB-0103 est en panne depuis le 02/12/2026.`

Variante si on a le temps : HPMB-0104 → `Refusé (R1) : la maintenance de HPMB-0104 est dépassée depuis le …`.

## Si quelque chose ne marche pas

- **Claude ne voit pas l'outil gmao** : `/mcp` pour reconnecter. Sinon, montrer le refus dans l'application : fiche HPMB-0103 → **Prêter** → même message `Refusé (R1)`. La règle est la même pour l'écran et pour Claude.
- **Le prêt de la répétition est encore là** (l'équipement est « déjà prêté », R2) : relancer `seed.sql`, ou utiliser un autre endoscope prêtable.
- **Le site ne répond pas** : en local, `npm run dev` dans `gmao`, puis http://localhost:3000.
