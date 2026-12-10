-- The favorite team list expands from the big four to 30 teams (Turkey, England, Spain, Germany, Italy, France).
-- It only widens the allowed values; existing rows are already inside the new list. The list is
-- kept identical to `TEAMS` in `src/constants/team.constants.ts`.
alter table gitscout.accounts drop constraint accounts_favorite_team_check;
alter table gitscout.accounts add constraint accounts_favorite_team_check
  check (favorite_team in (
    'galatasaray', 'fenerbahce', 'besiktas', 'trabzonspor', 'bursaspor', 'goztepe',
    'arsenal', 'chelsea', 'liverpool', 'manchester-city', 'manchester-united', 'tottenham',
    'real-madrid', 'barcelona', 'atletico-madrid', 'athletic-club', 'sevilla', 'valencia',
    'bayern-munchen', 'borussia-dortmund', 'bayer-leverkusen',
    'inter', 'juventus', 'milan', 'napoli', 'roma', 'lazio',
    'paris-saint-germain', 'marseille', 'lyon'
  ));
