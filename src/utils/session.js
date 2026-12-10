// express-session fonctionne avec des callbacks : on les transforme en promesses
// pour pouvoir écrire "await" dans les routes

function regenerer(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => (err ? reject(err) : resolve()));
  });
}

function sauvegarder(req) {
  return new Promise((resolve, reject) => {
    req.session.save((err) => (err ? reject(err) : resolve()));
  });
}

function detruire(req) {
  return new Promise((resolve, reject) => {
    req.session.destroy((err) => (err ? reject(err) : resolve()));
  });
}

// ouvre une session pour un client : on change d'identifiant de session à chaque
// connexion pour empêcher la fixation de session (un attaquant qui aurait
// deviné l'ancien identifiant ne sert plus à rien)
async function connecter(req, userId) {
  await regenerer(req);
  req.session.userId = userId;
  await sauvegarder(req);
}

module.exports = { connecter, detruire };
