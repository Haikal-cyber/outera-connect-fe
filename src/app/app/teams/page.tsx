"use client";

import { App, Dropdown, Select } from "antd";
import {
  Bell,
  Briefcase,
  Building2,
  Calculator,
  ChevronDown,
  Ellipsis,
  Headset,
  Plus,
  Search,
  Trash2,
  Truck,
  UserPlus,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  useAgents,
  useChannelAccounts,
  useCreateDepartment,
  useDeleteDepartment,
  useDepartmentMembers,
  useDepartmentMembership,
  useDepartments,
  useInviteAgent,
  useMe,
  useUpdateAgent,
  useUpdateDepartment,
} from "@/lib/hooks";
import type { Agent, Department, UserRole, UserStatus } from "@/lib/api";
import { cn } from "@/lib/cn";
import { agoShortFmt } from "@/lib/format";

// Pixel implementation of the Wonder "Teams Agents" artboard (men).

const INITIAL_ROWS = 7;

const ROLE_CHIP: Record<UserRole, { label: string; cls: string }> = {
  ADMIN: { label: "Admin", cls: "bg-oc-soft text-oc-accent" },
  SUPERVISOR: { label: "Supervisor", cls: "bg-oc-warning-bg text-oc-warning" },
  AGENT: { label: "Agen", cls: "bg-oc-canvas text-oc-slate" },
};

const STATUS_CHIP: Record<UserStatus, { label: string; cls: string; dot: string }> = {
  ONLINE: { label: "Tersedia", cls: "bg-oc-success-bg text-oc-success", dot: "bg-oc-success-dot" },
  BUSY: { label: "Sibuk", cls: "bg-oc-warning-bg text-oc-warning", dot: "bg-oc-warning-dot" },
  OFFLINE: { label: "Offline", cls: "bg-oc-canvas text-oc-slate", dot: "bg-oc-slate" },
  INACTIVE: { label: "Nonaktif", cls: "bg-oc-danger-bg text-oc-danger", dot: "bg-oc-danger-dot" },
};

const DEPT_ICONS: [RegExp, typeof Headset][] = [
  [/customer|support|cs|layanan/i, Headset],
  [/sales|penjualan|kemitraan/i, Briefcase],
  [/operas|fleet|armada|logistik/i, Truck],
  [/finan|finance|billing/i, Calculator],
];

function deptIcon(name: string) {
  return DEPT_ICONS.find(([re]) => re.test(name))?.[1] ?? Building2;
}

function initials(name: string) {
  return name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
}

const AV_STYLES = [
  "bg-oc-soft text-oc-accent",
  "bg-oc-canvas text-oc-slate",
  "bg-oc-success-bg text-oc-success",
];

