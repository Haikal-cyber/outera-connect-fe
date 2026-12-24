"use client";

import {
  App,
  Dropdown,
  Empty,
  Popover,
  Select,
  Spin,
} from "antd";
import {
  Check,
  CheckCheck,
  Ellipsis,
  Image as ImageIcon,
  PanelRightClose,
  Paperclip,
  Search,
  SendHorizontal,
  SlidersHorizontal,
  Smile,
  SquarePen,
  StickyNote,
  UserPlus,
  Zap,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import dayjs from "dayjs";
import { WhatsAppGlyph } from "@/components/brand";
import {
  useAgents,
  useAssignConversation,
  useChannelAccounts,
  useConversation,
  useConversations,
  useDepartments,
  useMarkConversationRead,
  useMe,
  useMessages,
  useReopenConversation,
  useResolveConversation,
  useSendMessage,
  useTags,
  useUpdateContact,
} from "@/lib/hooks";
import type { Conversation, ConversationStatus, ConversationTab, Message } from "@/lib/api";
import { cn } from "@/lib/cn";

// Wonder ref: "Unified Inbox" artboard (mon) — Conversation List | Thread | Customer Panel.

const STATUS_CHIP: Record<ConversationStatus, { label: string; cls: string }> = {
  OPEN: { label: "Terbuka", cls: "bg-oc-soft text-oc-accent" },
  PENDING: { label: "Pending", cls: "bg-oc-warning-bg text-oc-warning" },
  RESOLVED: { label: "Terselesaikan", cls: "bg-oc-success-bg text-oc-success" },
  SNOOZED: { label: "Ditunda", cls: "bg-oc-canvas text-oc-slate" },
};

const TABS: { key: ConversationTab; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "unassigned", label: "Belum Ditugaskan" },
  { key: "mine", label: "Saya" },
  { key: "mentions", label: "Sebutan" },
];

const QUICK_REPLIES = [
  "Halo kak, terima kasih sudah menghubungi 99Delivery. Ada yang bisa kami bantu?",
  "Baik kak, mohon ditunggu sebentar ya — sedang kami cek.",
  "Terima kasih kak, kendalanya sudah kami eskalasi ke tim terkait.",
];

const EMOJIS = ["😊", "🙏", "👍", "🎉", "✅", "📦", "🚚", "❤️"];

function initials(name: string | undefined): string {
  if (!name) return "?";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");
}

function firstName(name: string | undefined): string {
  return name?.split(" ")[0] ?? "";
}

/** List timestamp: HH:mm today, "Kemarin" yesterday, D/M/YY otherwise. */
function chatTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = dayjs(iso);
  if (d.isSame(dayjs(), "day")) return d.format("HH:mm");
  if (d.isSame(dayjs().subtract(1, "day"), "day")) return "Kemarin";
  return d.format("D/M/YY");
}

function dayLabel(iso: string): string {
  const d = dayjs(iso);
  if (d.isSame(dayjs(), "day")) return "Hari ini";
  if (d.isSame(dayjs().subtract(1, "day"), "day")) return "Kemarin";
  return d.format("D MMM YYYY");
}

export default function InboxPage() {
  return (
    <Suspense fallback={<Spin className="mt-24 block" />}>
      <Inbox />
    </Suspense>
  );
}

