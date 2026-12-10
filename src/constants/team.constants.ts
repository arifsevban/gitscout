/** Countries that get a tab in the team showcase, in display order. The country is used instead of the league name. */
export const TEAM_COUNTRIES = ["turkey", "england", "spain", "germany", "italy", "france"] as const

export type TeamCountry = (typeof TEAM_COUNTRIES)[number]

/** Each country's teams, in showcase display order. The ids are used in the URL and in the database. */
export const TEAMS_BY_COUNTRY = {
  turkey: ["galatasaray", "fenerbahce", "besiktas", "trabzonspor", "bursaspor", "goztepe"],
  england: ["arsenal", "chelsea", "liverpool", "manchester-city", "manchester-united", "tottenham"],
  spain: ["real-madrid", "barcelona", "atletico-madrid", "athletic-club", "sevilla", "valencia"],
  germany: ["bayern-munchen", "borussia-dortmund", "bayer-leverkusen"],
  italy: ["inter", "juventus", "milan", "napoli", "roma", "lazio"],
  france: ["paris-saint-germain", "marseille", "lyon"]
} as const satisfies Record<TeamCountry, readonly string[]>

/**
 * Favourite teams selectable in settings; leaving it empty is also possible. The values match the database constraint:
 * when a team is added, the constraint is updated with a migration too.
 */
export const TEAMS = [
  ...TEAMS_BY_COUNTRY.turkey,
  ...TEAMS_BY_COUNTRY.england,
  ...TEAMS_BY_COUNTRY.spain,
  ...TEAMS_BY_COUNTRY.germany,
  ...TEAMS_BY_COUNTRY.italy,
  ...TEAMS_BY_COUNTRY.france
] as const

export type Team = (typeof TEAMS)[number]

/** Club names are written the same in every language. */
export const TEAM_NAMES = {
  galatasaray: "Galatasaray",
  fenerbahce: "Fenerbahçe",
  besiktas: "Beşiktaş",
  trabzonspor: "Trabzonspor",
  arsenal: "Arsenal",
  chelsea: "Chelsea",
  liverpool: "Liverpool",
  "manchester-city": "Manchester City",
  "manchester-united": "Manchester United",
  tottenham: "Tottenham Hotspur",
  "real-madrid": "Real Madrid",
  barcelona: "Barcelona",
  "atletico-madrid": "Atlético Madrid",
  "bayern-munchen": "Bayern München",
  "borussia-dortmund": "Borussia Dortmund",
  inter: "Inter",
  juventus: "Juventus",
  milan: "Milan",
  napoli: "Napoli",
  "paris-saint-germain": "Paris Saint-Germain",
  bursaspor: "Bursaspor",
  goztepe: "Göztepe",
  "athletic-club": "Athletic Bilbao",
  sevilla: "Sevilla",
  valencia: "Valencia",
  "bayer-leverkusen": "Bayer Leverkusen",
  roma: "Roma",
  lazio: "Lazio",
  marseille: "Marseille",
  lyon: "Lyon"
} as const satisfies Record<Team, string>
