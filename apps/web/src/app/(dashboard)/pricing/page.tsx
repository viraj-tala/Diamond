import { Suspense } from "react";
import { PricingView } from "./pricing-view";

export default function PricingPage() {
  return (
    <Suspense>
      <PricingView />
    </Suspense>
  );
}
