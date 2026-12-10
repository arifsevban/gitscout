-- First versions without de-duplication; the site now calls the versions that take IP and browser info.
drop function gitscout.record_page_view(text);
drop function gitscout.record_event(text, jsonb);
