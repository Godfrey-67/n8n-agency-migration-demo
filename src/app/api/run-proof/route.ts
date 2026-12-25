import { NextRequest, NextResponse } from "next/server";

const ALLOWED_MODES = new Set([
  "normal",
  "bad_payload",
  "crm_timeout_retry",
  "dead_letter_alert",
]);

export async function POST(req: NextRequest) {
  const webhookUrl = process.env.N8N_MIGRATION_WEBHOOK_URL;
  if (!webhookUrl) {
    return NextResponse.json(
      {
        ok: false,
        blocked: false,
        error: "Server is missing N8N_MIGRATION_WEBHOOK_URL configuration.",
      },
      { status: 500 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, blocked: true, errors: ["Invalid JSON request body."] },
      { status: 400 }
    );
  }

  const rawMode = typeof body.mode === "string" ? body.mode.trim() : "normal";
  const mode = ALLOWED_MODES.has(rawMode) ? rawMode : "normal";

  const payload = {
    leadName: body.leadName ?? "",
    email: body.email ?? "",
    phone: body.phone ?? "",
    adSource: body.adSource ?? "Meta Ads",
    clientAccount: body.clientAccount ?? "",
    monthlyAdBudget: body.monthlyAdBudget ?? "",
    mode,
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const upstream = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
      cache: "no-store",
    });

    const data = await upstream.json().catch(() => null);

    // Pass through 200 and 400 (Pre-CRM Guard) cleanly so the UI renders the real execution trace.
    if (upstream.status === 200 || upstream.status === 400 || upstream.status === 429) {
      if (data && typeof data === "object") {
        return NextResponse.json(data, { status: upstream.status });
      }
    }

    return NextResponse.json(
      {
        ok: false,
        blocked: false,
        error: `Upstream n8n webhook returned unexpected status ${upstream.status}.`,
      },
      { status: 502 }
    );
  } catch (err) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    return NextResponse.json(
      {
        ok: false,
        blocked: false,
        error: isAbort
          ? "Live n8n server timed out after 12s. Please try again."
          : "Unable to reach the live n8n server.",
      },
      { status: 502 }
    );
  } finally {
    clearTimeout(timeout);
  }
}
