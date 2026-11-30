// ===========================================================================
// tests/api.test.js - les tests automatiques de l'API   (lancement : npm test, dans le dossier backend)
// (AJOUT) Fichier de nous. Chaque test vérifie UNE règle importante et dit en français ce qu'elle est.
//   Si un jour on casse une règle en modifiant le code, le test correspondant passe au rouge.
//   Les règles T09 et T10 viennent du TP Debug (un report refusé ne doit rien perdre, la campagne
//   ne touche pas au mois en cours).
// ===========================================================================
const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");

const { api, connecter, demarrerBase, arreterBase, reinitialiser, Fiche } = require("./outils");

before(demarrerBase);
after(arreterBase);

// Le mois en cours au format de la base (« aaaa-mm »)
function moisCourant() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

// ---------------------------------------------------------------------------
describe("Connexion et droits", () => {
  before(reinitialiser);

  it("refuse un mauvais mot de passe (401)", async () => {
    const res = await api("post", "/auth/login").send({ email: "denis@test.fr", password: "faux" });
    assert.equal(res.status, 401);
  });

  it("connecte avec le bon mot de passe et ne renvoie jamais le hash", async () => {
    const res = await api("post", "/auth/login").send({ email: "denis@test.fr", password: "Test1234" });
    assert.equal(res.status, 200);
    assert.ok(res.body.token);
    assert.equal(res.body.visiteur.nom, "Bunisset");
    assert.equal(res.body.visiteur.motDePasseHash, undefined);
  });

  it("rejette une injection NoSQL dans le login (400)", async () => {
    const res = await api("post", "/auth/login").send({ email: { $gt: "" }, password: { $gt: "" } });
    assert.equal(res.status, 400);
  });

  it("exige un jeton pour lire les fiches (401)", async () => {
    const res = await api("get", "/fiches");
    assert.equal(res.status, 401);
  });

  it("sépare les rôles : un visiteur ne valide pas, un comptable ne crée pas (403)", async () => {
    const denis = await connecter("denis@test.fr");
    const sylvie = await connecter("sylvie@test.fr");
    const idQuelconque = "64b000000000000000000001";
    assert.equal((await api("put", `/fiches/${idQuelconque}/valider`, denis)).status, 403);
    assert.equal((await api("post", "/fiches", sylvie).send({ mois: "2026-05" })).status, 403);
  });
});

