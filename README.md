# SoloRush · Journal de bord

Je note mon coucher, mon réveil, la qualité de ma nuit sur 10 et un commentaire. Le journal affiche mes nuits et leur durée moyenne. Je peux corriger ou supprimer une saisie.

## Lancer le projet

Avec Node.js 24 et MySQL démarré, lancer depuis la racine du projet.

```sh
npm ci
npm ci --prefix backend
npm ci --prefix frontend
npm run dev
```

Ouvrir [le journal](http://127.0.0.1:5173). La commande démarre React et Express ensemble. Les trois installations sont nécessaires seulement à la première utilisation ou si les dépendances changent.

Sur une nouvelle machine, créer la base avec `mysql -u root -p < backend/schema.sql`. Pour personnaliser la connexion, copier `backend/.env.sample` vers `backend/.env` et y renseigner les identifiants locaux.

## Dates et tests

Le journal garde l’heure de Paris. En octobre, pour une saisie entre 2 h et 3 h le jour du changement d’heure, il utilise le premier passage de cette heure.

Pour tester l’API démarrée, ouvrir le dossier `bruno` dans Bruno ou lancer `cd bruno` puis `bru run --env Local`. La collection crée sa propre nuit et la supprime à la fin.

Les fonctionnalités et les tâches du sprint figurent dans le [backlog](BACKLOG.md).
