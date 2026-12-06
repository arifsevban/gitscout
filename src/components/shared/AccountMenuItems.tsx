import { Link } from "@tanstack/react-router"
import { History, IdCard, LogOut, Settings, Snowflake, Trophy } from "lucide-react"

import { RECAP_YEAR } from "@/constants/recap.constants"

import { trackFeatureOnce } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { useLogout } from "@/hooks/use-viewer"

import {
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator
} from "@/components/ui/dropdown-menu"
import * as m from "@/paraglide/messages.js"

/** Signed-in items, shared by the desktop account menu and the mobile menu so they stay identical. */
export function AccountMenuItems({ login }: { login: string }) {
  const lang = getLangParam()
  const logout = useLogout()

  return (
    <>
      <DropdownMenuGroup>
        <DropdownMenuLabel className="max-w-56 truncate font-mono">@{login}</DropdownMenuLabel>
        <DropdownMenuItem
          render={<Link to="/{-$lang}/u/$username" params={{ lang, username: login }} />}
        >
          <IdCard aria-hidden />
          {m.account_my_profile()}
        </DropdownMenuItem>
        {/* No `recapFrom` state: the recap opens on its cover, not straight into the story. */}
        <DropdownMenuItem
          render={
            <Link to="/{-$lang}/u/$username/recap" params={{ lang, username: login }} search={{}} />
          }
        >
          <Snowflake aria-hidden />
          {m.account_my_recap({ year: RECAP_YEAR })}
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link to="/{-$lang}/history" params={{ lang }} />}>
          <History aria-hidden />
          {m.history_title()}
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link to="/{-$lang}/league" params={{ lang }} />}>
          <Trophy aria-hidden />
          {m.league_title()}
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link to="/{-$lang}/settings" params={{ lang }} />}>
          <Settings aria-hidden />
          {m.account_settings()}
        </DropdownMenuItem>
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuItem
        variant="destructive"
        disabled={logout.isPending}
        onClick={() => {
          trackFeatureOnce("sign_out")
          logout.mutate()
        }}
      >
        <LogOut aria-hidden />
        {m.account_logout()}
      </DropdownMenuItem>
    </>
  )
}
