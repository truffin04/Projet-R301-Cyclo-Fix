// petites fonctions de validation partagées par les routes
const config = require('../config');

// majuscules ou minuscules dans l'email : c'est le même compte (q1)
function normaliserEmail(email) {
  return String(email || '').trim().toLowerCase();
}

// vérification volontairement simple : quelquechose@quelquechose.xx
function emailValide(email) {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// renvoie un message d'erreur, ou null si le mot de passe est bon (q3)
function erreurMotDePasse(motDePasse) {
  if (motDePasse.length < config.motDePasseMin) {
    return 'Le mot de passe doit contenir au moins ' + config.motDePasseMin + ' caractères.';
  }
  if (motDePasse.length > config.motDePasseMax) {
    return 'Le mot de passe ne doit pas dépasser ' + config.motDePasseMax + ' caractères.';
  }
  if (!/\d/.test(motDePasse)) {
    return 'Le mot de passe doit contenir au moins un chiffre.';
  }
  return null;
}

// vérifie un nouveau mot de passe tapé deux fois et ajoute l'erreur dans "erreurs"
// (utilisé à l'inscription, au changement et à la réinitialisation)
function verifierNouveauMotDePasse(motDePasse, confirmation, erreurs) {
  const erreur = erreurMotDePasse(motDePasse);
  if (erreur) {
    erreurs.motDePasse = erreur;
  } else if (motDePasse !== confirmation) {
    erreurs.confirmation = 'Les deux mots de passe ne sont pas identiques.';
  }
}

module.exports = { normaliserEmail, emailValide, erreurMotDePasse, verifierNouveauMotDePasse };
