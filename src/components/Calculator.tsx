"use client";

import {
  BillingCycle,
  N8N_VPS_MONTHLY_COST,
  SavingsCalculation,
  ZapierPlan,
  formatCurrency,
  formatNumber,
} from "@/lib/pricing";

interface CalculatorProps {
  plan: ZapierPlan;
  onPlanChange: (plan: ZapierPlan) => void;
  billing: BillingCycle;
  onBillingChange: (billing: BillingCycle) => void;
  monthlyRuns: number;
  onMonthlyRunsChange: (runs: number) => void;
  billableSteps: number;
  onBillableStepsChange: (steps: number) => void;
  calc: SavingsCalculation;
}

export function Calculator({
  plan,
  onPlanChange,
  billing,
  onBillingChange,
  monthlyRuns,
  onMonthlyRunsChange,
  billableSteps,
  onBillableStepsChange,
  calc,
}: CalculatorProps) {
  const runsPct = ((monthlyRuns - 500) / (15000 - 500)) * 100;
  const stepsPct = ((billableSteps - 3) / (12 - 3)) * 100;

  return (
    <section
      id="calculator"
      aria-labelledby="calculator-heading"
      className="scroll-mt-20"
    >
      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono-num text-[11px] uppercase tracking-[0.14em] text-[#9A9AA6]">
            01 · ROI Calculator
          </p>
          <h2
            id="calculator-heading"
            className="mt-1 text-xl font-semibold tracking-tight text-white sm:text-2xl"
          >
            Zapier → Self-Hosted n8n Savings
          </h2>
        </div>
        <span className="font-mono-num text-xs text-[#9A9AA6]">
          {calc.savingsPercent}% lower monthly bill
        </span>
      </div>

      <div className="rounded-xl border border-[#22222A] bg-[#121216] p-5 sm:p-6">
        {/* Controls Row */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="flex flex-col gap-4 lg:col-span-5">
            <div className="grid grid-cols-2 gap-3">
              {/* Plan Toggle */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#9A9AA6]">
                  Zapier Plan
                </label>
                <div
                  role="group"
                  aria-label="Zapier Plan"
                  className="grid grid-cols-2 rounded-lg border border-[#22222A] bg-[#0A0A0C] p-0.5"
                >
                  {(
                    [
                      { id: "team", label: "Team" },
                      { id: "pro", label: "Pro" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onPlanChange(opt.id)}
                      className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        plan === opt.id
                          ? "border border-[#22222A] bg-[#121216] text-white"
                          : "border border-transparent text-[#9A9AA6] hover:text-white"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Billing Toggle */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#9A9AA6]">
                  Billing
                </label>
                <div
                  role="group"
                  aria-label="Billing Cycle"
                  className="grid grid-cols-2 rounded-lg border border-[#22222A] bg-[#0A0A0C] p-0.5"
                >
                  {(
                    [
                      { id: "monthly", label: "Monthly" },
                      { id: "annual", label: "Annual" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onBillingChange(opt.id)}
                      className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        billing === opt.id
                          ? "border border-[#22222A] bg-[#121216] text-white"
                          : "border border-transparent text-[#9A9AA6] hover:text-white"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Sliders */}
          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <label
                  htmlFor="monthly-runs"
                  className="text-xs font-medium text-[#9A9AA6]"
                >
                  Monthly Workflow Runs
                </label>
                <span className="font-mono-num text-sm font-medium text-white">
                  {formatNumber(monthlyRuns)}
                </span>
              </div>
              <input
                id="monthly-runs"
                type="range"
                min={500}
                max={15000}
                step={250}
                value={monthlyRuns}
                onChange={(e) => onMonthlyRunsChange(Number(e.target.value))}
                className="roi-slider"
                style={{
                  background: `linear-gradient(to right, #10B981 ${runsPct}%, #22222A ${runsPct}%)`,
                }}
              />
              <div className="mt-1.5 flex justify-between font-mono-num text-[11px] text-[#9A9AA6]">
                <span>500</span>
                <span>15,000</span>
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <label
                  htmlFor="billable-steps"
                  className="text-xs font-medium text-[#9A9AA6]"
                >
                  Billable Steps per Zap
                </label>
                <span className="font-mono-num text-sm font-medium text-white">
                  {billableSteps} steps
                </span>
              </div>
              <input
                id="billable-steps"
                type="range"
                min={3}
                max={12}
                step={1}
                value={billableSteps}
                onChange={(e) => onBillableStepsChange(Number(e.target.value))}
                className="roi-slider"
                style={{
                  background: `linear-gradient(to right, #10B981 ${stepsPct}%, #22222A ${stepsPct}%)`,
                }}
              />
              <div className="mt-1.5 flex justify-between font-mono-num text-[11px] text-[#9A9AA6]">
                <span>3</span>
                <span>12</span>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Metric Readout */}
        <div className="mt-6 grid gap-px overflow-hidden rounded-lg border border-[#22222A] bg-[#22222A] sm:grid-cols-2 lg:grid-cols-4">
          <div className="bg-[#0A0A0C] p-4">
            <p className="text-xs text-[#9A9AA6]">Monthly Zapier Tasks</p>
            <p className="font-mono-num mt-1.5 text-xl font-semibold text-white">
              {formatNumber(calc.monthlyTasks)} tasks
            </p>
            <p className="font-mono-num mt-1 text-[11px] text-[#9A9AA6]">
              {calc.isEstimatedAbove100k
                ? "Est. above 100k tier"
                : `Matched: ${formatNumber(calc.matchedTierTasks)} tier`}
            </p>
          </div>

          <div className="bg-[#0A0A0C] p-4">
            <p className="text-xs text-[#9A9AA6]">Current Zapier Cost</p>
            <p className="font-mono-num mt-1.5 text-xl font-semibold text-white">
              {formatCurrency(calc.zapierMonthly, true)}/mo
            </p>
            <p className="font-mono-num mt-1 text-[11px] text-[#9A9AA6]">
              {plan === "team" ? "Team" : "Pro"} ·{" "}
              {billing === "annual" ? "annual billing" : "monthly billing"}
            </p>
          </div>

          <div className="bg-[#0A0A0C] p-4">
            <p className="text-xs text-[#9A9AA6]">Self-Hosted n8n</p>
            <p className="font-mono-num mt-1.5 text-xl font-semibold text-white">
              ${N8N_VPS_MONTHLY_COST}/mo
            </p>
            <p className="font-mono-num mt-1 text-[11px] text-[#9A9AA6]">
              Flat VPS · $0 per task
            </p>
          </div>

          <div className="bg-[#0A0A0C] p-4">
            <p className="text-xs text-[#9A9AA6]">Estimated Annual Savings</p>
            <p className="font-mono-num mt-1.5 text-xl font-semibold text-[#10B981]">
              {formatCurrency(calc.annualSavings, false)}/yr
            </p>
            <p className="font-mono-num mt-1 text-[11px] text-[#9A9AA6]">
              Starter migration pays back in ~
              {calc.paybackMonths > 0 ? calc.paybackMonths.toFixed(1) : "—"} mo
            </p>
          </div>
        </div>

        <p className="mt-3 text-[11px] text-[#9A9AA6]">
          Based on published Dec 2026 Zapier pricing tiers; triggers, Filters,
          and Paths excluded.
        </p>
      </div>
    </section>
  );
}
