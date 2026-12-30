# BudgetSoft — Supradoctrine fonctionnelle

**Version : 2026-12-29**

Ce document est normatif. Il précise et, en cas de contradiction, prévaut sur les formulations historiques de `BUDGETSOFT_DOCTRINE.md`, `docs/DOCTRINE_BUDGETSOFT.md` et des doctrines de modules antérieures.

L'audit détaillé des valeurs partagées entre modules est conservé dans `docs/AUDIT_VALEURS_TRANSVERSALES_20260906.md`. Les règles ci-dessous en constituent la traduction normative.

## 1. Hiérarchie fonctionnelle

La hiérarchie est :

`BudgetSoft → modules BudgetSoft → Cerbère → Cerbère Express`

- **BudgetSoft** est le système maître.
- **Cerbère** est un module de BudgetSoft, spécialisé dans le pilotage quotidien et la trésorerie à court terme.
- **Cerbère Express** est une vue / sous-module spécialisé de Cerbère.
- Une règle propre à Cerbère ne devient jamais implicitement une règle générale de BudgetSoft.
- Cerbère Express hérite de la supradoctrine BudgetSoft puis de la doctrine Cerbère ; il ne peut les contredire que par une règle explicitement validée et strictement limitée à son périmètre.

## 2. Règle générale : date comptable

Sauf doctrine explicitement validée pour un module, **la date comptable est la vérité temporelle commune de BudgetSoft**.

Elle gouverne notamment :

- l'affichage des opérations réalisées ;
- l'affichage des opérations futures ;
- les soldes et soldes prévisionnels bancaires ;
- les historiques et statistiques ;
- les rapprochements et agrégations ordinaires.

Une opération dont la date comptable est future reste une **opération future** dans les modules généraux, même si Cerbère peut déjà la considérer comme engagée selon sa doctrine propre.

## 3. Principe fondamental : hors Cerbère, BudgetSoft est déterministe

**Cerbère est le seul module autorisé à introduire une lecture volontairement non comptable d'une CB différée.**

Partout ailleurs dans BudgetSoft, il n'y a pas de doctrine métier concurrente à la comptabilité : il n'y a que des données d'entrée, des règles explicites et des calculs déterministes.

Autrement dit :

- même données sources + même date de référence + même version moteur = **même résultat** ;
- un solde, un capital restant dû, un encours, un patrimoine net, un total de dépenses, une échéance future ou un agrégat ne doit jamais dépendre du module qui l'affiche ;
- ces grandeurs ne sont pas des « interprétations » : ce sont des **valeurs mathématiques canoniques** ;
- si deux modules affichent deux valeurs différentes pour la même grandeur et la même révision, il s'agit d'un **bug**, jamais d'une différence de doctrine légitime.

L'unique exception métier est la lecture anticipée des CB différées par Cerbère : Cerbère peut considérer comme déjà engagée une dépense qui n'est pas encore comptabilisée par la banque. Cette exception reste strictement locale à Cerbère et Cerbère Express.

## 4. Exception strictement locale : CB dans Cerbère

Cerbère et Cerbère Express sont les seuls modules autorisés à appliquer une lecture anticipée des cartes bancaires à débit différé.

Cette exception répond à la question : **qu'est-ce qui est déjà dépensé / engagé pour le pilotage, même si la banque ne l'a pas encore comptabilisé ?**

Elle ne change jamais :

- la date comptable de l'opération ;
- son statut dans les modules généraux ;
- son appartenance aux opérations futures ;
- la vérité bancaire utilisée par le prévisionnel de trésorerie.

## 5. Double rôle des CB dans Cerbère

Une CB différée possède deux lectures simultanées, sans créer deux opérations.

### 5.1 Rôle analytique / pilotage

La dépense peut consommer une enveloppe pilotable selon sa **date d'achat** et la règle M / M+1 ci-dessous.

### 5.2 Rôle bancaire / trésorerie

La même dépense impacte la trésorerie selon sa **date comptable / date réelle de débit bancaire**.

Le double rôle est intentionnel ; le double comptage est interdit.

## 6. Règle M / M+1 et molettes

Pour une CB déjà engagée :

### CB appliquée à M

- Elle compte dans **M**, qu'elle appartienne ou non à une catégorie pilotée par une molette.
- Si elle relève d'une catégorie à molette, elle consomme en plus l'allocation correspondante de M.
- Si elle ne relève pas d'une molette, elle affecte M sans être transformée artificiellement en dépense pilotable.

