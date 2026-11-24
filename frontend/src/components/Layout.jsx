// ===========================================================================
// components/Layout.jsx — la barre du haut commune à toutes les pages privées
// [GUIDE] Chapitre 6.4 : header + <Outlet/> (l'endroit où s'affiche la page enfant).
// ===========================================================================
import { Outlet, Link } from "react-router-dom";
import { getVisiteur, logout } from "../services/api";

export default function Layout() {
  const v = getVisiteur();
  return (
    <>
      <header className="barre">
        <Link to="/">GSB AppliFrais</Link>
        <span>{v?.prenom} {v?.nom} — {v?.role}</span>
        <button onClick={logout}>Déconnexion</button>
      </header>
      <main><Outlet /></main>
    </>
  );
}