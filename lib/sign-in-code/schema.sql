create table sign_in_codes (
  id text primary key,         -- a hash of the cookie of the browser that asked
  email text not null,
  code_hash text not null,     -- never the code itself
  tries integer not null default 0,
  expires_at timestamptz not null
);

create table sign_in_limits (
  id text primary key,         -- a hash of an email address or of a caller
  hits integer not null,
  ends_at timestamptz not null
);
