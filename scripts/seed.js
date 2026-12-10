// ajoute deux comptes d'exemple : npm run db:seed
// (leurs mots de passe sont écrits dans le readme, comme demandé en q23)
const bcrypt = require('bcryptjs');
const config = require('../src/config');
const pool = require('../src/db');

const comptes = [
  { prenom: 'Paul', nom: 'Martin', email: 'paul.martin@example.com', mdp: 'velo-rouge-2026' },
  { prenom: 'Julie', nom: 'Durand', email: 'julie.durand@example.com', mdp: 'pedale-bleue-42' },
];

async function main() {
  for (const c of comptes) {
    const hash = await bcrypt.hash(c.mdp, config.bcryptCout);
    // "on conflict do nothing" : on peut relancer le script sans erreur
    const res = await pool.query(
      `insert into users (first_name, last_name, email, password_hash)
       values ($1, $2, $3, $4) on conflict (email) do nothing`,
      [c.prenom, c.nom, c.email, hash]
    );
    console.log(c.email + (res.rowCount ? ' : créé' : ' : existe déjà'));
  }
}

main()
  .catch((err) => {
    console.error('erreur : ' + err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