// ---------------------------------------------------------------------------
describe("Vie d'une fiche, de la création au remboursement", () => {
  let denis, sylvain, sylvie, fiche;

  before(async () => {
    await reinitialiser();
    denis = await connecter("denis@test.fr");
    sylvain = await connecter("sylvain@test.fr");
    sylvie = await connecter("sylvie@test.fr");
  });

  it("crée une fiche, mais une seule par mois (409 au doublon)", async () => {
    const res = await api("post", "/fiches", denis).send({ mois: "2026-05" });
    assert.equal(res.status, 201);
    assert.equal(res.body.etat, "CR");
    fiche = res.body;
    const doublon = await api("post", "/fiches", denis).send({ mois: "2026-05" });
    assert.equal(doublon.status, 409);
  });

  it("calcule le total avec le barème (100 km + 2 repas = 112 €)", async () => {
    const res = await api("put", `/fiches/${fiche._id}/forfait`, denis).send({
      lignesForfait: [{ codeType: "KM", quantite: 100 }, { codeType: "REP", quantite: 2 }],
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.total, 112);
  });

  it("ajoute une dépense hors forfait au total (112 + 30 = 142 €)", async () => {
    const res = await api("post", `/fiches/${fiche._id}/lignes`, denis).send({ date: "2026-05-10", libelle: "Péage", montant: 30 });
    assert.equal(res.status, 201);
    assert.equal(res.body.total, 142);
  });

  it("refuse une dépense datée hors du mois de la fiche (400)", async () => {
    const res = await api("post", `/fiches/${fiche._id}/lignes`, denis).send({ date: "2026-06-10", libelle: "Taxi", montant: 20 });
    assert.equal(res.status, 400);
    assert.match(res.body.error, /mois de la fiche/);
  });

  it("refuse une dépense datée dans le futur (400)", async () => {
    const futur = await api("post", "/fiches", denis).send({ mois: "2099-01" });
    const res = await api("post", `/fiches/${futur.body._id}/lignes`, denis).send({ date: "2099-01-10", libelle: "Taxi", montant: 20 });
    assert.equal(res.status, 400);
    assert.match(res.body.error, /futur/);
  });

  it("un autre visiteur ne peut ni lire ni clôturer cette fiche (403)", async () => {
    assert.equal((await api("get", `/fiches/${fiche._id}`, sylvain)).status, 403);
    assert.equal((await api("put", `/fiches/${fiche._id}/cloturer`, sylvain)).status, 403);
  });

  it("le comptable ne peut pas valider une fiche non clôturée (409)", async () => {
    const res = await api("put", `/fiches/${fiche._id}/valider`, sylvie);
    assert.equal(res.status, 409);
  });

  it("une fois clôturée, la fiche n'est plus modifiable (409)", async () => {
    const cloture = await api("put", `/fiches/${fiche._id}/cloturer`, denis);
    assert.equal(cloture.status, 200);
    assert.equal(cloture.body.etat, "CL");
    const ajout = await api("post", `/fiches/${fiche._id}/lignes`, denis).send({ date: "2026-05-12", libelle: "Taxi", montant: 20 });
    assert.equal(ajout.status, 409);
    const forfait = await api("put", `/fiches/${fiche._id}/forfait`, denis).send({ lignesForfait: [{ codeType: "KM", quantite: 1 }] });
    assert.equal(forfait.status, 409);
  });

  it("le comptable fait avancer la fiche : validée, en paiement, remboursée", async () => {
    assert.equal((await api("put", `/fiches/${fiche._id}/valider`, sylvie)).body.etat, "VA");
    assert.equal((await api("put", `/fiches/${fiche._id}/payer`, sylvie)).body.etat, "MP");
    const fin = await api("put", `/fiches/${fiche._id}/rembourser`, sylvie);
    assert.equal(fin.body.etat, "RB");
    assert.equal(fin.body.historiqueEtats.length, 5);   // CR, CL, VA, MP, RB : chaque étape est historisée
  });
});

// ---------------------------------------------------------------------------
describe("Décision du comptable sur une dépense", () => {
  let denis, sylvie, compte;

  // Crée directement en base une fiche clôturée avec 2 dépenses : Taxi 40 € et Parking 30 €
  async function ficheCloturee(mois) {
    return Fiche.create({
      visiteur: compte.denis._id, mois, etat: "CL",
      lignesForfait: [{ codeType: "KM", quantite: 100 }],   // 62 €
      lignesHorsForfait: [
        { date: `${mois}-05`, libelle: "Taxi", montant: 40 },
        { date: `${mois}-06`, libelle: "Parking", montant: 30 },
      ],
    });
  }
  const decider = (fiche, ligne, corps, token = sylvie) =>
    api("put", `/fiches/${fiche._id}/lignes/${ligne._id}/decision`, token).send(corps);

  before(async () => {
    compte = await reinitialiser();
    denis = await connecter("denis@test.fr");
    sylvie = await connecter("sylvie@test.fr");
  });

  it("un visiteur n'a pas le droit de décider (403)", async () => {
    const f = await ficheCloturee("2026-01");
    const res = await decider(f, f.lignesHorsForfait[0], { decision: "valider" }, denis);
    assert.equal(res.status, 403);
  });

  it("refuse une décision inconnue, et un refus sans motif (400)", async () => {
    const f = await ficheCloturee("2026-02");
    assert.equal((await decider(f, f.lignesHorsForfait[0], { decision: "peut-etre" })).status, 400);
    assert.equal((await decider(f, f.lignesHorsForfait[0], { decision: "refuser" })).status, 400);
  });

  it("une dépense refusée avec motif n'est plus comptée dans le total", async () => {
    const f = await ficheCloturee("2026-03");   // total au départ : 62 + 40 + 30 = 132 €
    const res = await decider(f, f.lignesHorsForfait[0], { decision: "refuser", motif: "Pas de justificatif" });
    assert.equal(res.status, 200);
    const taxi = res.body.lignesHorsForfait[0];
    assert.equal(taxi.statut, "REFUSEE");
    assert.equal(taxi.motifRefus, "Pas de justificatif");
    assert.equal(res.body.total, 92);
    // et une dépense refusée ne peut pas être reportée (409)
    assert.equal((await decider(f, f.lignesHorsForfait[0], { decision: "reporter" })).status, 409);
  });

  it("valider une dépense la marque VALIDEE", async () => {
    const f = await ficheCloturee("2026-04");
    const res = await decider(f, f.lignesHorsForfait[1], { decision: "valider" });
    assert.equal(res.body.lignesHorsForfait[1].statut, "VALIDEE");
  });

  it("refuse de décider sur une fiche qui n'est pas clôturée (409)", async () => {
    const f = await Fiche.create({ visiteur: compte.denis._id, mois: "2026-06", etat: "CR",
      lignesHorsForfait: [{ date: "2026-06-05", libelle: "Taxi", montant: 40 }] });
    assert.equal((await decider(f, f.lignesHorsForfait[0], { decision: "valider" })).status, 409);
  });

  it("reporter une dépense la déplace sur la fiche du mois suivant, créée au besoin", async () => {
    const f = await ficheCloturee("2025-10");
    const res = await decider(f, f.lignesHorsForfait[0], { decision: "reporter" });   // Taxi part en 2025-11
    assert.equal(res.status, 200);
    assert.equal(res.body.lignesHorsForfait.length, 1);
    const suivante = await Fiche.findOne({ visiteur: compte.denis._id, mois: "2025-11" });
    assert.equal(suivante.etat, "CR");
    assert.equal(suivante.lignesHorsForfait.length, 1);
    assert.equal(suivante.lignesHorsForfait[0].libelle, "Taxi");
  });

  // T09 du TP Debug : un report refusé ne doit RIEN perdre
  it("T09 : si la fiche du mois suivant est clôturée, le report est refusé et la dépense reste en place", async () => {
    const f = await ficheCloturee("2025-07");
    await ficheCloturee("2025-08");               // le mois suivant est déjà clôturé
    const res = await decider(f, f.lignesHorsForfait[0], { decision: "reporter" });
    assert.equal(res.status, 409);
    assert.match(res.body.error, /déjà clôturée/);
    const apres = await Fiche.findById(f._id);
    assert.equal(apres.lignesHorsForfait.length, 2);   // Taxi n'a pas disparu
    assert.equal(apres.total, 132);                    // et le total n'a pas bougé
  });
});

// ---------------------------------------------------------------------------
describe("Campagne de validation", () => {
  let denis, sylvie, compte;

  before(async () => {
    compte = await reinitialiser();
    denis = await connecter("denis@test.fr");
    sylvie = await connecter("sylvie@test.fr");
    await Fiche.create([
      { visiteur: compte.denis._id,   mois: "2020-01",       etat: "CR" },   // en retard : sera clôturée
      { visiteur: compte.sylvain._id, mois: "2020-02",       etat: "VA" },   // déjà validée : on n'y touche pas
      { visiteur: compte.sylvain._id, mois: moisCourant(),   etat: "CR" },   // mois en cours : on n'y touche pas
    ]);
  });

  it("un visiteur n'a pas le droit de lancer la campagne (403)", async () => {
    assert.equal((await api("post", "/fiches/campagne", denis)).status, 403);
  });

  // T10 du TP Debug : la fiche du mois en cours est peut-être encore en train d'être remplie
  it("T10 : ne clôture que les fiches en retard, jamais celle du mois en cours", async () => {
    const res = await api("post", "/fiches/campagne", sylvie);
    assert.equal(res.status, 200);
    assert.equal(res.body.cloturees, 1);
    const enRetard = await Fiche.findOne({ mois: "2020-01" });
    assert.equal(enRetard.etat, "CL");
    assert.equal(enRetard.historiqueEtats[enRetard.historiqueEtats.length - 1].etat, "CL");
    assert.equal((await Fiche.findOne({ mois: moisCourant() })).etat, "CR");
    assert.equal((await Fiche.findOne({ mois: "2020-02" })).etat, "VA");
  });

  it("relancer la campagne ne change plus rien", async () => {
    const res = await api("post", "/fiches/campagne", sylvie);
    assert.equal(res.body.cloturees, 0);
  });
});
