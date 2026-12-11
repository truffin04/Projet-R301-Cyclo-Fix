// fermer des connexions ouvertes d'un client
// la table "session" contient, pour chaque connexion, un json avec l'identifiant du client (champ user id)
const pool = require('../db');

// toutes les connexions du client (après un mot de passe oublié, q19)
async function fermerToutes(userId) {
  await pool.query("delete from session where sess->>'userId' = $1", [String(userId)]);
}

// toutes sauf celle de l'appareil en cours (après un changement de mot de passe, q14)
async function fermerLesAutres(userId, sidActuel) {
  await pool.query("delete from session where sess->>'userId' = $1 and sid <> $2", [
    String(userId),
    sidActuel,
  ]);
}

module.exports = { fermerToutes, fermerLesAutres };
