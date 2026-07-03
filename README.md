# Recyclis — Plateforme de signalement et valorisation des déchets

Vos déchets, notre mission, notre avenir.

Application 100% **HTML / CSS / JavaScript vanilla** (aucun framework, aucune
étape de build). Les données (comptes, signalements, annonces) sont stockées
dans le `localStorage` du navigateur : la démo fonctionne donc immédiatement,
sans base de données ni serveur applicatif.

## Quatre profils, quatre tableaux de bord

- **Particulier (ménage / café)** — signale un déchet (catégorie, kg, photo,
  position, prix de vente optionnel), suit son historique de collectes par
  matériau et le statut de chaque signalement (**en attente → accepté →
  collecté**).
- **Professionnel (hôtel / restaurant)** — même tableau de bord, avec en plus
  une planification automatique des collectes (actif / en pause + date de
  prochain passage) et un comparatif de ses volumes par matériau face à la
  moyenne du secteur hôtelier.
- **Collecteur** — se positionne sur la carte (géolocalisation ou position
  enregistrée), filtre les missions disponibles par type de déchet et
  distance max, et accepte/complète des missions triées par proximité.
  Pilote actif sur la région de **Sfax**.
- **Administration (Observatoire Recyclis)** — vue agrégée et anonymisée des
  flux du pilote Sfax : volumes recyclés, utilisateurs actifs, matériaux les
  plus recyclés, carte des flux et classement des zones.

## Modules

- **Connexion / Inscription** — accès protégé, aucune page interne n'est
  accessible sans compte ; le type de compte choisi à l'inscription détermine
  le tableau de bord affiché.
- **Tableau de bord** — score vert, CO2 évité, assistant IA personnalisé,
  historique des collectes par matériau.
- **Signaler un déchet** — formulaire + carte interactive (clic ou
  géolocalisation), analyse IA en direct (danger, CO2, score prévisionnel),
  prix de vente optionnel (publie automatiquement une annonce marketplace).
- **Carte** — tous les signalements de la communauté, filtrables par niveau
  de danger.
- **Marketplace** — annonces triées par catégorie, de la plus dangereuse à
  la moins polluante (toutes les annonces sont à prix fixe, sans don gratuit).
- **Observatoire** — statistiques globales et graphiques (volume par
  catégorie, CO2 cumulé, classement des contributeurs).
- **Missions collecteur** — carte + liste des missions disponibles triées
  par distance, filtres par type de déchet.
- **Observatoire Recyclis** — tableau de bord administrateur du pilote Sfax.

## Lancer le projet

Le site est statique : il n'y a rien à installer. Deux façons de le lancer,
de la plus simple à la plus complète.

### Option 1 — Ouvrir directement le fichier (le plus rapide)

Double-cliquez sur `index.html` (ou clic droit → Ouvrir avec → votre
navigateur). Tout fonctionne, y compris la connexion et le stockage des
données.

### Option 2 — Servir le dossier en local (recommandé pour la carte)

Certains navigateurs restreignent la géolocalisation en mode `file://`. Pour
un rendu identique à un environnement de production, servez le dossier avec
un petit serveur statique :

```bash
# avec Node.js déjà installé
npx serve .
# puis ouvrez l'URL affichée (ex. http://localhost:3000)
```

ou, si vous avez Python :

```bash
python -m http.server 8080
# puis ouvrez http://localhost:8080
```

## Accès démo pour le jury

Sur la page de connexion, quatre comptes de démonstration sont accessibles
en un clic, un par profil :

- **🎬 Client — Ménage / Café** (`demo@recyclis.tn` / `demo123`) — historique
  de signalements, score vert, données de carte/marketplace.
- **🏨 Hôtel Les Oliviers — professionnel** (`contact@lesoliviers.tn` /
  `oliviers123`) — basé à Hammamet, avec planification automatique des
  collectes et comparatif sectoriel.
- **🚚 Collecteur — pilote Sfax** (`collecteur@recyclis.tn` /
  `collecteur123`) — missions disponibles à Sfax, triées par proximité.
- **🏛️ Administration — Recyclis** (`admin@recyclis.tn` / `admin123`) —
  observatoire agrégé du pilote Sfax.

## Notes Green IT

- Aucune bibliothèque CSS/JS superflue : une seule dépendance externe
  (Leaflet, ~40 Ko gzip) pour l'affichage des cartes, chargée via CDN.
- Les photos jointes aux signalements sont redimensionnées côté navigateur
  avant stockage (moins de poids, moins de bande passante).
- Les graphiques de l'Observatoire et du tableau de bord sont du SVG généré
  à la volée, sans bibliothèque de visualisation.
- Un seul fichier CSS partagé, du JavaScript modulaire par responsabilité
  (`db.js`, `ai.js`, `auth.js`, `util.js`) réutilisé sur toutes les pages.

## Structure du projet

```
index.html            Page d'accueil publique (4 profils)
login.html             Connexion (+ 4 accès démo)
signup.html             Inscription (avec choix du type de compte)
dashboard.html          Tableau de bord particulier / professionnel
signaler.html           Formulaire de signalement + carte + prix
carte.html              Carte de tous les signalements
marketplace.html         Marketplace par catégorie
observatoire.html        Statistiques et graphiques (vue globale)
collecteur.html          Missions du collecteur (carte + liste + filtres)
admin.html               Observatoire Recyclis (vue administration)
assets/css/style.css     Design system partagé
assets/js/util.js        Fonctions utilitaires (dont distanceKm)
assets/js/db.js          Données (localStorage) + référentiel catégories
assets/js/ai.js          Moteur "Smart IA" (règles déterministes)
assets/js/auth.js        Authentification, rôles, navbar applicative
assets/img/logo.png       Logo Recyclis
```
