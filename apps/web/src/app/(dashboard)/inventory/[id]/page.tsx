import { InventoryDetailView } from "./inventory-detail-view";

export default function InventoryDetailPage({ params }: { params: { id: string } }) {
  return <InventoryDetailView id={params.id} />;
}