### CB appliquée à M+1

- Elle appartient à **M+1** pour son impact de cycle.
- Elle n'affecte le **pilotage de M** que si elle relève d'une catégorie effectivement pilotée par les molettes de M.
- Si elle n'est pas contrôlée par une molette, elle ne doit pas être imputée artificiellement au pilotage de M.

En résumé :

| Situation | Effet sur M | Effet sur M+1 | Molette M |
|---|---|---|---|
| CB appliquée à M, pilotable | oui | seulement impact bancaire éventuel, sans double catégorie | oui |
| CB appliquée à M, hors molette | oui | seulement impact bancaire éventuel, sans double catégorie | non |
| CB appliquée à M+1, pilotable dans M | oui pour le pilotage | oui pour l'impact du cycle | oui |
| CB appliquée à M+1, hors molette | non pour le pilotage | oui | non |

Le code ne doit donc jamais réduire cette logique à un simple booléen `appartientAuMois`.

## 7. Une opération, plusieurs lectures

`Operations` reste l'unique base du Réel. Une CB ne doit jamais être dupliquée pour matérialiser son double rôle.

La même opération peut simultanément être :

- **future bancaire = oui** ;
- **engagée Cerbère = oui** ;
- **consommée dans une molette = oui ou non** selon sa catégorie et le cycle visé.

Les règlements techniques / agrégés de carte ne doivent pas recréer une dépense économique déjà portée par les achats unitaires.

## 8. Solde prévisionnel bancaire

Le solde prévisionnel appartient à la doctrine générale BudgetSoft, pas à la doctrine spéciale d'engagement Cerbère.

Conceptuellement :

`solde bancaire de référence + somme des flux futurs connus jusqu'à la date cible, selon leur date comptable`

Conséquences :

- une opération future au 07/09 doit affecter le solde prévisionnel au 07/09 ;
- elle ne doit pas apparaître comme opération réalisée avant cette date ;
- le fait qu'une CB soit déjà engagée pour Cerbère ne la rend pas comptabilisée dans les autres modules.

Le solde prévisionnel est donc un **calcul mathématique canonique**, non une estimation doctrinale de Cerbère, sauf composante future explicitement marquée comme estimation et séparée de la vérité comptable.

## 9. Principe obligatoire de développement

**Aucun correctif ni développement ne doit être réalisé isolément.**

Avant modification du code, appliquer cet ordre de contrôle :

1. **Supradoctrine BudgetSoft** — invariants communs.
2. **Doctrine du module concerné** — uniquement s'il existe réellement une règle spécialisée ; en pratique, l'exception structurante concerne Cerbère.
3. **Doctrine du sous-module** — si le module possède une vue spécialisée, par exemple Cerbère Express.
4. **Effets de bord sur les modules frères** — vérifier explicitement qu'une exception locale ne fuit pas vers eux.
5. **Registre des valeurs transversales** — vérifier si la donnée modifiée est déjà produite par un propriétaire canonique.

Une correction est considérée correcte seulement si elle respecte ces cinq niveaux.

## 10. Arbitres communs plutôt que règles recopiées

Les décisions structurantes doivent être centralisées dans des arbitres communs, puis consommées par les modules selon leur doctrine, notamment :

- opération comptabilisée à une date ;
- opération future à une date ;
- identification factuelle d'une CB ;
- date d'achat métier ;
- cycle bancaire d'impact ;
- engagement Cerbère ;
- impact CB sur M ;
- impact CB sur M+1 ;
- impact CB sur une molette ;
- calcul du solde réel par compte ;
- calcul du solde prévisionnel bancaire ;
- calendrier budgétaire 28 → 27 ;
- occurrences de charges fixes ;
- normalisation du Plan ;
- agrégats crédits/dettes.

Le but est d'éviter que plusieurs modules réimplémentent chacun une définition différente d'une même grandeur.

## 11. Contrôles de non-régression obligatoires

Toute modification liée aux dates ou aux CB doit au minimum vérifier simultanément :

