"use client";

import { App, Dropdown, Select } from "antd";
import {
  Bell,
  ChevronDown,
  CircleCheck,
  FileText,
  LogOut,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  Unplug,
  UserPlus,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { WhatsAppGlyph } from "@/components/brand";
import {
  useAssignConversation,
  useChannelAccounts,
  useConversations,
  useDepartments,
  useLogout,
  useMe,
  useReconnectChannel,
  useUpdateMyStatus,
} from "@/lib/hooks";
import type { ChannelStatus, UserStatus } from "@/lib/api";
import { cn } from "@/lib/cn";
import { relativeTimeFmt } from "@/lib/format";
import dayjs from "dayjs";
import "dayjs/locale/id";

dayjs.locale("id");

// Pixel implementation of the Wonder "Overview Dashboard" artboard.
// Values come from real endpoints where they exist; sections without a
// backend endpoint yet keep the design's sample data (marked below).

const CHANNEL_STATUS_LABEL: Record<ChannelStatus, { label: string; bg: string; dot: string; text: string }> = {
  CONNECTED: { label: "Terhubung", bg: "bg-oc-success-bg", dot: "bg-oc-success-dot", text: "text-oc-success" },
  CONNECTING: { label: "Menyambung", bg: "bg-oc-warning-bg", dot: "bg-oc-warning-dot", text: "text-oc-warning" },
  PAIRING: { label: "Pairing", bg: "bg-oc-warning-bg", dot: "bg-oc-warning-dot", text: "text-oc-warning" },
  DISCONNECTED: { label: "Terputus", bg: "bg-oc-danger-bg", dot: "bg-oc-danger-dot", text: "text-oc-danger" },
  FAILED: { label: "Gagal", bg: "bg-oc-danger-bg", dot: "bg-oc-danger-dot", text: "text-oc-danger" },
};

// Sample series from the design — no per-day analytics endpoint exists yet.
const TREND_DAYS = [
  { label: "Sen", masuk: 46, keluar: 30 },
  { label: "Sel", masuk: 96, keluar: 72 },
  { label: "Rab", masuk: 70, keluar: 52 },
  { label: "Kam", masuk: 110, keluar: 84 },
  { label: "Jum", masuk: 88, keluar: 64 },
  { label: "Sab", masuk: 124, keluar: 92 },
  { label: "Min", masuk: 84, keluar: 60 },
];

// Sample feed from the design — no activity endpoint exists yet.
const SAMPLE_FEED = [
  { icon: MessageSquare, tone: "accent", text: "Percakapan baru dari Budi Santoso", sub: "WhatsApp · Customer Support", time: "09:42" },
  { icon: Send, tone: "success", text: "Sari membalas PT Maju Logistik", sub: "Percakapan #4818", time: "09:38" },
  { icon: UserPlus, tone: "accent", text: "Andi ditugaskan ke percakapan #4821", sub: "Departemen Finance", time: "09:31" },
  { icon: CircleCheck, tone: "success", text: "Sari menyelesaikan percakapan #4817", sub: "Toko Berkah Jaya", time: "09:12" },
  { icon: Unplug, tone: "danger", text: "Kanal Finance & Billing terputus", sub: "WAHA session timeout", time: "08:57" },
  { icon: FileText, tone: "accent", text: "Dewi menambahkan catatan internal", sub: "Percakapan #4809", time: "08:44" },
] as const;

const FEED_TONE = {
  accent: { bg: "bg-oc-soft", text: "text-oc-accent" },
  success: { bg: "bg-oc-success-bg", text: "text-oc-success" },
  danger: { bg: "bg-oc-danger-bg", text: "text-oc-danger" },
} as const;

function num(n: number | undefined): string {
  return n === undefined ? "—" : n.toLocaleString("id-ID");
}

function initials(name: string | undefined): string {
  if (!name) return "?";
  return name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
}

function KpiCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-2xl border border-oc-border bg-oc-paper p-4">
      <span className="text-[11px] font-medium text-oc-slate">{label}</span>
      <span className="font-display text-2xl font-semibold leading-none tracking-[-0.3px] text-oc-ink">
        {value}
      </span>
      {/* Delta shown as unavailable until a period-comparison endpoint exists */}
      <div className="flex items-center gap-1">
        <span className="text-[11px] font-semibold text-oc-ash">—</span>
        <span className="text-[10px] text-oc-slate">vs pekan lalu</span>
      </div>
    </div>
  );
}

