## Correction des faux positifs — essai BEP_TOULOUSE_DEMOCRATIE (4 décembre 2026)

Le rapport du test (3 904 images/fichiers, 1 952 JPEG et 1 952 TIFF) présentait **613 anomalies brutes**, dont **592 affirmations injustifiées de fascicules « absents du récolement »** alors qu'aucun récolement n'était validé. Ce cas révélait un défaut du diagnostic d'exhaustivité, qui interprétait l'absence de source comme une absence documentaire. La comparaison au récolement n'est désormais exécutée qu'avec un récolement exploitable ; sans celui-ci, le contrôle n° 34 affiche **NON EFFECTUÉ**. Les contrôles internes des images restent actifs.

Le rapport annonçait également **1 184 fascicules** en comptant deux fois les mêmes dossiers de consultation et de conservation, pour **592 fascicules logiques**. La synthèse et le rapport dédupliquent désormais les identifiants de fascicules JPEG/TIFF. Les alertes de périodicité ne sont plus classées sous « vues en trop » ; l'étiquette indique désormais **irrégularité de périodicité**. Ces corrections ne masquent aucun défaut réellement observé.

Des tests vérifient explicitement l'absence de faux positif sans récolement, son activation avec un récolement validé et le comptage d'un seul fascicule logique pour ses images JPEG et TIFF.

# Mélanisoft — évolution du 4 décembre 2026

## Ajustements ergonomiques et mode rapide — 4 décembre 2026

**Tableau unifié :** ses quatre colonnes ont désormais des largeurs fixes et explicites (13 % origine, 26 % élément concerné, 34 % constat, 27 % statut/commentaire), un minimum de 1 150 px, et un défilement horizontal contenu dans le tableau sur les écrans étroits. Le texte des fichiers peut se couper aux séparateurs sans écraser les autres colonnes. Les sélecteurs et commentaires exploitent toute leur cellule.

**Analyse technique facultative :** case « Effectuer l'analyse technique des images » dans « Contrôle et exports », **décochée par défaut**. En mode rapide, le programme continue l'inventaire, les contrôles de dossiers/noms/dates, les correspondances JPEG/TIFF, la comparaison au récolement, la périodicité, la détection des fichiers très petits par leur taille et la sélection ISO par titre ; il **omet** la lecture approfondie des images de l'échantillon (dimensions, DPI, histogrammes, EXIF/IPTC/ICC). Ces contrôles sont marqués **NON EFFECTUÉ** et non **OK** ou **NON APPLICABLE**. Le rapport, la synthèse et le message final signalent cette limitation. En cochant la case et en relançant l'analyse, le moteur technique historique s'exécute. Le contrôle visuel humain reste à effectuer dans les deux modes.

La case de mode rapide ne modifie **ni le nombre de vues tirées ni les seuils ISO Ac/Re**. La sauvegarde des décisions humaines fonctionne dans les deux modes.


## Périmètre

Nouvelle version de travail de `Melanisoft_finition_rose.html`, sur la branche **`feature/melanisoft-suivi-controle`**. La branche principale et les versions Gallicasoft restent inchangées.

Cette première étape transpose de Gallicasoft **l'ergonomie et la traçabilité humaine**, sans modifier les règles de contrôle de fichiers ni la logique d'échantillonnage ISO.

## Interface

- **Fond blanc pur** (`#FFFFFF`), bandeau supérieur **bordeaux profond** (`#64162D`) avec « MÉLANISOFT » en blanc. Contrastes, typographie éditoriale et séparateurs discrets.
- **Contrôles effectués automatiquement** repliés par défaut, désormais répartis en cinq familles métier : sources/récolement, dates/arborescence, fichiers et correspondance JPEG–TIFF, qualité technique/métadonnées, échantillonnage et restitution. Tous les contrôles historiques sont conservés.
- **Rapport de contrôle qualité** conservé intégralement, dans un volet replié par défaut.
- **Tableau unifié de vérification** : filtre par origine (anomalies/ISO), statut et recherche. Une anomalie consolidée conserve sa nature, les constats et le nombre d'occurrences ; les vues de l'échantillon associées au même fascicule sont détaillées dans sa ligne. Les vues de l'échantillon indépendantes ont leur propre ligne.

## Suivi du travail

- Statuts : « Non vérifié », « À contrôler », « Contrôlé — conforme », « Contrôlé — anomalie confirmée », « Contrôlé — sans suite ».
- Statut et **commentaire** par fascicule présentant une anomalie ; statut, commentaire et **huit cases de contrôle visuel** par vue de l'échantillon ISO. Cocher une étape ne signifie **pas** que la vue est conforme.
- Compteurs séparés des anomalies contrôlées et des vues ISO contrôlées.
- Sauvegarde locale de navigateur *lorsqu'elle est disponible*, et **export/import JSON `Melanisoft_suivi_controle.json`** pour archiver et reprendre le travail sur un autre ordinateur.
- Périmètre du fichier de suivi vérifié par une empreinte calculée sur la liste des chemins de fichiers, leurs tailles, la configuration JPEG/TIFF et le fichier de récolement validé. Cette empreinte est un garde-fou contre les imports accidentels, **pas** une preuve cryptographique de l'identité des fichiers.
- Au nouveau lancement d'une analyse, l'ancien tirage peut être restauré **avant** les vérifications techniques : mêmes vues et même taille/répartition d'échantillon par titre. Reprise seulement si les images sont toujours admissibles et respectent la priorité TIFF / repli JPEG.
- Lors d'un réimport JSON **après** analyse, si le tirage précédent diffère de celui déjà contrôlé techniquement, l'interface demande de **relancer l'analyse**. Cela empêche de confondre résultats techniques et décisions portant sur des vues différentes.

## Ce qui n'a pas changé

- Moteur des contrôles de nommage, arborescence, récolement, périodicité, histogrammes, EXIF/IPTC/ICC, concordance JPEG–TIFF.
- Tirage ISO 2859-1 **niveau général II, NQA 1 %**, seuils d'acceptation/rejet Ac/Re et plans **séparés par titre**. Une vue logique est comptée une seule fois ; TIFF avant JPEG.
- Les trois exports historiques (points d'attention Excel, échantillon ALÉA Excel et rapport TXT). Ils n'ont **pas encore** été fusionnés en un classeur final, prévu dans une phase ultérieure. Le fichier JSON est la sauvegarde du **suivi effectué dans l'interface**, les classeurs existants restent des documents de contrôle distincts.
- Aucun statut humain ne valide automatiquement une livraison ni ne crée une réfection.

## Tests

`node tests/melanisoft/melanisoft-ui.test.cjs` exécuté par `.github/workflows/melanisoft-tests.yml`.

Vérifications : thème blanc/bordeaux, volets repliables, statuts et huit étapes ISO, tableau regroupant une anomalie et une vue du même fascicule, export/import de suivi, refus d'un suivi d'une autre livraison, invariant ISO (niveau II/NQA 1 %, code F et Ac 0 / Re 1 pour un lot de 120).

**À contrôler sur une livraison réelle** : réimport d'une campagne complète, validation des données IPTC/ICC, des marges et des doubles pages sur les originaux, ainsi que l'ergonomie avec plusieurs centaines de lignes.
