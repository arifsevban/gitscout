import { useNavigate } from "@tanstack/react-router"
import { toast } from "sonner"

import { getLangParam } from "@/helpers/localized-url"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { errorText } from "@/features/scout/helpers/error-text"
import { useDeleteLeague, useLeaveLeague } from "@/features/scout/hooks/use-league"
import * as m from "@/paraglide/messages.js"

type LeagueExitButtonProps = { code: string; isOwner: boolean }

/** Members leave; the founder deletes the league for everyone. Both ask first. */
export function LeagueExitButton({ code, isOwner }: LeagueExitButtonProps) {
  const navigate = useNavigate()
  const leave = useLeaveLeague()
  const remove = useDeleteLeague()
  const action = isOwner ? remove : leave

  const confirm = () =>
    action.mutate(code, {
      onSuccess: () => navigate({ to: "/{-$lang}/league", params: { lang: getLangParam() } }),
      onError: (error) => toast.error(errorText(error))
    })

  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={<Button variant="ghost" size="sm" className="text-muted-foreground" />}
      >
        {isOwner ? m.league_delete() : m.league_leave()}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {isOwner ? m.league_delete_title() : m.league_leave_title()}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isOwner ? m.league_delete_text() : m.league_leave_text()}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{m.league_cancel()}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" disabled={action.isPending} onClick={confirm}>
            {isOwner ? m.league_delete() : m.league_leave()}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
