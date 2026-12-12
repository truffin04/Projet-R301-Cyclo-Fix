// assemble l'application express (sans la démarrer : voir server.js)
const path = require('path');
const express = require('express');
const session = require('express-session');
const PgSession = require('connect-pg-simple')(session);
const swaggerUi = require('swagger-ui-express');

const config = require('./config');
const pool = require('./db');
const swaggerSpec = require('./swagger');

const app = express();

app.disable('x-powered-by'); // inutile de dire à tout le monde qu'on utilise express
if (config.cookieSecure) {
  app.set('trust proxy', 1); // derrière un proxy https, pour que le cookie "secure" fonctionne
}

// moteur de template : ejs
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '..', 'views'));

// fichiers statiques (css) : avant la session, ils n'en ont pas besoin
app.use(express.static(path.join(__dirname, '..', 'public')));

// documentation swagger (q21)
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { swaggerOptions: { persistAuthorization: true } }));

// lit les formulaires html
app.use(express.urlencoded({ extended: false }));

// sessions : stockées dans postgresql (table "session"), donc elles survivent à un redémarrage (q11)
app.use(
  session({
    store: new PgSession({ pool, tableName: 'session' }),
    name: 'cyclofix.sid',
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false, // pas de session (ni de cookie) tant qu'on n'a rien à y mettre
    cookie: {
      httpOnly: true,                // le javascript de la page ne peut pas lire le cookie
      sameSite: 'lax',               // le cookie n'est pas envoyé par les formulaires d'autres sites
      secure: config.cookieSecure,
      maxAge: config.sessionDureeMs, // q9 : deux heures, puis il faut se reconnecter
    },
  })
);

// variable disponible dans toutes les vues : sert au menu du haut (q20)
app.use((req, res, next) => {
  res.locals.estConnecte = Boolean(req.session.userId);
  next();
});

// routes
app.get('/', (req, res) => res.render('accueil'));
app.use(require('./routes/auth'));
app.use('/compte', require('./routes/compte'));
app.use(require('./routes/motDePasseOublie'));
app.use('/api', require('./routes/api'));

// page introuvable
app.use((req, res) => {
  res.status(404).render('erreur', { titre: 'Page introuvable', message: "Cette page n'existe pas." });
});

// erreur imprévue : on log pour nous, on affiche un message neutre au client
// (express 5 envoie ici aussi les erreurs des fonctions async)
app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);
  // l'erreur a pu arriver avant la session : on évite de planter la page d'erreur elle-même
  res.locals.estConnecte = Boolean(req.session && req.session.userId);
  // erreur du client (ex : formulaire trop gros) : on garde son code 4xx, sinon 500
  const statut = err.status >= 400 && err.status < 500 ? err.status : 500;
  const message = statut === 500 ? 'Une erreur est survenue. Réessayez dans un instant.' : 'Votre demande est incorrecte.';
  res.status(statut).render('erreur', { titre: 'Erreur', message });
});

module.exports = app;
