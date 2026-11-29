"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

type SnapshotDetails = {
  similarity: number;
  decision: "ALLOW" | "DENY" | "BORDERLINE";
  capturedAt: string;
  modelName?: string | null;
  modelVersion?: string | null;
};

type DriftEntry = {
  id: string;
  subjectId: string;
  snapshotId: string;
  driftScore: number | null;
  driftLevel: "stable" | "moderate" | "high" | "baseline";
  rollingBaseline: number | null;
  windowSize: number;
  computedAt: string;
  snapshot: SnapshotDetails;
};

type DriftHistoryResponse = {
  subjectId: string;
  subjectRef?: string;
  subjectName?: string;
  entries: DriftEntry[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  error?: string;
};

function BehavioralMemoryContent() {
  const searchParams = useSearchParams();
  const initialSubjectId = searchParams.get("subjectId") || "";

  const [inputSubjectId, setInputSubjectId] = useState(initialSubjectId);
  const [activeSubjectId, setActiveSubjectId] = useState("");
  const [selectedFilter, setSelectedFilter] = useState<string>("all");
  const [data, setData] = useState<DriftHistoryResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDriftHistory = async (subjectIdToFetch: string, filter: string = selectedFilter) => {
    const trimmed = subjectIdToFetch.trim();
    if (!trimmed) {
      setError("Please enter a valid Subject ID.");
      return;
    }

    setLoading(true);
    setError(null);
    setActiveSubjectId(trimmed);

    try {
      const queryParams = new URLSearchParams({ subjectId: trimmed });
      if (filter && filter !== "all") {
        queryParams.set("driftLevel", filter);
      }

      const res = await fetch(`/api/behavioral-memory?${queryParams.toString()}`);
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json?.error || "Failed to load behavioral memory data.");
      }

      setData(json);
    } catch (err) {
      setData(null);
      setError(err instanceof Error ? err.message : "Unable to connect to Aegis backend.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialSubjectId) {
      fetchDriftHistory(initialSubjectId, selectedFilter);
    }
  }, [initialSubjectId]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchDriftHistory(inputSubjectId, selectedFilter);
  };

  const handleFilterChange = (filter: string) => {
    setSelectedFilter(filter);
    if (activeSubjectId) {
      fetchDriftHistory(activeSubjectId, filter);
    }
  };

  const logoUrl =
    "https://lh3.googleusercontent.com/aida-public/AB6AXuAVflrJ2ebcQ3qr7Y2_Fb9bQdVRERpkGRXxecZmwjH093oAPVWSMAqyUrNHgXc-kHRGNdYFRxMh8e43dU0KhLeqtA10cumRUPTSsApzl2CX0au2oDF8V38QWjvK4S_e0o1KbSAXT69j_p_0pVvbZYe98vruylAqDGK_zzdcu7_IWxIDDd_ps1Ug75MSnmisJ__ddSzJmmlnUulWimgHa7Wjd8xuWHN47L8731-UHzwuXFozU-Aesxpb9GrAY7vPrCWLIA";

  const latestEntry = data?.entries && data.entries.length > 0 ? data.entries[0] : null;

  const getDriftLevelBadge = (level?: "stable" | "moderate" | "high" | "baseline") => {
    switch (level) {
      case "stable":
        return {
          bg: "bg-[#10B981]/10",
          border: "border-[#10B981]/30",
          text: "text-[#10B981]",
          dot: "bg-[#10B981]",
          label: "Stable Drift",
        };
      case "moderate":
        return {
          bg: "bg-amber-500/10",
          border: "border-amber-500/30",
          text: "text-amber-600",
          dot: "bg-amber-500",
          label: "Moderate Drift",
        };
      case "high":
        return {
          bg: "bg-[#EF4444]/10",
          border: "border-[#EF4444]/30",
          text: "text-[#EF4444]",
          dot: "bg-[#EF4444]",
          label: "High Drift",
        };
      case "baseline":
      default:
        return {
          bg: "bg-[#4648d4]/10",
          border: "border-[#4648d4]/30",
          text: "text-[#4648d4]",
          dot: "bg-[#4648d4]",
          label: "Baseline",
        };
    }
  };

  const badgeStyle = getDriftLevelBadge(latestEntry?.driftLevel);

  return (
    <div className="bg-[#F8F9FC] text-[#1E293B] font-sans antialiased flex h-screen overflow-hidden">
      {/* ===== SIDEBAR ===== */}
      <aside className="fixed h-full w-[260px] left-0 top-0 border-r border-[#E2E8F0] shadow-sm bg-white flex flex-col py-4 px-3 overflow-y-auto z-50">
        <div className="px-4 mb-6 flex items-center justify-center">
          <img
            src={logoUrl}
            alt="Aegis Gateway Logo"
            className="h-12 w-auto object-contain"
          />
        </div>

        <div className="px-4 mb-6">
          <button className="w-full bg-[#4648d4] hover:bg-[#6063ee] text-white py-2 px-4 rounded-md text-sm font-medium transition-colors duration-200 shadow-sm flex items-center justify-center gap-2">
            <span className="material-symbols-outlined text-[18px]">add</span>
            New Permission
          </button>
        </div>

        <nav className="flex-1 space-y-[2px]">
          {[
            { icon: "dashboard", label: "Dashboard", href: "/dashboard" },
            { icon: "history", label: "Behavioral Memory", href: "/behavioral-memory", active: true },
            { icon: "fingerprint", label: "Source Ownership", href: "/ownership-tag" },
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
        {/* Top Header */}
        <header className="sticky top-0 w-full z-40 border-b border-[#E2E8F0] bg-white flex items-center justify-between px-6 h-16 shadow-sm">
          <div className="flex-1 flex items-center">
            <div className="relative w-full max-w-sm">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#5c5f61] text-[20px]">
                search
              </span>
              <input
                type="text"
                placeholder="Search identity memory..."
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
            <button className="bg-white border border-[#E2E8F0] text-[#1E293B] px-4 py-1.5 rounded text-sm font-medium hover:bg-[#f2f3ff] transition-colors shadow-sm">
              Export Log
            </button>
          </div>
        </header>

        {/* Scrollable View Area */}
        <main className="flex-1 overflow-y-auto bg-[#F8F9FC] p-6">
          <div className="max-w-[1280px] mx-auto space-y-6">
            {/* Page Title */}
            <div>
              <h2 className="text-3xl font-bold text-[#1E293B] tracking-tight mb-1">
                Behavioral Memory Log
              </h2>
              <p className="text-lg text-[#5c5f61]">
                Continuous drift monitoring and rolling similarity baselines (Module 5).
              </p>
            </div>

            {/* Subject ID Query Card */}
            <section className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-4">
                <span className="material-symbols-outlined text-[#4648d4] text-[24px]">
                  manage_search
                </span>
                <div>
                  <h3 className="text-xl font-semibold text-[#1E293B]">
                    Query Subject Drift Memory
                  </h3>
                  <p className="text-sm text-[#5c5f61] mt-1">
                    Retrieve historical behavioral snapshots and computed voice drift metrics for a subject.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3 items-start md:items-center">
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
                      Loading...
                    </>
                  ) : (
                    "Fetch Drift Memory"
                  )}
                </button>
              </form>

              {activeSubjectId && (
                <div className="mt-3 flex items-center justify-between text-xs text-[#5c5f61]">
                  <span>
                    Subject: <span className="font-mono text-[#1E293B] font-medium">{activeSubjectId}</span>
                    {data?.subjectName && (
                      <span className="ml-2 font-semibold text-[#4648d4]">({data.subjectName})</span>
                    )}
                  </span>
                  <span>
                    Total Snapshots: <span className="font-semibold text-[#1E293B]">{data?.total ?? 0}</span>
                  </span>
                </div>
              )}

              {error && (
                <div className="mt-4 p-3 rounded-md bg-red-50 border border-red-200 text-sm text-red-600">
                  {error}
                </div>
              )}
            </section>

            {/* Current Behavioral Status Banner */}
            <section className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${badgeStyle.dot} shadow-[0_0_8px_rgba(70,72,212,0.4)]`}></div>
                  <div>
                    <h3 className="text-xl font-semibold text-[#1E293B]">
                      {!activeSubjectId
                        ? "Awaiting Subject Query"
                        : loading
                        ? "Loading Drift History..."
                        : latestEntry
                        ? `Behavioral Status: ${badgeStyle.label}`
                        : "No Behavioral Snapshots Recorded"}
                    </h3>
                    <p className="text-sm text-[#5c5f61] mt-1">
                      {!latestEntry
                        ? "Run a verification through Module 2 to automatically record behavioral snapshots."
                        : latestEntry.driftLevel === "stable"
                        ? "Voice similarity variation is within normal baseline parameters (Δ ≤ 0.05)."
                        : latestEntry.driftLevel === "moderate"
                        ? "Voice variation indicates a noticeable acoustic shift (0.05 < Δ ≤ 0.15)."
                        : latestEntry.driftLevel === "high"
                        ? "Significant behavioral anomaly detected (Δ > 0.15). Recommended for review."
                        : "Initial baseline reading established for this identity subject."}
                    </p>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${badgeStyle.border} ${badgeStyle.bg} ${badgeStyle.text}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${badgeStyle.dot}`}></span>
                  {latestEntry ? badgeStyle.label : "Pending"}
                </span>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Current Reading */}
                <div className="border border-[#E2E8F0] rounded-lg p-4 bg-[#F8F9FC]">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="material-symbols-outlined text-[#4648d4] text-[20px]">
                      graphic_eq
                    </span>
                    <p className="text-sm font-medium text-[#5c5f61]">Current Similarity</p>
                  </div>
                  <p className="text-2xl font-bold text-[#1E293B]">
                    {latestEntry?.snapshot?.similarity !== undefined
                      ? `${(latestEntry.snapshot.similarity * 100).toFixed(1)}%`
                      : "—"}
                  </p>
                  <p className="text-xs text-[#94A3B8] mt-1">
                    Raw: {latestEntry?.snapshot?.similarity?.toFixed(4) ?? "—"}
                  </p>
                </div>

                {/* Rolling Baseline */}
                <div className="border border-[#E2E8F0] rounded-lg p-4 bg-[#F8F9FC]">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="material-symbols-outlined text-[#4648d4] text-[20px]">
                      timeline
                    </span>
                    <p className="text-sm font-medium text-[#5c5f61]">Rolling Baseline</p>
                  </div>
                  <p className="text-2xl font-bold text-[#1E293B]">
                    {latestEntry?.rollingBaseline !== null && latestEntry?.rollingBaseline !== undefined
                      ? `${(latestEntry.rollingBaseline * 100).toFixed(1)}%`
                      : "Initial"}
                  </p>
                  <p className="text-xs text-[#94A3B8] mt-1">
                    {latestEntry?.windowSize
                      ? `Avg of prior ${latestEntry.windowSize} readings`
                      : "Baseline (first read)"}
                  </p>
                </div>

                {/* Drift Score */}
                <div className="border border-[#E2E8F0] rounded-lg p-4 bg-[#F8F9FC]">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="material-symbols-outlined text-[#4648d4] text-[20px]">
                      trending_up
                    </span>
                    <p className="text-sm font-medium text-[#5c5f61]">Drift Score (Δ)</p>
                  </div>
                  <p className="text-2xl font-bold text-[#1E293B]">
                    {latestEntry?.driftScore !== null && latestEntry?.driftScore !== undefined
                      ? latestEntry.driftScore.toFixed(4)
                      : "0.0000"}
                  </p>
                  <p className="text-xs text-[#94A3B8] mt-1">|similarity - baseline|</p>
                </div>

                {/* Last Event Decision */}
                <div className="border border-[#E2E8F0] rounded-lg p-4 bg-[#F8F9FC]">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="material-symbols-outlined text-[#4648d4] text-[20px]">
                      verified
                    </span>
                    <p className="text-sm font-medium text-[#5c5f61]">Latest Decision</p>
                  </div>
                  <p
                    className={`text-2xl font-bold ${
                      latestEntry?.snapshot?.decision === "ALLOW"
                        ? "text-[#10B981]"
                        : latestEntry?.snapshot?.decision === "DENY"
                        ? "text-[#EF4444]"
                        : latestEntry?.snapshot?.decision === "BORDERLINE"
                        ? "text-amber-500"
                        : "text-[#64748B]"
                    }`}
                  >
                    {latestEntry?.snapshot?.decision || "—"}
                  </p>
                  <p className="text-xs text-[#94A3B8] mt-1">
                    {latestEntry?.computedAt
                      ? new Date(latestEntry.computedAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "No events"}
                  </p>
                </div>
              </div>
            </section>

            {/* Historical Snapshot Table */}
            <section className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h3 className="text-xl font-semibold text-[#1E293B]">
                    Behavioral Snapshot History
                  </h3>
                  <p className="text-sm text-[#5c5f61]">
                    Log of sequential verification measurements and drift calculations
                  </p>
                </div>

                {/* Level Filter Chips */}
                <div className="flex items-center gap-1.5 bg-[#F8F9FC] p-1 rounded-lg border border-[#E2E8F0] text-xs">
                  {["all", "stable", "moderate", "high", "baseline"].map((lvl) => (
                    <button
                      key={lvl}
                      onClick={() => handleFilterChange(lvl)}
                      className={`px-3 py-1.5 rounded-md font-medium capitalize transition-all ${
                        selectedFilter === lvl
                          ? "bg-[#4648d4] text-white shadow-xs"
                          : "text-[#5c5f61] hover:text-[#1E293B]"
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              {loading ? (
                <div className="py-12 text-center text-sm text-[#5c5f61]">
                  <span className="material-symbols-outlined animate-spin text-[28px] text-[#4648d4] mb-2">
                    progress_activity
                  </span>
                  <p>Loading historical snapshots...</p>
                </div>
              ) : !data?.entries || data.entries.length === 0 ? (
                <div className="py-12 text-center text-sm text-[#5c5f61]">
                  <span className="material-symbols-outlined text-[36px] text-[#94A3B8] mb-2">
                    inbox
                  </span>
                  <p className="font-medium text-[#1E293B]">No snapshot records found</p>
                  <p className="text-xs text-[#94A3B8] mt-1">
                    {activeSubjectId
                      ? "This subject has no recorded verification entries matching the current filter."
                      : "Query a Subject UUID above to display its behavioral memory timeline."}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#f2f3ff] border-b border-[#E2E8F0]">
                        {["Timestamp", "Similarity", "Baseline", "Drift (Δ)", "Decision", "Drift Level", "Model"].map(
                          (col) => (
                            <th
                              key={col}
                              className="px-4 py-2.5 text-xs font-semibold text-[#5c5f61] uppercase tracking-wider"
                            >
                              {col}
                            </th>
                          )
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {data.entries.map((entry) => {
                        const levelBadge = getDriftLevelBadge(entry.driftLevel);

                        return (
                          <tr key={entry.id} className="hover:bg-[#F8F9FC] transition-colors">
                            <td className="px-4 py-3 text-xs text-[#5c5f61] whitespace-nowrap">
                              {new Date(entry.computedAt).toLocaleString()}
                            </td>

                            <td className="px-4 py-3 text-sm font-semibold text-[#1E293B]">
                              {(entry.snapshot.similarity * 100).toFixed(1)}%
                            </td>

                            <td className="px-4 py-3 text-sm text-[#5c5f61]">
                              {entry.rollingBaseline !== null
                                ? `${(entry.rollingBaseline * 100).toFixed(1)}%`
                                : "Initial"}
                            </td>

                            <td className="px-4 py-3 text-sm font-mono font-medium text-[#1E293B]">
                              {entry.driftScore !== null ? entry.driftScore.toFixed(4) : "0.0000"}
                            </td>

                            <td className="px-4 py-3">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
                                  entry.snapshot.decision === "ALLOW"
                                    ? "bg-[#10B981]/10 text-[#10B981]"
                                    : entry.snapshot.decision === "DENY"
                                    ? "bg-[#EF4444]/10 text-[#EF4444]"
                                    : "bg-amber-500/10 text-amber-600"
                                }`}
                              >
                                {entry.snapshot.decision}
                              </span>
                            </td>

                            <td className="px-4 py-3">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${levelBadge.border} ${levelBadge.bg} ${levelBadge.text}`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${levelBadge.dot}`}></span>
                                {levelBadge.label}
                              </span>
                            </td>

                            <td className="px-4 py-3 text-xs text-[#64748B]">
                              {entry.snapshot.modelName ? `${entry.snapshot.modelName} (${entry.snapshot.modelVersion || "v1"})` : "ECAPA-TDNN"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}

export default function BehavioralMemoryPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-[#5c5f61]">Loading Behavioral Memory...</div>}>
      <BehavioralMemoryContent />
    </Suspense>
  );
}
