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

              {[
                { n: 1, label: "01 Identity" },
                { n: 2, label: "02 Consent" },
                { n: 3, label: "03 Review" },
                { n: 4, label: "04 Complete" },
              ].map(({ n, label }) => {
                const isCompleted = step > n;
                const isCurrent = step === n;
                const isUpcoming = step < n;
                return (
                  <div key={n} className="relative z-10 flex flex-col items-center">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-all ${
                        isCompleted
                          ? "bg-[#4648d4] text-white"
                          : isCurrent
                          ? "bg-white text-[#4648d4] border-2 border-[#4648d4] ring-4 ring-[#4648d4]/20"
                          : "bg-[#E2E8F0] text-[#5c5f61]"
                      }`}
                    >
                      {isCompleted ? (
                        <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>check</span>
                      ) : (
                        n
                      )}
                    </div>
                    <span
                      className={`text-[11px] font-medium mt-1.5 ${
                        isUpcoming ? "text-[#5c5f61]" : "text-[#4648d4]"
                      }`}
                    >
                      {label}
                    </span>
                  </div>
                );
              })}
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
                  <span className="flex items-center justify-center w-8 h-8 rounded-full bg-[#4648d4] text-white shrink-0">
                    <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>mic</span>
                  </span>
                  <h2 className="text-lg font-semibold text-[#1E293B]">Voice Enrollment</h2>
                </div>
                <p className="text-sm text-[#64748B]">
                  Provide a voice sample for identity verification. This enhances your secure profile.
                </p>
                <div className="flex gap-3 mt-2">
                  <button className="flex items-center gap-2 bg-white border border-[#E2E8F0] text-sm px-4 py-2 rounded-lg hover:bg-[#dae2fd]">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#eaebfd] text-[#4648d4] shrink-0">
                      <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>record_voice_over</span>
                    </span>
                    Record Voice
                  </button>
                  <button className="flex items-center gap-2 bg-white border border-[#E2E8F0] text-sm px-4 py-2 rounded-lg hover:bg-[#dae2fd]">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#eaebfd] text-[#4648d4] shrink-0">
                      <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>upload_file</span>
                    </span>
                    Upload Voice Sample
                  </button>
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
                  <div className="flex items-start gap-3">
                    <span className="flex items-center justify-center w-9 h-9 rounded-full bg-[#eaebfd] text-[#4648d4] shrink-0">
                      <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>record_voice_over</span>
                    </span>
                    <div>
                      <h3 className="font-semibold">Voice Verification</h3>
                      <p className="text-sm text-[#64748B]">Allow DIRF Gateway to use your enrolled voice identity for verification.</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 pl-3">
                    <span className="text-xs font-medium text-[#64748B]">Allow</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" defaultChecked className="sr-only peer" />
                      <div className="w-11 h-6 bg-[#E2E8F0] rounded-full peer peer-checked:bg-[#4648d4] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
                    </label>
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 border border-[#E2E8F0] rounded-lg">
                  <div className="flex items-start gap-3">
                    <span className="flex items-center justify-center w-9 h-9 rounded-full bg-[#eaebfd] text-[#4648d4] shrink-0">
                      <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>smart_toy</span>
                    </span>
                    <div>
                      <h3 className="font-semibold">AI Training</h3>
                      <p className="text-sm text-[#64748B]">Allow approved AI systems to use your authorized data for training.</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 pl-3">
                    <span className="text-xs font-medium text-[#64748B]">Allow</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" defaultChecked className="sr-only peer" />
                      <div className="w-11 h-6 bg-[#E2E8F0] rounded-full peer peer-checked:bg-[#4648d4] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
                    </label>
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 border border-[#E2E8F0] rounded-lg">
                  <div className="flex items-start gap-3">
                    <span className="flex items-center justify-center w-9 h-9 rounded-full bg-[#eaebfd] text-[#4648d4] shrink-0">
                      <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>storefront</span>
                    </span>
                    <div>
                      <h3 className="font-semibold">Commercial Use</h3>
                      <p className="text-sm text-[#64748B]">Allow authorized commercial use of your digital identity.</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 pl-3">
                    <span className="text-xs font-medium text-[#64748B]">Allow</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" />
                      <div className="w-11 h-6 bg-[#E2E8F0] rounded-full peer peer-checked:bg-[#4648d4] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
                    </label>
                  </div>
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

              <div>
                <p className="text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-2">Permissions Summary</p>
                <div className="border border-[#E2E8F0] rounded-lg divide-y divide-[#E2E8F0]">
                  <div className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center justify-center w-9 h-9 rounded-full bg-[#eaebfd] text-[#4648d4] shrink-0">
                        <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>record_voice_over</span>
                      </span>
                      <div>
                        <p className="font-semibold text-[#1E293B]">Voice Verification</p>
                        <p className="text-sm text-[#64748B]">Biometric authentication via audio patterns.</p>
                      </div>
                    </div>
                    <span className="flex items-center gap-1 text-xs font-medium text-[#10B981] bg-[#10B981]/10 px-3 py-1 rounded-full shrink-0">
                      <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span> Allowed
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center justify-center w-9 h-9 rounded-full bg-[#eaebfd] text-[#4648d4] shrink-0">
                        <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>smart_toy</span>
                      </span>
                      <div>
                        <p className="font-semibold text-[#1E293B]">AI Training</p>
                        <p className="text-sm text-[#64748B]">Usage of anonymized data for model improvement.</p>
                      </div>
                    </div>
                    <span className="flex items-center gap-1 text-xs font-medium text-[#10B981] bg-[#10B981]/10 px-3 py-1 rounded-full shrink-0">
                      <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span> Allowed
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center justify-center w-9 h-9 rounded-full bg-[#eaebfd] text-[#4648d4] shrink-0">
                        <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>storefront</span>
                      </span>
                      <div>
                        <p className="font-semibold text-[#1E293B]">Commercial Use</p>
                        <p className="text-sm text-[#64748B]">Sharing data with third-party marketing partners.</p>
                      </div>
                    </div>
                    <span className="flex items-center gap-1 text-xs font-medium text-[#EF4444] bg-[#EF4444]/10 px-3 py-1 rounded-full shrink-0">
                      <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>cancel</span> Not Allowed
                    </span>
                  </div>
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
              <div className="w-24 h-24 bg-[#10B981]/10 rounded-full flex items-center justify-center">
                <div className="w-16 h-16 bg-[#10B981] rounded-full flex items-center justify-center">
                  <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
                    <path d="M5 13l4 4L19 7" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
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