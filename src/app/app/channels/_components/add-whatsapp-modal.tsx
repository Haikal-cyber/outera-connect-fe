"use client";

import { App, Spin } from "antd";
import { Check, CircleCheck, Info, ScanLine, X } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useMemo, useState } from "react";
import { WhatsAppGlyph } from "@/components/brand";
import {
  useChannelPairing,
  useConfirmPairing,
  useCreateWhatsAppAccount,
} from "@/lib/hooks";
import type { ChannelAccount } from "@/lib/api";
import { cn } from "@/lib/cn";

// Wonder refs: "Add Whatsapp Account" (step 1) + "Whatsapp Pairing QR" (step 2).

const QR_STEPS = [
  "Buka WhatsApp di ponsel Anda",
  "Pilih Perangkat Tertaut (Linked Devices)",
  "Ketuk Tautkan Perangkat",
  "Arahkan kamera ke kode QR di samping",
];

function StepDot({
  n,
  state,
}: {
  n: number;
  state: "active" | "done" | "todo";
}) {
  return (
    <div
      className={cn(
        "flex size-7 items-center justify-center rounded-full",
        state === "active" && "bg-oc-accent",
        state === "done" && "bg-oc-success-dot",
        state === "todo" && "border border-oc-field bg-oc-canvas",
      )}
    >
      {state === "done" ? (
        <Check size={13} className="text-white" strokeWidth={3} />
      ) : (
        <span
          className={cn(
            "text-[11px] font-semibold",
            state === "active" ? "text-white" : "text-oc-slate",
          )}
        >
          {n}
        </span>
      )}
    </div>
  );
}

