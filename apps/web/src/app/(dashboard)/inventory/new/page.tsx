import { like } from "drizzle-orm";
import { db, inventoryItems } from "@/db";
import { PageHeader } from "@/components/PageHeader";
import { InventoryForm } from "./inventory-form";

export const dynamic = "force-dynamic";

export default async function NewInventoryPage() {
  const year = new Date().getFullYear();
  const prefix = `INV-${year}-`;
  const existing = await db
    .select({ sku: inventoryItems.sku })
    .from(inventoryItems)
    .where(like(inventoryItems.sku, `${prefix}%`));
  const maxSeq = existing.reduce((max, row) => {
    const match = row.sku.match(/(\d+)$/);
    return match ? Math.max(max, parseInt(match[1], 10)) : max;
  }, 0);
  const suggestedSku = `${prefix}${String(maxSeq + 1).padStart(4, "0")}`;

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Add polished item to inventory"
        description="Move a finished stone into stock so it can be priced, photographed, and listed for sale."
      />
      <InventoryForm suggestedSku={suggestedSku} />
    </div>
  );
}
