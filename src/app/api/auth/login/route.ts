import { NextRequest, NextResponse } from "next/server";
import { ACCESS_COOKIE } from "@/lib/api";
import { backendFetch } from "@/lib/server/backend";

const TOKEN_MAX_AGE = 60 * 60 * 12; // 12h — align with backend JWT expiry.
const REMEMBER_MAX_AGE = 60 * 60 * 24 * 30; // 30d — "Ingat saya" checked.

export async function POST(req: NextRequest) {
  const { email, password, remember } = (await req
    .json()
    .catch(() => ({}))) as { email?: string; password?: string; remember?: boolean };

  const res = await backendFetch("/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const payload = await res.text();
  if (!res.ok) {
    return new NextResponse(payload, {
      status: res.status,
      headers: { "content-type": res.headers.get("content-type") ?? "application/json" },
    });
  }

  const { accessToken, user } = JSON.parse(payload) as {
    accessToken: string;
    user: unknown;
  };

  const out = NextResponse.json({ user });
  out.cookies.set(ACCESS_COOKIE, accessToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: remember ? REMEMBER_MAX_AGE : TOKEN_MAX_AGE,
  });
  return out;
}
