import { WorkerDetailView } from "./worker-detail-view";

export default function WorkerDetailPage({ params }: { params: { id: string } }) {
  return <WorkerDetailView id={params.id} />;
}
