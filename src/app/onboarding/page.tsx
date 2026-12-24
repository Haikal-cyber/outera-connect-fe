"use client";

import { Steps } from "antd";
import { useState } from "react";
import { ModulePlaceholder } from "@/components/app-ui";

// Wizard per PRD Flow 1: Create Organization → Configure Workspace →
// Connect WhatsApp → Invite Team Members.
export default function OnboardingPage() {
  const [step] = useState(0);

  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <p className="font-display text-lg font-semibold text-oc-navy">
        OUTERA <span className="text-oc-accent">CONNECT</span>
      </p>
      <Steps
        current={step}
        className="mt-8"
        items={[
          { title: "Organisasi" },
          { title: "Workspace" },
          { title: "Hubungkan WhatsApp" },
          { title: "Undang Tim" },
        ]}
      />
      <div className="mt-10">
        <ModulePlaceholder
          title="Setup organisasi"
          description="Wizard onboarding: buat organisasi, konfigurasi workspace, hubungkan akun WhatsApp pertama (WAHA), lalu undang anggota tim."
        />
      </div>
    </main>
  );
}
