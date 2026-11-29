/**
 * Programming languages the leaderboard can be filtered by and that can get their own page, as GitHub names
 * them, with their URL segment. Markup, styles, notebooks and build files are left out: nearly every account
 * has them, so they say little about a developer. Segments are written out because "C", "C#" and "C++"
 * would otherwise all become `c`.
 */
export const LANGUAGE_SLUGS = {
  JavaScript: "javascript",
  TypeScript: "typescript",
  Python: "python",
  "C#": "csharp",
  Java: "java",
  PHP: "php",
  Go: "go",
  Dart: "dart",
  Kotlin: "kotlin",
  C: "c",
  Rust: "rust",
  Swift: "swift",
  "C++": "cpp",
  Ruby: "ruby",
  Vue: "vue",
  Svelte: "svelte",
  Scala: "scala",
  Elixir: "elixir",
  Haskell: "haskell",
  Lua: "lua",
  Zig: "zig",
  Julia: "julia",
  R: "r",
  Perl: "perl",
  Clojure: "clojure",
  OCaml: "ocaml",
  "Objective-C": "objective-c",
  Solidity: "solidity",
  GDScript: "gdscript"
} as const

export type Language = keyof typeof LANGUAGE_SLUGS

/** A language counts for a developer from this share of their (star weighted) code; a person can have several. */
export const LANGUAGE_MIN_SHARE = 0.2

/**
 * A language gets its own page once this many developers use it. Lower than for countries: a language's
 * headcount moves with every refresh, so the bigger languages keep clear of the threshold.
 */
export const LANGUAGE_PAGE_MIN = 20
