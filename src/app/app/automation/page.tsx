"use client";

import { PageHeader, ModulePlaceholder } from "@/components/app-ui";

export default function AutomationPage() {
  return (
    <>
      <PageHeader title="Automation" description="Quick replies dan aturan otomatisasi." />
      <ModulePlaceholder
        title="Automation (Phase 2)"
        description="Quick replies dengan variabel template, auto-assignment, dan visual rule builder (trigger → condition → action) akan dibangun di fase berikutnya."
      />
    </>
  );
}
