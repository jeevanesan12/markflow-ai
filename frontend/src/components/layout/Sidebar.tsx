import React from "react";
import { Link, NavLink } from "react-router-dom";
import {
  BarChart3,
  CalendarDays,
  CheckSquare,
  Dna,
  LayoutDashboard,
  Megaphone,
  Settings,
  X
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { BrandMark } from "../common/BrandMark";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, badge: null },
  { to: "/brand-dna", label: "Brand DNA", icon: Dna, badge: null },
  { to: "/campaigns", label: "Campaigns", icon: Megaphone, badge: "Day 2" },
  { to: "/calendar", label: "Content Calendar", icon: CalendarDays, badge: "Day 4" },
  { to: "/approvals", label: "Approval Center", icon: CheckSquare, badge: "Day 3" },
  { to: "/analytics", label: "Analytics", icon: BarChart3, badge: "Day 5" },
  { to: "/settings", label: "Settings", icon: Settings, badge: null }
];

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { workspace } = useAuth();

  const content = (
    <aside className="flex h-full w-64 flex-col border-r border-hairline bg-ivory">
      <div className="flex h-16 items-center justify-between border-b border-hairline px-5">
        <Link to="/" className="focus:outline-none">
          <BrandMark size="sm" />
        </Link>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-ink-500 hover:bg-sand hover:text-ink-900 lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="border-b border-hairline px-5 py-3.5">
        <p className="text-[11px] font-medium uppercase tracking-wider text-ink-500">
          Workspace
        </p>
        <p className="mt-0.5 truncate text-sm font-semibold text-ink-900">
          {workspace?.name || "Active Workspace"}
        </p>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors duration-150 ${
                  isActive
                    ? "border border-terracotta-200 bg-peach text-terracotta-600"
                    : "border border-transparent text-ink-600 hover:bg-white hover:text-ink-900"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 ${
                        isActive ? "text-terracotta-500" : "text-ink-500"
                      }`}
                    />
                    {item.label}
                  </span>
                  {item.badge ? (
                    <span className="rounded-full border border-hairline bg-white px-2 py-0.5 text-[10px] font-medium text-ink-500">
                      {item.badge}
                    </span>
                  ) : null}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-hairline p-4">
        <p className="font-serif text-sm font-medium text-ink-900">
          One brief. Every channel.
        </p>
        <p className="mt-0.5 text-[11px] text-ink-500">
          Day 1 Foundation Build
        </p>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block lg:shrink-0">{content}</div>
      {isOpen ? (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-ink-950/30 backdrop-blur-[1px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <div className="relative z-50">{content}</div>
        </div>
      ) : null}
    </>
  );
};
