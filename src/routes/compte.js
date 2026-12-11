// espace client et changement de mot de passe (pages réservées aux clients connectés)
const express = require('express');
const bcrypt = require('bcryptjs');
const config = require('../config');
const userService = require('../services/userService');
const sessionService = require('../services/sessionService');
const { exigerConnexion } = require('../middlewares/auth');
const { verifierNouveauMotDePasse } = require('../utils/validation');

const router = express.Router();

// toutes les routes de ce fichier exigent d'être connecté
router.use(exigerConnexion);

router.get('/', (req, res) => {
  res.render('compte');
});

router.get('/mot-de-passe', (req, res) => {
  const succes = req.query.info === 'modifie' ? 'Votre mot de passe a été modifié.' : null;
  res.render('changer-mot-de-passe', { erreurs: {}, succes });
});

router.post('/mot-de-passe', async (req, res) => {
  const actuel = String(req.body.motDePasseActuel || '');
  const nouveau = String(req.body.motDePasse || '');
  const confirmation = String(req.body.confirmation || '');

  const erreurs = {};

  // q13 : on demande d'abord le mot de passe actuel
  const actuelOk = await bcrypt.compare(actuel, req.user.password_hash);
  if (!actuelOk) erreurs.motDePasseActuel = 'Le mot de passe actuel est incorrect.';

  // puis le nouveau, avec les mêmes règles qu'à l'inscription
  if (!nouveau) erreurs.motDePasse = 'Le nouveau mot de passe est obligatoire.';
  else verifierNouveauMotDePasse(nouveau, confirmation, erreurs);

  if (Object.keys(erreurs).length > 0) {
    return res.status(400).render('changer-mot-de-passe', { erreurs, succes: null });
  }

  const hash = await bcrypt.hash(nouveau, config.bcryptCout);
  await userService.changerMotDePasse(req.user.id, hash);

  // q14 : les autres appareils sont déconnectés, celui-ci reste connecté
  await sessionService.fermerLesAutres(req.user.id, req.sessionID);

  res.redirect('/compte/mot-de-passe?info=modifie');
});

module.exports = router;
