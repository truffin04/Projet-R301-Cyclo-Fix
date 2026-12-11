// codes à 6 chiffres du "mot de passe oublié"
const crypto = require('crypto');
const pool = require('../db');
const config = require('../config');

// crée un code pour le client ; "on conflict" remplace l'ancien code (q17 : un seul code valide)
async function creer(userId) {
  // la fonction crypto de node donne un hasard sûr (contrairement au hasard simple de math)
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  const expiration = new Date(Date.now() + config.codeDureeMs);
  await pool.query(
    `insert into reset_codes (user_id, code, expires_at, attempts)
     values ($1, $2, $3, 0)
     on conflict (user_id) do update
       set code = $2, expires_at = $3, attempts = 0`,
    [userId, code, expiration]
  );
}

// renvoie true si le code est bon, pas expiré, pas bloqué : il est alors supprimé (usage unique)
// renvoie false dans tous les autres cas, sans dire pourquoi (q17)
async function utiliser(userId, code) {
  // le "delete ... returning" est fait en une seule requête : deux clics rapides
  // ne peuvent pas utiliser le même code deux fois
  const ok = await pool.query(
    `delete from reset_codes
     where user_id = $1 and code = $2 and expires_at > now() and attempts < $3
     returning user_id`,
    [userId, code, config.codeEssaisMax]
  );
  if (ok.rowCount > 0) {
    return true;
  }

  // mauvais code : on compte l'essai, puis on supprime le code s'il est périmé ou trop essayé
  await pool.query('update reset_codes set attempts = attempts + 1 where user_id = $1', [userId]);
  await pool.query(
    'delete from reset_codes where user_id = $1 and (attempts >= $2 or expires_at <= now())',
    [userId, config.codeEssaisMax]
  );
  return false;
}

// pour l'outil de karim : le code encore valable d'un email, ou null
async function trouverCodeValable(email) {
  const res = await pool.query(
    `select u.email, r.code, r.expires_at
     from reset_codes r
     join users u on u.id = r.user_id
     where u.email = $1 and r.expires_at > now()`,
    [email]
  );
  return res.rows[0] || null;
}

module.exports = { creer, utiliser, trouverCodeValable };
