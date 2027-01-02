create table order_updates (
  id text primary key,         -- random, and it stands on the button in WhatsApp
  order_ref text not null,
  phone text not null,
  words text not null,         -- what the person said yes to, word for word
  place text not null,
  agreed_at timestamptz not null,
  message_id text unique       -- the message that went out on this yes
);
create index order_updates_by_order on order_updates (order_ref);

create table order_update_events (
  id text primary key          -- a webhook that was handled, so that it is not handled again
);
