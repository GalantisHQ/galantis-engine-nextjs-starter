create table reset_links (
  id text primary key,         -- a hash of what stands in the link, never the link itself
  email text not null,
  expires_at timestamptz not null
);

create table reset_limits (
  id text primary key,         -- a hash of an email address or of a caller
  hits integer not null,
  ends_at timestamptz not null
);
