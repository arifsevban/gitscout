-- Two more card faces a verified account can show on its profile: 'pixel' (pixel art) and 'brick' (built from
-- toy bricks). Both are drawn in the browser and only on the profile; link previews and README badges keep the real
-- card. Only widens the check, so existing rows stay valid; reversible by restoring the old list.
alter table gitscout.accounts drop constraint accounts_card_face_check;
alter table gitscout.accounts add constraint accounts_card_face_check
  check (card_face in ('team', 'github-star', 'pixel', 'brick'));
