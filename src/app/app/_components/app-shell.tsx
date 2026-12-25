"use client";

import { App, Dropdown } from "antd";
import { ChevronDown, ChevronsUpDown, LogOut } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { OuteraMark } from "@/components/brand";
import { useConversations, useLogout, useMe, useUpdateMyStatus } from "@/lib/hooks";
import type { UserStatus } from "@/lib/api";
import { cn } from "@/lib/cn";
import { activeNavKey, NAV_GROUPS, SETTINGS_ITEM, type NavItem } from "./nav";

const AGENT_STATUS: Record<UserStatus, { label: string; dot: string; text: string }> = {
  ONLINE: { label: "Tersedia", dot: "bg-oc-success-dot", text: "text-oc-success" },
  BUSY: { label: "Sibuk", dot: "bg-oc-warning-dot", text: "text-oc-warning" },
  OFFLINE: { label: "Offline", dot: "bg-oc-ash", text: "text-oc-slate" },
  INACTIVE: { label: "Nonaktif", dot: "bg-oc-danger-dot", text: "text-oc-danger" },
};

function initials(name: string | undefined): string {
  if (!name) return "?";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-oc-canvas">
      <Suspense>
        <Sidebar />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex-1 p-6">{children}</div>
      </div>
    </div>
  );
}

