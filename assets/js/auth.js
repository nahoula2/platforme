/* ==========================================================================
   Recyclis — Authentification (démo locale) + navbar applicative partagée
   Toute page protégée doit appeler requireAuth() (ou requireRole()) avant
   d'afficher son contenu.
   ========================================================================== */

// Navbar volontairement minimale : un rôle ne voit que ses actions clés.
// Les pages secondaires (carte, marketplace, observatoire pour un particulier
// ou un pro) restent accessibles depuis les "Actions rapides" du tableau de bord.
const NAV_LINKS_BY_ROLE = {
  particulier: [
    { id: "dashboard", href: "dashboard.html", label: "Tableau de bord" },
    { id: "signaler", href: "signaler.html", label: "Signaler un déchet" },
  ],
  professionnel: [
    { id: "dashboard", href: "dashboard.html", label: "Tableau de bord" },
    { id: "signaler", href: "signaler.html", label: "Signaler un déchet" },
  ],
  collecteur: [
    { id: "collecteur", href: "collecteur.html", label: "Missions" },
    { id: "marketplace", href: "marketplace.html", label: "Marketplace" },
  ],
  admin: [
    { id: "admin", href: "admin.html", label: "Observatoire Recyclis" },
  ],
};

function homeForUser(user) {
  if (!user) return "login.html";
  if (user.type === "collecteur") return "collecteur.html";
  if (user.type === "admin") return "admin.html";
  return "dashboard.html";
}

function requireAuth() {
  const user = DB.getCurrentUser();
  if (!user) {
    const page = encodeURIComponent(location.pathname.split("/").pop());
    location.href = "login.html?redirect=" + page;
    throw new Error("redirecting-to-login");
  }
  return user;
}

/** À utiliser sur les pages réservées à un rôle (collecteur.html, admin.html...). */
function requireRole(allowedTypes) {
  const user = requireAuth();
  if (!allowedTypes.includes(user.type)) {
    location.href = homeForUser(user);
    throw new Error("redirecting-wrong-role");
  }
  return user;
}

function redirectIfAuthed() {
  const user = DB.getCurrentUser();
  if (user) location.href = homeForUser(user);
}

function login(email, password) {
  const user = DB.findUserByEmail(email);
  if (!user || user.password !== password) return null;
  DB.setSession(user.id);
  return user;
}

function signup({ nom, email, password, ville, type }) {
  if (DB.findUserByEmail(email)) return { error: "Un compte existe déjà avec cet email." };
  const user = {
    id: uid("u"), nom, email, password, ville: ville || "", type: type || "particulier",
    dateInscription: new Date().toISOString(),
  };
  DB.addUser(user);
  DB.setSession(user.id);
  return { user };
}

function logout() {
  DB.clearSession();
  location.href = "login.html";
}

function initAppNavbar(activeId) {
  const user = DB.getCurrentUser();
  const el = document.getElementById("navbar-root");
  if (!el) return;
  const links = NAV_LINKS_BY_ROLE[user && user.type] || NAV_LINKS_BY_ROLE.particulier;
  el.innerHTML = `
    <div class="container">
      <a class="navbar-brand" href="index.html">
        <img src="assets/img/logo.png" alt="Recyclis">
        Recyclis
      </a>
      <nav class="navbar-links">
        ${links.map((l) => `<a href="${l.href}" class="${l.id === activeId ? "active" : ""}">${l.label}</a>`).join("")}
      </nav>
      <div class="navbar-user">
        <span>👋 ${escapeHtml(user ? user.nom : "")}</span>
        <button class="btn btn-outline btn-sm" style="color:#fff;border-color:rgba(255,255,255,.4)" onclick="logout()">Déconnexion</button>
      </div>
    </div>`;
}
