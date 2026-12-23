# BudgetSoft · Politique de confidentialité

**Connexion bancaire en lecture seule** · Mise à jour du 23 décembre 2026

BudgetSoft est un outil privé de suivi du budget familial. Le titulaire utilise le connecteur pour consulter ses comptes et choisir les opérations à intégrer à son budget.

## Quelles données transitent et où ?

Après autorisation auprès de la banque, Enable Banking transmet au connecteur la liste des comptes accessibles. Pour le compte choisi, le connecteur demande les soldes et les opérations récentes. Ces informations peuvent inclure des identifiants de compte, des dates, des montants, des devises, des libellés et des références.

Le connecteur affiche les résultats dans le terminal de l’ordinateur. Le titulaire choisit ensuite les opérations qu’il importe dans BudgetSoft. Les données importées sont enregistrées dans le classeur Google Sheets utilisé par BudgetSoft via Google Apps Script. Leur accès dépend des autorisations de partage du classeur et de l’application.

## Conservation et suppression

La version actuelle du connecteur demande une autorisation d’une heure au maximum. L’expiration de cette autorisation laisse intacts les imports et les copies déjà effectués. Le titulaire peut interrompre les consultations et gérer les autorisations auprès de sa banque. Il peut effacer les lignes importées dans le classeur, supprimer ses exports et vider l’historique du terminal et du presse-papiers. Les sauvegardes et historiques de versions dépendent des services utilisés.

## Confidentialité et contact

Cette page publique ne reçoit aucune opération bancaire. Ne publiez jamais de relevé, de clé privée ou de code de connexion dans le dépôt. Pour une question concernant un import, contactez directement la personne qui administre le classeur familial par le canal privé habituel. Le contact de protection des données de l’application est renseigné dans Enable Banking.

Pour les traitements propres à chaque prestataire, consultez les informations de votre banque, la [politique de confidentialité d’Enable Banking](https://enablebanking.com/privacy/) et celle de [Google](https://policies.google.com/privacy?hl=fr).

[Conditions d’utilisation](terms.md)