function DeptCard({ dept, onManage }: { dept: Department; onManage: () => void }) {
  const { message, modal } = App.useApp();
  const deleteDept = useDeleteDepartment();
  const members = useDepartmentMembers(dept.id);
  const channels = useChannelAccounts();
  const Icon = deptIcon(dept.name);
  const sessions = (channels.data?.data ?? [])
    .filter((c) => c.department?.id === dept.id)
    .map((c) => c.sessionId);
  const memberList = members.data ?? [];
  return (
    <div className="flex flex-1 flex-col gap-3 rounded-2xl border border-oc-border bg-oc-paper p-4">
      <div className="flex w-full items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-oc-soft">
          <Icon size={15} className="text-oc-accent" />
        </span>
        <div className="flex flex-1 flex-col">
          <span className="text-[13px] font-semibold leading-tight text-oc-ink">
            {dept.name}
          </span>
          <span className="text-[10px] text-oc-slate">
            {dept._count?.members ?? memberList.length} agen
            {sessions.length > 0 && `  ·  ${sessions.join(" · ")}`}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              modal.confirm({
                title: `Hapus ${dept.name}?`,
                content:
                  "Keanggotaan agen dibubarkan; kanal dan riwayat percakapan tetap ada tanpa departemen.",
                okText: "Hapus",
                okButtonProps: { danger: true },
                cancelText: "Batal",
                onOk: () =>
                  deleteDept.mutateAsync(dept.id).then(
                    () => message.success("Departemen dihapus."),
                    (e) => message.error(e.message),
                  ),
              })
            }
            className="flex size-6 items-center justify-center rounded-md border border-oc-field text-oc-danger"
            aria-label={`Hapus ${dept.name}`}
          >
            <Trash2 size={12} />
          </button>
          <button
            type="button"
            onClick={onManage}
            className="text-[11px] font-medium text-oc-accent"
          >
            Kelola
          </button>
        </div>
      </div>
      <div className="flex w-full items-center">
        {memberList.slice(0, 3).map((m, i) => (
          <span
            key={m.id}
            className={cn(
              "flex size-6 items-center justify-center rounded-full border-2 border-white",
              AV_STYLES[i % AV_STYLES.length],
              i > 0 && "-ml-1.5",
            )}
          >
            <span className="text-[8px] font-semibold">{initials(m.name)}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function FieldLabel({ children }: { children: string }) {
  return <span className="text-xs font-semibold text-oc-ink">{children}</span>;
}

function TextInput({
  value,
  onChange,
  placeholder,
  mono,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  mono?: boolean;
}) {
  return (
    <div className="flex h-10 w-full items-center rounded-lg border border-oc-field bg-oc-paper px-3.5">
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(
          "w-full bg-transparent text-[13px] text-oc-ink outline-none placeholder:text-oc-ash",
          mono && "font-mono",
        )}
      />
    </div>
  );
}

function ModalShell({
  title,
  subtitle,
  onClose,
  children,
  footer,
  width = 480,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer: React.ReactNode;
  width?: number;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-oc-navy opacity-40" onClick={onClose} aria-hidden />
      <div
        className="relative flex flex-col rounded-2xl bg-oc-paper shadow-xl"
        style={{ width }}
      >
        <div className="flex w-full items-start justify-between px-6 pb-4 pt-5">
          <div className="flex flex-col gap-0.5">
            <span className="font-display text-base font-semibold tracking-[-0.2px] text-oc-ink">
              {title}
            </span>
            {subtitle && <span className="text-[11px] text-oc-slate">{subtitle}</span>}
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
          {children}
        </div>
        <div className="flex w-full items-center justify-end gap-2 border-t border-oc-border px-6 py-4">
          {footer}
        </div>
      </div>
    </div>
  );
}

function ModalButton({
  children,
  primary,
  disabled,
  onClick,
}: {
  children: React.ReactNode;
  primary?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex h-9 items-center gap-2 rounded-lg px-4 text-[13px] font-medium disabled:opacity-60",
        primary ? "bg-oc-accent text-white" : "border border-oc-field bg-oc-paper text-oc-ink",
      )}
    >
      {children}
    </button>
  );
}

function DeptModal({
  dept,
  agents,
  onClose,
}: {
  dept: Department;
  agents: Agent[];
  onClose: () => void;
}) {
  const { message } = App.useApp();
  const update = useUpdateDepartment(dept.id);
  const members = useDepartmentMembers(dept.id);
  const membership = useDepartmentMembership(dept.id);
  const [name, setName] = useState(dept.name);
  const [pick, setPick] = useState<string>();

  const memberIds = new Set((members.data ?? []).map((m) => m.id));
  const candidates = agents.filter((a) => !memberIds.has(a.id));

  return (
    <ModalShell
      title={`Kelola ${dept.name}`}
      subtitle={`${memberIds.size} agen terdaftar`}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Tutup</ModalButton>
          <ModalButton
            primary
            disabled={update.isPending || !name.trim()}
            onClick={() =>
              update.mutate(name.trim(), {
                onSuccess: () => {
                  message.success("Departemen diperbarui.");
                  onClose();
                },
                onError: (e) => message.error(e.message),
              })
            }
          >
            Simpan
          </ModalButton>
        </>
      }
    >
      <div className="flex w-full flex-col gap-1.5">
        <FieldLabel>Nama Departemen</FieldLabel>
        <TextInput value={name} onChange={setName} />
      </div>
      <div className="flex w-full flex-col gap-1.5">
        <FieldLabel>Anggota</FieldLabel>
        <div className="flex flex-col gap-1">
          {(members.data ?? []).map((m) => (
            <div
              key={m.id}
              className="flex items-center justify-between rounded-lg border border-oc-border px-3 py-2"
            >
              <span className="text-xs font-medium text-oc-ink">{m.name}</span>
              <button
                type="button"
                onClick={() =>
                  membership.mutate({ userId: m.id, add: false })
                }
                className="text-[11px] font-medium text-oc-danger"
              >
                Keluarkan
              </button>
            </div>
          ))}
          {members.data?.length === 0 && (
            <span className="py-2 text-[11px] text-oc-slate">Belum ada anggota.</span>
          )}
        </div>
        <div className="mt-1 flex items-center gap-2">
          <Select
            value={pick}
            onChange={setPick}
            placeholder="Tambah anggota…"
            options={candidates.map((a) => ({ value: a.id, label: a.name }))}
            className="!h-9 flex-1"
            suffix={<ChevronDown size={14} />}
          />
          <ModalButton
            disabled={!pick || membership.isPending}
            onClick={() => {
              if (!pick) return;
              membership.mutate(
                { userId: pick, add: true },
                {
                  onSuccess: () => setPick(undefined),
                  onError: (e) => message.error(e.message),
                },
              );
            }}
          >
            Tambah
          </ModalButton>
        </div>
      </div>
    </ModalShell>
  );
}

