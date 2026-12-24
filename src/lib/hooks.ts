"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { api } from "./fetcher";
import { invalidateConversation, INBOX_POLL_MS, THREAD_POLL_MS, CHANNEL_POLL_MS } from "./realtime";
import type {
  Agent,
  AgentFilters,
  ChannelAccount,
  ChannelStatus,
  ConnectionLog,
  Contact,
  ContactFilters,
  Conversation,
  ConversationFilters,
  Department,
  Me,
  Message,
  Paginated,
  Tag,
  UserRole,
  UserStatus,
} from "./api";

function invalidate(qc: ReturnType<typeof useQueryClient>, ...keys: string[]) {
  for (const key of keys) qc.invalidateQueries({ queryKey: [key] });
}

// ---------- Auth / session ----------

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: () => api<Me>("/auth/me"),
    staleTime: 5 * 60_000,
  });
}

export function useUpdateMyStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (status: UserStatus) =>
      api<Agent>("/agents/me/status", {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => invalidate(qc, "me", "agents"),
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      fetch("/api/auth/logout", { method: "POST" }).then(() => undefined),
    onSuccess: () => {
      qc.clear();
      window.location.href = "/login";
    },
  });
}

// ---------- Conversations ----------

export function useConversations(filters: ConversationFilters = {}) {
  return useQuery({
    queryKey: ["conversations", filters],
    queryFn: () =>
      api<Paginated<Conversation>>("/conversations", { params: { ...filters } }),
    placeholderData: keepPreviousData,
    refetchInterval: INBOX_POLL_MS,
  });
}

export function useConversation(id: string | undefined) {
  return useQuery({
    queryKey: ["conversation", id],
    queryFn: () => api<Conversation>(`/conversations/${id}`),
    enabled: Boolean(id),
  });
}

export function useMessages(conversationId: string | undefined) {
  return useQuery({
    queryKey: ["messages", conversationId],
    queryFn: () =>
      api<Paginated<Message>>(`/conversations/${conversationId}/messages`),
    enabled: Boolean(conversationId),
    refetchInterval: THREAD_POLL_MS,
  });
}

export function useSendMessage(conversationId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { body: string; internal?: boolean }) =>
      api<Message>(`/conversations/${conversationId}/messages`, {
        method: "POST",
        body: JSON.stringify(input),
      }),
    onMutate: async (input) => {
      await qc.cancelQueries({ queryKey: ["messages", conversationId] });
      const previous = qc.getQueryData<Paginated<Message>>([
        "messages",
        conversationId,
      ]);
      const optimistic: Message = {
        id: `optimistic-${Date.now()}`,
        direction: input.internal ? "INTERNAL_NOTE" : "OUTBOUND",
        type: "TEXT",
        body: input.body,
        mediaUrl: null,
        status: "PENDING",
        senderId: null,
        createdAt: new Date().toISOString(),
      };
      qc.setQueryData<Paginated<Message>>(["messages", conversationId], (old) =>
        old
          ? { ...old, data: [...old.data, optimistic] }
          : {
              data: [optimistic],
              pagination: { page: 1, pageSize: 1, totalItems: 1, totalPages: 1 },
            },
      );
      return { previous };
    },
    onError: (_err, _input, ctx) => {
      if (ctx?.previous) {
        qc.setQueryData(["messages", conversationId], ctx.previous);
      }
    },
    onSettled: () => invalidateConversation(qc, conversationId),
  });
}

export function useAssignConversation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { conversationId: string; assigneeId: string | null }) =>
      api<Conversation>(`/conversations/${input.conversationId}/assign`, {
        method: "POST",
        body: JSON.stringify({ assigneeId: input.assigneeId }),
      }),
    onSuccess: (_data, input) => invalidateConversation(qc, input.conversationId),
  });
}

export function useResolveConversation(conversationId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api<Conversation>(`/conversations/${conversationId}/resolve`, {
        method: "POST",
      }),
    onSuccess: () => invalidateConversation(qc, conversationId),
  });
}

export function useReopenConversation(conversationId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api<Conversation>(`/conversations/${conversationId}/reopen`, {
        method: "POST",
      }),
    onSuccess: () => invalidateConversation(qc, conversationId),
  });
}

export function useMarkConversationRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (conversationId: string) =>
      api<Conversation>(`/conversations/${conversationId}/read`, {
        method: "POST",
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["conversations"] }),
  });
}

// ---------- Channel accounts ----------

export function useChannelAccounts() {
  return useQuery({
    queryKey: ["channel-accounts"],
    queryFn: () => api<Paginated<ChannelAccount>>("/channel-accounts"),
    refetchInterval: CHANNEL_POLL_MS,
  });
}

export function useChannelAccount(id: string | undefined) {
  return useQuery({
    queryKey: ["channel-account", id],
    queryFn: () => api<ChannelAccount>(`/channel-accounts/${id}`),
    enabled: Boolean(id),
    refetchInterval: CHANNEL_POLL_MS,
  });
}

export function useChannelLogs(id: string | undefined) {
  return useQuery({
    queryKey: ["channel-logs", id],
    queryFn: () => api<Paginated<ConnectionLog>>(`/channel-accounts/${id}/logs`),
    enabled: Boolean(id),
  });
}

export function useCreateWhatsAppAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; phone?: string; departmentId?: string }) =>
      api<ChannelAccount>("/channel-accounts/whatsapp", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    onSuccess: () => invalidate(qc, "channel-accounts"),
  });
}

export function useChannelPairing(id: string | undefined) {
  return useQuery({
    queryKey: ["channel-pairing", id],
    queryFn: () =>
      api<{ qr?: string; pairingCode?: string; status?: string }>(
        `/channel-accounts/${id}/pairing`,
      ),
    enabled: Boolean(id),
    refetchInterval: 5_000,
  });
}

