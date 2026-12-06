# Resto Campus : nouveau frontend

Ce dossier contient le projet complet. Seul le dossier `frontend/` a été refait.
`backend/`, `sql/` et les scripts d'origine sont identiques à votre version.

## Lancer l'application

Il n'y a rien à installer pour le frontend : ni npm, ni compilation, ni connexion Internet.

1. **Base de données et backend** : procédez comme d'habitude (voir `README.md`).
   Si vous avez un fichier `backend/src/main/resources/config.properties`, recopiez-le ici :
   il n'est pas fourni, car il contient vos identifiants MySQL.
   Le backend doit répondre sur `http://localhost:8080/uniresto`.
2. **Frontend** :
   - Windows : double-cliquez sur `start-frontend.bat` (Python requis).
   - macOS ou Linux : `./start-frontend.sh`
   - VS Code : ouvrez `frontend/index.html` avec l'extension Live Server.
3. Ouvrez **http://localhost:5500**.

Si l'ancienne interface s'affiche encore, videz le cache avec Ctrl + F5.

| Compte de test | E-mail | Mot de passe |
|---|---|---|
| Administrateur | admin@uniresto.tn | admin123 |
| Étudiant | sami.trabelsi@etudiant.tn | password |

## Organisation du code

```
frontend/
├── index.html            Connexion
├── pages/                admin.html et student.html
├── assets/               Logo et police (embarquée, licence OFL)
├── css/
│   ├── tokens.css        Couleurs, police, arrondis : changez l'identité visuelle ici
│   ├── base.css          Styles de base
│   ├── layout.css        Barre latérale, barre supérieure, grilles
│   ├── components.css    Boutons, tableaux, formulaires, dialogues, plateau
│   ├── charts.css        Graphiques
│   ├── pages.css         Styles propres à certaines pages
│   └── print.css         Impression
└── js/
    ├── api.js            Appels au backend (mêmes routes qu'avant)
    ├── login.js          Connexion
    ├── core/             Composants communs : DataTable, Modal, Forms, Charts, Shell...
    ├── admin/            Une page de gestion par fichier, plus store.js (données)
    └── student/          Pages de l'espace étudiant
```

**Ajouter une page** : appelez `Pages.add('nom', { title, render(root) { ... } })` dans un nouveau fichier,
chargez-le dans `pages/admin.html`, puis ajoutez le lien dans `nav` (`js/admin/main.js`).

## D'où viennent les chiffres

Toutes les données viennent du backend, aucune n'est inventée.

- Les **revenus** sont exprimés en crédits : c'est le total des commandes confirmées. La base ne contient pas de montants en dinars.
- Le backend donne les commandes et les mouvements **étudiant par étudiant**. Le dashboard fait donc une requête
  par étudiant, six à la fois, et garde le résultat une minute. Au-delà de quelques centaines d'étudiants,
  une route qui renvoie toutes les commandes en une fois serait préférable.
- **Personnel** : le backend n'a pas de route pour le personnel. La page affiche votre compte et le signale clairement.

## Corrections faites côté frontend

- Les accents sont correctement enregistrés (avant, « Soirée » devenait « SoirÃ©e » avec le serveur embarqué).
- Les promotions générales s'affichent dans les prix étudiants, comme le serveur les facture.
- Un ancien mot de passe erroné ne renvoie plus à la page de connexion.
- Un menu publié peut être modifié, tant qu'aucun étudiant n'a commandé dessus.
- Les textes saisis sont échappés avant affichage, ce qui évite l'injection de code dans les pages.

## À corriger côté backend avant une mise en production

Ces points existaient déjà et n'ont pas été modifiés, comme demandé.

1. `PUT /api/commandes/{id}/annuler` ne vérifie pas que la commande appartient à l'étudiant connecté :
   un étudiant peut annuler la commande d'un autre.
2. `GET /api/etudiants` renvoie aussi `motDePasseHash`, qui ne devrait jamais quitter le serveur.
3. `CorsFilter` accepte toutes les origines avec les cookies de session.

Pensez aussi à retirer le bloc « Comptes de démonstration » de `frontend/index.html`.

## Licences

Icônes : Lucide (ISC). Police : Instrument Sans (SIL Open Font License, texte dans `assets/fonts/`).
