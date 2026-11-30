// ===========================================================================
// main.jsx - le point d'entrée React : le routeur et la garde `Privee`
// (GUIDE) Chapitre 6.4 : BrowserRouter, Routes, garde Privee, route Layout avec <Outlet/>.
// (AJOUT) NotFound (route "*") : le guide n'en parle pas ; sans elle, une mauvaise
//   URL afficherait une page blanche.
// (AJOUT) `import "./index.css"` : pour que le style (index.css) soit chargé.
// ===========================================================================
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate, Link } from "react-router-dom";
import { getToken } from "./services/api";
import Layout from "./components/Layout";
import Login from "./components/Login";
import Liste from "./components/Liste";
import Detail from "./components/Detail";
import NouvelleFiche from "./components/NouvelleFiche";   // (AJOUT) page du lien « Nouvelle fiche »
import Statistiques from "./components/Statistiques";       // (AJOUT) page du lien « Statistiques »
import "./index.css";

// garde : pas de jeton → on renvoie au login (confort ; la vraie sécurité reste l'API qui répond 401)
function Privee({ children }) {
  return getToken() ? children : <Navigate to="/login" replace />;
}

function NotFound() {
  return (
    <div>
      <h1>404 - page introuvable</h1>
      <Link to="/">Retour à l'accueil</Link>
    </div>
  );
}

createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Privee><Layout /></Privee>}>
        <Route path="/" element={<Liste />} />
        <Route path="/nouvelle" element={<NouvelleFiche />} />
        <Route path="/statistiques" element={<Statistiques />} />
        <Route path="/fiches/:id" element={<Detail />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  </BrowserRouter>
);