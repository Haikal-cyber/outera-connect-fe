"use client";

import { App, Dropdown, Select } from "antd";
import {
  AlertCircle,
  Bell,
  Camera,
  ChevronDown,
  Ellipsis,
  Mail,
  MessageCircle,
  MessagesSquare,
  Plus,
  RefreshCw,
  Search,
  Send,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { WhatsAppGlyph } from "@/components/brand";
import {
  useChannelAccounts,
  useDepartments,
  useDeleteChannelAccount,
  useDisconnectChannel,
  useMe,
  useReconnectChannel,
} from "@/lib/hooks";
import type { ChannelAccount, ChannelStatus } from "@/lib/api";
import { cn } from "@/lib/cn";
import { agoFmt, phoneFmt, timeFmt } from "@/lib/format";
import AddWhatsAppModal from "./_components/add-whatsapp-modal";

// Pixel implementation of the Wonder "Channel Management" artboard (ewe).

const STATUS_PILL: Record<ChannelStatus, { label: string; cls: string; dot: string }> = {
  CONNECTED: { label: "Terhubung", cls: "bg-oc-success-bg text-oc-success", dot: "bg-oc-success-dot" },
  CONNECTING: { label: "Menyambung", cls: "bg-oc-soft text-oc-accent", dot: "bg-oc-accent" },
  PAIRING: { label: "Pairing", cls: "bg-oc-warning-bg text-oc-warning", dot: "bg-oc-warning-dot" },
  DISCONNECTED: { label: "Terputus", cls: "bg-oc-danger-bg text-oc-danger", dot: "bg-oc-danger-dot" },
  FAILED: { label: "Gagal", cls: "bg-oc-danger-bg text-oc-danger", dot: "bg-oc-danger-dot" },
};

const DIRECTORY = [
  { name: "WhatsApp", meta: "via WAHA · multi-sesi", soon: false },
  { name: "Email", meta: "SMTP / OAuth", icon: Mail, soon: true },
  { name: "Instagram", meta: "Direct Message", icon: Camera, soon: true },
  { name: "Messenger", meta: "Facebook Page", icon: MessageCircle, soon: true },
  { name: "Live Chat", meta: "Widget website", icon: MessagesSquare, soon: true },
  { name: "Telegram", meta: "Bot API", icon: Send, soon: true },
];

const GRID_COLS = "grid-cols-[1.7fr_0.8fr_1.2fr_0.9fr_0.8fr_0.5fr_0.8fr_56px]";

function ChannelRow({
  ch,
  canManage,
  busyId,
  onReconnect,
  onDisconnect,
  onDelete,
}: {
  ch: ChannelAccount;
  canManage: boolean;
  busyId?: string;
  onReconnect: (id: string) => void;
  onDisconnect: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const router = useRouter();
  const pill = STATUS_PILL[ch.status];
  const broken = ch.status === "DISCONNECTED" || ch.status === "FAILED";
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => router.push(`/app/channels/${ch.id}`)}
      onKeyDown={(e) => e.key === "Enter" && router.push(`/app/channels/${ch.id}`)}
      className={cn(
        "grid w-full cursor-pointer items-center gap-3 border-b border-oc-border px-5 py-3.5",
        GRID_COLS,
      )}
    >
      <div className="flex items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-oc-success-bg">
          <WhatsAppGlyph className="size-3.5 text-oc-wa-dark" />
        </span>
        <div className="flex h-fit min-w-0 flex-col">
          <span className="text-xs font-semibold leading-tight text-oc-ink">{ch.name}</span>
          <span className="font-mono text-[10px] text-oc-slate">{ch.sessionId}</span>
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <WhatsAppGlyph className="size-3 shrink-0 text-oc-wa-dark" />
        <span className="text-[11px] text-oc-ink">WhatsApp</span>
      </div>
      <span className="font-mono text-[11px] text-oc-ink">{phoneFmt(ch.phone)}</span>
      <span className="h-6 w-fit content-center rounded-md bg-oc-canvas px-2 text-[10px] font-medium text-oc-slate">
        {ch.department?.name ?? "—"}
      </span>
      <div className={cn("flex h-6 w-fit items-center gap-1.5 rounded-full px-2.5", pill.cls)}>
        <span className={cn("block size-1.5 rounded-full", pill.dot)} />
        <span className="text-[10px] font-medium">{pill.label}</span>
      </div>
      <span className="font-mono text-[11px] text-oc-ink">{ch.activeConversations ?? 0}</span>
      <span className="font-mono text-[10px] text-oc-slate">
        {agoFmt(ch.lastActivityAt)}
      </span>
      <div
        className="flex items-center gap-1"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        {canManage && (
          <button
            type="button"
            onClick={() => onReconnect(ch.id)}
            disabled={busyId === ch.id || ch.status === "CONNECTED"}
            className={cn(
              "flex size-7 items-center justify-center rounded-lg disabled:opacity-40",
              broken && "bg-oc-soft",
            )}
            aria-label="Sambungkan ulang"
          >
            <RefreshCw
              size={13}
              className={cn(broken ? "text-oc-accent" : "text-oc-slate", busyId === ch.id && "animate-spin")}
            />
          </button>
        )}
        <Dropdown
          trigger={["click"]}
          menu={{
            items: [
              { key: "detail", label: "Detail kanal" },
              ...(canManage
                ? [
                    { key: "reconnect", label: "Sambungkan ulang" },
                    { key: "disconnect", label: "Putuskan" },
                    { key: "delete", label: "Hapus akun", danger: true },
                  ]
                : []),
            ],
            onClick: ({ key, domEvent }) => {
              domEvent.stopPropagation();
              if (key === "detail") router.push(`/app/channels/${ch.id}`);
              if (key === "reconnect") onReconnect(ch.id);
              if (key === "disconnect") onDisconnect(ch.id);
              if (key === "delete") onDelete(ch.id);
            },
          }}
        >
          <button
            type="button"
            className="flex size-7 items-center justify-center rounded-lg"
            aria-label="Aksi lainnya"
          >
            <Ellipsis size={14} className="text-oc-slate" />
          </button>
        </Dropdown>
      </div>
    </div>
  );
}

