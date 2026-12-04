-- Keeps `record_event`'s name list in step with the site's events.
-- 1. Adds `recap_shared` (recap shares were counted as card shares before), `invite_shared` (top page and
--    league invites) and `challenge_opened` (someone opened a challenge link).
-- 2. Drops `recap_video_downloaded`: the recap video is gone and nothing sends it.
-- Page paths need no change here: `record_page_view` accepts any path the site's own check lets through.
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
    'invite_shared', 'challenge_opened'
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
