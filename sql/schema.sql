-- schéma de la base cyclo'fix
-- script rejouable sans danger (create table if not exists)

-- les clients
create table if not exists users (
  id            serial primary key,
  first_name    varchar(100) not null,
  last_name     varchar(100) not null,
  email         varchar(254) not null unique,  -- toujours stocké en minuscules
  password_hash varchar(100) not null,         -- hash bcrypt, jamais le mot de passe lui-même
  created_at    timestamptz  not null default now()
);

-- les connexions en cours (table lue et écrite par connect-pg-simple)
-- on la crée nous-mêmes pour que le readme n'ait qu'une seule étape
create table if not exists session (
  sid    varchar      not null primary key,
  sess   json         not null,
  expire timestamp(6) not null
);
create index if not exists idx_session_expire on session (expire);

-- les codes "mot de passe oublié" : au plus un code par client
create table if not exists reset_codes (
  user_id    integer     primary key references users(id) on delete cascade,
  code       char(6)     not null,
  expires_at timestamptz not null,
  attempts   integer     not null default 0  -- essais ratés, pour bloquer le brute force
);