function Inbox() {
  const router = useRouter();
  const params = useSearchParams();
  const convId = params.get("conv") ?? undefined;
  const { message } = App.useApp();

  const { data: me } = useMe();
  const [tab, setTab] = useState<ConversationTab>(
    (params.get("tab") as ConversationTab) || "all",
  );
  const [search, setSearch] = useState(params.get("search") ?? "");
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [departmentId, setDepartmentId] = useState<string>();
  const [channelAccountId, setChannelAccountId] = useState<string>();
  const [panelOpen, setPanelOpen] = useState(true);
  const [noteMode, setNoteMode] = useState(false);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 350);
    return () => clearTimeout(t);
  }, [search]);

  const conversations = useConversations({
    tab,
    search: debouncedSearch || undefined,
    departmentId,
    channelAccountId,
  });
  const openCount = useConversations({ status: "OPEN", pageSize: 1 });
  const detail = useConversation(convId);
  const messages = useMessages(convId);
  const send = useSendMessage(convId ?? "");
  const assign = useAssignConversation();
  const resolve = useResolveConversation(convId ?? "");
  const reopen = useReopenConversation(convId ?? "");
  const markRead = useMarkConversationRead();

  const conv =
    conversations.data?.data.find((c) => c.id === convId) ?? detail.data;

  // Auto-select the first conversation so the thread column mirrors the design.
  useEffect(() => {
    if (convId || !conversations.data?.data.length) return;
    select(conversations.data.data[0].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [convId, conversations.data?.data]);

  function select(id: string) {
    const next = new URLSearchParams(params.toString());
    next.set("conv", id);
    router.replace(`/app/inbox?${next.toString()}`);
    markRead.mutate(id);
  }

  function submit() {
    const body = draft.trim();
    if (!body || !convId) return;
    setDraft("");
    send.mutate(
      { body, internal: noteMode },
      { onError: (e) => message.error(e.message) },
    );
  }

  return (
    <div className="-m-6 flex h-screen min-w-0">
      <ConversationList
        conversations={conversations.data?.data}
        loading={conversations.isLoading}
        openTotal={openCount.data?.pagination.totalItems}
        tab={tab}
        onTab={setTab}
        search={search}
        onSearch={setSearch}
        departmentId={departmentId}
        channelAccountId={channelAccountId}
        onDepartment={setDepartmentId}
        onChannel={setChannelAccountId}
        convId={convId}
        onSelect={select}
        onNewChat={() =>
          message.info("Percakapan baru dibuat otomatis saat pelanggan mengirim pesan")
        }
      />
      <ThreadColumn
        conv={conv}
        me={me}
        messages={messages.data?.data}
        messagesLoading={messages.isLoading}
        noteMode={noteMode}
        onNoteMode={setNoteMode}
        draft={draft}
        onDraft={setDraft}
        sending={send.isPending}
        onSubmit={submit}
        onEmoji={(e) => setDraft((d) => d + e)}
        onQuickReply={(t) => setDraft(t)}
        onAttach={() => message.info("Lampiran belum didukung oleh backend saat ini")}
        assign={assign}
        onResolve={() => resolve.mutate(undefined, { onError: (e) => message.error(e.message) })}
        onReopen={() => reopen.mutate(undefined, { onError: (e) => message.error(e.message) })}
        onMarkRead={() => conv && markRead.mutate(conv.id)}
        panelOpen={panelOpen}
        onShowPanel={() => setPanelOpen(true)}
      />
      {conv && panelOpen && (
        <CustomerPanel
          conv={conv}
          messages={messages.data?.data}
          onCollapse={() => setPanelOpen(false)}
        />
      )}
    </div>
  );
}

// ---------- Column 1 — Conversation List (330px) ----------

function ConversationList({
  conversations,
  loading,
  openTotal,
  tab,
  onTab,
  search,
  onSearch,
  departmentId,
  channelAccountId,
  onDepartment,
  onChannel,
  convId,
  onSelect,
  onNewChat,
}: {
  conversations?: Conversation[];
  loading: boolean;
  openTotal?: number;
  tab: ConversationTab;
  onTab: (t: ConversationTab) => void;
  search: string;
  onSearch: (v: string) => void;
  departmentId?: string;
  channelAccountId?: string;
  onDepartment: (v?: string) => void;
  onChannel: (v?: string) => void;
  convId?: string;
  onSelect: (id: string) => void;
  onNewChat: () => void;
}) {
  const departments = useDepartments();
  const channels = useChannelAccounts();
  const filtered = Boolean(departmentId || channelAccountId);

  return (
    <aside className="flex w-[330px] shrink-0 flex-col border-r border-oc-border bg-oc-paper">
      {/* List Header */}
      <div className="flex w-full items-center justify-between px-4 pt-4 pb-3">
        <div className="flex items-center gap-2">
          <span className="font-display text-lg font-semibold tracking-[-0.2px] text-oc-ink">
            Inbox
          </span>
          <span className="font-body text-xs text-oc-slate">
            {openTotal ?? "…"} terbuka
          </span>
        </div>
        <button
          type="button"
          aria-label="Percakapan baru"
          onClick={onNewChat}
          className="flex size-8 items-center justify-center rounded-lg border border-oc-field bg-oc-paper"
        >
          <SquarePen size={14} className="text-oc-ink" />
        </button>
      </div>

      {/* List Tabs */}
      <div className="flex w-full items-center gap-1 px-4 pb-3">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => onTab(t.key)}
            className={cn(
              "h-7 rounded-full px-3 font-body text-[11px] font-medium whitespace-nowrap",
              tab === t.key
                ? "bg-oc-ink text-white"
                : "bg-oc-canvas text-oc-slate",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* List Filters */}
      <div className="flex w-full items-center gap-2 px-4 pb-3">
        <div className="flex h-9 flex-1 items-center gap-2 rounded-lg border border-oc-field bg-oc-paper px-3">
          <Search size={14} className="shrink-0 text-oc-slate" />
          <input
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Cari percakapan…"
            className="w-full bg-transparent font-body text-xs text-oc-ink outline-none placeholder:text-oc-slate"
          />
        </div>
        <Popover
          trigger="click"
          placement="bottomRight"
          content={
            <div className="flex w-64 flex-col gap-3 p-1">
              <label className="flex flex-col gap-1 text-[11px] font-medium text-oc-slate">
                Departemen
                <Select
                  size="small"
                  allowClear
                  placeholder="Semua departemen"
                  value={departmentId}
                  onChange={(v) => onDepartment(v)}
                  options={departments.data?.data.map((d) => ({
                    value: d.id,
                    label: d.name,
                  }))}
                />
              </label>
              <label className="flex flex-col gap-1 text-[11px] font-medium text-oc-slate">
                Kanal
                <Select
                  size="small"
                  allowClear
                  placeholder="Semua kanal"
                  value={channelAccountId}
                  onChange={(v) => onChannel(v)}
                  options={channels.data?.data.map((c) => ({
                    value: c.id,
                    label: c.name,
                  }))}
                />
              </label>
            </div>
          }
        >
          <button
            type="button"
            aria-label="Filter"
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-lg border bg-oc-paper",
              filtered ? "border-oc-accent" : "border-oc-field",
            )}
          >
            <SlidersHorizontal
              size={14}
              className={filtered ? "text-oc-accent" : "text-oc-ink"}
            />
          </button>
        </Popover>
      </div>

      {/* Conversation Rows */}
      <div className="flex w-full flex-1 flex-col overflow-y-auto border-t border-oc-border">
        {conversations?.length ? (
          conversations.map((c) => <ChatRow key={c.id} c={c} active={c.id === convId} onSelect={onSelect} />)
        ) : (
          <div className="flex flex-1 items-center justify-center px-6 py-10">
            <span className="text-center font-body text-xs text-oc-ash">
              {loading ? "Memuat percakapan…" : "Tidak ada percakapan"}
            </span>
          </div>
        )}
      </div>
    </aside>
  );
}

