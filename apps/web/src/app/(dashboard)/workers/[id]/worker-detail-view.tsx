"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/Badge";
import { formatCurrency, formatDate, formatNumber } from "@/lib/utils";
import { useWorker } from "@/features/workers/queries";
import { ApiError } from "@/lib/api-client";
import { AddLogForm, AddIncentiveForm } from "./actions";

export function WorkerDetailView({ id }: { id: string }) {
  const { data: w, isLoading, isError, error } = useWorker(id);

  if (isLoading) {
    return <div className="card p-6 text-sm text-slate-500">Loading worker…</div>;
  }
  if (isError) {
    if (error instanceof ApiError && error.status === 404) notFound();
    return (
      <div className="card p-6 text-sm text-red-600">
        Could not load worker: {error instanceof Error ? error.message : "Unknown error"}
      </div>
    );
  }
  if (!w) return null;

  return (
    <div>
      <PageHeader
        title={w.name}
        description={`${w.employeeCode} · ${w.department}`}
        action={
          <Link href="/workers" className="btn-secondary text-sm">
            ← Back
          </Link>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="card p-4">
          <div className="text-xs text-slate-500">Joined</div>
          <div className="font-medium">{formatDate(w.joinDate)}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-slate-500">Pieces (30d)</div>
          <div className="text-xl font-semibold">{w.totalPieces}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-slate-500">Avg recovery</div>
          <div className="text-xl font-semibold">{formatNumber(w.avgRecovery, 1)}%</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-slate-500">Total incentive</div>
          <div className="text-xl font-semibold">{formatCurrency(w.totalIncentive)}</div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card p-5">
          <h2 className="font-semibold mb-3">Daily logs (last 30)</h2>
          {w.dailyLogs.length === 0 ? (
            <div className="text-sm text-slate-500 py-4">No logs yet.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Pieces</th>
                    <th>Recovery %</th>
                    <th>Errors</th>
                    <th>Hours</th>
                  </tr>
                </thead>
                <tbody>
                  {w.dailyLogs.map((l) => (
                    <tr key={l.id}>
                      <td>{formatDate(l.date)}</td>
                      <td>{l.piecesCompleted}</td>
                      <td>{formatNumber(l.recoveryPct, 1)}%</td>
                      <td className={l.errors > 0 ? "text-red-600" : ""}>{l.errors}</td>
                      <td>{formatNumber(l.machineHours, 1)}h</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="card p-5">
            <h2 className="font-semibold mb-3 text-sm">Log a day</h2>
            <AddLogForm workerId={w.id} />
          </div>
          <div className="card p-5">
            <h2 className="font-semibold mb-3 text-sm">Add incentive</h2>
            <AddIncentiveForm workerId={w.id} />
            {w.incentives.length > 0 && (
              <ul className="mt-4 space-y-1.5 text-xs">
                {w.incentives.map((i) => (
                  <li key={i.id} className="flex justify-between">
                    <span>{i.monthYear}</span>
                    <span className="font-medium">{formatCurrency(i.amount)}</span>
                    <Badge tone={i.paid ? "green" : "amber"}>{i.paid ? "Paid" : "Pending"}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
