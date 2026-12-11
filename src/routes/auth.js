// inscription, connexion, déconnexion
const express = require('express');
const bcrypt = require('bcryptjs');
const config = require('../config');
const userService = require('../services/userService');
const { connecter, detruire } = require('../utils/session');
const { normaliserEmail, emailValide, verifierNouveauMotDePasse } = require('../utils/validation');

const router = express.Router();

// faux hash calculé une fois au démarrage : sert à "faire semblant" de vérifier un mot de passe
// quand l'email n'existe pas, pour que la réponse prenne le même temps (q7)
const FAUX_HASH = bcrypt.hashSync('mot-de-passe-bidon', config.bcryptCout);

// messages qu'on peut afficher sur la page de connexion via ?info=...
// (liste fermée : on n'affiche jamais un texte venu de l'url)
const MESSAGES_CONNEXION = {
  deconnecte: 'Vous êtes déconnecté.',
  'mdp-change': 'Mot de passe changé, connectez-vous.',
};

// n'accepte que des adresses internes du site ("/compte"), jamais "http://autre-site.com"
function adresseInterne(adresse) {
  if (typeof adresse === 'string' && adresse.startsWith('/') && !adresse.startsWith('//') && !adresse.includes('\\')) {
    return adresse;
  }
  return '/compte';
}

// ---------- inscription ----------

router.get('/inscription', (req, res) => {
  if (req.session.userId) return res.redirect('/compte');
  res.render('inscription', { erreurs: {}, valeurs: {} });
});

router.post('/inscription', async (req, res) => {
  const prenom = String(req.body.prenom || '').trim();
  const nom = String(req.body.nom || '').trim();
  const email = normaliserEmail(req.body.email);
  const motDePasse = String(req.body.motDePasse || '');
  const confirmation = String(req.body.confirmation || '');

  // on collecte toutes les erreurs d'un coup, pour les afficher ensemble (q2)
  const erreurs = {};
  if (!prenom) erreurs.prenom = 'Le prénom est obligatoire.';
  else if (prenom.length > 100) erreurs.prenom = 'Le prénom est trop long.';
  if (!nom) erreurs.nom = 'Le nom est obligatoire.';
  else if (nom.length > 100) erreurs.nom = 'Le nom est trop long.';
  if (!email) erreurs.email = "L'email est obligatoire.";
  else if (!emailValide(email)) erreurs.email = "L'email n'est pas valide.";
  if (!motDePasse) erreurs.motDePasse = 'Le mot de passe est obligatoire.';
  else verifierNouveauMotDePasse(motDePasse, confirmation, erreurs);

  // on renvoie le formulaire rempli, sauf les mots de passe (q2)
  const valeurs = { prenom, nom, email };
  if (Object.keys(erreurs).length > 0) {
    return res.status(400).render('inscription', { erreurs, valeurs });
  }

  const motDePasseHash = await bcrypt.hash(motDePasse, config.bcryptCout);
  let user;
  try {
    user = await userService.creer({ prenom, nom, email, motDePasseHash });
  } catch (err) {
    // 23505 = violation d'unicité postgresql : l'email existe déjà (q4)
    // c'est la contrainte "unique" de la base qui tranche, même si deux inscriptions arrivent en même temps
    if (err.code === '23505') {
      erreurs.email = 'Un compte existe déjà avec cet email.';
      return res.status(409).render('inscription', { erreurs, valeurs });
    }
    throw err;
  }

  // q5 : le client est connecté directement après son inscription
  await connecter(req, user.id);
  res.redirect('/compte');
});

// ---------- connexion ----------

router.get('/connexion', (req, res) => {
  if (req.session.userId) return res.redirect('/compte');
  const info = MESSAGES_CONNEXION[req.query.info] || null;
  res.render('connexion', { erreur: null, info, email: '' });
});

router.post('/connexion', async (req, res) => {
  const email = normaliserEmail(req.body.email);
  const motDePasse = String(req.body.motDePasse || '');

  const user = await userService.trouverParEmail(email);

  // on compare toujours un mot de passe avec un hash, que l'email existe ou non (q7)
  const motDePasseOk = await bcrypt.compare(motDePasse, user ? user.password_hash : FAUX_HASH);

  if (!user || !motDePasseOk) {
    // même message dans tous les cas : on ne révèle pas si l'email existe
    return res.status(401).render('connexion', {
      erreur: 'Email ou mot de passe incorrect.',
      info: null,
      email,
    });
  }

  // on lit la page voulue avant d'ouvrir la session : connecter() repart d'une session vide
  const pageVoulue = adresseInterne(req.session.returnTo);
  await connecter(req, user.id);
  res.redirect(pageVoulue);
});

// ---------- déconnexion ----------

// en post (pas en get) : un simple lien ou une image sur un autre site ne peut pas déconnecter le client
router.post('/deconnexion', async (req, res) => {
  // on supprime la session côté serveur, pas seulement le cookie : même un cookie recopié ne marche plus (q12)
  await detruire(req);
  res.clearCookie('cyclofix.sid');
  res.redirect('/connexion?info=deconnecte');
});

module.exports = router;