function InviteModal({
  departments,
  onClose,
}: {
  departments: Department[];
  onClose: () => void;
}) {
  const { message } = App.useApp();
  const invite = useInviteAgent();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("AGENT");
  const [deptIds, setDeptIds] = useState<string[]>([]);
  const [result, setResult] = useState<{ name: string; password: string } | null>(null);

  function submit() {
    if (!name.trim() || !email.includes("@")) {
      message.error("Nama dan email valid wajib diisi.");
      return;
    }
    invite.mutate(
      { name: name.trim(), email: email.trim(), role, departmentIds: deptIds },
      {
        onSuccess: (a) =>
          setResult({ name: a.name, password: a.temporaryPassword ?? "" }),
        onError: (e) => message.error(e.message),
      },
    );
  }

  if (result) {
    return (
      <ModalShell
        title="Agen diundang"
        subtitle="Bagikan kredensial sementara ini ke agen."
        onClose={onClose}
        footer={<ModalButton primary onClick={onClose}>Selesai</ModalButton>}
      >
        <div className="flex w-full flex-col gap-1.5">
          <FieldLabel>{result.name}</FieldLabel>
          <div className="flex h-10 w-full items-center rounded-lg border border-oc-field bg-oc-canvas px-3.5">
            <span className="font-mono text-[13px] text-oc-ink">{result.password || "—"}</span>
          </div>
          <span className="text-[10px] text-oc-slate">
            Password sementara hanya ditampilkan sekali.
          </span>
        </div>
      </ModalShell>
    );
  }

  return (
    <ModalShell
      title="Undang Agen"
      subtitle="Agen baru menerima kredensial sementara untuk login."
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Batal</ModalButton>
          <ModalButton primary disabled={invite.isPending} onClick={submit}>
            {invite.isPending ? "Mengundang…" : "Kirim Undangan"}
          </ModalButton>
        </>
      }
    >
      <div className="flex w-full flex-col gap-1.5">
        <FieldLabel>Nama</FieldLabel>
        <TextInput value={name} onChange={setName} placeholder="Nama lengkap" />
      </div>
      <div className="flex w-full flex-col gap-1.5">
        <FieldLabel>Email Kerja</FieldLabel>
        <TextInput value={email} onChange={setEmail} placeholder="nama@99delivery.id" />
      </div>
      <div className="flex w-full gap-3">
        <div className="flex flex-1 flex-col gap-1.5">
          <FieldLabel>Role</FieldLabel>
          <Select
            value={role}
            onChange={setRole}
            options={(
              [
                ["AGENT", "Agen"],
                ["SUPERVISOR", "Supervisor"],
                ["ADMIN", "Admin"],
              ] as [UserRole, string][]
            ).map(([value, label]) => ({ value, label }))}
            className="!h-10 w-full"
            suffix={<ChevronDown size={14} />}
          />
        </div>
        <div className="flex flex-1 flex-col gap-1.5">
          <FieldLabel>Departemen</FieldLabel>
          <Select
            mode="multiple"
            value={deptIds}
            onChange={setDeptIds}
            placeholder="Pilih"
            options={departments.map((d) => ({ value: d.id, label: d.name }))}
            className="!h-10 w-full"
            suffix={<ChevronDown size={14} />}
          />
        </div>
      </div>
    </ModalShell>
  );
}

