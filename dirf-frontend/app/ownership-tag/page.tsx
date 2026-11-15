"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

export default function OwnershipTagPage() {
  const router = useRouter();
  const ownershipData = {
    ownershipStatus: "Verified",
    owner: "Lubaba Basri",
    source: "Voice Profile",
    origin: "DIRF Gateway",
    traceId: "DIRF-92831",
    decision: "ALLOW",
    confidence: "High",
  };
  
  return (
    <div className="bg-[#F8F9FC] text-[#1E293B] font-sans antialiased flex h-screen overflow-hidden">
      {/* ===== SIDEBAR ===== */}
      <aside className="fixed h-full w-[260px] left-0 top-0 border-r border-[#E2E8F0] shadow-sm bg-white flex flex-col py-4 px-3 overflow-y-auto z-50">
        {/* Logo */}
        <div className="px-4 mb-6 flex items-center justify-center">
          <div className="text-xl font-bold text-[#4648d4]">
            DIRF Gateway
          </div>
        </div>

        {/* New Permission Button */}
        <div className="px-4 mb-6">
          <button
            onClick={() => router.push("/consent")}
            className="w-full bg-[#4648d4] hover:bg-[#6063ee] text-white py-2 px-4 rounded-md text-sm font-medium transition-colors duration-200 shadow-sm flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">
              add
            </span>
            New Permission
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-[2px]">
          {[
            { icon: "dashboard", label: "Dashboard", href: "/dashboard" },
            { icon: "fingerprint", label: "Identity Registry", href: "/consent" },
            { icon: "warning", label: "Security Alerts", href: "/alerts" },
            { icon: "gavel", label: "Provenance Tags", href: "/ownership-tag", active: true },
            { icon: "fact_check", label: "AI Training Gate", href: "/training-authorization" },
          ].map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-2 rounded-md text-sm font-medium transition-colors duration-200 ${
                item.active
                  ? "text-[#4648d4] font-bold border-l-4 border-[#4648d4] bg-[#f2f3ff]"
                  : "text-[#5c5f61] hover:bg-[#f2f3ff]"
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">
                {item.icon}
              </span>
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Footer Links */}
        <div className="mt-auto pt-4 border-t border-[#E2E8F0] space-y-[2px]">
          {[
            { icon: "help", label: "Support" },
            { icon: "description", label: "Documentation" },
          ].map((item) => (
            <a
              key={item.label}
              href="#"
              className="flex items-center gap-3 px-4 py-2 rounded-md text-sm font-medium text-[#5c5f61] hover:bg-[#f2f3ff] transition-colors duration-200"
            >
              <span className="material-symbols-outlined text-[20px]">
                {item.icon}
              </span>
              {item.label}
            </a>
          ))}
        </div>
      </aside>

      {/* ===== MAIN CONTENT ===== */}
      <div className="flex-1 flex flex-col ml-[260px] h-screen overflow-hidden">
        {/* ===== TOP BAR ===== */}
        <header className="sticky top-0 w-full z-40 border-b border-[#E2E8F0] bg-white flex items-center justify-between px-6 h-16 shadow-sm">
          {/* Search */}
          <div className="flex-1 flex items-center">
            <div className="relative w-full max-w-sm">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#5c5f61] text-[20px]">
                search
              </span>

              <input
                type="text"
                placeholder="Search..."
                className="w-full pl-10 pr-3 py-1.5 rounded border border-[#E2E8F0] bg-white focus:ring-2 focus:ring-[#4648d4]/20 outline-none text-sm text-[#1E293B] placeholder:text-[#c5c6c9] transition-all"
              />
            </div>
          </div>

          {/* Center Navigation */}
          <nav className="hidden md:flex flex-1 justify-center gap-8 h-full items-end">
            {["Overview", "Reports", "Audits"].map((item, index) => (
              <a
                key={item}
                href="#"
                className={
                  index === 0
                    ? "text-sm font-medium pb-3 border-b-2 text-[#4648d4] border-[#4648d4] transition-all"
                    : "text-sm font-medium pb-3 border-b-2 text-[#5c5f61] border-transparent hover:border-[#4648d4]/50 hover:text-[#4648d4] transition-all"
                }
              >
                {item}
              </a>
            ))}
          </nav>

          {/* Right Actions */}
          <div className="flex-1 flex items-center justify-end gap-3">
            <button className="text-[#5c5f61] hover:text-[#4648d4] p-1.5 rounded-full hover:bg-[#f2f3ff] transition-colors">
              <span className="material-symbols-outlined text-[22px]">
                notifications
              </span>
            </button>

            <button className="text-[#5c5f61] hover:text-[#4648d4] p-1.5 rounded-full hover:bg-[#f2f3ff] transition-colors">
              <span className="material-symbols-outlined text-[22px]">
                help_outline
              </span>
            </button>

            <button className="bg-white border border-[#E2E8F0] text-[#1E293B] px-4 py-1.5 rounded text-sm font-medium hover:bg-[#f2f3ff] transition-colors shadow-sm">
              Invite Team
            </button>
          </div>
        </header>

        {/* ===== MAIN CONTENT ===== */}
        <main className="flex-1 overflow-y-auto bg-[#F8F9FC] p-6">
          <div className="max-w-[1100px] mx-auto space-y-6">
            {/* Page Header */}
            <div className="mb-4">
              <h2 className="text-3xl font-bold text-[#1E293B] tracking-tight mb-1">
                Source Ownership
              </h2>

              <p className="text-lg text-[#5c5f61]">
                View ownership and traceability information for AI-generated
                output.
              </p>
            </div>

            {/* ===== OWNERSHIP STATUS ===== */}
            <section className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.4)]"></div>

                  <div>
                    <h3 className="text-xl font-semibold text-[#1E293B]">
                      Source Ownership Verified
                    </h3>

                    <p className="text-sm text-[#5c5f61] mt-1">
                      The source ownership information has been verified.
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]"></span>
                  {ownershipData.ownershipStatus}
                </span>
              </div>

              {/* Ownership Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Owner */}
                <div className="border border-[#E2E8F0] rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="material-symbols-outlined text-[#4648d4] text-[20px]">
                      person
                    </span>

                    <p className="text-sm font-medium text-[#5c5f61]">
                      Owner
                    </p>
                  </div>

                  <p className="text-lg font-semibold text-[#1E293B]">
                    {ownershipData.owner}
                  </p>
                </div>

                {/* Source */}
                <div className="border border-[#E2E8F0] rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="material-symbols-outlined text-[#4648d4] text-[20px]">
                      audio_file
                    </span>

                    <p className="text-sm font-medium text-[#5c5f61]">
                      Source
                    </p>
                  </div>

                  <p className="text-lg font-semibold text-[#1E293B]">
                    {ownershipData.source}
                  </p>
                </div>

                {/* Origin */}
                <div className="border border-[#E2E8F0] rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="material-symbols-outlined text-[#4648d4] text-[20px]">
                      account_tree
                    </span>

                    <p className="text-sm font-medium text-[#5c5f61]">
                      Origin
                    </p>
                  </div>

                  <p className="text-lg font-semibold text-[#1E293B]">
                    {ownershipData.origin}
                  </p>
                </div>
              </div>
            </section>

            {/* ===== TRACEABILITY INFORMATION ===== */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Ownership Metadata */}
              <section className="lg:col-span-2 bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm">
                <div className="flex items-center gap-3 mb-5">
                  <span className="material-symbols-outlined text-[#4648d4] text-[24px]">
                    sell
                  </span>

                  <div>
                    <h3 className="text-xl font-semibold text-[#1E293B]">
                      Ownership Metadata
                    </h3>

                    <p className="text-sm text-[#5c5f61]">
                      Information attached to the AI output
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between py-3 border-b border-[#E2E8F0]">
                    <span className="text-sm text-[#5c5f61]">
                      Ownership Status
                    </span>

                    <span className="text-sm font-medium text-[#10B981]">
                      {ownershipData.ownershipStatus}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-3 border-b border-[#E2E8F0]">
                    <span className="text-sm text-[#5c5f61]">
                      Detection Decision
                    </span>

                    <span className="text-sm font-medium text-[#10B981]">
                      {ownershipData.decision}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-3">
                    <span className="text-sm text-[#5c5f61]">
                      Confidence
                    </span>

                    <span className="text-sm font-medium text-[#1E293B]">
                      {ownershipData.confidence}
                    </span>
                  </div>
                </div>
              </section>

              {/* Trace ID */}
              <section className="bg-[#f2f3ff] rounded-lg border border-[#E2E8F0] p-6">
                <span className="material-symbols-outlined text-[#4648d4] text-[28px] mb-3">
                  fingerprint
                </span>

                <h3 className="text-lg font-semibold text-[#1E293B] mb-2">
                  Traceability
                </h3>

                <p className="text-sm text-[#5c5f61] leading-6">
                  This identifier can be used to trace the output back to its
                  registered source.
                </p>

                <div className="mt-5 p-3 bg-white border border-[#E2E8F0] rounded-md">
                  <p className="text-xs text-[#5c5f61] mb-1">
                    Trace ID
                  </p>

                  <p className="text-sm font-semibold text-[#4648d4] break-all">
                    {ownershipData.traceId}
                  </p>
                </div>
              </section>
            </div>

            {/* ===== VERIFICATION MESSAGE ===== */}
            <section className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm">
              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-[#10B981] text-[24px]">
                  check_circle
                </span>

                <div>
                  <h3 className="text-lg font-semibold text-[#1E293B]">
                    Source Successfully Verified
                  </h3>

                  <p className="text-sm text-[#5c5f61] mt-1 leading-6">
                    The AI output is linked to a verified source and contains
                    ownership information that can be used for traceability.
                  </p>
                </div>
              </div>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}