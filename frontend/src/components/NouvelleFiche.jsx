// ===========================================================================
// components/NouvelleFiche.jsx - page « Nouvelle fiche » (lien du menu, visiteur)
// (GUIDE) Chapitre 6.6 : le formulaire de création vivait dans Liste ; même appel FichesAPI.creer(mois).
// (CHANGÉ) Déplacé dans sa propre page à la demande de Sirine (lien sous « Mes fiches »).
//   Après création on ouvre directement la fiche, pour saisir les frais tout de suite.
// ===========================================================================
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FichesAPI } from "../services/api";
import { MOIS, anneesProposees } from "../utils/format";

export default function NouvelleFiche() {
  // (AJOUT) mois et année proposés par défaut = aujourd'hui (le mois est « 01 » à « 12 »)
  const maintenant = new Date();
  const [mois, setMois] = useState(String(maintenant.getMonth() + 1).padStart(2, "0"));
  const [annee, setAnnee] = useState(String(maintenant.getFullYear()));
  const [erreur, setErreur] = useState(null);
  const navigate = useNavigate();

  // (AJOUT) pas de mois dans le futur : pour l'année en cours, on ne propose que les mois jusqu'à aujourd'hui
  const moisMax = annee === String(maintenant.getFullYear()) ? maintenant.getMonth() + 1 : 12;
  // si on change d'année et que le mois choisi est trop loin (ex. « novembre » puis année en cours, mais on est en juin), on le ramène au dernier mois permis
  const moisValide = Number(mois) > moisMax ? String(moisMax).padStart(2, "0") : mois;

  async function creer(e) {
    e.preventDefault();
    try {
      const fiche = await FichesAPI.creer(`${annee}-${moisValide}`);   // l'API attend « aaaa-mm »
      navigate(`/fiches/${fiche._id}`);   // (AJOUT) on va sur la fiche créée
    } catch (err) {
      // ex. 409 : une fiche existe déjà pour ce mois (index unique visiteur + mois côté base)
      setErreur(err.message);
    }
  }

  return (
    <div>
      <h1>Nouvelle fiche</h1>
      {erreur && <div className="banniere-erreur">{erreur}</div>}
      <div className="carte carte-nouvelle">
        <form onSubmit={creer}>
          <label>Mois de la fiche</label>
          <div className="duo">
            <select aria-label="Mois" value={moisValide} onChange={(e) => setMois(e.target.value)}>
              {MOIS.slice(0, moisMax).map((nom, i) => <option key={nom} value={String(i + 1).padStart(2, "0")}>{nom}</option>)}
            </select>
            <select aria-label="Année" value={annee} onChange={(e) => setAnnee(e.target.value)}>
              {anneesProposees().map((a) => <option key={a} value={String(a)}>{a}</option>)}
            </select>
          </div>
          <button>Créer la fiche</button>
        </form>
      </div>
    </div>
  );
}
