"use client";

import { App, Dropdown, Select, Spin } from "antd";
import {
  Bell,
  ChevronDown,
  Ellipsis,
  MessageSquare,
  Plus,
  Search,
  Upload,
  X,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useRef, useState } from "react";
import { WhatsAppGlyph } from "@/components/brand";
import {
  useContacts,
  useCreateContact,
  useDeleteContact,
  useSetContactBlocked,
  useTags,
} from "@/lib/hooks";
import type { Contact, Tag } from "@/lib/api";
import { cn } from "@/lib/cn";
import { agoShortFmt, phoneFmt } from "@/lib/format";

// Pixel implementation of the Wonder "Contacts" artboard (fee).

const PAGE_SIZE = 7;
const BLOCKED_TAG = "Terblokir";

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

function tagStyle(color: string) {
  return { backgroundColor: `${color}14`, color };
}

function TagChip({ tag }: { tag: Tag }) {
  return (
    <span
      className="h-6 w-fit content-center rounded-full px-2.5 text-[10px] font-medium"
      style={tagStyle(tag.color)}
    >
      {tag.name}
    </span>
  );
}

function TagFilterChip({
  tag,
  active,
  onClick,
}: {
  tag: { id?: string; name: string };
  active: boolean;
  onClick: () => void;
}) {
  const count = useContacts(tag.id ? { tagId: tag.id, pageSize: 1 } : { pageSize: 1 });
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex h-8 w-fit items-center gap-1.5 rounded-full px-3.5 text-xs",
        active
          ? "bg-oc-soft font-semibold text-oc-accent"
          : "border border-oc-field bg-oc-paper font-medium text-oc-slate",
      )}
    >
      <span>{tag.name}</span>
      <span className="font-mono text-[10px]">
        {count.data?.pagination.totalItems?.toLocaleString("id-ID") ?? "…"}
      </span>
    </button>
  );
}

