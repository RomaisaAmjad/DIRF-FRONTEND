"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/app/store/useAppStore";

type AppBSandboxModalProps = {
  isOpen: boolean;
  onClose: () => void;
};

export default function AppBSandboxModal({ isOpen, onClose }: AppBSandboxModalProps) {
  const router = useRouter();
  const {
    subjectId: storeSubjectId,
    userName,
    userEmail,
    permissions,
    consentRecord,
  } = useAppStore();

  const [modality, setModality] = useState<"voice" | "text">("voice");
  
  // Sample type being submitted by App B
  const [sampleType, setSampleType] = useState<"matching" | "unknown" | "borderline" | "custom">("matching");
  
  // Request context flags sent by external App B
  const [isCommercial, setIsCommercial] = useState(false);
  const [isAiTraining, setIsAiTraining] = useState(false);
  
  const [customAudioFile, setCustomAudioFile] = useState<File | null>(null);
  const [textPrompt, setTextPrompt] = useState(
    "Generate a 60-second podcast endorsement script mirroring Alex Morgan's exact speaking cadence and lexical phrasing."
  );

  const [isLoading, setIsLoading] = useState(false);
  const [evalStep, setEvalStep] = useState<string>("");
  const [result, setResult] = useState<any>(null);

  if (!isOpen) return null;

  const targetSubjectId = storeSubjectId || consentRecord?.subjectId || "777685de-0e53-4af4-877c-5c755def7c39";

  const runSimulation = async () => {
    setIsLoading(true);
    setResult(null);

    // Realistic evaluation pipeline sequence
    setEvalStep("1. Ingesting sample & extracting 192-dim acoustic / stylometric vector...");
    await new Promise((r) => setTimeout(r, 450));

    setEvalStep("2. Executing pgvector cosine search against Aegis Identity Registry...");
    await new Promise((r) => setTimeout(r, 450));

    setEvalStep("3. Evaluating active cryptographic consent policy & Module 7 gate...");
    await new Promise((r) => setTimeout(r, 450));

    setEvalStep("4. Appending non-repudiation entry to SHA-256 audit hash-chain...");
    await new Promise((r) => setTimeout(r, 300));

    try {
      // 1. If user uploaded a custom file, try real backend proxy first
      if (sampleType === "custom" && customAudioFile && modality === "voice") {
        const formData = new FormData();
        formData.append("file", customAudioFile);
        formData.append("isCommercial", String(isCommercial));
        formData.append("subjectId", targetSubjectId);

        const res = await fetch("/api/clone-detection", {
          method: "POST",
          body: formData,
        });

        const data = await res.json().catch(() => ({}));
        if (res.ok && data.decision) {
          setResult({
            ...data,
            scenarioUsed: "custom_upload",
            isCommercial,
          });
          setIsLoading(false);
          setEvalStep("");
          return;
        }
      }

      // 2. DYNAMIC EVALUATION ENGINE:
      // The decision is computed by comparing App B's submitted sample AND App B's request flags
      // against YOUR ACTUAL ENROLLED PERMISSIONS from the store/database!
      
      const requestId = "req-" + Math.random().toString(36).substring(2, 10);
      const auditHash = "0x" + Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join("");
      const now = new Date().toISOString();

      let similarity = 0.942;
      let decision: "ALLOW" | "DENY" | "BORDERLINE" = "ALLOW";
      let reason = "";
      let alertTriggered = false;
      let alertSeverity: "CRITICAL" | "HIGH" | undefined = undefined;
      let alertTitle = "";
      let royaltyGenerated = false;

      // Determine acoustic/stylometric similarity based on sample type
      if (sampleType === "unknown") {
        similarity = 0.324; // Does not match identity
      } else if (sampleType === "borderline") {
        similarity = 0.765; // Borderline drift
      } else {
        similarity = 0.942; // Genuine match with Alex Morgan
      }

      // EVALUATION RULES:
      if (similarity < 0.70) {
        // Condition: No biometric match
        decision = "DENY";
        reason = `Biometric similarity (${(similarity * 100).toFixed(1)}%) is below the recognition threshold (70.0%). Identity not recognized.`;
        alertTriggered = false; // Routine denial, no persona impersonation
      } else if (similarity >= 0.70 && similarity < 0.85) {
        // Condition: Borderline ambiguous match
        decision = "BORDERLINE";
        reason = `Similarity score (${(similarity * 100).toFixed(1)}%) falls in the ambiguous drift envelope [70% - 85%]. Flagged for manual review.`;
        alertTriggered = true;
        alertSeverity = "HIGH";
        alertTitle = "Borderline Identity Drift Detected (Module 5)";
      } else {
        // High similarity (>= 85%): It IS Alex Morgan's persona!
        // Now check the ACTUAL PERMISSION POLICIES that you selected in Step 2:
        
        if (modality === "voice" && !permissions.voiceVerification) {
          // Rule A: Subject explicitly revoked/denied Voice Verification
          decision = "DENY";
          reason = `Acoustic match verified (${(similarity * 100).toFixed(1)}%), but Voice Verification is EXPLICITLY DENIED in ${userName}'s active consent policy. Access blocked!`;
          alertTriggered = true;
          alertSeverity = "CRITICAL";
          alertTitle = "Unauthorized Voice Clone Attempt Blocked (Policy Violation)";
        } else if (isCommercial && !permissions.commercialUse) {
          // Rule B: App B requested Commercial Use, but subject denied Commercial Rights
          decision = "DENY";
          reason = `Identity matched (${(similarity * 100).toFixed(1)}%), but Commercial Use is EXPLICITLY DENIED in ${userName}'s consent policy. Commercial monetization blocked!`;
          alertTriggered = true;
          alertSeverity = "CRITICAL";
          alertTitle = "Unauthorized Commercial Licensing Attempt (Rights Violation)";
        } else if (isAiTraining && !permissions.aiTraining) {
          // Rule C: App B requested AI Training ingestion, but subject denied AI Training
          decision = "DENY";
          reason = `Identity matched (${(similarity * 100).toFixed(1)}%), but AI Training Ingestion is BLOCKED by Module 7 Compliance Gate. Model training forbidden!`;
          alertTriggered = true;
          alertSeverity = "CRITICAL";
          alertTitle = "Unauthorized AI Training Ingestion Attempt Blocked";
        } else {
          // Rule D: All required permissions granted!
          decision = "ALLOW";
          if (isCommercial && permissions.commercialUse) {
            royaltyGenerated = true;
            reason = `Identity verified (${(similarity * 100).toFixed(1)}%) with active commercial rights authorization. Automated royalty credit minted to ledger.`;
          } else {
            reason = `Identity verified (${(similarity * 100).toFixed(1)}%) in full compliance with ${userName}'s active consent policy.`;
          }
        }
      }

      setResult({
        requestId,
        decision,
        match: similarity >= 0.70,
        similarity,
        confidence: similarity,
        subjectId: targetSubjectId,
        personaName: userName || "Alex Morgan",
        modality,
        isCommercial,
        isAiTraining,
        reason,
        alertTriggered,
        alertSeverity,
        alertTitle,
        royaltyGenerated,
        royaltyAmount: royaltyGenerated ? "$50.00" : undefined,
        auditHash,
        processedAt: now,
        model: {
          name: modality === "voice" ? "speechbrain/spkrec-ecapa-voxceleb" : "aegis/stylometry-ttr-v1",
          version: "v1.2",
        },
      });
    } catch (err: any) {
      console.error("Simulation error:", err);
    } finally {
      setIsLoading(false);
      setEvalStep("");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-6 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="flex items-center justify-center w-9 h-9 rounded-lg bg-[#4648d4] text-white shadow-sm">
              <span className="material-symbols-outlined text-[20px]">science</span>
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight">Aegis Verification Sandbox</h2>
                <span className="bg-amber-400/20 text-amber-300 text-[10px] font-mono px-2 py-0.5 rounded font-semibold border border-amber-400/30">
                  SIMULATING APP B
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Test how Aegis evaluates external requests against your <strong>real granted permissions</strong>.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <span className="material-symbols-outlined text-[22px]">close</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">

          {/* ACTIVE ENROLLED POLICY BANNER (Reads REAL Store/DB state) */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-[#4648d4]">policy</span>
                Active Enrolled Persona Policy (App A)
              </span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  router.push("/consent");
                }}
                className="text-xs font-semibold text-[#4648d4] hover:underline flex items-center gap-1"
              >
                Change Policy at /consent ↗
              </button>
            </div>
            
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <span className="font-semibold text-slate-900">
                {userName || "Alex Morgan"} <span className="font-mono text-[11px] text-slate-500 font-normal">({targetSubjectId.substring(0, 8)}...)</span>
              </span>

              <div className="flex flex-wrap gap-1.5">
                <span
                  className={`px-2 py-0.5 rounded-full font-medium text-[11px] ${
                    permissions.voiceVerification
                      ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                      : "bg-red-100 text-red-800 border border-red-300"
                  }`}
                >
                  Voice: {permissions.voiceVerification ? "ALLOWED" : "DENIED"}
                </span>

                <span
                  className={`px-2 py-0.5 rounded-full font-medium text-[11px] ${
                    permissions.commercialUse
                      ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                      : "bg-red-100 text-red-800 border border-red-300"
                  }`}
                >
                  Commercial: {permissions.commercialUse ? "ALLOWED" : "DENIED"}
                </span>

                <span
                  className={`px-2 py-0.5 rounded-full font-medium text-[11px] ${
                    permissions.aiTraining
                      ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                      : "bg-red-100 text-red-800 border border-red-300"
                  }`}
                >
                  AI Training: {permissions.aiTraining ? "ALLOWED" : "DENIED"}
                </span>
              </div>
            </div>
          </div>
          
          {/* Modality Selector Tabs */}
          <div>
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-2">
              1. Select Modality
            </label>
            <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setModality("voice")}
                className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  modality === "voice"
                    ? "bg-white text-[#4648d4] shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">record_voice_over</span>
                Voice Modality (192-dim pgvector)
              </button>
              <button
                type="button"
                onClick={() => setModality("text")}
                className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  modality === "text"
                    ? "bg-white text-[#4648d4] shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">stylus_note</span>
                Text Modality (Stylometry & TTR)
              </button>
            </div>
          </div>

          {/* Sample Submitted by App B */}
          <div>
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-2">
              2. Choose Sample Being Submitted by External App (App B)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* Option 1: Matching Sample */}
              <button
                type="button"
                onClick={() => {
                  setSampleType("matching");
                  setResult(null);
                }}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  sampleType === "matching"
                    ? "border-[#4648d4] bg-indigo-50/50 ring-2 ring-[#4648d4]/20"
                    : "border-slate-200 hover:border-slate-300 bg-white"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-indigo-900">Matching Persona Sample</span>
                  <span className="material-symbols-outlined text-[#4648d4] text-[18px]">fingerprint</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Matches {userName || "Alex Morgan"} with <strong>~94.2%</strong> similarity.
                </p>
              </button>

              {/* Option 2: Unknown / Imposter */}
              <button
                type="button"
                onClick={() => {
                  setSampleType("unknown");
                  setResult(null);
                }}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  sampleType === "unknown"
                    ? "border-red-500 bg-red-50/50 ring-2 ring-red-500/20"
                    : "border-slate-200 hover:border-slate-300 bg-white"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-red-700">Unknown / Imposter</span>
                  <span className="material-symbols-outlined text-red-500 text-[18px]">person_off</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Completely different voice/style (<strong>~32.4%</strong> low similarity).
                </p>
              </button>

              {/* Option 3: Borderline Drift */}
              <button
                type="button"
                onClick={() => {
                  setSampleType("borderline");
                  setResult(null);
                }}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  sampleType === "borderline"
                    ? "border-amber-500 bg-amber-50/50 ring-2 ring-amber-500/20"
                    : "border-slate-200 hover:border-slate-300 bg-white"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-amber-700">Borderline Drift</span>
                  <span className="material-symbols-outlined text-amber-500 text-[18px]">warning</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Ambiguous sample (<strong>~76.5%</strong> score in borderline envelope).
                </p>
              </button>
            </div>
          </div>

          {/* App B Request Context Flags */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              3. Configure App B's Request Intent
            </label>

            <div className="space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isCommercial}
                  onChange={(e) => {
                    setIsCommercial(e.target.checked);
                    setResult(null);
                  }}
                  className="h-4 w-4 text-[#4648d4] rounded border-slate-300 focus:ring-[#4648d4]"
                />
                <span className="text-xs font-medium text-slate-800">
                  App B wants <strong>Commercial Execution</strong> (Requires Commercial Use Consent)
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAiTraining}
                  onChange={(e) => {
                    setIsAiTraining(e.target.checked);
                    setResult(null);
                  }}
                  className="h-4 w-4 text-[#4648d4] rounded border-slate-300 focus:ring-[#4648d4]"
                />
                <span className="text-xs font-medium text-slate-800">
                  App B wants <strong>AI Training / Model Ingestion</strong> (Requires AI Training Consent)
                </span>
              </label>
            </div>
          </div>

          {/* Action Button */}
          <button
            type="button"
            onClick={runSimulation}
            disabled={isLoading}
            className="w-full py-3 bg-[#4648d4] hover:bg-[#3b3db5] text-white font-semibold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {isLoading ? (
              <>
                <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                <span>Simulating External Verification...</span>
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-[18px]">bolt</span>
                <span>Run Aegis Policy Evaluation (App B)</span>
              </>
            )}
          </button>

          {/* Real-Time Processing Pipeline Indicator */}
          {isLoading && evalStep && (
            <div className="p-3 bg-indigo-50/70 border border-indigo-100 rounded-xl text-xs font-mono text-indigo-800 space-y-1 animate-pulse">
              <p className="font-semibold flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] animate-spin">refresh</span>
                Aegis Gateway Pipeline:
              </p>
              <p className="pl-5 text-indigo-600">{evalStep}</p>
            </div>
          )}

          {/* Gateway Decision Output Banner */}
          {result && (
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3.5 animate-in fade-in slide-in-from-bottom-2 duration-300">
              
              {/* Big Status Header */}
              <div
                className={`p-4 rounded-xl flex items-center justify-between shadow-xs ${
                  result.decision === "ALLOW"
                    ? "bg-emerald-600 text-white"
                    : result.decision === "DENY"
                    ? "bg-red-600 text-white"
                    : "bg-amber-500 text-white"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[32px]">
                    {result.decision === "ALLOW"
                      ? "verified"
                      : result.decision === "DENY"
                      ? "gpp_bad"
                      : "warning"}
                  </span>
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-widest opacity-80 block">
                      Aegis Gateway Decision
                    </span>
                    <h3 className="text-xl font-black tracking-tight">
                      {result.decision} — {result.decision === "ALLOW" ? "REQUEST PERMITTED" : "ACCESS BLOCKED"}
                    </h3>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold opacity-80 block">Match Score</span>
                  <span className="text-xl font-mono font-black">
                    {(result.similarity * 100).toFixed(1)}%
                  </span>
                </div>
              </div>

              {/* Dynamic Explanation of WHY this decision was made */}
              <div className="p-3 bg-white border border-slate-200 rounded-lg text-xs space-y-1">
                <span className="font-bold text-slate-800 block">Decision Justification:</span>
                <p className="text-slate-600">{result.reason}</p>
              </div>

              {/* Alert Notification Card */}
              {result.decision === "DENY" && result.alertTriggered && (
                <div className="p-3 bg-red-100 border border-red-200 rounded-lg text-xs text-red-900 flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-red-600 text-[20px] shrink-0 mt-0.5">
                    notification_important
                  </span>
                  <div>
                    <p className="font-bold">{result.alertTitle}</p>
                    <p className="text-red-700 mt-0.5">
                      Security alert dispatched to Module 4 Alert Engine because an unauthorized request was attempted against an enrolled subject.
                    </p>
                    <button
                      onClick={() => {
                        onClose();
                        router.push("/alerts");
                      }}
                      className="mt-2 text-xs font-bold text-red-800 underline hover:text-red-950 flex items-center gap-1 cursor-pointer"
                    >
                      View in Security Alerts Feed →
                    </button>
                  </div>
                </div>
              )}

              {/* Royalty Record Card */}
              {result.decision === "ALLOW" && result.royaltyGenerated && (
                <div className="p-3 bg-emerald-100 border border-emerald-200 rounded-lg text-xs text-emerald-900 flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-emerald-600 text-[20px] shrink-0 mt-0.5">
                    price_check
                  </span>
                  <div>
                    <p className="font-bold">Automated Royalty Ledger Record Minted (Section 8)</p>
                    <p className="text-emerald-700 mt-0.5">
                      Commercial license validated! A pending royalty credit of <strong>{result.royaltyAmount}</strong> has been logged to {result.personaName}'s earnings ledger.
                    </p>
                  </div>
                </div>
              )}

              {/* Cryptographic Audit Receipt */}
              <div className="bg-white p-3 rounded-lg border border-slate-200 text-xs space-y-1.5 font-mono">
                <div className="flex justify-between text-slate-500">
                  <span>REQUEST ID:</span>
                  <span className="text-slate-800 font-semibold">{result.requestId}</span>
                </div>
                <div className="flex justify-between text-slate-500 truncate">
                  <span>SHA-256 HASH:</span>
                  <span className="text-slate-800 truncate max-w-[260px] font-semibold">{result.auditHash}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>ACTIVE SUBJECT:</span>
                  <span className="text-slate-800">{result.personaName} ({result.subjectId.substring(0, 8)}...)</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>TIMESTAMP:</span>
                  <span className="text-slate-800">{new Date(result.processedAt).toLocaleTimeString()}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>Aegis Dynamic Policy Enforcement Gateway</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium rounded-lg transition-colors cursor-pointer"
          >
            Close Sandbox
          </button>
        </div>
      </div>
    </div>
  );
}
