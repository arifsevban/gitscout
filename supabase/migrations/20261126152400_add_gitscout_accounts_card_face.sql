-- The card face shown by default on a verified account's profile page. If empty, the real card.
-- 'team' is the favorite team's card, 'github-star' a card open only to those in the GitHub Stars program (checked
-- in the app). Rankings and duels always use the real card. An insert-only, reversible change.
alter table gitscout.accounts add column card_face text
  check (card_face in ('team', 'github-star'));

grant update (card_face) on gitscout.accounts to gitscout_app;
