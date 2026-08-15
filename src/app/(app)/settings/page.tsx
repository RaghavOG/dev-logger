import { SettingsView } from "@/components/settings-view";

export const metadata = {
  title: "Settings & AI Quotas",
  description: "Integration status, personal AI token quotas, and API configuration.",
};

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-1 text-2xl font-semibold">Settings</h1>
      <p className="mb-6 text-sm text-muted">
        Integration status, configured LLM models, and data export.
      </p>
      <SettingsView />
    </div>
  );
}