function AddContactModal({
  tags,
  onClose,
}: {
  tags: Tag[];
  onClose: () => void;
}) {
  const { message } = App.useApp();
  const create = useCreateContact();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [tagIds, setTagIds] = useState<string[]>([]);

  function save() {
    if (!name.trim()) {
      message.error("Nama kontak wajib diisi");
      return;
    }
    const digits = phone.replace(/[^\d]/g, "");
    if (!digits) {
      message.error("Nomor WhatsApp wajib diisi");
      return;
    }
    create.mutate(
      { name: name.trim(), phone: `+62${digits.replace(/^0+/, "")}`, tagIds },
      {
        onSuccess: () => {
          message.success("Kontak ditambahkan.");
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
              Tambah Kontak
            </span>
            <span className="text-[11px] text-oc-slate">
              Kontak baru bisa langsung diajak percakapan.
            </span>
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
            <span className="text-xs font-semibold text-oc-ink">Nama Kontak</span>
            <div className="flex h-10 w-full items-center rounded-lg border border-oc-field bg-oc-paper px-3.5">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Budi Santoso"
                className="w-full bg-transparent text-[13px] text-oc-ink outline-none placeholder:text-oc-ash"
              />
            </div>
          </div>
          <div className="flex w-full flex-col gap-1.5">
            <span className="text-xs font-semibold text-oc-ink">Nomor WhatsApp</span>
            <div className="flex h-10 w-full items-center rounded-lg border border-oc-field bg-oc-paper">
              <span className="h-full content-center border-r border-oc-field px-3 font-mono text-[13px] text-oc-slate">
                +62
              </span>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="812-3344-5566"
                className="w-full bg-transparent px-3.5 font-mono text-[13px] text-oc-ink outline-none placeholder:text-oc-ash"
              />
            </div>
          </div>
          <div className="flex w-full flex-col gap-1.5">
            <span className="text-xs font-semibold text-oc-ink">Tag</span>
            <Select
              mode="multiple"
              value={tagIds}
              onChange={setTagIds}
              placeholder="Pilih tag"
              options={tags.map((t) => ({ value: t.id, label: t.name }))}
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
            disabled={create.isPending}
            className="flex h-9 items-center gap-2 rounded-lg bg-oc-accent px-4 text-[13px] font-medium text-white disabled:opacity-60"
          >
            {create.isPending ? "Menyimpan…" : "Simpan Kontak"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Pager({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (p: number) => void;
}) {
  const pages = useMemo(() => {
    if (totalPages <= 4) return Array.from({ length: totalPages }, (_, i) => i + 1);
    return [1, 2, 3, "…", totalPages] as (number | string)[];
  }, [totalPages]);
  return (
    <div className="flex h-fit items-center gap-1.5">
      {pages.map((p, i) =>
        p === "…" ? (
          <span key={`dots-${i}`} className="px-1 text-[11px] text-oc-ash">
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => onChange(Number(p))}
            className={cn(
              "h-7 min-w-7 content-center rounded-md px-2.5 text-center text-[11px] font-medium",
              p === page ? "bg-oc-accent text-white" : "border border-oc-field text-oc-ink",
            )}
          >
            {p}
          </button>
        ),
      )}
    </div>
  );
}

function ContactsInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { message, modal } = App.useApp();
  const fileInput = useRef<HTMLInputElement>(null);

  const [search, setSearch] = useState(params.get("search") ?? "");
  const [tagFilter, setTagFilter] = useState<string | undefined>();
  const [sort, setSort] = useState("lastActive");
  const [page, setPage] = useState(1);
  const [addOpen, setAddOpen] = useState(false);

  const tags = useTags();
  const contacts = useContacts({
    search: search || undefined,
    tagId: tagFilter,
    page,
    pageSize: PAGE_SIZE,
  });
  const setBlocked = useSetContactBlocked();
  const remove = useDeleteContact();

  const list = contacts.data?.data ?? [];
  const total = contacts.data?.pagination.totalItems ?? 0;
  const totalPages = contacts.data?.pagination.totalPages ?? 1;

  function isBlocked(c: Contact) {
    return c.tags?.some((t) => t.name === BLOCKED_TAG);
  }

  function doBlock(c: Contact, blocked: boolean) {
    setBlocked.mutate(
      { id: c.id, blocked },
      {
        onSuccess: () =>
          message.success(blocked ? `${c.name} diblokir.` : `${c.name} dibuka blokirnya.`),
        onError: (e) => message.error(e.message),
      },
    );
  }

  function doDelete(c: Contact) {
    modal.confirm({
      title: `Hapus ${c.name}?`,
      content: "Riwayat percakapan tetap tersimpan di sistem.",
      okText: "Hapus",
      okButtonProps: { danger: true },
      cancelText: "Batal",
      onOk: () =>
        remove.mutateAsync(c.id).then(
          () => message.success("Kontak dihapus."),
          (e) => message.error(e.message),
        ),
    });
  }

  function exportCsv() {
    if (!list.length) {
      message.info("Tidak ada kontak untuk diekspor.");
      return;
    }
    const rows = [
      "name,phone,tags,last_active_at,conversations",
      ...list.map((c) =>
        [
          `"${c.name.replace(/"/g, '""')}"`,
          c.phone,
          `"${(c.tags ?? []).map((t) => t.name).join(";")}"`,
          c.lastActiveAt ?? "",
          c._count?.conversations ?? 0,
        ].join(","),
      ),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([rows], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "kontak.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function importCsv(file: File) {
    const reader = new FileReader();
    reader.onload = async () => {
      const lines = String(reader.result)
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .filter((l) => !/^name[,;]/i.test(l));
      let ok = 0;
      let failed = 0;
      for (const line of lines) {
        const [name, phone] = line.split(/[,;]/).map((s) => s.trim());
        if (!name || !phone) {
          failed++;
          continue;
        }
        try {
          const res = await fetch("/api/backend/contacts", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ name, phone }),
          });
          if (res.ok) ok++;
          else failed++;
        } catch {
          failed++;
        }
      }
      contacts.refetch();
      if (failed) message.warning(`${ok} kontak diimpor, ${failed} gagal.`);
      else message.success(`${ok} kontak diimpor.`);
    };
    reader.readAsText(file);
  }

  return (
    <div className="-m-6 flex flex-1 flex-col">
      <header className="flex h-fit w-full items-center justify-between gap-4 border-b border-oc-border bg-oc-paper px-6 py-3.5">
        <div className="flex h-fit flex-col gap-1">
          <h1 className="font-display text-[22px] font-semibold leading-tight tracking-[-0.3px] text-oc-ink">
            Kontak
          </h1>
          <p className="text-xs leading-normal text-oc-slate">
            Kelola semua kontak pelanggan dari semua kanal
          </p>
        </div>
        <div className="flex h-fit shrink-0 items-center gap-2.5">
          <div className="flex h-9 w-[200px] items-center gap-2 rounded-lg border border-oc-field bg-oc-paper px-3">
            <Search size={14} className="shrink-0 text-oc-slate" />
            <input
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Cari kontak…"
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
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className="flex h-9 items-center gap-2 rounded-lg border border-oc-field bg-oc-paper px-3.5 text-[13px] font-medium text-oc-ink"
          >
            <Upload size={14} />
            Impor CSV
          </button>
          <input
            ref={fileInput}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) importCsv(f);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="flex h-9 items-center gap-2 rounded-lg bg-oc-accent px-3.5 text-[13px] font-medium text-white"
          >
            <Plus size={14} />
            Tambah Kontak
          </button>
        </div>
      </header>

      <div className="flex w-full flex-1 flex-col gap-5 px-8 py-6">
        {/* Filter row */}
        <div className="flex w-full items-center gap-3">
          <div className="flex h-fit items-center gap-2">
            <TagFilterChip
              tag={{ name: "Semua" }}
              active={!tagFilter}
              onClick={() => {
                setTagFilter(undefined);
                setPage(1);
              }}
            />
            {(tags.data ?? []).map((t) => (
              <TagFilterChip
                key={t.id}
                tag={t}
                active={tagFilter === t.id}
                onClick={() => {
                  setTagFilter(tagFilter === t.id ? undefined : t.id);
                  setPage(1);
                }}
              />
            ))}
          </div>
          <div className="flex-1" />
          <Select
            value={sort}
            onChange={setSort}
            options={[{ value: "lastActive", label: "Terakhir aktif" }]}
            className="!h-9"
            suffix={<ChevronDown size={14} />}
          />
        </div>

        {/* Table card */}
        <div className="flex w-full flex-1 flex-col rounded-2xl border border-oc-border bg-oc-paper">
          <div className="flex w-full items-center justify-between px-5 py-4">
            <div className="flex h-fit items-center gap-2.5">
              <span className="text-[13px] font-semibold text-oc-ink">Daftar Kontak</span>
              <span className="h-5 w-fit content-center rounded-full bg-oc-canvas px-2 font-mono text-[10px] text-oc-slate">
                {total.toLocaleString("id-ID")}
              </span>
            </div>
            <button
              type="button"
              onClick={exportCsv}
              className="text-[11px] font-medium text-oc-accent"
            >
              Ekspor CSV
            </button>
          </div>

          <div className="flex w-full items-center gap-4 border-y border-oc-border bg-oc-canvas px-5 py-2.5">
            <span className="flex-[2.2_1_0%] text-[10px] font-semibold uppercase tracking-[1px] text-oc-slate">
              Kontak
            </span>
            <span className="w-[140px] text-[10px] font-semibold uppercase tracking-[1px] text-oc-slate">
              Tag
            </span>
            <span className="w-24 text-[10px] font-semibold uppercase tracking-[1px] text-oc-slate">
              Kanal
            </span>
            <span className="w-[100px] text-[10px] font-semibold uppercase tracking-[1px] text-oc-slate">
              Terakhir Aktif
            </span>
            <span className="w-[70px] text-right text-[10px] font-semibold uppercase tracking-[1px] text-oc-slate">
              Perc.
            </span>
            <span className="w-[72px] text-right text-[10px] font-semibold uppercase tracking-[1px] text-oc-slate">
              Aksi
            </span>
          </div>

          {contacts.isLoading && (
            <div className="px-5 py-10 text-center text-xs text-oc-slate">Memuat…</div>
          )}
          {!contacts.isLoading && list.length === 0 && (
            <div className="px-5 py-10 text-center text-xs text-oc-slate">
              Tidak ada kontak yang cocok.
            </div>
          )}

          {list.map((c) => (
            <div
              key={c.id}
              className="flex w-full items-center gap-4 border-b border-oc-border px-5 py-3.5"
            >
              <div className="flex flex-[2.2_1_0%] items-center gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-oc-soft">
                  <span className="text-[10px] font-semibold text-oc-accent">
                    {initials(c.name)}
                  </span>
                </span>
                <div className="flex h-fit flex-col">
                  <span className="text-xs font-semibold leading-tight text-oc-ink">
                    {c.name}
                  </span>
                  <span className="font-mono text-[10px] text-oc-slate">
                    {phoneFmt(c.phone)}
                  </span>
                </div>
              </div>
              <div className="flex w-[140px] flex-wrap items-center gap-1.5">
                {(c.tags ?? []).map((t) => (
                  <TagChip key={t.id} tag={t} />
                ))}
              </div>
              <div className="flex w-24 items-center gap-1.5">
                <WhatsAppGlyph className="size-3.5 shrink-0 text-oc-wa-dark" />
                <span className="text-[11px] text-oc-ink">WhatsApp</span>
              </div>
              <span
                suppressHydrationWarning
                className="w-[100px] font-mono text-[10px] text-oc-slate"
              >
                {agoShortFmt(c.lastActiveAt)}
              </span>
              <span className="w-[70px] text-right font-mono text-xs text-oc-ink">
                {c._count?.conversations ?? 0}
              </span>
              <div className="flex w-[72px] items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    router.push(`/app/inbox?search=${encodeURIComponent(c.phone)}`)
                  }
                  className="flex size-7 items-center justify-center rounded-md border border-oc-field"
                  aria-label={`Buka percakapan ${c.name}`}
                >
                  <MessageSquare size={13} className="text-oc-ink" />
                </button>
                <Dropdown
                  trigger={["click"]}
                  menu={{
                    items: [
                      {
                        key: "block",
                        label: isBlocked(c) ? "Buka blokir" : "Blokir kontak",
                      },
                      { key: "delete", label: "Hapus kontak", danger: true },
                    ],
                    onClick: ({ key }) => {
                      if (key === "block") doBlock(c, !isBlocked(c));
                      if (key === "delete") doDelete(c);
                    },
                  }}
                >
                  <button
                    type="button"
                    className="flex size-7 items-center justify-center rounded-md border border-oc-field"
                    aria-label="Aksi lainnya"
                  >
                    <Ellipsis size={13} className="text-oc-ink" />
                  </button>
                </Dropdown>
              </div>
            </div>
          ))}

          <div className="mx-0 mb-0 mt-auto flex w-full items-center justify-between border-t border-oc-border px-5 py-3.5">
            <span className="text-[11px] text-oc-slate">
              Menampilkan {list.length} dari {total.toLocaleString("id-ID")} kontak
            </span>
            <Pager page={page} totalPages={Math.max(totalPages, 1)} onChange={setPage} />
          </div>
        </div>
      </div>

      {addOpen && (
        <AddContactModal tags={tags.data ?? []} onClose={() => setAddOpen(false)} />
      )}
    </div>
  );
}

export default function ContactsPage() {
  return (
    <Suspense fallback={<Spin className="mt-24 block" />}>
      <ContactsInner />
    </Suspense>
  );
}