function Stepper({ step }: { step: 1 | 2 | 3 }) {
  const items = [
    { n: 1, label: "Detail Akun" },
    { n: 2, label: "Hubungkan" },
    { n: 3, label: "Verifikasi" },
  ];
  return (
    <div className="flex w-full items-center gap-2 px-6 pb-5 pt-0">
      {items.map((it, i) => {
        const state = it.n < step ? "done" : it.n === step ? "active" : "todo";
        return (
          <div key={it.n} className="flex items-center gap-2">
            {i > 0 && <span className="block h-px w-7 bg-oc-field" />}
            <StepDot n={it.n} state={state} />
            <span
              className={cn(
                "text-[11px]",
                state === "active"
                  ? "font-semibold text-oc-ink"
                  : "font-medium text-oc-slate",
              )}
            >
              {it.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function useCountdown(active: boolean, seconds = 90) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    if (!active) return;
    setLeft(seconds);
    const t = setInterval(() => setLeft((v) => (v > 0 ? v - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [active, seconds]);
  return `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
}

export default function AddWhatsAppModal({
  open,
  onClose,
  orgName,
}: {
  open: boolean;
  onClose: () => void;
  orgName?: string;
}) {
  const { message } = App.useApp();
  const createWhatsApp = useCreateWhatsAppAccount();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [account, setAccount] = useState<ChannelAccount | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const pairing = useChannelPairing(step === 2 ? account?.id : undefined);
  const confirm = useConfirmPairing(account?.id ?? "");
  const timer = useCountdown(step === 2);

  const [qrUrl, setQrUrl] = useState<string | null>(null);
  useEffect(() => {
    const raw = pairing.data?.qr;
    if (!raw) {
      setQrUrl(null);
      return;
    }
    if (raw.startsWith("data:") || raw.startsWith("http")) {
      setQrUrl(raw);
      return;
    }
    QRCode.toDataURL(raw, { margin: 1, width: 328 })
      .then(setQrUrl)
      .catch(() => setQrUrl(null));
  }, [pairing.data?.qr]);

  const phoneFull = useMemo(() => {
    const digits = phone.replace(/[^\d]/g, "").replace(/^0+/, "");
    return digits ? `+62 ${digits}` : null;
  }, [phone]);

  function reset() {
    setStep(1);
    setAccount(null);
    setName("");
    setPhone("");
    setQrUrl(null);
  }

  function close() {
    reset();
    onClose();
  }

  function submitDetails() {
    if (!name.trim()) {
      message.error("Nama akun wajib diisi");
      return;
    }
    createWhatsApp.mutate(
      { name: name.trim(), phone: phoneFull ?? undefined },
      {
        onSuccess: (acc) => {
          setAccount(acc);
          setStep(2);
        },
        onError: (e) => message.error(e.message),
      },
    );
  }

  function confirmScanned() {
    confirm.mutate(undefined, {
      onSuccess: () => setStep(3),
      onError: (e) => message.error(e.message),
    });
  }

  if (!open) return null;

  const head =
    step === 1
      ? {
          title: "Tambah Akun WhatsApp",
          sub: `Hubungkan nomor WhatsApp Business ke workspace ${orgName ?? "Anda"}`,
        }
      : {
          title: "Hubungkan Perangkat",
          sub: "Pindai kode QR dengan WhatsApp di ponsel Anda",
        };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-oc-navy opacity-40"
        onClick={close}
        aria-hidden
      />
      <div className="relative flex w-[560px] flex-col rounded-2xl bg-oc-paper shadow-xl">
        <div className="flex w-full items-start justify-between px-6 pb-4 pt-5">
          <div className="flex flex-col gap-0.5">
            <span className="font-display text-base font-semibold tracking-[-0.2px] text-oc-ink">
              {head.title}
            </span>
            <span className="text-[11px] text-oc-slate">{head.sub}</span>
          </div>
          <button
            type="button"
            onClick={close}
            className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-oc-field"
            aria-label="Tutup"
          >
            <X size={14} className="text-oc-ink" />
          </button>
        </div>

        <Stepper step={step} />

        {step === 1 && (
          <>
            <div className="flex w-full flex-col gap-4 border-t border-oc-border px-6 py-5">
              <div className="flex w-full flex-col gap-1.5">
                <span className="text-xs font-semibold text-oc-ink">Nama Akun</span>
                <div className="flex h-10 w-full items-center rounded-lg border border-oc-field bg-oc-paper px-3.5">
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Marketing Campaigns"
                    className="w-full bg-transparent text-[13px] text-oc-ink outline-none placeholder:text-oc-ash"
                  />
                </div>
                <span className="text-[10px] text-oc-slate">
                  Nama internal untuk mengenali akun ini di inbox dan laporan.
                </span>
              </div>

              <div className="flex w-full flex-col gap-1.5">
                <span className="text-xs font-semibold text-oc-ink">
                  Nomor WhatsApp Business
                </span>
                <div className="flex h-10 w-full items-center rounded-lg border border-oc-field bg-oc-paper">
                  <span className="h-full content-center border-r border-oc-field px-3 font-mono text-[13px] text-oc-slate">
                    +62
                  </span>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="821-9988-7766"
                    className="w-full bg-transparent px-3.5 font-mono text-[13px] text-oc-ink outline-none placeholder:text-oc-ash"
                  />
                </div>
              </div>

              <div className="flex w-full flex-col gap-1.5">
                <span className="text-xs font-semibold text-oc-ink">
                  Metode Integrasi
                </span>
                <div className="flex w-full items-center gap-3 rounded-xl border border-oc-accent bg-oc-soft px-4 py-3">
                  <span className="block size-4 shrink-0 rounded-full border-[5px] border-oc-accent bg-white" />
                  <div className="flex flex-1 flex-col">
                    <span className="text-xs font-semibold leading-tight text-oc-ink">
                      WAHA Session
                    </span>
                    <span className="text-[10px] text-oc-slate">
                      Pairing via kode QR · mendukung multi-sesi
                    </span>
                  </div>
                  <span className="h-5 content-center rounded-full bg-oc-paper px-2 text-[10px] font-medium text-oc-accent">
                    Direkomendasikan
                  </span>
                </div>
                <div className="flex w-full items-center gap-3 rounded-xl border border-oc-field bg-oc-paper px-4 py-3">
                  <span className="block size-4 shrink-0 rounded-full border border-oc-field bg-oc-canvas" />
                  <div className="flex flex-1 flex-col">
                    <span className="text-xs font-semibold leading-tight text-oc-slate">
                      WhatsApp Cloud API
                    </span>
                    <span className="text-[10px] text-oc-ash">
                      API resmi Meta · nomor terverifikasi
                    </span>
                  </div>
                  <span className="h-5 content-center rounded-full bg-oc-canvas px-2 text-[10px] font-medium text-oc-slate">
                    Segera
                  </span>
                </div>
              </div>

              <div className="flex w-full items-center gap-2.5 rounded-xl bg-oc-canvas px-4 py-3">
                <Info size={14} className="shrink-0 text-oc-info" />
                <span className="flex-1 text-[11px] leading-snug text-oc-slate">
                  Nomor harus aktif di WhatsApp Business dan belum terhubung ke
                  workspace lain.
                </span>
              </div>
            </div>
            <div className="flex w-full items-center justify-end gap-2 border-t border-oc-border px-6 py-4">
              <button
                type="button"
                onClick={close}
                className="flex h-9 items-center rounded-lg border border-oc-field bg-oc-paper px-4 text-[13px] font-medium text-oc-ink"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={submitDetails}
                disabled={createWhatsApp.isPending}
                className="flex h-9 items-center gap-2 rounded-lg bg-oc-accent px-4 text-[13px] font-medium text-white disabled:opacity-60"
              >
                <ScanLine size={14} />
                {createWhatsApp.isPending ? "Membuat…" : "Lanjut ke Pairing"}
              </button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="flex w-full items-start gap-6 border-t border-oc-border p-6">
              <div className="relative flex size-[196px] shrink-0 items-center justify-center rounded-2xl border border-oc-border bg-oc-paper">
                {qrUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={qrUrl} alt="Kode QR pairing" className="size-[172px]" />
                ) : pairing.isLoading ? (
                  <Spin />
                ) : (
                  <div className="flex flex-col items-center gap-1.5 px-4 text-center">
                    <ScanLine size={20} className="text-oc-slate" />
                    <span className="text-[10px] leading-snug text-oc-slate">
                      QR belum tersedia — coba lagi sebentar
                    </span>
                  </div>
                )}
              </div>
              <div className="flex flex-1 flex-col gap-3.5">
                {QR_STEPS.map((s, i) => (
                  <div key={s} className="flex w-full items-start gap-3">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-oc-soft">
                      <span className="text-[10px] font-semibold text-oc-accent">
                        {i + 1}
                      </span>
                    </span>
                    <span className="flex-1 px-0 pb-0 pt-0.5 text-xs leading-snug text-oc-ink">
                      {s}
                    </span>
                  </div>
                ))}
                <div className="mx-0 mb-0 mt-1 flex w-full items-center gap-2 rounded-xl bg-oc-canvas px-3.5 py-2.5">
                  <span className="block size-2 shrink-0 animate-pulse rounded-full bg-oc-accent" />
                  <span className="flex-1 text-[11px] font-medium text-oc-ink">
                    Menunggu pemindaian…
                  </span>
                  <span className="font-mono text-[10px] text-oc-slate">{timer}</span>
                </div>
              </div>
            </div>
            <div className="flex w-full items-center gap-2.5 border-t border-oc-border px-6 py-3">
              <span className="flex size-7 items-center justify-center rounded-lg bg-oc-success-bg">
                <WhatsAppGlyph className="size-3.5 text-oc-wa-dark" />
              </span>
              <span className="text-xs font-semibold text-oc-ink">
                {account?.name ?? name}
              </span>
              <span className="font-mono text-[11px] text-oc-slate">
                {account?.phone ?? phoneFull ?? "—"}
              </span>
              <span className="flex-1 text-right text-[10px] text-oc-slate">
                WAHA Session
              </span>
            </div>
            <div className="flex w-full items-center justify-between border-t border-oc-border px-6 py-4">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="flex h-9 items-center rounded-lg border border-oc-field bg-oc-paper px-4 text-[13px] font-medium text-oc-ink"
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={confirmScanned}
                disabled={confirm.isPending}
                className="flex h-9 items-center gap-2 rounded-lg bg-oc-accent px-4 text-[13px] font-medium text-white disabled:opacity-60"
              >
                <Check size={14} />
                {confirm.isPending ? "Memeriksa…" : "Saya Sudah Memindai"}
              </button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div className="flex w-full flex-col items-center gap-3 border-t border-oc-border px-6 py-10">
              <span className="flex size-12 items-center justify-center rounded-full bg-oc-success-bg">
                <CircleCheck size={24} className="text-oc-success" />
              </span>
              <span className="font-display text-base font-semibold text-oc-ink">
                {account?.name ?? name} terhubung
              </span>
              <span className="text-[11px] text-oc-slate">
                Nomor {account?.phone ?? phoneFull ?? "—"} kini meneruskan pesan
                masuk ke inbox.
              </span>
            </div>
            <div className="flex w-full items-center justify-end border-t border-oc-border px-6 py-4">
              <button
                type="button"
                onClick={close}
                className="flex h-9 items-center gap-2 rounded-lg bg-oc-accent px-4 text-[13px] font-medium text-white"
              >
                Tutup
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
