"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import { ShieldCheck, ShieldAlert } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/Badge";
import { formatDateTime } from "@/lib/utils";
import { useTraceChain } from "@/features/traceability/queries";
import { ApiError } from "@/lib/api-client";

export function TraceChainView({ stoneId }: { stoneId: string }) {
  const { data, isLoading, isError, error } = useTraceChain(stoneId);

  if (isLoading) {
    return <div className="card p-6 text-sm text-slate-500">Loading chain…</div>;
  }
  if (isError) {
    if (error instanceof ApiError && error.status === 404) notFound();
    return (
      <div className="card p-6 text-sm text-red-600">
        Could not load chain: {error instanceof Error ? error.message : "Unknown error"}
      </div>
    );
  }
  if (!data) return null;

  const { allValid, events } = data;
  const validCount = events.filter((v) => v.valid).length;

  return (
    <div>
      <PageHeader
        title={`Chain · ${data.qrCode}`}
        description={data.roughCode ? `Originated from rough ${data.roughCode}` : "Standalone stone"}
        action={
          <Link href="/traceability" className="btn-secondary text-sm">
            ← All chains
          </Link>
        }
      />

      <div
        className={`card p-5 mb-6 ${allValid ? "bg-gradient-to-br from-emerald-50 to-emerald-100" : "bg-gradient-to-br from-red-50 to-red-100"}`}
      >
        <div className="flex items-center gap-3">
          {allValid ? (
            <ShieldCheck className="w-8 h-8 text-emerald-600" />
          ) : (
            <ShieldAlert className="w-8 h-8 text-red-600" />
          )}
          <div>
            <div className={`font-semibold ${allValid ? "text-emerald-900" : "text-red-900"}`}>
              {allValid ? "Chain integrity verified" : "Chain integrity broken"}
            </div>
            <div className="text-xs text-slate-700 mt-0.5">
              {events.length} events · {validCount} match expected hash
            </div>
          </div>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="font-semibold mb-4">Audit chain</h2>
        {events.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">No events recorded.</p>
        ) : (
          <ol className="space-y-3">
            {events.map((ev, idx) => (
              <li key={ev.id} className="border border-slate-200 rounded-lg p-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-iris-100 text-iris-700 font-mono text-xs flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <Badge tone="brand">{ev.eventType}</Badge>
                    <span className="text-sm">by {ev.actor}</span>
                    {ev.location && <span className="text-xs text-slate-500">· {ev.location}</span>}
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone={ev.valid ? "green" : "red"}>{ev.valid ? "Valid" : "Tampered"}</Badge>
                    <span className="text-xs text-slate-500">{formatDateTime(ev.recordedAt)}</span>
                  </div>
                </div>
                <div className="mt-2 text-xs font-mono text-slate-500 break-all">
                  <div>prev: {ev.prevHash ?? "GENESIS"}</div>
                  <div>hash: {ev.hash}</div>
                </div>
                {ev.metadata && (
                  <pre className="mt-2 text-xs bg-slate-50 p-2 rounded overflow-x-auto">
                    {ev.metadata}
                  </pre>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
