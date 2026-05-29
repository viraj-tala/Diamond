import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  CheckCircle2,
  Factory,
  Gem,
  LineChart,
  QrCode,
  RotateCcw,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Truck,
  Users,
  Activity,
  Wrench,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";

export const dynamic = "force-dynamic";

export default function GuidePage() {
  return (
    <div className="max-w-4xl mx-auto space-y-12 pb-12">
      <PageHeader
        title="How to use Lustra"
        description="A complete walkthrough of the app — what each module does, why it matters, and exactly how to use it. Start at the top or jump to any section."
      />

      {/* ─── On this page ─────────────────────────────────────── */}
      <nav className="card p-5">
        <div className="text-[10px] font-semibold uppercase tracking-widest text-iris-600 mb-3">
          On this page
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm">
          <TocLink href="#big-picture" label="The big picture" />
          <TocLink href="#try-this-flow" label="Try this flow (10 minutes)" />
          <TocLink href="#mod-yield" label="1. Yield Optimizer" />
          <TocLink href="#mod-manufacturing" label="2. Manufacturing" />
          <TocLink href="#mod-scan" label="3. Scan (QR + RFID)" />
          <TocLink href="#mod-workers" label="4. Workers" />
          <TocLink href="#mod-inventory" label="5. Inventory & Market" />
          <TocLink href="#mod-pricing" label="6. Price Intel" />
          <TocLink href="#mod-traceability" label="7. Traceability" />
          <TocLink href="#mod-quality" label="8. Quality QC" />
          <TocLink href="#mod-jobwork" label="9. Job Work" />
          <TocLink href="#realtime" label="Real-time dashboard" />
          <TocLink href="#glossary" label="Glossary" />
        </div>
      </nav>

      {/* ─── Big picture ──────────────────────────────────────── */}
      <Section
        id="big-picture"
        eyebrow="What is this app"
        title="One platform for every diamond-factory operation"
      >
        <p className="text-base text-slate-700 leading-relaxed">
          <strong className="text-iris-700">Lustra</strong> replaces the
          spreadsheets, paper logs, and WhatsApp messages that diamond
          factories currently run on. Every stone, every cutting stage, every
          worker action, every sale lives in one place — recorded automatically
          and reviewable by anyone with the right role.
        </p>
        <p className="text-base text-slate-700 leading-relaxed mt-3">
          The app has <strong>nine integrated modules</strong>. They share one
          database, one login, and one audit trail. A stone flows through them
          in a natural order — from the rough that arrives at the factory door
          to the polished gem sold on the marketplace.
        </p>

        <div className="mt-6 rounded-xl bg-prism-soft border border-iris-100 p-5">
          <div className="flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-iris-600 mt-0.5 shrink-0" />
            <div className="text-sm text-slate-700">
              <div className="font-semibold mb-1 text-iris-900">
                One stone, one journey
              </div>
              The same stone touches Yield → Manufacturing → Scan → Quality →
              Job Work → Inventory → Pricing → Marketplace → Traceability. Each
              module hands off cleanly to the next.
            </div>
          </div>
        </div>
      </Section>

      {/* ─── Try this flow ────────────────────────────────────── */}
      <Section
        id="try-this-flow"
        eyebrow="Get started"
        title="Try this flow — 10 minutes, end to end"
      >
        <p className="text-sm text-slate-600 mb-6">
          The fastest way to understand the app is to register one stone and
          walk it through every stage yourself. Open these in order:
        </p>

        <ol className="space-y-3">
          <FlowStep
            num={1}
            href="/yield/new"
            title="Register a rough diamond"
            body="Enter weight, color, clarity, shape, cost. The system auto-generates three cut plans (Plan A: single large stone, B: two stones, C: yield-max)."
          />
          <FlowStep
            num={2}
            href="/yield"
            title="Pick the winning cut plan"
            body="Open the rough you just registered and click Select on the most profitable plan. This commits the cutting strategy."
          />
          <FlowStep
            num={3}
            href="/manufacturing/new"
            title="Register a stone for manufacturing"
            body="Link it to your rough. The system assigns a QR code (you'd print this on the packet) and the stone enters PLANNING stage."
          />
          <FlowStep
            num={4}
            href="/scan"
            title="Scan the QR to advance the stone"
            body="Type or paste the QR code, enter the new weight after sawing/polishing, pick the worker, hit submit. Stone moves to next stage. Try this 4–5 times to advance all the way through."
          />
          <FlowStep
            num={5}
            href="/quality/new"
            title="Run a quality inspection"
            body="Submit the stone for QC. The system grades it PASS / REWORK / REJECT. If REWORK, the stone automatically goes back to POLISHING."
          />
          <FlowStep
            num={6}
            href="/inventory/new"
            title="Add the completed stone to inventory"
            body="Once the stone is COMPLETED, link it to a new inventory item. The spec auto-fills from the manufactured stone."
          />
          <FlowStep
            num={7}
            href="/inventory"
            title="List it on the marketplace, then mark it sold"
            body="From the inventory item's detail page, click List for sale, set a price, then later Mark as sold. The sale appends to the stone's permanent audit chain."
          />
          <FlowStep
            num={8}
            href="/traceability"
            title="Verify the stone's complete history"
            body="Open Traceability → click your stone. See every event ever recorded for it, hash-linked. This is what buyers see when they want provenance."
          />
        </ol>

        <div className="mt-6 rounded-xl bg-iris-50 border border-iris-200 p-4 flex items-start gap-3">
          <CheckCircle2 className="w-4 h-4 text-iris-700 mt-0.5 shrink-0" />
          <div className="text-sm text-iris-900">
            <strong>Bonus:</strong> Open{" "}
            <Link href="/dashboard" className="underline font-semibold">
              the Dashboard
            </Link>{" "}
            in a second tab while doing the above. Every action you take
            appears in the Live Activity feed within ~100 ms.
          </div>
        </div>
      </Section>

      {/* ─── Module guides ───────────────────────────────────── */}

      <ModuleCard
        id="mod-yield"
        num={1}
        icon={Gem}
        title="Yield Optimizer"
        href="/yield"
        href_label="Open Yield Optimizer"
        what="Auto-generates three cut-plan options for every rough diamond you register, then lets you compare profit and pick the winner."
        why="A single wrong cut on a 5 ct rough can cost $3,000–$8,000 in lost revenue. The planner makes this decision data-driven instead of gut-based."
        steps={[
          "Open Yield Optimizer → New rough",
          "Enter weight, color, clarity, shape, and cost per carat",
          "Click Generate plans — three options appear in seconds",
          "Compare expected revenue, cost, and profit",
          "Click Select on the winning plan",
        ]}
      />

      <ModuleCard
        id="mod-manufacturing"
        num={2}
        icon={Factory}
        title="Manufacturing ERP"
        href="/manufacturing"
        href_label="Open Manufacturing"
        what="Tracks every individual stone through seven cutting stages — PLANNING, SAWING, BRUTING, POLISHING, QC, CERTIFICATION, COMPLETED — with weight loss and worker attribution recorded at every step."
        why="Stones don't go missing when every handoff is logged. Weight loss patterns reveal issues with specific machines or workers. Worker incentives become fair because output is measured, not estimated."
        steps={[
          "Open Manufacturing → New stone",
          "Enter QR code (auto-suggested), start weight, link to a rough (optional)",
          "Click Create — stone enters PLANNING",
          "Open the stone's detail page to advance it through stages, or use the /scan page",
          "Each transition records weight, worker, time, and free notes",
        ]}
      />

      <ModuleCard
        id="mod-scan"
        num={3}
        icon={QrCode}
        title="Scan (QR + RFID)"
        href="/scan"
        href_label="Open Scan page"
        what="Advance any stone's stage by scanning its QR code with a phone camera, typing the code from a USB scanner, or via an ESP32 RFID reader at a workstation."
        why="Eliminates manual data entry. Workers scan, the system advances the stage. Same /api/scan endpoint serves phone scans, USB scanners, and IoT readers — one source of truth."
        steps={[
          "Open the Scan page on a phone (or any browser)",
          "Tap the camera icon and point at a QR code, or paste it",
          "Enter weight after the stage (optional — leave empty for scan-only)",
          "Pick the worker who did the work",
          "Click Advance stage — stone moves forward, recorded in audit chain",
        ]}
      />

      <ModuleCard
        id="mod-workers"
        num={4}
        icon={Users}
        title="Worker Productivity"
        href="/workers"
        href_label="Open Workers"
        what="Onboards workers as users, logs their daily output (pieces, recovery %, errors, hours), and tracks monthly incentive payouts."
        why="Pays workers fairly based on real output instead of estimates. Identifies top performers (and underperformers) with data. Resolves wage disputes because everything is recorded."
        steps={[
          "Open Workers → Onboard worker",
          "Enter name, employee code, email, password, department, hourly rate",
          "Click Create — they can now log into the app and be attributed on scans",
          "Open their detail page to record daily logs or monthly incentives",
          "Efficiency score (color-coded bar) appears on the worker list page",
        ]}
      />

      <ModuleCard
        id="mod-inventory"
        num={5}
        icon={Boxes}
        title="Inventory & Marketplace"
        href="/inventory"
        href_label="Open Inventory"
        what="Catalogues polished stones with full 4Cs, certificate, media, and price. Publishes selected items to a B2B marketplace where buyers can inquire."
        why="Replaces Excel inventory sheets with a real catalogue. Marketplace listings reach buyers directly. Sale events permanently attach to the stone's audit chain."
        steps={[
          "Open Inventory → Add item",
          "(Optional) Link to a manufactured stone — spec auto-fills",
          "Fill 4Cs, certificate body + number, price per carat, image URL",
          "Click Create — item enters stock with status IN_STOCK",
          "Open the item → List for sale → set asking price. Status flips to LISTED",
          "When sold, click Mark as Sold — status flips, SOLD event added to chain",
        ]}
      />

      <ModuleCard
        id="mod-pricing"
        num={6}
        icon={LineChart}
        title="Price Intelligence"
        href="/pricing"
        href_label="Open Price Intel"
        what="Stores historical Rapaport / IDEX / manual price points for every spec combination, plots them as a trend chart, and provides an instant per-stone price estimator."
        why="Sales no longer guesses prices from last month's gut feel. Inventory items get priced against the latest market data automatically."
        steps={[
          "Open Price Intel → Add data",
          "Enter shape, carat bucket, color, clarity, source (Rapaport / IDEX / Manual), $/ct",
          "Click Save — point appears on the trend chart",
          "Repeat weekly to build a price series",
          "The estimator uses these to suggest prices when adding inventory items",
        ]}
      />

      <ModuleCard
        id="mod-traceability"
        num={7}
        icon={ShieldCheck}
        title="Traceability"
        href="/traceability"
        href_label="Open Traceability"
        what="Every meaningful action on every stone is appended to a SHA-256 hash chain. The page recomputes the chain live and flags tampering."
        why="High-end buyers pay premium prices for verified provenance. The audit chain is your proof — show it to any buyer, regulator, or compliance team."
        steps={[
          "Open Traceability — recent events across all stones appear",
          "Click any stone to see its complete audit chain",
          "Each row shows the event, actor, time, and hash",
          "If untampered, the page shows Chain integrity verified",
          "If anyone modifies a record in the DB later, the chain breaks visibly",
        ]}
      />

      <ModuleCard
        id="mod-quality"
        num={8}
        icon={ScanSearch}
        title="Quality QC"
        href="/quality"
        href_label="Open Quality QC"
        what="Inspector submits a stone image. The system grades it 0–100 with a defect list and a PASS / REWORK / REJECT recommendation. REWORK stones automatically go back to POLISHING."
        why="QC inspection becomes consistent and gating. A stone can't advance to CERTIFICATION until it passes. If it later fails a spot check, it's automatically reopened — the rework loop is built in."
        steps={[
          "Open Quality QC → New inspection",
          "Pick the stone from the dropdown",
          "Paste an image URL (optional)",
          "Click Run inspection — score, defects, recommendation appear",
          "PASS: stone can advance to CERTIFICATION. REWORK: auto-regresses to POLISHING.",
          "Rework count tracked on every stone's detail page header",
        ]}
        extras={
          <div className="mt-4 rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3">
            <RotateCcw className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
            <div className="text-sm text-amber-900">
              <strong>The rework loop:</strong> If QC says REWORK on a stone at
              or past POLISHING — even if it&apos;s already COMPLETED — the
              stone automatically goes back to POLISHING and the rework counter
              increments. The system enforces this so contradictory states
              can&apos;t exist.
            </div>
          </div>
        }
      />

      <ModuleCard
        id="mod-jobwork"
        num={9}
        icon={Truck}
        title="Job Work / Outsourcing"
        href="/jobwork"
        href_label="Open Job Work"
        what="Sends stones to outside vendors for outsourced cutting stages. Tracks what was sent, what came back, the weight loss, and the vendor payment."
        why="Outsourcing no longer creates trust gaps. Every stone's sent and returned weight is locked in. Payment is computed from the rate × returned carats — no spreadsheet reconciliation."
        steps={[
          "Open Job Work → New order",
          "Pick vendor, job type (SAWING / BRUTING / POLISHING / QC), rate per carat",
          "Multi-select stones — running carat total shown live",
          "Click Send — stones marked with the vendor, baseline weights locked",
          "When vendor returns, open the order, enter returned weights",
          "System computes loss + payment. Click Mark Paid to close the order",
        ]}
      />

      {/* ─── Real-time dashboard ─────────────────────────────── */}
      <Section
        id="realtime"
        eyebrow="Bonus"
        title="The real-time Dashboard"
        icon={Activity}
      >
        <p className="text-sm text-slate-700 mb-4">
          The{" "}
          <Link href="/dashboard" className="text-iris-600 underline font-medium">
            Dashboard
          </Link>{" "}
          is your live view of the factory. It shows KPI counters and a
          rolling feed of every event happening in the app — updated within ~100
          ms of the action, with no refresh needed.
        </p>

        <ul className="space-y-2 text-sm text-slate-700">
          <li className="flex items-start gap-2">
            <span className="text-iris-600 mt-1">●</span>
            <span>
              <strong className="text-slate-900">KPI tiles</strong> at the top
              show rough stones, active in factory, inventory value, QC stats,
              workers — they tick up/down in real time with an iris-violet halo
              flash.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-iris-600 mt-1">●</span>
            <span>
              <strong className="text-slate-900">Live Activity feed</strong>{" "}
              shows the last 30 events. New events fade in at the top. Each row
              shows the stone, the action, the worker, and the time.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-iris-600 mt-1">●</span>
            <span>
              <strong className="text-slate-900">&quot;Live&quot; pill</strong>{" "}
              top-right shows a cyan ping ring when connected. If your network
              drops, it flips to &quot;Connecting…&quot; and reconnects
              automatically.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-iris-600 mt-1">●</span>
            <span>
              <strong className="text-slate-900">Demo tip:</strong> open the
              Dashboard on a TV in your office. Have a worker scan a stone on
              their phone. The Dashboard updates before the worker sees the
              success confirmation on their phone.
            </span>
          </li>
        </ul>
      </Section>

      {/* ─── Tips & shortcuts ────────────────────────────────── */}
      <Section
        id="tips"
        eyebrow="Quality-of-life"
        title="Tips, shortcuts, conventions"
        icon={Wrench}
      >
        <ul className="space-y-2.5 text-sm text-slate-700">
          <li className="flex items-start gap-2">
            <span className="text-iris-600 mt-1">●</span>
            <span>
              <strong className="text-slate-900">Auto-suggested IDs:</strong>{" "}
              QR codes, rough codes, SKUs, employee codes, order codes — all
              auto-suggest the next number in this year&apos;s sequence. You
              can override.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-iris-600 mt-1">●</span>
            <span>
              <strong className="text-slate-900">Scan everywhere:</strong> the
              camera icon next to any identifier field opens the QR/barcode
              scanner. Works on the New Stone form, New Rough, New Worker, and
              more.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-iris-600 mt-1">●</span>
            <span>
              <strong className="text-slate-900">Stage colors:</strong>{" "}
              PLANNING grey, SAWING/BRUTING amber, POLISHING blue, QC violet,
              CERTIFICATION iris, COMPLETED green. Same color used wherever
              that stage appears.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-iris-600 mt-1">●</span>
            <span>
              <strong className="text-slate-900">Empty states are CTAs:</strong>{" "}
              when a list is empty, you see a banner with a one-line pitch and
              an &quot;Add the first X&quot; button — never a dead end.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-iris-600 mt-1">●</span>
            <span>
              <strong className="text-slate-900">Roles &amp; access:</strong>{" "}
              admin/owner see settings + device management. Workers see their
              own stuff. Dealers/viewers get read-only.
            </span>
          </li>
        </ul>
      </Section>

      {/* ─── Glossary ────────────────────────────────────────── */}
      <Section
        id="glossary"
        eyebrow="Reference"
        title="Glossary"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
          <Term
            term="Rough"
            def="An uncut diamond as it arrives from the supplier. Sold by weight + estimated 4Cs."
          />
          <Term
            term="Carat (ct)"
            def="The standard weight unit for diamonds. 1 ct = 0.2 grams (200 mg)."
          />
          <Term
            term="Yield"
            def="The percentage of the rough's weight that survives into the polished stone. Typically 40–60%."
          />
          <Term
            term="4Cs"
            def="Carat (weight), Color (D best, M lowest in our demo), Clarity (FL flawless to I3 included), Cut (proportion quality)."
          />
          <Term
            term="Sawing / Bruting / Polishing"
            def="The three main cutting stages. Sawing splits the rough; bruting shapes the outline; polishing creates the facets."
          />
          <Term
            term="QC"
            def="Quality Control. The post-polishing inspection before certification."
          />
          <Term
            term="Certification"
            def="Third-party grading report from labs like GIA, IGI, HRD, GCAL, AGS."
          />
          <Term
            term="Rapaport"
            def="The industry-standard price-reference publication for polished diamonds. Updated weekly."
          />
          <Term
            term="IDEX"
            def="A diamond marketplace and price-reference service. Alternative to Rapaport."
          />
          <Term
            term="Job Work"
            def="The practice of outsourcing one cutting stage to a specialist vendor."
          />
          <Term
            term="QR / Barcode"
            def="A printed code on the stone packet that uniquely identifies it. Scanned to advance stages."
          />
          <Term
            term="RFID"
            def="A small radio chip on the packet that can be detected by readers without line of sight. Used for hands-free scanning at gates."
          />
        </div>
      </Section>
    </div>
  );
}

