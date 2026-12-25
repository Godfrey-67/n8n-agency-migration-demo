"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { ProofMode, ProofResponse, ProofStep } from "@/lib/types";

type PresetKey =
  | "valid"
  | "duplicate"
  | "bad_payload"
  | "retry"
  | "dead_letter";

interface PresetConfig {
  key: PresetKey;
  label: string;
  hint: string;
  mode: ProofMode;
  leadName: string;
  email: string;
  phone: string;
  adSource: string;
  clientAccount: string;
  monthlyAdBudget: string;
  tone?: "emerald" | "amber";
}

type NodeVisualState = "idle" | "running" | "pass" | "warn" | "skip";

interface PipelineNode {
  id: string;
  label: string;
  state: NodeVisualState;
  statusText: string;
}

const DEFAULT_LEAD = {
  clientAccount: "Northstar Dental Group",
  leadName: "Sarah Jenkins",
  email: "sarah.jenkins@northstardental.example",
  phone: "+1-555-0148",
  adSource: "Meta Lead Form",
  monthlyAdBudget: "5000",
};

// Fresh +suffix email per visitor so the 10-minute EC2 dedupe cache never
// collides with a lead submitted by a prior visitor.
function createUniqueLeadEmail(previous?: string | null) {
  let next = "";
  do {
    next = `sarah.jenkins+${Math.floor(1000 + Math.random() * 9000)}@northstardental.example`;
  } while (next === previous);
  return next;
}

const PRESETS: PresetConfig[] = [
  {
    key: "valid",
    label: "New High-Intent Lead",
    hint: "Valid ad lead routed & tagged",
    mode: "normal",
    tone: "emerald",
    ...DEFAULT_LEAD,
  },
  {
    key: "duplicate",
    label: "Duplicate Lead Click",
    hint: "Same person submits twice — blocked from double-billing/CRM clutter",
    mode: "normal",
    tone: "emerald",
    ...DEFAULT_LEAD,
  },
  {
    key: "bad_payload",
    label: "Junk / Broken Form Entry",
    hint: "Bad email & negative budget stopped before CRM",
    mode: "bad_payload",
    tone: "amber",
    clientAccount: "Northstar Dental Group",
    leadName: "",
    email: "not-an-email",
    phone: "",
    adSource: "Meta Lead Form",
    monthlyAdBudget: "-500",
  },
  {
    key: "retry",
    label: "CRM Temporarily Down",
    hint: "Simulates HTTP 503 outage → auto-retries & recovers",
    mode: "crm_timeout_retry",
    tone: "amber",
    clientAccount: "Peak HVAC Partners",
    leadName: "Marcus Rivera",
    email: "marcus.rivera@peakhvac.example",
    phone: "+1-555-0192",
    adSource: "Google Search Ads",
    monthlyAdBudget: "4200",
  },
  {
    key: "dead_letter",
    label: "Total CRM Outage",
    hint: "3 retries fail → zero leads lost, replayable alert queued",
    mode: "dead_letter_alert",
    tone: "amber",
    clientAccount: "Summit Legal Ads",
    leadName: "Elena Brooks",
    email: "elena.brooks@summitlegal.example",
    phone: "+1-555-0175",
    adSource: "TikTok Lead Gen",
    monthlyAdBudget: "6500",
  },
];

