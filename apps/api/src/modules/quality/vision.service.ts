import Anthropic from "@anthropic-ai/sdk";
import { GoogleGenAI } from "@google/genai";
import { Inject, Injectable, Logger, Optional } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { QcResult } from "@diamond/shared";
import type { Env } from "../../config/env.validation";
import { detectDefects } from "./defect-detector";

export interface VisionAnalysisInput {
  /** Data URL or raw base64 for the stone photo. */
  imageBase64?: string;
  /** Public URL fallback when a hosted image is used instead of a phone capture. */
  imageUrl?: string;
  /** Freeform context that helps the model: stage, weight, session note. */
  context?: string;
  /** Deterministic-fallback seed when neither key nor image is available. */
  seed: string;
}

export interface VisionAnalysisResult {
  defects: string[];
  defectCount: number;
  overallScore: number;
  recommendation: QcResult;
  reasoning: string;
  source: "claude" | "gemini" | "stub";
}

const KNOWN_DEFECTS = [
  "surface_scratch",
  "cloud_inclusion",
  "feather",
  "natural",
  "indented_natural",
  "extra_facet",
  "polish_mark",
  "chip",
  "cavity",
  "pinpoint",
  "twinning_wisp",
];

const SYSTEM_PROMPT = `You are a diamond quality-control inspector reviewing a
photograph of a polished diamond taken by a factory-floor worker on a phone
camera. Lighting will be variable and the stone may be held with tweezers or
sitting in a paper packet.

Return a strict JSON object matching this TypeScript type:

{
  "defects": string[];          // subset of the allowed vocabulary
  "overallScore": number;       // 0-100, higher is better
  "recommendation": "PASS" | "REWORK" | "REJECT";
  "reasoning": string;          // one short sentence, plain English
}

Rules:
- Allowed defect vocabulary: ${KNOWN_DEFECTS.join(", ")}.
- If the image is too blurry, dark, or does not clearly show a diamond, return
  overallScore 0, recommendation "REWORK", defects [], and reasoning starting
  with "Image unusable:".
- Score >= 80 => PASS, 55-79 => REWORK, < 55 => REJECT.
- Never invent new defect labels.
- Reply with JSON only, no markdown fences.`;

/* ─────────────────────────────────────────────────────────────
   Dispatcher
   ───────────────────────────────────────────────────────────── */
@Injectable()
export class VisionService {
  private readonly log = new Logger(VisionService.name);
  private readonly anthropic: Anthropic | null;
  private readonly anthropicModel: string;
  private readonly gemini: GoogleGenAI | null;
  private readonly geminiModel: string;

  constructor(
    @Optional() @Inject(ConfigService) config?: ConfigService<Env, true>,
  ) {
    const anthropicKey = config?.get("ANTHROPIC_API_KEY", { infer: true });
    const geminiKey = config?.get("GEMINI_API_KEY", { infer: true });
    this.anthropicModel =
      config?.get("ANTHROPIC_MODEL", { infer: true }) ?? "claude-sonnet-4-6";
    this.geminiModel = config?.get("GEMINI_MODEL", { infer: true }) ?? "gemini-2.0-flash";

    this.anthropic = anthropicKey ? new Anthropic({ apiKey: anthropicKey }) : null;
    this.gemini = geminiKey ? new GoogleGenAI({ apiKey: geminiKey }) : null;

    if (this.anthropic) {
      this.log.log(`Vision provider: Claude (${this.anthropicModel})`);
    } else if (this.gemini) {
      this.log.log(`Vision provider: Gemini (${this.geminiModel})`);
    } else {
      this.log.warn(
        "No vision provider configured — Quality QC will use the deterministic stub. Set GEMINI_API_KEY (free) or ANTHROPIC_API_KEY in apps/api/.env to enable real analysis.",
      );
    }
  }

  async analyze(input: VisionAnalysisInput): Promise<VisionAnalysisResult> {
    if (!input.imageBase64 && !input.imageUrl) return this.stub(input.seed);

    if (this.anthropic) {
      try {
        return await this.callClaude(input);
      } catch (err) {
        this.log.error(
          `Claude vision call failed: ${err instanceof Error ? err.message : err}`,
        );
      }
    }
    if (this.gemini) {
      try {
        return await this.callGemini(input);
      } catch (err) {
        this.log.error(
          `Gemini vision call failed: ${err instanceof Error ? err.message : err}`,
        );
      }
    }
    return this.stub(input.seed);
  }

  /* ─── Stub ──────────────────────────────────────────────── */
  private stub(seed: string): VisionAnalysisResult {
    const r = detectDefects(seed);
    return { ...r, reasoning: stubReasoning(r), source: "stub" };
  }

