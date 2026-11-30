// ===========================================================================
// components/Login.jsx - l'écran de connexion
// (GUIDE) Chapitre 6.5 : useState (email, password, erreur), soumettre() -> AuthAPI.login
//   -> setSession -> redirection.
// (AJOUT) Champs PRÉ-REMPLIS avec denis.bunisset@gsb.fr / Test1234 : pratique pour la
//   démo (comptes du seed.js). À retirer en vrai.
// ===========================================================================
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthAPI, setSession } from "../services/api";

export default function Login() {
  const nav = useNavigate();
  // l'état : ce dont le composant doit "se souvenir" (pré-rempli avec un compte du seed pour la démo)
  const [email, setEmail] = useState("denis.bunisset@gsb.fr");
  const [password, setPassword] = useState("Test1234");
  const [erreur, setErreur] = useState(null);

  async function soumettre(e) {
    e.preventDefault();                        // empêche le rechargement de page par défaut du formulaire
    setErreur(null);
    try {
      const { token, visiteur } = await AuthAPI.login(email, password);
      setSession(token, visiteur);             // on range le jeton AVANT de rediriger
      nav("/");                                // redirige vers « Mes fiches »
    } catch (err) {
      setErreur(err.message);                  // ex. « Identifiants invalides » (401)
    }
  }

  return (
    <form className="login" onSubmit={soumettre}>
      <h1>GSB AppliFrais</h1>
      <label>Email
        <input value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label>Mot de passe
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      {erreur && <p className="erreur">{erreur}</p>}
      <button>Se connecter</button>
    </form>
  );
}