// ─── Helpers ─────────────────────────────────────────────────

function TocLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      className="text-slate-700 hover:text-iris-600 transition-colors py-0.5"
    >
      {label}
    </a>
  );
}

function Section({
  id,
  eyebrow,
  title,
  icon: Icon,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  icon?: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-6">
      <div className="mb-4">
        <div className="text-[10px] font-semibold uppercase tracking-widest text-iris-600 mb-2 flex items-center gap-2">
          {Icon && <Icon className="w-3.5 h-3.5" />}
          {eyebrow}
        </div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
          {title}
        </h2>
      </div>
      {children}
    </section>
  );
}

function FlowStep({
  num,
  href,
  title,
  body,
}: {
  num: number;
  href: string;
  title: string;
  body: string;
}) {
  return (
    <li className="card p-4 flex items-start gap-4 group hover:border-iris-200 transition">
      <div className="w-8 h-8 rounded-full bg-iris-50 border border-iris-200 flex items-center justify-center text-iris-700 font-bold text-sm shrink-0">
        {num}
      </div>
      <div className="flex-1">
        <div className="font-semibold text-slate-900">{title}</div>
        <div className="text-sm text-slate-600 mt-1">{body}</div>
      </div>
      <Link
        href={href}
        className="btn-secondary text-xs shrink-0 mt-0.5"
      >
        Open
        <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    </li>
  );
}

