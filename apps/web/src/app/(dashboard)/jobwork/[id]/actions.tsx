"use client";

import { useState } from "react";
import { NumberInput } from "@/components/Form";
import { useReturnOrder, useSetOrderPaid } from "@/features/jobwork/queries";
import { ApiError } from "@/lib/api-client";

interface Item {
  id: string;
  stoneId: string;
  qrCode: string;
  sentWeightCt: number;
}

export function ReturnOrderForm({ orderId, items }: { orderId: string; items: Item[] }) {
  const [returns, setReturns] = useState<Record<string, string>>(
    Object.fromEntries(items.map((i) => [i.id, String(i.sentWeightCt)])),
  );
  const [err, setErr] = useState<string | null>(null);
  const returnOrder = useReturnOrder(orderId);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    try {
      await returnOrder.mutateAsync({
        items: items.map((i) => ({
          id: i.id,
          stoneId: i.stoneId,
          returnWeightCt: parseFloat(returns[i.id] || "0"),
        })),
      });
    } catch (error) {
      setErr(error instanceof ApiError ? error.message : "Failed");
    }
  }

  return (
    <form onSubmit={submit} className="space-y-2 text-sm">
      <div className="space-y-1.5">
        {items.map((it) => (
          <div key={it.id} className="flex items-center gap-2">
            <span className="font-mono text-xs flex-1">{it.qrCode}</span>
            <span className="text-xs text-slate-400">/ {it.sentWeightCt.toFixed(2)}</span>
            <div className="w-24">
              <NumberInput
                value={returns[it.id] ?? ""}
                onChange={(v) => setReturns({ ...returns, [it.id]: v })}
                step={0.01}
                min={0}
                max={it.sentWeightCt}
                required
              />
            </div>
          </div>
        ))}
      </div>
      {err && <div className="text-xs text-red-600">{err}</div>}
      <button className="btn-primary w-full text-xs" disabled={returnOrder.isPending}>
        {returnOrder.isPending ? "Saving..." : "Mark returned"}
      </button>
    </form>
  );
}

export function MarkPaidButton({ orderId, paid }: { orderId: string; paid: boolean }) {
  const setPaid = useSetOrderPaid(orderId);
  return (
    <button
      onClick={() => setPaid.mutate({ paid: !paid })}
      disabled={setPaid.isPending}
      className={paid ? "btn-secondary w-full text-xs" : "btn-primary w-full text-xs"}
    >
      {setPaid.isPending ? "..." : paid ? "Mark unpaid" : "Mark paid"}
    </button>
  );
}
