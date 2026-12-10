// crée les tables : npm run db:init
const fs = require('fs');
const path = require('path');
const pool = require('../src/db');

async function main() {
  const sql = fs.readFileSync(path.join(__dirname, '..', 'sql', 'schema.sql'), 'utf8');
  await pool.query(sql);
  console.log('tables créées (ou déjà présentes)');
}

main()
  .catch((err) => {
    console.error('erreur : ' + err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
