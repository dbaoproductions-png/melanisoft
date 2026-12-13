# GALLICASOFT

GALLICASOFT compare le récolement final d’un prestataire de numérisation avec le fichier « état des livraisons » fourni par la BnF afin de contrôler l’intégration dans Gallica.

## Utilisation

1. Ouvrir `Gallicasoft_VERT.html` dans un navigateur récent. Ce nom distinct évite la réutilisation en cache de l’ancienne interface rose.
2. Sélectionner le récolement prestataire au format XLSX, CSV ou ZIP contenant un seul XLSX.
3. Sélectionner l’état Gallica au format XLSX ou CSV.
4. Vérifier les feuilles détectées automatiquement.
5. Lancer la comparaison.
6. Examiner les points d’attention et compléter le contrôle manuel sur l’échantillon.
7. Exporter le rapport HTML ou le classeur Excel.

Les fichiers sont traités localement dans le navigateur et ne sont pas envoyés sur un serveur.

## Contrôles automatiques

- détection des feuilles et des colonnes utiles ;
- prise en charge des dates Excel postérieures à 1900 et des dates textuelles antérieures à 1900 ;
- comparaison du nombre de fascicules ;
- comparaison du nombre total de pages ;
- recherche bidirectionnelle des dates attendues et intégrées ;
- déduction de la périodicité probable de chaque titre (quotidienne, hebdomadaire, mensuelle, etc.) ;
- regroupement des fascicules attendus non retrouvés en ruptures de régularité du calendrier ;
- extraction de l’année de tomaison, de l’édition éventuelle et du numéro de fascicule ;
- signalement des tomaisons absentes, mal structurées, répétées ou chronologiquement incohérentes ;
- signalement des dates Gallica absentes ou illisibles ;
- signalement des dates associées à plusieurs fascicules ;
- comparaison des pages produites et des pages valides par fascicule apparié ;
- contrôle des ID document numérique, URL Gallica, titre, cote et origine de la collection ;
- recherche des ID et URL dupliqués.

Une ligne Gallica sans date n’est jamais appariée arbitrairement à un fascicule attendu. Le rapport indique explicitement que certaines dates attendues non retrouvées peuvent correspondre à ces lignes non appariables.

## Contrôles manuels

Le guide 2024 demande une revue visuelle du calendrier et, sur une dizaine de fascicules, la concordance :

- du titre ;
- de la date ;
- de la tomaison ;
- de l’établissement de conservation ;
- de la cote.

Le contrôle automatique de la tomaison vérifie sa structure et sa cohérence interne. La concordance exacte de l’année, de l’édition et du numéro avec les mentions imprimées sur le fascicule reste un contrôle visuel.

Le classeur exporté contient les feuilles `Synthese`, `Regularite`, `Tomaisons`, `Points_attention`, `Echantillon_manuel` et `Consignes`.

## Jeu de référence 2022

Avec les fichiers fournis pour la campagne Arkhenum 2022, le résultat attendu est :

- 5 447 fascicules attendus ;
- 5 446 lignes Gallica ;
- 26 106 pages attendues ;
- 26 092 pages valides ;
- 34 lignes Gallica sans date exploitable ;
- 2 écarts certains de pagination ;
- 307 tomaisons à vérifier, dont 75 avec défaut de structure (45 valeurs absentes) et 232 présentant au moins une incohérence chronologique ;
- 378 points d’attention au total.

## Test

```bash
node Gallicasoft/tests/gallicasoft-core.test.cjs chemin/recolement.zip chemin/etat-gallica.xlsx
```


## Recette des périodes BnF et regroupements (branche de test — décembre 2026)

Le fichier « état Gallica » peut utiliser une date simple (ex. `19380301`) ou une
**période** (ex. `19380301-19380331`). Le contrôle suit le guide d’Occitanie Livre
& Lecture *Le contrôle des données numérisées dans Gallica – pas à pas* (31 juillet
2023), notamment le contrôle d'exhaustivité et les dates doubles (p. 5 à 12).

- La date ou période brute BnF est **conservée** ; l'analyse ne réécrit pas le classeur.
- Une date exacte est recherchée en priorité.
- Pour une période, une seule date du récolement située dans la période est
  rapprochée si aucune autre période ne la concurrence. Une date située **après**
  le début de la plage fait l'objet d'un point d'attention.
- Plusieurs références attendues sont rapprochées d'un même document Gallica
  seulement si leurs **pages produites totalisées** correspondent aux **pages
  valides** Gallica et que l'association n'est pas ambiguë.
  Ce regroupement reste un **point à vérifier sur le document numérisé**, et
  n'est jamais présenté comme une conformité documentaire automatique.
- Si plusieurs périodes sont candidates pour la même référence, le programme
  **n'invente aucun appariement** et conserve les entrées non rapprochées.
- Le calendrier est désormais recalculé **à partir des références réellement
  non rapprochées**, plutôt que des dates brutes des plages.
- Les contrôles de tomaison, les critères de contrôle manuel et le tirage des
  dix documents ne sont **pas modifiés** dans cette correction.

### Jeu réel de validation L’Arièjo

Deux classeurs de recette examinés hors dépôt : un récolement prestataire
(`REC23_OLL_AD09_…_LIVRAISON.xlsx`) et la feuille `l'ariejo` de
`synthese_inte23_ariege.xlsx`. L'analyse des dates et des paginations sur ces
classeur donne les correspondances attendues suivantes :

| Résultat de rapprochement | Nombre |
|---|---:|
| Dates simples identiques | 40 |
| Date attendue = début de la plage BnF | 69 |
| Date dans la plage mais début différent : à vérifier | 1 |
| Deux références dans un document BnF : à vérifier | 1 |
| **Documents Gallica appariés** | **111** |
| Références du récolement couvertes | **112** |
| Pages produites / pages valides | **555 / 555** |
| Références non rapprochées, dates et pages | **0** |

Cas particuliers à contrôler visuellement :
- Avril 1937 : date récolement `19370401`, période Gallica
  `19370331-19370430` (écart d'un jour).
- Mars 1938 : deux références du récolement `19380301` (2 vues)
  et `19380315` (8 vues) dans un document Gallica de 10 vues
  avec période `19380301-19380331`.

Ces rapprochements sont **techniques et documentaires, mais pas des décisions
de conformité**. Les originales sont nécessaires pour confirmer les dates
imprimées et l'opportunité du regroupement.

### Tests

Le test `Gallicasoft/tests/gallicasoft-core.test.cjs` contient des **données
synthétiques** couvrant les cas et les contre-exemples (pagination différente,
plages concurrentes, plusieurs fascicules à la même date), ainsi qu'un jeu de
volume 112/111 unités et 555 pages.

Les données réelles de numérisation et de récolement **ne sont pas versées au dépôt**.
La recette dans un navigateur local avec les deux classeurs réels et une
vérification visuelle restent nécessaires avant toute intégration à `main`.
