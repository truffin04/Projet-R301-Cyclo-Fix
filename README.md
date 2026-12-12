**Cyclo'Fix : espace client, étape 1 (les comptes)**

Application web pour l'atelier de réparation de vélos Cyclo'Fix à Belfort. Cette étape gère uniquement les comptes clients : créer un compte, se connecter, se déconnecter, changer son mot de passe et retrouver l'accès en cas d'oubli. Projet R301, fait avec Node.js, Express, EJS et PostgreSQL.

**Installation et lancement**

- Il faut installer Node.js (version 20 ou plus) et PostgreSQL.
- Récupérer le projet puis lancer : npm install
- Créer l'utilisateur et la base PostgreSQL, par exemple sous Linux : sudo -u postgres psql -c "create user cyclofix with password 'cyclofix';" puis sudo -u postgres psql -c "create database cyclofix owner cyclofix;"
- Ouvrir / créer le fichier .env et le remplir. PORT est le port du site (3000). DATABASE_URL est l'adresse de la base, pour l'exemple ci-dessus : postgres://cyclofix:cyclofix@localhost:5432/cyclofix (le port de PostgreSQL est 5432, pas 3000). SESSION_SECRET est une longue chaîne au hasard, on peut la générer avec la commande openssl rand -hex 32. KARIM_API_KEY est la clé du comptoir, à inventer, longue et secrète. COOKIE_SECURE reste à false en local et passe à true derrière https.
- Créer les tables : npm run db:init
- Ajouter les comptes d'exemple (facultatif) : npm run db:seed. Les deux comptes sont paul.martin@example.com avec le mot de passe velo-rouge-2026, et julie.durand@example.com avec le mot de passe pedale-bleue-42. Il faudra les supprimer avant une vraie mise en ligne.
- Lancer le site : npm start, puis ouvrir http://localhost:3000

**Pages disponibles**

- Accueil : /
- Inscription : /inscription
- Connexion : /connexion
- Espace client : /compte
- Changer son mot de passe : /compte/mot-de-passe
- Mot de passe oublié, demander un code : /mot-de-passe-oublie
- Mot de passe oublié, saisir le code et le nouveau mot de passe : /reinitialisation
- Documentation Swagger de toutes les adresses : /api-docs
- Outil de Karim : /api/codes-oubli?email=... (clé obligatoire)

**Mot de passe oublié (rôle de Karim)**

- Le client demande un code sur /mot-de-passe-oublie, puis appelle l'atelier.
- Karim ouvre /api-docs, clique sur Authorize, saisit la clé du comptoir (KARIM_API_KEY), puis utilise GET /api/codes-oubli avec l'email du client. Il lit le code et son heure de fin au client.
- Le client saisit son email, le code et son nouveau mot de passe sur /reinitialisation. Le code vaut 15 minutes et ne sert qu'une fois.
- Quand les emails existeront, il suffira d'envoyer le code par email dans src/routes/motDePasseOublie.js, à l'endroit où le code est créé.

**Organisation du code**

- src/routes : les adresses du site (auth.js, compte.js, motDePasseOublie.js, api.js).
- src/services : les requêtes SQL, pour que les routes n'en contiennent pas.
- src/middlewares : la vérification "il faut être connecté".
- src/utils : la validation des saisies et des aides pour les sessions.
- src/swagger.js : la description de toutes les adresses pour /api-docs.
- views : les pages EJS. sql : le schéma de la base. scripts : création des tables et comptes d'exemple.

**Pourquoi EJS plutôt que Handlebars**

- EJS, c'est du HTML avec du JavaScript qu'on connaît déjà, alors qu'Handlebars demande d'apprendre une syntaxe en plus.
- Avec Express, EJS se branche en une ligne. Handlebars demande un paquet supplémentaire, de la configuration, et des fonctions à écrire dès qu'on veut une simple comparaison.
- Côté sécurité, c'est équivalent : EJS protège automatiquement les données affichées avec la syntaxe d'affichage normale.

**Décisions prises en plus des deux documents**

- Les mots de passe sont hachés avec bcryptjs. On l'a préféré à bcrypt car il s'installe partout sans compilation, ce qui simplifie l'installation pour quelqu'un qui n'est pas développeur. Le mot de passe est limité à 72 caractères car bcrypt ignore le reste.
- Un code de mot de passe oublié est bloqué après 5 essais ratés, sinon on pourrait deviner un code à 6 chiffres en 15 minutes. Le code est généré avec le module crypto de Node, dont le hasard est sûr.
- Le code est stocké en clair en base car Karim doit pouvoir le relire. Ce n'est pas un mot de passe : il est valable 15 minutes, sert une fois, et est supprimé ensuite.
- Pour l'étape 2 du mot de passe oublié, le client retape son email, car les codes ne sont pas uniques entre clients. Le message d'erreur est toujours "Code invalide ou expiré.", comme demandé.
- La session dure 2 heures à partir de la connexion et n'est pas prolongée à chaque clic, pour que la durée de la médiathèque soit respectée. Elle est stockée en base, donc un redémarrage du serveur ne déconnecte personne.
- L'identifiant de session est renouvelé à chaque connexion ou inscription pour éviter la fixation de session. Le cookie est HttpOnly et SameSite Lax, ce qui protège des formulaires venant d'autres sites, sans jeton supplémentaire.
- La déconnexion se fait avec un bouton (POST) et pas un lien, pour qu'un autre site ne puisse pas déconnecter le client. La session est supprimée côté serveur.
- Après la connexion, on renvoie vers la page voulue seulement si c'est une adresse interne au site, pour éviter les redirections vers un site piégé.
- L'outil de Karim est une adresse GET qui lit la clé dans l'en-tête x-api-key, comparée de façon à ne pas pouvoir la deviner par le temps de réponse. Il ne renvoie jamais un code périmé.
- Toutes les adresses sont décrites dans Swagger, formulaires compris, car la cliente demande toutes celles qui reçoivent ou renvoient des données.
- Un client déjà connecté qui ouvre /connexion ou /inscription est renvoyé vers son espace. L'email est mis en minuscules et les espaces autour des champs sont retirés. L'email est contrôlé simplement pour ne pas refuser de vrais emails.
- Toutes les requêtes SQL sont paramétrées pour éviter l'injection SQL. Une erreur imprévue affiche un message neutre au client, le détail va seulement dans les logs.
- Les tables sont créées avec npm run db:init pour avoir la même commande sur tous les systèmes.

**Limites connues**

- Pas de limitation du nombre de tentatives de connexion, à ajouter avant une vraie mise en ligne (par exemple avec express-rate-limit).
- Pas de jeton CSRF, la protection repose sur SameSite Lax. Pas non plus de helmet, dont la configuration par défaut gêne la page Swagger.
- Pour un email inconnu, la réponse de "mot de passe oublié" est un peu plus rapide. Seule la connexion a un temps de réponse égalisé, comme demandé.
- Pas de tests automatiques.
