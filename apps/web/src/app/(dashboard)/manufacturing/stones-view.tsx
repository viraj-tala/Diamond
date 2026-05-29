"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Factory } from "lucide-react";
import { STAGES, type ListStonesQuery, type Stage } from "@diamond/shared";
import { PageHeader } from "@/components/PageHeader";
import { StageBadge } from "@/components/Badge";
import { EmptyState } from "@/components/EmptyState";
import { formatDate, formatNumber } from "@/lib/utils";
import { useStones } from "@/features/manufacturing/queries";

export function StonesView() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawStage = searchParams.get("stage") ?? undefined;
  const stage = rawStage && STAGES.includes(rawStage as Stage) ? (rawStage as Stage) : undefined;
  const q = searchParams.get("q")?.trim() || undefined;
  const filters: ListStonesQuery = { stage, q };

  const [search, setSearch] = useState(q ?? "");
  const { data, isLoading, isError, error, isFetching } = useStones(filters);

  function applySearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (stage) params.set("stage", stage);
    const trimmed = search.trim();
    if (trimmed) params.set("q", trimmed);
    const qs = params.toString();
    router.push(qs ? `/manufacturing?${qs}` : "/manufacturing");
  }

  const counts = data?.counts;
  const rows = data?.items ?? [];

  return (
    <div>
      <PageHeader
        title="Manufacturing"
        description="Every stone, every stage. Scan a QR code to advance."
        action={
          <Link href="/manufacturing/new" className="btn-primary gap-2">
            <Plus className="w-4 h-4" />
            New stone
          </Link>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-6">
        {STAGES.map((s) => (
          <Link key={s} href={`/manufacturing?stage=${s}`} className="card p-3 hover:border-iris-400">
            <div className="text-xs text-slate-500">{s}</div>
            <div className="text-xl font-semibold">{counts?.[s] ?? 0}</div>
          </Link>
        ))}
      </div>

      <div className="card p-4 mb-4">
        <form className="flex gap-2 items-center" onSubmit={applySearch}>
          <input
            name="q"
            placeholder="Search by QR code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input max-w-xs"
          />
          <button className="btn-secondary text-sm">Search</button>
          {(stage || q) && (
            <Link href="/manufacturing" className="text-xs text-iris-600">
              Clear filters
            </Link>
          )}
          {isFetching && <span className="text-xs text-slate-400">Updating…</span>}
        </form>
      </div>

      {isError ? (
        <div className="card p-6 text-sm text-red-600">
          Could not load stones: {error instanceof Error ? error.message : "Unknown error"}
        </div>
      ) : isLoading ? (
        <div className="card p-6 text-sm text-slate-500">Loading stones…</div>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={Factory}
          title="No stones tracked yet"
          description="Register each stone once — give it a QR code, optional RFID tag, and a start weight. From then on, every stage advance and weight loss is recorded automatically and attributed to the worker who did it."
          cta={{ label: "Register first stone", href: "/manufacturing/new" }}
        />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>QR Code</th>
                <th>Rough</th>
                <th>Stage</th>
                <th>Start ct</th>
                <th>Current ct</th>
                <th>Loss</th>
                <th>Updated</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => {
                const loss = s.startWeightCt - s.currentWeightCt;
                return (
                  <tr key={s.id}>
                    <td className="font-mono text-xs">{s.qrCode}</td>
                    <td className="text-xs text-slate-500">{s.roughCode ?? "—"}</td>
                    <td>
                      <StageBadge stage={s.currentStage} />
                    </td>
                    <td>{formatNumber(s.startWeightCt)}</td>
                    <td>{formatNumber(s.currentWeightCt)}</td>
                    <td className={loss > 0 ? "text-red-600" : "text-slate-500"}>
                      {loss > 0 ? `-${formatNumber(loss)}` : "—"}
                    </td>
                    <td className="text-xs text-slate-500">{formatDate(s.updatedAt)}</td>
                    <td>
                      <Link
                        href={`/manufacturing/${s.id}`}
                        className="text-iris-600 text-xs font-medium"
                      >
                        Open →
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
