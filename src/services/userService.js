// toutes les requêtes sql sur les clients sont ici
const pool = require('../db');

async function creer({ prenom, nom, email, motDePasseHash }) {
  const res = await pool.query(
    `insert into users (first_name, last_name, email, password_hash)
     values ($1, $2, $3, $4)
     returning id`,
    [prenom, nom, email, motDePasseHash]
  );
  return res.rows[0];
}

async function trouverParEmail(email) {
  const res = await pool.query('select * from users where email = $1', [email]);
  return res.rows[0] || null;
}

async function trouverParId(id) {
  const res = await pool.query('select * from users where id = $1', [id]);
  return res.rows[0] || null;
}

async function changerMotDePasse(id, motDePasseHash) {
  await pool.query('update users set password_hash = $1 where id = $2', [motDePasseHash, id]);
}

module.exports = { creer, trouverParEmail, trouverParId, changerMotDePasse };
