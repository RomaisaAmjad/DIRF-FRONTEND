"use client";

import { useRouter } from "next/navigation";

export default function TrainingAuthorizationPage() {
  const router = useRouter();
import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

const REASON_EXPLANATIONS: Record<string, string> = {
  CONSENT_MISSING: "Consent record is missing for this identity subject.",
  CONSENT_NOT_GRANTED: "Consent has not been granted or has been revoked.",
  TRAINING_NOT_PERMITTED: "AI training is not permitted for this identity.",
  CONSENT_EXPIRED: "Consent validity period has expired.",
  CONSENT_STALE_REAFFIRM_REQUIRED: "Consent is older than 180 days and requires user reaffirmation.",
  DATA_STALE: "The source data is too old (> 90 days) or capture date is missing and must be refreshed.",
};

function TrainingAuthorizationContent() {
  const searchParams = useSearchParams();
  const initialSubjectId = searchParams.get("subjectId") || "";

  const [inputSubjectId, setInputSubjectId] = useState(initialSubjectId);
  const [activeSubjectId, setActiveSubjectId] = useState("");
  const [loading, setLoading] = useState(false);
  const [checked, setChecked] = useState(false);
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastVerified, setLastVerified] = useState<string | null>(null);

  const checkAuthorization = async (subjectIdToCheck: string) => {
    const trimmed = subjectIdToCheck.trim();
    if (!trimmed) {
      setErrorMessage("Please enter a valid Subject ID.");
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    setErrorCode(null);
    setActiveSubjectId(trimmed);

    try {
      const response = await fetch("/api/training-authorization", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjectId: trimmed }),
      });

      const data = await response.json();
      const nowFormatted = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });

      setLastVerified(`Today, ${nowFormatted}`);
      setChecked(true);

      if (response.ok && data?.authorized === true) {
        setAuthorized(true);
        setErrorCode(null);
      } else {
        setAuthorized(false);
        setErrorCode(data?.code || null);
        setErrorMessage(
          REASON_EXPLANATIONS[data?.code] || data?.error || "Training authorization check failed."
        );
      }
    } catch (err) {
      setChecked(true);
      setAuthorized(false);
      setErrorCode("NETWORK_ERROR");
      setErrorMessage(
        err instanceof Error ? err.message : "Unable to connect to DIRF backend."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialSubjectId) {
      checkAuthorization(initialSubjectId);
    }
  }, [initialSubjectId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    checkAuthorization(inputSubjectId);
  };

  const logoUrl =
    "https://lh3.googleusercontent.com/aida-public/AB6AXuAVflrJ2ebcQ3qr7Y2_Fb9bQdVRERpkGRXxecZmwjH093oAPVWSMAqyUrNHgXc-kHRGNdYFRxMh8e43dU0KhLeqtA10cumRUPTSsApzl2CX0au2oDF8V38QWjvK4S_e0o1KbSAXT69j_p_0pVvbZYe98vruylAqDGK_zzdcu7_IWxIDDd_ps1Ug75MSnmisJ__ddSzJmmlnUulWimgHa7Wjd8xuWHN47L8731-UHzwuXFozU-Aesxpb9GrAY7vPrCWLIA";

  const getConsentStatusText = () => {
    if (!checked) return "Unchecked";
    if (authorized) return "Valid & Granted";
    if (errorCode === "CONSENT_MISSING") return "Missing";
    if (errorCode === "CONSENT_NOT_GRANTED") return "Not Granted / Revoked";
    if (errorCode === "TRAINING_NOT_PERMITTED") return "Not Permitted";
    if (errorCode === "CONSENT_EXPIRED") return "Expired";
    if (errorCode === "CONSENT_STALE_REAFFIRM_REQUIRED") return "Reaffirmation Required";
    if (errorCode === "DATA_STALE") return "Valid (Data Stale)";
    return "Invalid";
  };

  const getDataFreshnessText = () => {
    if (!checked) return "Unchecked";
    if (authorized) return "Up to date (≤ 90d)";
    if (errorCode === "DATA_STALE") return "Stale (> 90 days)";
    return "N/A";
  };

  const getAuthorizationStateText = () => {
    if (!checked) return "Unchecked";
    if (authorized) return "Active";
    return "Denied";
  };

  return (
    <div className="bg-[#F8F9FC] text-[#1E293B] font-sans antialiased flex h-screen overflow-hidden">
      {/* ===== SIDEBAR ===== */}
      <aside className="fixed h-full w-[260px] left-0 top-0 border-r border-[#E2E8F0] shadow-sm bg-white flex flex-col py-4 px-3 overflow-y-auto z-50">
        {/* Logo */}
        <div className="px-4 mb-6 flex items-center justify-center">
          <img
            src={logoUrl}
            alt="DIRF Gateway Logo"
            className="h-12 w-auto object-contain"
          />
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
            { icon: "gavel", label: "Provenance Tags", href: "/ownership-tag" },
            { icon: "fact_check", label: "AI Training Gate", href: "/training-authorization", active: true },
            { icon: "school", label: "Training Authorization", href: "/training-authorization", active: true },
            { icon: "fingerprint", label: "Source Ownership", href: "/ownership-tag" },
            { icon: "security", label: "Security Alerts", href: "/alerts" },
            { icon: "history", label: "Behavioral Memory", href: "/behavioral-memory" },
            { icon: "gavel", label: "Framework Rights", href: "#" },
            { icon: "hub", label: "Integrations", href: "#" },
            { icon: "settings", label: "Settings", href: "#" },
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
          {/* Left: Search */}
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

          {/* Center: Nav Links */}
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

          {/* Right: Actions */}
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

        {/* ===== MAIN CONTENT SCROLLABLE ===== */}
        <main className="flex-1 overflow-y-auto bg-[#F8F9FC] p-6">
          <div className="max-w-[1280px] mx-auto space-y-6">
            {/* Page Header */}
            <div className="mb-4">
              <h2 className="text-3xl font-bold text-[#1E293B] tracking-tight mb-1">
                Training Authorization
              </h2>

              <p className="text-lg text-[#5c5f61]">
                Verify live authorization gate and consent freshness for AI model training.
              </p>
            </div>

            {/* ===== SUBJECT ID INPUT SECTION ===== */}
            <section className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-4">
                <span className="material-symbols-outlined text-[#4648d4] text-[24px]">
                  fingerprint
                </span>
                <div>
                  <h3 className="text-xl font-semibold text-[#1E293B]">
                    Query Identity Subject
                  </h3>
                  <p className="text-sm text-[#5c5f61] mt-1">
                    Enter the Subject UUID to evaluate training authorization rules against real backend data.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col md:flex-row gap-3 items-start md:items-center">
                <input
                  type="text"
                  placeholder="Enter Subject UUID (e.g. 6332cbf5-47a1-4399-959c-25451a39ba4d)"
                  value={inputSubjectId}
                  onChange={(e) => setInputSubjectId(e.target.value)}
                  className="block w-full text-sm text-[#1E293B] border border-[#E2E8F0] rounded-md p-2.5 bg-white font-mono placeholder:font-sans placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4648d4]/20"
                />

                <button
                  type="submit"
                  disabled={loading || !inputSubjectId.trim()}
                  className="whitespace-nowrap bg-[#4648d4] hover:bg-[#6063ee] disabled:opacity-60 disabled:cursor-not-allowed text-white px-5 py-2.5 rounded-md text-sm font-medium transition-colors shadow-sm flex items-center gap-2"
                >
                  {loading ? (
                    <>
                      <span className="material-symbols-outlined animate-spin text-[18px]">
                        progress_activity
                      </span>
                      Checking...
                    </>
                  ) : (
                    "Check Authorization"
                  )}
                </button>
              </form>

              {activeSubjectId && (
                <p className="text-xs text-[#5c5f61] mt-2">
                  Active Query Subject: <span className="font-mono text-[#1E293B]">{activeSubjectId}</span>
                </p>
              )}
            </section>

            {/* ===== AUTHORIZATION STATUS ===== */}
            <section className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-3 h-3 rounded-full ${
                      !checked
                        ? "bg-[#94A3B8]"
                        : authorized
                        ? "bg-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.4)]"
                        : "bg-[#EF4444] shadow-[0_0_8px_rgba(239,68,68,0.4)]"
                    }`}
                  ></div>

                  <div>
                    <h3 className="text-xl font-semibold text-[#1E293B]">
                      {!checked
                        ? "Training Authorization Unverified"
                        : authorized
                        ? "Training Authorized"
                        : "Training Not Authorized"}
                    </h3>

                    <p className="text-sm text-[#5c5f61] mt-1">
                      {!checked
                        ? "Enter a subject ID above to evaluate authorization against the 6 compliance rules."
                        : authorized
                        ? "The subject has valid consent and fresh data. AI training is approved."
                        : errorMessage || "Training authorization failed compliance evaluation."}
                    </p>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${
                    !checked
                      ? "border-[#94A3B8]/30 bg-[#94A3B8]/10 text-[#64748B]"
                      : authorized
                      ? "border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981]"
                      : "border-[#EF4444]/30 bg-[#EF4444]/10 text-[#EF4444]"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      !checked
                        ? "bg-[#94A3B8]"
                        : authorized
                        ? "bg-[#10B981]"
                        : "bg-[#EF4444]"
                    }`}
                  ></span>
                  {!checked
                    ? "Pending"
                    : authorized
                    ? "Authorized"
                    : errorCode || "Denied"}
                </span>
              </div>

              {/* Status Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Consent Status */}
                <div className="border border-[#E2E8F0] rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="material-symbols-outlined text-[#4648d4] text-[20px]">
                      verified_user
                    </span>

                    <p className="text-sm font-medium text-[#5c5f61]">
                      Consent Status
                    </p>
                  </div>

                  <p
                    className={`text-lg font-semibold ${
                      !checked
                        ? "text-[#64748B]"
                        : authorized
                        ? "text-[#1E293B]"
                        : "text-[#EF4444]"
                    }`}
                  >
                    {getConsentStatusText()}
                  </p>
                </div>

                {/* Data Freshness */}
                <div className="border border-[#E2E8F0] rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="material-symbols-outlined text-[#4648d4] text-[20px]">
                      database
                    </span>

                    <p className="text-sm font-medium text-[#5c5f61]">
                      Data Freshness
                    </p>
                  </div>

                  <p
                    className={`text-lg font-semibold ${
                      !checked
                        ? "text-[#64748B]"
                        : authorized
                        ? "text-[#1E293B]"
                        : errorCode === "DATA_STALE"
                        ? "text-[#EF4444]"
                        : "text-[#64748B]"
                    }`}
                  >
                    {getDataFreshnessText()}
                  </p>
                </div>

                {/* Gate Decision */}
                <div className="border border-[#E2E8F0] rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="material-symbols-outlined text-[#4648d4] text-[20px]">
                      gavel
                    </span>

                    <p className="text-sm font-medium text-[#5c5f61]">
                      Gate Decision
                    </p>
                  </div>

                  <p
                    className={`text-lg font-semibold ${
                      !checked
                        ? "text-[#64748B]"
                        : authorized
                        ? "text-[#10B981]"
                        : "text-[#EF4444]"
                    }`}
                  >
                    {!checked ? "Pending" : authorized ? "ALLOW" : "DENY"}
                  </p>
                </div>

                {/* Last Verified */}
                <div className="border border-[#E2E8F0] rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="material-symbols-outlined text-[#4648d4] text-[20px]">
                      verified
                    </span>

                    <p className="text-sm font-medium text-[#5c5f61]">
                      Last Verified
                    </p>
                  </div>

                  <p className="text-lg font-semibold text-[#1E293B]">
                    {lastVerified || "Not verified yet"}
                  </p>
                </div>
              </div>
            </section>

            {/* ===== AUTHORIZATION INFORMATION ===== */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Training Permission */}
              <section className="lg:col-span-2 bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm">
                <div className="flex items-center gap-3 mb-5">
                  <span className="material-symbols-outlined text-[#4648d4] text-[24px]">
                    school
                  </span>

                  <div>
                    <h3 className="text-xl font-semibold text-[#1E293B]">
                      Training Permission & Rules
                    </h3>

                    <p className="text-sm text-[#5c5f61]">
                      Evaluated against DIRF Module 7 governance rules
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between py-3 border-b border-[#E2E8F0]">
                    <span className="text-sm text-[#5c5f61]">
                      Training Purpose
                    </span>

                    <span className="text-sm font-medium text-[#1E293B]">
                      Authorized AI Training
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-3 border-b border-[#E2E8F0]">
                    <span className="text-sm text-[#5c5f61]">
                      Consent Requirement
                    </span>

                    <span
                      className={`text-sm font-medium ${
                        !checked
                          ? "text-[#64748B]"
                          : authorized
                          ? "text-[#10B981]"
                          : "text-[#EF4444]"
                      }`}
                    >
                      {!checked ? "Pending" : authorized ? "Satisfied" : "Unsatisfied"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-3 border-b border-[#E2E8F0]">
                    <span className="text-sm text-[#5c5f61]">
                      Data Freshness (≤ 90 Days)
                    </span>

                    <span
                      className={`text-sm font-medium ${
                        !checked
                          ? "text-[#64748B]"
                          : errorCode === "DATA_STALE"
                          ? "text-[#EF4444]"
                          : authorized
                          ? "text-[#10B981]"
                          : "text-[#64748B]"
                      }`}
                    >
                      {!checked ? "Pending" : errorCode === "DATA_STALE" ? "Expired (>90d)" : "Satisfied"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-3">
                    <span className="text-sm text-[#5c5f61]">
                      Authorization State
                    </span>

                    <span
                      className={`text-sm font-medium ${
                        !checked
                          ? "text-[#64748B]"
                          : authorized
                          ? "text-[#10B981]"
                          : "text-[#EF4444]"
                      }`}
                    >
                      {getAuthorizationStateText()}
                    </span>
                  </div>
                </div>
              </section>

              {/* Authorization Check Action Card */}
              <section className="bg-[#f2f3ff] rounded-lg border border-[#E2E8F0] p-6">
                <span className="material-symbols-outlined text-[#4648d4] text-[28px] mb-3">
                  info
                </span>

                <h3 className="text-lg font-semibold text-[#1E293B] mb-2">
                  Authorization Check
                </h3>

                <p className="text-sm text-[#5c5f61] leading-6">
                  {!checked
                    ? "Enter an identity subject UUID to run the real-time compliance gate."
                    : authorized
                    ? "Training authorization is valid. Both consent permissions and data freshness criteria are satisfied."
                    : errorMessage || "Training authorization rejected by the DIRF compliance engine."}
                </p>

                <div
                  className={`mt-5 flex items-center gap-2 text-sm font-medium ${
                    !checked
                      ? "text-[#64748B]"
                      : authorized
                      ? "text-[#10B981]"
                      : "text-[#EF4444]"
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {!checked
                      ? "pending"
                      : authorized
                      ? "check_circle"
                      : "cancel"}
                  </span>

                  {!checked
                    ? "Awaiting Query"
                    : authorized
                    ? "Ready for Training"
                    : "Not Authorized for Training"}
                </div>
              </section>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default function TrainingAuthorizationPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-[#5c5f61]">Loading Training Authorization...</div>}>
      <TrainingAuthorizationContent />
    </Suspense>
  );
}