function getOutcomeMeta(res: ProofResponse) {
  if (res.blocked) {
    return {
      title: "Bad Payload Blocked Before CRM",
      subtitle:
        "Pre-CRM Guard halted dirty form data before it touched the client account.",
      badge: "Bad Payload Blocked",
      tone: "amber" as const,
      icon: ShieldAlert,
    };
  }
  if (res.mode === "dead_letter_alert") {
    return {
      title: "Zero Leads Dropped — Dead-Letter Alert Fired",
      subtitle:
        "After 3 exhausted retries, a replayable payload was queued for ops recovery.",
      badge: "Dead-Letter Alert",
      tone: "amber" as const,
      icon: AlertTriangle,
    };
  }
  if (res.mode === "crm_timeout_retry") {
    return {
      title: "Recovered After 503 Backoff",
      subtitle:
        "Transient CRM timeout caught, waited 600ms, and synced cleanly on attempt 2.",
      badge: "503 Retry",
      tone: "amber" as const,
      icon: RefreshCw,
    };
  }
  if (res.deduplicated) {
    return {
      title: "Duplicate Blocked — Saved Ad/CRM Noise",
      subtitle:
        "Matched in 10-minute TTL cache. Flagged update_existing instead of creating a duplicate contact.",
      badge: "Deduplicated",
      tone: "emerald" as const,
      icon: ShieldCheck,
    };
  }
  return {
    title: "Routed to Client CRM",
    subtitle: `Validated, enriched as ${res.tier ?? "Standard"}, and synced in one self-hosted run.`,
    badge: "Verified",
    tone: "emerald" as const,
    icon: CheckCircle2,
  };
}

function getPipelineNodes(
  result: ProofResponse | null,
  loading: boolean
): PipelineNode[] {
  if (loading) {
    return [
      { id: "webhook", label: "Webhook", state: "running", statusText: "Running" },
      { id: "guard", label: "Guard", state: "running", statusText: "Checking" },
      { id: "dedupe", label: "Dedupe", state: "running", statusText: "Pending" },
      { id: "crm", label: "CRM Sync", state: "running", statusText: "Pending" },
      { id: "alert", label: "Ops Alert", state: "running", statusText: "Pending" },
    ];
  }

  if (!result) {
    return [
      { id: "webhook", label: "Webhook", state: "idle", statusText: "Ready" },
      { id: "guard", label: "Guard", state: "idle", statusText: "Ready" },
      { id: "dedupe", label: "Dedupe", state: "idle", statusText: "Ready" },
      { id: "crm", label: "CRM Sync", state: "idle", statusText: "Ready" },
      { id: "alert", label: "Ops Alert", state: "idle", statusText: "Ready" },
    ];
  }

  if (result.blocked) {
    return [
      { id: "webhook", label: "Webhook", state: "pass", statusText: "Passed" },
      { id: "guard", label: "Guard", state: "warn", statusText: "Blocked" },
      { id: "dedupe", label: "Dedupe", state: "skip", statusText: "Skipped" },
      { id: "crm", label: "CRM Sync", state: "skip", statusText: "Skipped" },
      { id: "alert", label: "Ops Alert", state: "skip", statusText: "Skipped" },
    ];
  }

  if (result.mode === "dead_letter_alert") {
    return [
      { id: "webhook", label: "Webhook", state: "pass", statusText: "Passed" },
      { id: "guard", label: "Guard", state: "pass", statusText: "Passed" },
      { id: "dedupe", label: "Dedupe", state: "pass", statusText: "Passed" },
      { id: "crm", label: "CRM Sync", state: "warn", statusText: "3x Failed" },
      { id: "alert", label: "Ops Alert", state: "warn", statusText: "Queued" },
    ];
  }

  if (result.mode === "crm_timeout_retry") {
    return [
      { id: "webhook", label: "Webhook", state: "pass", statusText: "Passed" },
      { id: "guard", label: "Guard", state: "pass", statusText: "Passed" },
      { id: "dedupe", label: "Dedupe", state: "pass", statusText: "Passed" },
      { id: "crm", label: "CRM Sync", state: "warn", statusText: "Retried" },
      {
        id: "alert",
        label: "Ops Alert",
        state: result.alertPayload ? "pass" : "skip",
        statusText: result.alertPayload ? "Logged" : "Skipped",
      },
    ];
  }

  if (result.deduplicated) {
    return [
      { id: "webhook", label: "Webhook", state: "pass", statusText: "Passed" },
      { id: "guard", label: "Guard", state: "pass", statusText: "Passed" },
      { id: "dedupe", label: "Dedupe", state: "warn", statusText: "Matched" },
      { id: "crm", label: "CRM Sync", state: "pass", statusText: "Updated" },
      { id: "alert", label: "Ops Alert", state: "skip", statusText: "Skipped" },
    ];
  }

  return [
    { id: "webhook", label: "Webhook", state: "pass", statusText: "Passed" },
    { id: "guard", label: "Guard", state: "pass", statusText: "Passed" },
    { id: "dedupe", label: "Dedupe", state: "pass", statusText: "Unique" },
    { id: "crm", label: "CRM Sync", state: "pass", statusText: "Synced" },
    {
      id: "alert",
      label: "Ops Alert",
      state: result.alertPayload ? "pass" : "skip",
      statusText: result.alertPayload ? "Logged" : "Skipped",
    },
  ];
}

