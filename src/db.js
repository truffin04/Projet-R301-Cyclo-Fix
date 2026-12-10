// une seule connexion partagee (un "pool") vers postgresql
const { Pool } = require('pg');
const config = require('./config');

const pool = new Pool({ connectionString: config.databaseUrl });

module.exports = pool;
