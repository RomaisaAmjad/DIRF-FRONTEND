"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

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



type Provenance = {
  ownerDisplayName?: string;
  ownerOrg?: string;
  sourceType?: string;
  capturedAt?: string;
  chain?: unknown[];
  status?: string;
};

type CloneDetectionResponse = {
  requestId: string;
  subjectId: string | null;
  match: boolean;
  decision: "ALLOW" | "DENY" | "BORDERLINE";
  similarity: number;
  confidence: number;
  thresholds?: {
    match: number;
    borderline: number;
  };
  model?: {
    name: string;
    version: string;
  };
  processedAt?: string;
  provenance: Provenance | null;
};

export default function OwnershipTagPage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [result, setResult] = useState<CloneDetectionResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleVerify = async () => {
    if (!selectedFile) {
      setError("Please select an audio file first.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch("/api/clone-detection", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.error || "Verification failed.");
      }

      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to verify the audio file."
      );
    } finally {
      setLoading(false);
    }
  };

  const provenance = result?.provenance;

  const ownershipStatus =
    provenance && provenance.status !== "no_source_tags"
      ? "Verified"
      : "Not Available";

  const owner = provenance?.ownerDisplayName || "Not Available";
  const source = provenance?.sourceType || "Not Available";
  const origin = provenance?.ownerOrg || "Not Available";

  const similarity = result
    ? `${(result.similarity * 100).toFixed(1)}%`
    : "Not Available";

  const confidence = result
    ? `${(result.confidence * 100).toFixed(1)}%`
    : "Not Available";

  const decision = result?.decision || "Not Available";

  const decisionClass =
    decision === "ALLOW"
      ? "text-[#10B981]"
      : decision === "DENY"
        ? "text-red-500"
        : decision === "BORDERLINE"
          ? "text-amber-500"
          : "text-[#5c5f61]";

  const statusClass =
    ownershipStatus === "Verified"
      ? "text-[#10B981]"
      : "text-[#5c5f61]";

  return (
    <div className="bg-[#F8F9FC] text-[#1E293B] font-sans antialiased flex h-screen overflow-hidden">
      {/* ===== SIDEBAR ===== */}
      <aside className="fixed h-full w-[260px] left-0 top-0 border-r border-[#E2E8F0] shadow-sm bg-white flex flex-col py-4 px-3 overflow-y-auto z-50">
        <div className="px-4 mb-6 flex items-center justify-center">
          <div className="text-xl font-bold text-[#4648d4]">
            DIRF Gateway
          </div>
        </div>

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

        <nav className="flex-1 space-y-[2px]">
          {[
            { icon: "dashboard", label: "Dashboard", href: "/dashboard" },
            { icon: "fingerprint", label: "Identity Registry", href: "/consent" },
            { icon: "warning", label: "Security Alerts", href: "/alerts" },
            { icon: "gavel", label: "Provenance Tags", href: "/ownership-tag", active: true },
            { icon: "fact_check", label: "AI Training Gate", href: "/training-authorization" },
            { icon: "fingerprint", label: "Source Ownership", href: "/ownership-tag", active: true },
            { icon: "history", label: "Behavioral Memory", href: "/behavioral-memory" },
            { icon: "school", label: "Training Authorization", href: "/training-authorization" },
            { icon: "security", label: "Security Alerts", href: "/alerts" },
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

            {/* ===== AUDIO VERIFICATION ===== */}
            <section className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-4">
                <span className="material-symbols-outlined text-[#4648d4] text-[24px]">
                  audio_file
                </span>

                <div>
                  <h3 className="text-xl font-semibold text-[#1E293B]">
                    Verify Audio Source
                  </h3>

                  <p className="text-sm text-[#5c5f61] mt-1">
                    Upload an audio file to verify its registered source.
                  </p>
                </div>
              </div>

              <div className="flex flex-col md:flex-row gap-3 items-start md:items-center">
                <input
                  type="file"
                  accept="audio/*"
                  onChange={(event) => {
                    setSelectedFile(event.target.files?.[0] || null);
                    setError("");
                    setResult(null);
                  }}
                  className="block w-full text-sm text-[#5c5f61] border border-[#E2E8F0] rounded-md p-2 bg-white"
                />

                <button
                  onClick={handleVerify}
                  disabled={loading}
                  className="whitespace-nowrap bg-[#4648d4] hover:bg-[#6063ee] disabled:opacity-60 disabled:cursor-not-allowed text-white px-5 py-2.5 rounded-md text-sm font-medium transition-colors shadow-sm"
                >
                  {loading ? "Verifying..." : "Verify Audio"}
                </button>
              </div>

              {selectedFile && (
                <p className="text-xs text-[#5c5f61] mt-2">
                  Selected: {selectedFile.name}
                </p>
              )}

              {error && (
                <div className="mt-4 p-3 rounded-md bg-red-50 border border-red-200 text-sm text-red-600">
                  {error}
                </div>
              )}
            </section>

            {/* ===== OWNERSHIP STATUS ===== */}
            <section className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-3 h-3 rounded-full ${
                      ownershipStatus === "Verified"
                        ? "bg-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.4)]"
                        : "bg-[#94A3B8]"
                    }`}
                  ></div>

                  <div>
                    <h3 className="text-xl font-semibold text-[#1E293B]">
                      {ownershipStatus === "Verified"
                        ? "Source Ownership Verified"
                        : "Source Ownership Not Available"}
                    </h3>

                    <p className="text-sm text-[#5c5f61] mt-1">
                      {result
                        ? ownershipStatus === "Verified"
                          ? "The source ownership information has been verified."
                          : "No verified source ownership information was returned."
                        : "Upload an audio file and run verification to view ownership information."}
                    </p>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${
                    ownershipStatus === "Verified"
                      ? "border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981]"
                      : "border-[#94A3B8]/30 bg-[#94A3B8]/10 text-[#64748B]"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      ownershipStatus === "Verified"
                        ? "bg-[#10B981]"
                        : "bg-[#94A3B8]"
                    }`}
                  ></span>

                  {ownershipStatus}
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
                    {owner}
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
                    {source}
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
                    {origin}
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

                    <span className={`text-sm font-medium ${statusClass}`}>
                      {ownershipStatus}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-3 border-b border-[#E2E8F0]">
                    <span className="text-sm text-[#5c5f61]">
                      Detection Decision
                    </span>

                    <span className={`text-sm font-medium ${decisionClass}`}>
                      {decision}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-3 border-b border-[#E2E8F0]">
                    <span className="text-sm text-[#5c5f61]">
                      Similarity
                    </span>

                    <span className="text-sm font-medium text-[#1E293B]">
                      {similarity}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-3">
                    <span className="text-sm text-[#5c5f61]">
                      Confidence
                    </span>

                    <span className="text-sm font-medium text-[#1E293B]">
                      {confidence}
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
                    {result?.requestId || "Not Available"}
                  </p>
                </div>

                {result?.subjectId && (
                  <div className="mt-4 pt-4 border-t border-[#E2E8F0] flex flex-col gap-2">
                    <p className="text-xs font-semibold text-[#1E293B]">
                      Cross-Module Deep Links:
                    </p>
                    <Link
                      href={`/behavioral-memory?subjectId=${result.subjectId}`}
                      className="text-xs text-[#4648d4] hover:underline font-medium flex items-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-[16px]">history</span>
                      View Behavioral Memory (Drift) →
                    </Link>
                    <Link
                      href={`/training-authorization?subjectId=${result.subjectId}`}
                      className="text-xs text-[#4648d4] hover:underline font-medium flex items-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-[16px]">school</span>
                      Check Training Authorization →
                    </Link>
                  </div>
                )}
              </section>
            </div>

            {/* ===== VERIFICATION MESSAGE ===== */}
            <section className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm">
              <div className="flex items-start gap-3">
                <span
                  className={`material-symbols-outlined text-[24px] ${
                    result && ownershipStatus === "Verified"
                      ? "text-[#10B981]"
                      : "text-[#64748B]"
                  }`}
                >
                  {result && ownershipStatus === "Verified"
                    ? "check_circle"
                    : "info"}
                </span>

                <div>
                  <h3 className="text-lg font-semibold text-[#1E293B]">
                    {result
                      ? ownershipStatus === "Verified"
                        ? "Source Successfully Verified"
                        : "Source Verification Incomplete"
                      : "Source Verification"}
                  </h3>

                  <p className="text-sm text-[#5c5f61] mt-1 leading-6">
                    {result
                      ? ownershipStatus === "Verified"
                        ? "The AI output is linked to a verified source and contains ownership information that can be used for traceability."
                        : "The detection result was received, but no verified source ownership information was available."
                      : "Upload an audio file above to receive a real Module 2 clone-detection result."}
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