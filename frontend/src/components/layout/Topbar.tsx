import React from "react";
import { LogOut, Menu } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { formatRoleLabel } from "../../utils/formatters";
import { Badge } from "../common/Badge";
import { Button } from "../common/Button";
import { NotificationBell } from "./NotificationBell";

interface TopbarProps {
  title: string;
  onOpenMenu: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ title, onOpenMenu }) => {
  const { user, logout } = useAuth();

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-hairline bg-white px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          className="rounded-xl border border-hairline bg-ivory p-2 text-ink-700 hover:bg-sand lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-4 w-4" />
        </button>
        <h1 className="font-serif text-xl font-medium tracking-tight text-ink-900">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-3">
        <NotificationBell />
        {user ? (
          <div className="hidden items-center gap-2.5 sm:flex">
            <div className="text-right">
              <p className="text-xs font-semibold text-ink-900">
                {user.firstName} {user.lastName}
              </p>
              <p className="text-[11px] text-ink-500">{user.email}</p>
            </div>
            <Badge variant="accent">{formatRoleLabel(user.role)}</Badge>
          </div>
        ) : null}

        <Button
          variant="secondary"
          size="sm"
          onClick={() => void logout()}
          title="Sign out"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Sign out</span>
        </Button>
      </div>
    </header>
  );
};
