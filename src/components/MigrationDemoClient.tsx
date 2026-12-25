"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Check, Copy, Mail } from "lucide-react";
import {
  BillingCycle,
  ZapierPlan,
  calculateSavings,
  formatCurrency,
  formatNumber,
} from "@/lib/pricing";
import { Calculator } from "@/components/Calculator";
import { LiveProof } from "@/components/LiveProof";

interface MigrationDemoClientProps {
  contactEmail: string;
}

export function MigrationDemoClient({
  contactEmail,
}: MigrationDemoClientProps) {
  const [plan, setPlan] = useState<ZapierPlan>("team");
  const [billing, setBilling] = useState<BillingCycle>("monthly");
  const [monthlyRuns, setMonthlyRuns] = useState<number>(5000);
  const [billableSteps, setBillableSteps] = useState<number>(7);
  const [copied, setCopied] = useState(false);

  const calc = useMemo(
    () => calculateSavings(plan, billing, monthlyRuns, billableSteps),
    [plan, billing, monthlyRuns, billableSteps]
  );

  const planLabel = plan === "team" ? "Team" : "Pro";
  const formattedTasks = formatNumber(calc.monthlyTasks);
  const formattedZapierMonthly = formatCurrency(calc.zapierMonthly, false);
  const formattedAnnualSavings = formatCurrency(calc.annualSavings, false);

  const freeProofSubject = `Free 1-Zap Rebuild Request (~${formattedTasks} tasks/mo)`;
  const freeProofBody = [
    "Hi Godfrey,",
    "",
    `Based on your calculator (${planLabel} · ${billing}, ~${formattedTasks} tasks/mo, current Zapier ~${formattedZapierMonthly}/mo, est. savings ~${formattedAnnualSavings}/yr), here is 1 heavy Zap we'd like you to rebuild in n8n (free 48h proof):`,
    "- What it triggers on:",
    "- Tools connected:",
    "- Approximate monthly runs / steps:",
  ].join("\n");

  const freeProofMailto = `mailto:${contactEmail}?subject=${encodeURIComponent(
    freeProofSubject
  )}&body=${encodeURIComponent(freeProofBody)}`;

  const sprintMailto = `mailto:${contactEmail}?subject=${encodeURIComponent(
    "Starter Migration Sprint ($500–$750)"
  )}&body=${encodeURIComponent(
    [
      "Hi Godfrey,",
      "",
      `We'd like to discuss the Starter Migration Sprint ($500–$750, 50% upfront / 50% once live).`,
      `Current estimate: ~${formattedTasks} tasks/mo on Zapier ${planLabel} (${billing}) — est. savings ~${formattedAnnualSavings}/yr.`,
      "",
      "Top 3–5 Zaps we want to migrate:",
      "1. ",
      "2. ",
      "3. ",
    ].join("\n")
  )}`;

  const handleCopyBrief = async () => {
    const brief = [
      `To: ${contactEmail}`,
      `Subject: ${freeProofSubject}`,
      `Estimate: ~${formattedTasks} tasks/mo · Save ~${formattedAnnualSavings}/yr (${planLabel}, ${billing})`,
      "Zap to rebuild (trigger, tools connected, runs/steps): ",
    ].join("\n");

    try {
      await navigator.clipboard.writeText(brief);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for restricted clipboard contexts
      const textarea = document.createElement("textarea");
      textarea.value = brief;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "absolute";
      textarea.style.left = "-9999px";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <>
      {/* Section 1 — ROI Calculator */}
      <Calculator
        plan={plan}
        onPlanChange={setPlan}
        billing={billing}
        onBillingChange={setBilling}
        monthlyRuns={monthlyRuns}
        onMonthlyRunsChange={setMonthlyRuns}
        billableSteps={billableSteps}
        onBillableStepsChange={setBillableSteps}
        calc={calc}
      />

      {/* Section 2 — Live Proof */}
      <LiveProof />

      {/* Section 3 — Zero-Risk Offer Footer */}
      <section
        id="offer"
        aria-labelledby="offer-heading"
        className="scroll-mt-20 border-t border-[#22222A] pt-10"
      >
        <div className="mb-5">
          <p className="font-mono-num text-[11px] uppercase tracking-[0.14em] text-[#9A9AA6]">
            03 · Zero-Risk Next Step
          </p>
          <h2
            id="offer-heading"
            className="mt-1 text-xl font-semibold tracking-tight text-white sm:text-2xl"
          >
            See it working on your own stack before you pay
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {/* Card 1 — Free 48-Hour Proof */}
          <div className="flex flex-col justify-between rounded-xl border border-[#22222A] bg-[#121216] p-6">
            <div>
              <p className="font-mono-num text-[11px] uppercase tracking-[0.12em] text-[#10B981]">
                $0 Upfront
              </p>
              <h3 className="mt-1.5 text-lg font-semibold text-white">
                Free 48-Hour Proof
              </h3>

              {/* Dynamic estimate banner synced with Calculator */}
              <div className="font-mono-num mt-3 rounded-lg border border-[#10B981]/30 bg-[#10B981]/[0.07] px-3 py-2 text-xs text-[#10B981]">
                Based on your estimate: ~{formattedTasks} tasks/mo · Save ~
                {formattedAnnualSavings}/yr
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[#9A9AA6]">
                Send me 1 heavy Zap—I&apos;ll rebuild it in n8n and send a
                2-minute walkthrough before you spend a dollar.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <a
                href={freeProofMailto}
                className="inline-flex items-center gap-2 rounded-lg bg-[#10B981] px-4 py-2.5 text-sm font-semibold text-[#0A0A0C] transition-opacity hover:opacity-90"
              >
                <Mail className="h-4 w-4" />
                Email Me 1 Heavy Zap
                <ArrowRight className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={handleCopyBrief}
                className="inline-flex items-center gap-2 rounded-lg border border-[#22222A] bg-[#0A0A0C] px-3.5 py-2.5 text-sm font-medium text-white transition-colors hover:border-[#10B981]/60"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-[#10B981]" />
                    <span className="text-[#10B981]">Copied ✓</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-[#9A9AA6]" />
                    Copy Email + Brief
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Card 2 — Starter Migration Sprint */}
          <div className="flex flex-col justify-between rounded-xl border border-[#22222A] bg-[#121216] p-6">
            <div>
              <p className="font-mono-num text-[11px] uppercase tracking-[0.12em] text-[#9A9AA6]">
                One-Time Sprint
              </p>
              <h3 className="mt-1.5 text-lg font-semibold text-white">
                Starter Migration Sprint{" "}
                <span className="font-mono-num whitespace-nowrap text-base font-medium text-[#9A9AA6]">
                  ($500–$750)
                </span>
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#9A9AA6]">
                Your own Docker + HTTPS n8n server + top 3–5 heavy Zaps migrated
                with zero-downtime parallel cutover.
              </p>
              <p className="font-mono-num mt-3 text-xs text-[#9A9AA6]">
                Includes error alerts, retry backoff &amp; workflow handoff docs
              </p>
            </div>

            <div className="mt-6 flex flex-col gap-2">
              <div>
                <a
                  href={sprintMailto}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#22222A] bg-[#0A0A0C] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:border-[#10B981]/60"
                >
                  <Mail className="h-4 w-4 text-[#10B981]" />
                  Book Starter Sprint
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>
              <p className="text-[11px] text-[#9A9AA6]">
                50% upfront / 50% once live on your server
              </p>
            </div>
          </div>
        </div>

        <footer className="mt-8 flex flex-col gap-2 border-t border-[#22222A] pt-5 text-xs text-[#9A9AA6] sm:flex-row sm:items-center sm:justify-between">
          <span>Godfrey · n8n Migration Systems</span>
          <span className="font-mono-num">
            Live proof powered by self-hosted n8n on EC2
          </span>
        </footer>
      </section>
    </>
  );
}
