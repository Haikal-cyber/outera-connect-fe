"use client";

import { PageHeader, ModulePlaceholder } from "@/components/app-ui";

export default function AnalyticsPage() {
  return (
    <>
      <PageHeader title="Analytics" description="Visibilitas performa komunikasi untuk manajemen." />
      <ModulePlaceholder
        title="Analytics (Phase 3)"
        description="Laporan percakapan, performa channel/team/agent, first response & resolution time. Menunggu endpoint analytics di backend."
      />
    </>
  );
}
