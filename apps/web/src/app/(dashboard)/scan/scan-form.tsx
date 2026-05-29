"use client";

import { useState } from "react";
import { ScannableInput } from "@/components/ScannableInput";
import { NumberInput, Select, Textarea } from "@/components/Form";
import type { ScanResponse } from "@diamond/shared";
import { api, ApiError } from "@/lib/api-client";

interface Props {
  workers: { id: string; name: string }[];
}

export function ScanForm({ workers }: Props) {
  const [code, setCode] = useState("");
  const [weightAfter, setWeightAfter] = useState("");
  const [workerId, setWorkerId] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ScanResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setResult(null);
    try {
      const d = await api.post<ScanResponse>("/scan", {
        code: code.trim(),
        weightAfter: weightAfter ? parseFloat(weightAfter) : undefined,
        workerId: workerId || null,
        notes: notes || undefined,
      });
      setResult(d);
      setCode("");
      setWeightAfter("");
      setNotes("");
    } catch (error) {
      setErr(error instanceof ApiError ? error.message : "Scan failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card p-6 space-y-4 text-sm">
      <div>
        <label className="label">QR / RFID code</label>
        <ScannableInput
          value={code}
          onChange={setCode}
          autoFocus
          required
          placeholder="STN-2026-0001"
        />
        <div className="text-xs text-slate-400 mt-1">
          Tap the camera icon to scan a label, paste from a USB scanner, or type.
        </div>
      </div>
      <div>
        <label className="label">
          Weight after (ct) <span className="text-slate-400 text-xs">— optional</span>
        </label>
        <NumberInput
          value={weightAfter}
          onChange={setWeightAfter}
          step={0.01}
          min={0}
          placeholder="leave empty for scan-only (no weight change)"
          suffix="ct"
        />
      </div>
      <div>
        <label className="label">Worker</label>
        <Select value={workerId} onChange={setWorkerId}>
          <option value="">— None —</option>
          {workers.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <label className="label">Notes</label>
        <Textarea rows={2} value={notes} onChange={setNotes} />
      </div>
      {err && <div className="text-sm text-red-600">{err}</div>}
      {result && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          <div className="font-medium">
            {result.qrCode}: {result.from} → {result.to}
          </div>
          {result.lossCt != null && result.lossCt > 0 && (
            <div className="text-xs mt-0.5">
              Recorded loss: {result.lossCt.toFixed(3)} ct
            </div>
          )}
        </div>
      )}
      <button className="btn-primary w-full" disabled={busy || !code}>
        {busy ? "Scanning..." : "Advance stage"}
      </button>
    </form>
  );
}
