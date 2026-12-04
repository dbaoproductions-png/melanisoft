## Identité visuelle Bordeaux & blanc pur (4 décembre 2026)

Le thème de **Gallicasoft** a été intégralement revisité en s'inspirant de la sobriété graphique des interfaces de collections muséales : **blanc pur (#FFFFFF)** pour le fond, les panneaux, les cartes et les tableaux, **bordeaux profond (#64162D)** pour la typographie structurante, les boutons, les filtres sélectionnés et les en-têtes de tableaux. Les états métier OK / alerte / erreur gardent des couleurs sémantiques discrètes et lisibles, sans colorer le fond des cartes.

La présentation utilise des séparateurs gris clairs, une typographie éditoriale pour les titres, des angles discrets, des contrastes renforcés et des interactions de focus accessibles. Le CSS conserve toutes les classes et identifiants utilisés par le moteur de contrôle. Le thème s'applique également à la **version HTML imprimable du rapport**. Les deux fichiers `Gallicasoft.html` et `Gallicasoft_VERT.html` sont synchronisés ; ce dernier conserve son **ancien nom de fichier** pour ne pas casser les habitudes ou les liens précédents, bien que l'interface soit désormais bordeaux. Aucun calcul, filtre, suivi humain ou export métier n'a été modifié par cette refonte.

## Interface unifiée de vérification — décembre 2026

Le **Rapport de contrôle qualité** est désormais intégré sous la **Synthèse du contrôle**, dans un volet HTML `details` **fermé par défaut**. Il peut être consulté à la demande ; l'export du rapport HTML reste disponible.

La **Liste consolidée des anomalies** et le **Contrôle manuel sur échantillon** sont maintenant un **tableau unifié de vérification**, avec :
- une seule recherche, des filtres communs par **origine** (tout / anomalies / échantillon) et **statut**, un seul menu de **contrôle humain** et une colonne de **commentaire** pour les fascicules échantillonnés ;
- les échantillons qui possèdent le même ID Gallica et la même cote qu'une anomalie sont signalés **sur la même ligne** (« Anomalie » et « Échantillon »), plutôt que répétés ; les anomalies distinctes d'un même document restent des constats individuels ;
- la case **Réfection OLL** reste limitée aux lignes des **anomalies**. Aucun échantillon ne produit automatiquement de demande de réfection ;
- bouton **Regénérer l'échantillon**, consignes de contrôle visuel accessibles dans un volet secondaire, et statistiques séparées des constats contrôlés et des fascicules échantillonnés.

Le fichier de suivi JSON, dans le **même format v1 rétrocompatible**, inclut maintenant les **statuts de l'échantillon, commentaires et liste des fascicules sélectionnés**. Réimporter ce JSON **après analyse du même corpus** restaure les mêmes fascicules et leurs décisions, y compris sur un autre navigateur. Le stockage local du navigateur demeure facultatif et peut être indisponible sur `file://`. Les exports Excel continuent à distinguer les onglets **Anomalies** et **Echantillon_manuel**, pour préserver leurs sources respectives ; leurs statuts sont synchronisés lorsqu'un fascicule est signalé dans les deux ensembles.

## Contrôle humain des anomalies et conservation du suivi (décembre 2026)

Le panneau **Contrôles effectués automatiquement** est fermé par défaut. À l'intérieur, les contrôles sont regroupés en **six familles métier** (sources ; exhaustivité et rapprochements ; dates/calendrier ; pagination ; tomaisons ; métadonnées/qualité technique). Les groupes s'ouvrent individuellement.

Dans **Liste consolidée des anomalies et points d’attention**, chaque constat comporte un menu **Contrôle humain** distinct de la coche « Réfection ». Les choix sont : « Non vérifié », « À contrôler », « Contrôlé — conforme », « Contrôlé — anomalie confirmée », « Contrôlé — sans suite ». On peut filtrer la liste selon le statut. Un compteur indique les constats contrôlés et les constats encore à traiter.

Les décisions sont associées à des **identifiants de constats** (cote, type, référence/ID, date et ligne source), plutôt qu'au simple numéro d'affichage, et au **périmètre du corpus chargé**. Gallicasoft essaie de les conserver dans le stockage local du navigateur et de les restaurer si le même corpus est réanalysé depuis ce navigateur. Selon les paramètres du navigateur ou l'ouverture via `file://`, le stockage local peut être indisponible : **exporter régulièrement le fichier `Gallicasoft_suivi_controles.json`** puis le **réimporter après avoir chargé et analysé le même corpus**. L'import vérifie la correspondance du corpus, refuse les fichiers d'un autre corpus et ne remplace jamais les données sources.

La colonne **État du contrôle humain** figure également dans l'onglet `Anomalies` du classeur Excel (avec liste déroulante Excel) et dans le rapport HTML. La synthèse Excel compte les constats contrôlés. Attention : le fichier XLSX est une **photographie exportée** du suivi, pas un mécanisme de synchronisation ; pour reprendre les statuts **dans Gallicasoft**, utiliser le fichier JSON. Les choix humains ne créent **jamais** de demande de réfection automatiquement.