function ChatRow({
  c,
  active,
  onSelect,
}: {
  c: Conversation;
  active: boolean;
  onSelect: (id: string) => void;
}) {
  const chip = STATUS_CHIP[c.status];
  return (
    <button
      type="button"
      onClick={() => onSelect(c.id)}
      className={cn(
        "flex w-full gap-3 border-b border-oc-border px-4 py-3 text-left",
        active && "bg-oc-soft",
      )}
    >
      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-oc-canvas">
        <span className="font-body text-xs font-semibold text-oc-accent">
          {initials(c.contact.name)}
        </span>
      </div>
      <div className="flex h-fit min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex w-full items-center gap-1.5">
          <span className="flex-1 truncate font-body text-[13px] leading-tight font-semibold text-oc-ink">
            {c.contact.name}
          </span>
          <WhatsAppGlyph className="h-3 w-auto shrink-0 text-oc-wa-dark" />
          <span className="shrink-0 font-mono text-[10px] text-oc-slate">
            {chatTime(c.lastMessageAt)}
          </span>
        </div>
        <div className="flex w-full items-center gap-2">
          <span className="min-w-0 flex-1 truncate font-body text-[11px] leading-snug text-oc-slate">
            {c.lastMessage?.body ?? "—"}
          </span>
          {c.unreadCount > 0 && (
            <span className="h-5 min-w-5 shrink-0 rounded-full bg-oc-accent px-1.5 text-center font-body text-[10px] leading-5 font-semibold text-white">
              {c.unreadCount}
            </span>
          )}
        </div>
        <div className="flex w-full flex-wrap items-center gap-1.5 pt-0.5">
          <span
            className={cn(
              "h-5 rounded-full px-2 font-body text-[10px] leading-5 font-medium",
              chip.cls,
            )}
          >
            {chip.label}
          </span>
          {c.assignee ? (
            <span className="font-body text-[10px] text-oc-ash">
              {firstName(c.assignee.name)}
            </span>
          ) : (
            <span className="font-body text-[10px] text-oc-warning">
              Belum ditugaskan
            </span>
          )}
          {c.channelAccount && (
            <span className="h-5 rounded-full bg-oc-wa-bg px-2 font-body text-[10px] leading-5 font-medium text-oc-wa-ink">
              {c.channelAccount.name}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

// ---------- Column 2 — Thread ----------

function ThreadColumn({
  conv,
  me,
  messages,
  messagesLoading,
  noteMode,
  onNoteMode,
  draft,
  onDraft,
  sending,
  onSubmit,
  onEmoji,
  onQuickReply,
  onAttach,
  assign,
  onResolve,
  onReopen,
  onMarkRead,
  panelOpen,
  onShowPanel,
}: {
  conv?: Conversation;
  me?: { id: string; name: string };
  messages?: Message[];
  messagesLoading: boolean;
  noteMode: boolean;
  onNoteMode: (v: boolean) => void;
  draft: string;
  onDraft: (v: string) => void;
  sending: boolean;
  onSubmit: () => void;
  onEmoji: (e: string) => void;
  onQuickReply: (t: string) => void;
  onAttach: () => void;
  assign: ReturnType<typeof useAssignConversation>;
  onResolve: () => void;
  onReopen: () => void;
  onMarkRead: () => void;
  panelOpen: boolean;
  onShowPanel: () => void;
}) {
  const { message } = App.useApp();
  const agents = useAgents();
  const timelineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = timelineRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [conv?.id, messages?.length]);

  if (!conv) {
    return (
      <section className="flex min-w-0 flex-1 flex-col bg-oc-canvas">
        <Empty
          description="Pilih percakapan untuk mulai membalas"
          className="m-auto"
        />
      </section>
    );
  }

  const chip = STATUS_CHIP[conv.status];
  const resolved = conv.status === "RESOLVED";

  return (
    <section className="flex min-w-0 flex-1 flex-col bg-oc-canvas">
      {/* Thread Header */}
      <header className="flex h-fit w-full items-center justify-between gap-3 border-b border-oc-border bg-oc-paper px-5 py-3.5">
        <div className="flex h-fit min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-oc-soft">
            <span className="font-body text-[13px] font-semibold text-oc-accent">
              {initials(conv.contact.name)}
            </span>
          </div>
          <div className="flex h-fit min-w-0 flex-col gap-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate font-body text-sm leading-tight font-semibold text-oc-ink">
                {conv.contact.name}
              </span>
              <span
                className={cn(
                  "h-5 shrink-0 rounded-full px-2 font-body text-[10px] leading-5 font-medium",
                  chip.cls,
                )}
              >
                {chip.label}
              </span>
              {conv.channelAccount && (
                <span className="h-5 shrink-0 rounded-full bg-oc-wa-bg px-2 font-body text-[10px] leading-5 font-medium text-oc-wa-ink">
                  {conv.channelAccount.name}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <WhatsAppGlyph className="h-3 w-auto shrink-0 text-oc-wa-dark" />
              <span className="font-body text-[11px] text-oc-slate">
                WhatsApp · {conv.contact.phone}
              </span>
            </div>
          </div>
        </div>
        <div className="flex h-fit shrink-0 items-center gap-2">
          <Dropdown
            trigger={["click"]}
            menu={{
              items: [
                ...(agents.data?.data.map((a) => ({
                  key: a.id,
                  label: `${a.name} (${a.status.toLowerCase()})`,
                })) ?? []),
                ...(conv.assignee
                  ? [{ type: "divider" as const }, { key: "__unassign", label: "Lepaskan penugasan" }]
                  : []),
              ],
              onClick: ({ key }) =>
                assign.mutate(
                  {
                    conversationId: conv.id,
                    assigneeId: key === "__unassign" ? null : key,
                  },
                  { onError: (e) => message.error(e.message) },
                ),
            }}
          >
            <button
              type="button"
              className="flex h-9 items-center gap-2 rounded-lg border border-oc-field bg-oc-paper px-3.5"
            >
              <UserPlus size={14} className="text-oc-ink" />
              <span className="font-body text-[13px] font-medium text-oc-ink">
                Tugaskan
              </span>
            </button>
          </Dropdown>
          <button
            type="button"
            onClick={resolved ? onReopen : onResolve}
            className="flex h-9 items-center gap-2 rounded-lg bg-oc-accent px-3.5"
          >
            <Check size={14} className="text-white" />
            <span className="font-body text-[13px] font-medium text-white">
              {resolved ? "Buka kembali" : "Selesaikan"}
            </span>
          </button>
          <Dropdown
            trigger={["click"]}
            menu={{
              items: [
                { key: "read", label: "Tandai sudah dibaca" },
                ...(resolved
                  ? [{ key: "reopen", label: "Buka kembali percakapan" }]
                  : []),
                ...(!panelOpen
                  ? [{ key: "panel", label: "Tampilkan detail pelanggan" }]
                  : []),
              ],
              onClick: ({ key }) => {
                if (key === "read") onMarkRead();
                if (key === "reopen") onReopen();
                if (key === "panel") onShowPanel();
              },
            }}
          >
            <button
              type="button"
              aria-label="Lainnya"
              className="flex size-9 items-center justify-center rounded-lg border border-oc-field bg-oc-paper"
            >
              <Ellipsis size={15} className="text-oc-ink" />
            </button>
          </Dropdown>
        </div>
      </header>

      {/* Message Timeline */}
      <div ref={timelineRef} className="flex w-full flex-1 flex-col gap-3 overflow-y-auto px-6 py-5">
        {messagesLoading && <Spin className="mx-auto py-8" />}
        {messages?.map((m, i) => {
          const prev = i > 0 ? messages[i - 1] : undefined;
          const showDivider = !prev || !dayjs(m.createdAt).isSame(dayjs(prev.createdAt), "day");
          return (
            <div key={m.id} className="contents">
              {showDivider && (
                <div className="flex w-full items-center gap-3">
                  <div className="h-px flex-1 bg-oc-border" />
                  <span className="font-body text-[10px] font-medium text-oc-slate">
                    {dayLabel(m.createdAt)}
                  </span>
                  <div className="h-px flex-1 bg-oc-border" />
                </div>
              )}
              <MessageBubble m={m} me={me} />
            </div>
          );
        })}
      </div>

      {/* Message Composer */}
      <footer className="flex h-fit w-full flex-col border-t border-oc-border bg-oc-paper px-4 pt-2.5 pb-3.5">
        <div className="flex w-full items-center gap-1.5 pb-2">
          <WhatsAppGlyph className="h-3 w-auto text-oc-wa-dark" />
          <span className="flex-1 font-body text-[10px] text-oc-slate">
            {conv.channelAccount
              ? `Mengirim via WhatsApp · ${conv.channelAccount.name}${conv.channelAccount.phone ? ` (${conv.channelAccount.phone})` : ""}`
              : "Kanal sudah dihapus — hanya catatan internal"}
          </span>
          <button
            type="button"
            onClick={() => onNoteMode(!noteMode)}
            className={cn(
              "font-body text-[10px] font-medium",
              noteMode ? "text-oc-warning underline" : "text-oc-warning",
            )}
          >
            Mode catatan{noteMode ? " aktif" : ""}
          </button>
        </div>
        <div className="flex w-full items-center gap-2">
          <button
            type="button"
            aria-label="Lampiran"
            onClick={onAttach}
            className="flex size-9 shrink-0 items-center justify-center rounded-lg"
          >
            <Paperclip size={16} className="text-oc-slate" />
          </button>
          <Dropdown
            trigger={["click"]}
            menu={{
              items: EMOJIS.map((e) => ({ key: e, label: e })),
              onClick: ({ key }) => onEmoji(key),
            }}
          >
            <button
              type="button"
              aria-label="Emoji"
              className="flex size-9 shrink-0 items-center justify-center rounded-lg"
            >
              <Smile size={16} className="text-oc-slate" />
            </button>
          </Dropdown>
          <Dropdown
            trigger={["click"]}
            menu={{
              items: QUICK_REPLIES.map((t, i) => ({
                key: String(i),
                label: <span className="text-xs">{t}</span>,
              })),
              onClick: ({ key }) => onQuickReply(QUICK_REPLIES[Number(key)]),
            }}
          >
            <button
              type="button"
              aria-label="Balasan cepat"
              className="flex size-9 shrink-0 items-center justify-center rounded-lg"
            >
              <Zap size={16} className="text-oc-slate" />
            </button>
          </Dropdown>
          <form
            className="contents"
            onSubmit={(e) => {
              e.preventDefault();
              onSubmit();
            }}
          >
            <div className="flex h-10 flex-1 items-center rounded-lg border border-oc-field bg-oc-paper px-3.5">
              <input
                value={draft}
                onChange={(e) => onDraft(e.target.value)}
                placeholder={
                  noteMode
                    ? "Tulis catatan internal…"
                    : `Tulis pesan ke ${firstName(conv.contact.name)}…`
                }
                className="w-full bg-transparent font-body text-[13px] text-oc-ink outline-none placeholder:text-oc-slate"
              />
            </div>
            <button
              type="submit"
              aria-label="Kirim"
              disabled={sending || !draft.trim()}
              className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-oc-accent disabled:opacity-60"
            >
              <SendHorizontal size={15} className="text-white" />
            </button>
          </form>
        </div>
      </footer>
    </section>
  );
}

function MessageBubble({ m, me }: { m: Message; me?: { id: string; name: string } }) {
  const time = dayjs(m.createdAt).format("HH:mm");

  if (m.direction === "INTERNAL_NOTE") {
    return (
      <div className="flex w-full">
        <div className="flex w-fit max-w-[62%] flex-col gap-1 rounded-tl-md rounded-tr-2xl rounded-br-2xl rounded-bl-2xl border-l-2 border-oc-warning-dot bg-oc-warning-bg px-3.5 py-2.5">
          <div className="flex items-center gap-1.5">
            <StickyNote size={12} className="text-oc-warning" />
            <span className="font-body text-[10px] font-semibold tracking-[1.1px] text-oc-warning uppercase">
              Catatan Internal · {firstName(m.sender?.name ?? me?.name)} · {time}
            </span>
          </div>
          <span className="font-body text-xs leading-snug text-oc-ink">
            {m.body}
          </span>
        </div>
      </div>
    );
  }

  if (m.direction === "OUTBOUND") {
    return (
      <div className="flex w-full justify-end">
        <div className="flex w-fit max-w-[62%] flex-col gap-1.5 rounded-tl-2xl rounded-tr-md rounded-br-2xl rounded-bl-2xl bg-oc-soft px-3.5 py-2.5">
          {m.mediaUrl && <Attachment m={m} />}
          {m.body && (
            <span className="font-body text-[13px] leading-snug text-oc-ink">
              {m.body}
            </span>
          )}
          <div className="flex items-center gap-1 self-end">
            <span className="font-body text-[10px] text-oc-slate">
              {firstName(m.sender?.name ?? me?.name)}
            </span>
            <span className="font-mono text-[10px] text-oc-slate">{time}</span>
            {m.status === "READ" ? (
              <CheckCheck size={13} className="text-oc-accent" />
            ) : m.status === "FAILED" ? (
              <Check size={13} className="text-oc-danger" />
            ) : (
              <Check size={13} className="text-oc-slate" />
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full">
      <div className="flex w-fit max-w-[62%] flex-col gap-1.5 rounded-tl-md rounded-tr-2xl rounded-br-2xl rounded-bl-2xl border border-oc-border bg-oc-paper px-3.5 py-2.5">
        {m.mediaUrl && <Attachment m={m} />}
        {m.body && (
          <span className="font-body text-[13px] leading-snug text-oc-ink">
            {m.body}
          </span>
        )}
        <span className="self-end font-mono text-[10px] text-oc-slate">
          {time}
        </span>
      </div>
    </div>
  );
}

function Attachment({ m }: { m: Message }) {
  const name = m.mediaUrl?.split("/").pop() ?? "lampiran";
  const inner = (
    <div className="flex w-[220px] flex-col gap-2">
      <div className="flex h-[110px] w-full items-center justify-center rounded-lg bg-oc-canvas">
        <ImageIcon size={20} className="text-oc-slate" />
      </div>
      <span className="font-mono text-[10px] text-oc-slate">{name}</span>
    </div>
  );
  return m.mediaUrl ? (
    <a href={m.mediaUrl} target="_blank" rel="noreferrer">
      {inner}
    </a>
  ) : (
    inner
  );
}

// ---------- Column 3 — Customer Panel (290px) ----------

function CustomerPanel({
  conv,
  messages,
  onCollapse,
}: {
  conv: Conversation;
  messages?: Message[];
  onCollapse: () => void;
}) {
  const { message } = App.useApp();
  const router = useRouter();
  const tags = useTags();
  const updateContact = useUpdateContact(conv.contact.id);
  const [tagOpen, setTagOpen] = useState(false);
  const [tagIds, setTagIds] = useState<string[]>(conv.contact.tags?.map((t) => t.id) ?? []);

  // Same-contact conversation history (backend search matches name or phone).
  const { data: history } = useConversations({ search: conv.contact.phone, pageSize: 10 });
  const note = [...(messages ?? [])].reverse().find((m) => m.direction === "INTERNAL_NOTE");

  const contactTags = conv.contact.tags ?? [];

  return (
    <aside className="flex w-[290px] shrink-0 flex-col border-l border-oc-border bg-oc-paper">
      {/* Panel Head */}
      <div className="flex w-full items-center justify-between border-b border-oc-border px-5 py-4">
        <span className="font-body text-[13px] font-semibold text-oc-ink">
          Detail Pelanggan
        </span>
        <button
          type="button"
          aria-label="Tutup panel"
          onClick={onCollapse}
          className="text-oc-slate"
        >
          <PanelRightClose size={15} />
        </button>
      </div>

      {/* Panel Body */}
      <div className="flex w-full flex-1 flex-col gap-5 overflow-y-auto px-5 py-4">
        {/* Profile Block */}
        <div className="flex w-full items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-oc-soft">
            <span className="font-body text-sm font-semibold text-oc-accent">
              {initials(conv.contact.name)}
            </span>
          </div>
          <div className="flex h-fit min-w-0 flex-col">
            <span className="truncate font-body text-sm leading-tight font-semibold text-oc-ink">
              {conv.contact.name}
            </span>
            <span className="font-mono text-[11px] text-oc-slate">
              {conv.contact.phone}
            </span>
            <span className="font-body text-[10px] text-oc-ash">
              Pelanggan sejak {dayjs(conv.contact.createdAt).format("MMM YYYY")}
            </span>
          </div>
        </div>

        {/* Tag Row */}
        <div className="flex w-full flex-wrap items-center gap-1.5">
          {contactTags.map((t) => (
            <span
              key={t.id}
              className="h-6 rounded-full bg-oc-soft px-2.5 font-body text-[10px] leading-6 font-medium text-oc-accent"
            >
              {t.name}
            </span>
          ))}
          <Popover
            open={tagOpen}
            onOpenChange={setTagOpen}
            trigger="click"
            placement="bottomLeft"
            content={
              <div className="flex w-60 flex-col gap-2 p-1">
                <Select
                  mode="multiple"
                  size="small"
                  value={tagIds}
                  onChange={setTagIds}
                  placeholder="Pilih tag"
                  options={tags.data?.map((t) => ({
                    value: t.id,
                    label: t.name,
                  }))}
                />
                <button
                  type="button"
                  onClick={() =>
                    updateContact.mutate(
                      { tagIds },
                      {
                        onSuccess: () => {
                          setTagOpen(false);
                          message.success("Tag diperbarui");
                        },
                        onError: (e) => message.error(e.message),
                      },
                    )
                  }
                  className="h-7 rounded-md bg-oc-accent font-body text-xs font-medium text-white"
                >
                  Simpan
                </button>
              </div>
            }
          >
            <button
              type="button"
              className="h-6 rounded-full border border-dashed border-oc-field px-2.5 font-body text-[10px] leading-6 text-oc-slate"
            >
              + Tag
            </button>
          </Popover>
        </div>

        {/* Informasi */}
        <div className="flex w-full flex-col gap-2.5 border-t border-oc-border pt-4">
          <span className="font-body text-[11px] font-semibold tracking-[1.32px] text-oc-slate uppercase">
            Informasi
          </span>
          <InfoRow label="Kanal">
            <WhatsAppGlyph className="h-3 w-auto text-oc-wa-dark" />
            <span className="font-body text-[11px] font-medium text-oc-ink">
              WhatsApp
            </span>
          </InfoRow>
          <InfoRow label="Departemen">
            <span className="font-body text-[11px] font-medium text-oc-ink">
              {conv.department?.name ?? "—"}
            </span>
          </InfoRow>
          <InfoRow label="Ditugaskan">
            {conv.assignee ? (
              <>
                <div className="flex size-5 items-center justify-center rounded-full bg-oc-navy">
                  <span className="font-body text-[8px] font-semibold text-white">
                    {initials(conv.assignee.name)}
                  </span>
                </div>
                <span className="font-body text-[11px] font-medium text-oc-ink">
                  {conv.assignee.name}
                </span>
              </>
            ) : (
              <span className="font-body text-[11px] font-medium text-oc-ink">—</span>
            )}
          </InfoRow>
          <InfoRow label="Email">
            <span className="font-body text-[11px] font-medium text-oc-ink">—</span>
          </InfoRow>
          <InfoRow label="Perusahaan">
            <span className="font-body text-[11px] font-medium text-oc-ink">—</span>
          </InfoRow>
        </div>

        {/* Riwayat Percakapan */}
        <div className="flex w-full flex-col gap-2 border-t border-oc-border pt-4">
          <span className="font-body text-[11px] font-semibold tracking-[1.32px] text-oc-slate uppercase">
            Riwayat Percakapan
          </span>
          {history?.data.length ? (
            history.data.map((h) => {
              const open = h.status === "OPEN" || h.status === "PENDING";
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => router.push(`/app/inbox?conv=${h.id}`)}
                  className="flex w-full items-center justify-between text-left"
                >
                  <span
                    className={cn(
                      "font-mono text-[11px]",
                      h.id === conv.id
                        ? "font-medium text-oc-accent"
                        : "text-oc-ink",
                    )}
                  >
                    #{h.id.slice(-4).toUpperCase()}
                  </span>
                  <span
                    className={cn(
                      "font-body text-[10px]",
                      open ? "font-medium text-oc-accent" : "text-oc-slate",
                    )}
                  >
                    {STATUS_CHIP[h.status].label}
                  </span>
                </button>
              );
            })
          ) : (
            <span className="font-body text-[11px] text-oc-ash">
              Tidak ada riwayat lain
            </span>
          )}
        </div>

        {/* Catatan */}
        <div className="flex w-full flex-col gap-1.5 border-t border-oc-border pt-4">
          <span className="font-body text-[11px] font-semibold tracking-[1.32px] text-oc-slate uppercase">
            Catatan
          </span>
          {note ? (
            <div className="flex w-full flex-col gap-1 rounded-lg bg-oc-canvas p-3">
              <span className="font-body text-[11px] leading-snug text-oc-ink">
                {note.body}
              </span>
              <span className="font-body text-[10px] text-oc-ash">
                {firstName(note.sender?.name)} · {dayjs(note.createdAt).format("D MMM YYYY")}
              </span>
            </div>
          ) : (
            <span className="font-body text-[11px] text-oc-ash">
              Belum ada catatan
            </span>
          )}
        </div>
      </div>

      {/* Panel Foot */}
      <div className="flex w-full items-center justify-center border-t border-oc-border py-3">
        <button
          type="button"
          onClick={() =>
            router.push(`/app/contacts?search=${encodeURIComponent(conv.contact.phone)}`)
          }
          className="font-body text-xs font-medium text-oc-accent"
        >
          Lihat profil lengkap
        </button>
      </div>
    </aside>
  );
}

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex w-full items-center">
      <span className="w-[86px] shrink-0 font-body text-[11px] text-oc-slate">
        {label}
      </span>
      <div className="flex items-center gap-1.5">{children}</div>
    </div>
  );
}
