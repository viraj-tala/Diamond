"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Camera,
  Check,
  ChevronRight,
  History,
  Loader2,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react";
import type { InspectionResult, QcResult } from "@diamond/shared";
import { StageBadge } from "@/components/Badge";
import { ApiError } from "@/lib/api-client";
import { useCreateInspection, useQcCandidates } from "@/features/quality/queries";
import { compressImage } from "@/features/quality/image";
import { clearSession, readSession, writeSession, type QcSession } from "@/features/quality/session";

type Phase =
  | { kind: "session" }
  | { kind: "idle" }
  | { kind: "captured"; photo: string; stoneId: string | null }
  | { kind: "analyzing"; photo: string; stoneId: string }
  | { kind: "verdict"; photo: string; stoneId: string; result: InspectionResult };

interface RecentScan {
  stoneQr: string;
  result: QcResult;
  score: number;
  at: number;
}

export function ScanView() {
  const [session, setSession] = useState<QcSession | null>(null);
  const [phase, setPhase] = useState<Phase>({ kind: "session" });
  const [recent, setRecent] = useState<RecentScan[]>([]);
  const [err, setErr] = useState<string | null>(null);

  const { data: candidatesData } = useQcCandidates();
  const createInspection = useCreateInspection();

  const allCandidates = candidatesData?.items ?? [];
  const sessionCandidates = useMemo(() => {
    if (!session || session.stoneIds.length === 0) return allCandidates;
    const set = new Set(session.stoneIds);
    return allCandidates.filter((c) => set.has(c.id));
  }, [allCandidates, session]);

  // Hydrate session on mount.
  useEffect(() => {
    const existing = readSession();
    if (existing) {
      setSession(existing);
      setPhase({ kind: "idle" });
    }
  }, []);

  function startSession(next: QcSession) {
    writeSession(next);
    setSession(next);
    setPhase({ kind: "idle" });
  }

  function endSession() {
    clearSession();
    setSession(null);
    setPhase({ kind: "session" });
    setRecent([]);
  }

  async function onPhotoPicked(file: File) {
    setErr(null);
    try {
      const compressed = await compressImage(file);
      const nextStone =
        sessionCandidates.find((c) => !recent.some((r) => r.stoneQr === c.qrCode))?.id ?? null;
      setPhase({ kind: "captured", photo: compressed.base64, stoneId: nextStone });
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Could not read that photo.");
    }
  }

  async function analyze(photo: string, stoneId: string) {
    setPhase({ kind: "analyzing", photo, stoneId });
    setErr(null);
    try {
      const result = await createInspection.mutateAsync({
        stoneId,
        imageBase64: photo,
        sessionLabel: session?.label,
      });
      const stone = allCandidates.find((c) => c.id === stoneId);
      setRecent((prev) =>
        [
          {
            stoneQr: stone?.qrCode ?? stoneId.slice(0, 8),
            result: result.recommendation,
            score: result.overallScore,
            at: Date.now(),
          },
          ...prev,
        ].slice(0, 8),
      );
      setPhase({ kind: "verdict", photo, stoneId, result });
    } catch (error) {
      setErr(error instanceof ApiError ? error.message : "Analysis failed. Try again.");
      setPhase({ kind: "captured", photo, stoneId });
    }
  }

  return (
    <div className="max-w-3xl mx-auto pb-24">
      <TopBar
        session={session}
        onEndSession={endSession}
        onBack={() => setPhase({ kind: "idle" })}
        phase={phase}
      />

      {phase.kind === "session" && (
        <SessionPicker candidates={allCandidates} onStart={startSession} />
      )}

      {phase.kind === "idle" && session && (
        <IdleView
          session={session}
          candidates={sessionCandidates}
          recent={recent}
          onPhotoPicked={onPhotoPicked}
        />
      )}

      {phase.kind === "captured" && (
        <CapturedView
          photo={phase.photo}
          stoneId={phase.stoneId}
          candidates={sessionCandidates}
          err={err}
          onRetake={() => setPhase({ kind: "idle" })}
          onPickStone={(id) => setPhase({ kind: "captured", photo: phase.photo, stoneId: id })}
          onAnalyze={(id) => analyze(phase.photo, id)}
        />
      )}

      {phase.kind === "analyzing" && <AnalyzingView photo={phase.photo} />}

      {phase.kind === "verdict" && (
        <VerdictView
          photo={phase.photo}
          result={phase.result}
          stoneQr={
            allCandidates.find((c) => c.id === phase.stoneId)?.qrCode ?? phase.stoneId.slice(0, 8)
          }
          onNext={() => setPhase({ kind: "idle" })}
        />
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   Top bar
   ───────────────────────────────────────────────────────────── */
function TopBar({
  session,
  phase,
  onBack,
  onEndSession,
}: {
  session: QcSession | null;
  phase: Phase;
  onBack: () => void;
  onEndSession: () => void;
}) {
  const showBack = phase.kind === "captured" || phase.kind === "verdict";
  return (
    <div className="flex items-center justify-between py-4">
      {showBack ? (
        <button onClick={onBack} className="btn-ghost gap-1">
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
      ) : (
        <Link href="/quality" className="btn-ghost gap-1">
          <ArrowLeft className="w-4 h-4" />
          Quality
        </Link>
      )}

      <div className="text-center">
        <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
          Scan Mode
        </div>
        {session && (
          <div className="text-xs text-slate-700 font-medium truncate max-w-[200px]">
            {session.label}
          </div>
        )}
      </div>

      {session ? (
        <button onClick={onEndSession} className="btn-ghost gap-1 text-slate-500">
          <X className="w-4 h-4" />
          End
        </button>
      ) : (
        <div className="w-16" />
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   Session picker
   ───────────────────────────────────────────────────────────── */
function SessionPicker({
  candidates,
  onStart,
}: {
  candidates: { id: string; qrCode: string; currentStage: string; currentWeightCt: number }[];
  onStart: (session: QcSession) => void;
}) {
  const [label, setLabel] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());

  function togglePick(id: string) {
    const next = new Set(picked);
    next.has(id) ? next.delete(id) : next.add(id);
    setPicked(next);
  }

  const canStart = label.trim().length > 0;

  return (
    <div className="space-y-6">
      <div className="card-feature p-6">
        <div className="relative">
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-iris-100 p-2">
              <Sparkles className="w-5 h-5 text-iris-600" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-slate-900">Start a scan session</h1>
              <p className="mt-1 text-sm text-slate-600">
                A session tags every photo you take with the tray, lot, or shift you&apos;re working
                on. Set it once — the rest is just tapping the camera.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="card p-5 space-y-4">
        <div>
          <label className="label">Session label</label>
          <input
            className="input"
            placeholder="e.g. Tray 5 · Lot L-042 · Morning shift"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            autoFocus
          />
          <p className="mt-1.5 text-xs text-slate-500">
            Free-text. Whatever helps you remember which batch these stones are from.
          </p>
        </div>

        <div>
          <label className="label">
            Stones in this session{" "}
            <span className="ml-1 text-[10px] text-slate-400 normal-case tracking-normal">
              optional — leave empty to scan any stone
            </span>
          </label>
          {candidates.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-xs text-slate-600">
              No stones past PLANNING yet. Advance a stone in Manufacturing first.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-64 overflow-y-auto p-1">
              {candidates.map((c) => {
                const isOn = picked.has(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => togglePick(c.id)}
                    className={`text-left rounded-lg border px-3 py-2 text-xs transition ${
                      isOn
                        ? "border-iris-400 bg-iris-50 ring-2 ring-iris-200"
                        : "border-slate-200 bg-white hover:border-slate-400"
                    }`}
                  >
                    <div className="font-mono text-[11px] truncate">{c.qrCode}</div>
                    <div className="mt-1 flex items-center gap-1 text-[10px] text-slate-500">
                      <StageBadge stage={c.currentStage} />
                      <span>{c.currentWeightCt.toFixed(2)}ct</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
          {picked.size > 0 && (
            <div className="mt-2 text-xs text-slate-600">
              {picked.size} stone{picked.size === 1 ? "" : "s"} selected
            </div>
          )}
        </div>

        <button
          disabled={!canStart}
          onClick={() =>
            onStart({
              label: label.trim(),
              stoneIds: Array.from(picked),
              startedAt: Date.now(),
            })
          }
          className="btn-prism w-full py-3 text-base"
        >
          Start scanning
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   Idle view — the big camera button
   ───────────────────────────────────────────────────────────── */
function IdleView({
  session,
  candidates,
  recent,
  onPhotoPicked,
}: {
  session: QcSession;
  candidates: { id: string; qrCode: string; currentStage: string; currentWeightCt: number }[];
  recent: RecentScan[];
  onPhotoPicked: (file: File) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  const done = new Set(recent.map((r) => r.stoneQr));
  const remaining =
    session.stoneIds.length > 0
      ? candidates.filter((c) => !done.has(c.qrCode)).length
      : Math.max(0, candidates.length - done.size);

  return (
    <div className="space-y-6">
      {session.stoneIds.length > 0 && (
        <div className="flex items-center justify-between px-1">
          <div className="text-xs text-slate-500">
            <span className="font-semibold text-slate-700">{remaining}</span> stones remaining in
            this session
          </div>
          <div className="text-xs text-slate-500">
            <span className="font-semibold text-slate-700">{recent.length}</span> scanned
          </div>
        </div>
      )}

      <div className="card-feature relative p-8 sm:p-12">
        <div className="relative flex flex-col items-center gap-6">
          <button
            onClick={() => inputRef.current?.click()}
            className="group relative flex flex-col items-center justify-center rounded-full w-52 h-52 sm:w-64 sm:h-64 shadow-lift"
            style={{
              background:
                "radial-gradient(circle at 30% 30%, #7c4dff 0%, #6332f5 40%, #4c1fb8 100%)",
            }}
            aria-label="Take a photo of the stone"
          >
            <div className="absolute inset-0 rounded-full ring-4 ring-white/40 group-hover:ring-white/60 transition" />
            <Camera className="w-16 h-16 text-white drop-shadow" strokeWidth={1.5} />
            <span className="mt-2 text-white text-sm font-semibold uppercase tracking-wider">
              Tap to scan
            </span>
          </button>

          <p className="text-center text-sm text-slate-600 max-w-sm">
            Hold the stone under good light and take a close-up. Claude will grade it and give you
            PASS / REWORK / REJECT in a few seconds.
          </p>

          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onPhotoPicked(f);
              e.target.value = "";
            }}
          />
        </div>
      </div>

      {recent.length > 0 && (
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-3">
            <History className="w-4 h-4 text-slate-500" />
            <div className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
              Recent in this session
            </div>
          </div>
          <div className="flex gap-2 overflow-x-auto -mx-1 px-1">
            {recent.map((r, i) => (
              <div
                key={i}
                className={`shrink-0 rounded-lg border px-3 py-2 text-xs ${
                  r.result === "PASS"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                    : r.result === "REWORK"
                    ? "bg-amber-50 border-amber-200 text-amber-700"
                    : "bg-red-50 border-red-200 text-red-700"
                }`}
              >
                <div className="font-mono text-[11px]">{r.stoneQr}</div>
                <div className="flex items-center gap-1 mt-0.5">
                  {r.result === "PASS" ? (
                    <Check className="w-3 h-3" />
                  ) : (
                    <span className="text-[10px]">{r.result}</span>
                  )}
                  <span className="font-semibold">{r.score}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   Captured — preview + pick stone + analyze
   ───────────────────────────────────────────────────────────── */
function CapturedView({
  photo,
  stoneId,
  candidates,
  err,
  onRetake,
  onPickStone,
  onAnalyze,
}: {
  photo: string;
  stoneId: string | null;
  candidates: { id: string; qrCode: string; currentStage: string; currentWeightCt: number }[];
  err: string | null;
  onRetake: () => void;
  onPickStone: (id: string) => void;
  onAnalyze: (id: string) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="card overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo} alt="Captured stone" className="w-full max-h-[60vh] object-contain bg-black" />
      </div>

      <div className="card p-4">
        <label className="label">Which stone is this?</label>
        {candidates.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-xs text-slate-600">
            No stones in this session. End the session and start a new one.
          </div>
        ) : (
          <select
            className="input"
            value={stoneId ?? ""}
            onChange={(e) => onPickStone(e.target.value)}
          >
            <option value="">— Pick a stone —</option>
            {candidates.map((c) => (
              <option key={c.id} value={c.id}>
                {c.qrCode} · {c.currentStage} · {c.currentWeightCt.toFixed(2)} ct
              </option>
            ))}
          </select>
        )}
      </div>

      {err && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {err}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <button onClick={onRetake} className="btn-secondary py-3 text-base">
          <RefreshCw className="w-4 h-4" />
          Retake
        </button>
        <button
          disabled={!stoneId}
          onClick={() => stoneId && onAnalyze(stoneId)}
          className="btn-prism py-3 text-base"
        >
          <Sparkles className="w-4 h-4" />
          Analyze
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   Analyzing
   ───────────────────────────────────────────────────────────── */
function AnalyzingView({ photo }: { photo: string }) {
  return (
    <div className="space-y-4">
      <div className="card overflow-hidden relative">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo}
          alt="Captured stone"
          className="w-full max-h-[60vh] object-contain bg-black opacity-70"
        />
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-10 h-10 text-white animate-spin" />
          <div className="text-white text-sm font-medium bg-black/50 backdrop-blur px-3 py-1.5 rounded-full">
            Claude is inspecting the stone…
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   Verdict
   ───────────────────────────────────────────────────────────── */
function VerdictView({
  photo,
  result,
  stoneQr,
  onNext,
}: {
  photo: string;
  result: InspectionResult;
  stoneQr: string;
  onNext: () => void;
}) {
  const tone = TONE[result.recommendation];

  return (
    <div className="space-y-4">
      <div className="card overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo} alt="Inspected stone" className="w-full max-h-[40vh] object-contain bg-black" />
      </div>

      <div
        className="card p-6 border-2"
        style={{ borderColor: tone.border, background: tone.bg }}
      >
        <div className="flex items-start gap-4">
          <div
            className="rounded-full w-14 h-14 flex items-center justify-center shrink-0"
            style={{ background: tone.iconBg }}
          >
            <tone.Icon className="w-8 h-8" style={{ color: tone.iconColor }} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline gap-2 flex-wrap">
              <div
                className="text-2xl font-bold tracking-tight"
                style={{ color: tone.iconColor }}
              >
                {result.recommendation}
              </div>
              <div className="font-mono text-xs text-slate-600">{stoneQr}</div>
            </div>

            <div className="mt-2 flex items-center gap-3">
              <div className="flex-1 h-2 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${result.overallScore}%`,
                    background: tone.iconColor,
                  }}
                />
              </div>
              <div className="text-sm font-semibold text-slate-700 tabular-nums">
                {result.overallScore}/100
              </div>
            </div>

            <p className="mt-3 text-sm text-slate-700">
              {result.reasoning ||
                (result.defects.length === 0
                  ? "No visible defects."
                  : `Detected: ${result.defects.join(", ")}.`)}
            </p>

            {result.defects.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {result.defects.map((d) => (
                  <span
                    key={d}
                    className="badge bg-white/60 text-slate-700 border border-slate-200"
                  >
                    {d.replace(/_/g, " ")}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-3 flex items-center gap-2 flex-wrap text-[11px] text-slate-500">
              <Sparkles className="w-3 h-3" />
              {result.source === "claude" ? (
                <span>Analyzed by Claude vision.</span>
              ) : result.source === "gemini" ? (
                <span>Analyzed by Gemini vision.</span>
              ) : (
                <span>
                  Preview result.{" "}
                  <span className="text-slate-400">
                    Set <code className="font-mono">GEMINI_API_KEY</code> (free) or{" "}
                    <code className="font-mono">ANTHROPIC_API_KEY</code> for real analysis.
                  </span>
                </span>
              )}
              {result.regressedFrom && (
                <span className="ml-1 rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 font-medium">
                  Sent back to POLISHING (rework #{result.reworkCount})
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <button onClick={onNext} className="btn-primary w-full py-3 text-base">
        Scan next stone
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   Tone table for the traffic light verdict
   ───────────────────────────────────────────────────────────── */
const TONE: Record<
  QcResult,
  {
    bg: string;
    border: string;
    iconBg: string;
    iconColor: string;
    Icon: typeof Check;
  }
> = {
  PASS: {
    bg: "rgb(236 253 245)",
    border: "rgb(167 243 208)",
    iconBg: "rgb(209 250 229)",
    iconColor: "rgb(4 120 87)",
    Icon: Check,
  },
  REWORK: {
    bg: "rgb(255 251 235)",
    border: "rgb(253 230 138)",
    iconBg: "rgb(254 243 199)",
    iconColor: "rgb(180 83 9)",
    Icon: RefreshCw,
  },
  REJECT: {
    bg: "rgb(254 242 242)",
    border: "rgb(254 202 202)",
    iconBg: "rgb(254 226 226)",
    iconColor: "rgb(185 28 28)",
    Icon: X,
  },
};
