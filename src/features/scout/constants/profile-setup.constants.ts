/** localStorage key that remembers the profile setup box was closed in this browser. */
export const PROFILE_SETUP_DISMISSED_KEY = "gitscout:profile-setup-dismissed"

/** The setup steps, in order. */
export const PROFILE_SETUP_STEPS = ["team", "place", "personal", "done"] as const

export type ProfileSetupStep = (typeof PROFILE_SETUP_STEPS)[number]
