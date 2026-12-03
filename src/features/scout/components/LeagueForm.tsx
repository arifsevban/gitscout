import { useNavigate } from "@tanstack/react-router"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"

import { getLangParam } from "@/helpers/localized-url"

import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { errorText } from "@/features/scout/helpers/error-text"
import { useCreateLeague } from "@/features/scout/hooks/use-league"
import { createLeagueSchema } from "@/features/scout/schemas/league.schema"
import * as m from "@/paraglide/messages.js"

export function LeagueForm() {
  const navigate = useNavigate()
  const create = useCreateLeague()
  const form = useForm({
    resolver: zodResolver(createLeagueSchema),
    defaultValues: { name: "" }
  })
  const { isSubmitting, errors } = form.formState

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const { code } = await create.mutateAsync(values)
      // The page stays up while the league's page loads; an empty box shows the name was taken in.
      form.reset()
      await navigate({ to: "/{-$lang}/league/$code", params: { lang: getLangParam(), code } })
    } catch (error) {
      form.setError("root.server", { message: errorText(error) })
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <Controller
        name="name"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor="league-name">{m.league_name_label()}</FieldLabel>
            <Input
              {...field}
              id="league-name"
              maxLength={30}
              autoComplete="off"
              placeholder={m.league_name_placeholder()}
              aria-invalid={fieldState.invalid}
              aria-describedby={fieldState.invalid ? "league-name-error" : undefined}
            />
            {fieldState.invalid ? (
              <FieldError id="league-name-error">{m.league_name_error()}</FieldError>
            ) : null}
          </Field>
        )}
      />
      {errors.root?.server ? (
        <p role="alert" className="text-sm text-destructive">
          {errors.root.server.message}
        </p>
      ) : null}
      <Button type="submit" disabled={isSubmitting}>
        {m.league_create()}
      </Button>
    </form>
  )
}
