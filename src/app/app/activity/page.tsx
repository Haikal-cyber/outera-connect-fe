"use client";

import { PageHeader, ModulePlaceholder } from "@/components/app-ui";

export default function ActivityPage() {
  return (
    <>
      <PageHeader title="Activity" description="Audit trail aktivitas workspace." />
      <ModulePlaceholder
        title="Activity Logs (Phase 2)"
        description="Log assignment, resolve, perubahan konfigurasi, dan koneksi channel — searchable dan filterable. Menunggu endpoint audit di backend."
      />
    </>
  );
}
