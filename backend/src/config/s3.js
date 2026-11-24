// ===========================================================================
// config/s3.js — le client qui parle au stockage de fichiers (S3)
// [GUIDE] Chapitre 7.5 : code identique.
// Pourquoi `endpoint` : vide = Amazon AWS ; rempli = un autre fournisseur compatible S3.
//   Ici : Backblaze B2 (région EU Central). On change de fournisseur en modifiant
//   SEULEMENT le .env, jamais le code.
// [À SAVOIR] Les clés (S3_KEY, S3_SECRET) viennent du .env : secrets, jamais dans le front.
// ===========================================================================
const { S3Client } = require("@aws-sdk/client-s3");

const s3 = new S3Client({
  region: process.env.S3_REGION,
  endpoint: process.env.S3_ENDPOINT || undefined,   // vide = AWS ; rempli = R2/MinIO/Backblaze…
  credentials: { accessKeyId: process.env.S3_KEY, secretAccessKey: process.env.S3_SECRET },
  forcePathStyle: !!process.env.S3_ENDPOINT,        // adresses du type endpoint/bucket/clé
});
module.exports = s3;
