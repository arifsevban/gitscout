import { Link } from "@tanstack/react-router"
import { History, IdCard, LogOut, Settings } from "lucide-react"

import { trackFeatureOnce } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"
import { historyOpen } from "@/helpers/year-end"

import { useLogout } from "@/hooks/use-viewer"

import {
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator
} from "@/components/ui/dropdown-menu"
import * as m from "@/paraglide/messages.js"

/** Signed-in items, shared by the desktop account menu and the mobile menu so they stay identical. The recap and
 * the league are left out: the header and the mobile menu already link them. */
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
        {/* Hidden until the first year's card is kept: before that the page holds only today's card. */}
        {historyOpen(new Date()) ? (
          <DropdownMenuItem render={<Link to="/{-$lang}/history" params={{ lang }} />}>
            <History aria-hidden />
            {m.history_title()}
          </DropdownMenuItem>
        ) : null}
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
