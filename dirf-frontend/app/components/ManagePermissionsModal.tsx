"use client";

import React, { useState, useEffect } from "react";
import { useAppStore } from "../store/useAppStore";

type ManagePermissionsModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onUpdated: () => void;
};

export default function ManagePermissionsModal({
  isOpen,
  onClose,
  onUpdated,
}: ManagePermissionsModalProps) {
  const {
    permissions,
    setPermissions: setStorePermissions,
    consentRecord,
    setConsentRecord,
  } = useAppStore();

  const [voiceVerification, setVoiceVerification] = useState(permissions.voiceVerification);
  const [aiTraining, setAiTraining] = useState(permissions.aiTraining);
  const [commercialUse, setCommercialUse] = useState(permissions.commercialUse);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setVoiceVerification(permissions.voiceVerification);
    setAiTraining(permissions.aiTraining);
    setCommercialUse(permissions.commercialUse);
  }, [permissions]);

  if (!isOpen) return null;

  const allChecked = voiceVerification && aiTraining && commercialUse;
  const noneChecked = !voiceVerification && !aiTraining && !commercialUse;

  const handleToggleAll = (checked: boolean) => {
    setVoiceVerification(checked);
    setAiTraining(checked);
    setCommercialUse(checked);
  };

  const handleSaveSelected = async () => {
    try {
      setIsSubmitting(true);
      const consentId = consentRecord?.id;
      const res = await fetch("/api/consent", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          consentId,
          action: "update",
          permissions: {
            allowVoiceVerification: voiceVerification,
            allowAiTraining: aiTraining,
            allowCommercialUse: commercialUse,
          },
        }),
      });

      if (res.ok) {
        setStorePermissions({
          voiceVerification,
          aiTraining,
          commercialUse,
        });
        if (consentRecord) {
          setConsentRecord({
            ...consentRecord,
            status: noneChecked ? "revoked" : "granted",
            allowVoiceVerification: voiceVerification,
            allowAiTraining: aiTraining,
            allowCommercialUse: commercialUse,
          });
        }
        onUpdated();
        onClose();
      }
    } catch (e) {
      console.error("Save permissions error:", e);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRevokeAll = async () => {
    if (!confirm("Are you sure you want to revoke ALL permissions? This invalidates your digital identity protection and writes a revocation receipt to the audit chain.")) {
      return;
    }
    try {
      setIsSubmitting(true);
      const consentId = consentRecord?.id;
      const res = await fetch("/api/consent", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          consentId,
          action: "revoke",
        }),
      });

      if (res.ok) {
        setStorePermissions({
          voiceVerification: false,
          aiTraining: false,
          commercialUse: false,
        });
        setVoiceVerification(false);
        setAiTraining(false);
        setCommercialUse(false);
        if (consentRecord) {
          setConsentRecord({
            ...consentRecord,
            status: "revoked",
            allowVoiceVerification: false,
            allowAiTraining: false,
            allowCommercialUse: false,
          });
        }
        onUpdated();
        onClose();
      }
    } catch (e) {
      console.error("Revoke all error:", e);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              Manage Granular Consent
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select which individual permissions to keep active or revoke
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-md"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* Expiration Timer Indicator */}
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg flex items-center justify-between text-xs text-blue-900">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-[#4648d4]">
                timer
              </span>
              <span className="font-semibold">Active Consent Timer:</span>
            </div>
            <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-blue-200">
              Valid for 365 Days
            </span>
          </div>

          {/* Quick Toggle All */}
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Permission Flags
            </span>
            <button
              type="button"
              onClick={() => handleToggleAll(!allChecked)}
              className="text-xs text-[#4648d4] font-semibold hover:underline"
            >
              {allChecked ? "Deselect All" : "Select All"}
            </button>
          </div>

          {/* Checkbox 1: Voice Verification */}
          <label className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer transition-colors">
            <input
              type="checkbox"
              checked={voiceVerification}
              onChange={(e) => setVoiceVerification(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-slate-300 text-[#4648d4] focus:ring-[#4648d4]"
            />
            <div className="flex-1">
              <p className="text-sm font-semibold text-slate-800">
                Voice Verification (Real-time Clone Detection)
              </p>
              <p className="text-xs text-slate-500">
                Allows DIRF Gateway to verify your voice and detect unauthorized clones elsewhere.
              </p>
            </div>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                voiceVerification ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500"
              }`}
            >
              {voiceVerification ? "Active" : "Revoked"}
            </span>
          </label>

          {/* Checkbox 2: AI Training */}
          <label className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer transition-colors">
            <input
              type="checkbox"
              checked={aiTraining}
              onChange={(e) => setAiTraining(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-slate-300 text-[#4648d4] focus:ring-[#4648d4]"
            />
            <div className="flex-1">
              <p className="text-sm font-semibold text-slate-800">
                AI Model Training (Module 7 Gate)
              </p>
              <p className="text-xs text-slate-500">
                Allows approved third-party AI developers to ingest your voice sample for model fine-tuning.
              </p>
            </div>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                aiTraining ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500"
              }`}
            >
              {aiTraining ? "Active" : "Revoked"}
            </span>
          </label>

          {/* Checkbox 3: Commercial Use */}
          <label className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer transition-colors">
            <input
              type="checkbox"
              checked={commercialUse}
              onChange={(e) => setCommercialUse(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-slate-300 text-[#4648d4] focus:ring-[#4648d4]"
            />
            <div className="flex-1">
              <p className="text-sm font-semibold text-slate-800">
                Commercial Use Licensing (Module 8 Royalties)
              </p>
              <p className="text-xs text-slate-500">
                Permits paid commercial usage and automatically routes licensing royalties into your ledger.
              </p>
            </div>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                commercialUse ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500"
              }`}
            >
              {commercialUse ? "Active" : "Revoked"}
            </span>
          </label>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleRevokeAll}
            disabled={isSubmitting}
            className="text-xs font-semibold text-red-600 hover:text-red-800 hover:bg-red-50 border border-red-200 px-3 py-2 rounded-lg transition-colors"
          >
            Revoke All
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="text-xs font-semibold text-slate-600 hover:bg-slate-200 px-3 py-2 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveSelected}
              disabled={isSubmitting}
              className="text-xs font-semibold bg-[#4648d4] hover:bg-[#6063ee] text-white px-4 py-2 rounded-lg transition-colors shadow-xs"
            >
              {isSubmitting ? "Updating..." : "Update Permissions"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
