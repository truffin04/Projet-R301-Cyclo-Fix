// lit le fichier .env puis vérifie que tout ce qui est obligatoire est là
require('dotenv').config({ quiet: true });

const manquantes = ['DATABASE_URL', 'SESSION_SECRET', 'KARIM_API_KEY'].filter(
  (nom) => !process.env[nom]
);
if (manquantes.length > 0) {
  console.error('variables manquantes dans .env : ' + manquantes.join(', '));
  console.error('copiez .env.example en .env et remplissez-le (voir le readme)');
  process.exit(1);
}

module.exports = {
  port: process.env.PORT || 3000,
  databaseUrl: process.env.DATABASE_URL,
  sessionSecret: process.env.SESSION_SECRET,
  karimApiKey: process.env.KARIM_API_KEY,
  cookieSecure: process.env.COOKIE_SECURE === 'true',

  // règles du questionnaire
  sessionDureeMs: 2 * 60 * 60 * 1000, // q9 : deux heures
  codeDureeMs: 15 * 60 * 1000,        // q17 : quinze minutes
  motDePasseMin: 10,                  // q3 : au moins 10 caractères (et un chiffre)

  // choix personnels (expliqués dans le readme)
  motDePasseMax: 72,                  // bcrypt ignore tout ce qui dépasse 72 caractères
  codeEssaisMax: 5,                   // après 5 mauvais essais, le code est détruit
  bcryptCout: 10,                     // "coût" du hachage : plus c'est haut, plus c'est lent
};
