# Déploiement sur Railway

## Prérequis
- Un compte GitHub (gratuit sur github.com)
- Un compte Railway (gratuit sur railway.app)

## Étape 1 — Pousser le code sur GitHub

Si votre code n'est pas déjà sur GitHub, créez un dépôt et poussez-y le code.

## Étape 2 — Créer le projet sur Railway

1. Connectez-vous sur [railway.app](https://railway.app)
2. Cliquez **New Project** → **Deploy from GitHub repo**
3. Sélectionnez votre dépôt
4. Railway détecte automatiquement le fichier `railway.json` et lance le build

## Étape 3 — Ajouter une base de données PostgreSQL

1. Dans votre projet Railway, cliquez **+ New** → **Database** → **Add PostgreSQL**
2. Railway crée la base et ajoute automatiquement `DATABASE_URL` à votre service

## Étape 4 — Ajouter les variables d'environnement

Dans votre service (pas la base de données), allez dans **Variables** et ajoutez :

| Variable | Valeur |
|---|---|
| `PORT` | `8080` |
| `NODE_ENV` | `production` |
| `ADMIN_PASSWORD` | _(votre mot de passe admin)_ |
| `SESSION_SECRET` | _(une chaîne aléatoire longue)_ |
| `STRIPE_SECRET_KEY` | _(votre clé Stripe)_ |
| `YAHOO_EMAIL` | _(votre email Yahoo)_ |
| `YAHOO_APP_PASSWORD` | _(votre mot de passe d'application Yahoo)_ |

> `DATABASE_URL` est ajouté automatiquement par Railway à l'étape 3.

## Étape 5 — Déployer

Railway lance le build automatiquement. Une fois terminé, votre site est en ligne à l'URL fournie par Railway (ex: `mon-app.up.railway.app`).

## Domaine personnalisé (optionnel)

Dans l'onglet **Settings** → **Networking** → **Custom Domain**, vous pouvez lier votre propre domaine.

## Coût

Railway offre 5 $ de crédit gratuit par mois, ce qui couvre un petit site avec base de données.
