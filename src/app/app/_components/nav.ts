import {
  Activity,
  AtSign,
  BookUser,
  Inbox,
  LayoutDashboard,
  Radio,
  Settings,
  Sparkles,
  TrendingUp,
  UserCheck,
  UserX,
  Users,
  Workflow,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: "unread" | "unassigned" | "soon";
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

// Sidebar structure per the Wonder "connect" design (PRD §3.1).
export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { key: "overview", label: "Ringkasan", href: "/app", icon: LayoutDashboard },
      { key: "activity", label: "Feed Aktivitas", href: "/app/activity", icon: Activity },
    ],
  },
  {
    label: "Inbox",
    items: [
      { key: "inbox-all", label: "Semua Percakapan", href: "/app/inbox", icon: Inbox, badge: "unread" },
      { key: "inbox-unassigned", label: "Belum Ditugaskan", href: "/app/inbox?tab=unassigned", icon: UserX, badge: "unassigned" },
      { key: "inbox-mine", label: "Percakapan Saya", href: "/app/inbox?tab=mine", icon: UserCheck },
      { key: "inbox-mentions", label: "Sebutan", href: "/app/inbox?tab=mentions", icon: AtSign },
    ],
  },
  {
    label: "Operasional",
    items: [
      { key: "channels", label: "Kanal", href: "/app/channels", icon: Radio },
      { key: "contacts", label: "Kontak", href: "/app/contacts", icon: BookUser },
      { key: "teams", label: "Tim & Agen", href: "/app/teams", icon: Users },
      { key: "automation", label: "Otomasi", href: "/app/automation", icon: Workflow },
      { key: "analytics", label: "Analitik", href: "/app/analytics", icon: TrendingUp },
      { key: "ai", label: "Asisten AI", href: "/app/ai", icon: Sparkles, badge: "soon" },
    ],
  },
];

export const SETTINGS_ITEM: NavItem = {
  key: "settings",
  label: "Pengaturan",
  href: "/app/settings",
  icon: Settings,
};

/** Which nav key is active for a pathname + search params. */
export function activeNavKey(pathname: string, tab: string | null): string {
  if (pathname === "/app") return "overview";
  if (pathname.startsWith("/app/inbox")) {
    return tab === "unassigned"
      ? "inbox-unassigned"
      : tab === "mine"
        ? "inbox-mine"
        : tab === "mentions"
          ? "inbox-mentions"
          : "inbox-all";
  }
  if (pathname.startsWith("/app/activity")) return "activity";
  if (pathname.startsWith("/app/channels")) return "channels";
  if (pathname.startsWith("/app/contacts")) return "contacts";
  if (pathname.startsWith("/app/teams")) return "teams";
  if (pathname.startsWith("/app/automation")) return "automation";
  if (pathname.startsWith("/app/analytics")) return "analytics";
  if (pathname.startsWith("/app/settings")) return "settings";
  return "";
}
