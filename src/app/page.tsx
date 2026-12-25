import { ArrowDown } from "lucide-react";
import { MigrationDemoClient } from "@/components/MigrationDemoClient";

const CONTACT_EMAIL =
  process.env.NEXT_PUBLIC_CONTACT_EMAIL || "hello@example.com";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#0A0A0C] text-white">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-[#22222A] bg-[#0A0A0C]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <span className="whitespace-nowrap text-sm font-medium tracking-tight text-white">
            <span className="sm:hidden">
              Godfrey <span className="text-[#9A9AA6]">·</span> n8n
            </span>
            <span className="hidden sm:inline">
              Godfrey <span className="text-[#9A9AA6]">·</span> n8n Migration
              Systems
            </span>
          </span>
          <div className="flex shrink-0 items-center gap-3 sm:gap-4">
            <span className="hidden items-center gap-2 text-xs text-[#9A9AA6] sm:inline-flex">
              <span className="h-2 w-2 rounded-full bg-[#10B981]" />
              Live Server
            </span>
            <a
              href="#offer"
              className="whitespace-nowrap rounded-lg border border-[#22222A] bg-[#121216] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:border-[#10B981]/60"
            >
              Claim Free 1-Zap Rebuild
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-10 sm:gap-14 sm:px-6 sm:py-14">
        {/* Hero */}
        <section className="max-w-4xl">
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
            Cut your agency&apos;s Zapier bill by 80%+ without breaking client
            workflows.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#9A9AA6]">
            Calculate what per-task pricing is costing you, then test a live
            7-step agency lead router running on a $15/mo self-hosted n8n
            server.
          </p>

          {/* Dual CTA Buttons */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href="#live-proof"
              className="inline-flex items-center gap-2 rounded-lg bg-[#10B981] px-4 py-2.5 text-sm font-semibold text-[#0A0A0C] transition-opacity hover:opacity-90"
            >
              Test the Live Pipeline
              <ArrowDown className="h-4 w-4" />
            </a>
            <a
              href="#offer"
              className="inline-flex items-center rounded-lg border border-[#22222A] bg-[#121216] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:border-[#10B981]/60"
            >
              Claim Free 1-Zap Rebuild
            </a>
          </div>

          {/* 3-Step Horizontal Guide Strip */}
          <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-[#22222A] bg-[#121216] px-4 py-3 text-xs text-[#9A9AA6]">
            <span>
              <strong className="font-mono-num mr-1.5 font-medium text-[#10B981]">
                01
              </strong>
              Estimate your Zapier waste
            </span>
            <span className="hidden text-[#9A9AA6]/50 sm:inline">·</span>
            <span>
              <strong className="font-mono-num mr-1.5 font-medium text-[#10B981]">
                02
              </strong>
              Run a real n8n replacement
            </span>
            <span className="hidden text-[#9A9AA6]/50 sm:inline">·</span>
            <span>
              <strong className="font-mono-num mr-1.5 font-medium text-[#10B981]">
                03
              </strong>
              Send 1 Zap for a free 48h rebuild
            </span>
          </div>
        </section>

        {/* Synced Sections 01, 02 & 03 */}
        <MigrationDemoClient contactEmail={CONTACT_EMAIL} />
      </main>
    </div>
  );
}
