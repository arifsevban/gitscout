-- The refresh job updates `players.facts` as `gitscout_refresher`, which recomputes the generated
-- `month_points` column; without execute on its function every refresh failed with "permission denied".
grant execute on function gitscout.calendar_month_points(jsonb) to gitscout_refresher;
