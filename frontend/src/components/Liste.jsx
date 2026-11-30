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
// (AJOUT) Filtre par état et choix du tri (mois ou total) à côté de la recherche par date.
// (AJOUT) Recherche d'un visiteur par son nom ou son prénom (comptable seulement), combinée aux autres filtres.
// (AJOUT) Bloc « Campagne de validation » (comptable) : clôture d'un coup les fiches en retard, avec une confirmation.
// (AJOUT) Bouton « Exporter en CSV » : télécharge un fichier Excel avec les fiches affichées (filtre et tri compris).
// ===========================================================================
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FichesAPI, getVisiteur } from "../services/api";
import { telechargerCsv } from "../utils/csv";   // (AJOUT) fabrique et télécharge le fichier CSV
import { ETAT, euro, moisAffiche } from "../utils/format";   // (CHANGÉ) ETAT déplacé dans utils/format.js (partagé avec Detail) ; euro() = « 74,30 € » comme la maquette

const PAR_PAGE = 6;   // (AJOUT) nombre de fiches affichées par page

// (AJOUT) pour comparer des noms sans se soucier des majuscules ni des accents : « Éric » et « eric » deviennent « eric »
//   normalize("NFD") sépare la lettre de son accent, puis on supprime les accents.
const simplifier = (texte) => String(texte ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

// (AJOUT) les façons de trier : chaque entrée est une fonction de comparaison pour .sort()
//   (résultat négatif : a avant b ; positif : b avant a). « aaaa-mm » se trie bien comme du texte.
const TRIS = {
  "mois-desc":  { libelle: "Mois : du plus récent", comparer: (a, b) => b.mois.localeCompare(a.mois) },
  "mois-asc":   { libelle: "Mois : du plus ancien", comparer: (a, b) => a.mois.localeCompare(b.mois) },
  "total-desc": { libelle: "Total : du plus élevé", comparer: (a, b) => b.total - a.total },
  "total-asc":  { libelle: "Total : du plus faible", comparer: (a, b) => a.total - b.total },
};

export default function Liste() {
  const [fiches, setFiches] = useState([]);       // (GUIDE) vide au début, rempli quand l'API répond
  const [erreur, setErreur] = useState(null);
  const [recherche, setRecherche] = useState("");   // (AJOUT) ce que Sirine tape : « MM-AAAA » ou « JJ-MM-AAAA »
  const [page, setPage] = useState(1);              // (AJOUT) numéro de la page affichée
  const [etatFiltre, setEtatFiltre] = useState("");  // (AJOUT) « CR », « CL »... ou vide = tous les états
  const [campagne, setCampagne] = useState(false);   // (AJOUT) vrai quand le comptable doit confirmer la campagne
  const [message, setMessage] = useState(null);       // (AJOUT) résultat de la campagne (« 3 fiches clôturées »)
  const [nomVisiteur, setNomVisiteur] = useState("");   // (AJOUT) texte tapé dans « Rechercher un visiteur » (comptable)
  const [tri, setTri] = useState("mois-desc");       // (AJOUT) clé de TRIS : par défaut, les mois récents en premier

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

  // (AJOUT) campagne : l'API clôture les fiches en retard et renvoie leur nombre. On recharge ensuite la liste.
  async function lancerCampagne() {
    try {
      const { cloturees } = await FichesAPI.cloturerCampagne();
      setErreur(null);
      setMessage(cloturees === 0
        ? "Aucune fiche en retard : tout est déjà clôturé."
        : `${cloturees} fiche${cloturees > 1 ? "s" : ""} en retard clôturée${cloturees > 1 ? "s" : ""}.`);
      charger();
    } catch (err) { setErreur(err.message); }
    setCampagne(false);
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
  const nomCherche = simplifier(nomVisiteur.trim());
  const affichees = fiches.filter((f) => {
    // (AJOUT) le nom tapé doit se trouver dans « prénom nom » du visiteur de la fiche
    if (nomCherche && !simplifier(`${f.visiteur?.prenom} ${f.visiteur?.nom}`).includes(nomCherche)) return false;
    if (etatFiltre && f.etat !== etatFiltre) return false;   // (AJOUT) l'état choisi dans la liste déroulante
    if (mMois) return f.mois === `${mMois[2]}-${mMois[1]}`;
    if (mJour) return f.mois === jour.slice(0, 7) && aCeJour(f);
    return true;
  }).sort(TRIS[tri].comparer);   // (AJOUT) tri APRÈS le filtre et AVANT la pagination, sinon chaque page serait triée à part

  // (AJOUT) pagination : on découpe la liste déjà filtrée en pages de PAR_PAGE fiches.
  //   Pourquoi côté front : la recherche par date et les compteurs du comptable utilisent toute la liste chargée,
  //   les paginer côté API les fausserait.
  //   Math.min : si la liste raccourcit (filtre, action), on ne reste pas sur une page qui n'existe plus.
  const nbPages = Math.max(1, Math.ceil(affichees.length / PAR_PAGE));
  const pageCourante = Math.min(page, nbPages);
  const visibles = affichees.slice((pageCourante - 1) * PAR_PAGE, pageCourante * PAR_PAGE);

  // (AJOUT) export CSV : on exporte TOUTES les fiches de la liste filtrée et triée (affichees), pas seulement la page affichée.
  //   Le total est écrit avec une virgule (74,30) pour qu'Excel en français le lise comme un nombre.
  function exporter() {
    const entetes = role === "comptable" ? ["Mois", "Visiteur", "État", "Total (€)"] : ["Mois", "État", "Total (€)"];
    const lignes = affichees.map((f) => {
      const ligne = [moisAffiche(f.mois)];
      if (role === "comptable") ligne.push(`${f.visiteur?.prenom} ${f.visiteur?.nom}`);
      ligne.push(ETAT[f.etat], Number(f.total).toFixed(2).replace(".", ","));
      return ligne;
    });
    const aujourdhui = new Date().toISOString().slice(0, 10);   // « aaaa-mm-jj » pour le nom du fichier
    telechargerCsv(`fiches-${aujourdhui}.csv`, entetes, lignes);
  }

  // (AJOUT) compteurs affichés au comptable : simple comptage de la liste déjà chargée (aucun appel de plus)
  const nb = (etat) => fiches.filter((f) => f.etat === etat).length;

  return (
    <div>
      <h1>{role === "comptable" ? "Toutes les fiches" : "Mes fiches"}</h1>
      {erreur && <div className="banniere-erreur">{erreur}</div>}
      {message && <div className="banniere-ok">{message}</div>}

      {role === "comptable" && (
        <div className="compteurs">
          <div className="carte a-valider"><span className="discret">À valider</span><b>{nb("CL")}</b></div>
          <div className="carte"><span className="discret">En paiement</span><b>{nb("MP")}</b></div>
          <div className="carte"><span className="discret">Remboursées</span><b>{nb("RB")}</b></div>
        </div>
      )}

      {/* (AJOUT) campagne de validation : demande une confirmation avant d'agir, car les visiteurs ne pourront plus modifier ces fiches */}
      {role === "comptable" && (
        <div className="carte campagne">
          <div>
            <b>Campagne de validation</b>
            <p className="discret">Clôture d'office les fiches des mois passés que les visiteurs ont laissées en saisie.</p>
          </div>
          {campagne ? (
            <div className="actions-campagne">
              <span>Les visiteurs ne pourront plus les modifier. Confirmer ?</span>
              <button className="secondaire" onClick={() => setCampagne(false)}>Annuler</button>
              <button onClick={lancerCampagne}>Clôturer les fiches en retard</button>
            </div>
          ) : (
            <button className="secondaire" onClick={() => { setMessage(null); setCampagne(true); }}>Lancer la campagne</button>
          )}
        </div>
      )}

      {/* (AJOUT) recherche par date : un seul champ texte, format MM-AAAA ou JJ-MM-AAAA */}
      <div className="filtre">
        <label className="filtre-titre" htmlFor="recherche-date">Rechercher par date</label>
        <input id="recherche-date" placeholder="Rechercher par date" maxLength={10} autoComplete="off" value={recherche} onChange={(e) => { setRecherche(e.target.value); setPage(1); }} />
        {recherche && <button className="lien" onClick={() => { setRecherche(""); setPage(1); }}>Effacer</button>}
        {recherche && !dateValide && <span className="aide-filtre">Format attendu : 06-2026 ou 15-06-2026</span>}
        {/* (AJOUT) recherche d'un visiteur : réservée au comptable, un visiteur ne voit que ses fiches */}
        {role === "comptable" && (
          <input className="recherche-visiteur" aria-label="Rechercher un visiteur" placeholder="Rechercher un visiteur" autoComplete="off" value={nomVisiteur} onChange={(e) => { setNomVisiteur(e.target.value); setPage(1); }} />
        )}
        {/* (AJOUT) deux listes déroulantes : filtre par état et tri. Changer l'une ramène à la page 1. */}
        <select aria-label="Filtrer par état" value={etatFiltre} onChange={(e) => { setEtatFiltre(e.target.value); setPage(1); }}>
          <option value="">Tous les états</option>
          {Object.keys(ETAT).map((code) => <option key={code} value={code}>{ETAT[code]}</option>)}
        </select>
        <select aria-label="Trier les fiches" value={tri} onChange={(e) => { setTri(e.target.value); setPage(1); }}>
          {Object.keys(TRIS).map((cle) => <option key={cle} value={cle}>{TRIS[cle].libelle}</option>)}
        </select>
        {/* (AJOUT) désactivé quand il n'y a rien à exporter */}
        <button className="secondaire export" disabled={affichees.length === 0} onClick={exporter}>Exporter en CSV</button>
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
        {affichees.length === 0 && <div className="vide">Aucune fiche{dateValide ? " pour cette date" : ""}{etatFiltre ? " dans cet état" : ""}{nomCherche ? " pour ce visiteur" : ""}.</div>}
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
