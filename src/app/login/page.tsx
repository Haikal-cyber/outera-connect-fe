"use client";

import { App } from "antd";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Check,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  MessagesSquare,
  Users,
} from "lucide-react";
import { OuteraMark, WhatsAppGlyph } from "@/components/brand";

// Pixel-faithful port of the Wonder "Login" artboard (him).
// Brand Panel (520px, navy) | Form Panel (centered 400px column).
export default function LoginPage() {
  const router = useRouter();
  const { message } = App.useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      message.error("Masukkan email kerja yang valid");
      return;
    }
    if (!password) {
      message.error("Kata sandi wajib diisi");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password, remember }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error?.message ?? "Login gagal");
      }
      router.replace("/app");
      router.refresh();
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Login gagal");
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen bg-oc-paper">
      {/* Brand Panel */}
      <section className="relative hidden w-[520px] flex-col justify-between overflow-clip bg-oc-navy p-12 lg:flex">
        <div className="absolute -right-40 -bottom-40 size-[420px] rounded-full border-[40px] border-white/10" />
        <div className="absolute top-24 right-16 size-24 rounded-full bg-oc-accent opacity-20" />

        {/* Brand Top */}
        <div className="relative flex w-full items-center gap-3">
          <OuteraMark size={40} />
          <div className="flex h-fit flex-col">
            <span className="font-display text-[15px] leading-tight font-semibold text-white">
              Outera — Connect
            </span>
            <span className="font-body text-[10px] text-oc-soft">
              Every Conversation, One Platform
            </span>
          </div>
        </div>

        {/* Brand Pitch */}
        <div className="relative flex w-full flex-col gap-7">
          <div className="flex w-full flex-col gap-3">
            <span className="font-display text-3xl leading-tight font-semibold tracking-[-0.3px] text-white">
              Kelola semua percakapan pelanggan dalam satu platform.
            </span>
            <span className="font-body text-[13px] leading-relaxed text-oc-soft">
              WhatsApp-first, siap berkembang ke kanal lain — dibangun untuk tim
              B2B yang bergerak cepat.
            </span>
          </div>
          <div className="flex w-full flex-col gap-4">
            <FeatureRow
              icon={<MessagesSquare size={17} />}
              name="Unified Inbox"
              desc="Semua kanal dan agen dalam satu antrian kerja"
            />
            <FeatureRow
              icon={<WhatsAppGlyph className="h-[17px] w-[15px]" />}
              name="WhatsApp Multi-Sesi"
              desc="Beberapa nomor aktif bersamaan via WAHA"
            />
            <FeatureRow
              icon={<Users size={17} />}
              name="Routing Departemen"
              desc="Pesan masuk otomatis ke tim yang tepat"
            />
          </div>
        </div>

        {/* Brand Foot */}
        <div className="relative flex w-full items-center justify-between">
          <span className="font-body text-[11px] text-oc-soft">
            Dipercaya tim CX di Indonesia
          </span>
          <span className="font-body text-[10px] text-oc-soft">
            © 2025 Outera
          </span>
        </div>
      </section>

      {/* Form Panel */}
      <section className="flex flex-1 items-center justify-center p-6">
        <form onSubmit={onSubmit} className="flex w-[400px] max-w-full flex-col gap-6">
          {/* Form Head */}
          <div className="flex w-full flex-col gap-2">
            <OuteraMark size={44} className="mt-0 mb-1" />
            <span className="font-display text-2xl leading-tight font-semibold tracking-[-0.3px] text-oc-ink">
              Masuk ke workspace Anda
            </span>
            <span className="font-body text-[13px] text-oc-slate">
              Gunakan email kerja yang terdaftar di organisasi Anda.
            </span>
          </div>

          {/* Form Fields */}
          <div className="flex w-full flex-col gap-4">
            <div className="flex w-full flex-col gap-1.5">
              <label
                htmlFor="login-email"
                className="font-body w-fit text-xs leading-normal font-semibold text-oc-ink"
              >
                Email Kerja
              </label>
              <div className="flex h-10 w-full items-center gap-2.5 rounded-lg border border-oc-field bg-oc-paper px-3.5">
                <Mail size={14} className="shrink-0 text-oc-ash" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="nama@99delivery.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="font-body flex-1 bg-transparent text-[13px] text-oc-ink outline-none placeholder:text-oc-ash"
                />
              </div>
            </div>

            <div className="flex w-full flex-col gap-1.5">
              <label
                htmlFor="login-password"
                className="font-body w-fit text-xs leading-normal font-semibold text-oc-ink"
              >
                Kata Sandi
              </label>
              <div className="flex h-10 w-full items-center gap-2.5 rounded-lg border border-oc-field bg-oc-paper px-3.5">
                <Lock size={14} className="shrink-0 text-oc-ash" />
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="font-body flex-1 bg-transparent text-[13px] tracking-[2px] text-oc-ink outline-none placeholder:text-oc-ash"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  onClick={() => setShowPassword((v) => !v)}
                  className="shrink-0 text-oc-slate"
                >
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            {/* Form Options */}
            <div className="flex w-full items-center justify-between">
              <button
                type="button"
                role="checkbox"
                aria-checked={remember}
                onClick={() => setRemember((v) => !v)}
                className="flex h-fit items-center gap-2"
              >
                <span
                  className={
                    remember
                      ? "flex size-4 items-center justify-center rounded-sm border border-oc-accent bg-oc-accent"
                      : "flex size-4 items-center justify-center rounded-sm border border-oc-field bg-oc-paper"
                  }
                >
                  {remember && <Check size={11} className="text-white" strokeWidth={3} />}
                </span>
                <span className="font-body text-xs leading-normal text-oc-ink">
                  Ingat saya
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  message.info("Hubungi admin workspace Anda untuk reset kata sandi")
                }
                className="font-body text-xs leading-normal font-medium text-oc-accent"
              >
                Lupa kata sandi?
              </button>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-oc-accent disabled:opacity-70"
            >
              {loading && <Loader2 size={14} className="animate-spin text-white" />}
              <span className="font-body text-[13px] font-semibold text-white">
                Masuk
              </span>
            </button>

            {/* Divider */}
            <div className="flex w-full items-center gap-3">
              <div className="h-px flex-1 bg-oc-border" />
              <span className="font-body text-[10px] text-oc-ash">
                atau lanjutkan dengan
              </span>
              <div className="h-px flex-1 bg-oc-border" />
            </div>

            {/* SSO Button */}
            <button
              type="button"
              onClick={() =>
                message.info("SSO Perusahaan belum dikonfigurasi untuk workspace ini")
              }
              className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-oc-field bg-oc-paper"
            >
              <KeyRound size={14} className="text-oc-ink" />
              <span className="font-body text-[13px] font-medium text-oc-ink">
                SSO Perusahaan
              </span>
            </button>
          </div>

          {/* Form Note */}
          <div className="flex w-full items-center gap-2.5 rounded-xl bg-oc-canvas px-4 py-3">
            <Info size={14} className="shrink-0 text-oc-info" />
            <span className="font-body flex-1 text-[11px] leading-snug text-oc-slate">
              Akses berdasarkan undangan — hubungi admin workspace untuk akun
              baru.
            </span>
          </div>

          {/* Form Foot */}
          <div className="flex w-full items-center justify-center gap-4">
            <span className="font-body text-[11px] text-oc-ash">Privasi</span>
            <span className="font-body text-[11px] text-oc-ash">Ketentuan</span>
            <span className="font-mono text-[10px] text-oc-ash">v1.4.2</span>
          </div>
        </form>
      </section>
    </main>
  );
}

function FeatureRow({
  icon,
  name,
  desc,
}: {
  icon: React.ReactNode;
  name: string;
  desc: string;
}) {
  return (
    <div className="flex w-full items-center gap-3.5">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white">
        {icon}
      </div>
      <div className="flex h-fit flex-col">
        <span className="font-body text-[13px] leading-tight font-semibold text-white">
          {name}
        </span>
        <span className="font-body text-[11px] text-oc-soft">{desc}</span>
      </div>
    </div>
  );
}
