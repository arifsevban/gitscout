import { useState } from "react"

import { Link } from "@tanstack/react-router"
import { Check, Trophy, X } from "lucide-react"
import { cn } from "cn"

import { GENDERS } from "@/constants/account.constants"
import type { Gender } from "@/constants/account.constants"
import { TEAM_NAMES } from "@/constants/team.constants"
import type { Team, TeamCountry } from "@/constants/team.constants"

import type { PublicViewer } from "@/lib/auth.functions"
import { getLangParam } from "@/helpers/localized-url"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "@/components/ui/alert-dialog"
import { Button, buttonVariants } from "@/components/ui/button"
import { FieldError } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { BirthDateField } from "@/features/scout/components/BirthDateField"
import { PlayerCard } from "@/features/scout/components/PlayerCard"
import { CountryField } from "@/features/scout/components/ProfileForm"
import { FLAG_CLASS } from "@/features/scout/constants/country-flag.constants"
import type { CountryCode } from "@/features/scout/constants/player-country.constants"
import { PROFILE_SETUP_STEPS } from "@/features/scout/constants/profile-setup.constants"
import type { ProfileSetupStep } from "@/features/scout/constants/profile-setup.constants"
import { CITY_LENGTH } from "@/features/scout/constants/profile.constants"
import {
  TEAM_COUNTRY_FLAGS,
  TEAM_COUNTRY_NAMES
} from "@/features/scout/constants/team-country.constants"
import { sortedTeamCountries, sortedTeams } from "@/features/scout/helpers/team-sort"
import { useUpdateBirthDate } from "@/features/scout/hooks/use-update-birth-date"
import { useUpdateProfileCountry } from "@/features/scout/hooks/use-update-profile-country"
import { useUpdateProfileDetails } from "@/features/scout/hooks/use-update-profile-details"
import { TeamCrest } from "@/features/scout/icons/TeamCrest"
import { profileFormSchema } from "@/features/scout/schemas/profile.schema"
import type { CardOccasion } from "@/features/scout/types/card-preview.types"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/** Radio value for "rather not say". */
const NONE = "none"

const GENDER_LABELS = {
  female: m.gender_female,
  male: m.gender_male
} as const satisfies Record<Gender, () => string>

/** The steps the counter counts; the closing screen isn't one of them. */
const COUNTED_STEPS = PROFILE_SETUP_STEPS.length - 1

