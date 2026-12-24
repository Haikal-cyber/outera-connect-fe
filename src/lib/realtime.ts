import type { QueryClient } from "@tanstack/react-query";

// Interim realtime strategy: smart polling until the backend ships a
// WebSocket/SSE gateway. Poll only while the tab is visible
// (refetchIntervalInBackground stays false at call sites).
export const INBOX_POLL_MS = 15_000;
export const THREAD_POLL_MS = 8_000;
export const CHANNEL_POLL_MS = 20_000;

/**
 * Future: one WS/SSE connection mapping events to cache updates —
 *   message.created        → appendMessage + invalidate ["conversations"]
 *   conversation.assigned  → invalidate ["conversation", id] + ["conversations"]
 *   message.status         → patch message in ["messages", convId]
 *   channel.status         → invalidate ["channel-accounts"]
 * Prefer queryClient.setQueryData over invalidation for append-style events.
 */
export function invalidateConversation(qc: QueryClient, conversationId: string) {
  qc.invalidateQueries({ queryKey: ["conversations"] });
  qc.invalidateQueries({ queryKey: ["conversation", conversationId] });
  qc.invalidateQueries({ queryKey: ["messages", conversationId] });
}
