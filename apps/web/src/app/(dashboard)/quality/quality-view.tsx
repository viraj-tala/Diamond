"use client";

import Link from "next/link";
import { Camera, Plus, ScanSearch } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/Badge";
import { EmptyState } from "@/components/EmptyState";
import { formatDateTime, formatNumber } from "@/lib/utils";
import { useQualityChecks } from "@/features/quality/queries";

export function QualityView() {
  const { data, isLoading, isError, error } = useQualityChecks();
  const checks = data?.items ?? [];
  const counts = data?.counts;

  return (
    <div>
      <PageHeader
        title="Quality QC"
        description="AI-assisted defect detection and inspection logs."
        action={
          <div className="flex items-center gap-2">
            <Link href="/quality/new" className="btn-secondary gap-2">
              <Plus className="w-4 h-4" />
              New inspection
            </Link>
            <Link href="/quality/scan" className="btn-prism gap-2">
              <Camera className="w-4 h-4" />
              Scan stones
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="card p-4 bg-emerald-50">
          <div className="text-xs text-emerald-700">PASS</div>
          <div className="text-2xl font-semibold text-emerald-700">{counts?.PASS ?? 0}</div>
        </div>
        <div className="card p-4 bg-amber-50">
          <div className="text-xs text-amber-700">REWORK</div>
          <div className="text-2xl font-semibold text-amber-700">{counts?.REWORK ?? 0}</div>
        </div>
        <div className="card p-4 bg-red-50">
          <div className="text-xs text-red-700">REJECT</div>
          <div className="text-2xl font-semibold text-red-700">{counts?.REJECT ?? 0}</div>
        </div>
      </div>

      {isError ? (
        <div className="card p-6 text-sm text-red-600">
          Could not load inspections: {error instanceof Error ? error.message : "Unknown error"}
        </div>
      ) : isLoading ? (
        <div className="card p-6 text-sm text-slate-500">Loading inspections…</div>
      ) : checks.length === 0 ? (
        <EmptyState
          icon={ScanSearch}
          title="No quality inspections yet"
          description="Submit any post-polish stone for defect detection. The detector returns a 0–100 score with PASS / REWORK / REJECT, and a tamper-evident QC_INSPECTED event is appended to the stone's audit chain."
          cta={{ label: "Run first inspection", href: "/quality/new" }}
        />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Stone</th>
                <th>Inspector</th>
                <th>Defects</th>
                <th>Score</th>
                <th>Result</th>
                <th>When</th>
              </tr>
            </thead>
            <tbody>
              {checks.map((c) => (
                <tr key={c.id}>
                  <td className="font-mono text-xs">{c.stoneQrCode}</td>
                  <td className="text-xs">{c.inspectorName}</td>
                  <td className="text-xs">{c.defects.length ? c.defects.join(", ") : "—"}</td>
                  <td>{formatNumber(c.overallScore, 0)}</td>
                  <td>
                    <StatusBadge status={c.recommendation} />
                  </td>
                  <td className="text-xs text-slate-500">{formatDateTime(c.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
