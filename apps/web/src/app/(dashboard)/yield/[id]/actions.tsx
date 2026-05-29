"use client";

import { useSelectPlan } from "@/features/yield/queries";

export function SelectPlanButton({
  planId,
  roughId,
  selected,
}: {
  planId: string;
  roughId: string;
  selected: boolean;
}) {
  const selectPlan = useSelectPlan(roughId);

  if (selected) {
    return (
      <button disabled className="btn-secondary w-full text-xs">
        Selected plan
      </button>
    );
  }

  return (
    <button
      onClick={() => selectPlan.mutate(planId)}
      disabled={selectPlan.isPending}
      className="btn-primary w-full text-xs"
    >
      {selectPlan.isPending ? "..." : "Choose this plan"}
    </button>
  );
}