export function useConfirmPairing(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api<ChannelAccount>(`/channel-accounts/${id}/confirm-pairing`, {
        method: "POST",
      }),
    onSuccess: () => invalidate(qc, "channel-accounts", "channel-account"),
  });
}

function useChannelAction(
  path: "disconnect" | "reconnect",
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      api<ChannelAccount>(`/channel-accounts/${id}/${path}`, { method: "POST" }),
    onSuccess: () => invalidate(qc, "channel-accounts", "channel-account"),
  });
}

export const useDisconnectChannel = () => useChannelAction("disconnect");
export const useReconnectChannel = () => useChannelAction("reconnect");

export function useUpdateChannelAccount(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (
      input: Partial<Pick<ChannelAccount, "name" | "departmentId" | "settings">>,
    ) =>
      api<ChannelAccount>(`/channel-accounts/${id}`, {
        method: "PATCH",
        body: JSON.stringify(input),
      }),
    onSuccess: () => invalidate(qc, "channel-accounts", "channel-account"),
  });
}

export function useDeleteChannelAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      api<void>(`/channel-accounts/${id}`, { method: "DELETE" }),
    onSuccess: () => invalidate(qc, "channel-accounts"),
  });
}

// One-shot provider status probe — GET /pairing also syncs the stored status.
export function useChannelStatusCheck(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api<{ status: ChannelStatus }>(`/channel-accounts/${id}/pairing`),
    onSuccess: () => invalidate(qc, "channel-accounts", "channel-account", "channel-logs"),
  });
}

// ---------- Contacts ----------

export function useContacts(filters: ContactFilters = {}) {
  return useQuery({
    queryKey: ["contacts", filters],
    queryFn: () => api<Paginated<Contact>>("/contacts", { params: { ...filters } }),
    placeholderData: keepPreviousData,
  });
}

export function useContact(id: string | undefined) {
  return useQuery({
    queryKey: ["contact", id],
    queryFn: () => api<Contact>(`/contacts/${id}`),
    enabled: Boolean(id),
  });
}

export function useCreateContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; phone: string; tagIds?: string[] }) =>
      api<Contact>("/contacts", { method: "POST", body: JSON.stringify(input) }),
    onSuccess: () => invalidate(qc, "contacts"),
  });
}

export function useUpdateContact(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<Pick<Contact, "name" | "phone">> & { tagIds?: string[] }) =>
      api<Contact>(`/contacts/${id}`, {
        method: "PATCH",
        body: JSON.stringify(input),
      }),
    onSuccess: () => invalidate(qc, "contacts", "contact", "conversations"),
  });
}

export function useSetContactBlocked() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; blocked: boolean }) =>
      api<Contact>(`/contacts/${input.id}/block`, {
        method: input.blocked ? "POST" : "DELETE",
      }),
    onSuccess: () => invalidate(qc, "contacts", "contact"),
  });
}

export function useDeleteContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      api<void>(`/contacts/${id}`, { method: "DELETE" }),
    onSuccess: () => invalidate(qc, "contacts"),
  });
}

// ---------- Teams ----------

export function useAgents(filters: AgentFilters = {}) {
  return useQuery({
    queryKey: ["agents", filters],
    queryFn: () => api<Paginated<Agent>>("/agents", { params: { ...filters } }),
    placeholderData: keepPreviousData,
  });
}

export function useInviteAgent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      name: string;
      email: string;
      role?: UserRole;
      password?: string;
      maxConversations?: number;
      departmentIds?: string[];
    }) =>
      api<Agent & { temporaryPassword?: string }>("/agents", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    onSuccess: () => invalidate(qc, "agents", "departments"),
  });
}

export function useUpdateAgent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (
      input: { id: string } & Partial<{
        name: string;
        role: UserRole;
        status: UserStatus;
        maxConversations: number;
        departmentIds: string[];
      }>,
    ) => {
      const { id, ...fields } = input;
      return api<Agent>(`/agents/${id}`, {
        method: "PATCH",
        body: JSON.stringify(fields),
      });
    },
    onSuccess: () => invalidate(qc, "agents", "departments"),
  });
}

export function useDepartments() {
  return useQuery({
    queryKey: ["departments"],
    queryFn: () => api<Paginated<Department>>("/departments"),
  });
}

export function useCreateDepartment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) =>
      api<Department>("/departments", { method: "POST", body: JSON.stringify({ name }) }),
    onSuccess: () => invalidate(qc, "departments"),
  });
}

export function useUpdateDepartment(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) =>
      api<Department>(`/departments/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ name }),
      }),
    onSuccess: () => invalidate(qc, "departments"),
  });
}

export function useDeleteDepartment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      api<void>(`/departments/${id}`, { method: "DELETE" }),
    onSuccess: () => invalidate(qc, "departments", "agents"),
  });
}

export function useDepartmentMembers(id: string | undefined) {
  return useQuery({
    queryKey: ["department-members", id],
    queryFn: () =>
      api<Agent[]>(`/departments/${id}/members`),
    enabled: Boolean(id),
  });
}

export function useDepartmentMembership(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { userId: string; add: boolean }) =>
      input.add
        ? api(`/departments/${id}/members`, {
            method: "POST",
            body: JSON.stringify({ userId: input.userId }),
          })
        : api(`/departments/${id}/members/${input.userId}`, { method: "DELETE" }),
    onSuccess: () =>
      invalidate(qc, "departments", "department-members", "agents"),
  });
}

// ---------- Tags ----------

export function useTags() {
  return useQuery({
    queryKey: ["tags"],
    queryFn: () => api<Tag[]>("/tags"),
  });
}
