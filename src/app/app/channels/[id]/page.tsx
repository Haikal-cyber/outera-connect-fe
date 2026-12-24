"use client";

import { App, Select } from "antd";
import {
  ArrowLeft,
  Bell,
  ChevronDown,
  Pencil,
  RotateCcw,
  Signal,
  Unplug,
  X,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { WhatsAppGlyph } from "@/components/brand";
import {
  useChannelAccount,
  useChannelLogs,
  useChannelStatusCheck,
  useConversations,
  useDepartments,
  useDisconnectChannel,
  useMe,
  useReconnectChannel,
  useUpdateChannelAccount,
} from "@/lib/hooks";
import type { ChannelAccount, ChannelStatus } from "@/lib/api";
import { cn } from "@/lib/cn";
import { dateTime, phoneFmt, relativeTimeFmt, timeFmt } from "@/lib/format";
import dayjs from "dayjs";

// Pixel implementation of the Wonder "Channel Detail" artboard (yet).

const CHIP: Record<ChannelStatus, { label: string; cls: string; dot: string }> = {
  CONNECTED: { label: "Terhubung", cls: "bg-oc-success-bg text-oc-success", dot: "bg-oc-success-dot" },
  CONNECTING: { label: "Menyambung", cls: "bg-oc-soft text-oc-accent", dot: "bg-oc-accent" },
  PAIRING: { label: "Pairing", cls: "bg-oc-warning-bg text-oc-warning", dot: "bg-oc-warning-dot" },
  DISCONNECTED: { label: "Terputus", cls: "bg-oc-danger-bg text-oc-danger", dot: "bg-oc-danger-dot" },
  FAILED: { label: "Gagal", cls: "bg-oc-danger-bg text-oc-danger", dot: "bg-oc-danger-dot" },
};

const LOG_DOT: Record<ChannelStatus, string> = {
  CONNECTED: "bg-oc-success-dot",
  CONNECTING: "bg-oc-accent",
  PAIRING: "bg-oc-field",
  DISCONNECTED: "bg-oc-danger-dot",
  FAILED: "bg-oc-danger-dot",
};

const BANNER: Record<
  ChannelStatus,
  { bg: string; dot: string; text: string; title: string }
> = {
  CONNECTED: {
    bg: "bg-oc-success-bg",
    dot: "bg-oc-success-dot",
    text: "text-oc-success",
    title: "Sesi aktif — semua pesan diteruskan secara real-time",
  },
  CONNECTING: {
    bg: "bg-oc-soft",
    dot: "bg-oc-accent",
    text: "text-oc-accent",
    title: "Menyambungkan sesi — WAHA sedang memverifikasi perangkat",
  },
  PAIRING: {
    bg: "bg-oc-warning-bg",
    dot: "bg-oc-warning-dot",
    text: "text-oc-warning",
    title: "Menunggu pemindaian QR — selesaikan pairing untuk mengaktifkan sesi",
  },
  DISCONNECTED: {
    bg: "bg-oc-danger-bg",
    dot: "bg-oc-danger-dot",
    text: "text-oc-danger",
    title: "Sesi terputus — pesan masuk tidak diterima sampai tersambung kembali",
  },
  FAILED: {
    bg: "bg-oc-danger-bg",
    dot: "bg-oc-danger-dot",
    text: "text-oc-danger",
    title: "Sesi gagal — periksa koneksi engine WAHA lalu coba lagi",
  },
};

function StatCard({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="flex flex-1 flex-col gap-1.5 rounded-2xl border border-oc-border bg-oc-paper p-4">
      <span className="text-[10px] font-semibold uppercase tracking-[1px] text-oc-slate">
        {label}
      </span>
      <span className="font-display text-[22px] font-semibold leading-tight text-oc-ink">
        {value}
      </span>
      <span className="text-[10px] text-oc-slate">{sub}</span>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex w-full items-center justify-between">
      <span className="text-[11px] text-oc-slate">{label}</span>
      <span className="font-mono text-[11px] font-medium text-oc-ink">{value}</span>
    </div>
  );
}

function SettingToggle({
  name,
  desc,
  checked,
  onChange,
  last,
}: {
  name: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  last?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex w-full items-center gap-4 py-3.5",
        !last && "border-b border-oc-border",
      )}
    >
      <div className="flex flex-1 flex-col gap-0.5">
        <span className="text-xs font-semibold leading-tight text-oc-ink">{name}</span>
        <span className="text-[10px] text-oc-slate">{desc}</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          "flex h-5 w-9 shrink-0 items-center rounded-full px-0.5 transition-colors",
          checked ? "justify-end bg-oc-accent" : "justify-start bg-oc-field",
        )}
      >
        <span className="block size-4 rounded-full bg-white" />
      </button>
    </div>
  );
}

