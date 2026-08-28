"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ConsentPage() {
  const [step, setStep] = useState(1);
  const router = useRouter();

  const nextStep = () => {
    if (step < 4) setStep(step + 1);
  };

  const prevStep = () => {
    if (step > 1) setStep(step - 1);
  };

  const logoUrl =
    "https://lh3.googleusercontent.com/aida-public/AB6AXuCy2wavwhhvRVCX5gXs7HWxVZzIovYG-sYDDOuS3AnjUNSmrTZlF3wuEPnAdMqMrzXUZrBlI5n7c2u8U39xa96aHFQgFJdDKcLNP85LOY_bDVCjIks-lN8-sVrCjkcYEwA7c8EEemV2Actxen8ZBtEIH9jjyxaa5bI-z6zvMMUjhJTxf12V9HIBi7nMwoSFdJpws7sF3XOgVFdV8GqnpOM4bfOiZHqFrAam1_PDk_LCUOb8ucDqYmtOktLy-F3zzcPZww";

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FC] font-sans antialiased">
      {/* Header */}
      <header className="bg-white sticky top-0 w-full z-40 border-b border-[#E2E8F0] flex items-center justify-between px-6 h-16">
        <div className="flex items-center gap-4">
          <img src={logoUrl} alt="DIRF Gateway Logo" className="h-12 w-auto" />
        </div>
        <button
          onClick={() => router.push("/dashboard")}
          className="bg-[#4648d4] text-white font-medium text-sm px-4 py-2 rounded-lg hover:opacity-80 transition-opacity"
        >
          Cancel
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-grow flex justify-center items-start pt-8 pb-8 px-4">
        <div className="w-full max-w-3xl bg-white rounded-xl shadow-sm border border-[#E2E8F0] p-6">

          {/* ===== PROGRESS BAR - LUBABA EXACT ===== */}
          <div className="w-full py-5">
            <div className="relative flex items-center justify-between max-w-sm mx-auto">
              {/* Gray line — 2-finger gap on both ends */}
              <div className="absolute left-8 right-8 top-1/2 h-0.5 -translate-y-1/2 bg-[#E2E8F0] rounded-full" />

              {/* Blue line — 2-finger gap on both ends */}
              <div className="absolute left-8 right-8 top-1/2 h-0.5 -translate-y-1/2 overflow-hidden rounded-full">
                <div
                  className="h-full bg-[#4648d4] transition-all duration-500"
                  style={{ width: `${((step - 1) / 3) * 100}%` }}
                />
              </div>

              {/* Step 1 */}
              <div className="relative z-10 flex flex-col items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-all ${
                    step >= 1
                      ? "bg-[#4648d4] text-white ring-4 ring-[#4648d4]/20"
                      : "bg-[#E2E8F0] text-[#5c5f61]"
                  }`}
                >
                  {step > 1 ? (
                    <span className="material-symbols-outlined text-[16px]">check</span>
                  ) : (
                    1
                  )}
                </div>
                <span
                  className={`text-[11px] font-medium mt-1.5 ${
                    step >= 1 ? "text-[#4648d4]" : "text-[#5c5f61]"
                  }`}
                >
                  01 Identity
                </span>
              </div>

              {/* Step 2 */}
              <div className="relative z-10 flex flex-col items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-all ${
                    step >= 2
                      ? "bg-[#4648d4] text-white ring-4 ring-[#4648d4]/20"
                      : "bg-[#E2E8F0] text-[#5c5f61]"
                  }`}
                >
                  {step > 2 ? (
                    <span className="material-symbols-outlined text-[16px]">check</span>
                  ) : (
                    2
                  )}
                </div>
                <span
                  className={`text-[11px] font-medium mt-1.5 ${
                    step >= 2 ? "text-[#4648d4]" : "text-[#5c5f61]"
                  }`}
                >
                  02 Consent
                </span>
              </div>

              {/* Step 3 */}
              <div className="relative z-10 flex flex-col items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-all ${
                    step >= 3
                      ? "bg-[#4648d4] text-white ring-4 ring-[#4648d4]/20"
                      : "bg-[#E2E8F0] text-[#5c5f61]"
                  }`}
                >
                  {step > 3 ? (
                    <span className="material-symbols-outlined text-[16px]">check</span>
                  ) : (
                    3
                  )}
                </div>
                <span
                  className={`text-[11px] font-medium mt-1.5 ${
                    step >= 3 ? "text-[#4648d4]" : "text-[#5c5f61]"
                  }`}
                >
                  03 Review
                </span>
              </div>

              {/* Step 4 */}
              <div className="relative z-10 flex flex-col items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-all ${
                    step >= 4
                      ? "bg-[#4648d4] text-white ring-4 ring-[#4648d4]/20"
                      : "bg-[#E2E8F0] text-[#5c5f61]"
                  }`}
                >
                  4
                </div>
                <span
                  className={`text-[11px] font-medium mt-1.5 ${
                    step >= 4 ? "text-[#4648d4]" : "text-[#5c5f61]"
                  }`}
                >
                  04 Complete
                </span>
              </div>
            </div>
          </div>

          {/* ===== STEP 1: IDENTITY ENROLLMENT ===== */}
          {step === 1 && (
            <div className="flex flex-col gap-6">
              <div className="text-center">
                <h1 className="text-3xl font-bold text-[#1E293B]">Identity Enrollment</h1>
                <p className="text-sm text-[#64748B] mt-1">
                  Register your identity with DIRF Gateway to enable identity protection and permission management.
                </p>
              </div>

              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-[#1E293B] uppercase tracking-wider">Full Name</label>
                    <input
                      type="text"
                      placeholder="Enter your full name"
                      className="w-full px-3 py-2.5 border border-[#E2E8F0] rounded-md text-sm"
                      defaultValue="Alex Morgan"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#1E293B] uppercase tracking-wider">Email Address</label>
                    <input
                      type="email"
                      placeholder="Enter your email"
                      className="w-full px-3 py-2.5 border border-[#E2E8F0] rounded-md text-sm"
                      defaultValue="alex.morgan@company.com"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1E293B] uppercase tracking-wider">Identity Information</label>
                  <textarea
                    rows={3}
                    placeholder="Provide additional identity context (optional)"
                    className="w-full px-3 py-2.5 border border-[#E2E8F0] rounded-md text-sm resize-none"
                    defaultValue="Senior Security Analyst, Department of Identity"
                  />
                </div>
              </div>

              <hr className="border-[#E2E8F0]" />

              <div className="bg-[#f2f3ff] p-4 rounded-lg border border-[#E2E8F0]">
                <div className="flex items-center gap-2">
                  <span className="text-[#4648d4]">🎤</span>
                  <h2 className="text-lg font-semibold text-[#1E293B]">Voice Enrollment</h2>
                </div>
                <p className="text-sm text-[#64748B]">Provide a voice sample for identity verification.</p>
                <div className="flex gap-3 mt-2">
                  <button className="bg-white border border-[#E2E8F0] text-sm px-4 py-2 rounded-lg hover:bg-[#dae2fd]">Record Voice</button>
                  <button className="bg-white border border-[#E2E8F0] text-sm px-4 py-2 rounded-lg hover:bg-[#dae2fd]">Upload Voice Sample</button>
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-[#E2E8F0]">
                <button
                  onClick={nextStep}
                  className="py-3 px-6 bg-[#4648d4] text-white text-sm font-medium rounded-md hover:bg-[#6063ee] transition-colors"
                >
                  Continue
                </button>
              </div>
            </div>
          )}

          {/* ===== STEP 2: CONSENT & PERMISSIONS ===== */}
          {step === 2 && (
            <div className="flex flex-col gap-6">
              <div className="text-center">
                <h1 className="text-3xl font-bold text-[#1E293B]">Consent & Permissions</h1>
                <p className="text-sm text-[#64748B] mt-1">Choose what you give permission for.</p>
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between p-4 border border-[#E2E8F0] rounded-lg">
                  <div>
                    <h3 className="font-semibold">Voice Verification</h3>
                    <p className="text-sm text-[#64748B]">Allow voice identity for verification.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" defaultChecked className="sr-only peer" />
                    <div className="w-11 h-6 bg-[#E2E8F0] rounded-full peer peer-checked:bg-[#4648d4] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between p-4 border border-[#E2E8F0] rounded-lg">
                  <div>
                    <h3 className="font-semibold">AI Training</h3>
                    <p className="text-sm text-[#64748B]">Allow data for model improvement.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" defaultChecked className="sr-only peer" />
                    <div className="w-11 h-6 bg-[#E2E8F0] rounded-full peer peer-checked:bg-[#4648d4] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between p-4 border border-[#E2E8F0] rounded-lg">
                  <div>
                    <h3 className="font-semibold">Commercial Use</h3>
                    <p className="text-sm text-[#64748B]">Allow commercial use of identity.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" />
                    <div className="w-11 h-6 bg-[#E2E8F0] rounded-full peer peer-checked:bg-[#4648d4] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-[#E2E8F0]">
                <button onClick={prevStep} className="px-6 py-2 border border-[#E2E8F0] rounded-lg text-sm font-medium hover:bg-[#dae2fd]">
                  Back
                </button>
                <button onClick={nextStep} className="px-6 py-2 bg-[#4648d4] text-white text-sm font-medium rounded-lg hover:bg-[#6063ee] flex items-center gap-1">
                  Review Consent →
                </button>
              </div>
            </div>
          )}

          {/* ===== STEP 3: REVIEW CONSENT ===== */}
          {step === 3 && (
            <div className="flex flex-col gap-6">
              <div className="text-center">
                <h1 className="text-3xl font-bold text-[#1E293B]">Review Consent</h1>
                <p className="text-sm text-[#64748B] mt-1">Review your consent choices before confirming.</p>
              </div>

              <div className="border border-[#E2E8F0] rounded-lg divide-y divide-[#E2E8F0]">
                <div className="flex items-center justify-between p-4">
                  <span>Voice Verification</span>
                  <span className="text-[#10B981]">✅ Allowed</span>
                </div>
                <div className="flex items-center justify-between p-4">
                  <span>AI Training</span>
                  <span className="text-[#10B981]">✅ Allowed</span>
                </div>
                <div className="flex items-center justify-between p-4">
                  <span>Commercial Use</span>
                  <span className="text-[#EF4444]">❌ Not Allowed</span>
                </div>
              </div>

              <div className="bg-[#f2f3ff] p-4 rounded-lg border-l-4 border-[#4648d4] flex flex-wrap justify-between gap-3">
                <div><span className="text-xs text-[#64748B]">Consent Status</span><p className="font-medium text-[#4648d4]">● Active</p></div>
                <div><span className="text-xs text-[#64748B]">Granted On</span><p className="font-medium">Oct 24, 2023</p></div>
                <div><span className="text-xs text-[#64748B]">Expires On</span><p className="font-medium">Oct 24, 2024</p></div>
              </div>

              <div className="flex flex-col-reverse md:flex-row items-center justify-between gap-3 pt-4 border-t border-[#E2E8F0]">
                <button onClick={prevStep} className="w-full md:w-auto px-6 py-2 border border-[#E2E8F0] rounded-lg text-sm font-medium hover:bg-[#dae2fd]">
                  Back
                </button>
                <button onClick={nextStep} className="w-full md:w-auto px-6 py-2 bg-[#4648d4] text-white text-sm font-medium rounded-lg hover:bg-[#6063ee] flex items-center justify-center gap-1">
                  Confirm Permission →
                </button>
              </div>
            </div>
          )}

          {/* ===== STEP 4: PERMISSION GRANTED ===== */}
          {step === 4 && (
            <div className="flex flex-col items-center justify-center py-12 text-center gap-6">
              <div className="w-24 h-24 bg-[#10B981]/10 rounded-full flex items-center justify-center text-[#10B981] text-5xl">
                ✅
              </div>
              <h1 className="text-3xl font-bold text-[#1E293B]">Permission Granted</h1>
              <p className="text-base text-[#64748B] max-w-md">
                Your consent has been recorded successfully. The requested framework rights have been applied to your identity registry.
              </p>
              <button
                onClick={() => router.push("/dashboard")}
                className="px-6 py-3 bg-[#4648d4] text-white text-sm font-medium rounded-lg hover:bg-[#6063ee] flex items-center gap-2"
              >
                Go to Dashboard →
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}