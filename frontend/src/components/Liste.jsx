// ===========================================================================
// components/Liste.jsx — écran 2 : « Mes fiches » (visiteur) / « Toutes les fiches » (comptable)
// [GUIDE] Chapitre 6.6 : useEffect pour charger, creer(), affichage piloté par le rôle,
//   fiches.map avec key. Un seul composant, deux rendus (Livrable 6b).
// ===========================================================================
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FichesAPI, getVisiteur } from "../services/api";

export default function Liste() {
  const [fiches, setFiches] = useState([]);       // [GUIDE] vide au début, rempli quand l'API répond
  const [erreur, setErreur] = useState(null);
  const [mois, setMois] = useState("");           // [GUIDE] champ « nouvelle fiche »

  function charger() {
    FichesAPI.lister().then(setFiches).catch((e) => setErreur(e.message));
  }
  // [GUIDE] [] = « une seule fois, au montage » (sans [] : boucle infinie)
  // [AJOUT] la ligne eslint-disable : ESLint voudrait mettre `charger` dans les [] ; on ne le
  //   veut pas (ça relancerait l'effet en boucle), on lui dit donc de se taire ici.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { charger(); }, []);

  async function creer(e) {
    e.preventDefault();
    try {
      await FichesAPI.creer(mois);
      setMois("");
      setErreur(null);   // [AJOUT] on efface l'ancienne bannière d'erreur (ex. doublon) après un succès
      charger();         // [GUIDE] on recharge : l'écran reflète exactement la base
    } catch (err) { setErreur(err.message); }   // ex. 409 doublon du mois
  }

  const role = getVisiteur()?.role;
  const ETAT = { CR: "Créée", CL: "Clôturée", VA: "Validée", MP: "Mise en paiement", RB: "Remboursée" };

  return (
    <div>
      <h1>{role === "comptable" ? "Toutes les fiches" : "Mes fiches"}</h1>
      {erreur && <div className="banniere-erreur">{erreur}</div>}
      {role === "visiteur" && (
        <form onSubmit={creer}>
          <input placeholder="2026-06" value={mois} onChange={(e) => setMois(e.target.value)} />
          <button>Nouvelle fiche</button>
        </form>
      )}
      <table>
        <thead><tr><th>Mois</th>{role === "comptable" && <th>Visiteur</th>}<th>État</th><th>Total</th><th></th></tr></thead>
        <tbody>
          {fiches.map((f) => (
            <tr key={f._id}>
              <td>{f.mois}</td>
              {role === "comptable" && <td>{f.visiteur?.prenom} {f.visiteur?.nom}</td>}
              <td>{ETAT[f.etat]}</td>
              <td>{f.total?.toFixed(2)} €</td>
              <td><Link to={`/fiches/${f._id}`}>Ouvrir</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