function EditModal({
  account,
  departments,
  onClose,
}: {
  account: ChannelAccount;
  departments: { id: string; name: string }[];
  onClose: () => void;
}) {
  const { message } = App.useApp();
  const update = useUpdateChannelAccount(account.id);
  const [name, setName] = useState(account.name);
  const [departmentId, setDepartmentId] = useState(account.departmentId ?? undefined);

  function save() {
    if (!name.trim()) {
      message.error("Nama akun wajib diisi");
      return;
    }
    update.mutate(
      { name: name.trim(), departmentId },
      {
        onSuccess: () => {
          message.success("Akun kanal diperbarui.");
          onClose();
        },
        onError: (e) => message.error(e.message),
      },
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-oc-navy opacity-40" onClick={onClose} aria-hidden />
      <div className="relative flex w-[480px] flex-col rounded-2xl bg-oc-paper shadow-xl">
        <div className="flex w-full items-start justify-between px-6 pb-4 pt-5">
          <div className="flex flex-col gap-0.5">
            <span className="font-display text-base font-semibold tracking-[-0.2px] text-oc-ink">
              Edit Akun
            </span>
            <span className="text-[11px] text-oc-slate">{account.sessionId}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-oc-field"
            aria-label="Tutup"
          >
            <X size={14} className="text-oc-ink" />
          </button>
        </div>
        <div className="flex w-full flex-col gap-4 border-t border-oc-border px-6 py-5">
          <div className="flex w-full flex-col gap-1.5">
            <span className="text-xs font-semibold text-oc-ink">Nama Akun</span>
            <div className="flex h-10 w-full items-center rounded-lg border border-oc-field bg-oc-paper px-3.5">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-transparent text-[13px] text-oc-ink outline-none"
              />
            </div>
          </div>
          <div className="flex w-full flex-col gap-1.5">
            <span className="text-xs font-semibold text-oc-ink">Departemen</span>
            <Select
              value={departmentId}
              onChange={setDepartmentId}
              allowClear
              placeholder="Pilih departemen"
              options={departments.map((d) => ({ value: d.id, label: d.name }))}
              className="!h-10 w-full"
              suffix={<ChevronDown size={14} />}
            />
          </div>
        </div>
        <div className="flex w-full items-center justify-end gap-2 border-t border-oc-border px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 items-center rounded-lg border border-oc-field bg-oc-paper px-4 text-[13px] font-medium text-oc-ink"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={save}
            disabled={update.isPending}
            className="flex h-9 items-center gap-2 rounded-lg bg-oc-accent px-4 text-[13px] font-medium text-white disabled:opacity-60"
          >
            {update.isPending ? "Menyimpan…" : "Simpan"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ChannelDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { message, modal } = App.useApp();
  const { data: me } = useMe();
  const account = useChannelAccount(id);
  const logs = useChannelLogs(id);
  const departments = useDepartments();
  const disconnect = useDisconnectChannel();
  const reconnect = useReconnectChannel();
  const ping = useChannelStatusCheck(id);
  const update = useUpdateChannelAccount(id);
  const pending = useConversations(
    account.data ? { channelAccountId: id, status: "PENDING", pageSize: 1 } : { pageSize: 1 },
  );

  const [editOpen, setEditOpen] = useState(false);
  const canManage = me?.role === "ADMIN" || me?.role === "SUPERVISOR";

  const ch = account.data;
  const disconnectedIncidents = useMemo(
    () =>
      (logs.data?.data ?? []).filter(
        (l) => l.status === "DISCONNECTED" || l.status === "FAILED",
      ).length,
    [logs.data],
  );

  function doDisconnect() {
    if (!ch) return;
    modal.confirm({
      title: `Putuskan ${ch.name}?`,
      content: "Pesan masuk ke nomor ini tidak diterima sampai sesi tersambung kembali.",
      okText: "Putuskan",
      okButtonProps: { danger: true },
      cancelText: "Batal",
      onOk: () =>
        disconnect.mutateAsync(ch.id).then(
          () => message.success("Kanal diputuskan."),
          (e) => message.error(e.message),
        ),
    });
  }

  function doReconnect() {
    if (!ch) return;
    reconnect.mutate(ch.id, {
      onSuccess: () => message.info("Menyambungkan ulang sesi…"),
      onError: (e) => message.error(e.message),
    });
  }

  function doPing() {
    ping.mutate(undefined, {
      onSuccess: (r) =>
        message.info(`Status sesi: ${CHIP[r.status]?.label ?? r.status}`),
      onError: (e) => message.error(e.message),
    });
  }

  function setSetting(key: "autoReconnect" | "markRead" | "acceptCalls", value: boolean) {
    update.mutate(
      { settings: { ...ch?.settings, [key]: value } },
      { onError: (e) => message.error(e.message) },
    );
  }

  if (account.isLoading || !ch) {
    return (
      <div className="-m-6 flex flex-1 items-center justify-center text-xs text-oc-slate">
        {account.isLoading ? "Memuat…" : "Kanal tidak ditemukan."}
      </div>
    );
  }

  const chip = CHIP[ch.status];
  const banner = BANNER[ch.status];

  return (
    <div className="-m-6 flex flex-1 flex-col">
      {/* Top Header */}
      <header className="flex h-fit w-full items-center justify-between gap-4 border-b border-oc-border bg-oc-paper px-6 py-3.5">
        <div className="flex h-fit flex-col gap-1">
          <div className="flex h-fit items-center gap-3">
            <h1 className="font-display text-[22px] font-semibold leading-tight tracking-[-0.3px] text-oc-ink">
              {ch.name}
            </h1>
            <div className={cn("flex h-7 w-fit items-center gap-1.5 rounded-full px-3", chip.cls)}>
              <span className={cn("block size-2 rounded-full", chip.dot)} />
              <span className="text-[11px] font-medium">{chip.label}</span>
            </div>
          </div>
          <p className="text-xs leading-normal text-oc-slate">
            {phoneFmt(ch.phone)} · WAHA Session · WhatsApp Business
          </p>
        </div>
        <div className="flex h-fit items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/app/activity")}
            className="relative flex size-10 items-center justify-center rounded-lg border border-oc-field bg-oc-paper"
            aria-label="Notifikasi"
          >
            <Bell size={15} className="text-oc-ink" />
            <span className="absolute right-2.5 top-2.5 block size-1.5 rounded-full bg-oc-danger-dot" />
          </button>
          {canManage && (
            <>
              <button
                type="button"
                onClick={doDisconnect}
                disabled={ch.status !== "CONNECTED"}
                className="flex h-10 items-center gap-2 rounded-lg border border-oc-danger-dot bg-oc-paper px-4 text-[13px] font-medium text-oc-danger disabled:opacity-40"
              >
                <Unplug size={14} />
                Putuskan
              </button>
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className="flex h-10 items-center gap-2 rounded-lg bg-oc-accent px-4 text-[13px] font-medium text-white"
              >
                <Pencil size={14} />
                Edit Akun
              </button>
            </>
          )}
        </div>
      </header>

      <div className="flex w-full flex-1 flex-col gap-5 px-8 py-6">
        {/* Breadcrumb */}
        <div className="flex h-fit items-center gap-2">
          <ArrowLeft size={13} className="text-oc-slate" />
          <Link href="/app/channels" className="text-xs font-medium text-oc-slate">
            Kanal
          </Link>
          <span className="text-xs text-oc-ash">/</span>
          <span className="text-xs font-semibold text-oc-ink">{ch.name}</span>
        </div>

        {/* Status banner */}
        <div className={cn("flex w-full items-center gap-3 rounded-2xl px-5 py-4", banner.bg)}>
          <span className={cn("block size-2.5 shrink-0 rounded-full", banner.dot)} />
          <div className="flex flex-1 flex-col gap-0.5">
            <span className={cn("text-[13px] font-semibold", banner.text)}>
              {banner.title}
            </span>
            <span className="text-[11px] text-oc-slate">
              Terhubung sejak {dateTime(ch.lastConnectedAt)} · heartbeat terakhir{" "}
              {relativeTimeFmt(ch.lastActivityAt)}
            </span>
          </div>
          <button
            type="button"
            onClick={doPing}
            disabled={ping.isPending}
            className="flex h-9 items-center gap-2 rounded-lg border border-oc-field bg-oc-paper px-3.5 text-xs font-medium text-oc-ink disabled:opacity-60"
          >
            <Signal size={13} />
            {ping.isPending ? "Menguji…" : "Uji Koneksi"}
          </button>
          {canManage && (
            <button
              type="button"
              onClick={doReconnect}
              disabled={reconnect.isPending || ch.status === "CONNECTED"}
              className="flex h-9 items-center gap-2 rounded-lg border border-oc-field bg-oc-paper px-3.5 text-xs font-medium text-oc-ink disabled:opacity-60"
            >
              <RotateCcw size={13} className={reconnect.isPending ? "animate-spin" : ""} />
              Mulai Ulang Sesi
            </button>
          )}
        </div>

        {/* Stats row */}
        <div className="flex w-full gap-4">
          <StatCard
            label="Percakapan Aktif"
            value={String(ch.activeConversations ?? 0)}
            sub={`${pending.data?.pagination.totalItems ?? 0} menunggu balasan agen`}
          />
          <StatCard label="Pesan Hari Ini" value="—" sub="dalam 24 jam terakhir" />
          <StatCard label="Rata-rata Respons" value="—" sub="dalam 24 jam terakhir" />
          <StatCard
            label="Uptime 7 Hari"
            value="—"
            sub={`${disconnectedIncidents} insiden terputus`}
          />
        </div>

        {/* Detail row */}
        <div className="flex w-full flex-1 items-start gap-5">
          {/* Left stack */}
          <div className="flex w-[372px] shrink-0 flex-col gap-5">
            <div className="flex w-full flex-col rounded-2xl border border-oc-border bg-oc-paper">
              <div className="flex w-full items-center gap-3 border-b border-oc-border px-5 py-4">
                <span className="flex size-10 items-center justify-center rounded-xl bg-oc-success-bg">
                  <WhatsAppGlyph className="size-5 text-oc-wa-dark" />
                </span>
                <div className="flex flex-1 flex-col">
                  <span className="text-[13px] font-semibold leading-tight text-oc-ink">
                    {ch.name}
                  </span>
                  <span className="font-mono text-[11px] text-oc-slate">
                    {phoneFmt(ch.phone)}
                  </span>
                </div>
              </div>
              <div className="flex w-full flex-col gap-3.5 px-5 py-4">
                <InfoRow label="Session ID" value={ch.sessionId} />
                <InfoRow label="Metode Integrasi" value="WAHA Session" />
                <InfoRow label="Engine" value="WEBJS" />
                <InfoRow label="Terhubung Sejak" value={dateTime(ch.lastConnectedAt)} />
                <InfoRow label="Dibuat Pada" value={dateTime(ch.createdAt)} />
              </div>
            </div>

            <div className="flex w-full flex-col rounded-2xl border border-oc-border bg-oc-paper">
              <div className="flex w-full items-center justify-between border-b border-oc-border px-5 py-4">
                <span className="text-[13px] font-semibold text-oc-ink">Departemen</span>
                {canManage && (
                  <button
                    type="button"
                    onClick={() => setEditOpen(true)}
                    className="text-[11px] font-medium text-oc-accent"
                  >
                    Kelola
                  </button>
                )}
              </div>
              <div className="flex w-full flex-col gap-3 px-5 py-4">
                <div className="flex w-full flex-wrap items-center gap-2">
                  {ch.department ? (
                    <span className="h-7 w-fit content-center rounded-full bg-oc-soft px-3 text-[11px] font-medium text-oc-accent">
                      {ch.department.name}
                    </span>
                  ) : (
                    <span className="h-7 w-fit content-center rounded-full bg-oc-canvas px-3 text-[11px] font-medium text-oc-slate">
                      Tanpa departemen
                    </span>
                  )}
                </div>
                <span className="text-[11px] leading-snug text-oc-slate">
                  Percakapan baru ke nomor ini otomatis masuk antrian{" "}
                  {ch.department?.name ?? "umum"} dan didistribusikan ke agen yang
                  tersedia.
                </span>
              </div>
            </div>
          </div>

          {/* Right stack */}
          <div className="flex flex-1 flex-col gap-5">
            <div className="flex w-full flex-col rounded-2xl border border-oc-border bg-oc-paper">
              <div className="flex w-full items-center border-b border-oc-border px-5 py-4">
                <span className="text-[13px] font-semibold text-oc-ink">
                  Pengaturan Sesi
                </span>
              </div>
              <div className="flex w-full flex-col px-5">
                <SettingToggle
                  name="Sambungkan ulang otomatis"
                  desc="Coba lagi tiap 30 detik saat sesi terputus"
                  checked={ch.settings?.autoReconnect ?? false}
                  onChange={(v) => setSetting("autoReconnect", v)}
                />
                <SettingToggle
                  name="Tandai pesan sebagai dibaca"
                  desc="Kirim centang biru untuk pesan yang sudah dibuka agen"
                  checked={ch.settings?.markRead ?? false}
                  onChange={(v) => setSetting("markRead", v)}
                />
                <SettingToggle
                  name="Terima panggilan masuk"
                  desc="Izinkan panggilan WhatsApp ke nomor ini"
                  checked={ch.settings?.acceptCalls ?? false}
                  onChange={(v) => setSetting("acceptCalls", v)}
                  last
                />
              </div>
            </div>

            <div className="flex w-full flex-1 flex-col rounded-2xl border border-oc-border bg-oc-paper">
              <div className="flex w-full items-center justify-between border-b border-oc-border px-5 py-4">
                <span className="text-[13px] font-semibold text-oc-ink">Log Koneksi</span>
                <button
                  type="button"
                  onClick={() => router.push("/app/activity")}
                  className="text-[11px] font-medium text-oc-accent"
                >
                  Riwayat lengkap
                </button>
              </div>
              <div className="flex w-full flex-col px-5">
                {(logs.data?.data ?? ch.logs ?? []).map((log, i, arr) => (
                  <div
                    key={log.id}
                    className={cn(
                      "flex w-full items-center gap-3 py-3",
                      i < arr.length - 1 && "border-b border-oc-border",
                    )}
                  >
                    <span
                      className={cn(
                        "block size-2 shrink-0 rounded-full",
                        LOG_DOT[log.status],
                      )}
                    />
                    <span className="flex-1 text-xs text-oc-ink">
                      {log.message ?? CHIP[log.status].label}
                    </span>
                    <span className="font-mono text-[10px] text-oc-slate">
                      {dayjs(log.createdAt).isSame(dayjs(), "day")
                        ? timeFmt(log.createdAt)
                        : dayjs(log.createdAt).format("D MMM")}
                    </span>
                  </div>
                ))}
                {!logs.isLoading && (logs.data?.data ?? ch.logs ?? []).length === 0 && (
                  <div className="py-6 text-center text-xs text-oc-slate">
                    Belum ada log koneksi.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {editOpen && (
        <EditModal
          account={ch}
          departments={departments.data?.data ?? []}
          onClose={() => setEditOpen(false)}
        />
      )}
    </div>
  );
}
