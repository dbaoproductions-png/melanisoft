# Hello bank! dans BudgetSoft

Cette version est destinée au projet Apps Script lié au classeur personnel contenant Hello_Soldes. Les montants affichés dans le panneau bancaire proviennent de la banque. Les soldes calculés du journal et les enveloppes Cerbère restent indépendants. La prévision comprend déjà le montant net à venir. Le connecteur ne fournit pas son détail par carte.

## Téléphone Android

Conserver le connecteur actuel et ses adaptations. Copier les trois fichiers hello.mjs, sync.mjs et quotidien.sh de cette branche dans un nouveau sous-dossier de travail, puis utiliser ce dossier pour les commandes. Le script quotidien suppose que ces trois fichiers sont dans ~/budgetsoft/synchro. Ne jamais déposer la clé, les exports ou le profil dans Git.

    cd ~/budgetsoft/synchro
    node hello.mjs test
    node sync.mjs lier

Indiquer le chemin absolu du PEM existant. Sélectionner le compte courant et vérifier la durée proposée par la banque. Le mode lier demande au maximum 30 jours et conserve dans ~/.budgetsoft-hello les références locales et le dernier export. Le mode lire renouvelle uniquement cet export. La commande hello.mjs hello d'origine reste indépendante.

## Transfert privé

    pkg install rclone
    rclone config

Créer un stockage Google Drive nommé bsdrive, de portée drive.file, avec le compte propriétaire du classeur. Choisir un emplacement privé sans fichier budgetsoft-hello.json préexistant au premier envoi. Vérifier le compte avant toute transmission. Le transfert envoie uniquement un fichier contenant les soldes, sept jours de mouvements comptabilisés, un identifiant pseudonyme de compte et la date de collecte.

    node sync.mjs envoyer

Retrouver budgetsoft-hello.json dans Mon Drive. Garder son identifiant, entre /d/ et /view dans son lien. Ne pas partager le fichier. Si son identifiant change, refaire l'association.

## Application

1. Sauvegarder la version en service. Dans le projet lié au classeur, ajouter HelloSync.gs et HelloSyncUI.html. Reporter dans Index.html uniquement la ligne qui inclut HelloSyncUI avant la fermeture de body. Conserver les autres modules. L'import existant doit disposer de la simulation bancaire V2.
2. Restreindre l'application à soi-même dans le manifeste et les paramètres de déploiement. Vérifier et fermer les anciens déploiements anonymes éventuels. Ne pas exposer de données réelles dans un déploiement public.
3. Depuis l'éditeur, lancer bsHelloSetup_ et autoriser la lecture du fichier Drive, du classeur et la gestion du déclencheur. Saisir l'identifiant du fichier, vérifier le compte et le solde avant confirmation. Le script attend un seul compte courant actif. Il actualise Hello_Soldes!A12:A300 toutes les heures et à la demande. Les autres onglets ne sont pas modifiés par la synchronisation.
4. Mettre à jour le déploiement privé et ouvrir le tableau de bord. Vérifier les dates et les trois soldes. Le bouton Vérifier les opérations ouvre la simulation existante. Contrôler les doublons, les montants et les dates provisoires avant validation. Les mouvements ne sont jamais validés automatiquement. En cas d'interruption supérieure à sept jours, compléter la période manquante par relevé.

## Exécution quotidienne facultative

Avec l'application Termux:API compatible déjà installée, vérifier que le numéro de tâche 2612 est libre avant de le réserver.

    pkg install termux-api
    chmod 700 ~/budgetsoft/synchro/quotidien.sh
    termux-job-scheduler --pending
    termux-job-scheduler --job-id 2612 --script "$HOME/budgetsoft/synchro/quotidien.sh" --period-ms 86400000 --network any --persisted true

Contrôler ~/.budgetsoft-hello/etat.txt après exécution. Android peut différer une tâche. Si le consentement expire, refaire lier puis envoyer. Si le compte change, refaire l'association dans Apps Script.

## Arrêt

Annuler la tâche avec termux-job-scheduler --cancel --job-id 2612. Lancer bsHelloStop_ dans Apps Script pour retirer le déclencheur et l'association. La commande node sync.mjs oublier efface le profil local et son dernier export. Elle conserve le PEM, le fichier Drive, les données du classeur et le consentement bancaire. Révoquer ce dernier séparément si nécessaire.

## Tests locaux

Depuis budgetsoft, lancer node connecteurs/hello.mjs test et node tests/hello-sync.mjs. Le second accepte aussi deux chemins locaux en arguments, soldes.json puis operations.txt. Le test utilise des services et une interface simulés sans écriture sur le compte.
