import { NextResponse } from "next/server";
import { ACCESS_COOKIE } from "@/lib/api";

export async function POST() {
  const res = new NextResponse(null, { status: 204 });
  res.cookies.set(ACCESS_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
