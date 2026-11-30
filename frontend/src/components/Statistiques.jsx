// ===========================================================================
// components/Statistiques.jsx - page « Statistiques » (visiteur et comptable)
// (GUIDE) Chapitre 5.2 : la route GET /stats/par-type est faite (comptable seulement) ; le guide
//   ne montre pas l'écran qui l'affiche.
// (AJOUT) Ce fichier est de nous. Les graphiques en barres sont dessinés avec du CSS (rien à installer) :
//   1. le montant des fiches sur les 12 derniers mois, calculé avec la liste que l'API renvoie déjà
//      (le visiteur y reçoit SES fiches, le comptable toutes les fiches : la sécurité reste côté API) ;
//   2. pour le comptable seulement, le total remboursé par type de frais (route /stats/par-type).
// (AJOUT) Version complète : le comptable voit aussi le classement des visiteurs de l'année (même méthode :
//   on additionne les totaux de la liste déjà chargée, car le total d'une fiche est calculé et non stocké en base,
//   donc une agrégation MongoDB ne pourrait pas le sommer). Le montant de chaque état est aussi affiché.
// ===========================================================================
import { useEffect, useState } from "react";
import { FichesAPI, StatsAPI, getVisiteur } from "../services/api";
import { ETAT, euro, moisAffiche } from "../utils/format";

// (AJOUT) pour les petites étiquettes du graphique : 1391.23 devient « 1 391 € » (sans centimes, pour tenir dans la colonne)
const euroRond = (n) => Math.round(n).toLocaleString("fr-FR") + " €";

// (AJOUT) les 12 derniers mois, du plus ancien au mois en cours, au format de la base (« aaaa-mm »)
function douzeDerniersMois() {
  const aujourdhui = new Date();
  const liste = [];
  for (let i = 11; i >= 0; i--) {
    // new Date(année, mois, 1) accepte un mois négatif : janvier moins 1 donne décembre de l'année d'avant
    const d = new Date(aujourdhui.getFullYear(), aujourdhui.getMonth() - i, 1);
    liste.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);   // getMonth() va de 0 à 11, d'où le + 1
  }
  return liste;
}

export default function Statistiques() {
  const role = getVisiteur()?.role;
  const [fiches, setFiches] = useState([]);
  const [parType, setParType] = useState([]);
  const [erreur, setErreur] = useState(null);

  // (AJOUT) on charge au montage ; la route par type n'existe que pour le comptable (un visiteur recevrait un 403)
  useEffect(() => {
    FichesAPI.lister().then(setFiches).catch((e) => setErreur(e.message));
    if (role === "comptable") StatsAPI.parType().then(setParType).catch((e) => setErreur(e.message));
  }, [role]);

  // (AJOUT) tous les chiffres sont calculés sur la liste déjà chargée, sans appel de plus
  const somme = (liste) => liste.reduce((total, f) => total + f.total, 0);
  const nb = (etat) => fiches.filter((f) => f.etat === etat).length;
  const rembourse = somme(fiches.filter((f) => f.etat === "RB"));
  const enAttente = somme(fiches.filter((f) => f.etat === "VA" || f.etat === "MP"));
  const parMois = douzeDerniersMois().map((m) => ({ mois: m, total: somme(fiches.filter((f) => f.mois === m)) }));
  // le plus grand montant sert de 100 % pour la hauteur des barres ; le « , 1 » évite une division par zéro
  const maxMois = Math.max(...parMois.map((x) => x.total), 1);
  const maxType = Math.max(...parType.map((t) => t.total), 1);

  // (AJOUT) classement des visiteurs : les 5 qui ont déclaré le plus de frais cette année (comptable seulement).
  //   On range les fiches de l'année dans un objet : une entrée par visiteur, qui grossit à chaque fiche.
  const annee = String(new Date().getFullYear());
  const parVisiteur = {};
  fiches.filter((f) => f.mois.startsWith(annee) && f.visiteur?._id).forEach((f) => {
    const id = f.visiteur._id;
    if (!parVisiteur[id]) parVisiteur[id] = { nom: `${f.visiteur.prenom} ${f.visiteur.nom}`, total: 0, nbFiches: 0 };
    parVisiteur[id].total += f.total;
    parVisiteur[id].nbFiches += 1;
  });
  const classement = Object.values(parVisiteur).sort((a, b) => b.total - a.total).slice(0, 5);
  const maxVisiteur = Math.max(...classement.map((v) => v.total), 1);

  return (
    <div>
      <h1>Statistiques</h1>
      {erreur && <div className="banniere-erreur">{erreur}</div>}

      <div className="compteurs">
        <div className="carte"><span className="discret">Fiches</span><b>{fiches.length}</b></div>
        <div className="carte"><span className="discret">Remboursé</span><b>{euro(rembourse)}</b></div>
        <div className="carte"><span className="discret">En attente de remboursement</span><b>{euro(enAttente)}</b></div>
      </div>

      <div className="carte">
        <h2>Montant des fiches sur les 12 derniers mois</h2>
        <div className="barres">
          {parMois.map((x) => (
            <div className="barre-col" key={x.mois} title={`${moisAffiche(x.mois)} : ${euro(x.total)}`}>
              <span className="barre-valeur">{x.total > 0 ? euroRond(x.total) : ""}</span>
              <div className="barre-zone">
                <div className="barre" style={{ height: `${(x.total / maxMois) * 100}%` }} />
              </div>
              <span className="barre-mois">{x.mois.slice(5)}/{x.mois.slice(2, 4)}</span>
            </div>
          ))}
        </div>
      </div>

      {role === "comptable" && (
        <div className="carte">
          <h2>Remboursé par type de frais forfaitaire</h2>
          {parType.length === 0 && <div className="vide">Aucune fiche validée pour l'instant.</div>}
          {parType.map((t) => (
            <div className="ligne-stat" key={t._id}>
              <span className="ligne-stat-nom">{t._id}</span>
              <div className="ligne-stat-piste"><div className="ligne-stat-barre" style={{ width: `${(t.total / maxType) * 100}%` }} /></div>
              <b>{euro(t.total)}</b>
            </div>
          ))}
        </div>
      )}

      {role === "comptable" && (
        <div className="carte">
          <h2>Classement des visiteurs en {annee}</h2>
          {classement.length === 0 && <div className="vide">Aucune fiche cette année.</div>}
          {classement.map((v, i) => (
            <div className="ligne-stat" key={v.nom} title={`${v.nbFiches} fiche${v.nbFiches > 1 ? "s" : ""} en ${annee}`}>
              <span className="ligne-stat-nom">{i + 1}. {v.nom}</span>
              <div className="ligne-stat-piste"><div className="ligne-stat-barre" style={{ width: `${(v.total / maxVisiteur) * 100}%` }} /></div>
              <b>{euro(v.total)}</b>
            </div>
          ))}
        </div>
      )}

      <div className="carte">
        <h2>Fiches par état</h2>
        <div className="etats-liste">
          {Object.keys(ETAT).map((e) => (
            <div key={e}><span className={`badge etat-${e}`}>{ETAT[e]}</span> <b>{nb(e)}</b> <span className="discret">{euro(somme(fiches.filter((f) => f.etat === e)))}</span></div>
          ))}
        </div>
      </div>
    </div>
  );
}
