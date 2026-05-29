import { PageHeader } from "@/components/PageHeader";
import { QualityForm } from "./quality-form";

export default function NewQualityPage() {
  return (
    <div className="max-w-2xl">
      <PageHeader
        title="New quality inspection"
        description="Submit a stone for defect detection. The detector returns a 0–100 score, the defects it found, and one of three recommendations: PASS, REWORK, REJECT."
      />
      <QualityForm />
    </div>
  );
}