function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { message } = App.useApp();
  const { data: me } = useMe();
  const setStatus = useUpdateMyStatus();
  const logout = useLogout();

  const inbox = useConversations({ pageSize: 100 });
  const unassigned = useConversations({ tab: "unassigned", pageSize: 1 });
  const unreadTotal =
    inbox.data?.data.reduce((sum, c) => sum + c.unreadCount, 0) ?? 0;
  const unassignedTotal = unassigned.data?.pagination.totalItems ?? 0;

  const active = activeNavKey(pathname, params.get("tab"));
  const status = AGENT_STATUS[me?.status ?? "OFFLINE"];

  function NavLink({ item }: { item: NavItem }) {
    const isActive = active === item.key;
    const Icon = item.icon;
    const badge =
      item.badge === "unread" && unreadTotal > 0 ? (
        <span
          suppressHydrationWarning
          className="block h-5 min-w-5 content-center rounded-full bg-oc-accent px-1.5 text-center text-[10px] font-semibold text-white"
        >
          {unreadTotal}
        </span>
      ) : item.badge === "unassigned" && unassignedTotal > 0 ? (
        <span
          suppressHydrationWarning
          className="block h-5 min-w-5 content-center rounded-full bg-oc-warning-bg px-1.5 text-center text-[10px] font-semibold text-oc-warning"
        >
          {unassignedTotal}
        </span>
      ) : item.badge === "soon" ? (
        <span className="block h-5 content-center rounded-full bg-oc-canvas px-2 text-center text-[10px] font-medium text-oc-slate">
          Segera
        </span>
      ) : null;

    const inner = (
      <>
        <Icon
          size={15}
          className={cn("shrink-0", isActive ? "text-oc-accent" : "text-oc-slate")}
        />
        <span
          className={cn(
            "flex-1 text-[13px] font-medium",
            isActive ? "text-oc-accent" : "text-oc-slate",
          )}
        >
          {item.label}
        </span>
        {badge}
      </>
    );

    // "Asisten AI" is a coming-soon entry — no route yet.
    if (item.key === "ai") {
      return (
        <button
          type="button"
          onClick={() => message.info("Asisten AI segera hadir")}
          className="flex h-9 w-full items-center gap-2.5 rounded-lg px-3 text-left"
        >
          {inner}
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => router.push(item.href)}
        className={cn(
          "flex h-9 w-full items-center gap-2.5 rounded-lg px-3 text-left",
          isActive && "bg-oc-soft",
        )}
      >
        {inner}
      </button>
    );
  }

  return (
    <aside className="sticky top-0 flex h-screen w-[240px] shrink-0 flex-col border-r border-oc-border bg-oc-paper">
      {/* Brand */}
      <div className="flex items-center gap-2.5 px-5 pb-4 pt-5">
        <OuteraMark size={32} />
        <span className="font-display text-sm font-semibold leading-tight tracking-[-0.2px] text-oc-ink">
          Outera — Connect
        </span>
      </div>

      {/* Workspace switcher */}
      <Dropdown
        trigger={["click"]}
        menu={{
          items: [
            {
              key: "org",
              label: me?.organization.name ?? "…",
              disabled: true,
            },
          ],
        }}
      >
        <button
          type="button"
          className="mx-3 mb-2 flex h-11 shrink-0 items-center gap-2.5 rounded-lg border border-oc-field px-3 text-left"
        >
          <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-oc-soft">
            <span
              suppressHydrationWarning
              className="text-[11px] font-semibold text-oc-accent"
            >
              {initials(me?.organization.name).slice(0, 1) || "?"}
            </span>
          </span>
          <span className="flex flex-1 flex-col overflow-hidden">
            <span
              suppressHydrationWarning
              className="truncate text-[13px] font-medium leading-tight text-oc-ink"
            >
              {me?.organization.name ?? "…"}
            </span>
            <span
              suppressHydrationWarning
              className="text-[10px] text-oc-slate"
            >
              Organisasi · {me?.organization.plan ?? "…"}
            </span>
          </span>
          <ChevronsUpDown size={14} className="shrink-0 text-oc-slate" />
        </button>
      </Dropdown>

      {/* Nav */}
      <nav className="flex flex-1 flex-col overflow-y-auto px-3 pb-3">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <span className="block px-3 pb-1.5 pt-4 text-[11px] font-semibold uppercase tracking-[1.32px] text-oc-slate">
              {group.label}
            </span>
            {group.items.map((item) => (
              <NavLink key={item.key} item={item} />
            ))}
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="flex flex-col gap-1 border-t border-oc-border px-3 pb-3 pt-2">
        <button
          type="button"
          onClick={() => router.push(SETTINGS_ITEM.href)}
          className={cn(
            "flex h-9 w-full items-center gap-2.5 rounded-lg px-3 text-left",
            active === "settings" && "bg-oc-soft",
          )}
        >
          <SETTINGS_ITEM.icon
            size={15}
            className={cn(
              "shrink-0",
              active === "settings" ? "text-oc-accent" : "text-oc-slate",
            )}
          />
          <span
            className={cn(
              "flex-1 text-[13px] font-medium",
              active === "settings" ? "text-oc-accent" : "text-oc-slate",
            )}
          >
            {SETTINGS_ITEM.label}
          </span>
        </button>

        <Dropdown
          trigger={["click"]}
          menu={{
            items: [
              { key: "ONLINE", label: "Tersedia" },
              { key: "BUSY", label: "Sibuk" },
              { key: "OFFLINE", label: "Offline" },
              { type: "divider" },
              { key: "logout", label: "Keluar", icon: <LogOut size={14} />, danger: true },
            ],
            onClick: ({ key }) => {
              if (key === "logout") logout.mutate();
              else setStatus.mutate(key as UserStatus);
            },
          }}
        >
          <button
            type="button"
            className="flex w-full items-center gap-2.5 rounded-lg p-2 text-left"
          >
            <span className="relative flex size-8 shrink-0 items-center justify-center rounded-full bg-oc-navy">
              <span
                suppressHydrationWarning
                className="text-[11px] font-semibold text-white"
              >
                {initials(me?.name)}
              </span>
              <span
                suppressHydrationWarning
                className={cn(
                  "absolute bottom-0 right-0 block size-2.5 rounded-full border-2 border-white",
                  status.dot,
                )}
              />
            </span>
            <span className="flex flex-1 flex-col overflow-hidden">
              <span
                suppressHydrationWarning
                className="truncate text-[13px] font-medium leading-tight text-oc-ink"
              >
                {me?.name ?? "…"}
              </span>
              <span
                suppressHydrationWarning
                className={cn("text-[11px]", status.text)}
              >
                {status.label}
              </span>
            </span>
            <ChevronDown size={14} className="shrink-0 text-oc-slate" />
          </button>
        </Dropdown>
      </div>
    </aside>
  );
}
