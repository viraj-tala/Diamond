"use client";

import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { useDashboard } from "@/features/dashboard/queries";
import { LiveActivityFeed } from "./live-feed";
import { LiveStats } from "./live-stats";

export function DashboardView() {
  const { data, isLoading, isError, error } = useDashboard();

  if (isError) {
    return (
      <div>
        <PageHeader title="Factory overview" description="Live operational metrics across all modules." />
        <div className="card p-6 text-sm text-red-600">
          Could not load dashboard: {error instanceof Error ? error.message : "Unknown error"}
        </div>
      </div>
    );
  }

  if (isLoading || !data) {
    return (
      <div>
        <PageHeader title="Factory overview" description="Live operational metrics across all modules." />
        <div className="card p-6 text-sm text-slate-500">Loading metrics…</div>
      </div>
    );
  }

  const { stats, recentInventory, recentEvents } = data;
  const isFreshWorkspace = stats.totalStones === 0 && stats.rough === 0;

  return (
    <div>
      <PageHeader title="Factory overview" description="Live operational metrics across all modules." />

      {isFreshWorkspace && (
        <Link href="/guide" className="card card-interactive mb-6 p-4 flex items-center gap-4 group">
          <div className="w-10 h-10 rounded-xl bg-iris-50 border border-iris-100 flex items-center justify-center text-iris-700 shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold text-slate-900">
              First time here? Take the guided tour.
            </div>
            <div className="text-xs text-slate-600 mt-0.5">
              A 10-minute walkthrough of every module — what it does, why it matters, and how to use
              it. Recommended before you onboard your team.
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-iris-600 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      )}

      <LiveStats initial={stats} />

      <div className="grid lg:grid-cols-2 gap-6">
        <LiveActivityFeed initialEvents={recentEvents} />

        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">Latest inventory</h2>
            <Link href="/inventory" className="text-xs text-iris-600 font-medium">
              View all →
            </Link>
          </div>
          {recentInventory.length === 0 ? (
            <div className="text-sm text-slate-500 py-10 text-center">No items yet.</div>
          ) : (
            <div className="space-y-2">
              {recentInventory.map((i) => (
                <div
                  key={i.id}
                  className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0"
                >
                  <div>
                    <div className="text-sm font-medium">{i.sku}</div>
                    <div className="text-xs text-slate-500">
                      {i.shape} · {formatNumber(i.caratWeight)} ct · {i.color}/{i.clarity}
                    </div>
                  </div>
                  <div className="text-sm font-medium">{formatCurrency(i.totalPrice)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
