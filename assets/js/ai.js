/* ==========================================================================
   Recyclis — Moteur "Smart IA" (100% règles, embarqué, sans API externe)
   Volontairement simple et lisible : un ensemble de formules déterministes
   qui simulent une recommandation intelligente sans dépendance réseau,
   ce qui est aussi un choix Green IT (aucun appel externe, aucun coût serveur).
   ========================================================================== */

const AI_TIPS = {
  piles:      "Les piles contiennent des métaux lourds (mercure, cadmium). Isolez-les dans un contenant fermé et privilégiez une collecte rapide.",
  deee:       "Les DEEE contiennent des composants recyclables à forte valeur (cuivre, terres rares). Ne les cassez pas : la collecte entière maximise la valorisation.",
  medical:    "Déchet à risque sanitaire : conditionnement étanche obligatoire et collecte prioritaire par une filière agréée.",
  chimique:   "Produit chimique : conservez l'emballage d'origine et évitez tout mélange avant la collecte.",
  huiles:     "Les huiles usagées peuvent être transformées en biodiesel : stockez-les dans un bidon fermé, à l'abri de la chaleur.",
  metal:      "Bon potentiel de valorisation immédiate : la ferraille triée se revend facilement sur la marketplace.",
  plastique:  "Rincez et compactez les contenants plastiques pour réduire le volume de transport (moins de trajets = moins de CO2).",
  textile:    "Les textiles en bon état peuvent être réemployés plutôt que recyclés : vérifiez avant de signaler comme déchet.",
  papier:     "Gardez le papier/carton au sec : l'humidité réduit fortement sa valeur de recyclage.",
  verre:      "Le verre se recycle à l'infini sans perte de qualité : séparez le verre coloré de l'incolore si possible.",
  organique:  "Idéal pour le compostage local : envisagez un compost de proximité en plus du signalement.",
};

function getAiTip(categoryId) {
  return AI_TIPS[categoryId] || "Merci pour ce signalement, notre équipe l'analyse.";
}

function estimateCo2(categoryId, qteKg) {
  const c = getCategory(categoryId);
  return Math.round(c.co2Factor * (qteKg || 0) * 10) / 10;
}

/**
 * Score vert /100 — pondération volontairement transparente :
 *  40% impact CO2 cumulé, 25% régularité (nb de signalements),
 *  20% diversité des catégories traitées, 15% taux de déchets valorisés.
 */
function computeGreenScore(userId) {
  const mine = DB.getSignalements().filter((s) => s.userId === userId);
  if (mine.length === 0) return 0;

  const co2Total = mine.reduce((sum, s) => sum + (s.co2Estime || 0), 0);
  const co2Score = Math.min(1, co2Total / 250);                 // 250kg CO2 ~ score plein
  const volumeScore = Math.min(1, mine.length / 15);              // 15 signalements ~ score plein
  const distinctCats = new Set(mine.map((s) => s.categorie)).size;
  const diversityScore = Math.min(1, distinctCats / 6);
  const collectes = mine.filter((s) => s.statut === "collecte").length;
  const tauxValorise = mine.length ? collectes / mine.length : 0;

  const score = 40 * co2Score + 25 * volumeScore + 20 * diversityScore + 15 * tauxValorise;
  return Math.round(Math.min(100, score));
}

function totalCo2Saved(userId) {
  const mine = DB.getSignalements().filter((s) => !userId || s.userId === userId);
  return Math.round(mine.reduce((sum, s) => sum + (s.co2Estime || 0), 0) * 10) / 10;
}

/**
 * Score prévisionnel : simule le score vert si un signalement en cours de
 * saisie (catégorie + quantité) était validé — utilisé en direct sur le
 * formulaire "Signaler" pour donner un retour immédiat à l'utilisateur.
 */
function predictScoreWithNew(userId, categoryId, qteKg) {
  const current = DB.getSignalements().filter((s) => s.userId === userId);
  const c = getCategory(categoryId);
  const simulated = current.concat([{
    userId, categorie: categoryId, statut: "en_attente",
    co2Estime: estimateCo2(categoryId, qteKg),
  }]);

  const co2Total = simulated.reduce((sum, s) => sum + (s.co2Estime || 0), 0);
  const co2Score = Math.min(1, co2Total / 250);
  const volumeScore = Math.min(1, simulated.length / 15);
  const distinctCats = new Set(simulated.map((s) => s.categorie)).size;
  const diversityScore = Math.min(1, distinctCats / 6);
  const collectes = simulated.filter((s) => s.statut === "collecte").length;
  const tauxValorise = collectes / simulated.length;

  const score = 40 * co2Score + 25 * volumeScore + 20 * diversityScore + 15 * tauxValorise;
  return Math.round(Math.min(100, score));
}

/**
 * Message personnalisé affiché dans l'encart "Assistant IA" du tableau de bord.
 */
function generateAiInsight(userId) {
  const mine = DB.getSignalements().filter((s) => s.userId === userId);
  if (mine.length === 0) {
    return "Bienvenue sur Recyclis ! Faites votre premier signalement pour recevoir des recommandations personnalisées et voir votre score vert évoluer.";
  }
  const byCat = {};
  mine.forEach((s) => { byCat[s.categorie] = (byCat[s.categorie] || 0) + s.quantiteKg; });
  const topCat = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];
  const c = getCategory(topCat[0]);
  const co2 = totalCo2Saved(userId);
  return `Vous avez principalement signalé du "${c.label}" (${Math.round(topCat[1])} kg). ${getAiTip(c.id)} Au total, vous avez contribué à éviter environ ${co2} kg de CO2.`;
}