function PipelineStrip({
  nodes,
  loading,
}: {
  nodes: PipelineNode[];
  loading: boolean;
}) {
  return (
    <div
      aria-label="5-node execution pipeline"
      className="mt-3 rounded-lg border border-[#22222A] bg-[#0A0A0C] px-3 py-2.5"
    >
      <div className="flex flex-wrap items-center gap-1.5 sm:flex-nowrap sm:justify-between sm:gap-1">
        {nodes.map((node, idx) => {
          const cardClass =
            node.state === "pass"
              ? "border-[#10B981]/50 bg-[#10B981]/10 text-white"
              : node.state === "warn"
                ? "border-[#F59E0B]/60 bg-[#F59E0B]/10 text-white"
                : node.state === "running"
                  ? "border-[#10B981]/35 bg-[#121216] text-white animate-pulse"
                  : node.state === "skip"
                    ? "border-[#22222A] bg-[#0A0A0C] text-[#9A9AA6]/60"
                    : "border-[#22222A] bg-[#121216] text-[#9A9AA6]";

          const dotClass =
            node.state === "pass"
              ? "bg-[#10B981]"
              : node.state === "warn"
                ? "bg-[#F59E0B]"
                : node.state === "running"
                  ? "bg-[#10B981]"
                  : "bg-[#343440]";

          const textClass =
            node.state === "pass"
              ? "text-[#10B981]"
              : node.state === "warn"
                ? "text-[#F59E0B]"
                : "text-[#9A9AA6]";

          return (
            <div key={node.id} className="flex items-center gap-1 sm:min-w-0 sm:flex-1">
              <div
                className={`flex min-w-[78px] flex-1 flex-col rounded-md border px-2 py-1.5 transition-colors sm:min-w-0 ${cardClass}`}
              >
                <div className="flex items-center gap-1.5">
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} />
                  <span className="truncate text-[11px] font-medium leading-none">
                    {node.label}
                  </span>
                </div>
                <span
                  className={`font-mono-num mt-1 truncate text-[10px] leading-none ${textClass}`}
                >
                  {loading ? "Running…" : node.statusText}
                </span>
              </div>
              {idx < nodes.length - 1 && (
                <ArrowRight className="hidden h-3 w-3 shrink-0 text-[#9A9AA6]/50 sm:block" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StepStatusPill({ status }: { status: ProofStep["status"] }) {
  const normalized = status.toLowerCase();
  if (normalized === "ok") {
    return (
      <span className="font-mono-num rounded border border-[#10B981]/30 bg-[#10B981]/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-[#10B981]">
        ok
      </span>
    );
  }
  if (
    normalized === "retried" ||
    normalized === "blocked" ||
    normalized === "stopped" ||
    normalized === "failed" ||
    normalized === "alerted"
  ) {
    return (
      <span className="font-mono-num rounded border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-[#F59E0B]">
        {normalized}
      </span>
    );
  }
  return (
    <span className="font-mono-num rounded border border-[#22222A] bg-[#1A1A22] px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-[#9A9AA6]">
      {normalized}
    </span>
  );
}

export function LiveProof() {
  const [activePreset, setActivePreset] = useState<PresetKey>("valid");
  const [mode, setMode] = useState<ProofMode>("normal");
  const [clientAccount, setClientAccount] = useState(DEFAULT_LEAD.clientAccount);
  const [leadName, setLeadName] = useState(DEFAULT_LEAD.leadName);
  const [email, setEmail] = useState(DEFAULT_LEAD.email);
  const [phone, setPhone] = useState(DEFAULT_LEAD.phone);
  const [adSource, setAdSource] = useState(DEFAULT_LEAD.adSource);
  const [monthlyAdBudget, setMonthlyAdBudget] = useState(
    DEFAULT_LEAD.monthlyAdBudget
  );

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ProofResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sessionRuns, setSessionRuns] = useState<number>(0);
  const [lastValidLead, setLastValidLead] = useState(DEFAULT_LEAD);
  // Remembers the exact unique email used by New High-Intent Lead so
  // Duplicate Lead Click can reuse it and hit EC2's 10-minute dedupe cache.
  const [rememberedLeadEmail, setRememberedLeadEmail] = useState<string | null>(
    null
  );

  const executeWorkflow = useCallback(
    async (payload: {
      clientAccount: string;
      leadName: string;
      email: string;
      phone: string;
      adSource: string;
      monthlyAdBudget: string;
      mode: ProofMode;
    }) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/run-proof", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...payload,
            monthlyAdBudget:
              payload.monthlyAdBudget === ""
                ? ""
                : Number(payload.monthlyAdBudget),
          }),
        });
        const data = (await res.json()) as ProofResponse & { error?: string };

        // 200 and 400 (Pre-CRM Guard) both contain full live execution traces
        if (
          (res.status === 200 || res.status === 400 || res.status === 429) &&
          data.executionId
        ) {
          setResult(data);
          setSessionRuns((prev) => prev + 1);
          if (res.status === 200 && payload.mode === "normal" && payload.email) {
            setRememberedLeadEmail((prev) => prev ?? payload.email);
            setLastValidLead({
              clientAccount: payload.clientAccount,
              leadName: payload.leadName,
              email: payload.email,
              phone: payload.phone,
              adSource: payload.adSource,
              monthlyAdBudget: payload.monthlyAdBudget,
            });
          }
          return;
        }

        setError(data?.error || `Request failed with HTTP ${res.status}.`);
      } catch {
        setError("Network error while calling /api/run-proof.");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Support deep-linked ?preset=... for automated previews and quick sharing
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const presetParam = params.get("preset") as PresetKey | null;
    if (presetParam && PRESETS.some((p) => p.key === presetParam)) {
      const p = PRESETS.find((x) => x.key === presetParam)!;
      const isSeededNormal = p.key === "valid" || p.key === "duplicate";
      const resolvedEmail = isSeededNormal
        ? createUniqueLeadEmail(null)
        : p.email;
      if (isSeededNormal) {
        setRememberedLeadEmail(resolvedEmail);
      }
      setActivePreset(p.key);
      setMode(p.mode);
      setClientAccount(p.clientAccount);
      setLeadName(p.leadName);
      setEmail(resolvedEmail);
      setPhone(p.phone);
      setAdSource(p.adSource);
      setMonthlyAdBudget(p.monthlyAdBudget);
      void executeWorkflow({
        clientAccount: p.clientAccount,
        leadName: p.leadName,
        email: resolvedEmail,
        phone: p.phone,
        adSource: p.adSource,
        monthlyAdBudget: p.monthlyAdBudget,
        mode: p.mode,
      });
    }
  }, [executeWorkflow]);

  const handleSelectPreset = (preset: PresetConfig) => {
    setActivePreset(preset.key);
    setMode(preset.mode);

    let nextPayload: {
      clientAccount: string;
      leadName: string;
      email: string;
      phone: string;
      adSource: string;
      monthlyAdBudget: string;
      mode: ProofMode;
    };

    if (preset.key === "valid") {
      const uniqueEmail = createUniqueLeadEmail(rememberedLeadEmail);
      setRememberedLeadEmail(uniqueEmail);
      nextPayload = {
        clientAccount: preset.clientAccount,
        leadName: preset.leadName,
        email: uniqueEmail,
        phone: preset.phone,
        adSource: preset.adSource,
        monthlyAdBudget: preset.monthlyAdBudget,
        mode: preset.mode,
      };
    } else if (preset.key === "duplicate") {
      if (rememberedLeadEmail) {
        nextPayload = {
          clientAccount: lastValidLead.clientAccount,
          leadName: lastValidLead.leadName,
          email: rememberedLeadEmail,
          phone: lastValidLead.phone,
          adSource: lastValidLead.adSource,
          monthlyAdBudget: lastValidLead.monthlyAdBudget,
          mode: preset.mode,
        };
      } else {
        // No New High-Intent Lead run yet: run a clean unique lead (and
        // remember it) so the next Duplicate Lead Click is caught by EC2.
        const uniqueEmail = createUniqueLeadEmail(null);
        setRememberedLeadEmail(uniqueEmail);
        nextPayload = {
          clientAccount: preset.clientAccount,
          leadName: preset.leadName,
          email: uniqueEmail,
          phone: preset.phone,
          adSource: preset.adSource,
          monthlyAdBudget: preset.monthlyAdBudget,
          mode: "normal",
        };
      }
    } else {
      nextPayload = {
        clientAccount: preset.clientAccount,
        leadName: preset.leadName,
        email: preset.email,
        phone: preset.phone,
        adSource: preset.adSource,
        monthlyAdBudget: preset.monthlyAdBudget,
        mode: preset.mode,
      };
    }

    setClientAccount(nextPayload.clientAccount);
    setLeadName(nextPayload.leadName);
    setEmail(nextPayload.email);
    setPhone(nextPayload.phone);
    setAdSource(nextPayload.adSource);
    setMonthlyAdBudget(nextPayload.monthlyAdBudget);

    // Auto-run immediately so clicking a preset feels alive
    void executeWorkflow(nextPayload);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void executeWorkflow({
      clientAccount,
      leadName,
      email,
      phone,
      adSource,
      monthlyAdBudget,
      mode,
    });
  };

  const outcome = result ? getOutcomeMeta(result) : null;
  const OutcomeIcon = outcome?.icon;
  const pipelineNodes = getPipelineNodes(result, loading);
  const isAmberErrorCard =
    result?.blocked || result?.mode === "dead_letter_alert";

  return (
    <section
      id="live-proof"
      aria-labelledby="live-proof-heading"
      className="scroll-mt-20"
    >
      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono-num text-[11px] uppercase tracking-[0.14em] text-[#9A9AA6]">
            02 · Live Migration Proof
          </p>
          <h2
            id="live-proof-heading"
            className="mt-1 text-xl font-semibold tracking-tight text-white sm:text-2xl"
          >
            Test the Live 7-Step Agency Lead Router
          </h2>
        </div>
        <span className="font-mono-num text-xs text-[#9A9AA6]">
          Click any scenario to run live on EC2
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left Panel — Presets + Editable Inputs */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-col rounded-xl border border-[#22222A] bg-[#121216] p-5 lg:col-span-5"
        >
          <p className="mb-2.5 text-xs font-medium text-[#9A9AA6]">
            Scenario Presets (auto-runs on click)
          </p>
          <div className="grid gap-1.5">
            {PRESETS.map((preset) => {
              const isSelected = activePreset === preset.key;
              const isAmber = preset.tone === "amber";
              return (
                <button
                  key={preset.key}
                  type="button"
                  disabled={loading}
                  onClick={() => handleSelectPreset(preset)}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors disabled:cursor-wait ${
                    isSelected
                      ? isAmber
                        ? "border-[#F59E0B]/60 bg-[#0A0A0C] text-white"
                        : "border-[#10B981]/60 bg-[#0A0A0C] text-white"
                      : "border-[#22222A] bg-[#0A0A0C]/60 text-[#9A9AA6] hover:border-[#343440] hover:text-white"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium leading-tight">
                      {preset.label}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#9A9AA6]">
                      {preset.hint}
                    </div>
                  </div>
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      isSelected
                        ? isAmber
                          ? "bg-[#F59E0B]"
                          : "bg-[#10B981]"
                        : "bg-[#22222A]"
                    } ${isSelected && loading ? "animate-ping" : ""}`}
                  />
                </button>
              );
            })}
          </div>

          <div className="my-4 h-px bg-[#22222A]" />

          {/* Editable Sample Lead Fields */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="client-account"
                className="mb-1 block text-[11px] font-medium text-[#9A9AA6]"
              >
                Client Account
              </label>
              <input
                id="client-account"
                type="text"
                value={clientAccount}
                onChange={(e) => setClientAccount(e.target.value)}
                placeholder="e.g. Northstar Dental Group"
                className="w-full rounded-lg border border-[#22222A] bg-[#0A0A0C] px-3 py-2 text-sm text-white placeholder-[#9A9AA6]/60 outline-none focus:border-[#10B981]"
              />
            </div>

            <div>
              <label
                htmlFor="lead-name"
                className="mb-1 block text-[11px] font-medium text-[#9A9AA6]"
              >
                Lead Name
              </label>
              <input
                id="lead-name"
                type="text"
                value={leadName}
                onChange={(e) => setLeadName(e.target.value)}
                placeholder="Sarah Jenkins"
                className="w-full rounded-lg border border-[#22222A] bg-[#0A0A0C] px-3 py-2 text-sm text-white placeholder-[#9A9AA6]/60 outline-none focus:border-[#10B981]"
              />
            </div>

            <div>
              <label
                htmlFor="monthly-budget"
                className="mb-1 block text-[11px] font-medium text-[#9A9AA6]"
              >
                Monthly Ad Budget ($)
              </label>
              <input
                id="monthly-budget"
                type="number"
                value={monthlyAdBudget}
                onChange={(e) => setMonthlyAdBudget(e.target.value)}
                placeholder="5000"
                className="font-mono-num w-full rounded-lg border border-[#22222A] bg-[#0A0A0C] px-3 py-2 text-sm text-white placeholder-[#9A9AA6]/60 outline-none focus:border-[#10B981]"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="lead-email"
                className="mb-1 block text-[11px] font-medium text-[#9A9AA6]"
              >
                Email
              </label>
              <input
                id="lead-email"
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="sarah@example.com"
                className="font-mono-num w-full rounded-lg border border-[#22222A] bg-[#0A0A0C] px-3 py-2 text-sm text-white placeholder-[#9A9AA6]/60 outline-none focus:border-[#10B981]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-[#10B981] px-4 py-2.5 text-sm font-semibold text-[#0A0A0C] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Running on EC2…
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                Run Live Workflow
              </>
            )}
          </button>
        </form>

        {/* Right Panel — Business-Readable Execution Receipt */}
        <div className="flex flex-col rounded-xl border border-[#22222A] bg-[#121216] p-5 lg:col-span-7">
          {/* Live Session Savings Ticker */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#22222A] bg-[#0A0A0C] px-3.5 py-2 font-mono-num text-[11px]">
            <span className="text-[#9A9AA6]">
              Session runs:{" "}
              <strong className="font-medium text-white">{sessionRuns}</strong>{" "}
              · Zapier tasks avoided:{" "}
              <strong className="font-medium text-white">
                {sessionRuns * 7}
              </strong>{" "}
              · n8n cost:{" "}
              <strong className="font-medium text-[#10B981]">$0.00</strong>
            </span>
            <div className="flex items-center gap-3 text-[#9A9AA6]">
              <span>
                Exec{" "}
                <strong className="font-medium text-white">
                  #{result?.executionId ?? "—"}
                </strong>
              </span>
              <span>
                <strong className="font-medium text-white">
                  {result ? `${result.latencyMs} ms` : "—"}
                </strong>
              </span>
            </div>
          </div>

          {/* Visual 5-Node Pipeline Strip */}
          <PipelineStrip nodes={pipelineNodes} loading={loading} />

          {error && (
            <div className="mt-4 rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/5 p-4 text-sm text-white">
              <p className="font-medium text-[#F59E0B]">
                Upstream request failed
              </p>
              <p className="mt-1 text-xs text-[#9A9AA6]">{error}</p>
            </div>
          )}

          {!result && !error && !loading && (
            <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-[#22222A] bg-[#0A0A0C]/40 p-8 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#22222A] bg-[#121216] text-[#10B981]">
                <Play className="h-4 w-4 fill-current" />
              </div>
              <p className="mt-3 text-sm font-medium text-white">
                Ready to execute on live EC2 n8n
              </p>
              <p className="mt-1 max-w-sm text-xs text-[#9A9AA6]">
                Click any scenario on the left to watch all 5 pipeline nodes
                light up with a real execution ID, latency, and CRM payload.
              </p>
            </div>
          )}

          {loading && !result && (
            <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-lg border border-[#10B981]/30 bg-[#0A0A0C]/60 p-8 text-center animate-pulse">
              <Loader2 className="h-6 w-6 animate-spin text-[#10B981]" />
              <p className="mt-3 text-sm font-medium text-white">
                Executing live workflow on EC2…
              </p>
              <p className="mt-1 text-xs text-[#9A9AA6]">
                Waiting for real execution trace &amp; latency receipt.
              </p>
            </div>
          )}

          {result && outcome && OutcomeIcon && (
            <div
              className={`mt-4 flex flex-1 flex-col gap-4 transition-opacity ${
                loading ? "opacity-60" : "opacity-100"
              }`}
            >
              {/* Outcome Banner */}
              <div
                className={`flex flex-wrap items-start justify-between gap-3 rounded-lg border p-4 ${
                  outcome.tone === "amber"
                    ? "border-[#F59E0B]/45 bg-[#F59E0B]/[0.06]"
                    : "border-[#10B981]/35 bg-[#0A0A0C]"
                }`}
              >
                <div className="flex items-start gap-3">
                  <OutcomeIcon
                    className={`mt-0.5 h-5 w-5 shrink-0 ${
                      outcome.tone === "amber"
                        ? "text-[#F59E0B]"
                        : "text-[#10B981]"
                    }`}
                  />
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      {outcome.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#9A9AA6]">
                      {outcome.subtitle}
                    </p>
                  </div>
                </div>
                <span
                  className={`font-mono-num shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                    outcome.tone === "amber"
                      ? "border-[#F59E0B]/50 bg-[#F59E0B]/10 text-[#F59E0B]"
                      : "border-[#10B981]/40 bg-[#10B981]/10 text-[#10B981]"
                  }`}
                >
                  {outcome.badge}
                </span>
              </div>

              {/* Execution Steps Timeline */}
              <div>
                <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.12em] text-[#9A9AA6]">
                  Execution Steps
                </p>
                <ol className="divide-y divide-[#22222A] overflow-hidden rounded-lg border border-[#22222A] bg-[#0A0A0C]">
                  {result.steps.map((s) => (
                    <li
                      key={`${s.step}-${s.name}`}
                      className="flex flex-col gap-1 px-3.5 py-2.5 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span className="font-mono-num mt-0.5 text-[11px] text-[#9A9AA6]">
                          0{s.step}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-medium text-white">
                              {s.name}
                            </span>
                            <StepStatusPill status={s.status} />
                          </div>
                          <p className="mt-0.5 break-words text-xs text-[#9A9AA6]">
                            {s.detail}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono-num shrink-0 pl-6 text-[11px] text-[#9A9AA6] sm:pl-0">
                        {s.durationMs} ms
                      </span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Compact CRM Record / Alert / Validation Errors Card */}
              <div className="grid gap-3 sm:grid-cols-2">
                {result.crmPayload ? (
                  <div className="rounded-lg border border-[#22222A] bg-[#0A0A0C] p-3.5">
                    <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#9A9AA6]">
                      CRM Record
                    </p>
                    <dl className="mt-2 space-y-1.5 text-xs">
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#9A9AA6]">Action</dt>
                        <dd className="font-mono-num text-right text-white">
                          {result.crmPayload.action}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#9A9AA6]">Account</dt>
                        <dd className="truncate text-right text-white">
                          {result.crmPayload.account}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#9A9AA6]">Contact</dt>
                        <dd className="truncate text-right text-white">
                          {result.crmPayload.contactName}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#9A9AA6]">Tier / Budget</dt>
                        <dd className="font-mono-num text-right text-[#10B981]">
                          {result.crmPayload.tier} · $
                          {result.crmPayload.monthlyAdBudget?.toLocaleString()}
                        </dd>
                      </div>
                    </dl>
                  </div>
                ) : (
                  <div className="rounded-lg border border-[#F59E0B]/35 bg-[#F59E0B]/[0.05] p-3.5">
                    <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#F59E0B]">
                      CRM Protection
                    </p>
                    <p className="mt-2 text-xs font-medium text-white">
                      No CRM write executed.
                    </p>
                    <p className="mt-1 text-xs text-[#9A9AA6]">
                      Payload stopped by the Pre-CRM Guard before touching
                      client data.
                    </p>
                  </div>
                )}

                {result.errors && result.errors.length > 0 ? (
                  <div
                    className={`rounded-lg border p-3.5 ${
                      isAmberErrorCard
                        ? "border-[#F59E0B]/40 bg-[#F59E0B]/[0.05]"
                        : "border-[#22222A] bg-[#0A0A0C]"
                    }`}
                  >
                    <p
                      className={`text-[11px] font-medium uppercase tracking-[0.12em] ${
                        isAmberErrorCard ? "text-[#F59E0B]" : "text-[#9A9AA6]"
                      }`}
                    >
                      {result.mode === "dead_letter_alert"
                        ? "Dead-Letter Alert"
                        : "Validation Errors Caught"}
                    </p>
                    <ul className="mt-2 space-y-1 text-xs text-white">
                      {result.errors.map((errMsg, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span
                            className={`mt-1.5 h-1 w-1 shrink-0 rounded-full ${
                              isAmberErrorCard ? "bg-[#F59E0B]" : "bg-[#9A9AA6]"
                            }`}
                          />
                          <span className="break-words">{errMsg}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : result.alertPayload ? (
                  <div
                    className={`rounded-lg border p-3.5 ${
                      result.mode === "dead_letter_alert"
                        ? "border-[#F59E0B]/40 bg-[#F59E0B]/[0.05]"
                        : "border-[#22222A] bg-[#0A0A0C]"
                    }`}
                  >
                    <p
                      className={`text-[11px] font-medium uppercase tracking-[0.12em] ${
                        result.mode === "dead_letter_alert"
                          ? "text-[#F59E0B]"
                          : "text-[#9A9AA6]"
                      }`}
                    >
                      {result.mode === "dead_letter_alert"
                        ? "Dead-Letter Alert Queued"
                        : "Ops Alert Dispatched"}
                    </p>
                    <p className="mt-2 text-xs text-white">
                      {result.alertPayload.summary}
                    </p>
                    <p className="font-mono-num mt-1.5 text-[11px] text-[#9A9AA6]">
                      Channel: {result.alertPayload.channel}
                    </p>
                  </div>
                ) : null}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
