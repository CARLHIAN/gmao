# Intent — GMAO simplifiée (Grand atelier Logimed, projet 5)

## En une phrase

Savoir où est chaque équipement biomédical du groupe, dans quel état, quand passe sa prochaine maintenance, et le prêter ou le transférer entre établissements sans jamais se tromper.

## Pourquoi

La coordination groupe prête et transfère des équipements (surtout des endoscopes) entre établissements. Une erreur coûte cher : prêter un endoscope en panne, ou dont le contrôle qualité est dépassé, l'envoie au bloc alors qu'il ne devrait pas servir. Aujourd'hui, l'information est dispersée entre ce que remontent les responsables de bloc, les fiches mises à jour par les biomédicaux et le pointage de la coordination.

La V1 doit rendre cette erreur impossible : l'application refuse le prêt, et elle dit pourquoi.

## Pour qui, dans l'ordre

1. **La coordination groupe** : prêter, transférer, remettre en stock, en sachant ce qui est disponible.
2. **Les biomédicaux** : voir les maintenances à venir et en retard, les ouvrir et les clore.
3. **Les responsables de bloc** : signaler qu'un équipement de leur établissement est en panne ou de nouveau actif.

## Ce qui compte

- **Une règle n'est écrite qu'une fois.** L'écran et Claude (via le serveur MCP) passent par les mêmes fonctions métier, et refusent donc exactement les mêmes demandes.
- **Tout est tracé.** Chaque changement d'état garde qui, quand, l'ancien et le nouvel état.
- **Rien n'est stocké qui puisse se contredire.** « Prêté » et « en retard » se déduisent des prêts ouverts et des dates ; ils ne sont pas des champs à tenir à jour.
- **Des refus lisibles.** Un refus cite la règle et le fait qui bloque (« en panne depuis le 02/12/2026 »), jamais un simple « erreur ».

## Ce qu'on démontre (3 minutes)

1. L'URL de production sur Vercel : tableau de bord, liste filtrée, fiche d'un endoscope.
2. Depuis Claude : « Combien d'endoscopes sont en panne, par établissement ? Prête un endoscope disponible de Beauregard au bloc d'un autre site jusqu'à vendredi. »
3. Depuis Claude : le prêt d'un endoscope en panne, que l'application refuse en citant la règle. Puis on montre le prêt réussi et sa trace dans la fiche.

## Ce que la V1 ne fait pas

Authentification réelle, stocks de consommables, contrats fournisseurs, achats, données financières, planning annuel des endoscopes, scanner de code-barres, export PDF, photos et documents, connexion à la GMAO existante.

## Contraintes de l'atelier

- Next.js (écrans et API), Supabase, Vercel, dépôt GitHub public.
- Serveur MCP avec `mcp-handler` sur `/api/mcp`, 3 outils.
- Données 100 % fictives : personnes et numéros de série inventés, téléphones en 01 99 00 xx xx.
- Charte Almaviva Santé (tokens et composants fournis par le design system).
- Projet mené seul : le travail est découpé en lots séquentiels, chacun déployé avant le suivant.
