// protège les pages réservées aux clients connectés
const userService = require('../services/userService');
const { detruire } = require('../utils/session');

async function exigerConnexion(req, res, next) {
  // pas connecté : on retient la page voulue (q8) puis on envoie sur la connexion
  if (!req.session.userId) {
    if (req.method === 'GET') {
      req.session.returnTo = req.originalUrl;
    }
    return res.redirect('/connexion');
  }

  // connecté : on recharge le client depuis la base (il a pu être supprimé entre-temps)
  const user = await userService.trouverParId(req.session.userId);
  if (!user) {
    await detruire(req);
    return res.redirect('/connexion');
  }

  res.locals.user = user; // disponible dans les vues
  req.user = user;        // disponible dans les routes
  next();
}

module.exports = { exigerConnexion };
