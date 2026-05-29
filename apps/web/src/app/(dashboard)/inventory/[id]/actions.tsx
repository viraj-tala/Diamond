"use client";

import { useState } from "react";
import { NumberInput } from "@/components/Form";
import {
  useRemoveListing,
  useUpdateInventoryStatus,
  useUpsertListing,
} from "@/features/inventory/queries";

export function ToggleListingForm({
  itemId,
  listed,
  listPrice,
}: {
  itemId: string;
  listed: boolean;
  listPrice: number;
}) {
  const [price, setPrice] = useState(String(listPrice));
  const upsert = useUpsertListing(itemId);
  const remove = useRemoveListing(itemId);
  const busy = upsert.isPending || remove.isPending;

  if (listed) {
    return (
      <div className="space-y-2">
        <p className="text-xs text-slate-500">Currently listed on the marketplace.</p>
        <button
          onClick={() => remove.mutate()}
          disabled={busy}
          className="btn-secondary w-full text-xs"
        >
          {busy ? "..." : "Remove from marketplace"}
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        upsert.mutate({ listPrice: parseFloat(price) });
      }}
      className="space-y-2 text-sm"
    >
      <NumberInput
        value={price}
        onChange={setPrice}
        step={1}
        min={0}
        placeholder="Asking price"
        required
        prefix="$"
      />
      <button className="btn-primary w-full text-xs" disabled={busy}>
        {busy ? "Publishing..." : "Publish listing"}
      </button>
    </form>
  );
}

export function MarkSoldForm({ itemId, sold }: { itemId: string; sold: boolean }) {
  const updateStatus = useUpdateInventoryStatus(itemId);

  if (sold) {
    return (
      <button
        onClick={() => updateStatus.mutate({ status: "IN_STOCK" })}
        disabled={updateStatus.isPending}
        className="btn-secondary w-full text-xs"
      >
        Mark as available
      </button>
    );
  }
  return (
    <button
      onClick={() => updateStatus.mutate({ status: "SOLD" })}
      disabled={updateStatus.isPending}
      className="btn-primary w-full text-xs"
    >
      {updateStatus.isPending ? "..." : "Mark as sold"}
    </button>
  );
}