function AgentEditModal({
  agent,
  departments,
  onClose,
}: {
  agent: Agent;
  departments: Department[];
  onClose: () => void;
}) {
  const { message } = App.useApp();
  const update = useUpdateAgent();
  const [role, setRole] = useState<UserRole>(agent.role);
  const [status, setStatus] = useState<UserStatus>(agent.status);
  const [maxConversations, setMaxConversations] = useState(String(agent.maxConversations));
  const [deptIds, setDeptIds] = useState<string[]>(
    (agent.departments ?? []).map((d) => d.id),
  );

  return (
    <ModalShell
      title={`Edit ${agent.name}`}
      subtitle={agent.email}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Batal</ModalButton>
          <ModalButton
            primary
            disabled={update.isPending}
            onClick={() =>
              update.mutate(
                {
                  id: agent.id,
                  role,
                  status,
                  maxConversations: Number(maxConversations) || agent.maxConversations,
                  departmentIds: deptIds,
                },
                {
                  onSuccess: () => {
                    message.success("Agen diperbarui.");
                    onClose();
                  },
                  onError: (e) => message.error(e.message),
                },
              )
            }
          >
            Simpan
          </ModalButton>
        </>
      }
    >
      <div className="flex w-full gap-3">
        <div className="flex flex-1 flex-col gap-1.5">
          <FieldLabel>Role</FieldLabel>
          <Select
            value={role}
            onChange={setRole}
            options={(
              [
                ["AGENT", "Agen"],
                ["SUPERVISOR", "Supervisor"],
                ["ADMIN", "Admin"],
              ] as [UserRole, string][]
            ).map(([value, label]) => ({ value, label }))}
            className="!h-10 w-full"
            suffix={<ChevronDown size={14} />}
          />
        </div>
        <div className="flex flex-1 flex-col gap-1.5">
          <FieldLabel>Status</FieldLabel>
          <Select
            value={status}
            onChange={setStatus}
            options={(
              [
                ["ONLINE", "Tersedia"],
                ["BUSY", "Sibuk"],
                ["OFFLINE", "Offline"],
                ["INACTIVE", "Nonaktif"],
              ] as [UserStatus, string][]
            ).map(([value, label]) => ({ value, label }))}
            className="!h-10 w-full"
            suffix={<ChevronDown size={14} />}
          />
        </div>
      </div>
      <div className="flex w-full flex-col gap-1.5">
        <FieldLabel>Maks. percakapan aktif</FieldLabel>
        <TextInput
          value={maxConversations}
          onChange={setMaxConversations}
          placeholder="8"
          mono
        />
      </div>
      <div className="flex w-full flex-col gap-1.5">
        <FieldLabel>Departemen</FieldLabel>
        <Select
          mode="multiple"
          value={deptIds}
          onChange={setDeptIds}
          options={departments.map((d) => ({ value: d.id, label: d.name }))}
          className="!h-10 w-full"
          suffix={<ChevronDown size={14} />}
        />
      </div>
    </ModalShell>
  );
}