export default function OverviewPage() {
  const router = useRouter();
  const { message } = App.useApp();
  const { data: me } = useMe();
  const setStatus = useUpdateMyStatus();
  const logout = useLogout();
  const reconnect = useReconnectChannel();

  const [range, setRange] = useState("7d");
  const [deptFilter, setDeptFilter] = useState<string>();
  const [channelFilter, setChannelFilter] = useState<string>();

  // KPI sources — cheap paginated queries; totals come from pagination.
  const all = useConversations({ pageSize: 100 });
  const open = useConversations({ status: "OPEN", pageSize: 1 });
  const unassigned = useConversations({ tab: "unassigned", pageSize: 10 });
  const resolved = useConversations({ status: "RESOLVED", pageSize: 1 });
  const channels = useChannelAccounts();
  const departments = useDepartments();

  const unreadTotal = useMemo(
    () => all.data?.data.reduce((s, c) => s + c.unreadCount, 0),
    [all.data],
  );

  const deptRows = useMemo(() => {
    if (!all.data) return [];
    const counts = new Map<string, number>();
    for (const c of all.data.data) {
      const key = c.department?.name ?? "Tanpa departemen";
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const rows = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    const max = rows[0]?.[1] ?? 1;
    return rows.map(([name, count]) => ({ name, count, pct: Math.round((count / max) * 100) }));
  }, [all.data]);

  const filteredChannels = useMemo(() => {
    const list = channels.data?.data ?? [];
    return list.filter(
      (ch) =>
        (!deptFilter || ch.departmentId === deptFilter) &&
        (!channelFilter || ch.id === channelFilter),
    );
  }, [channels.data, deptFilter, channelFilter]);

  const waTotal = all.data?.pagination.totalItems;

  const userMenu = {
    items: [
      { key: "ONLINE", label: "Tersedia" },
      { key: "BUSY", label: "Sibuk" },
      { key: "OFFLINE", label: "Offline" },
      { type: "divider" as const },
      { key: "logout", label: "Keluar", icon: <LogOut size={14} />, danger: true },
    ],
    onClick: ({ key }: { key: string }) => {
      if (key === "logout") logout.mutate();
      else setStatus.mutate(key as UserStatus);
    },
  };

  return (
    <>
      {/* Top header */}
      <header className="-mx-6 -mt-6 flex items-center justify-between gap-4 border-b border-oc-border bg-oc-paper px-6 py-3.5">
        <div className="flex shrink-0 flex-col gap-0.5">
          <h1 className="font-display text-xl font-semibold leading-tight tracking-[-0.2px] text-oc-ink">
            Ringkasan
          </h1>
          <p className="text-xs leading-normal text-oc-slate">
            {dayjs().format("dddd, D MMMM YYYY")} · {me?.organization.name ?? "…"}
          </p>
        </div>

        <div className="flex flex-1 items-center justify-end gap-2">
          <div className="flex h-9 w-[180px] items-center gap-2 rounded-lg border border-oc-field px-3">
            <Search size={14} className="shrink-0 text-oc-slate" />
            <input
              type="text"
              placeholder="Cari…"
              className="w-full bg-transparent text-[13px] text-oc-ink outline-none placeholder:text-oc-slate"
              onKeyDown={(e) => {
                const q = e.currentTarget.value.trim();
                if (e.key === "Enter" && q) {
                  router.push(`/app/inbox?search=${encodeURIComponent(q)}`);
                }
              }}
            />
          </div>

          <Select
            value={range}
            onChange={setRange}
            options={[{ value: "7d", label: "7 hari terakhir" }]}
            className="!h-9"
            suffix={<ChevronDown size={14} />}
          />
          <Select
            value={deptFilter}
            onChange={setDeptFilter}
            allowClear
            placeholder="Semua Departemen"
            options={departments.data?.data.map((d) => ({ value: d.id, label: d.name }))}
            className="!h-9 min-w-[150px]"
            suffix={<ChevronDown size={14} />}
          />
          <Select
            value={channelFilter}
            onChange={setChannelFilter}
            allowClear
            placeholder="Semua Kanal"
            options={channels.data?.data.map((c) => ({ value: c.id, label: c.name }))}
            className="!h-9 min-w-[130px]"
            suffix={<ChevronDown size={14} />}
          />

          <Dropdown
            trigger={["click"]}
            dropdownRender={() => (
              <div className="w-64 rounded-lg border border-oc-border bg-oc-paper p-4 text-center text-xs text-oc-slate shadow-lg">
                Belum ada notifikasi
              </div>
            )}
          >
            <button
              type="button"
              className="relative flex size-9 items-center justify-center rounded-lg border border-oc-field bg-oc-paper"
            >
              <Bell size={15} className="text-oc-ink" />
              <span className="absolute right-2 top-2 block size-2 rounded-full bg-oc-danger" />
            </button>
          </Dropdown>

          <Dropdown trigger={["click"]} menu={userMenu}>
            <button
              type="button"
              className="relative flex size-9 items-center justify-center rounded-full bg-oc-accent"
            >
              <span className="text-xs font-semibold text-white">
                {initials(me?.name)}
              </span>
              <span className="absolute bottom-0 right-0 block size-2.5 rounded-full border-2 border-white bg-oc-success-dot" />
            </button>
          </Dropdown>
        </div>
      </header>

      {/* Dashboard content */}
      <div className="mt-6 flex flex-col gap-5">
        {/* KPI row */}
        <div className="grid grid-cols-6 gap-4">
          <KpiCard label="Total Percakapan" value={num(all.data?.pagination.totalItems)} />
          <KpiCard label="Percakapan Terbuka" value={num(open.data?.pagination.totalItems)} />
          <KpiCard label="Pesan Belum Dibaca" value={num(unreadTotal)} />
          <KpiCard label="Belum Ditugaskan" value={num(unassigned.data?.pagination.totalItems)} />
          <KpiCard label="Respons Pertama" value="—" />
          <KpiCard label="Terselesaikan" value={num(resolved.data?.pagination.totalItems)} />
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-[2fr_1fr] gap-4">
          {/* Trend chart */}
          <div className="flex flex-col gap-4 rounded-2xl border border-oc-border bg-oc-paper p-5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-oc-ink">
                Percakapan dari Waktu ke Waktu
              </span>
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1.5">
                  <span className="block size-2 rounded-full bg-oc-accent" />
                  <span className="text-[11px] text-oc-slate">Masuk</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="block size-2 rounded-full bg-oc-info" />
                  <span className="text-[11px] text-oc-slate">Keluar</span>
                </span>
                <span className="flex h-7 items-center gap-1.5 rounded-lg border border-oc-field px-2.5">
                  <span className="text-[11px] font-medium text-oc-ink">
                    {range === "7d" ? "7 hari" : range}
                  </span>
                  <ChevronDown size={12} className="text-oc-slate" />
                </span>
              </div>
            </div>
            <div className="flex flex-col">
              <div className="flex items-end justify-between px-1">
                {TREND_DAYS.map((d) => (
                  <div key={d.label} className="flex flex-col items-center gap-2">
                    <div className="flex h-[140px] items-end gap-1">
                      <span
                        className="block w-2.5 rounded-t-[3px] bg-oc-accent"
                        style={{ height: d.masuk }}
                      />
                      <span
                        className="block w-2.5 rounded-t-[3px] bg-oc-info"
                        style={{ height: d.keluar }}
                      />
                    </div>
                    <span className="text-[10px] text-oc-slate">{d.label}</span>
                  </div>
                ))}
              </div>
              <div className="h-px w-full bg-oc-border" />
            </div>
          </div>

          {/* Side charts */}
          <div className="flex flex-col gap-4">
            {/* Per channel donut */}
            <div className="flex flex-1 flex-col gap-3 rounded-2xl border border-oc-border bg-oc-paper p-5">
              <span className="text-[13px] font-semibold text-oc-ink">
                Percakapan per Kanal
              </span>
              <div className="flex items-center gap-4">
                <div className="flex size-24 shrink-0 items-center justify-center rounded-full border-[11px] border-oc-wa">
                  <div className="flex flex-col items-center">
                    <span className="font-display text-[15px] font-semibold leading-none text-oc-ink">
                      {num(waTotal)}
                    </span>
                    <span className="text-[10px] text-oc-slate">percakapan</span>
                  </div>
                </div>
                <div className="flex flex-1 flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <span className="block size-2 shrink-0 rounded-full bg-oc-wa" />
                    <span className="flex-1 text-xs font-medium text-oc-ink">WhatsApp</span>
                    <span className="text-[10px] text-oc-slate">100%</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="block size-2 shrink-0 rounded-full bg-oc-field" />
                    <span className="flex-1 text-xs text-oc-slate">Email</span>
                    <span className="text-[10px] text-oc-ash">Segera</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="block size-2 shrink-0 rounded-full bg-oc-field" />
                    <span className="flex-1 text-xs text-oc-slate">Instagram</span>
                    <span className="text-[10px] text-oc-ash">Segera</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Per department bars */}
            <div className="flex flex-1 flex-col gap-3 rounded-2xl border border-oc-border bg-oc-paper p-5">
              <span className="text-[13px] font-semibold text-oc-ink">
                Percakapan per Departemen
              </span>
              <div className="flex flex-1 flex-col justify-between gap-2.5">
                {deptRows.length ? (
                  deptRows.map((d) => (
                    <div key={d.name} className="flex items-center gap-2.5">
                      <span className="w-[112px] shrink-0 text-[11px] font-medium text-oc-ink">
                        {d.name}
                      </span>
                      <span className="flex h-2 flex-1 rounded-full bg-oc-border">
                        <span
                          className="block h-2 rounded-full bg-oc-accent"
                          style={{ width: `${d.pct}%` }}
                        />
                      </span>
                      <span className="shrink-0 font-mono text-[11px] text-oc-slate">
                        {d.count}
                      </span>
                    </div>
                  ))
                ) : (
                  <span className="py-4 text-center text-[11px] text-oc-ash">
                    Belum ada data departemen
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Channel health */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-[13px] font-semibold text-oc-ink">Kesehatan Kanal</span>
            <button
              type="button"
              onClick={() => router.push("/app/channels")}
              className="text-xs font-medium text-oc-accent"
            >
              Kelola kanal
            </button>
          </div>
          <div className="grid grid-cols-3 gap-4">
            {filteredChannels.map((ch) => {
              const st = CHANNEL_STATUS_LABEL[ch.status];
              const down = ch.status === "DISCONNECTED" || ch.status === "FAILED";
              return (
                <div
                  key={ch.id}
                  className="flex flex-col gap-3.5 rounded-2xl border border-oc-border bg-oc-paper p-5"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-lg",
                        down ? "bg-oc-danger-bg" : "bg-oc-success-bg",
                      )}
                    >
                      <WhatsAppGlyph
                        className={cn("size-4", down ? "text-oc-danger" : "text-oc-success")}
                      />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-[13px] font-semibold leading-tight text-oc-ink">
                        {ch.name}
                      </span>
                      <span className="font-mono text-[10px] text-oc-slate">
                        {ch.phone ?? ch.sessionId}
                      </span>
                    </div>
                    <span
                      className={cn(
                        "flex h-6 items-center gap-1.5 rounded-full px-2.5",
                        st.bg,
                      )}
                    >
                      <span className={cn("block size-1.5 rounded-full", st.dot)} />
                      <span className={cn("text-[11px] font-medium", st.text)}>
                        {st.label}
                      </span>
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="h-6 content-center rounded-md bg-oc-canvas px-2 text-[10px] font-medium text-oc-slate">
                      {ch.department?.name ?? "Tanpa departemen"}
                    </span>
                    <span className="font-mono text-[10px] text-oc-slate">{ch.sessionId}</span>
                  </div>

                  <div className="flex items-center justify-between border-t border-oc-border pt-3">
                    <div className="flex flex-col">
                      <span className="font-display text-[15px] font-semibold leading-tight text-oc-ink">
                        —
                      </span>
                      <span className="text-[10px] text-oc-slate">Belum dibaca</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="font-display text-[15px] font-semibold leading-tight text-oc-ink">
                        {num(ch.activeConversations)}
                      </span>
                      <span className="text-[10px] text-oc-slate">Aktif</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="font-mono text-[11px] font-medium leading-tight text-oc-ink">
                        {relativeTimeFmt(ch.lastActivityAt)}
                      </span>
                      <span className="text-[10px] text-oc-slate">Aktivitas terakhir</span>
                    </div>
                    {down ? (
                      <button
                        type="button"
                        onClick={() =>
                          reconnect.mutate(ch.id, {
                            onError: (e) => message.error(e.message),
                          })
                        }
                        className="flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-oc-soft px-3"
                      >
                        <RefreshCw
                          size={12}
                          className={cn("text-oc-accent", reconnect.isPending && "animate-spin")}
                        />
                        <span className="text-[11px] font-medium text-oc-accent">
                          Sambungkan
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => router.push("/app/channels")}
                        className="text-[11px] font-medium text-oc-accent"
                      >
                        Detail
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            {!channels.isLoading && filteredChannels.length === 0 && (
              <div className="col-span-3 rounded-2xl border border-oc-border bg-oc-paper p-8 text-center text-xs text-oc-ash">
                Belum ada channel terhubung
              </div>
            )}
          </div>
        </div>

        {/* Bottom row */}
        <div className="grid flex-1 grid-cols-2 gap-4">
          {/* Activity feed */}
          <div className="flex flex-col rounded-2xl border border-oc-border bg-oc-paper p-5">
            <div className="flex items-center justify-between pb-3">
              <span className="text-[13px] font-semibold text-oc-ink">Aktivitas Terbaru</span>
              <button
                type="button"
                onClick={() => router.push("/app/activity")}
                className="text-xs font-medium text-oc-accent"
              >
                Lihat semua
              </button>
            </div>
            <div className="flex flex-col">
              {SAMPLE_FEED.map((row, i) => {
                const tone = FEED_TONE[row.tone];
                const Icon = row.icon;
                return (
                  <div
                    key={i}
                    className="flex items-center gap-3 border-t border-oc-border py-2.5"
                  >
                    <span
                      className={cn(
                        "flex size-7 shrink-0 items-center justify-center rounded-full",
                        tone.bg,
                      )}
                    >
                      <Icon size={12} className={tone.text} />
                    </span>
                    <span className="flex flex-1 flex-col">
                      <span className="text-xs font-medium leading-tight text-oc-ink">
                        {row.text}
                      </span>
                      <span className="text-[10px] text-oc-slate">{row.sub}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-oc-slate">
                      {row.time}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Unassigned queue */}
          <QueueCard unassigned={unassigned} me={me} />
        </div>
      </div>
    </>
  );
}

function QueueCard({
  unassigned,
  me,
}: {
  unassigned: ReturnType<typeof useConversations>;
  me: ReturnType<typeof useMe>["data"];
}) {
  const router = useRouter();
  const { message } = App.useApp();
  const assign = useAssignConversation();

  const total = unassigned.data?.pagination.totalItems ?? 0;
  const rows = unassigned.data?.data ?? [];

  return (
    <div className="flex flex-col rounded-2xl border border-oc-border bg-oc-paper p-5">
      <div className="flex items-center justify-between pb-3">
        <span className="flex items-center gap-2">
          <span className="text-[13px] font-semibold text-oc-ink">
            Antrian Belum Ditugaskan
          </span>
          {total > 0 && (
            <span className="block h-5 min-w-5 content-center rounded-full bg-oc-warning-bg px-1.5 text-center text-[10px] font-semibold text-oc-warning">
              {total}
            </span>
          )}
        </span>
        <button
          type="button"
          onClick={() => router.push("/app/inbox?tab=unassigned")}
          className="text-xs font-medium text-oc-accent"
        >
          Lihat semua
        </button>
      </div>
      <div className="flex flex-col">
        {rows.length ? (
          rows.map((c) => {
            const mins = Math.max(
              0,
              dayjs().diff(dayjs(c.lastMessageAt ?? c.createdAt), "minute"),
            );
            return (
              <div
                key={c.id}
                className="flex items-center gap-3 border-t border-oc-border py-2.5"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-oc-soft">
                  <span className="text-[11px] font-semibold text-oc-accent">
                    {initials(c.contact.name)}
                  </span>
                </span>
                <span className="flex min-w-0 flex-1 flex-col overflow-hidden">
                  <span className="flex items-center gap-1.5">
                    <span className="text-xs font-medium leading-tight text-oc-ink">
                      {c.contact.name}
                    </span>
                    {c.channelAccount?.type === "WHATSAPP" && (
                      <WhatsAppGlyph className="size-[11px] shrink-0 text-oc-wa-dark" />
                    )}
                  </span>
                  <span className="truncate text-[10px] text-oc-slate">
                    {c.lastMessage?.body ?? "—"}
                  </span>
                </span>
                <span
                  className={cn(
                    "shrink-0 font-mono text-[10px] font-medium",
                    mins >= 20 ? "text-oc-danger" : "text-oc-slate",
                  )}
                >
                  {mins} mnt
                </span>
                <button
                  type="button"
                  disabled={!me || assign.isPending}
                  onClick={() =>
                    assign.mutate(
                      { conversationId: c.id, assigneeId: me!.id },
                      {
                        onSuccess: () => message.success("Percakapan ditugaskan ke Anda"),
                        onError: (e) => message.error(e.message),
                      },
                    )
                  }
                  className="h-7 shrink-0 content-center rounded-lg bg-oc-soft px-2.5 text-[11px] font-medium text-oc-accent"
                >
                  Tugaskan
                </button>
              </div>
            );
          })
        ) : (
          <p className="border-t border-oc-border py-6 text-center text-xs text-oc-ash">
            {unassigned.isLoading ? "Memuat…" : "Tidak ada antrian"}
          </p>
        )}
      </div>
    </div>
  );
}
