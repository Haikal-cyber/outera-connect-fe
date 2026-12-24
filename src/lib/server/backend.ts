import { cookies } from "next/headers";
import { ACCESS_COOKIE } from "../api";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:3001";

/**
 * Server-side fetch to the NestJS API (global prefix /api).
 * Attaches the access token from the httpOnly cookie as a Bearer header.
 * Never call this from client components — go through /api/backend/[...path].
 */
export async function backendFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const store = await cookies();
  const token = store.get(ACCESS_COOKIE)?.value;

  const headers = new Headers(init.headers);
  if (token) headers.set("authorization", `Bearer ${token}`);
  if (!headers.has("content-type") && init.body) {
    headers.set("content-type", "application/json");
  }

  return fetch(`${BACKEND_URL}/api${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });
}
