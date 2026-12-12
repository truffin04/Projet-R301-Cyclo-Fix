// outil de karim : lire le code "mot de passe oublié" d'un client (q18)
const crypto = require('crypto');
const express = require('express');
const config = require('../config');
const resetCodeService = require('../services/resetCodeService');
const { normaliserEmail } = require('../utils/validation');

const router = express.Router();

// compare deux textes sans révéler (par le temps de calcul) combien de caractères sont corrects
function memeTexte(a, b) {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

// sans la bonne clé (dans l'en-tête x-api-key), l'outil refuse
function exigerCle(req, res, next) {
  const cle = req.get('x-api-key') || '';
  if (!memeTexte(cle, config.karimApiKey)) {
    return res.status(401).json({ erreur: 'Clé du comptoir absente ou incorrecte.' });
  }
  next();
}

router.get('/codes-oubli', exigerCle, async (req, res) => {
  const email = normaliserEmail(req.query.email);
  if (!email) {
    return res.status(400).json({ erreur: "Le paramètre 'email' est obligatoire." });
  }

  const resultat = await resetCodeService.trouverCodeValable(email);
  if (!resultat) {
    // ici on peut être précis : l'appelant est karim, qui a la clé
    return res.status(404).json({ erreur: 'Aucun code valable pour cet email.' });
  }

  res.json({
    email: resultat.email,
    code: resultat.code,
    expireLe: resultat.expires_at,
  });
});

module.exports = router;
