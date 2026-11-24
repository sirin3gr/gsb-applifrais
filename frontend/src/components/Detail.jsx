// ===========================================================================
// components/Detail.jsx — écran 3 : le détail d'une fiche, ses lignes, ses boutons
// [GUIDE] Chapitre 6.7 : useParams, charger(), « Chargement… », action() qui factorise
//   clôturer/valider, boutons selon état + rôle.
// [GUIDE] Chapitre 6.8 : formulaire d'ajout d'un frais hors forfait ; le total se met à jour
//   tout seul car l'API renvoie la fiche entière avec son total recalculé.
// [GUIDE] Chapitre 6.9 : afficher err.message au lieu de planter.
// ===========================================================================
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { FichesAPI, getVisiteur } from "../services/api";

export default function Detail() {
  const { id } = useParams();                    // [GUIDE] l'id vient de l'URL /fiches/:id
  const [fiche, setFiche] = useState(null);
  const [ligne, setLigne] = useState({ date: "", libelle: "", montant: "" });   // [GUIDE 6.8]
  const [info, setInfo] = useState(null);        // [CHANGÉ] voir action() ci-dessous
  const role = getVisiteur()?.role;

  function charger() { FichesAPI.lire(id).then(setFiche).catch((e) => setInfo(e.message)); }
  // [GUIDE] [id] = « recharge si l'id change »
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { charger(); }, [id]);

  // [CHANGÉ] Le guide (6.7) affiche l'erreur avec alert(). Le guide (6.9) propose lui-même
  //   une bannière (setInfo) : on l'utilise, c'est plus propre qu'une fenêtre pop-up.
  // [AJOUT] `{ ...maj, visiteur: fiche.visiteur }` : après clôturer/ajouter, l'API renvoie la
  //   fiche avec `visiteur` = simple id (non « populate »). Sans cette ligne, le nom
  //   « Denis Bunisset » disparaîtrait du titre. On garde donc l'ancien objet visiteur.
  async function action(promesse) {
    try {
      const maj = await promesse();
      setFiche({ ...maj, visiteur: fiche.visiteur });
      setInfo(null);
    } catch (err) { setInfo(err.message); }      // ex. 409 si mauvais état
  }

  async function ajouter(e) {                    // [GUIDE 6.8]
    e.preventDefault();
    await action(() => FichesAPI.ajouterLigne(id, ligne));   // POST /fiches/:id/lignes
    setLigne({ date: "", libelle: "", montant: "" });         // on vide le formulaire
  }

  if (!fiche) return <p>Chargement…</p>;         // [GUIDE] protège contre « Cannot read properties of null »
  return (
    <div>
      {/* [AJOUT] lien de retour : le guide n'en prévoit pas, mais sans lui on doit utiliser la flèche du navigateur */}
      <Link to="/">← Retour aux fiches</Link>
      <h1>Fiche {fiche.mois} — {fiche.visiteur?.prenom} {fiche.visiteur?.nom}</h1>
      {info && <div className="banniere-erreur">{info}</div>}
      <p>État : <b>{fiche.etat}</b> · Total : <b>{fiche.total?.toFixed(2)} €</b></p>

      <h2>Frais forfaitisés</h2>
      <ul>{fiche.lignesForfait.map((l, i) => <li key={i}>{l.codeType} × {l.quantite}</li>)}</ul>

      <h2>Frais hors forfait</h2>
      <ul>{fiche.lignesHorsForfait.map((l) =>
        <li key={l._id}>{new Date(l.date).toLocaleDateString()} — {l.libelle} — {l.montant} €</li>)}
      </ul>

      {/* [AJOUT] le guide (6.8) ne montre que le code JS ; le JSX du formulaire est de nous.
          Visible seulement si on est visiteur ET que la fiche est en cours (CR), comme l'API l'impose. */}
      {fiche.etat === "CR" && role === "visiteur" && (
        <form onSubmit={ajouter}>
          <input type="date" value={ligne.date} onChange={(e) => setLigne({ ...ligne, date: e.target.value })} required />
          <input placeholder="Libellé" value={ligne.libelle} onChange={(e) => setLigne({ ...ligne, libelle: e.target.value })} required />
          <input type="number" step="0.01" placeholder="Montant" value={ligne.montant} onChange={(e) => setLigne({ ...ligne, montant: e.target.value })} required />
          <button>Ajouter le frais</button>
        </form>
      )}

      {fiche.etat === "CR" && role === "visiteur" &&
        <button onClick={() => action(() => FichesAPI.cloturer(fiche._id))}>Clôturer</button>}
      {fiche.etat === "CL" && role === "comptable" &&
        <button onClick={() => action(() => FichesAPI.valider(fiche._id))}>Valider</button>}
    </div>
  );
}
