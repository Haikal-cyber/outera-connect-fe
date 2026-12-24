import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ACCESS_COOKIE } from "@/lib/api";
import AppShell from "./_components/app-shell";

export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const store = await cookies();
  if (!store.get(ACCESS_COOKIE)?.value) redirect("/login");

  return <AppShell>{children}</AppShell>;
}
