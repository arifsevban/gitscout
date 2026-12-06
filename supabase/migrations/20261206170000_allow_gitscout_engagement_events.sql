-- Keeps `record_event`'s name list in step with the site's events. Additive only: every earlier name stays
-- allowed, so tabs still open on an older build keep counting while the new build rolls out.
-- New: `duel_started`, `league_action`, `profile_updated`, `profile_setup`, `special_card_saved`,
-- `recap_embed_copied`, `player_link_clicked`, `outbound_clicked`, `cta_clicked` and `feature_used`.
-- Everything else is unchanged.

create or replace function gitscout.record_event(p_name text, p_data jsonb, p_ip text, p_ua text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_data jsonb := coalesce(p_data, '{}');
  v_login text;
begin
  if p_name is null or p_name not in (
    'card_requested', 'card_request_failed', 'card_downloaded', 'card_shared',
    'duel_shared', 'github_star_clicked', 'readme_badge_copied', 'sign_in_started',
    'recap_story_opened', 'recap_finale_reached', 'recap_image_downloaded', 'recap_shared',
    'invite_shared', 'challenge_opened',
    'duel_started', 'league_action', 'profile_updated', 'profile_setup', 'special_card_saved',
    'recap_embed_copied', 'player_link_clicked', 'outbound_clicked', 'cta_clicked', 'feature_used'
  ) then
    raise exception 'unknown event' using errcode = '22023';
  end if;

  -- Every login an event names must be a registered player.
  foreach v_login in array array[v_data ->> 'login', v_data ->> 'left', v_data ->> 'right'] loop
    if v_login is not null
      and not exists (select 1 from gitscout.players where login = lower(v_login)) then
      return;
    end if;
  end loop;

  if not gitscout.first_seen(gitscout.visitor_hash(p_ip, 'ip'), 'event', p_name || v_data::text) then
    return;
  end if;

  insert into gitscout.events as t (day, name, data, count, visitors, source)
  values ((now() at time zone 'utc')::date, p_name, v_data, 1, 1, 'site')
  on conflict (day, name, data, source) do update
    set count = t.count + 1, visitors = t.visitors + 1;
end;
$$;

-- Moves past rows whose value has a counterpart in today's site onto it, so each series reads as one.
-- A moved row is added onto the row already there for that day (count and visitors summed; a visitor
-- counted under both values shows twice, which the old split already did), then the old row is gone.
--   sign_in_started   placement season    -> recap   (the recap page was called the season page)
--   recap_story_opened from button        -> cover   (the recap page's play button is now its cover's)
--   card_shared       target copy_x       -> x       (copying the X text became posting on X)
--   card_shared       target copy_linkedin -> linkedin
--   card_request_failed a raw error text  -> other   (unknown reasons have been sent as `other` since)
-- Values with no counterpart stay as they were: card_shared native and image, github_star_clicked card,
-- card_requested without `from` and recap_story_opened without `from`.
with moved as (
  delete from gitscout.events
  where (name = 'sign_in_started' and data ->> 'placement' = 'season')
    or (name = 'recap_story_opened' and data ->> 'from' = 'button')
    or (name = 'card_shared' and data ->> 'target' in ('copy_x', 'copy_linkedin'))
    or (name = 'card_request_failed' and data ->> 'reason' not in (
      'github:not-found', 'github:rate-limit', 'github:missing-token', 'github:request',
      'limit:too-many-requests', 'limit:ip-lookups', 'other'
    ))
  returning day, name, data, count, visitors, source
),
renamed as (
  select day, name, source, count, visitors,
    case
      when name = 'sign_in_started' then data || '{"placement": "recap"}'
      when name = 'recap_story_opened' then data || '{"from": "cover"}'
      when name = 'card_shared' then
        data || jsonb_build_object('target', replace(data ->> 'target', 'copy_', ''))
      else data || '{"reason": "other"}'
    end as data
  from moved
)
insert into gitscout.events as t (day, name, data, count, visitors, source)
select day, name, data, sum(count), sum(visitors), source
from renamed
group by day, name, data, source
on conflict (day, name, data, source) do update
  set count = t.count + excluded.count, visitors = t.visitors + excluded.visitors;