- qu'une opération future reste cachée de la liste des opérations réalisées jusqu'à sa date comptable ;
- qu'elle apparaît bien dans les opérations futures ;
- qu'elle entre dans le solde prévisionnel à la bonne date comptable ;
- que Cerbère peut néanmoins reconnaître son engagement anticipé si elle répond à sa doctrine CB ;
- que M / M+1 sont correctement distingués ;
- que les molettes ne reçoivent que les dépenses qui leur appartiennent ;
- qu'aucune CB n'est comptée deux fois ;
- que Cerbère Express restitue les mêmes vérités Cerbère que son module parent, avec seulement sa spécialisation d'affichage / synthèse.

Pour toute valeur hors Cerbère, un test supplémentaire s'impose : **deux modules consommant la même valeur canonique doivent obtenir strictement le même nombre pour la même révision**.

## 12. Principe d'état global atomique

BudgetSoft doit tendre vers un **snapshot global unique**, et non vers une collection de snapshots indépendants par module.

Une révision BudgetSoft correspond à un état cohérent complet :

`mêmes feuilles sources + mêmes versions moteurs + même doctrine + même instant de calcul`

Elle doit porter au minimum :

- `revisionBudgetSoft` ;
- `genereLe` ;
- `versionDoctrine` ;
- versions des moteurs structurants ;
- agrégats transversaux ;
- résultats des modules dérivés.

**Tous les écrans affichés simultanément doivent provenir de la même révision.**

Un module ne doit pas mélanger une valeur issue d'un ancien snapshot avec une autre recalculée après coup.

## 13. Politique d'actualisation

La cible d'architecture est :

