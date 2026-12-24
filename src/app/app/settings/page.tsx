"use client";

import { PageHeader, ModulePlaceholder } from "@/components/app-ui";

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" description="Konfigurasi workspace, members, dan notifikasi." />
      <ModulePlaceholder
        title="Workspace Settings"
        description="Pengaturan workspace, members & roles, preferensi notifikasi, keamanan, dan subscription/billing (Phase 5)."
      />
    </>
  );
}
