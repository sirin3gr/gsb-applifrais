// ===========================================================================
// components/ScanRecu.jsx - écran 5 : « Scanner un reçu (OCR) »
// (GUIDE) Chapitre 6.3 : ScanRecu est un composant ENFANT de Detail (voir l'arbre des composants).
// (GUIDE) Maquette écran 5 : à gauche « la photo du reçu », à droite « Proposition (à vérifier) » :
//   Montant ✓ lecture fiable, Date, Libellé « à compléter » ⚠ à vérifier, bouton « Confirmer le frais ».
// (GUIDE) Chapitre 7.1 « human in the loop » : la photo part en POST /fiches/:id/analyse (la machine
//   PROPOSE, rien n'est enregistré) ; « Confirmer » appelle POST /fiches/:id/lignes (l'humain VALIDE).
// (CHANGÉ) Les symboles ✓ et ⚠ de la maquette sont remplacés par des puces de couleur (vert = lecture fiable, orange = à vérifier) : même sens, rendu plus sobre.
// (AJOUT) Le guide donne la maquette et le côté API, mais pas le code React de ce composant : il est de nous.
// ===========================================================================
import { useState } from "react";
import { FichesAPI } from "../services/api";
import { bornesDate } from "../utils/format";

// (AJOUT) Seuil de confiance : au-dessus, on affiche « ✓ lecture fiable » (vert) ; en dessous ou si
//   aucun montant n'a été lu, « ⚠ à vérifier » (orange). Le guide dit « vert = sûr, orange = à vérifier »
//   sans donner de chiffre : 70 sur 100 est notre choix (tesseract renvoie une confiance de 0 à 100, 7.2).
const SEUIL_CONFIANCE = 70;

// props : ficheId = la fiche concernée ; mois = son mois (« aaaa-mm »), pour limiter la date ; onConfirme() = « recharge la fiche » (fournie par Detail)
export default function ScanRecu({ ficheId, mois, onConfirme }) {
  const dates = bornesDate(mois);                 // (AJOUT) même règle que le formulaire manuel : dans le mois de la fiche, pas dans le futur
  const [apercu, setApercu] = useState(null);         // l'URL locale de la photo choisie (colonne de gauche)
  const [analyse, setAnalyse] = useState(false);      // true pendant l'OCR (le 1er appel est lent, guide 7.6)
  const [confiance, setConfiance] = useState(null);   // 0-100 renvoyé par l'API
  const [cle, setCle] = useState(null);               // clé S3 de la photo (à ranger sur la ligne à la confirmation)
  const [champs, setChamps] = useState(null);         // la proposition, MODIFIABLE : { montant, date, libelle }
  const [erreur, setErreur] = useState(null);

  async function choisir(e) {
    const fichier = e.target.files[0];
    if (!fichier) return;
    setErreur(null);
    setChamps(null);
    setApercu(URL.createObjectURL(fichier));          // aperçu immédiat, sans attendre l'API
    setAnalyse(true);
    try {
      // POST /fiches/:id/analyse - S3 + OCR ; ne crée AUCUNE ligne (guide 7.1)
      const rep = await FichesAPI.analyser(ficheId, fichier);
      setCle(rep.proposition.justificatif);
      setConfiance(rep.confiance);
      setChamps({
        montant: rep.proposition.montant ?? "",       // null si rien lu → champ vide à compléter
        date: rep.proposition.date ?? "",             // format aaaa-mm-jj, celui d'un <input type="date">
        libelle: "",                                  // l'OCR ne devine pas le libellé : « à compléter » (maquette)
      });
    } catch (err) { setErreur(err.message); }
    finally { setAnalyse(false); }
  }

  async function confirmer(e) {
    e.preventDefault();
    setErreur(null);
    try {
      // POST /fiches/:id/lignes - la MÊME route que l'ajout manuel (maquette : « la route de l'écran 3 ! »),
      // avec en plus la clé du reçu dans `justificatif`.
      await FichesAPI.ajouterLigne(ficheId, { ...champs, justificatif: cle });
      setApercu(null); setChamps(null); setCle(null);
      onConfirme();                                   // Detail recharge la fiche : le total et la liste se mettent à jour
    } catch (err) { setErreur(err.message); }
  }

  const fiable = champs && champs.montant !== "" && confiance >= SEUIL_CONFIANCE;

  return (
    <div className="carte scan">
      <h3>Scanner un reçu</h3>
      <input type="file" accept="image/*" onChange={choisir} />
      {erreur && <div className="banniere-erreur">{erreur}</div>}
      {analyse && <p>Lecture du reçu en cours… (la première fois, c'est long)</p>}

      {apercu && (
        <div className="scan-colonnes">
          <figure>                                    {/* colonne de gauche de la maquette : « la photo du reçu » */}
            <img src={apercu} alt="la photo du reçu" />
            <figcaption>la photo du reçu</figcaption>
          </figure>

          {champs && (
            <form onSubmit={confirmer}>               {/* colonne de droite : « Proposition (à vérifier) » */}
              <h4>Proposition (à vérifier)</h4>
              <label>Montant :
                <input type="number" step="0.01" required value={champs.montant}
                       onChange={(e) => setChamps({ ...champs, montant: e.target.value })} />
                {fiable
                  ? <span className="puce ok">lecture fiable</span>
                  : <span className="puce alerte">à vérifier</span>}
              </label>
              <label>Date :
                <input type="date" required min={dates.min} max={dates.max} value={champs.date}
                       onChange={(e) => setChamps({ ...champs, date: e.target.value })} />
                {champs.date ? <span className="puce ok">lecture fiable</span> : <span className="puce alerte">à vérifier</span>}
              </label>
              <label>Libellé :
                <input placeholder="à compléter" required value={champs.libelle}
                       onChange={(e) => setChamps({ ...champs, libelle: e.target.value })} />
                <span className="puce alerte">à vérifier</span>
              </label>
              <button>Confirmer le frais</button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
