"use client";

import { API_PREFIX, type ApiErrorBody } from "./api";

export class ApiRequestError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

type Params = Record<string, string | number | boolean | undefined | null>;

function buildUrl(path: string, params?: Params): string {
  const url = `${API_PREFIX}${path}`;
  if (!params) return url;
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    qs.set(key, String(value));
  }
  const query = qs.toString();
  return query ? `${url}?${query}` : url;
}

async function parseError(res: Response): Promise<ApiRequestError> {
  let body: ApiErrorBody | null = null;
  try {
    body = (await res.json()) as ApiErrorBody;
  } catch {
    // non-JSON error body
  }
  const err = body?.error;
  return new ApiRequestError(
    res.status,
    err?.code ?? `HTTP_${res.status}`,
    err?.message ?? res.statusText ?? "Request failed",
    err?.details,
  );
}

/**
 * Client-side API entrypoint. All calls go through the BFF proxy which attaches
 * the httpOnly access-token cookie as a Bearer header server-side.
 * A 401 means the token expired (no refresh flow yet) — bounce to /login.
 */
export async function api<T>(
  path: string,
  init?: RequestInit & { params?: Params },
): Promise<T> {
  const { params, ...rest } = init ?? {};
  const res = await fetch(buildUrl(path, params), {
    ...rest,
    headers: { "content-type": "application/json", ...rest.headers },
    credentials: "same-origin",
  });

  if (res.status === 401) {
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
      window.location.href = "/login";
    }
    throw await parseError(res);
  }

  if (!res.ok) throw await parseError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
