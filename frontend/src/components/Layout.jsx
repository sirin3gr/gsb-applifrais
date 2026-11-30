// ===========================================================================
// components/Layout.jsx - la coquille commune à toutes les pages privées
// (GUIDE) Chapitre 6.4 bis : un cadre (nom de l'appli, qui est connecté, bouton Déconnexion)
//   + <Outlet/> (l'endroit où s'affiche la page enfant : Liste ou Detail).
// (CHANGÉ) La maquette du guide montre une barre en haut ; on la remplace par un menu à gauche
//   (choix de Sirine, maquettes dans le canevas). Le principe ne change pas : le cadre reste,
//   seul le centre change. Seul le balisage et le CSS (index.css) changent, pas la logique.
// ===========================================================================
import { Outlet, Link, NavLink } from "react-router-dom";   // (AJOUT) NavLink : comme Link, mais sait si on est sur sa page (pour la surligner)
import { getVisiteur, logout } from "../services/api";

export default function Layout() {
  const v = getVisiteur();
  return (
    <div className="appli">
      <aside className="menu">
        <Link to="/" className="logo">GSB AppliFrais</Link>
        {/* (AJOUT) deux liens : « Mes fiches » puis « Nouvelle fiche » (visiteur seulement, le comptable ne crée pas de fiche).
            `end` : sans lui, « / » serait surligné sur toutes les pages. */}
        <NavLink to="/" end className="lien-menu">{v?.role === "comptable" ? "Toutes les fiches" : "Mes fiches"}</NavLink>
        {v?.role === "visiteur" && <NavLink to="/nouvelle" className="lien-menu">Nouvelle fiche</NavLink>}
        {/* (AJOUT) « Statistiques » : visible pour les deux rôles (chacun y voit les chiffres qu'il a le droit de voir) */}
        <NavLink to="/statistiques" className="lien-menu">Statistiques</NavLink>
        <div className="profil">
          <b>{v?.prenom} {v?.nom}</b>
          <span>{v?.role}</span>
          <button onClick={logout}>Déconnexion</button>
        </div>
      </aside>
      <main><Outlet /></main>
    </div>
  );
}
