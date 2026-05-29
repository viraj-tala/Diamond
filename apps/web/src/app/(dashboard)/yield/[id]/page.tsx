import { RoughDetailView } from "./rough-detail-view";

export default function RoughDetailPage({ params }: { params: { id: string } }) {
  return <RoughDetailView id={params.id} />;
}