export default function TeamsPage() {
  const router = useRouter();
  const { message } = App.useApp();
  const { data: me } = useMe();
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState<string | undefined>();
  const [showAll, setShowAll] = useState(false);
  const [deptModal, setDeptModal] = useState<Department | "new" | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [editAgent, setEditAgent] = useState<Agent | null>(null);
  const [newDeptName, setNewDeptName] = useState("");

  const agents = useAgents({
    search: search || undefined,
    departmentId: deptFilter,
    pageSize: 50,
  });
  const departments = useDepartments();
  const createDept = useCreateDepartment();

  const list = useMemo(() => agents.data?.data ?? [], [agents.data]);
  const visible = showAll ? list : list.slice(0, INITIAL_ROWS);
  const counts = useMemo(() => {
    const c = { online: 0, busy: 0, offline: 0, inactive: 0 };
    for (const a of list) {
      if (a.status === "ONLINE") c.online++;
      else if (a.status === "BUSY") c.busy++;
      else if (a.status === "INACTIVE") c.inactive++;
      else c.offline++;
    }
    return c;
  }, [list]);

  const canManage = me?.role === "ADMIN" || me?.role === "SUPERVISOR";
  const isAdmin = me?.role === "ADMIN";

  const updateAgent = useUpdateAgent();

  function agentMenu(a: Agent) {
    const inactive = a.status === "INACTIVE";
    return {
      items: [
        { key: "edit", label: "Edit agen" },
        ...(inactive
          ? [{ key: "activate", label: "Aktifkan agen" }]
          : [
              {
                key: "status-online",
                label: "Set Tersedia",
                disabled: a.status === "ONLINE",
              },
              {
                key: "status-offline",
                label: "Set Offline",
                disabled: a.status === "OFFLINE",
              },
              {
                key: "deactivate",
                label: "Nonaktifkan agen",
                danger: true,
                disabled: a.id === me?.id,
              },
            ]),
      ],
      onClick: ({ key }: { key: string }) => {
        if (key === "edit") setEditAgent(a);
        if (key === "status-online" || key === "status-offline") {
          updateAgent.mutate(
            { id: a.id, status: key === "status-online" ? "ONLINE" : "OFFLINE" },
            {
              onSuccess: () => message.success(`Status ${a.name} diperbarui.`),
              onError: (e) => message.error(e.message),
            },
          );
        }
        if (key === "deactivate" || key === "activate") {
          const toActive = key === "activate";
          updateAgent.mutate(
            { id: a.id, status: toActive ? "OFFLINE" : "INACTIVE" },
            {
              onSuccess: () =>
                message.success(
                  toActive ? `${a.name} diaktifkan.` : `${a.name} dinonaktifkan.`,
                ),
              onError: (e) => message.error(e.message),
            },
          );
        }
      },
    };
  }

  return (
    <div className="-m-6 flex flex-1 flex-col">
      <header className="flex h-fit w-full items-center justify-between gap-4 border-b border-oc-border bg-oc-paper px-6 py-3.5">
        <div className="flex h-fit flex-col gap-1">
          <h1 className="font-display text-[22px] font-semibold leading-tight tracking-[-0.3px] text-oc-ink">
            Tim &amp; Agen
          </h1>
          <p className="text-xs leading-normal text-oc-slate">
            Atur departemen, peran, dan ketersediaan agen
          </p>
        </div>
        <div className="flex h-fit shrink-0 items-center gap-2.5">
          <div className="flex h-9 w-[200px] items-center gap-2 rounded-lg border border-oc-field bg-oc-paper px-3">
            <Search size={14} className="shrink-0 text-oc-slate" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari agen…"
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
              onClick={() => {
                setNewDeptName("");
                setDeptModal("new");
              }}
              className="flex h-9 items-center gap-2 rounded-lg border border-oc-field bg-oc-paper px-3.5 text-[13px] font-medium text-oc-ink"
            >
              <Plus size={14} />
              Tambah Departemen
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="flex h-9 items-center gap-2 rounded-lg bg-oc-accent px-3.5 text-[13px] font-medium text-white"
            >
              <UserPlus size={14} />
              Undang Agen
            </button>
          )}
        </div>
      </header>

      <div className="flex w-full flex-1 flex-col gap-5 px-8 py-6">
        {/* Department cards */}
        <div className="flex w-full gap-4">
          {(departments.data?.data ?? []).map((d) => (
            <DeptCard key={d.id} dept={d} onManage={() => setDeptModal(d)} />
          ))}
        </div>

        {/* Agents table */}
        <div className="flex w-full flex-1 flex-col rounded-2xl border border-oc-border bg-oc-paper">
          <div className="flex w-full items-center justify-between px-5 py-4">
            <div className="flex h-fit items-center gap-2.5">
              <span className="text-[13px] font-semibold text-oc-ink">Agen</span>
              <span className="h-5 w-fit content-center rounded-full bg-oc-canvas px-2 font-mono text-[10px] text-oc-slate">
                {agents.data?.pagination.totalItems ?? list.length}
              </span>
            </div>
            <Select
              value={deptFilter}
              onChange={setDeptFilter}
              allowClear
              placeholder="Semua departemen"
              options={departments.data?.data.map((d) => ({ value: d.id, label: d.name }))}
              className="!h-8 min-w-[170px] text-xs"
              suffix={<ChevronDown size={14} />}
            />
          </div>

          <div className="flex w-full items-center gap-4 border-y border-oc-border bg-oc-canvas px-5 py-2.5">
            <span className="flex-[2.2_1_0%] text-[10px] font-semibold uppercase tracking-[1px] text-oc-slate">Agen</span>
            <span className="w-[130px] text-[10px] font-semibold uppercase tracking-[1px] text-oc-slate">Departemen</span>
            <span className="w-[90px] text-[10px] font-semibold uppercase tracking-[1px] text-oc-slate">Role</span>
            <span className="w-[104px] text-[10px] font-semibold uppercase tracking-[1px] text-oc-slate">Status</span>
            <span className="w-[110px] text-[10px] font-semibold uppercase tracking-[1px] text-oc-slate">Perc. Aktif</span>
            <span className="w-24 text-[10px] font-semibold uppercase tracking-[1px] text-oc-slate">Terakhir</span>
            <span className="w-[60px] text-right text-[10px] font-semibold uppercase tracking-[1px] text-oc-slate">Aksi</span>
          </div>

          {agents.isLoading && (
            <div className="px-5 py-10 text-center text-xs text-oc-slate">Memuat…</div>
          )}
          {!agents.isLoading && visible.length === 0 && (
            <div className="px-5 py-10 text-center text-xs text-oc-slate">
              Tidak ada agen yang cocok.
            </div>
          )}

          {visible.map((a) => {
            const role = ROLE_CHIP[a.role];
            const st = STATUS_CHIP[a.status];
            const active = a.activeConversations ?? 0;
            const max = a.maxConversations || 1;
            const pct = Math.min(100, Math.round((active / max) * 100));
            const full = active >= max;
            return (
              <div
                key={a.id}
                className="flex w-full items-center gap-4 border-b border-oc-border px-5 py-3.5"
              >
                <div className="flex flex-[2.2_1_0%] items-center gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-oc-soft">
                    <span className="text-[10px] font-semibold text-oc-accent">
                      {initials(a.name)}
                    </span>
                  </span>
                  <div className="flex h-fit flex-col">
                    <div className="flex h-fit items-center gap-1.5">
                      <span className="text-xs font-semibold leading-tight text-oc-ink">
                        {a.name}
                      </span>
                      {a.id === me?.id && (
                        <span className="h-4 w-fit content-center rounded-full bg-oc-soft px-1.5 text-[9px] font-medium text-oc-accent">
                          Anda
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-oc-slate">{a.email}</span>
                  </div>
                </div>
                <span className="w-[130px] text-[11px] text-oc-ink">
                  {(a.departments ?? []).map((d) => d.name).join(", ") || "—"}
                </span>
                <div className="flex w-[90px] items-center">
                  <span className={cn("h-6 w-fit content-center rounded-full px-2.5 text-[10px] font-medium", role.cls)}>
                    {role.label}
                  </span>
                </div>
                <div className="flex w-[104px] items-center">
                  <span className={cn("flex h-6 w-fit items-center gap-1.5 rounded-full px-2.5", st.cls)}>
                    <span className={cn("block size-1.5 rounded-full", st.dot)} />
                    <span className="text-[10px] font-medium">{st.label}</span>
                  </span>
                </div>
                <div className="flex w-[110px] items-center gap-2">
                  <div className="block h-1.5 w-14 min-w-0 overflow-clip rounded-full bg-oc-canvas">
                    <div
                      className={cn(
                        "block h-full rounded-full",
                        full ? "bg-oc-warning" : "bg-oc-accent",
                      )}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="font-mono text-[10px] text-oc-ink">
                    {active}/{a.maxConversations}
                  </span>
                </div>
                <span
                  suppressHydrationWarning
                  className="w-24 font-mono text-[10px] text-oc-slate"
                >
                  {a.status === "ONLINE" ? "Online" : agoShortFmt(a.lastSeenAt)}
                </span>
                <div className="flex w-[60px] items-center justify-end">
                  <Dropdown trigger={["click"]} menu={agentMenu(a)}>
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
            );
          })}

          <div className="mx-0 mb-0 mt-auto flex w-full items-center justify-between border-t border-oc-border px-5 py-3.5">
            <span className="text-[11px] text-oc-slate">
              Menampilkan {visible.length} dari {list.length} agen · {counts.online}{" "}
              tersedia, {counts.busy} sibuk, {counts.offline} offline
              {counts.inactive > 0 && `, ${counts.inactive} nonaktif`}
            </span>
            {!showAll && list.length > INITIAL_ROWS && (
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className="text-[11px] font-medium text-oc-accent"
              >
                Lihat semua
              </button>
            )}
          </div>
        </div>
      </div>

      {deptModal === "new" && (
        <ModalShell
          title="Tambah Departemen"
          subtitle="Departemen mengelompokkan agen dan antrian percakapan."
          onClose={() => setDeptModal(null)}
          footer={
            <>
              <ModalButton onClick={() => setDeptModal(null)}>Batal</ModalButton>
              <ModalButton
                primary
                disabled={createDept.isPending || !newDeptName.trim()}
                onClick={() =>
                  createDept.mutate(newDeptName.trim(), {
                    onSuccess: () => {
                      message.success("Departemen dibuat.");
                      setDeptModal(null);
                    },
                    onError: (e) => message.error(e.message),
                  })
                }
              >
                Buat Departemen
              </ModalButton>
            </>
          }
        >
          <div className="flex w-full flex-col gap-1.5">
            <FieldLabel>Nama Departemen</FieldLabel>
            <TextInput
              value={newDeptName}
              onChange={setNewDeptName}
              placeholder="mis. Customer Service"
            />
          </div>
        </ModalShell>
      )}

      {deptModal && deptModal !== "new" && (
        <DeptModal
          dept={deptModal}
          agents={list}
          onClose={() => setDeptModal(null)}
        />
      )}

      {inviteOpen && (
        <InviteModal
          departments={departments.data?.data ?? []}
          onClose={() => setInviteOpen(false)}
        />
      )}

      {editAgent && (
        <AgentEditModal
          agent={editAgent}
          departments={departments.data?.data ?? []}
          onClose={() => setEditAgent(null)}
        />
      )}
    </div>
  );
}