1. reconstruction globale automatique **toutes les 30 minutes** ;
2. reconstruction globale après une mutation fonctionnelle significative (import, modification d'opération, Plan, P0/Pn, charge fixe, crédit/dette, paramètres structurants, etc.) ;
3. bouton global `Actualiser` = reconstruire une nouvelle révision BudgetSoft ;
4. ouverture normale = **lecture du dernier snapshot global valide, sans recalcul transversal**.

Une reconstruction doit être atomique : l'ancienne révision reste visible tant que la nouvelle n'est pas complètement calculée et validée.

## 14. Registre normatif des valeurs transversales

Dès qu'une grandeur est utilisée par au moins deux modules, elle devient **transversale** et doit avoir un propriétaire canonique unique.

| Valeur transversale | Autorité / propriétaire cible | Règle normative |
|---|---|---|
| Opérations normalisées | socle Operations | `Operations` est la base unique du Réel ; une normalisation commune est réutilisée partout |
| Date comptable / futur-réalisé | arbitre temporel BudgetSoft | date comptable par défaut ; aucune UI ne redéfinit localement « futur » |
| Référentiel catégories | `Categories` | catégorie enregistrée + type enregistré font autorité |
| Calendrier budgétaire | service calendrier BudgetSoft | convention unique 28 inclus → 27 inclus |
| Solde réel par compte | service Comptes canonique | dernier solde bancaire certifié + mouvements postérieurs selon date comptable |
| Solde disponible global | agrégateur Comptes | somme des comptes du périmètre explicitement défini ; aucun recalcul local |
| Flux futurs bancaires | moteur Trésorerie canonique | collection normalisée unique des flux non encore inclus dans le solde réel |
| Solde prévisionnel | moteur Trésorerie canonique | solde réel canonique + flux futurs canoniques jusqu'à la cible |
| R0 | moteur Recettes maître | une seule valeur par cycle, réutilisée par Plan/Cerbère |
| CF0 / occurrences | moteur Charges fixes canonique | les échéances sont générées une fois ; réel rapproché remplace le prévu |
| P0 | budget maître | référence persistante unique ; Pn sont dérivés |
| Plan normalisé | moteur Plan | statut, date d'effet et impact sont normalisés une fois |
| Identification CB | arbitre BudgetSoft | champs structurés prioritaires ; heuristique texte seulement en secours d'import |
| Engagement CB M/M+1 | Cerbère | **seule exception non comptable** ; aucun autre module ne reprend cette logique |
| CB déjà engagée | Cerbère | calculée une fois et consommée par Cerbère Express |
| Revenus/dépenses constatés | agrégateur Operations | agrégats communs par période, sans rescanner/reclassifier différemment |
| Crédits amortissables | service Crédits | capital restant dû canonique |
| Revolvings | service Crédits | encours utilisé canonique distinct du plafond/disponible |
| Dettes hors crédit | service Dettes/Crédits | total actif canonique |
| Patrimoine net | module Patrimoine par composition | actifs + soldes financiers canoniques − dettes canoniques ; pas de recalcul de comptes ou crédits |
| Pluxee | service Pluxee | valeur dédiée, distincte du solde bancaire, publiée une fois dans la révision |
| Rapprochement CF0 | lien porté par Operations | le lien validé est la vérité ; les modules ne réinventent pas le rapprochement |

## 15. Interdiction des recalculs concurrents

Un module consommateur ne doit **jamais recalculer localement** une valeur inscrite au registre transversal, sauf audit temporaire explicitement marqué comme tel.

Exemples obligatoires :

- Dashboard, Patrimoine, Trésorerie et Cerbère consomment le même `soldeReelParCompte` ;
- Patrimoine ne refait pas `solde_initial + Operations` si le service Comptes a déjà établi le solde canonique ;
- Patrimoine ne resomme pas indépendamment Credits/Dettes si le service Crédits publie les agrégats ;
- Dashboard et Trésorerie ne régénèrent pas chacun leurs occurrences de CF0 ;
- Cerbère Express ne recalcule pas les engagements CB : il lit ceux de Cerbère ;
- aucune vue UI ne choisit elle-même entre plusieurs générations historiques d'un même moteur.

Les anciens moteurs peuvent subsister pendant la migration, mais **un seul point d'entrée final** doit être autoritaire dans une révision donnée.

## 16. Dépendances : sens unique

Les dépendances doivent suivre ce sens :

```text
Données maîtres
  ↓
Normalisation commune
  ↓
Valeurs transversales canoniques
  ↓
Moteurs métier
  ↓
Vues / UI
```

Une couche inférieure ne dépend jamais d'une valeur recalculée par une UI ou un module enfant.

En particulier :

- Cerbère dépend de BudgetSoft ; BudgetSoft ne dépend pas de Cerbère pour établir une vérité comptable générale ;
- Cerbère Express dépend de Cerbère ; Cerbère ne dépend pas de Cerbère Express ;
- Patrimoine dépend des agrégats Comptes/Crédits ; ces services ne dépendent pas de Patrimoine ;
- le solde prévisionnel peut consommer une hypothèse Cerbère uniquement pour une composante explicitement estimative du futur débit CB, jamais pour reconstruire le solde bancaire réel.

## 17. Invalidation et mutations

Toute écriture dans une source maître doit déclarer quelles valeurs transversales elle invalide. À terme, l'invalidation peut être globale pour rester simple et sûre.

Au minimum :

- modification/import `Operations` → soldes comptes, agrégats réel, trésorerie, Cerbère, analyses, patrimoine financier ;
- modification `Comptes/Parametres bancaires` → soldes, trésorerie, patrimoine, Cerbère ;
- modification `Categories` → agrégats analytiques, Cerbère, analyses ;
- modification `Charges_fixes` → CF0, trésorerie, Cerbère ;
- modification `Plan_*` → Plan normalisé, trésorerie, Cerbère ;
- modification `Credits/Dettes` → crédits/dettes, patrimoine, analyses concernées ;
- modification Pluxee → Pluxee et vues qui le présentent.

Une mutation ne doit jamais « réparer » directement plusieurs caches locaux divergents : elle invalide puis fait produire une nouvelle révision globale.

## 18. Audit architectural constaté au 06/09/2026

L'audit du dépôt a identifié plusieurs duplications à résorber :

1. **Solde bancaire** : calculé séparément dans Comptes et Dashboard ; Patrimoine utilise encore une formule différente basée sur `solde_initial + opérations`.
2. **CB** : identification et datation présentes dans plusieurs moteurs, avec coexistence d'une ancienne doctrine M→M+1 et de la nouvelle doctrine double rôle.
3. **Cycles** : `CycleService` porte la convention correcte 28→27, mais des replis locaux existent encore.
4. **Charges fixes** : génération d'occurrences répétée entre socle, Dashboard, Trésorerie et Cerbère.
5. **Crédits/dettes** : `CreditsDataV2` agrège déjà les valeurs alors que Patrimoine les resomme séparément.
6. **Trésorerie prévisionnelle** : plusieurs générations `TreasuryForecast*` coexistent ; elles doivent converger vers un seul point d'entrée final.
7. **Snapshots locaux** : Comptes, Operations et Cerbère Express ont des mécanismes indépendants pouvant représenter des révisions différentes.

Ces duplications sont désormais considérées comme **dette technique à résorber** ; elles ne doivent pas être reproduites dans de nouveaux développements.

## 19. Règle pour toute nouvelle fonctionnalité

Avant d'ajouter un calcul :

1. chercher si la grandeur existe déjà dans le registre transversal ;
2. si oui, consommer son propriétaire canonique ;
3. si non mais qu'elle sera utilisée par plusieurs modules, l'ajouter d'abord au registre ;
4. seulement ensuite développer le calcul dans un service commun ;
5. ajouter un test de cohérence inter-modules et, si nécessaire, une règle d'invalidation.

**Une nouvelle fonctionnalité ne doit jamais créer une deuxième vérité pour une grandeur existante.**

Hors de l'exception Cerbère/CB différée, **une différence de valeur entre modules est toujours une erreur de calcul, de source, de périmètre ou de révision — jamais une différence de doctrine légitime.**

## 20. Historisation des trajectoires

Le snapshot global courant et les snapshots historiques ont deux fonctions différentes.

- Le **snapshot opérationnel courant** sert à afficher rapidement un état cohérent de BudgetSoft ; il peut être remplacé par une révision plus récente.
- Le **snapshot historique** sert au futur module Analyse ; il fige les valeurs canoniques connues à un instant donné et ne doit jamais être recalculé rétroactivement avec un moteur plus récent.

Politique cible :

1. conserver au maximum un snapshot historique quotidien ordinaire ;
2. conserver en plus les états liés à des événements significatifs : import majeur, modification P0/Plan, crédit/dette, clôture de cycle ou demande explicite ;
3. conserver les snapshots de clôture de cycle et les références mensuelles sans écrasement ;
4. chaque archive porte au minimum `revisionBudgetSoft`, `genereLe`, `versionDoctrine`, versions moteurs utiles et valeurs transversales canoniques ;
5. l'historique sert à mesurer les trajectoires : trésorerie, endettement, encours revolving, patrimoine net, consommation budgétaire, précision des prévisions, évolution P0/P1 et autres agrégats ;
6. l'historique ne doit pas dupliquer les données sources complètes si les agrégats canoniques suffisent à l'analyse ; un payload compact complémentaire peut être conservé pour permettre l'audit ;
7. une évolution de code ou de doctrine ne réécrit jamais le passé : elle crée de nouvelles révisions comparables aux anciennes.

Ainsi, le module Analyse doit pouvoir distinguer une **évolution réelle de la situation** d'une **évolution du moteur de calcul ou de la doctrine**.

## 21. Dépendance économique Concerts / France Travail dans Rt1

La doctrine détaillée est définie au § 9.7 de `BUDGETSOFT_DOCTRINE.md`. **R0 n'est pas modifié automatiquement** : la référence France Travail (1 202,85 €) comprend déjà l'effet de deux cachets estimés, représentés par 300 € de Concerts. Cerbère est le **propriétaire unique** de l'ajustement de Rt1 selon l'écart entre les concerts retenus et la référence 300 €, avec une compensation indicative de 74,46 € par cachet de 150 €. La compensation est un **lissage économique**, non un recalcul juridique de l'ARE ni une modification des encaissements.

Le Rt1 corrigé respecte le plancher des recettes réellement constatées et des événements certains encore dus ; la composante France Travail prévisionnelle est bornée à zéro. Dashboard, Comptes, Trésorerie et snapshots consomment la même valeur Rt1 publiée, sans seconde logique concurrente. La mise en œuvre nécessite des simulations et audits de non-régression en TEST avant toute activation ; aucun snapshot historique ne doit être réécrit.


## 22. Unicité des occurrences de charges fixes impayées et date glissante (2026-10-18)

Une date d'échéance dépassée ne constitue pas une preuve de paiement. Les occurrences actives, exigibles et non réglées restent des obligations prévisionnelles, quel que soit le cycle de pilotage. Le moteur des échéances en est l'unique propriétaire : il préserve l'identité, le montant ajusté, la date théorique initiale et le statut de règlement ou d'annulation de chaque occurrence. Une date de pilotage glissante ne réécrit ni une date bancaire ni l'identité des échéances.

Chaque occurrence mensuelle nouvelle demeure distincte des occurrences antérieures impayées. La clôture se fonde sur le rapprochement prouvé avec un réel ou une décision explicite. Cerbère, le Dashboard et la Trésorerie ne sont jamais autorisés à générer des provisions concurrentes ; le Dashboard peut afficher les sommes dues encore non constatées mais ne les retranche pas de nouveau de CFT1 si elles sont déjà intégrées au canon. Les lignes de prévision n'ont pas valeur d'opérations réelles ; jamais de débit bancaire fictif.

La charge de copropriété de 550 € sert de cas test : CFT1 inclut déjà 550 € pour le cycle courant tandis que la projection bancaire place la dépense au 15 novembre, non confirmé par le nouveau syndic. L'état attendu est « 550 € impayés, échéance bancaire à confirmer », sans disparition du prévisionnel ni double comptage. Activation conditionnée à des audits et tests de non-régression en TEST, puis approbation distincte avant production.

## 23. Cerbère Express — coaching du budget commun (2026-12-27)

### Finalité du billet

Le billet aide le foyer à comprendre sa situation, à anticiper la prochaine difficulté et à choisir une action réaliste. Il commence par deux phrases au maximum et un seul conseil concret, chiffré si possible. Il reconnaît les progrès, distingue une dépense exceptionnelle d’une tendance et évite de culpabiliser. Une dépense mal classée appelle d’abord une vérification.

### Huit repères

1. **Hier.** Dépenses pilotables de la dernière journée terminée, selon la date d’achat pour les cartes.
2. **Sept jours.** Total des sept journées terminées, deux principaux postes et part à classer si significative.
3. **Rythme du cycle.** Comparer la part consommée de l’enveloppe pilotable (EP) à la part écoulée du cycle du 28 au 27, au même arrêté. Donner l’écart en euros. Un prorata indique un rythme. Seul un plafond explicitement défini permet de conclure à un dépassement hebdomadaire.
4. **Marge jusqu’à dimanche.** Limiter l’horizon à la fin du cycle. Répartir le reste positif de l’EP selon les jours restants, aujourd’hui inclus. Préserver les engagements et l’épargne protégée encore à déduire, une seule fois. Limiter le résultat à la marge de trésorerie vérifiée sur l’horizon. Sans projection fiable, qualifier le chiffre de simple repère budgétaire. Si l’EP est épuisée, chiffrer le dépassement sans afficher de droit à dépenser négatif.
5. **Liquidités.** Dater et séparer compte joint, cartes à débiter et épargne. Le billet commun ne cumule pas les soldes. Sur demande privée, un total de liquidités brutes exige des soldes synchronisés et des virements réconciliés. Le livret ne majore jamais l’EP.
6. **Risque de découvert.** Indiquer la date et le montant du point bas de la trajectoire quotidienne du compte joint jusqu’à la prochaine recette fiable. Signaler un minimum négatif. Une différence arithmétique isolée ne constitue pas une prévision.
7. **Prochaine recette.** Indiquer date, montant et degré de certitude. Distinguer encaissement et cycle financé. Une paie anticipée déjà encaissée ne peut plus être annoncée comme entrée future.
8. **Épargne.** Comparer la cible du cycle aux versements nets identifiés pour cet objectif. Distinguer somme réservée, épargne effectivement constituée et solde du livret. Neutraliser les virements techniques.

### Cadence et restitution

- Chaque jour, retenir les repères utiles en quatre lignes au plus avant le tableau. Conserver le détail de tous les postes, y compris ceux sans enveloppe. Distinguer allocation, réalisé, reste et dépassement. Ne jamais diviser par zéro.
- Le lundi, résumer la semaine close du lundi au dimanche avec recettes encaissées, débits réels, solde des flux et épargne identifiée séparément.
- Le 28, comparer les trois derniers cycles clos et nommer le poste dont la hausse en euros est la plus forte par rapport au cycle précédent. En cours de cycle, comparer des durées égales et des périmètres identiques.

### Fiabilité et confidentialité

Cerbère Express reprend les indicateurs de Cerbère et la trajectoire de trésorerie de la même révision. Les comparaisons historiques utilisent les agrégats vérifiés des modules responsables. Ne jamais additionner des instantanés cumulés. Respecter les règles de santé nette, de charges fixes, de dépenses non classées et de Pluxee. Exclure les prévisions du réalisé et les virements internes des recettes et dépenses. Ne pas déduire deux fois les cartes engagées.

Vérifier la fraîcheur des imports et la concordance des totaux au centime. Si les données principales divergent, suspendre le bilan et signaler le contrôle nécessaire. Une donnée complémentaire incertaine est omise ou indiquée comme telle, jamais remplacée par zéro. Le billet commun ne contient que des agrégats partageables. Les destinataires, autorisations d’envoi, durées et délais de surveillance relèvent des automatisations explicitement configurées. La présente règle ne les étend pas.

## 24. Filtre obligatoire avant toute réponse Cerbère (2026-12-29)

Cette règle complète les articles 5, 6 et 23. Elle s’applique au billet, aux réponses par mail et au chat, en français et en chinois. Avant de rédiger, identifier pour chaque question ou rubrique la décision recherchée, le périmètre, la période et la source compétente. Le canal ne détermine jamais le calcul.

### Quelle question est posée ?

- **Pilotage — Cerbère.** « Combien reste-t-il pour les courses ? » Reprendre le reste du poste sur le cycle concerné, avec son allocation et sa consommation. Un reste négatif est un dépassement. Pour le rythme quotidien, appliquer l’article 23. Une enveloppe disponible ne garantit pas la trésorerie.
- **Trésorerie — BudgetSoft.** « À combien serai-je en fin de mois ? » Donner le solde prévisionnel du compte joint à la fin du mois civil demandé. La fin de cycle est une autre échéance. Pour le découvert, consulter aussi le point bas daté. Le moteur BudgetSoft établit d’abord la trajectoire. Les annonces bancaires la précisent à titre provisoire, puis les écritures rapprochées confirment, modifient ou invalident les prévisions correspondantes. Ne jamais cumuler une prévision et sa réalisation ni reconstruire une trajectoire en soustrayant les seules cartes du solde courant.
- **Décision mixte — les deux.** « Peut-on consacrer 300 € à cet achat ? » Confronter l’effet sur le poste et l’enveloppe globale à l’effet sur le solde et le point bas jusqu’au débit et à la prochaine recette fiable. Présenter les deux résultats séparément, préciser les hypothèses et signaler la contrainte. Sans les deux contrôles, ne pas conclure que l’achat est soutenable.

### Contrôle avant restitution

Une carte différée est une seule opération. Vérifier la date d’achat, le cycle d’application et les molettes selon les articles 5 et 6. Une carte appliquée à M+1 ne consomme le budget de M que pour une catégorie pilotée en M. En trésorerie, retenir une seule sortie à la date de débit prévue puis constatée. Ne jamais additionner le détail des achats et leur règlement global pour le même périmètre.

Vérifier la date, la révision commune, le rapprochement et les droits de partage. Signaler les données de secours. Si la question est ambiguë, distinguer les deux lectures ou demander la précision qui change la réponse. Si la source nécessaire manque, nommer l’indicateur indisponible et limiter la réponse à ce qui est vérifié. Maintenir les critères de suspension de l’article 23.

## 25. Vocabulaire de référence de Cerbère — le solde (2026-12-30)

Règle validée par Patrick, applicable à l’assistant, au bulletin Cerbère Express et au bot Telegram `@CerbereBudgetSoftBot`, en français comme en chinois.

- **Solde** (余额), lorsque le terme n'est pas qualifié, désigne exclusivement le solde instantané du compte joint communiqué par Hello Bank (XPCD, `Hello_Soldes!B3:C3` pour la date et le montant). Afficher sa date et signaler toute donnée ancienne. « Quel est notre solde ? » appelle ce montant ; ce n’est ni le solde du livret ni le reste du budget.
- Le **solde comptable** (CLBD) est une donnée technique conservée dans BudgetSoft pour les contrôles et les rapprochements. Il n’est pas utilisé comme synonyme de solde dans les échanges courants avec le couple, sauf demande explicite de diagnostic.
- Le **solde prévu au [date]** (预计余额) reste une clôture de la trajectoire canonique calculée par BudgetSoft pour cette date, distincte du solde courant ; le **budget restant** (剩余预算) et l’**épargne** (储蓄) sont également distincts.
- Les mouvements en cours déjà intégrés au solde instantané ne doivent jamais être déduits une seconde fois. Une projection réconciliée en centimes et provenant de la même révision est nécessaire : ne pas substituer simplement le solde instantané à la base d'une trajectoire comptable si des flux risquent d’être omis ou comptés deux fois. En cas d’écart non résolu ou de données périmées, signaler la limite et appliquer les contrôles de publication de l’article 23.

La terminologie simplifiée ne change ni les écritures bancaires, ni les rapprochements, ni la propriété canonique des calculs de BudgetSoft. Les valeurs techniques restent accessibles dans le site BudgetSoft.
