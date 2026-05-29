import { Suspense } from "react";
import { StonesView } from "./stones-view";

export default function ManufacturingPage() {
  return (
    <Suspense>
      <StonesView />
    </Suspense>
  );
}
