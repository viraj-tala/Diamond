"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Boxes } from "lucide-react";
import {
  SHAPES,
  COLORS,
  CLARITIES,
  INVENTORY_STATUSES,
  type InventoryQuery,
  type InventoryStatus,
} from "@diamond/shared";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/Badge";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { useInventory } from "@/features/inventory/queries";

export function InventoryView() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const filters: InventoryQuery = {
    shape: searchParams.get("shape") || undefined,
    color: searchParams.get("color") || undefined,
    clarity: searchParams.get("clarity") || undefined,
    status: (INVENTORY_STATUSES as readonly string[]).includes(searchParams.get("status") ?? "")
      ? (searchParams.get("status") as InventoryStatus)
      : undefined,
    caratMin: searchParams.get("caratMin") ? Number(searchParams.get("caratMin")) : undefined,
    caratMax: searchParams.get("caratMax") ? Number(searchParams.get("caratMax")) : undefined,
  };

  const { data, isLoading, isError, error } = useInventory(filters);
  const items = data?.items ?? [];

  function applyFilters(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const params = new URLSearchParams();
    for (const key of ["shape", "color", "clarity", "status", "caratMin", "caratMax"]) {
      const v = String(form.get(key) ?? "").trim();
      if (v) params.set(key, v);
    }
    const qs = params.toString();
    router.push(qs ? `/inventory?${qs}` : "/inventory");
  }

  return (
    <div>
      <PageHeader
        title="Inventory & Marketplace"
        description="Polished stock with B2B listings. Filter by shape, carat, color, clarity."
        action={
          <Link href="/inventory/new" className="btn-primary gap-2">
            <Plus className="w-4 h-4" />
            Add item
          </Link>
        }
      />

      <form onSubmit={applyFilters} className="card p-4 mb-6 grid grid-cols-2 md:grid-cols-7 gap-2">
        <select name="shape" defaultValue={filters.shape ?? ""} className="input text-sm">
          <option value="">All shapes</option>
          {SHAPES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select name="color" defaultValue={filters.color ?? ""} className="input text-sm">
          <option value="">All colors</option>
          {COLORS.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select name="clarity" defaultValue={filters.clarity ?? ""} className="input text-sm">
          <option value="">All clarity</option>
          {CLARITIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <input
          name="caratMin"
          type="number"
          step="0.01"
          defaultValue={filters.caratMin ?? ""}
          placeholder="Min ct"
          className="input text-sm"
        />
        <input
          name="caratMax"
          type="number"
          step="0.01"
          defaultValue={filters.caratMax ?? ""}
          placeholder="Max ct"
          className="input text-sm"
        />
        <select name="status" defaultValue={filters.status ?? ""} className="input text-sm">
          <option value="">Any status</option>
          {INVENTORY_STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <button className="btn-primary text-sm">Filter</button>
      </form>

      {isError ? (
        <div className="card p-6 text-sm text-red-600">
          Could not load inventory: {error instanceof Error ? error.message : "Unknown error"}
        </div>
      ) : isLoading ? (
        <div className="card p-6 text-sm text-slate-500">Loading inventory…</div>
      ) : items.length === 0 ? (
        <EmptyInventory />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Shape</th>
                <th>Carat</th>
                <th>C/C</th>
                <th>Cert</th>
                <th>$/ct</th>
                <th>Total</th>
                <th>Status</th>
                <th>Listed</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.id}>
                  <td className="font-mono text-xs">{i.sku}</td>
                  <td>{i.shape}</td>
                  <td>{formatNumber(i.caratWeight)}</td>
                  <td className="text-xs">
                    {i.color}/{i.clarity}
                  </td>
                  <td className="text-xs">
                    {i.certBody ? `${i.certBody} ${i.certificateNo ?? ""}` : "—"}
                  </td>
                  <td>{formatCurrency(i.pricePerCt)}</td>
                  <td className="font-semibold">{formatCurrency(i.totalPrice)}</td>
                  <td>
                    <StatusBadge status={i.status} />
                  </td>
                  <td className="text-xs">{i.listed ? "Public" : "—"}</td>
                  <td>
                    <Link
                      href={`/inventory/${i.id}`}
                      className="text-iris-600 text-xs font-medium"
                    >
                      Open →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function EmptyInventory() {
  return (
    <div className="card p-12 text-center">
      <Boxes className="w-10 h-10 mx-auto text-slate-300" />
      <h3 className="mt-3 font-semibold">No inventory items match</h3>
      <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
        Add polished stones to stock here. Each item carries full spec, certification, media, and
        price — and can be published to your B2B marketplace with one click.
      </p>
      <Link href="/inventory/new" className="btn-primary mt-4 inline-flex">
        Add inventory item
      </Link>
    </div>
  );
}