export default function ChannelsPage() {
  const router = useRouter();
  const { message, modal } = App.useApp();
  const { data: me } = useMe();
  const channels = useChannelAccounts();
  const departments = useDepartments();
  const reconnect = useReconnectChannel();
  const disconnect = useDisconnectChannel();
  const remove = useDeleteChannelAccount();

  const [addOpen, setAddOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ChannelStatus | undefined>();
  const [deptFilter, setDeptFilter] = useState<string | undefined>();
  const [busyId, setBusyId] = useState<string>();

  const canManage = me?.role === "ADMIN" || me?.role === "SUPERVISOR";

  const accounts = useMemo(() => channels.data?.data ?? [], [channels.data]);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accounts.filter(
      (a) =>
        (!q || a.name.toLowerCase().includes(q) || (a.phone ?? "").includes(q)) &&
        (!statusFilter || a.status === statusFilter) &&
        (!deptFilter || a.departmentId === deptFilter),
    );
  }, [accounts, search, statusFilter, deptFilter]);

  const broken = useMemo(
    () => accounts.filter((a) => a.status === "DISCONNECTED" || a.status === "FAILED"),
    [accounts],
  );
  const connectedCount = accounts.filter((a) => a.status === "CONNECTED").length;

  function doReconnect(id: string) {
    setBusyId(id);
    reconnect.mutate(id, {
      onSettled: () => setBusyId(undefined),
      onError: (e) => message.error(e.message),
    });
  }

  function doDisconnect(id: string) {
    disconnect.mutate(id, {
      onSuccess: () => message.success("Kanal diputuskan."),
      onError: (e) => message.error(e.message),
    });
  }

  function doDelete(id: string) {
    modal.confirm({
      title: "Hapus akun kanal?",
      content: "Sesi provider ikut dihentikan. Percakapan terkait tetap tersimpan.",
      okText: "Hapus",
      okButtonProps: { danger: true },
      cancelText: "Batal",
      onOk: () =>
        remove.mutateAsync(id).then(
          () => message.success("Akun kanal dihapus."),
          (e) => message.error(e.message),
        ),
    });
  }

  return (
    <div className="-m-6 flex flex-1 flex-col">
      {/* Top Header — px-6 py-3.5 per artboard */}
      <header className="flex h-fit w-full items-center justify-between gap-4 border-b border-oc-border bg-oc-paper px-6 py-3.5">
        <div className="flex h-fit shrink-0 flex-col gap-0.5">
          <h1 className="font-display text-xl font-semibold leading-tight tracking-[-0.2px] text-oc-ink">
            Kanal
          </h1>
          <p className="text-xs leading-normal text-oc-slate">
            Kelola integrasi dan akun komunikasi yang terhubung
          </p>
        </div>
        <div className="flex h-fit shrink-0 items-center gap-2.5">
          <div className="flex h-9 w-[200px] items-center gap-2 rounded-lg border border-oc-field bg-oc-paper px-3">
            <Search size={14} className="shrink-0 text-oc-slate" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari akun…"
              className="w-full bg-transparent text-[13px] text-oc-ink outline-none placeholder:text-oc-slate"
            />
          </div>
          <button
            type="button"
            onClick={() => router.push("/app/activity")}
            className="relative flex size-9 items-center justify-center rounded-lg border border-oc-field bg-oc-paper"
            aria-label="Notifikasi"
          >
            <Bell size={15} className="text-oc-ink" />
            <span className="absolute right-2 top-2 block size-2 rounded-full bg-oc-danger" />
          </button>
          {canManage && (
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="flex h-9 items-center gap-2 rounded-lg bg-oc-accent px-3.5 text-[13px] font-medium text-white"
            >
              <Plus size={14} />
              Tambah Kanal
            </button>
          )}
        </div>
      </header>

      <div className="flex w-full flex-1 flex-col gap-5 p-6">
        {/* Alert banner — one disconnected channel group */}
        {broken.length > 0 && (
          <div className="flex w-full items-center gap-3 rounded-2xl bg-oc-danger-bg px-5 py-3.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-oc-paper">
              <AlertCircle size={15} className="text-oc-danger" />
            </span>
            <div className="flex flex-1 flex-col">
              <span className="text-[13px] font-semibold leading-tight text-oc-ink">
                {broken.length} kanal terputus: {broken.map((b) => b.name).join(", ")}
              </span>
              <span className="text-[11px] leading-normal text-oc-ink">
                Sesi WAHA timeout sejak {timeFmt(broken[0].lastActivityAt)} · pesan
                masuk ke nomor ini tidak diterima sampai tersambung kembali.
              </span>
            </div>
            {canManage && (
              <button
                type="button"
                onClick={() => broken.forEach((b) => doReconnect(b.id))}
                className="flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-oc-ink px-3 text-[11px] font-medium text-white"
              >
                <RefreshCw size={12} />
                Sambungkan ulang
              </button>
            )}
          </div>
        )}

        {/* Direktori Kanal */}
        <div className="flex w-full flex-col gap-3">
          <div className="flex w-full items-center justify-between px-1">
            <span className="text-[13px] font-semibold text-oc-ink">Direktori Kanal</span>
            <span className="text-[11px] text-oc-slate">
              Hubungkan kanal baru untuk memperluas jangkauan
            </span>
          </div>
          <div className="grid w-full grid-cols-6 gap-3">
            {DIRECTORY.map((d) =>
              d.soon ? (
                <div
                  key={d.name}
                  className="flex h-fit w-full flex-col items-start gap-2.5 rounded-2xl border border-oc-border bg-oc-paper p-4"
                >
                  <span className="flex size-9 items-center justify-center rounded-lg bg-oc-canvas">
                    {d.icon && <d.icon size={16} className="text-oc-slate" />}
                  </span>
                  <div className="flex h-fit flex-col">
                    <span className="text-xs font-semibold leading-tight text-oc-slate">
                      {d.name}
                    </span>
                    <span className="text-[10px] text-oc-ash">{d.meta}</span>
                  </div>
                  <span className="h-7 w-fit content-center rounded-lg bg-oc-canvas px-2.5 text-[11px] font-medium text-oc-slate">
                    Segera
                  </span>
                </div>
              ) : (
                <div
                  key={d.name}
                  className="flex h-fit w-full flex-col items-start gap-2.5 rounded-2xl border border-oc-accent bg-oc-paper p-4"
                >
                  <span className="flex size-9 items-center justify-center rounded-lg bg-oc-success-bg">
                    <WhatsAppGlyph className="size-[17px] text-oc-wa-dark" />
                  </span>
                  <div className="flex h-fit flex-col">
                    <span className="text-xs font-semibold leading-tight text-oc-ink">
                      {d.name}
                    </span>
                    <span className="text-[10px] text-oc-slate">{d.meta}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => (canManage ? setAddOpen(true) : message.info("Hanya admin/supervisor yang dapat menambah kanal."))}
                    className="h-7 w-fit content-center rounded-lg bg-oc-soft px-2.5 text-[11px] font-medium text-oc-accent"
                  >
                    Hubungkan
                  </button>
                </div>
              ),
            )}
          </div>
        </div>

        {/* Kanal Terhubung */}
        <div className="flex w-full flex-1 flex-col rounded-2xl border border-oc-border bg-oc-paper">
          <div className="flex w-full items-center justify-between px-5 py-4">
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-oc-ink">Kanal Terhubung</span>
              <span className="h-5 min-w-5 content-center rounded-full bg-oc-canvas px-1.5 text-center text-[10px] font-semibold text-oc-slate">
                {filtered.length}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Select
                value={statusFilter}
                onChange={setStatusFilter}
                allowClear
                placeholder="Semua status"
                options={(
                  [
                    ["CONNECTED", "Terhubung"],
                    ["CONNECTING", "Menyambung"],
                    ["PAIRING", "Pairing"],
                    ["DISCONNECTED", "Terputus"],
                    ["FAILED", "Gagal"],
                  ] as [ChannelStatus, string][]
                ).map(([value, label]) => ({ value, label }))}
                className="!h-8 min-w-[128px] text-[11px]"
                suffix={<ChevronDown size={12} />}
              />
              <Select
                value={deptFilter}
                onChange={setDeptFilter}
                allowClear
                placeholder="Semua departemen"
                options={departments.data?.data.map((d) => ({ value: d.id, label: d.name }))}
                className="!h-8 min-w-[150px] text-[11px]"
                suffix={<ChevronDown size={12} />}
              />
            </div>
          </div>

          <div
            className={cn(
              "grid w-full items-center gap-3 border-y border-oc-border bg-oc-canvas px-5 py-2.5",
              GRID_COLS,
            )}
          >
            {["Akun", "Tipe", "Identifikasi", "Departemen", "Status", "Aktif", "Terakhir", "Aksi"].map(
              (c) => (
                <span
                  key={c}
                  className="text-[10px] font-semibold uppercase tracking-[1.1px] text-oc-slate"
                >
                  {c}
                </span>
              ),
            )}
          </div>

          {channels.isLoading && (
            <div className="px-5 py-8 text-center text-xs text-oc-slate">Memuat…</div>
          )}
          {!channels.isLoading && filtered.length === 0 && (
            <div className="px-5 py-8 text-center text-xs text-oc-slate">
              Tidak ada akun yang cocok.
            </div>
          )}
          {filtered.map((ch) => (
            <ChannelRow
              key={ch.id}
              ch={ch}
              canManage={canManage}
              busyId={busyId}
              onReconnect={doReconnect}
              onDisconnect={doDisconnect}
              onDelete={doDelete}
            />
          ))}

          <div className="mt-auto flex w-full items-center justify-between px-5 py-3">
            <span className="text-[11px] text-oc-slate">
              Menampilkan {filtered.length} dari {accounts.length} akun ·{" "}
              {connectedCount} terhubung, {broken.length} terputus
            </span>
            <button
              type="button"
              onClick={() => router.push("/app/activity")}
              className="text-[11px] font-medium text-oc-accent"
            >
              Riwayat koneksi
            </button>
          </div>
        </div>
      </div>

      <AddWhatsAppModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        orgName={me?.organization.name}
      />
    </div>
  );
}
