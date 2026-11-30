// ===========================================================================
// components/Liste.jsx - écran 2 : « Mes fiches » (visiteur) / « Toutes les fiches » (comptable)
// (GUIDE) Chapitre 6.6 : useEffect pour charger, creer(), affichage piloté par le rôle,
//   fiches.map avec key. Un seul composant, deux rendus (Livrable 6b).
// (GUIDE) Maquette écran 4 : colonne « Action » avec « Valider » sur les fiches clôturées (comptable).
// (CHANGÉ) Nouvelle interface : badge de couleur par état, compteurs pour le comptable, colonne Action
//   alignée (voir index.css). Le code qui charge, crée et agit ne change pas.
// (AJOUT) Filtre par date en haut (un mois) ; la création d'une fiche passe dans le menu (page NouvelleFiche.jsx).
// (AJOUT) Même colonne : « Mettre en paiement » (fiche validée) et « Marquer remboursée » (en paiement),
//   pour compléter le cycle CR→CL→VA→MP→RB.
// (AJOUT) Pagination : le tableau n'affiche que 6 fiches à la fois, avec « Précédent » / « Suivante » en dessous.
// ===========================================================================
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FichesAPI, getVisiteur } from "../services/api";
import { ETAT, euro, moisAffiche } from "../utils/format";   // (CHANGÉ) ETAT déplacé dans utils/format.js (partagé avec Detail) ; euro() = « 74,30 € » comme la maquette

const PAR_PAGE = 6;   // (AJOUT) nombre de fiches affichées par page

