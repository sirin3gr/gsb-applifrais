// ===========================================================================
// services/stockage.js — déposer un reçu dans S3, et fabriquer un lien temporaire
// [GUIDE] Chapitre 7.5 : code identique.
// Règle : la base garde seulement la CLÉ du fichier ; l'image vit dans S3.
// ===========================================================================
const crypto = require("crypto");
const { PutObjectCommand, GetObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const s3 = require("../config/s3");

// Dépose le fichier et renvoie sa CLÉ (nom unique aléatoire : impossible à deviner)
async function televerser(buffer, contentType) {
  const cle = `justificatifs/${crypto.randomUUID()}.jpg`;
  await s3.send(new PutObjectCommand({ Bucket: process.env.S3_BUCKET, Key: cle,
    Body: buffer, ContentType: contentType }));
  return cle;
}

// Lien SIGNÉ valable 5 minutes (300 s) : le bucket reste privé, le lien marche le temps
// d'afficher le reçu, puis il est mort (argument RGPD)
async function lienTemporaire(cle) {
  return getSignedUrl(s3, new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: cle }),
    { expiresIn: 300 });
}
module.exports = { televerser, lienTemporaire };
