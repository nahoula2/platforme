/* ==========================================================================
   Recyclis — Couche de données (localStorage) + référentiel des catégories
   Aucune bibliothèque : le "backend" de cette démo est le stockage local du
   navigateur, ce qui permet de lancer l'app sans serveur ni base de données.
   ========================================================================== */

const DANGER_RANK = { critical: 4, serious: 3, warning: 2, good: 1 };

const DANGER_META = {
  critical: { label: "Très dangereux", badge: "badge-critical", icon: "☠️", hex: "#d03b3b" },
  serious:  { label: "Dangereux",       badge: "badge-serious",  icon: "🧪", hex: "#ec835a" },
  warning:  { label: "Modéré",          badge: "badge-warning",  icon: "⚠️", hex: "#d98a00" },
  good:     { label: "Faible impact",   badge: "badge-good",     icon: "🌱", hex: "#0ca30c" },
};

// Statut du cycle de vie d'un signalement : en_attente (déposé) -> accepte
// (pris en charge par un collecteur) -> collecte (déchet récupéré).
const STATUT_META = {
  en_attente: { label: "En attente", badge: "badge-pending",   icon: "⏳" },
  accepte:    { label: "Accepté",    badge: "badge-accepted",  icon: "🤝" },
  collecte:   { label: "Collecté",   badge: "badge-collected", icon: "✅" },
};

// co2Factor = kg de CO2 évité par kg de déchet valorisé (estimation pédagogique
// indicative inspirée d'ordres de grandeur ADEME, pas une valeur scientifique exacte)
const CATEGORIES = [
  { id: "piles",     label: "Piles & batteries",           icon: "🔋", danger: "critical", co2Factor: 5.0 },
  { id: "deee",       label: "Déchets électroniques (DEEE)", icon: "🖥️", danger: "critical", co2Factor: 4.0 },
  { id: "medical",    label: "Déchets médicaux",             icon: "⚕️", danger: "critical", co2Factor: 3.5 },
  { id: "chimique",   label: "Déchets chimiques / peinture", icon: "🧪", danger: "serious",  co2Factor: 3.0 },
  { id: "huiles",     label: "Huiles usagées",               icon: "🛢️", danger: "serious",  co2Factor: 2.5 },
  { id: "metal",      label: "Métaux / ferraille",           icon: "🔩", danger: "warning",  co2Factor: 2.0 },
  { id: "plastique",  label: "Plastique",                    icon: "🧴", danger: "warning",  co2Factor: 1.5 },
  { id: "textile",    label: "Textile",                      icon: "👕", danger: "good",     co2Factor: 0.6 },
  { id: "papier",     label: "Papier / carton",               icon: "📦", danger: "good",     co2Factor: 0.9 },
  { id: "verre",      label: "Verre",                        icon: "🍾", danger: "good",     co2Factor: 0.3 },
  { id: "organique",  label: "Organique / compost",           icon: "🍂", danger: "good",     co2Factor: 0.2 },
].sort((a, b) => DANGER_RANK[b.danger] - DANGER_RANK[a.danger] || b.co2Factor - a.co2Factor);

function getCategory(id) {
  return CATEGORIES.find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1];
}

// Quartiers de Sfax utilisés comme positions d'exemple dans les données de démo
const SFAX_PLACES = ["Sakiet Ezzit", "Route de Mahdia", "Sfax Ville", "Route de Gremda", "Thyna", "Sakiet Eddaier"];
function randomSfaxPlace(i) {
  return SFAX_PLACES[i % SFAX_PLACES.length];
}

