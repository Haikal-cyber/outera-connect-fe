"use client";

import { Skeleton, Tag } from "antd";
import type { ReactNode } from "react";
import {
  Mail,
  MessageCircle,
  MessagesSquare,
  Send,
  Camera,
  Phone,
} from "lucide-react";
import type {
  ChannelStatus,
  ChannelType,
  ConversationStatus,
  UserStatus,
} from "@/lib/api";
import { cn } from "@/lib/cn";

// ---------- PageHeader ----------

export function PageHeader({
  title,
  description,
  extra,
}: {
  title: string;
  description?: string;
  extra?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="font-display text-2xl font-semibold text-oc-ink">
          {title}
        </h1>
        {description ? (
          <p className="mt-1 text-sm text-oc-slate">{description}</p>
        ) : null}
      </div>
      {extra ? <div className="flex items-center gap-2">{extra}</div> : null}
    </div>
  );
}

// ---------- Panel ----------

export function Panel({
  title,
  extra,
  children,
  className,
}: {
  title?: string;
  extra?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-xl border border-oc-border bg-oc-paper p-5",
        className,
      )}
    >
      {title ? (
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-oc-ink">
            {title}
          </h2>
          {extra}
        </div>
      ) : null}
      {children}
    </section>
  );
}

// ---------- Metric ----------

export function Metric({
  label,
  value,
  hint,
  loading,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  loading?: boolean;
}) {
  return (
    <div className="rounded-xl border border-oc-border bg-oc-paper p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-oc-slate">
        {label}
      </p>
      {loading ? (
        <Skeleton active paragraph={false} title={{ width: 80 }} className="mt-2" />
      ) : (
        <p className="mt-2 font-display text-3xl font-semibold text-oc-ink">
          {value}
        </p>
      )}
      {hint ? <p className="mt-1 text-xs text-oc-ash">{hint}</p> : null}
    </div>
  );
}

// ---------- StatusBadge ----------

const CONVERSATION_STATUS: Record<ConversationStatus, { color: string; label: string }> = {
  OPEN: { color: "processing", label: "Open" },
  PENDING: { color: "warning", label: "Pending" },
  RESOLVED: { color: "success", label: "Resolved" },
  SNOOZED: { color: "default", label: "Snoozed" },
};

const CHANNEL_STATUS: Record<ChannelStatus, { color: string; label: string }> = {
  PAIRING: { color: "warning", label: "Pairing" },
  CONNECTING: { color: "processing", label: "Connecting" },
  CONNECTED: { color: "success", label: "Connected" },
  DISCONNECTED: { color: "default", label: "Disconnected" },
  FAILED: { color: "error", label: "Failed" },
};

const AGENT_STATUS: Record<UserStatus, { color: string; label: string }> = {
  ONLINE: { color: "success", label: "Available" },
  BUSY: { color: "warning", label: "Busy" },
  OFFLINE: { color: "default", label: "Offline" },
  INACTIVE: { color: "error", label: "Inactive" },
};

export function StatusBadge({
  kind,
  status,
}: {
  kind: "conversation" | "channel" | "agent";
  status: string;
}) {
  const map =
    kind === "conversation"
      ? CONVERSATION_STATUS
      : kind === "channel"
        ? CHANNEL_STATUS
        : AGENT_STATUS;
  const entry = (map as Record<string, { color: string; label: string }>)[status];
  return <Tag color={entry?.color ?? "default"}>{entry?.label ?? status}</Tag>;
}

// ---------- ChannelIcon ----------

const CHANNEL_ICONS: Record<ChannelType, typeof MessageCircle> = {
  WHATSAPP: MessageCircle,
  EMAIL: Mail,
  INSTAGRAM: Camera,
  MESSENGER: Send,
  LIVECHAT: MessagesSquare,
  TELEGRAM: Phone,
};

export function ChannelIcon({
  type,
  size = 16,
  className,
}: {
  type: ChannelType;
  size?: number;
  className?: string;
}) {
  const Icon = CHANNEL_ICONS[type] ?? MessageCircle;
  const isWhatsApp = type === "WHATSAPP";
  return (
    <span
      className={cn(
        "inline-flex h-7 w-7 items-center justify-center rounded-full",
        isWhatsApp ? "bg-oc-wa/15 text-oc-wa-dark" : "bg-oc-soft text-oc-accent",
        className,
      )}
    >
      <Icon size={size} />
    </span>
  );
}

// ---------- ModulePlaceholder ----------

export function ModulePlaceholder({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Panel className="py-16 text-center">
      <h2 className="font-display text-lg font-semibold text-oc-ink">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-oc-slate">{description}</p>
    </Panel>
  );
}
