import { JobDetailView } from "./job-detail-view";

export default function JobOrderDetailPage({ params }: { params: { id: string } }) {
  return <JobDetailView id={params.id} />;
}
