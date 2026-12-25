export type ZapierPlan = "team" | "pro";
export type BillingCycle = "monthly" | "annual";

export interface PricingTier {
  tasks: number;
  annualMonthly: number;
  monthly: number;
}

export const N8N_VPS_MONTHLY_COST = 15;
export const STARTER_MIGRATION_FEE = 600;

export const ZAPIER_PRICING: Record<ZapierPlan, PricingTier[]> = {
  team: [
    { tasks: 2000, annualMonthly: 69, monthly: 103.5 },
    { tasks: 5000, annualMonthly: 119, monthly: 178.5 },
    { tasks: 10000, annualMonthly: 169, monthly: 253.5 },
    { tasks: 20000, annualMonthly: 249, monthly: 373.5 },
    { tasks: 50000, annualMonthly: 399, monthly: 598.5 },
    { tasks: 100000, annualMonthly: 599, monthly: 898.5 },
  ],
  pro: [
    { tasks: 750, annualMonthly: 19.99, monthly: 29.99 },
    { tasks: 1500, annualMonthly: 39, monthly: 58.5 },
    { tasks: 2000, annualMonthly: 49, monthly: 73.5 },
    { tasks: 5000, annualMonthly: 89, monthly: 133.5 },
    { tasks: 10000, annualMonthly: 129, monthly: 193.5 },
    { tasks: 20000, annualMonthly: 189, monthly: 283.5 },
    { tasks: 50000, annualMonthly: 289, monthly: 433.5 },
    { tasks: 100000, annualMonthly: 489, monthly: 733.5 },
  ],
};

export interface SavingsCalculation {
  monthlyTasks: number;
  matchedTierTasks: number;
  isEstimatedAbove100k: boolean;
  zapierMonthly: number;
  n8nMonthly: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPercent: number;
  paybackMonths: number;
}

export function calculateSavings(
  plan: ZapierPlan,
  billing: BillingCycle,
  monthlyRuns: number,
  billableStepsPerRun: number
): SavingsCalculation {
  const tiers = ZAPIER_PRICING[plan];
  const monthlyTasks = Math.max(0, Math.round(monthlyRuns * billableStepsPerRun));
  const field = billing === "annual" ? "annualMonthly" : "monthly";

  let matchedTier = tiers.find((t) => t.tasks >= monthlyTasks);
  let isEstimatedAbove100k = false;
  let zapierMonthly: number;
  let matchedTierTasks: number;

  if (matchedTier) {
    matchedTierTasks = matchedTier.tasks;
    zapierMonthly = matchedTier[field];
  } else {
    // Smooth linear extrapolation above 100,000 tasks based on the 50k -> 100k marginal rate
    isEstimatedAbove100k = true;
    const prev = tiers[tiers.length - 2];
    const last = tiers[tiers.length - 1];
    const marginalRatePerTask = (last[field] - prev[field]) / (last.tasks - prev.tasks);
    const extraTasks = monthlyTasks - last.tasks;
    zapierMonthly = Math.round((last[field] + extraTasks * marginalRatePerTask) * 100) / 100;
    matchedTierTasks = monthlyTasks;
  }

  const n8nMonthly = N8N_VPS_MONTHLY_COST;
  const monthlySavings = Math.max(0, zapierMonthly - n8nMonthly);
  const annualSavings = monthlySavings * 12;
  const savingsPercent = zapierMonthly > 0 ? Math.round((monthlySavings / zapierMonthly) * 100) : 0;
  const paybackMonths = monthlySavings > 0 ? STARTER_MIGRATION_FEE / monthlySavings : 0;

  return {
    monthlyTasks,
    matchedTierTasks,
    isEstimatedAbove100k,
    zapierMonthly,
    n8nMonthly,
    monthlySavings,
    annualSavings,
    savingsPercent,
    paybackMonths,
  };
}

export function formatCurrency(amount: number, showCents = false): string {
  const hasCents = showCents && Math.abs(amount % 1) > 0.001;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  }).format(amount);
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat("en-US").format(Math.round(n));
}