export default function Liste() {
  const [fiches, setFiches] = useState([]);       // (GUIDE) vide au début, rempli quand l'API répond
  const [erreur, setErreur] = useState(null);
  const [recherche, setRecherche] = useState("");   // (AJOUT) ce que Sirine tape : « MM-AAAA » ou « JJ-MM-AAAA »
  const [page, setPage] = useState(1);              // (AJOUT) numéro de la page affichée

  function charger() {
    FichesAPI.lister().then(setFiches).catch((e) => setErreur(e.message));
  }
  // GUIDE : le tableau final vide signifie « une seule fois, au montage » (sans lui : boucle infinie)
  // (AJOUT) la ligne eslint-disable : ESLint voudrait mettre `charger` dans ce tableau ; on ne le
  //   veut pas (ça relancerait l'effet en boucle), on lui dit donc de se taire ici.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { charger(); }, []);

  const role = getVisiteur()?.role;
  // (GUIDE écran 4) « Valider » → PUT /fiches/:id/valider (comptable). On recharge ensuite la liste.
  // (AJOUT) idem pour payer / rembourser ; un échec (ex. 409) s'affiche dans la bannière.
  async function agir(promesse) {
    try { await promesse(); setErreur(null); charger(); }
    catch (err) { setErreur(err.message.includes("409") ? "Action impossible dans cet état." : err.message); }
  }

  // (AJOUT) lecture de la recherche. On accepte « - », « / » ou « . » entre les nombres.
  //   MM-AAAA      : la fiche de ce mois (f.mois vaut « aaaa-mm »)
  //   JJ-MM-AAAA   : les fiches de ce mois où il s'est passé quelque chose ce jour-là
  //                  (un frais hors forfait daté ce jour, ou un changement d'état ce jour)
  //   autre texte  : pas encore une date complète, on n'applique pas de filtre
  const saisie = recherche.trim().replace(/[/.]/g, "-");
  const mMois = saisie.match(/^(\d{2})-(\d{4})$/);
  const mJour = saisie.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  const jour = mJour ? `${mJour[3]}-${mJour[2]}-${mJour[1]}` : null;   // « aaaa-mm-jj », comme les dates de la base
  const aCeJour = (f) =>
    f.lignesHorsForfait?.some((l) => l.date?.slice(0, 10) === jour) ||
    f.historiqueEtats?.some((h) => h.date?.slice(0, 10) === jour);
  const dateValide = Boolean(mMois || mJour);
  const affichees = fiches.filter((f) => {
    if (mMois) return f.mois === `${mMois[2]}-${mMois[1]}`;
    if (mJour) return f.mois === jour.slice(0, 7) && aCeJour(f);
    return true;
  });

  // (AJOUT) pagination : on découpe la liste déjà filtrée en pages de PAR_PAGE fiches.
  //   Pourquoi côté front : la recherche par date et les compteurs du comptable utilisent toute la liste chargée,
  //   les paginer côté API les fausserait.
  //   Math.min : si la liste raccourcit (filtre, action), on ne reste pas sur une page qui n'existe plus.
  const nbPages = Math.max(1, Math.ceil(affichees.length / PAR_PAGE));
  const pageCourante = Math.min(page, nbPages);
  const visibles = affichees.slice((pageCourante - 1) * PAR_PAGE, pageCourante * PAR_PAGE);

  // (AJOUT) compteurs affichés au comptable : simple comptage de la liste déjà chargée (aucun appel de plus)
  const nb = (etat) => fiches.filter((f) => f.etat === etat).length;

  return (
    <div>
      <h1>{role === "comptable" ? "Toutes les fiches" : "Mes fiches"}</h1>
      {erreur && <div className="banniere-erreur">{erreur}</div>}

      {role === "comptable" && (
        <div className="compteurs">
          <div className="carte a-valider"><span className="discret">À valider</span><b>{nb("CL")}</b></div>
          <div className="carte"><span className="discret">En paiement</span><b>{nb("MP")}</b></div>
          <div className="carte"><span className="discret">Remboursées</span><b>{nb("RB")}</b></div>
        </div>
      )}

      {/* (AJOUT) recherche par date : un seul champ texte, format MM-AAAA ou JJ-MM-AAAA */}
      <div className="filtre">
        <label className="filtre-titre" htmlFor="recherche-date">Rechercher par date</label>
        <input id="recherche-date" placeholder="Rechercher par date" maxLength={10} autoComplete="off" value={recherche} onChange={(e) => { setRecherche(e.target.value); setPage(1); }} />
        {recherche && <button className="lien" onClick={() => { setRecherche(""); setPage(1); }}>Effacer</button>}
        {recherche && !dateValide && <span className="aide-filtre">Format attendu : 06-2026 ou 15-06-2026</span>}
      </div>

      <div className="carte tableau">
        <table>
          <thead><tr>
            <th>Mois</th>{role === "comptable" && <th>Visiteur</th>}<th>État</th><th className="droite">Total</th><th className="droite">Action</th>
          </tr></thead>
          <tbody>
            {visibles.map((f) => (
              <tr key={f._id}>
                <td>{moisAffiche(f.mois)}</td>
                {role === "comptable" && <td>{f.visiteur?.prenom} {f.visiteur?.nom}</td>}
                <td><span className={`badge etat-${f.etat}`}>{ETAT[f.etat]}</span></td>
                <td className="droite"><b>{euro(f.total)}</b></td>
                <td>
                  <div className="actions-ligne">
                    {/* (CHANGÉ) « Ouvrir » passe à droite, sous le titre « Action » ; le bouton du comptable est à sa gauche, dans un emplacement de largeur fixe pour que « Ouvrir » reste aligné même quand il est vide */}
                    <div className="emplacement">
                      {role === "comptable" && f.etat === "CL" && <button onClick={() => agir(() => FichesAPI.valider(f._id))}>Valider</button>}
                      {role === "comptable" && f.etat === "VA" && <button className="secondaire" onClick={() => agir(() => FichesAPI.payer(f._id))}>Mettre en paiement</button>}
                      {role === "comptable" && f.etat === "MP" && <button className="secondaire" onClick={() => agir(() => FichesAPI.rembourser(f._id))}>Marquer remboursée</button>}
                    </div>
                    <Link to={`/fiches/${f._id}`}>Ouvrir</Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {affichees.length === 0 && <div className="vide">Aucune fiche{dateValide ? " pour cette date" : ""}.</div>}
        {/* (AJOUT) boutons de page : affichés seulement s'il y a plus d'une page */}
        {nbPages > 1 && (
          <div className="pagination">
            <button className="secondaire" disabled={pageCourante === 1} onClick={() => setPage(pageCourante - 1)}>Précédent</button>
            <span className="discret">Page {pageCourante} sur {nbPages}</span>
            <button className="secondaire" disabled={pageCourante === nbPages} onClick={() => setPage(pageCourante + 1)}>Suivante</button>
          </div>
        )}
      </div>
    </div>
  );
}
