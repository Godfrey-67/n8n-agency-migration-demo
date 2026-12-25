export type ProofMode =
  | "normal"
  | "bad_payload"
  | "crm_timeout_retry"
  | "dead_letter_alert";

export interface ProofRequestPayload {
  leadName: string;
  email: string;
  phone: string;
  adSource: string;
  clientAccount: string;
  monthlyAdBudget: number | string;
  mode: ProofMode;
}

export interface ProofStep {
  step: number;
  name: string;
  status: "ok" | "blocked" | "stopped" | "retried" | "failed" | "alerted" | string;
  detail: string;
  durationMs: number;
}

export interface NormalizedLead {
  leadName: string;
  email: string;
  phone: string;
  adSource: string;
  clientAccount: string;
  monthlyAdBudget: number | null;
}

export interface CrmPayload {
  targetSystem?: string;
  action?: string;
  idempotencyKey?: string;
  account?: string;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  source?: string;
  monthlyAdBudget?: number;
  tier?: string;
  tags?: string[];
}

export interface AlertPayload {
  channel?: string;
  severity?: string;
  recipientRole?: string;
  summary?: string;
  executionId?: string;
  recovered?: boolean;
  attempts?: number;
  type?: string;
  retriesExhausted?: number;
  droppedLeads?: number;
  triggeredAt?: string;
  reason?: string;
  replayablePayload?: {
    clientAccount?: string;
    lead?: NormalizedLead;
    crmPayload?: CrmPayload;
    idempotencyKey?: string;
  };
}

export interface ProofResponse {
  ok: boolean;
  blocked: boolean;
  executionId: string;
  serverTimestamp: string;
  latencyMs: number;
  mode: ProofMode;
  deduplicated: boolean;
  zapierTasksEquivalent: number;
  tier: string | null;
  normalizedLead: NormalizedLead | null;
  crmPayload: CrmPayload | null;
  alertPayload: AlertPayload | null;
  errors: string[];
  steps: ProofStep[];
}