## Trois nouveaux contrôles — Information méridionale, PAR 622 (décembre 2026)

Ces fonctionnalités sont **indépendantes des décisions de réfection** et n'altèrent ni les références livrées, ni les pages totales, ni les anomalies initiales.

- **Plages Gallica aberrantes** : dates inversées ou plages de plus de **366 jours** ne participent plus aux rapprochements automatiques. Une alerte spécifique « Plage de dates Gallica incohérente » est émise. Les dates vides restent des alertes distinctes. Les limites de 366 jours sont une règle de prudence configurable dans la fonction de validation, pas une preuve d'erreur bibliographique.
- **Compensation de pages entre deux fascicules rapprochés** : un déficit de pagination et un excédent exactement inverse entre deux dates distinctes espacées de **1 à 7 jours**, tous deux dans le même périodique, donnent une **hypothèse** de compensation lorsque la relation est unique. Les deux anomalies individuelles restent ouvertes ; une feuille Excel `Compensations_entre_fascicules` détaille les références, les quantités et le dossier de vérification. La détection précédente impliquant « Document absent » reste inchangée.
- **Séries de tomaisons** : au moins trois alertes de numéros répétés/régressifs rapprochées chronologiquement (écarts successifs d'au plus **14 jours** et même cote) peuvent être présentées dans un seul dossier de vérification. Toutes les lignes de `Anomalies` et de `Tomaisons` restent intactes. Les numéros des constats liés figurent dans `Dossiers_verification`.

**Principes de validation** : « rapproché » ne signifie pas « confirmé » ; aucune compensation ne transforme les chiffres ni ne produit de demande de réfection. Les indicateurs et export HTML signalent les plages non exploitables et les hypothèses de compensation. Les règles ont des tests de non-régression synthétiques, distincts des vérifications sur les originaux.

## Dossiers de vérification : éviter les doubles comptages

Le bandeau distingue désormais **constats automatiques** et **dossiers de vérification** : un dossier peut réunir plusieurs constats sur une même situation documentaire, sans supprimer ni valider ces constats. Le regroupement est volontairement strict : il s'applique aux couples vérifiés par le moteur de compensation de pagination (écart individuel de pages + document du fascicule suivant déclaré absent dans le récolement mais présent dans Gallica). Tous les autres constats restent des dossiers individuels tant qu'aucune relation n'est établie.

Chaque dossier porte un numéro `D001`, `D002`, etc. La table des anomalies dans l'application affiche son numéro de dossier. Le rapport HTML et le nouvel onglet Excel **Dossiers_verification** listent les numéros des constats liés, leur nature et la vérification à effectuer ; la feuille **Anomalies** conserve toutes ses lignes d'origine. Le contrôle des demandes de réfection continue de fonctionner **constat par constat**.

Par exemple, 29 constats comportant trois couples explicitement liés correspondent à **26 dossiers**, dont trois dossiers réunissant chacun deux constats. Ce chiffre est indicatif du jeu d'essai Hérault et doit être confirmé par une nouvelle exécution des sources.

## Déclarations « Document absent » et rapprochements de pagination (décembre 2026)

La comparaison ne traite plus les lignes du récolement portant la mention **« Document absent »** comme si elles n'existaient pas. Lorsqu'une ligne sans référence de livraison comporte une date valide et cette observation, elle est conservée à part dans `absentEntries`. Elle ne majore **ni les fascicules attendus effectivement numérisés ni les pages livrées**.

- Une déclaration d'absence et un document Gallica à date/plage concordante donnent un **écart de sources à vérifier**. Si ce document n'est associé à aucune référence livrée, l'anomalie « Document Gallica non rapproché » est remplacée par « Déclaré absent dans le récolement, présent dans Gallica », sans compter deux anomalies pour le même document.
- Les déclarations sans document Gallica et les rapprochements ambigus sont conservés dans le bilan, sans être considérés automatiquement comme une réfection à demander.
- Si un fascicule rapproché présente un déficit de pages et qu'un fascicule déclaré absent, daté de 1 à 14 jours après, est présent dans Gallica avec exactement le nombre de pages déficitaires, une **compensation possible** est proposée. Les écarts de pagination initiaux sont conservés ; l'outil ne transfère aucune page ni n'invente de correspondance.
- Les onglets **Absences_declarees** et **Compensations_pages** sont intégrés aux exports Excel. Le rapport HTML exporté présente ces contrôles ainsi que la distinction entre faits et hypothèses.

### Présentation du résumé

Le bandeau de synthèse est maintenant organisé en **exhaustivité**, **pagination**, **contradictions du récolement** et **autres contrôles**. Il indique le taux de rapprochement strict des références et des documents, le différentiel brut (qui ne suffit pas à prouver une erreur), les écarts individuels de pages, les déclarations d'absence contredites par Gallica et les alertes de tomaison. Les indicateurs n'assimilent jamais une hypothèse de compensation à une correction confirmée.

### Tomaisons partielles

Une mention **« Année 70 »** sans numéro est désormais classée **Information partielle**, de même qu'une mention **« Numéro 12 »** sans année. Une tomaison complètement vide, un libellé présent mais illisible ou une description composite incohérente restent signalés. Les règles de chronologie continuent d'être appliquées aux valeurs exploitables.

## Exhaustivité et regroupements documentaires

Le contrôle « Concordance des références après prise en compte des regroupements documentaires » ne se base plus sur la seule soustraction du nombre de références du récolement et du nombre de documents Gallica. Il est **OK** lorsque toutes les références et tous les documents ont un rapprochement strict, y compris si plusieurs fascicules ont été associés à un seul document par plage de dates et concordance de pages.

La différence brute reste conservée dans la synthèse, le rapport et le classeur Excel. Chaque regroupement demeure **ALERTE** dans le contrôle séparé « Regroupements documentaires à confirmer sur les originaux » : un résultat satisfaisant en exhaustivité ne valide donc **pas** automatiquement la pertinence documentaire du regroupement.

Quand des références ou documents restent sans rapprochement strict, la concordance est **ALERTE**, même si la différence brute est nulle et même si des correspondances probables ont été proposées (non confirmées). L'objectif est de supprimer les faux écarts arithmétiques sans supprimer les investigations documentaires.

## Interprétation métier des tomaisons (révision de décembre 2026)

Le contrôle facultatif des tomaisons distingue maintenant **erreur/alerte**, **information partielle** et **conforme**.

- Une simple mention « Numéro 12 » est une description valide pour des collections qui n'expriment pas leur année de tomaison. Elle est affichée **Information partielle**, sans réfection ni alerte liée à l'absence de « Année ».
- Une mention « Année » présente mais dépourvue de valeur, un numéro illisible, une tomaison vide ou des champs dupliqués restent de véritables points d'attention.
- La chronologie du numéro reste vérifiée même quand la publication ne renseigne que le numéro. Les renumérotations nécessitent un examen métier.
- Les anomalies d'année manifestement isolées sont signalées sur **l'entrée suspecte elle-même**. Les mêmes erreurs ne doivent plus être propagées mécaniquement sur l'entrée suivante.
- Une même année de tomaison n'entraîne pas automatiquement une recherche de doublons sur une période supérieure à 400 jours, afin de limiter les rapprochements artificiels entre séries très éloignées.
- Le rapport et le classeur distinguent les **alertes de tomaison** et les **mentions partielles non fautives**. L'original numérisé reste la référence pour décider s'il faut corriger la notice.

Ce traitement ne suppose pas que toute collection doive avoir un libellé « Année » ; les règles varient selon les périodiques et les pratiques descriptives.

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

## Correspondances probables (contrôle optionnel de validation métier)

Après les rapprochements stricts par date/plage, GALLICASOFT recherche parmi les références et documents restés sans rapprochement des dates distantes d'au plus **7 jours**, au sein de la même collection et avec **un nombre de pages strictement identique**. Une proposition doit être le **voisin le plus proche réciproque et unique** ; les ex æquo sont écartés. Ces correspondances candidates **ne modifient pas les totaux de rapprochement certain**, ni les anomalies initiales.

La section « Correspondances probables à confirmer » indique pour chaque couple les dates, le nombre de jours d'écart, le lien Gallica et un statut métier : « À vérifier », « Correspondance confirmée » ou « Correspondance écartée ». Les séries d'au moins trois décalages identiques et rapprochés dans le temps sont signalées ; elles restent des hypothèses et non des corrections automatiques.

Ces éléments sont conservés dans le rapport général HTML imprimable et dans l'onglet « Correspondances_probables » du classeur Excel. Les confirmations humaines ne transforment pas automatiquement ces hypothèses en demandes de réfection OLL ; le contrôleur conserve le dernier mot.

## Rapport général et exports

Les boutons d'export sont rassemblés en fin d'interface. Le rapport général présente le périmètre, la pagination, les dates, les contrôles optionnels et une conclusion métier distinguant anomalies automatiques, rapprochements proposés, confirmations humaines et demandes de réfection. Le classeur contient les bilans et anomalies complets, les correspondances probables, les réfections sélectionnées et l'échantillon manuel.

## Contrôles manuels

Le guide 2024 demande une revue visuelle du calendrier et, sur une dizaine de fascicules, la concordance :

- du titre ;
- de la date ;
- de la tomaison ;
- de l’établissement de conservation ;
- de la cote.

Le contrôle automatique de la tomaison vérifie sa structure et sa cohérence interne. La concordance exacte de l’année, de l’édition et du numéro avec les mentions imprimées sur le fascicule reste un contrôle visuel.

Le classeur exporté contient notamment `Synthese`, `Bilan_automatise`, `Anomalies`, `Correspondances_probables`, `Regularite`, `Echantillon_manuel`, `Consignes` et la feuille OLL `Demande réfection 712`. `Tomaisons` est ajouté si le contrôle facultatif est demandé. Les codes OLL sont conservés ou présentés dans `Codes_OLL` selon le choix du modèle.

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
