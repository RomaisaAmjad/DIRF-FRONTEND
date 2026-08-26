"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAppStore } from "@/app/store/useAppStore";

type Step = 1 | 2 | 3 | 4;

const STEP_LABELS: Record<Step, string> = {
  1: "Identity",
  2: "Consent",
  3: "Review",
  4: "Done",
};

export default function ConsentPage() {
  const router = useRouter();
  const storedUserName = useAppStore((state) => state.userName);
  const storedUserEmail = useAppStore((state) => state.userEmail);
  const storedIdNumber = useAppStore((state) => state.idNumber);
  const storedPermissions = useAppStore((state) => state.permissions);
  const setUserData = useAppStore((state) => state.setUserData);
  const setPermissions = useAppStore((state) => state.setPermissions);

  // Stepper state
  const [currentStep, setCurrentStep] = useState<Step>(1);

  // Step 1 Form Data
  const [fullName, setFullName] = useState(storedUserName || "Alex Morgan");
  const [email, setEmail] = useState(storedUserEmail || "alex.morgan@company.com");
  const [idNumber, setIdNumber] = useState(storedIdNumber || "DIRF-98240-ID");
  const [identityInfo, setIdentityInfo] = useState("");
  const [voiceRecorded, setVoiceRecorded] = useState(false);

  // Step 2 Permissions Data
  const [permVoice, setPermVoice] = useState(storedPermissions.voiceVerification ?? true);
  const [permAi, setPermAi] = useState(storedPermissions.aiTraining ?? false);
  const [permCommercial, setPermCommercial] = useState(storedPermissions.commercialUse ?? false);
  const [hasAgreedToTerms, setHasAgreedToTerms] = useState(true);

  // Validation errors
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});

  // Dynamic progress line percentage
  const progressPercent = useMemo(() => {
    switch (currentStep) {
      case 1:
        return 0;
      case 2:
        return 33.33;
      case 3:
        return 66.66;
      case 4:
        return 100;
      default:
        return 0;
    }
  }, [currentStep]);

  // Current formatted date for Step 3
  const formattedDates = useMemo(() => {
    const today = new Date();
    const grantedOn = today.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    const nextYear = new Date(today);
    nextYear.setFullYear(today.getFullYear() + 1);
    const expiresOn = nextYear.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    return { grantedOn, expiresOn };
  }, []);

  // Step 1 validation
  function handleStep1Submit(e: React.FormEvent) {
    e.preventDefault();
    const errors: { [key: string]: string } = {};

    if (!fullName.trim()) errors.fullName = "Full name is required";
    if (!email.trim()) errors.email = "Email is required";
    if (!idNumber.trim()) errors.idNumber = "Identity number is required";

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setFormErrors({});
    setUserData({ name: fullName, email, idNumber });
    setCurrentStep(2);
  }

  // Step 2 validation & submit
  function handleStep2Submit(e: React.FormEvent) {
    e.preventDefault();
    if (!hasAgreedToTerms) {
      setFormErrors({ consent: "You must check 'I consent' to proceed." });
      return;
    }
    setFormErrors({});
    setPermissions({
      voiceVerification: permVoice,
      aiTraining: permAi,
      commercialUse: permCommercial,
    });
    setCurrentStep(3);
  }

  // Step 3 confirm
  function handleStep3Submit() {
    setPermissions({
      voiceVerification: permVoice,
      aiTraining: permAi,
      commercialUse: permCommercial,
    });
    setCurrentStep(4);
  }

  return (
    <div className="min-h-screen bg-background-subtle text-on-surface flex flex-col antialiased">
      {/* Top Header */}
      <header className="bg-surface sticky top-0 w-full z-40 border-b border-border-subtle flex items-center justify-between px-6 sm:px-10 h-16">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-white shadow-sm">
            <svg
              className="w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2.2"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
          </div>
          <div>
            <span className="font-bold text-on-surface tracking-tight text-base">
              DIRF Gateway
            </span>
            <span className="hidden sm:inline-block ml-2 text-xs text-secondary border-l border-border-subtle pl-2">
              Consent Flow
            </span>
          </div>
        </div>

        <div>
          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="text-sm font-medium text-secondary hover:text-text-main px-3 py-1.5 rounded-lg border border-border-subtle bg-white hover:bg-surface-container-low transition-colors"
          >
            Exit to Dashboard
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex justify-center items-center px-4 py-8 sm:py-12 sm:px-6 lg:px-8 overflow-y-auto">
        <div className="w-full max-w-3xl bg-surface-container-lowest rounded-2xl shadow-sm border border-border-subtle p-6 sm:p-10 flex flex-col gap-8">
          {/* Stepper Progress Bar */}
          <div className="w-full">
            <div className="relative flex items-center justify-between">
              {/* Background Inactive Track */}
              <div className="absolute left-0 top-4 -translate-y-1/2 w-full h-0.5 bg-border-subtle z-0" />
              {/* Active Progress Track */}
              <div
                className="absolute left-0 top-4 -translate-y-1/2 h-0.5 bg-primary z-0 transition-all duration-300 ease-in-out"
                style={{ width: `${progressPercent}%` }}
              />

              {/* Step Circles & Labels */}
              {([1, 2, 3, 4] as Step[]).map((step) => {
                const isCompleted = step < currentStep;
                const isActive = step === currentStep;

                return (
                  <div
                    key={step}
                    className="relative z-10 flex flex-col items-center gap-2 bg-surface-container-lowest px-2"
                  >
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center font-medium text-xs transition-all duration-200 shadow-sm ${
                        isCompleted
                          ? "bg-primary text-white"
                          : isActive
                          ? "bg-white border-2 border-primary text-primary ring-4 ring-primary/15"
                          : "bg-surface-container-low border border-border-subtle text-secondary"
                      }`}
                    >
                      {isCompleted ? (
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth="3"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      ) : (
                        step
                      )}
                    </div>
                    <span
                      className={`text-xs font-semibold tracking-tight ${
                        isActive
                          ? "text-primary"
                          : isCompleted
                          ? "text-on-surface"
                          : "text-secondary"
                      }`}
                    >
                      {STEP_LABELS[step]}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* STEP 1: IDENTITY ENROLLMENT */}
          {currentStep === 1 && (
            <form onSubmit={handleStep1Submit} className="flex flex-col gap-6">
              <div className="flex flex-col gap-1">
                <h1 className="text-2xl font-bold text-on-surface tracking-tight">
                  Identity Enrollment
                </h1>
                <p className="text-sm text-secondary">
                  Register your identity with DIRF Gateway to enable identity
                  protection and permission management.
                </p>
              </div>

              {/* Form Input Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Full Name */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="fullName"
                    className="text-xs font-semibold text-on-surface uppercase tracking-wide"
                  >
                    Full Name <span className="text-status-error">*</span>
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (formErrors.fullName) {
                        setFormErrors((prev) => ({ ...prev, fullName: "" }));
                      }
                    }}
                    placeholder="Enter your full name"
                    className="w-full px-3.5 py-2.5 text-sm bg-surface-container-lowest border border-border-subtle rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-on-surface"
                  />
                  {formErrors.fullName && (
                    <span className="text-xs text-status-error">
                      {formErrors.fullName}
                    </span>
                  )}
                </div>

                {/* Email Address */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="email"
                    className="text-xs font-semibold text-on-surface uppercase tracking-wide"
                  >
                    Email Address <span className="text-status-error">*</span>
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (formErrors.email) {
                        setFormErrors((prev) => ({ ...prev, email: "" }));
                      }
                    }}
                    placeholder="Enter your email"
                    className="w-full px-3.5 py-2.5 text-sm bg-surface-container-lowest border border-border-subtle rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-on-surface"
                  />
                  {formErrors.email && (
                    <span className="text-xs text-status-error">
                      {formErrors.email}
                    </span>
                  )}
                </div>
              </div>

              {/* ID Number */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="idNumber"
                  className="text-xs font-semibold text-on-surface uppercase tracking-wide"
                >
                  Identity / Passport / Registry ID{" "}
                  <span className="text-status-error">*</span>
                </label>
                <input
                  id="idNumber"
                  type="text"
                  required
                  value={idNumber}
                  onChange={(e) => {
                    setIdNumber(e.target.value);
                    if (formErrors.idNumber) {
                      setFormErrors((prev) => ({ ...prev, idNumber: "" }));
                    }
                  }}
                  placeholder="e.g. DIRF-98240-ID or National ID"
                  className="w-full px-3.5 py-2.5 text-sm bg-surface-container-lowest border border-border-subtle rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-on-surface font-mono"
                />
                {formErrors.idNumber && (
                  <span className="text-xs text-status-error">
                    {formErrors.idNumber}
                  </span>
                )}
              </div>

              {/* Identity Context / Info */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="identityInfo"
                  className="text-xs font-semibold text-on-surface uppercase tracking-wide"
                >
                  Additional Identity Context{" "}
                  <span className="text-secondary font-normal lowercase">
                    (optional)
                  </span>
                </label>
                <textarea
                  id="identityInfo"
                  rows={2}
                  value={identityInfo}
                  onChange={(e) => setIdentityInfo(e.target.value)}
                  placeholder="Provide additional organization or role context (e.g. Senior Security Analyst, Department of Identity)"
                  className="w-full px-3.5 py-2.5 text-sm bg-surface-container-lowest border border-border-subtle rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-on-surface resize-none"
                />
              </div>

              {/* Voice Enrollment Box */}
              <div className="flex flex-col gap-3 bg-surface-container-low p-5 rounded-xl border border-border-subtle">
                <div className="flex items-center gap-2.5 text-primary">
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
                    />
                  </svg>
                  <h3 className="text-sm font-semibold text-on-surface">
                    Voice Enrollment
                  </h3>
                </div>
                <p className="text-xs text-secondary">
                  Provide a voice sample for biometric identity verification. This
                  enhances your secure profile.
                </p>
                <div className="flex flex-wrap gap-3 mt-1">
                  <button
                    type="button"
                    onClick={() => setVoiceRecorded(!voiceRecorded)}
                    className={`text-xs font-medium px-3.5 py-2 rounded-lg border transition-colors flex items-center gap-2 ${
                      voiceRecorded
                        ? "bg-status-success/10 border-status-success text-status-success"
                        : "bg-white border-border-subtle text-on-surface hover:bg-surface-container-low"
                    }`}
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
                      />
                    </svg>
                    {voiceRecorded ? "Voice Sample Enrolled ✓" : "Record Voice Sample"}
                  </button>

                  <label className="text-xs font-medium px-3.5 py-2 rounded-lg border border-border-subtle bg-white text-on-surface hover:bg-surface-container-low transition-colors flex items-center gap-2 cursor-pointer">
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                      />
                    </svg>
                    <span>Upload Audio Sample</span>
                    <input type="file" accept="audio/*" className="hidden" />
                  </label>
                </div>
              </div>

              {/* Navigation Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t border-border-subtle">
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-lg bg-primary font-medium text-sm text-on-primary hover:bg-primary-container transition-colors shadow-sm flex items-center gap-2 cursor-pointer"
                >
                  <span>Continue</span>
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M14 5l7 7m0 0l-7 7m7-7H3"
                    />
                  </svg>
                </button>
              </div>
            </form>
          )}

          {/* STEP 2: CONSENT & PERMISSIONS */}
          {currentStep === 2 && (
            <form onSubmit={handleStep2Submit} className="flex flex-col gap-6">
              <div className="flex flex-col gap-1 text-center sm:text-left">
                <h1 className="text-2xl font-bold text-on-surface tracking-tight">
                  Consent &amp; Permissions
                </h1>
                <p className="text-sm text-secondary">
                  Choose what rights and permissions you grant to the DIRF
                  framework.
                </p>
              </div>

              {/* Permission Cards */}
              <div className="flex flex-col gap-3.5">
                {/* Permission 1: Voice Verification */}
                <div
                  onClick={() => setPermVoice(!permVoice)}
                  className="flex items-center justify-between p-4 rounded-xl border border-border-subtle bg-white hover:bg-surface-container-low/50 transition-all duration-150 cursor-pointer shadow-xs"
                >
                  <div className="flex items-start gap-3.5 pr-4">
                    <div className="p-2.5 rounded-lg bg-primary/10 text-primary shrink-0">
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
                        />
                      </svg>
                    </div>
                    <div className="flex flex-col">
                      <h3 className="text-sm font-semibold text-on-surface">
                        Voice Verification
                      </h3>
                      <p className="text-xs text-secondary mt-0.5">
                        Allow DIRF Gateway to use your enrolled voice identity for
                        verification and access authorization.
                      </p>
                    </div>
                  </div>

                  {/* Toggle Switch */}
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-secondary font-medium hidden sm:inline">
                      {permVoice ? "Allowed" : "Denied"}
                    </span>
                    <div
                      className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors duration-200 ease-in-out ${
                        permVoice ? "bg-primary" : "bg-border-subtle"
                      }`}
                    >
                      <div
                        className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${
                          permVoice ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {/* Permission 2: AI Training */}
                <div
                  onClick={() => setPermAi(!permAi)}
                  className="flex items-center justify-between p-4 rounded-xl border border-border-subtle bg-white hover:bg-surface-container-low/50 transition-all duration-150 cursor-pointer shadow-xs"
                >
                  <div className="flex items-start gap-3.5 pr-4">
                    <div className="p-2.5 rounded-lg bg-primary/10 text-primary shrink-0">
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                        />
                      </svg>
                    </div>
                    <div className="flex flex-col">
                      <h3 className="text-sm font-semibold text-on-surface">
                        AI Training
                      </h3>
                      <p className="text-xs text-secondary mt-0.5">
                        Allow approved AI systems to use your authorized and
                        anonymized identity signals for model enhancement.
                      </p>
                    </div>
                  </div>

                  {/* Toggle Switch */}
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-secondary font-medium hidden sm:inline">
                      {permAi ? "Allowed" : "Denied"}
                    </span>
                    <div
                      className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors duration-200 ease-in-out ${
                        permAi ? "bg-primary" : "bg-border-subtle"
                      }`}
                    >
                      <div
                        className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${
                          permAi ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {/* Permission 3: Commercial Use */}
                <div
                  onClick={() => setPermCommercial(!permCommercial)}
                  className="flex items-center justify-between p-4 rounded-xl border border-border-subtle bg-white hover:bg-surface-container-low/50 transition-all duration-150 cursor-pointer shadow-xs"
                >
                  <div className="flex items-start gap-3.5 pr-4">
                    <div className="p-2.5 rounded-lg bg-primary/10 text-primary shrink-0">
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                        />
                      </svg>
                    </div>
                    <div className="flex flex-col">
                      <h3 className="text-sm font-semibold text-on-surface">
                        Commercial Use
                      </h3>
                      <p className="text-xs text-secondary mt-0.5">
                        Allow authorized commercial partners to access non-sensitive
                        identity verifications upon request.
                      </p>
                    </div>
                  </div>

                  {/* Toggle Switch */}
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-secondary font-medium hidden sm:inline">
                      {permCommercial ? "Allowed" : "Denied"}
                    </span>
                    <div
                      className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors duration-200 ease-in-out ${
                        permCommercial ? "bg-primary" : "bg-border-subtle"
                      }`}
                    >
                      <div
                        className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${
                          permCommercial ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Explicit "I Consent" Confirmation Checkbox */}
              <div className="p-4 rounded-xl bg-surface-container-low border border-border-subtle flex flex-col gap-2">
                <div className="flex items-start gap-3">
                  <input
                    id="consentAgreement"
                    type="checkbox"
                    checked={hasAgreedToTerms}
                    onChange={(e) => setHasAgreedToTerms(e.target.checked)}
                    className="h-4 w-4 mt-0.5 text-primary border-border-subtle rounded focus:ring-primary/20 cursor-pointer"
                  />
                  <label
                    htmlFor="consentAgreement"
                    className="text-xs text-on-surface font-medium cursor-pointer leading-relaxed"
                  >
                    I consent to the selected identity processing terms and
                    understand that I can modify or revoke these framework rights at
                    any time from the Gateway dashboard.
                  </label>
                </div>
                {formErrors.consent && (
                  <p className="text-xs text-status-error ml-7">
                    {formErrors.consent}
                  </p>
                )}
              </div>

              {/* Navigation Actions */}
              <div className="flex items-center justify-between pt-4 border-t border-border-subtle">
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="px-5 py-2.5 rounded-lg border border-border-subtle font-medium text-sm text-text-main bg-white hover:bg-surface-container-low transition-colors cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-lg bg-primary font-medium text-sm text-on-primary hover:bg-primary-container transition-colors shadow-sm flex items-center gap-2 cursor-pointer"
                >
                  <span>Review Rights</span>
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M14 5l7 7m0 0l-7 7m7-7H3"
                    />
                  </svg>
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: REVIEW CONSENT */}
          {currentStep === 3 && (
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-1">
                <h1 className="text-2xl font-bold text-on-surface tracking-tight">
                  Review Consent
                </h1>
                <p className="text-sm text-secondary">
                  Please review your enrolled identity and granted permissions
                  before final commitment.
                </p>
              </div>

              {/* User Identity Details Card */}
              <div className="p-4 rounded-xl border border-border-subtle bg-white shadow-xs">
                <h3 className="text-xs font-semibold text-secondary uppercase tracking-wider mb-3">
                  Enrolled Identity
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                  <div>
                    <span className="text-xs text-secondary block">Full Name</span>
                    <span className="font-semibold text-on-surface">
                      {fullName || "N/A"}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-secondary block">Email</span>
                    <span className="font-semibold text-on-surface">
                      {email || "N/A"}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-secondary block">
                      ID Number
                    </span>
                    <span className="font-semibold font-mono text-on-surface text-xs">
                      {idNumber || "N/A"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Permissions Summary Table */}
              <div className="flex flex-col gap-2">
                <h3 className="text-xs font-semibold text-secondary uppercase tracking-wider">
                  Permissions Summary
                </h3>
                <div className="border border-border-subtle rounded-xl divide-y divide-border-subtle overflow-hidden bg-white shadow-xs">
                  {/* Item 1: Voice */}
                  <div className="flex items-center justify-between p-3.5 sm:p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
                          />
                        </svg>
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-on-surface">
                          Voice Verification
                        </h4>
                        <p className="text-xs text-secondary">
                          Biometric authentication via audio patterns.
                        </p>
                      </div>
                    </div>
                    <div>
                      {permVoice ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-status-success/10 text-status-success">
                          <svg
                            className="w-3.5 h-3.5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth="3"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                          Allowed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-status-error/10 text-status-error">
                          <svg
                            className="w-3.5 h-3.5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth="3"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                          Not Allowed
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Item 2: AI Training */}
                  <div className="flex items-center justify-between p-3.5 sm:p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                          />
                        </svg>
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-on-surface">
                          AI Training
                        </h4>
                        <p className="text-xs text-secondary">
                          Usage of anonymized data for model improvement.
                        </p>
                      </div>
                    </div>
                    <div>
                      {permAi ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-status-success/10 text-status-success">
                          <svg
                            className="w-3.5 h-3.5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth="3"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                          Allowed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-status-error/10 text-status-error">
                          <svg
                            className="w-3.5 h-3.5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth="3"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                          Not Allowed
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Item 3: Commercial Use */}
                  <div className="flex items-center justify-between p-3.5 sm:p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                          />
                        </svg>
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-on-surface">
                          Commercial Use
                        </h4>
                        <p className="text-xs text-secondary">
                          Sharing verified claims with commercial partners.
                        </p>
                      </div>
                    </div>
                    <div>
                      {permCommercial ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-status-success/10 text-status-success">
                          <svg
                            className="w-3.5 h-3.5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth="3"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                          Allowed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-status-error/10 text-status-error">
                          <svg
                            className="w-3.5 h-3.5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth="3"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                          Not Allowed
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Status Details Box */}
              <div className="bg-surface-container-low rounded-xl p-4 border-l-4 border-primary flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-y border-r border-border-subtle">
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs text-secondary font-medium">
                    Consent Status
                  </span>
                  <span className="text-sm font-semibold text-primary flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-primary" /> Active
                  </span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs text-secondary font-medium">
                    Granted On
                  </span>
                  <span className="text-sm font-semibold text-on-surface">
                    {formattedDates.grantedOn}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs text-secondary font-medium">
                    Expires On
                  </span>
                  <span className="text-sm font-semibold text-on-surface">
                    {formattedDates.expiresOn}
                  </span>
                </div>
              </div>

              {/* Navigation Actions */}
              <div className="flex items-center justify-between pt-4 border-t border-border-subtle">
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  className="px-5 py-2.5 rounded-lg border border-border-subtle font-medium text-sm text-text-main bg-white hover:bg-surface-container-low transition-colors cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleStep3Submit}
                  className="px-6 py-2.5 rounded-lg bg-primary font-medium text-sm text-on-primary hover:bg-primary-container transition-colors shadow-sm flex items-center gap-2 cursor-pointer"
                >
                  <span>Confirm Permission</span>
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: PERMISSION GRANTED (SUCCESS) */}
          {currentStep === 4 && (
            <div className="flex flex-col items-center text-center py-6">
              {/* Success Badge */}
              <div className="w-20 h-20 bg-status-success/10 rounded-full flex items-center justify-center mb-6 shadow-inner">
                <svg
                  className="w-10 h-10 text-status-success"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2.5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-on-surface tracking-tight mb-2">
                Permission Granted
              </h1>
              <p className="text-sm sm:text-base text-secondary max-w-md mb-8 leading-relaxed">
                Your consent has been recorded successfully. The requested framework
                rights have been applied to your identity registry.
              </p>

              {/* Confirmation Details Card */}
              <div className="w-full max-w-md bg-surface-container-low rounded-xl p-4 border border-border-subtle text-left mb-8 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-secondary">Enrolled User:</span>
                  <span className="font-semibold text-on-surface">{fullName}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-secondary">Identity Registry ID:</span>
                  <span className="font-mono font-semibold text-on-surface">
                    {idNumber}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-secondary">Security Status:</span>
                  <span className="text-status-success font-semibold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-status-success" />
                    Protected &amp; Active
                  </span>
                </div>
              </div>

              {/* Action Button */}
              <Link
                href="/dashboard"
                className="w-full sm:w-auto px-8 py-3 bg-primary text-on-primary font-medium text-sm rounded-lg hover:bg-primary-container transition-colors duration-150 flex items-center justify-center gap-2 shadow-sm cursor-pointer"
              >
                <span>Go to Dashboard</span>
                <svg
                  className="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M14 5l7 7m0 0l-7 7m7-7H3"
                  />
                </svg>
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
