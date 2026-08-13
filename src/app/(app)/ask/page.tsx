import { AskView } from "@/components/ask-view";

export default function AskPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="mb-1 text-2xl font-semibold">Ask your work history</h1>
      <p className="mb-4 text-sm text-muted">
        Chat with your logs, notes, and imported stories. Conversations are
        saved so you can ask follow-ups later.
      </p>
      <AskView />
    </div>
  );
}
