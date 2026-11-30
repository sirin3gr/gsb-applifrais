// ===========================================================================
// components/Detail.jsx - écran 3 : le détail d'une fiche, ses lignes, ses boutons
// (GUIDE) Chapitre 6.7 : useParams, charger(), « Chargement… », action() qui factorise
//   clôturer/valider, boutons selon état + rôle.
// (GUIDE) Chapitre 6.8 : formulaire d'ajout d'un frais hors forfait ; le total se met à jour
//   tout seul car l'API renvoie la fiche entière avec son total recalculé.
// (GUIDE) Chapitre 6.9 : afficher err.message au lieu de planter.
// (GUIDE) Maquette écran 3 : deux colonnes « Frais forfaitisés » (quantités + Enregistrer) et
//   « Frais hors forfait » (liste, formulaire « + Ajouter », « 📷 Scanner un reçu »), puis
//   « Clôturer la fiche ». Le guide dit que ces 4 zones appellent /forfait, /lignes, écran 5, /cloturer.
// (GUIDE) Chapitre 6.3 : ScanRecu (écran 5) est un composant enfant de Detail.
// (GUIDE) Chapitre 7.7 : lien « reçu » → GET /fiches/:id/justificatif → URL signée 5 min.
// (CHANGÉ) Nouvelle interface : frise des étapes, trois cartes (forfaits, hors forfait, historique), badges, total en grand.
//   La logique (charger, action, enregistrerForfait, ajouter, voirRecu) ne change pas : seul le JSX et le CSS changent.
// (AJOUT) Historique des états : le guide le propose comme « 6e écran » (Livrable É).
// (AJOUT) Décision par dépense : sur une fiche clôturée, le comptable peut valider, refuser (avec un motif) ou reporter chaque frais hors forfait.
// (AJOUT) Boutons « Mettre en paiement » / « Marquer remboursée » : le cycle CR→CL→VA→MP→RB
//   du guide a besoin de ces deux dernières étapes (routes payer/rembourser ajoutées à l'API).
// ===========================================================================
import { Fragment, useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { FichesAPI, getVisiteur } from "../services/api";
import { ETAT, euro, jourMois, dateHeure, moisAffiche, bornesDate } from "../utils/format";
import ScanRecu from "./ScanRecu";

// (AJOUT) Les 4 champs de quantité de la maquette, dans l'ordre de la maquette (km, repas, nuitée, étape).
//   Le guide écrit « Nuitée / Forfait étape » sur une seule ligne mais l'API a 4 codes (KM, REP, NUI, EF) :
//   on met donc 4 champs, un par code.
const CHAMPS_FORFAIT = [
  { code: "KM",  libelle: "Frais kilométrique", unite: "km" },
  { code: "REP", libelle: "Repas" },
  { code: "NUI", libelle: "Nuitée" },
  { code: "EF",  libelle: "Forfait étape" },
];
// (GUIDE 6.s) « BAREME » écrit en dur pour estimer le total pendant la frappe (le guide le fait aussi).
//   Le total OFFICIEL reste celui du serveur (virtual) ; ceci n'est qu'une estimation d'affichage.
// (AJOUT) L'ordre des 5 étapes pour la frise (le même que le cycle de vie du guide)
const ORDRE = ["CR", "CL", "VA", "MP", "RB"];
const BAREME = { KM: 0.62, EF: 110, NUI: 80, REP: 25 };

export default function Detail() {
  const { id } = useParams();                    // (GUIDE) l'id vient de l'URL /fiches/:id
  const [fiche, setFiche] = useState(null);
  const [ligne, setLigne] = useState({ libelle: "", montant: "", date: "" });   // (GUIDE 6.8) (ordre de la maquette : libellé, montant, date)
  const [forfait, setForfait] = useState({ KM: "", REP: "", NUI: "", EF: "" }); // (AJOUT) quantités saisies (texte, car un champ vide = « rien »)
  const [scan, setScan] = useState(false);       // (AJOUT) true = on affiche l'écran 5 (« 📷 Scanner un reçu »)
  const [info, setInfo] = useState(null);        // (CHANGÉ) voir action() ci-dessous
  const [refus, setRefus] = useState({ id: null, motif: "" });   // (AJOUT) dépense en cours de refus (celle dont on tape le motif)
  const role = getVisiteur()?.role;

  // (CHANGÉ) charger() renvoie aussi la fiche et remplit les champs forfait : après chaque action on
  //   recharge TOUT depuis l'API (GET /fiches/:id), qui renvoie le visiteur ET l'historique avec les noms
  //   (populate). Le guide faisait setFiche(maj), mais la réponse de PUT/POST n'a pas ces noms.
  function charger() {
    return FichesAPI.lire(id).then((f) => {
      setFiche(f);
      const q = { KM: "", REP: "", NUI: "", EF: "" };
      f.lignesForfait.forEach((l) => { q[l.codeType] = String(l.quantite); });   // on pré-remplit avec ce qui est déjà enregistré
      setForfait(q);
    }).catch((e) => setInfo(e.message));
  }
  // GUIDE : le tableau final avec id signifie « recharge si l'id change »
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { charger(); }, [id]);

  // (CHANGÉ) Le guide (6.7) affiche l'erreur avec alert(). Le guide (6.9) propose lui-même
  //   une bannière (setInfo) : on l'utilise, c'est plus propre qu'une fenêtre pop-up.
  // (CHANGÉ) Après l'action on appelle charger() au lieu de setFiche(maj) (voir charger ci-dessus).
  // (GUIDE 6.9) un 409 devient un message clair : « Action impossible dans cet état. »
  async function action(promesse) {
    try {
      await promesse();
      setInfo(null);
      await charger();
    } catch (err) {
      setInfo(err.message.includes("409") ? "Action impossible dans cet état." : err.message);
    }
  }

  async function ajouter(e) {                    // (GUIDE 6.8) - POST /fiches/:id/lignes
    e.preventDefault();
    await action(() => FichesAPI.ajouterLigne(id, ligne));
    setLigne({ libelle: "", montant: "", date: "" });         // on vide le formulaire
  }

  // (GUIDE écran 3, point 1) « Enregistrer » → PUT /fiches/:id/forfait (le total se recalcule côté serveur).
  // On envoie les 4 codes ; un champ vide compte pour 0 (l'API remplace toute la liste des forfaits).
  function enregistrerForfait(e) {
    e.preventDefault();
    const lignesForfait = CHAMPS_FORFAIT.map((c) => ({ codeType: c.code, quantite: Number(forfait[c.code] || 0) }));
    action(() => FichesAPI.saisirForfait(id, lignesForfait));
  }

  // (AJOUT) décision du comptable sur une dépense : PUT /fiches/:id/lignes/:ligneId/decision
  function decider(ligneId, decision, motif) {
    return action(() => FichesAPI.deciderLigne(id, ligneId, decision, motif));
  }
  async function confirmerRefus(e) {
    e.preventDefault();
    await decider(refus.id, "refuser", refus.motif);
    setRefus({ id: null, motif: "" });
  }

  // (GUIDE 7.7 / 7.4) « reçu » : on demande à l'API un lien signé (valable 5 min) puis on l'ouvre.
  //   On ouvre l'onglet AVANT l'appel (sinon le navigateur bloque la fenêtre : elle ne vient plus d'un clic direct).
  async function voirRecu(cle) {
    const onglet = window.open("about:blank", "_blank");
    try {
      const { url } = await FichesAPI.justificatif(id, cle);
      onglet.location.href = url;
    } catch (err) { onglet?.close(); setInfo(err.message); }
  }

  if (!fiche) return <p>Chargement…</p>;         // (GUIDE) protège contre « Cannot read properties of null »

  const peutDecider = fiche.etat === "CL" && role === "comptable";   // (AJOUT) le comptable ne contrôle les dépenses que sur une fiche clôturée
  const modifiable = fiche.etat === "CR" && role === "visiteur";   // (GUIDE) maquette : saisie seulement si Créée et c'est TA fiche
  // (GUIDE 6.s) total estimé des forfaits = somme quantité × tarif, recalculé à chaque frappe (valeur dérivée, pas un état)
  const estimation = CHAMPS_FORFAIT.reduce((s, c) => s + Number(forfait[c.code] || 0) * BAREME[c.code], 0);

  const dates = bornesDate(fiche.mois);   // (AJOUT) le champ date n'accepte que le mois de la fiche, jusqu'à aujourd'hui (l'API revérifie)
  const position = ORDRE.indexOf(fiche.etat);   // (AJOUT) où en est la fiche dans la frise

  return (
    <div>
      {/* (AJOUT) lien de retour : le guide n'en prévoit pas, mais sans lui on doit utiliser la flèche du navigateur */}
      <Link to="/">Retour aux fiches</Link>
      <div className="entete">
        <h1>Fiche {moisAffiche(fiche.mois)} - {fiche.visiteur?.prenom} {fiche.visiteur?.nom}</h1>
        <div className="total">Total<b>{euro(fiche.total)}</b></div>
      </div>
      {info && <div className="banniere-erreur">{info}</div>}

      {/* (AJOUT) la frise : une pastille par état, remplie jusqu'à l'état courant (index.css) */}
      <div className="frise">
        {ORDRE.map((code, i) => (
          <Fragment key={code}>
            {i > 0 && <div className={`trait ${i <= position ? "fait" : ""}`} />}
            <div className={`etape ${i <= position ? "fait" : ""} ${i === position ? "courante" : ""}`}>
              <span className="pastille">{i + 1}</span>{ETAT[code]}
            </div>
          </Fragment>
        ))}
      </div>

      <div className="trois">
        {/* ---------- Frais forfaitisés (maquette écran 3, point 1) ---------- */}
        <section className="carte">
          <h2>Frais forfaitisés</h2>
          <form onSubmit={enregistrerForfait}>
            {CHAMPS_FORFAIT.map((c) => (
              <label key={c.code} className="ligne-forfait"><span>{c.libelle}</span>
                <input type="number" min="0" step={c.code === "KM" ? "0.1" : "1"} placeholder="0"
                       value={forfait[c.code]} disabled={!modifiable}
                       onChange={(e) => setForfait({ ...forfait, [c.code]: e.target.value })} />
                <span className="unite">{c.unite}</span>
              </label>
            ))}
            <p className="discret">Total estimé des forfaits : {euro(estimation)}</p>
            {modifiable && <button style={{ width: "100%" }}>Enregistrer</button>}
          </form>
        </section>

        {/* ---------- Frais hors forfait (points 2 et 3) ---------- */}
        <section className="carte">
          <h2>Frais hors forfait</h2>
          {fiche.lignesHorsForfait.length === 0 && <p className="discret">Aucun frais hors forfait.</p>}
          {fiche.lignesHorsForfait.map((l) => (
            <div key={l._id}>
              {/* (CHANGÉ) la maquette du guide écrit « 03/06 - Péage A7 - 12,30 € » ; on met la date et le libellé côte à côte et le montant à droite */}
              <div className="ligne-frais">
                <span className="discret">{jourMois(l.date)}</span><span>{l.libelle}</span>
                {/* (GUIDE 7.7) lien « reçu » seulement si la ligne a un justificatif (une clé S3) */}
                {l.justificatif && <button type="button" className="lien" onClick={() => voirRecu(l.justificatif)}>voir le reçu</button>}
                {/* (AJOUT) la décision du comptable, visible aussi par le visiteur */}
                {l.statut === "VALIDEE" && <span className="puce ok">Validé</span>}
                {l.statut === "REFUSEE" && <span className="puce alerte">Refusé</span>}
                <span className="montant" style={l.statut === "REFUSEE" ? { textDecoration: "line-through" } : undefined}>{euro(l.montant)}</span>
              </div>
              {l.statut === "REFUSEE" && l.motifRefus && <p className="discret motif">Motif : {l.motifRefus}</p>}
              {/* (AJOUT) boutons du comptable : valider, refuser (demande un motif), reporter au mois suivant */}
              {peutDecider && (
                <div className="decision">
                  {l.statut !== "VALIDEE" && <button className="secondaire" onClick={() => decider(l._id, "valider")}>Valider</button>}
                  <button className="secondaire" onClick={() => setRefus({ id: l._id, motif: "" })}>Refuser</button>
                  {l.statut !== "REFUSEE" && <button className="secondaire" onClick={() => decider(l._id, "reporter")}>Reporter</button>}
                </div>
              )}
              {peutDecider && refus.id === l._id && (
                <form className="decision" onSubmit={confirmerRefus}>
                  <input placeholder="Motif du refus" maxLength={200} required value={refus.motif} onChange={(e) => setRefus({ ...refus, motif: e.target.value })} />
                  <button>Confirmer</button>
                  <button type="button" className="lien" onClick={() => setRefus({ id: null, motif: "" })}>Annuler</button>
                </form>
              )}
            </div>
          ))}

          {/* (AJOUT) le guide (6.8) ne montre que le code JS ; le JSX du formulaire est de nous.
              Visible seulement si visiteur ET fiche Créée, comme l'API l'impose. */}
          {modifiable && (
            <form onSubmit={ajouter} className="form-ligne">
              <input placeholder="Libellé" value={ligne.libelle} onChange={(e) => setLigne({ ...ligne, libelle: e.target.value })} required />
              <div className="deux">
                <input type="number" step="0.01" placeholder="Montant" value={ligne.montant} onChange={(e) => setLigne({ ...ligne, montant: e.target.value })} required />
                <input type="date" min={dates.min} max={dates.max} value={ligne.date} onChange={(e) => setLigne({ ...ligne, date: e.target.value })} required />
              </div>
              <div className="boutons">
                <button>Ajouter</button>
                <button type="button" className="secondaire" onClick={() => setScan(!scan)}>Scanner un reçu</button>
              </div>
            </form>
          )}
        </section>

        {/* ---------- Historique + actions (écran 3, point 4, et écran 4) ---------- */}
        <section className="carte" style={{ display: "flex", flexDirection: "column" }}>
          <h2>Historique</h2>
          <ul className="historique">
            {(fiche.historiqueEtats || []).map((h, i) => (
              <li key={i}>
                <b>{ETAT[h.etat]}</b>
                <div className="discret">{h.par?.prenom} {h.par?.nom} ({dateHeure(h.date)})</div>
              </li>
            ))}
          </ul>
          <div className="actions-fiche">
            {modifiable && <p className="discret" style={{ margin: 0 }}>Une fois clôturée, la fiche n'est plus modifiable.</p>}
            {/* (GUIDE) « Clôturer la fiche » n'apparaît QUE si la fiche est Créée et que c'est TA fiche (visiteur) */}
            {modifiable && <button className="sombre" onClick={() => action(() => FichesAPI.cloturer(fiche._id))}>Clôturer la fiche</button>}
            {/* (GUIDE) écran 4 : le comptable valide les fiches clôturées */}
            {fiche.etat === "CL" && role === "comptable" &&
              <button onClick={() => action(() => FichesAPI.valider(fiche._id))}>Valider</button>}
            {/* (AJOUT) suite du cycle : Validée, Mise en paiement, Remboursée (comptable) */}
            {fiche.etat === "VA" && role === "comptable" &&
              <button onClick={() => action(() => FichesAPI.payer(fiche._id))}>Mettre en paiement</button>}
            {fiche.etat === "MP" && role === "comptable" &&
              <button onClick={() => action(() => FichesAPI.rembourser(fiche._id))}>Marquer remboursée</button>}
          </div>
        </section>
      </div>

      {/* (GUIDE) écran 5, rendu comme enfant de Detail ; après « Confirmer » on recharge la fiche et on referme */}
      {modifiable && scan && (
        <div style={{ marginTop: "1.5rem" }}>
          <ScanRecu ficheId={id} mois={fiche.mois} onConfirme={() => { setScan(false); setInfo(null); charger(); }} />
        </div>
      )}
    </div>
  );
}