interface ModuleCardProps {
  id: string;
  num: number;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  href: string;
  href_label: string;
  what: string;
  why: string;
  steps: string[];
  extras?: React.ReactNode;
}

function ModuleCard({
  id,
  num,
  icon: Icon,
  title,
  href,
  href_label,
  what,
  why,
  steps,
  extras,
}: ModuleCardProps) {
  return (
    <section id={id} className="scroll-mt-6 card p-6">
      <div className="flex items-start gap-4 mb-4">
        <div className="w-12 h-12 rounded-xl bg-iris-50 border border-iris-100 flex items-center justify-center text-iris-700 shrink-0">
          <Icon className="w-5 h-5" />
        </div>
        <div className="flex-1">
          <div className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
            Module {num}
          </div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            {title}
          </h2>
        </div>
        <Link href={href} className="btn-primary text-xs shrink-0">
          {href_label}
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-widest text-slate-500 mb-1.5">
            What it does
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">{what}</p>
        </div>
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-widest text-slate-500 mb-1.5">
            Why it matters
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">{why}</p>
        </div>
      </div>

      <div className="mt-5">
        <div className="text-[10px] font-semibold uppercase tracking-widest text-slate-500 mb-2">
          How to use it
        </div>
        <ol className="space-y-1.5">
          {steps.map((step, i) => (
            <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700">
              <span className="font-mono text-[10px] font-bold text-iris-600 mt-1 tabular-nums">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </div>

      {extras}
    </section>
  );
}

function Term({ term, def }: { term: string; def: string }) {
  return (
    <div>
      <div className="font-semibold text-slate-900 text-sm">{term}</div>
      <div className="text-sm text-slate-600 mt-0.5">{def}</div>
    </div>
  );
}
