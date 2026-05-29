import { like } from "drizzle-orm";
import { db, jobOrders } from "@/db";
import { PageHeader } from "@/components/PageHeader";
import { JobOrderForm } from "./order-form";

export const dynamic = "force-dynamic";

export default async function NewJobOrderPage() {
  const year = new Date().getFullYear();
  const prefix = `JOB-${year}-`;
  const existingCodes = await db
    .select({ code: jobOrders.orderCode })
    .from(jobOrders)
    .where(like(jobOrders.orderCode, `${prefix}%`));
  const maxSeq = existingCodes.reduce((max, row) => {
    const match = row.code.match(/(\d+)$/);
    return match ? Math.max(max, parseInt(match[1], 10)) : max;
  }, 0);
  const suggestedOrderCode = `${prefix}${String(maxSeq + 1).padStart(4, "0")}`;

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Send stones to a vendor"
        description="Outsource a cutting stage. The system records what you sent, what came back, the weight loss, and the payment owed."
      />
      <JobOrderForm suggestedOrderCode={suggestedOrderCode} />
    </div>
  );
}
