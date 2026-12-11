// mot de passe oublié, sans email : le site crée un code, karim le lit au téléphone (q15)
const express = require('express');
const bcrypt = require('bcryptjs');
const config = require('../config');
const userService = require('../services/userService');
const sessionService = require('../services/sessionService');
const resetCodeService = require('../services/resetCodeService');
const { normaliserEmail, emailValide, verifierNouveauMotDePasse } = require('../utils/validation');

const router = express.Router();

// étape 1 : le client donne son email

router.get('/mot-de-passe-oublie', (req, res) => {
  res.render('mot-de-passe-oublie', { erreur: null, email: '', envoye: false });
});

router.post('/mot-de-passe-oublie', async (req, res) => {
  const email = normaliserEmail(req.body.email);

  if (!emailValide(email)) {
    return res.status(400).render('mot-de-passe-oublie', {
      erreur: "Indiquez un email valide.",
      email,
      envoye: false,
    });
  }

  // si le compte existe on crée un code, sinon on ne fait rien
  // dans les deux cas la réponse est identique (q16)
  const user = await userService.trouverParEmail(email);
  if (user) {
    await resetCodeService.creer(user.id);
  }

  res.render('mot-de-passe-oublie', { erreur: null, email: '', envoye: true });
});

// étape 2 : le client tape le code que karim lui a lu, avec son nouveau mot de passe

router.get('/reinitialisation', (req, res) => {
  res.render('reinitialisation', { erreurs: {}, erreurCode: null, valeurs: {} });
});

router.post('/reinitialisation', async (req, res) => {
  const email = normaliserEmail(req.body.email);
  const code = String(req.body.code || '').trim();
  const motDePasse = String(req.body.motDePasse || '');
  const confirmation = String(req.body.confirmation || '');

  const erreurs = {};
  if (!emailValide(email)) erreurs.email = "Indiquez un email valide.";
  if (!/^\d{6}$/.test(code)) erreurs.code = 'Le code est composé de 6 chiffres.';
  if (!motDePasse) erreurs.motDePasse = 'Le nouveau mot de passe est obligatoire.';
  else verifierNouveauMotDePasse(motDePasse, confirmation, erreurs);

  const valeurs = { email, code };
  if (Object.keys(erreurs).length > 0) {
    return res.status(400).render('reinitialisation', { erreurs, erreurCode: null, valeurs });
  }

  // un seul message pour "faux", "trop vieux", "déjà utilisé" ou "email inconnu" (q17)
  const messageCode = 'Code invalide ou expiré.';
  const user = await userService.trouverParEmail(email);
  if (!user) {
    return res.status(400).render('reinitialisation', { erreurs: {}, erreurCode: messageCode, valeurs });
  }

  const codeOk = await resetCodeService.utiliser(user.id, code);
  if (!codeOk) {
    return res.status(400).render('reinitialisation', { erreurs: {}, erreurCode: messageCode, valeurs });
  }

  const hash = await bcrypt.hash(motDePasse, config.bcryptCout);
  await userService.changerMotDePasse(user.id, hash);

  // q19 : toutes les connexions ouvertes sont fermées, et le client doit se reconnecter
  await sessionService.fermerToutes(user.id);

  res.redirect('/connexion?info=mdp-change');
});

module.exports = router;
