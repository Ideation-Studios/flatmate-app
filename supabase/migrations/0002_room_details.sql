-- Room details asked in the "I have a room" questionnaire.
-- rent, deposit, furnishing and house_rules already exist on listings.
create type room_type as enum ('private', 'shared');

alter table listings
  add column room_type room_type not null default 'private',
  add column flatmates_now int not null default 0 check (flatmates_now >= 0),
  add column available text not null default 'now' check (available in ('now', 'next-month', 'later'));
