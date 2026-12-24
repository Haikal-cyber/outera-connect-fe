// API constants + domain types. Mirrors backend/prisma/schema.prisma and the
// NestJS controllers under backend/src/modules.

export const API_PREFIX = "/api/backend";
export const ACCESS_COOKIE = "outera_at";

// ---------- Enums (UPPER_SNAKE, mirror Prisma) ----------

export type UserRole = "ADMIN" | "SUPERVISOR" | "AGENT";
export type UserStatus = "ONLINE" | "BUSY" | "OFFLINE" | "INACTIVE";

export type ChannelType =
  | "WHATSAPP"
  | "EMAIL"
  | "INSTAGRAM"
  | "MESSENGER"
  | "LIVECHAT"
  | "TELEGRAM";
export type ChannelProvider = "WAHA" | "WHATSAPP_CLOUD_API";
export type ChannelStatus =
  | "PAIRING"
  | "CONNECTING"
  | "CONNECTED"
  | "DISCONNECTED"
  | "FAILED";

export type ConversationStatus = "OPEN" | "PENDING" | "RESOLVED" | "SNOOZED";
export type ConversationTab = "all" | "mine" | "unassigned" | "mentions";

export type MessageDirection = "INBOUND" | "OUTBOUND" | "INTERNAL_NOTE";
export type MessageStatus = "PENDING" | "SENT" | "DELIVERED" | "READ" | "FAILED";
export type MessageType =
  | "TEXT"
  | "IMAGE"
  | "VIDEO"
  | "AUDIO"
  | "DOCUMENT"
  | "LOCATION"
  | "CONTACT"
  | "SYSTEM";

// ---------- Domain shapes ----------

export interface Organization {
  id: string;
  name: string;
  plan: string;
}

export interface Department {
  id: string;
  name: string;
  // present on GET /departments (Prisma include _count)
  _count?: { members: number; channelAccounts: number };
}

export interface Me {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  maxConversations: number;
  lastSeenAt: string | null;
  invitedAt: string | null;
  createdAt: string;
  organization: Organization;
  departments: Department[];
}

export interface Agent {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  maxConversations: number;
  lastSeenAt: string | null;
  invitedAt?: string | null;
  departments?: Department[];
  // serialized from workload groupBy (OPEN + PENDING assigned)
  activeConversations?: number;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
}

export interface Contact {
  id: string;
  name: string;
  phone: string;
  lastActiveAt: string | null;
  createdAt: string;
  tags?: Tag[];
  _count?: { conversations: number };
}

export interface ChannelSettings {
  autoReconnect?: boolean;
  markRead?: boolean;
  acceptCalls?: boolean;
}

export interface ChannelAccount {
  id: string;
  type: ChannelType;
  provider: ChannelProvider;
  sessionId: string;
  name: string;
  phone: string | null;
  status: ChannelStatus;
  settings: ChannelSettings | null;
  departmentId: string | null;
  department?: Department | null;
  lastConnectedAt: string | null;
  lastActivityAt: string | null;
  createdAt: string;
  // serialized by the backend from _count.conversations
  activeConversations?: number;
  // present on GET /channel-accounts/:id (latest 20)
  logs?: ConnectionLog[];
}

export interface ConnectionLog {
  id: string;
  status: ChannelStatus;
  message: string | null;
  createdAt: string;
}

export interface Conversation {
  id: string;
  status: ConversationStatus;
  unreadCount: number;
  lastMessageAt: string | null;
  assignedAt: string | null;
  resolvedAt: string | null;
  contact: Contact;
  channelAccount: ChannelAccount | null;
  department: Department | null;
  assignee: Pick<Agent, "id" | "name" | "status"> | null;
  lastMessage?: Pick<Message, "body" | "type" | "direction" | "createdAt"> | null;
  createdAt: string;
}

export interface Message {
  id: string;
  direction: MessageDirection;
  type: MessageType;
  body: string | null;
  mediaUrl: string | null;
  status: MessageStatus;
  senderId: string | null;
  sender?: Pick<Agent, "id" | "name"> | null;
  createdAt: string;
}

// ---------- API envelopes ----------

export interface Paginated<T> {
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

// ---------- Filters ----------

export interface ConversationFilters {
  tab?: ConversationTab;
  status?: ConversationStatus;
  departmentId?: string;
  channelAccountId?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface ContactFilters {
  search?: string;
  tagId?: string;
  blocked?: boolean;
  page?: number;
  pageSize?: number;
}

export interface AgentFilters {
  search?: string;
  departmentId?: string;
  role?: UserRole;
  status?: UserStatus;
  page?: number;
  pageSize?: number;
}