const DB = {
  KEYS: {
    users: "recyclis_users",
    session: "recyclis_session",
    signalements: "recyclis_signalements",
    listings: "recyclis_listings",
    seeded: "recyclis_seeded_v4",
  },

  _get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  },
  _set(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  },

  getUsers() { return this._get(this.KEYS.users, []); },
  saveUsers(users) { this._set(this.KEYS.users, users); },
  findUserByEmail(email) {
    return this.getUsers().find((u) => u.email.toLowerCase() === String(email).toLowerCase());
  },
  addUser(user) {
    const users = this.getUsers();
    users.push(user);
    this.saveUsers(users);
    return user;
  },
  updateUser(id, patch) {
    const users = this.getUsers();
    const idx = users.findIndex((u) => u.id === id);
    if (idx >= 0) { users[idx] = { ...users[idx], ...patch }; this.saveUsers(users); }
    return users[idx];
  },

  getSession() { return this._get(this.KEYS.session, null); },
  setSession(userId) { this._set(this.KEYS.session, { userId }); },
  clearSession() { localStorage.removeItem(this.KEYS.session); },
  getCurrentUser() {
    const s = this.getSession();
    if (!s) return null;
    return this.getUsers().find((u) => u.id === s.userId) || null;
  },

  getSignalements() { return this._get(this.KEYS.signalements, []); },
  saveSignalements(list) { this._set(this.KEYS.signalements, list); },
  addSignalement(s) {
    const list = this.getSignalements();
    list.unshift(s);
    this.saveSignalements(list);
    return s;
  },
  updateSignalement(id, patch) {
    const list = this.getSignalements();
    const idx = list.findIndex((s) => s.id === id);
    if (idx >= 0) { list[idx] = { ...list[idx], ...patch }; this.saveSignalements(list); }
    return list[idx];
  },

  getListings() { return this._get(this.KEYS.listings, []); },
  saveListings(list) { this._set(this.KEYS.listings, list); },
  addListing(l) {
    const list = this.getListings();
    list.unshift(l);
    this.saveListings(list);
    return l;
  },

  /* ---------------- Données de démonstration ---------------- */
  seedIfEmpty() {
    if (this._get(this.KEYS.seeded, false)) return;

    // Nouveau vocabulaire de statuts (v2) : on repart d'une base propre plutôt
    // que de migrer d'anciennes valeurs, cette appli n'ayant pas de vraies
    // données de production à préserver.
    localStorage.removeItem(this.KEYS.users);
    localStorage.removeItem(this.KEYS.signalements);
    localStorage.removeItem(this.KEYS.listings);

    const demoUser = {
      id: "u_demo", nom: "Ahmed Demo", email: "demo@recyclis.tn",
      password: "demo123", ville: "Tunis", type: "particulier", dateInscription: daysAgo(48),
    };
    const users = [
      demoUser,
      { id: "u_ines", nom: "Ines Kallel", email: "ines@recyclis.tn", password: "demo123", ville: "Ariana", type: "particulier", dateInscription: daysAgo(70) },
      { id: "u_youssef", nom: "Youssef Trabelsi", email: "youssef@recyclis.tn", password: "demo123", ville: "Sousse", type: "particulier", dateInscription: daysAgo(35) },
    ];
    this.saveUsers(users);

    // Points répartis autour du Grand Tunis pour peupler la carte
    const base = { lat: 36.8065, lng: 10.1815 };
    const sample = [
      ["deee", 12, "u_demo", "en_attente"], ["piles", 3, "u_ines", "accepte"],
      ["medical", 8, "u_youssef", "en_attente"], ["chimique", 15, "u_demo", "accepte"],
      ["huiles", 20, "u_ines", "en_attente"], ["metal", 45, "u_youssef", "collecte"],
      ["plastique", 30, "u_demo", "accepte"], ["plastique", 18, "u_ines", "en_attente"],
      ["textile", 10, "u_youssef", "collecte"], ["papier", 25, "u_demo", "collecte"],
      ["verre", 14, "u_ines", "accepte"], ["organique", 22, "u_youssef", "en_attente"],
      ["deee", 6, "u_demo", "collecte"], ["metal", 33, "u_ines", "en_attente"],
      ["piles", 2, "u_youssef", "accepte"], ["papier", 40, "u_demo", "en_attente"],
      ["huiles", 9, "u_ines", "collecte"], ["organique", 16, "u_demo", "accepte"],
    ];
    const signalements = sample.map((row, i) => {
      const [cat, qte, userId, statut] = row;
      const c = getCategory(cat);
      return {
        id: uid("sig"),
        userId,
        categorie: cat,
        quantiteKg: qte,
        prix: null,
        lat: base.lat + (Math.random() - 0.5) * 0.16,
        lng: base.lng + (Math.random() - 0.5) * 0.16,
        adresse: randomSfaxPlace(i),
        description: "Signalement de démonstration",
        photo: null,
        statut,
        dangerNiveau: c.danger,
        co2Estime: Math.round(qte * c.co2Factor * 10) / 10,
        dateCreation: daysAgo(Math.floor(Math.random() * 29) + i % 5),
      };
    });
    this.saveSignalements(signalements);

    const listingSeed = [
      ["piles", "Lot de piles usagées triées", "300 unités triées, prêtes pour filière agréée.", 15, 45],
      ["deee", "Ordinateurs & écrans HS", "8 unités, composants récupérables.", 60, 180],
      ["medical", "Matériel médical à traiter", "Conforme DASRI, à enlever par filière agréée.", 20, 35],
      ["chimique", "Restes de peinture et solvants", "Bidons fermés, à valoriser en déchèterie spécialisée.", 25, 30],
      ["huiles", "Huile de friture usagée", "Bidons de 5L, filière biodiesel.", 50, 60],
      ["metal", "Ferraille et chutes métalliques", "Acier et aluminium mélangés.", 120, 210],
      ["metal", "Câbles cuivre à recycler", "Cuivre dénudé, bon rendement.", 18, 95],
      ["plastique", "Bouteilles PET compactées", "Ballots de 40kg, propres.", 80, 65],
      ["textile", "Vêtements et chutes de tissu", "Réutilisable ou effilochage.", 35, 40],
      ["papier", "Cartons d'emballage pliés", "Bonne qualité, secs.", 100, 55],
      ["verre", "Bouteilles en verre triées", "Verre incolore et coloré séparés.", 90, 20],
      ["organique", "Compost de marché", "Déchets verts et invendus alimentaires.", 150, 15],
    ];
    const listings = listingSeed.map((row, i) => {
      const [cat, titre, description, qte, prix] = row;
      const c = getCategory(cat);
      const ownerIds = ["u_demo", "u_ines", "u_youssef"];
      return {
        id: uid("lst"),
        userId: ownerIds[i % ownerIds.length],
        categorie: cat,
        titre, description,
        quantiteKg: qte,
        prix,
        dangerNiveau: c.danger,
        dateCreation: daysAgo(Math.floor(Math.random() * 20)),
      };
    });
    this.saveListings(listings);

    this._set(this.KEYS.seeded, true);
  },

  /* ---------------- Compte professionnel de démonstration (Hôtel) ---------------- */
  seedHotelIfMissing() {
    if (this.getUsers().some((u) => u.id === "u_oliviers")) return;

    this.addUser({
      id: "u_oliviers", nom: "Hôtel Les Oliviers", email: "contact@lesoliviers.tn",
      password: "oliviers123", ville: "Hammamet", type: "professionnel", dateInscription: daysAgo(96),
      planification: { actif: true, prochaineDate: daysAgo(-5) },
    });

    // Hammamet — volumes plus élevés, typiques d'un établissement hôtelier.
    // Dates fixées (pas aléatoires) pour garantir une tendance "ce mois vs
    // mois dernier" positive et stable sur le tableau de bord de démo.
    const base = { lat: 36.4000, lng: 10.6167 };
    const sample = [
      ["organique", 85, "collecte", 12], ["organique", 60, "accepte", 3],
      ["verre", 70, "collecte", 40], ["verre", 45, "accepte", 18],
      ["huiles", 35, "collecte", 50], ["huiles", 20, "en_attente", 2],
      ["papier", 55, "collecte", 22], ["textile", 25, "accepte", 28],
      ["plastique", 40, "en_attente", 6], ["metal", 15, "accepte", 33],
    ];
    sample.forEach((row, i) => {
      const [cat, qte, statut, ago] = row;
      const c = getCategory(cat);
      this.addSignalement({
        id: uid("sig"),
        userId: "u_oliviers",
        categorie: cat,
        quantiteKg: qte,
        prix: null,
        lat: base.lat + (Math.random() - 0.5) * 0.05,
        lng: base.lng + (Math.random() - 0.5) * 0.05,
        adresse: randomSfaxPlace(i),
        description: "Déchet d'exploitation hôtelière",
        photo: null,
        statut,
        dangerNiveau: c.danger,
        co2Estime: Math.round(qte * c.co2Factor * 10) / 10,
        dateCreation: daysAgo(ago),
      });
    });

    const hotelListings = [
      ["huiles", "Huile de friture usagée (restaurant)", "Production hebdomadaire régulière, filière biodiesel bienvenue.", 40, 45],
      ["verre", "Bouteilles en verre - bar & restaurant", "Verre coloré et incolore, gros volume mensuel.", 60, 15],
      ["organique", "Déchets organiques cuisine", "Épluchures et restes, disponibles quotidiennement pour compostage.", 90, 10],
    ];
    hotelListings.forEach((row) => {
      const [cat, titre, description, qte, prix] = row;
      const c = getCategory(cat);
      this.addListing({
        id: uid("lst"), userId: "u_oliviers", categorie: cat, titre, description,
        quantiteKg: qte, prix, dangerNiveau: c.danger, dateCreation: daysAgo(Math.floor(Math.random() * 15)),
      });
    });
  },

  /* ---------------- Compte collecteur de démonstration (pilote Sfax) ---------------- */
  seedCollecteurIfMissing() {
    if (this.getUsers().some((u) => u.id === "u_collecteur")) return;
    this.addUser({
      id: "u_collecteur", nom: "Sami Gharbi", email: "collecteur@recyclis.tn",
      password: "collecteur123", ville: "Sfax", type: "collecteur", dateInscription: daysAgo(60),
      position: { lat: 34.7398, lng: 10.7600 },
    });
  },

  /* ---------------- Compte administrateur de démonstration ---------------- */
  seedAdminIfMissing() {
    if (this.getUsers().some((u) => u.id === "u_admin")) return;
    this.addUser({
      id: "u_admin", nom: "Admin Recyclis", email: "admin@recyclis.tn",
      password: "admin123", ville: "Sfax", type: "admin", dateInscription: daysAgo(200),
    });
  },

  /* ---------------- Missions pilotes Sfax (pour la démo collecteur/admin) ---------------- */
  seedSfaxMissionsIfMissing() {
    if (this.getUsers().some((u) => u.id === "u_sfax1")) return;

    this.saveUsers(this.getUsers().concat([
      { id: "u_sfax1", nom: "Mohamed Ayari", email: "mohamed.ayari@mail.tn", password: "demo123", ville: "Sfax", type: "particulier", dateInscription: daysAgo(40) },
      { id: "u_sfax2", nom: "Salma Jaziri", email: "salma.jaziri@mail.tn", password: "demo123", ville: "Sfax", type: "particulier", dateInscription: daysAgo(55) },
      { id: "u_sfax3", nom: "Karim Bouzid", email: "karim.bouzid@mail.tn", password: "demo123", ville: "Sfax", type: "particulier", dateInscription: daysAgo(22) },
    ]));

    // Zones du pilote Sfax avec un point d'ancrage approximatif pour disperser les points sur la carte
    const zoneAnchors = {
      "Sfax Ville": { lat: 34.7398, lng: 10.7600 },
      "Sakiet Ezzit": { lat: 34.7950, lng: 10.7300 },
      "Route de Tunis": { lat: 34.7700, lng: 10.7500 },
      "Sfax Sud": { lat: 34.6900, lng: 10.7200 },
      "El Ain": { lat: 34.7500, lng: 10.6900 },
      "Thyna": { lat: 34.6600, lng: 10.6800 },
      "Route de Gremda": { lat: 34.7600, lng: 10.6700 },
    };

    const sample = [
      ["plastique", 25, "u_sfax1", "en_attente", "Sfax Ville"],
      ["papier", 30, "u_sfax2", "en_attente", "Sakiet Ezzit"],
      ["verre", 18, "u_sfax3", "en_attente", "Route de Tunis"],
      ["metal", 40, "u_sfax1", "accepte", "Sfax Sud"],
      ["organique", 22, "u_sfax2", "en_attente", "El Ain"],
      ["textile", 15, "u_sfax3", "collecte", "Thyna"],
      ["huiles", 12, "u_sfax1", "en_attente", "Route de Gremda"],
      ["plastique", 35, "u_sfax2", "en_attente", "Sfax Ville"],
      ["piles", 4, "u_sfax3", "en_attente", "Sakiet Ezzit"],
      ["papier", 28, "u_sfax1", "accepte", "Route de Tunis"],
      ["verre", 20, "u_sfax2", "en_attente", "Sfax Sud"],
      ["metal", 33, "u_sfax3", "en_attente", "El Ain"],
      ["organique", 45, "u_sfax1", "collecte", "Thyna"],
      ["chimique", 10, "u_sfax2", "en_attente", "Route de Gremda"],
      ["plastique", 27, "u_sfax3", "en_attente", "Sfax Ville"],
      ["textile", 19, "u_sfax1", "en_attente", "Sakiet Ezzit"],
    ];

    sample.forEach((row, i) => {
      const [cat, qte, userId, statut, zone] = row;
      const c = getCategory(cat);
      const anchor = zoneAnchors[zone];
      this.addSignalement({
        id: uid("sig"),
        userId,
        categorie: cat,
        quantiteKg: qte,
        prix: null,
        lat: anchor.lat + (Math.random() - 0.5) * 0.018,
        lng: anchor.lng + (Math.random() - 0.5) * 0.018,
        adresse: zone,
        zone,
        description: "Signalement pilote Sfax",
        photo: null,
        statut,
        dangerNiveau: c.danger,
        co2Estime: Math.round(qte * c.co2Factor * 10) / 10,
        dateCreation: daysAgo(Math.floor(Math.random() * 20) + i % 4),
      });
    });
  },
};

DB.seedIfEmpty();
DB.seedHotelIfMissing();
DB.seedCollecteurIfMissing();
DB.seedAdminIfMissing();
DB.seedSfaxMissionsIfMissing();