  /* ─── Claude ────────────────────────────────────────────── */
  private async callClaude(input: VisionAnalysisInput): Promise<VisionAnalysisResult> {
    const imageBlock = input.imageBase64
      ? {
          type: "image" as const,
          source: {
            type: "base64" as const,
            media_type: guessMediaType(input.imageBase64),
            data: stripDataUrl(input.imageBase64),
          },
        }
      : {
          type: "image" as const,
          source: { type: "url" as const, url: input.imageUrl! },
        };

    const userText = input.context
      ? `Context provided by the operator: ${input.context}\n\nAnalyze the stone in the image.`
      : "Analyze the stone in the image.";

    const response = await this.anthropic!.messages.create({
      model: this.anthropicModel,
      max_tokens: 512,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: [imageBlock, { type: "text", text: userText }],
        },
      ],
    });

    const text = response.content
      .filter((b): b is Extract<typeof b, { type: "text" }> => b.type === "text")
      .map((b) => b.text)
      .join("")
      .trim();

    return parseModelJson(text, "claude");
  }

  /* ─── Gemini ────────────────────────────────────────────── */
  private async callGemini(input: VisionAnalysisInput): Promise<VisionAnalysisResult> {
    if (!input.imageBase64) {
      // Gemini SDK doesn't accept remote URLs in a portable way — fall back to
      // stub if the operator only supplied a URL and no base64.
      throw new Error("Gemini path requires imageBase64");
    }

    const userText = input.context
      ? `Context provided by the operator: ${input.context}\n\nAnalyze the stone in the image.`
      : "Analyze the stone in the image.";

    const response = await this.gemini!.models.generateContent({
      model: this.geminiModel,
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType: guessMediaType(input.imageBase64),
                data: stripDataUrl(input.imageBase64),
              },
            },
            { text: userText },
          ],
        },
      ],
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: "application/json",
        temperature: 0.2,
      },
    });

    const text = (response.text ?? "").trim();
    if (!text) throw new Error("Gemini returned an empty response");
    return parseModelJson(text, "gemini");
  }
}

/* ─────────────────────────────────────────────────────────────
   Shared helpers
   ───────────────────────────────────────────────────────────── */
function parseModelJson(
  raw: string,
  source: "claude" | "gemini",
): VisionAnalysisResult {
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const parsed = JSON.parse(cleaned) as {
    defects?: unknown;
    overallScore?: unknown;
    recommendation?: unknown;
    reasoning?: unknown;
  };
  const defectsRaw = Array.isArray(parsed.defects) ? parsed.defects : [];
  const defects = Array.from(
    new Set(
      defectsRaw
        .filter((d): d is string => typeof d === "string")
        .map((d) => d.toLowerCase().trim())
        .filter((d) => KNOWN_DEFECTS.includes(d)),
    ),
  );
  const overallScore = clampScore(parsed.overallScore);
  const recommendation =
    parsed.recommendation === "PASS" ||
    parsed.recommendation === "REWORK" ||
    parsed.recommendation === "REJECT"
      ? parsed.recommendation
      : scoreToRecommendation(overallScore);
  const reasoning =
    typeof parsed.reasoning === "string" && parsed.reasoning.trim().length > 0
      ? parsed.reasoning.trim().slice(0, 400)
      : "";

  return {
    defects,
    defectCount: defects.length,
    overallScore,
    recommendation,
    reasoning,
    source,
  };
}

function clampScore(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function scoreToRecommendation(score: number): QcResult {
  if (score >= 80) return "PASS";
  if (score >= 55) return "REWORK";
  return "REJECT";
}

function stubReasoning(r: {
  defects: string[];
  overallScore: number;
  recommendation: QcResult;
}): string {
  if (r.recommendation === "PASS") {
    return r.defects.length === 0
      ? "No visible defects on the visible facets."
      : `Minor ${humanize(r.defects[0])} noted but within acceptable tolerance.`;
  }
  if (r.recommendation === "REWORK") {
    if (r.defects.length === 0) return "Overall finish below PASS threshold; re-polish recommended.";
    if (r.defects.length === 1)
      return `${capitalize(humanize(r.defects[0]))} visible; correctable with re-polish.`;
    return `${r.defects.length} correctable issues detected: ${r.defects.map(humanize).join(", ")}.`;
  }
  return r.defects.length === 0
    ? "Overall grade too low to certify."
    : `Unrecoverable defects: ${r.defects.map(humanize).join(", ")}.`;
}

function humanize(defect: string): string {
  return defect.replace(/_/g, " ");
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function stripDataUrl(input: string): string {
  const idx = input.indexOf(",");
  return input.startsWith("data:") && idx !== -1 ? input.slice(idx + 1) : input;
}

function guessMediaType(
  input: string,
): "image/jpeg" | "image/png" | "image/webp" | "image/gif" {
  const m = /^data:(image\/(jpeg|jpg|png|webp|gif));/i.exec(input);
  if (!m) return "image/jpeg";
  const raw = m[1].toLowerCase();
  if (raw === "image/jpg") return "image/jpeg";
  return raw as "image/jpeg" | "image/png" | "image/webp" | "image/gif";
}