const formatDate = (value: string) =>
  new Intl.DateTimeFormat(getLocale(), { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(`${value}T00:00:00Z`)
  )

type Save = () => Promise<unknown>

type ProfileSetupProps = {
  player: ListPlayer
  viewer: PublicViewer | null
  /** Development preview: every step works, nothing is saved. */
  preview: boolean
  /** Shows the picked team's card on the profile before and after it's saved. */
  onPreviewFace: (face: CardOccasion | null) => void
  onClose: () => void
}

/**
 * An optional three-step setup on the owner's profile: team (which turns the card into the team card), place, and
 * the private details. Each step saves on its own, so leaving halfway keeps what was filled; every step can be
 * skipped and the box closed for good.
 */
export function ProfileSetup({
  player,
  viewer,
  preview,
  onPreviewFace,
  onClose
}: ProfileSetupProps) {
  const updateDetails = useUpdateProfileDetails()
  const updateCountry = useUpdateProfileCountry()
  const updateBirthDate = useUpdateBirthDate()

  const savedCountry = (viewer?.country ?? null) as CountryCode | null
  const [step, setStep] = useState<ProfileSetupStep>("team")
  const [team, setTeam] = useState<Team | null>(viewer?.favoriteTeam ?? null)
  const [teamCountry, setTeamCountry] = useState<TeamCountry>("turkey")
  const [country, setCountry] = useState<CountryCode | null>(savedCountry)
  const [city, setCity] = useState(viewer?.city ?? "")
  const [cityError, setCityError] = useState<string | null>(null)
  const [gender, setGender] = useState<Gender | null>(viewer?.gender ?? null)
  const [birthDate, setBirthDate] = useState("")
  const [confirmingBirth, setConfirmingBirth] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const stepIndex = PROFILE_SETUP_STEPS.indexOf(step)
  const birthSaved = Boolean(viewer?.birthDate) || viewer?.birthDateChangesLeft === 0

  const next = () => {
    setError(null)
    setStep(PROFILE_SETUP_STEPS[stepIndex + 1] ?? "done")
  }

  // Skipping the team step drops the unsaved pick from the card too.
  const skip = () => {
    if (step === "team") {
      setTeam(viewer?.favoriteTeam ?? null)
      onPreviewFace(null)
    }
    next()
  }

  /** Runs the step's saves, or nothing in the preview, then moves on; a failure keeps the step open. */
  const saveAndContinue = async (saves: Save[]) => {
    setSaving(true)
    setError(null)
    try {
      if (!preview) {
        for (const save of saves) await save()
      }
      next()
    } catch {
      setError(m.profile_save_failed())
    } finally {
      setSaving(false)
    }
  }

  const pickTeam = (picked: Team) => {
    setTeam(picked)
    onPreviewFace(picked)
  }

  const saveTeam = () => {
    if (!team) return next()
    // The card face is saved with the team: a team alone leaves the card as it was.
    return saveAndContinue([
      () => updateDetails.mutateAsync({ favoriteTeam: team, cardFace: "team" })
    ])
  }

  const savePlace = () => {
    const parsed = profileFormSchema.shape.city.safeParse(city)
    if (!parsed.success) {
      setCityError(parsed.error.issues[0]?.message ?? m.city_invalid())
      return
    }
    setCityError(null)
    const saves: Save[] = []
    if (country !== savedCountry) saves.push(() => updateCountry.mutateAsync(country))
    if (parsed.data !== (viewer?.city ?? "")) {
      saves.push(() => updateDetails.mutateAsync({ city: parsed.data }))
    }
    return saveAndContinue(saves)
  }

  const savePersonal = () => {
    const saves: Save[] = []
    if (gender !== (viewer?.gender ?? null)) {
      saves.push(() => updateDetails.mutateAsync({ gender }))
    }
    if (birthDate !== "") saves.push(() => updateBirthDate.mutateAsync(birthDate))
    return saveAndContinue(saves)
  }

  const submit = () => {
    if (step === "team") return void saveTeam()
    if (step === "place") return void savePlace()
    // A birth date can be saved only twice, so it's confirmed first, as in settings.
    if (birthDate !== "") return setConfirmingBirth(true)
    void savePersonal()
  }

  return (
    <section aria-labelledby="profile-setup-heading" className="surface flex flex-col gap-4 p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="profile-setup-heading" className="text-sm font-medium">
            {step === "done" ? m.setup_done_title() : m.setup_title()}
          </h2>
          <p className="text-xs text-muted-foreground">
            {step === "done"
              ? m.setup_done_body()
              : m.setup_progress({ step: stepIndex + 1, total: COUNTED_STEPS })}
            {preview ? ` · ${m.setup_preview_note()}` : null}
          </p>
        </div>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label={m.setup_close()}
          title={m.setup_close()}
          onClick={onClose}
          className="-me-2 -mt-2 size-8 shrink-0"
        >
          <X aria-hidden />
        </Button>
      </div>

      {step !== "done" ? (
        <ol aria-hidden className="grid grid-cols-3 gap-1.5">
          {PROFILE_SETUP_STEPS.slice(0, COUNTED_STEPS).map((item, index) => (
            <li
              key={item}
              className={cn("h-1 rounded-full bg-muted", index <= stepIndex && "bg-foreground")}
            />
          ))}
        </ol>
      ) : null}

      {step === "team" ? (
        <div className="flex flex-col gap-3">
          <StepHeading title={m.setup_team_title()} body={m.setup_team_body()} />

          {/* On phones the profile card is far above, so a small copy shows the change right here. */}
          {team ? (
            <div aria-hidden className="flex justify-center md:hidden">
              <div className="[zoom:0.55]">
                <PlayerCard player={player} occasion={team} />
              </div>
            </div>
          ) : null}

          <div
            role="group"
            aria-label={m.setup_team_countries()}
            className="flex flex-wrap gap-1.5"
          >
            {sortedTeamCountries().map((item) => {
              const Flag = TEAM_COUNTRY_FLAGS[item]
              const active = item === teamCountry
              return (
                <Button
                  key={item}
                  type="button"
                  aria-pressed={active}
                  size="sm"
                  variant={active ? "secondary" : "ghost"}
                  onClick={() => setTeamCountry(item)}
                >
                  <Flag aria-hidden className={FLAG_CLASS} />
                  {TEAM_COUNTRY_NAMES[item]()}
                </Button>
              )
            })}
          </div>

          <div
            role="radiogroup"
            aria-label={m.team_label()}
            className="grid grid-cols-2 gap-2 sm:grid-cols-3"
          >
            {sortedTeams(teamCountry).map((item) => {
              const selected = item === team
              return (
                <button
                  key={item}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => pickTeam(item)}
                  className={cn(
                    "flex min-h-12 items-center gap-2.5 rounded-lg border px-3 py-2 text-start text-sm transition-colors outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50",
                    selected && "border-foreground bg-muted font-medium"
                  )}
                >
                  <TeamCrest team={item} adaptive className="size-6 shrink-0" />
                  <span className="min-w-0 truncate">{TEAM_NAMES[item]}</span>
                  {selected ? <Check aria-hidden className="ms-auto size-4 shrink-0" /> : null}
                </button>
              )
            })}
          </div>
        </div>
      ) : null}

      {step === "place" ? (
        <div className="flex flex-col gap-3">
          <StepHeading title={m.setup_place_title()} body={m.setup_place_body()} />
          <div className="grid items-start gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              {/* CountryField names itself from this id. */}
              <Label id="country-label">{m.owner_country_label()}</Label>
              <CountryField value={country} onChange={setCountry} disabled={saving} />
              {country ? (
                <Link
                  to="/{-$lang}/leaderboard"
                  params={{ lang: getLangParam() }}
                  search={{ country: country.toLowerCase() }}
                  className="w-fit text-xs text-muted-foreground underline-offset-4 hover:underline"
                >
                  {m.setup_country_rank_link()}
                </Link>
              ) : null}
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="setup-city">{m.city_label()}</Label>
              <Input
                id="setup-city"
                value={city}
                onChange={(event) => setCity(event.target.value)}
                placeholder={m.city_placeholder()}
                autoComplete="address-level2"
                maxLength={CITY_LENGTH.max}
                disabled={saving}
                aria-invalid={cityError ? true : undefined}
                aria-describedby={cityError ? "setup-city-error" : undefined}
              />
              {cityError ? (
                <FieldError id="setup-city-error" errors={[{ message: cityError }]} />
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {step === "personal" ? (
        <div className="flex flex-col gap-3">
          <StepHeading title={m.setup_personal_title()} body={m.setup_personal_body()} />
          <div className="grid items-start gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label id="setup-gender-label">{m.gender_label()}</Label>
              <RadioGroup
                aria-labelledby="setup-gender-label"
                value={gender ?? NONE}
                onValueChange={(value) => setGender(GENDERS.find((item) => item === value) ?? null)}
                disabled={saving}
                className="flex min-h-9 w-auto flex-wrap items-center gap-x-5 gap-y-2"
              >
                {GENDERS.map((item) => (
                  <Label key={item} className="flex items-center gap-2 text-sm font-normal">
                    <RadioGroupItem value={item} />
                    {GENDER_LABELS[item]()}
                  </Label>
                ))}
                <Label className="flex items-center gap-2 text-sm font-normal">
                  <RadioGroupItem value={NONE} />
                  {m.gender_unset()}
                </Label>
              </RadioGroup>
            </div>
            <div className="flex flex-col gap-2">
              <Label id="birth-label">{m.birth_date_label()}</Label>
              {birthSaved ? (
                <p className="flex min-h-9 items-center gap-2 text-sm text-muted-foreground">
                  <Check aria-hidden className="size-4" />
                  {m.setup_birth_saved()}
                </p>
              ) : (
                <>
                  <BirthDateField
                    value={birthDate}
                    onChange={setBirthDate}
                    disabled={saving}
                    describedBy="setup-birth-rule"
                  />
                  <p id="setup-birth-rule" className="text-xs text-muted-foreground">
                    {m.birth_date_rule_first()}
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {step === "done" ? (
        <div className="flex flex-wrap gap-2">
          <Link
            to="/{-$lang}/league"
            params={{ lang: getLangParam() }}
            onClick={onClose}
            className={buttonVariants({ size: "sm" })}
          >
            <Trophy aria-hidden />
            {m.setup_done_league()}
          </Link>
          <Button type="button" size="sm" variant="outline" onClick={onClose}>
            {m.setup_done_close()}
          </Button>
        </div>
      ) : (
        <div className="flex items-center justify-end gap-2 border-t pt-4">
          {error ? (
            <p role="alert" className="me-auto text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <Button type="button" size="sm" variant="ghost" onClick={skip} disabled={saving}>
            {m.setup_skip()}
          </Button>
          <Button type="button" size="sm" disabled={saving} onClick={submit}>
            {saving ? m.settings_saving() : m.setup_continue()}
          </Button>
        </div>
      )}

      <AlertDialog open={confirmingBirth} onOpenChange={setConfirmingBirth}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{m.birth_date_confirm_title()}</AlertDialogTitle>
            <AlertDialogDescription>
              {birthDate ? m.birth_date_confirm_body({ date: formatDate(birthDate) }) : null}{" "}
              {m.birth_date_confirm_first()}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{m.settings_cancel()}</AlertDialogCancel>
            <AlertDialogAction
              disabled={saving}
              onClick={() => {
                setConfirmingBirth(false)
                void savePersonal()
              }}
            >
              {m.settings_save()}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}

function StepHeading({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h3 className="text-base font-semibold text-balance">{title}</h3>
      <p className="text-sm text-pretty text-muted-foreground">{body}</p>
    </div>
  )
}
