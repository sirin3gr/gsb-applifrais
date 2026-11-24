// ===========================================================================
// services/api.js — TOUT ce que le front dit à l'API passe par ici
// [GUIDE] Chapitre 6.2 : API_URL, session localStorage, fonction http() générique
//   (colle le jeton, centralise les erreurs), objets AuthAPI et FichesAPI.
// [CHANGÉ] Dans http() : le guide déconnecte sur TOUT 401. Problème : un login raté
//   renvoie aussi 401 (« Identifiants invalides ») et la page se rechargeait avant
//   d'afficher le message. On ne déconnecte donc que `if (res.status === 401 && token)`
//   (401 avec un jeton = session expirée ; sans jeton = simple login raté).
// [CHANGÉ] `corps.error || "Erreur " + res.status` : on affiche le message de l'API
//   (ex. « Identifiants invalides ») au lieu d'un texte générique.
// [À SAVOIR] localStorage est lisible par du JavaScript injecté (faille XSS) : c'est
//   le compromis du guide ; la vraie sécurité reste l'API qui revérifie le jeton.
// ===========================================================================
const API_URL = import.meta.env.VITE_API_URL;          // lu dans frontend/.env (http://localhost:3000/api/v1)

// --- session : jeton + profil, rangés dans le navigateur (localStorage) ---
export function getToken()   { return localStorage.getItem("token"); }
export function getVisiteur() {
  try { return JSON.parse(localStorage.getItem("visiteur")); } catch { return null; }
}
export function setSession(token, visiteur) {
  localStorage.setItem("token", token);
  localStorage.setItem("visiteur", JSON.stringify(visiteur));
}
export function logout() { localStorage.clear(); location.href = "/login"; }

// --- appel générique : colle le jeton, centralise les erreurs ---
async function http(path, options = {}) {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),    // le jeton part avec chaque appel
    },
    ...options,
  });
  // 401 AVEC un jeton = session expirée → on déconnecte. 401 SANS jeton (login raté) = on laisse l'erreur remonter.
  if (res.status === 401 && token) { logout(); throw new Error("Session expirée"); }
  if (!res.ok) {
    const corps = await res.json().catch(() => ({}));
    throw new Error(corps.error || "Erreur " + res.status);
  }
  return res.json();
}

// --- actions métier : chaque fonction = une route de l'API ---
export const AuthAPI = {
  login: (email, password) =>
    http("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
};
export const FichesAPI = {
  lister:       ()          => http("/fiches"),
  lire:         (id)        => http(`/fiches/${id}`),
  creer:        (mois)      => http("/fiches", { method: "POST", body: JSON.stringify({ mois }) }),
  ajouterLigne: (id, ligne) => http(`/fiches/${id}/lignes`, { method: "POST", body: JSON.stringify(ligne) }),
  cloturer:     (id)        => http(`/fiches/${id}/cloturer`, { method: "PUT" }),
  valider:      (id)        => http(`/fiches/${id}/valider`, { method: "PUT" }),
};