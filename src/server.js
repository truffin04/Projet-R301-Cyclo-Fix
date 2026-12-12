// point d'entrée : npm start
const config = require('./config');
const app = require('./app');

app.listen(config.port, () => {
  console.log('serveur démarré sur http://localhost:' + config.port);
});
