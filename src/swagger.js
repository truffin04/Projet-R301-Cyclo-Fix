// documentation openapi affichée sur /api-docs (q21)
// toutes les adresses du serveur y sont décrites, pages html comprises

const formulaire = (champs, requis) => ({
  required: true,
  content: {
    'application/x-www-form-urlencoded': {
      schema: { type: 'object', required: requis, properties: champs },
    },
  },
});

const texte = (description, exemple) => ({ type: 'string', description, example: exemple });
const motDePasse = (description) => ({ type: 'string', format: 'password', description });

const page = { description: 'page html', content: { 'text/html': { schema: { type: 'string' } } } };
const pageAvecErreurs = { description: 'formulaire réaffiché avec les erreurs', content: { 'text/html': { schema: { type: 'string' } } } };
const redirection = (vers) => ({ description: 'redirection vers ' + vers });
const connexionRequise = { description: 'pas connecté : redirection vers /connexion' };

module.exports = {
  openapi: '3.0.3',
  info: {
    title: "Cyclo'Fix : comptes clients",
    version: '1.0.0',
    description:
      "Toutes les adresses du serveur. Les pages html sont des formulaires envoyés en " +
      "application/x-www-form-urlencoded. L'outil du comptoir (/api/codes-oubli) renvoie du json " +
      "et demande la clé du comptoir : cliquez sur Authorize pour la saisir.",
  },
  tags: [
    { name: 'Pages', description: 'pages html du site' },
    { name: 'Compte', description: 'pages réservées aux clients connectés' },
    { name: 'Mot de passe oublié', description: 'retrouver son accès avec un code lu au téléphone' },
    { name: 'Comptoir', description: 'outil de karim (json, clé obligatoire)' },
  ],
  components: {
    securitySchemes: {
      cleComptoir: { type: 'apiKey', in: 'header', name: 'x-api-key', description: 'clé du comptoir (variable KARIM_API_KEY du serveur)' },
    },
  },
  paths: {
    '/': {
      get: { tags: ['Pages'], summary: "page d'accueil", responses: { 200: page } },
    },
    '/inscription': {
      get: { tags: ['Pages'], summary: "formulaire d'inscription", responses: { 200: page, 302: redirection('/compte (déjà connecté)') } },
      post: {
        tags: ['Pages'],
        summary: 'créer un compte (le client est connecté ensuite)',
        requestBody: formulaire(
          {
            prenom: texte('prénom', 'Paul'),
            nom: texte('nom', 'Martin'),
            email: texte('email (majuscules ignorées)', 'paul.martin@example.com'),
            motDePasse: motDePasse('10 caractères minimum, dont un chiffre'),
            confirmation: motDePasse('le même mot de passe, retapé'),
          },
          ['prenom', 'nom', 'email', 'motDePasse', 'confirmation']
        ),
        responses: {
          302: redirection('/compte'),
          400: pageAvecErreurs,
          409: { description: 'un compte existe déjà avec cet email (formulaire réaffiché)', content: { 'text/html': { schema: { type: 'string' } } } },
        },
      },
    },
    '/connexion': {
      get: {
        tags: ['Pages'],
        summary: 'formulaire de connexion',
        parameters: [
          { name: 'info', in: 'query', required: false, description: 'message à afficher', schema: { type: 'string', enum: ['deconnecte', 'mdp-change'] } },
        ],
        responses: { 200: page, 302: redirection('/compte (déjà connecté)') },
      },
      post: {
        tags: ['Pages'],
        summary: 'se connecter',
        requestBody: formulaire(
          { email: texte('email', 'paul.martin@example.com'), motDePasse: motDePasse('mot de passe') },
          ['email', 'motDePasse']
        ),
        responses: {
          302: redirection("la page demandée avant la connexion, ou /compte"),
          401: { description: 'Email ou mot de passe incorrect. (même réponse si l\'email est inconnu)', content: { 'text/html': { schema: { type: 'string' } } } },
        },
      },
    },
    '/deconnexion': {
      post: {
        tags: ['Pages'],
        summary: 'se déconnecter (la session est détruite côté serveur)',
        responses: { 302: redirection('/connexion?info=deconnecte') },
      },
    },
    '/compte': {
      get: { tags: ['Compte'], summary: "espace client : nom, email, date de création", responses: { 200: page, 302: connexionRequise } },
    },
    '/compte/mot-de-passe': {
      get: {
        tags: ['Compte'],
        summary: 'formulaire de changement de mot de passe',
        parameters: [
          { name: 'info', in: 'query', required: false, description: 'message de succès', schema: { type: 'string', enum: ['modifie'] } },
        ],
        responses: { 200: page, 302: connexionRequise },
      },
      post: {
        tags: ['Compte'],
        summary: 'changer son mot de passe (les autres appareils sont déconnectés)',
        requestBody: formulaire(
          {
            motDePasseActuel: motDePasse('mot de passe actuel'),
            motDePasse: motDePasse('nouveau mot de passe (10 caractères minimum, dont un chiffre)'),
            confirmation: motDePasse('le nouveau mot de passe, retapé'),
          },
          ['motDePasseActuel', 'motDePasse', 'confirmation']
        ),
        responses: { 302: redirection('/compte/mot-de-passe?info=modifie'), 400: pageAvecErreurs },
      },
    },
    '/mot-de-passe-oublie': {
      get: { tags: ['Mot de passe oublié'], summary: "étape 1 : formulaire pour demander un code", responses: { 200: page } },
      post: {
        tags: ['Mot de passe oublié'],
        summary: 'créer un code (même réponse si le compte existe ou non)',
        requestBody: formulaire({ email: texte('email du compte', 'paul.martin@example.com') }, ['email']),
        responses: {
          200: { description: "message : Si un compte existe avec cet email, un code a été créé. Appelez-nous au 03 84 00 00 00.", content: { 'text/html': { schema: { type: 'string' } } } },
          400: pageAvecErreurs,
        },
      },
    },
    '/reinitialisation': {
      get: { tags: ['Mot de passe oublié'], summary: "étape 2 : formulaire code + nouveau mot de passe", responses: { 200: page } },
      post: {
        tags: ['Mot de passe oublié'],
        summary: 'changer le mot de passe avec le code lu par karim (toutes les connexions sont fermées)',
        requestBody: formulaire(
          {
            email: texte('email du compte', 'paul.martin@example.com'),
            code: texte('code à 6 chiffres', '123456'),
            motDePasse: motDePasse('nouveau mot de passe (10 caractères minimum, dont un chiffre)'),
            confirmation: motDePasse('le nouveau mot de passe, retapé'),
          },
          ['email', 'code', 'motDePasse', 'confirmation']
        ),
        responses: {
          302: redirection('/connexion?info=mdp-change'),
          400: { description: 'champs invalides, ou "Code invalide ou expiré." (code faux, périmé, déjà utilisé ou bloqué : un seul message)', content: { 'text/html': { schema: { type: 'string' } } } },
        },
      },
    },
    '/api/codes-oubli': {
      get: {
        tags: ['Comptoir'],
        summary: "lire le code « mot de passe oublié » d'un client (outil de karim)",
        security: [{ cleComptoir: [] }],
        parameters: [
          { name: 'email', in: 'query', required: true, description: 'email du client', schema: { type: 'string', example: 'paul.martin@example.com' } },
        ],
        responses: {
          200: {
            description: 'le code et son heure de fin',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    email: { type: 'string', example: 'paul.martin@example.com' },
                    code: { type: 'string', example: '048213' },
                    expireLe: { type: 'string', format: 'date-time', example: '2026-12-18T10:15:00.000Z' },
                  },
                },
              },
            },
          },
          400: { description: "paramètre email manquant", content: { 'application/json': { schema: { type: 'object', properties: { erreur: { type: 'string' } } } } } },
          401: { description: 'clé absente ou incorrecte', content: { 'application/json': { schema: { type: 'object', properties: { erreur: { type: 'string' } } } } } },
          404: { description: 'aucun code valable pour cet email', content: { 'application/json': { schema: { type: 'object', properties: { erreur: { type: 'string' } } } } } },
        },
      },
    },
  },
};
