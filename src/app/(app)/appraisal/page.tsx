import { AppraisalView } from "@/components/appraisal-view";

export const metadata = {
  title: "Appraisal & Promotion Packet Exporter",
  description: "1-Click quarterly and annual self-appraisal summary generator.",
};

export default function AppraisalPage() {
  return (
    <div className="mx-auto max-w-5xl w-full min-w-0">
      <AppraisalView />
    </div>
  );
}
