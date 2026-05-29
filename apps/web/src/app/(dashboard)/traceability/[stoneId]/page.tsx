import { TraceChainView } from "./trace-chain-view";

export default function StoneTracePage({ params }: { params: { stoneId: string } }) {
  return <TraceChainView stoneId={params.stoneId} />;
}
