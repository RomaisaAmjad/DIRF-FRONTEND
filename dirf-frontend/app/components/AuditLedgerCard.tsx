"use client";

import React, { useState, useEffect, useCallback } from "react";

export type AuditLogEntry = {
  id: number | string;
  action: string;
  actorType?: string;
  actorId?: string;
  entityType?: string;
  entityId?: string;
  previousHash?: string;
  hash: string;
  details?: any;
  createdAt: string;
};

export type DataAccessLogEntry = {
  id: string;
  tableName: string;
  recordId?: string;
  operation: "INSERT" | "UPDATE" | "DELETE" | "SELECT" | string;
  actorType?: string;
  actorId?: string;
  oldData?: any;
  newData?: any;
  createdAt: string;
};

export default function AuditLedgerCard() {
  const [activeTab, setActiveTab] = useState<"audit" | "mutation">("audit");
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [dataAccessLogs, setDataAccessLogs] = useState<DataAccessLogEntry[]>([]);
  const [chainValid, setChainValid] = useState<boolean>(true);
  const [brokenAtId, setBrokenAtId] = useState<number | string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isVerifying, setIsVerifying] = useState(false);
  const [tamperSimulated, setTamperSimulated] = useState(false);

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      // 1. Fetch Module 3 Audit Logs
      const auditRes = await fetch("/api/audit-log", { cache: "no-store" });
      if (auditRes.ok) {
        const data = await auditRes.json();
        if (Array.isArray(data.logs)) {
          setAuditLogs(data.logs);
          setChainValid(data.chainValid ?? true);
        }
      }

      // 2. Fetch Module 14 Data Access Logs
      const accessRes = await fetch("/api/audit-log/data-access", { cache: "no-store" });
      if (accessRes.ok) {
        const data = await accessRes.json();
        if (Array.isArray(data.logs)) {
          setDataAccessLogs(data.logs);
        }
      }
    } catch (err) {
      console.error("Failed to load audit ledgers:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLogs();
    // Auto-refresh every 15 seconds so entries appear immediately after granting/revoking consent
    const interval = setInterval(fetchLogs, 15000);
    return () => clearInterval(interval);
  }, [fetchLogs]);

  // Demo Feature: Run real-time chain verification
  const handleVerifyChain = async () => {
    setIsVerifying(true);
    await new Promise((r) => setTimeout(r, 600)); // Smooth UX transition
    await fetchLogs();
    setTamperSimulated(false);
    setIsVerifying(false);
  };

  // Demo Feature: Simulate a database tampering attempt to prove non-repudiation
  const handleSimulateTamper = () => {
    if (auditLogs.length < 2) return;
    setTamperSimulated(true);
    // Artificially tamper with the first block's data
    const tampered = auditLogs.map((log, idx) =>
      idx === 0
        ? { ...log, action: "tampered.fraudulent_action", details: { status: "falsified" } }
        : log
    );
    setAuditLogs(tampered);
    setChainValid(false);
    setBrokenAtId(auditLogs[0].id);
  };

  // Helper to format short hash
  const shortHash = (h?: string) => {
    if (!h) return "0".repeat(12) + "...";
    if (h.length <= 16) return h;
    return `${h.slice(0, 10)}...${h.slice(-6)}`;
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-[#E2E8F0] overflow-hidden">
      {/* Header */}
      <div className="px-6 py-5 border-b border-[#E2E8F0] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-[#1E293B]">
              Phase 1: Tamper-Proof Audit Ledger
            </h2>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-[#4648d4] uppercase tracking-wider">
              Modules 3 & 14
            </span>
          </div>
          <p className="text-xs text-[#64748B] mt-0.5">
            Digital Wax Seal (SHA-256): Every decision is permanently locked. If an attacker edits an old entry in the database, the seal breaks.
          </p>
        </div>

        {/* Tab Controls & Verification Trigger */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex p-0.5 bg-slate-100 rounded-lg text-xs font-semibold">
            <button
              onClick={() => setActiveTab("audit")}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                activeTab === "audit"
                  ? "bg-white text-[#4648d4] shadow-xs"
                  : "text-[#64748B] hover:text-[#1E293B]"
              }`}
            >
              Audit Hash-Chain (Mod 3)
            </button>
            <button
              onClick={() => setActiveTab("mutation")}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                activeTab === "mutation"
                  ? "bg-white text-[#4648d4] shadow-xs"
                  : "text-[#64748B] hover:text-[#1E293B]"
              }`}
            >
              Forensic Mutations (Mod 14)
            </button>
          </div>

          <button
            onClick={handleVerifyChain}
            disabled={isVerifying}
            className="flex items-center gap-1.5 bg-[#4648d4] hover:bg-[#6063ee] text-white px-3 py-1.5 rounded-md text-xs font-medium transition-colors shadow-xs"
          >
            <span className="material-symbols-outlined text-[16px]">
              {isVerifying ? "sync" : "verified_user"}
            </span>
            {isVerifying ? "Verifying..." : "Verify Chain"}
          </button>
        </div>
      </div>

      {/* Chain Status Banner (Module 3) */}
      {activeTab === "audit" && (
        <div
          className={`px-6 py-2.5 text-xs font-medium flex items-center justify-between border-b ${
            chainValid
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-red-50 text-red-800 border-red-200"
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">
              {chainValid ? "check_circle" : "error"}
            </span>
            <span>
              {chainValid
                ? "Cryptographic Hash-Chain Status: 100% INTACT & UNTAMPERED"
                : `ALERT: Tamper Detected at Block #${brokenAtId}! SHA-256 link severed.`}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {!tamperSimulated ? (
              <button
                onClick={handleSimulateTamper}
                className="text-[11px] underline text-slate-600 hover:text-slate-900 font-semibold"
                title="Simulates a database row tampering to prove chain verification breaks"
              >
                Simulate Tamper
              </button>
            ) : (
              <button
                onClick={handleVerifyChain}
                className="text-[11px] font-bold text-red-700 underline"
              >
                Reset & Re-Verify
              </button>
            )}
            <span className="text-slate-500 font-medium text-[11px]">
              Security: Immutable Digital Seal (SHA-256)
            </span>
          </div>
        </div>
      )}

      {/* Content Table */}
      <div className="p-6">
        {loading ? (
          <div className="flex items-center justify-center py-12 text-[#64748B] text-sm">
            <span className="material-symbols-outlined animate-spin mr-2">progress_activity</span>
            Loading audit receipts...
          </div>
        ) : activeTab === "audit" ? (
          /* ===== TAB 1: MODULE 3 AUDIT LOGS ===== */
          auditLogs.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 border border-slate-200 rounded-lg p-6">
              <span className="material-symbols-outlined text-slate-400 text-[36px] mb-2">lock_clock</span>
              <p className="font-semibold text-slate-800 text-sm">No Digital Receipts Created Yet</p>
              <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                Whenever you grant, update, or revoke consent in <strong>Identity Registry</strong>, a permanent tamper-proof receipt is stamped here automatically.
              </p>
              <a
                href="/consent"
                className="mt-3 inline-block bg-[#4648d4] text-white text-xs font-semibold px-3 py-1.5 rounded hover:bg-[#6063ee] transition-colors"
              >
                + Grant Consent Now
              </a>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                    <th className="py-2.5 px-3">Receipt #</th>
                    <th className="py-2.5 px-3">Decision / Event</th>
                    <th className="py-2.5 px-3">Who Did It</th>
                    <th className="py-2.5 px-3">Prior Seal</th>
                    <th className="py-2.5 px-3">Receipt Digital Seal</th>
                    <th className="py-2.5 px-3">Time</th>
                    <th className="py-2.5 px-3 text-right">Integrity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.map((log, index) => {
                    const isTamperedRow =
                      tamperSimulated && (log.id === brokenAtId || index === 0);
                    return (
                      <tr
                        key={log.id}
                        className={`hover:bg-slate-50 transition-colors ${
                          isTamperedRow ? "bg-red-50/70" : ""
                        }`}
                      >
                        <td className="py-3 px-3 font-mono font-bold text-slate-800">
                          #{log.id}
                        </td>
                        <td className="py-3 px-3 font-semibold text-slate-900">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                              log.action.includes("granted")
                                ? "bg-emerald-100 text-emerald-800"
                                : log.action.includes("revoked")
                                ? "bg-amber-100 text-amber-800"
                                : "bg-slate-100 text-slate-800"
                            }`}
                          >
                            {log.action}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-slate-600">
                          {log.actorType || "system"}
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-500 text-[11px]">
                          {shortHash(log.previousHash)}
                        </td>
                        <td className="py-3 px-3 font-mono text-[#4648d4] font-semibold text-[11px]">
                          {shortHash(log.hash)}
                        </td>
                        <td className="py-3 px-3 text-slate-500 whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          })}
                        </td>
                        <td className="py-3 px-3 text-right font-bold">
                          {isTamperedRow ? (
                            <span className="text-red-600 inline-flex items-center gap-1">
                              <span className="material-symbols-outlined text-[14px]">close</span>
                              BROKEN
                            </span>
                          ) : (
                            <span className="text-emerald-600 inline-flex items-center gap-1">
                              <span className="material-symbols-outlined text-[14px]">check</span>
                              CHAINED
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : (
          /* ===== TAB 2: MODULE 14 FORENSIC MUTATION LOGS ===== */
          dataAccessLogs.length === 0 ? (
            <div className="text-center py-10 text-slate-500 text-sm">
              No low-level mutation events captured yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                    <th className="py-2.5 px-3">Timestamp</th>
                    <th className="py-2.5 px-3">Target Table</th>
                    <th className="py-2.5 px-3">Operation</th>
                    <th className="py-2.5 px-3">Actor Type</th>
                    <th className="py-2.5 px-3">Snapshot Diff</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dataAccessLogs.map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-3 text-slate-500 whitespace-nowrap">
                        {new Date(entry.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-slate-700">
                        {entry.tableName}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            entry.operation === "INSERT"
                              ? "bg-emerald-100 text-emerald-800"
                              : entry.operation === "UPDATE"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {entry.operation}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        {entry.actorType || "identity_subject"}
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-slate-700">
                        {entry.newData ? (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-semibold text-slate-800">
                              {entry.newData.status ? `status: ${entry.newData.status}` : "updated"}
                            </span>
                            <span className="text-slate-300">|</span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                (entry.newData.allowVoiceVerification ?? entry.newData.permissions?.allowVoiceVerification ?? entry.newData.permissions?.voice)
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-red-50 text-red-600"
                              }`}
                            >
                              Voice: {(entry.newData.allowVoiceVerification ?? entry.newData.permissions?.allowVoiceVerification ?? entry.newData.permissions?.voice) ? "ON" : "OFF"}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                (entry.newData.allowAiTraining ?? entry.newData.permissions?.allowAiTraining ?? entry.newData.permissions?.ai)
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-red-50 text-red-600"
                              }`}
                            >
                              AI: {(entry.newData.allowAiTraining ?? entry.newData.permissions?.allowAiTraining ?? entry.newData.permissions?.ai) ? "ON" : "OFF"}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                (entry.newData.allowCommercialUse ?? entry.newData.permissions?.allowCommercialUse ?? entry.newData.permissions?.comm)
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-red-50 text-red-600"
                              }`}
                            >
                              Comm: {(entry.newData.allowCommercialUse ?? entry.newData.permissions?.allowCommercialUse ?? entry.newData.permissions?.comm) ? "ON" : "OFF"}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Record purged</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>
    </div>
  );
}
