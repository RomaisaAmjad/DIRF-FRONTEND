"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppStore, type ConsentRecordInfo } from "@/app/store/useAppStore";

function audioBufferToWav(audioBuffer: AudioBuffer): Blob {
  const frameCount = audioBuffer.length;
  const wavBuffer = new ArrayBuffer(44 + frameCount * 2);
  const view = new DataView(wavBuffer);
  const channels = Array.from({ length: audioBuffer.numberOfChannels }, (_, index) =>
    audioBuffer.getChannelData(index)
  );

  const writeText = (offset: number, value: string) => {
    for (let index = 0; index < value.length; index += 1) {
      view.setUint8(offset + index, value.charCodeAt(index));
    }
  };

  writeText(0, "RIFF");
  view.setUint32(4, 36 + frameCount * 2, true);
  writeText(8, "WAVE");
  writeText(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, audioBuffer.sampleRate, true);
  view.setUint32(28, audioBuffer.sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeText(36, "data");
  view.setUint32(40, frameCount * 2, true);

  for (let frame = 0; frame < frameCount; frame += 1) {
    const monoSample = channels.reduce((sum, channel) => sum + channel[frame], 0) / channels.length;
    const sample = Math.max(-1, Math.min(1, monoSample));
    view.setInt16(44 + frame * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
  }

  return new Blob([wavBuffer], { type: "audio/wav" });
}

export default function ConsentPage() {
  const [step, setStep] = useState(1);
  const router = useRouter();

  // Global store actions
  const {
    setPermissions: setStorePermissions,
    setUserData,
    setSubjectId,
    setConsentRecord,
    userName: storeUserName,
    userEmail: storeUserEmail,
    token,
  } = useAppStore();

  // Auth check state
  const [authChecked, setAuthChecked] = useState(false);

  // Redirect unauthenticated users to login
  useEffect(() => {
    const savedToken = typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;
    const currentToken = token || savedToken;
    if (!currentToken) {
      router.replace("/login");
    } else {
      setAuthChecked(true);
    }
  }, [token, router]);

  // Form State - initialized from store if available, otherwise prompt user
  const [fullName, setFullName] = useState(storeUserName && storeUserName !== "Alex Morgan" ? storeUserName : "");
  const [email, setEmail] = useState(storeUserEmail && storeUserEmail !== "alex.morgan@company.com" ? storeUserEmail : "");
  const [identityInfo, setIdentityInfo] = useState("");
  const [allowVoiceVerification, setAllowVoiceVerification] = useState(true);
  const [allowAiTraining, setAllowAiTraining] = useState(false);
  const [allowCommercialUse, setAllowCommercialUse] = useState(true);
  const [consentDurationDays, setConsentDurationDays] = useState(365);
  const [voiceFileName, setVoiceFileName] = useState<string | null>(null);
  const [voiceFile, setVoiceFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioError, setAudioError] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [createdConsent, setCreatedConsent] = useState<ConsentRecordInfo | null>(null);

  const nextStep = () => {
    if (step < 4) setStep(step + 1);
  };

  const prevStep = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleToggleRecord = async () => {
    if (isRecording) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
        mediaRecorderRef.current.stop();
      }
      setIsRecording(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mediaRecorder = new MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;
        const chunks: BlobPart[] = [];
        mediaRecorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunks.push(e.data);
        };
        mediaRecorder.onstop = async () => {
          stream.getTracks().forEach((track) => track.stop());
          setIsRecording(false);
          try {
            const recordedBlob = new Blob(chunks, { type: mediaRecorder.mimeType || "audio/webm" });
            const audioContext = new AudioContext();
            try {
              const decoded = await audioContext.decodeAudioData(await recordedBlob.arrayBuffer());
              const generatedName = `voice-recording-${Date.now()}.wav`;
              const file = new File([audioBufferToWav(decoded)], generatedName, { type: "audio/wav" });
              setVoiceFile(file);
              setVoiceFileName(file.name);
              setAudioError("");
              setAudioUrl(URL.createObjectURL(file));
            } finally {
              await audioContext.close();
            }
          } catch {
            setVoiceFile(null);
            setVoiceFileName(null);
            setAudioUrl(null);
            setAudioError("The recording could not be converted to WAV. Please try again or upload a WAV/MP3 file.");
          }
        };
        mediaRecorder.start();
        setIsRecording(true);
      } catch (err) {
        console.error("Microphone recording failed:", err);
        setAudioError("Microphone access is unavailable. Please allow microphone access or upload an audio file.");
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const extension = file.name.split(".").pop()?.toLowerCase();
      const supportedTypes: Record<string, string> = {
        wav: "audio/wav",
        mp3: "audio/mpeg",
        flac: "audio/flac",
        ogg: "audio/ogg",
      };
      if (!extension || !supportedTypes[extension] || file.size > 25 * 1024 * 1024) {
        setVoiceFile(null);
        setVoiceFileName(null);
        setAudioUrl(null);
        setAudioError("Choose a WAV, MP3, FLAC, or OGG audio file no larger than 25 MB.");
        return;
      }

      const normalizedFile = file.type
        ? file
        : new File([file], file.name, { type: supportedTypes[extension] });
      setVoiceFile(normalizedFile);
      setVoiceFileName(normalizedFile.name);
      setAudioError("");
      setAudioUrl(URL.createObjectURL(normalizedFile));
    }
  };

  const handleConfirmConsent = async () => {
    setIsSubmitting(true);
    setSubmitError("");

    try {
      const activeToken = token || (typeof window !== "undefined" ? localStorage.getItem("accessToken") : null);
      if (!activeToken) {
        throw new Error("Please sign in again before granting consent.");
      }
      if (!voiceFile) {
        throw new Error("Record or select an audio file before granting consent.");
      }

      const formData = new FormData();
      formData.append("file", voiceFile);
      formData.append("allowVoiceVerification", String(allowVoiceVerification));
      formData.append("allowAiTraining", String(allowAiTraining));
      formData.append("allowCommercialUse", String(allowCommercialUse));
      formData.append(
        "expiresAt",
        new Date(Date.now() + consentDurationDays * 24 * 60 * 60 * 1000).toISOString()
      );

      const response = await fetch("/api/consent/enroll", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${activeToken}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || data.message || "Voice enrollment and consent failed.");
      }

      const record = data.record || data;
      setCreatedConsent(record);

      // Synchronize with global Zustand store
      setUserData({ name: fullName, email });
      setStorePermissions({
        voiceVerification: allowVoiceVerification,
        aiTraining: allowAiTraining,
        commercialUse: allowCommercialUse,
      });
      if (data.subjectId || record.subjectId) {
        setSubjectId(data.subjectId || record.subjectId);
      }
      setConsentRecord(record);

      // Move to Step 4
      setStep(4);
    } catch (err: unknown) {
      console.error("Consent confirmation failed:", err);
      setSubmitError(err instanceof Error ? err.message : "Voice enrollment and consent failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const logoUrl =
    "https://lh3.googleusercontent.com/aida-public/AB6AXuCy2wavwhhvRVCX5gXs7HWxVZzIovYG-sYDDOuS3AnjUNSmrTZlF3wuEPnAdMqMrzXUZrBlI5n7c2u8U39xa96aHFQgFJdDKcLNP85LOY_bDVCjIks-lN8-sVrCjkcYEwA7c8EEemV2Actxen8ZBtEIH9jjyxaa5bI-z6zvMMUjhJTxf12V9HIBi7nMwoSFdJpws7sF3XOgVFdV8GqnpOM4bfOiZHqFrAam1_PDk_LCUOb8ucDqYmtOktLy-F3zzcPZww";

  const todayStr = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const expiryDate = new Date();
  expiryDate.setDate(expiryDate.getDate() + consentDurationDays);
  const expiryStr = expiryDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FC]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[#4648d4] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-[#64748B] font-medium">Verifying authorization...</p>
        </div>
      </div>
    );
  }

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
          {/* ===== PROGRESS BAR ===== */}
          <div className="w-full py-5">
            <div className="relative flex items-center justify-between max-w-sm mx-auto">
              <div className="absolute left-8 right-8 top-1/2 h-0.5 -translate-y-1/2 bg-[#E2E8F0] rounded-full" />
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
                        <span className="material-symbols-outlined text-[16px]">check</span>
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
                  Register your identity with Aegis (DIRF Gateway) to enable multi-modal identity protection and permission management.
                </p>
              </div>

              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-[#1E293B] uppercase tracking-wider">Full Name</label>
                    <input
                      type="text"
                      placeholder="Enter your full name"
                      className="w-full px-3 py-2.5 border border-[#E2E8F0] rounded-md text-sm mt-1 focus:ring-2 focus:ring-[#4648d4]/20 outline-none"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#1E293B] uppercase tracking-wider">Email Address</label>
                    <input
                      type="email"
                      placeholder="Enter your email"
                      className="w-full px-3 py-2.5 border border-[#E2E8F0] rounded-md text-sm mt-1 focus:ring-2 focus:ring-[#4648d4]/20 outline-none"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1E293B] uppercase tracking-wider">Identity Information / Role</label>
                  <textarea
                    rows={3}
                    placeholder="Provide additional identity context (optional)"
                    className="w-full px-3 py-2.5 border border-[#E2E8F0] rounded-md text-sm resize-none mt-1 focus:ring-2 focus:ring-[#4648d4]/20 outline-none"
                    value={identityInfo}
                    onChange={(e) => setIdentityInfo(e.target.value)}
                  />
                </div>
              </div>

              <hr className="border-[#E2E8F0]" />

              <div className="bg-[#f2f3ff] p-4 rounded-lg border border-[#E2E8F0]">
                <div className="flex items-center gap-2">
                  <span className="flex items-center justify-center w-8 h-8 rounded-full bg-[#4648d4] text-white shrink-0">
                    <span className="material-symbols-outlined text-[18px]">mic</span>
                  </span>
                  <h2 className="text-lg font-semibold text-[#1E293B]">Voice & Biometric Enrollment</h2>
                </div>
                <p className="text-sm text-[#64748B] mt-1">
                  Provide a reference voice sample for SpeechBrain 192-dim acoustic pgvector indexing.
                </p>
                <div className="flex flex-wrap items-center gap-3 mt-3">
                  <button
                    type="button"
                    onClick={handleToggleRecord}
                    className={`flex items-center gap-2 border text-sm px-4 py-2 rounded-lg transition-colors ${
                      isRecording
                        ? "bg-red-50 border-red-300 text-red-700 animate-pulse"
                        : "bg-white border-[#E2E8F0] hover:bg-[#dae2fd]"
                    }`}
                  >
                    <span className={`flex items-center justify-center w-6 h-6 rounded-full shrink-0 ${isRecording ? "bg-red-200 text-red-700" : "bg-[#eaebfd] text-[#4648d4]"}`}>
                      <span className="material-symbols-outlined text-[14px]">
                        {isRecording ? "stop" : "record_voice_over"}
                      </span>
                    </span>
                    {isRecording ? "Stop Recording (Live Mic Active)" : "Record with Microphone"}
                  </button>

                  <label className="flex items-center gap-2 bg-white border border-[#E2E8F0] text-sm px-4 py-2 rounded-lg hover:bg-[#dae2fd] transition-colors cursor-pointer">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#eaebfd] text-[#4648d4] shrink-0">
                      <span className="material-symbols-outlined text-[14px]">upload_file</span>
                    </span>
                    Upload Voice File (.wav, .mp3, .flac, .ogg)
                    <input
                      type="file"
                      accept=".wav,.mp3,.flac,.ogg,audio/wav,audio/mpeg,audio/flac,audio/ogg"
                      className="hidden"
                      onChange={handleFileUpload}
                    />
                  </label>

                  {voiceFileName && (
                    <span className="text-xs bg-emerald-50 text-emerald-700 font-medium px-2.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">check</span>
                      {voiceFileName}
                    </span>
                  )}
                </div>

                <p className="mt-2 text-xs text-[#64748B]">
                  The audio is processed to create your voiceprint and is not saved; only the 192 voiceprint numbers and consent record are stored.
                </p>
                {audioError && <p className="mt-2 text-sm text-red-600">{audioError}</p>}

                {audioUrl && (
                  <div className="mt-3 p-3 bg-white border border-emerald-200 rounded-lg">
                    <p className="text-xs font-semibold text-emerald-800 mb-1 flex items-center gap-1">
                      <span className="material-symbols-outlined text-[16px]">volume_up</span>
                      Audio ready: Play it back to check your voice recording:
                    </p>
                    <audio controls src={audioUrl} className="w-full h-8 mt-1" />
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-4 border-t border-[#E2E8F0]">
                <button
                  onClick={nextStep}
                  disabled={!fullName.trim() || !email.trim() || (!voiceFileName && !audioUrl)}
                  className="py-3 px-6 bg-[#4648d4] text-white text-sm font-medium rounded-md hover:bg-[#6063ee] transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Continue →
                </button>
              </div>
            </div>
          )}

          {/* ===== STEP 2: CONSENT & PERMISSIONS ===== */}
          {step === 2 && (
            <div className="flex flex-col gap-6">
              <div className="text-center">
                <h1 className="text-3xl font-bold text-[#1E293B]">Consent & Permissions</h1>
                <p className="text-sm text-[#64748B] mt-1">Configure your digital persona authorization policies.</p>
              </div>

              <div className="flex flex-col gap-3">
                {/* Voice Verification Toggle */}
                <div className="flex items-center justify-between p-4 border border-[#E2E8F0] rounded-lg hover:border-[#4648d4]/40 transition-colors">
                  <div className="flex items-start gap-3">
                    <span className="flex items-center justify-center w-9 h-9 rounded-full bg-[#eaebfd] text-[#4648d4] shrink-0">
                      <span className="material-symbols-outlined text-[20px]">record_voice_over</span>
                    </span>
                    <div>
                      <h3 className="font-semibold text-[#1E293B]">Voice Verification</h3>
                      <p className="text-sm text-[#64748B]">Allow Aegis to use your enrolled voice identity for verification.</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 pl-3">
                    <span className="text-xs font-medium text-[#64748B]">
                      {allowVoiceVerification ? "Allowed" : "Denied"}
                    </span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={allowVoiceVerification}
                        onChange={(e) => setAllowVoiceVerification(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-[#E2E8F0] rounded-full peer peer-checked:bg-[#4648d4] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
                    </label>
                  </div>
                </div>

                {/* AI Training Toggle */}
                <div className="flex items-center justify-between p-4 border border-[#E2E8F0] rounded-lg hover:border-[#4648d4]/40 transition-colors">
                  <div className="flex items-start gap-3">
                    <span className="flex items-center justify-center w-9 h-9 rounded-full bg-[#eaebfd] text-[#4648d4] shrink-0">
                      <span className="material-symbols-outlined text-[20px]">smart_toy</span>
                    </span>
                    <div>
                      <h3 className="font-semibold text-[#1E293B]">AI Training (Module 7 Gate)</h3>
                      <p className="text-sm text-[#64748B]">Allow approved AI systems to ingest your voice & text for model fine-tuning.</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 pl-3">
                    <span className="text-xs font-medium text-[#64748B]">
                      {allowAiTraining ? "Allowed" : "Denied"}
                    </span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={allowAiTraining}
                        onChange={(e) => setAllowAiTraining(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-[#E2E8F0] rounded-full peer peer-checked:bg-[#4648d4] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
                    </label>
                  </div>
                </div>

                {/* Commercial Use Toggle */}
                <div className="flex items-center justify-between p-4 border border-[#E2E8F0] rounded-lg hover:border-[#4648d4]/40 transition-colors">
                  <div className="flex items-start gap-3">
                    <span className="flex items-center justify-center w-9 h-9 rounded-full bg-[#eaebfd] text-[#4648d4] shrink-0">
                      <span className="material-symbols-outlined text-[20px]">storefront</span>
                    </span>
                    <div>
                      <h3 className="font-semibold text-[#1E293B]">Commercial Use & Royalties</h3>
                      <p className="text-sm text-[#64748B]">Allow authorized commercial usage and generate automated royalties.</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 pl-3">
                    <span className="text-xs font-medium text-[#64748B]">
                      {allowCommercialUse ? "Allowed" : "Denied"}
                    </span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={allowCommercialUse}
                        onChange={(e) => setAllowCommercialUse(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-[#E2E8F0] rounded-full peer peer-checked:bg-[#4648d4] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
                    </label>
                  </div>
                </div>
              </div>

              {/* Duration Picker */}
              <div className="p-4 border border-[#E2E8F0] rounded-lg bg-[#f8f9fc]">
                <div className="flex items-center gap-2 mb-3">
                  <span className="flex items-center justify-center w-9 h-9 rounded-full bg-[#eaebfd] text-[#4648d4] shrink-0">
                    <span className="material-symbols-outlined text-[20px]">timer</span>
                  </span>
                  <div>
                    <h3 className="font-semibold text-[#1E293B]">Consent Duration</h3>
                    <p className="text-sm text-[#64748B]">How long should this consent remain active?</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { label: "30 Days", days: 30 },
                    { label: "90 Days", days: 90 },
                    { label: "1 Year", days: 365 },
                    { label: "2 Years", days: 730 },
                  ].map((opt) => (
                    <button
                      key={opt.days}
                      type="button"
                      onClick={() => setConsentDurationDays(opt.days)}
                      className={`py-2 px-3 rounded-lg text-sm font-semibold border transition-colors ${
                        consentDurationDays === opt.days
                          ? "bg-[#4648d4] text-white border-[#4648d4] shadow-sm"
                          : "bg-white text-[#1E293B] border-[#E2E8F0] hover:border-[#4648d4]/40"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-[#64748B] mt-2">
                  ⏰ Expires on:{" "}
                  <strong>{new Date(Date.now() + consentDurationDays * 24 * 60 * 60 * 1000).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</strong>
                </p>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-[#E2E8F0]">
                <button
                  onClick={prevStep}
                  className="px-6 py-2 border border-[#E2E8F0] rounded-lg text-sm font-medium hover:bg-[#dae2fd] transition-colors"
                >
                  ← Back
                </button>
                <div className="flex items-center gap-3">
                  {!allowVoiceVerification && !allowAiTraining && !allowCommercialUse && (
                    <span className="text-xs text-amber-600 font-medium">
                      Select at least one permission flag to continue
                    </span>
                  )}
                  <button
                    onClick={nextStep}
                    disabled={!allowVoiceVerification && !allowAiTraining && !allowCommercialUse}
                    className="px-6 py-2 bg-[#4648d4] text-white text-sm font-medium rounded-lg hover:bg-[#6063ee] flex items-center gap-1 shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Review Consent →
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ===== STEP 3: REVIEW CONSENT ===== */}
          {step === 3 && (
            <div className="flex flex-col gap-6">
              <div className="text-center">
                <h1 className="text-3xl font-bold text-[#1E293B]">Review Consent</h1>
                <p className="text-sm text-[#64748B] mt-1">
                  Review your choices before cryptographically anchoring to the Aegis Gateway.
                </p>
              </div>

              {submitError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px]">error</span>
                  <span>{submitError}</span>
                </div>
              )}

              <div>
                <p className="text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-2">
                  Permissions Summary for {fullName}
                </p>
                <div className="border border-[#E2E8F0] rounded-lg divide-y divide-[#E2E8F0]">
                  {/* Voice Summary */}
                  <div className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center justify-center w-9 h-9 rounded-full bg-[#eaebfd] text-[#4648d4] shrink-0">
                        <span className="material-symbols-outlined text-[20px]">record_voice_over</span>
                      </span>
                      <div>
                        <p className="font-semibold text-[#1E293B]">Voice Verification</p>
                        <p className="text-sm text-[#64748B]">Biometric acoustic authentication via ECAPA-TDNN.</p>
                      </div>
                    </div>
                    {allowVoiceVerification ? (
                      <span className="flex items-center gap-1 text-xs font-semibold text-[#10B981] bg-[#10B981]/10 px-3 py-1 rounded-full shrink-0">
                        <span className="material-symbols-outlined text-[16px]">check_circle</span> Allowed
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-xs font-semibold text-[#EF4444] bg-[#EF4444]/10 px-3 py-1 rounded-full shrink-0">
                        <span className="material-symbols-outlined text-[16px]">cancel</span> Not Allowed
                      </span>
                    )}
                  </div>

                  {/* AI Training Summary */}
                  <div className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center justify-center w-9 h-9 rounded-full bg-[#eaebfd] text-[#4648d4] shrink-0">
                        <span className="material-symbols-outlined text-[20px]">smart_toy</span>
                      </span>
                      <div>
                        <p className="font-semibold text-[#1E293B]">AI Training</p>
                        <p className="text-sm text-[#64748B]">Usage of persona data for model pre-training / fine-tuning.</p>
                      </div>
                    </div>
                    {allowAiTraining ? (
                      <span className="flex items-center gap-1 text-xs font-semibold text-[#10B981] bg-[#10B981]/10 px-3 py-1 rounded-full shrink-0">
                        <span className="material-symbols-outlined text-[16px]">check_circle</span> Allowed
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-xs font-semibold text-[#EF4444] bg-[#EF4444]/10 px-3 py-1 rounded-full shrink-0">
                        <span className="material-symbols-outlined text-[16px]">cancel</span> Not Allowed
                      </span>
                    )}
                  </div>

                  {/* Commercial Summary */}
                  <div className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center justify-center w-9 h-9 rounded-full bg-[#eaebfd] text-[#4648d4] shrink-0">
                        <span className="material-symbols-outlined text-[20px]">storefront</span>
                      </span>
                      <div>
                        <p className="font-semibold text-[#1E293B]">Commercial Use & Royalties</p>
                        <p className="text-sm text-[#64748B]">Third-party licensing with automated ledger payout records.</p>
                      </div>
                    </div>
                    {allowCommercialUse ? (
                      <span className="flex items-center gap-1 text-xs font-semibold text-[#10B981] bg-[#10B981]/10 px-3 py-1 rounded-full shrink-0">
                        <span className="material-symbols-outlined text-[16px]">check_circle</span> Allowed
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-xs font-semibold text-[#EF4444] bg-[#EF4444]/10 px-3 py-1 rounded-full shrink-0">
                        <span className="material-symbols-outlined text-[16px]">cancel</span> Not Allowed
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Dynamic Metadata Box */}
              <div className="bg-[#f2f3ff] p-4 rounded-lg border-l-4 border-[#4648d4] flex flex-wrap justify-between gap-3 text-sm">
                <div>
                  <span className="text-xs text-[#64748B]">Subject Account</span>
                  <p className="font-medium text-[#1E293B]">{email}</p>
                </div>
                <div>
                  <span className="text-xs text-[#64748B]">Consent Status</span>
                  <p className="font-semibold text-[#4648d4]">● Ready to Sign</p>
                </div>
                <div>
                  <span className="text-xs text-[#64748B]">Granted On</span>
                  <p className="font-medium">{todayStr}</p>
                </div>
                <div>
                  <span className="text-xs text-[#64748B]">Valid Until</span>
                  <p className="font-medium">{new Date(Date.now() + consentDurationDays * 24 * 60 * 60 * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p>
                </div>
              </div>

              <div className="flex flex-col-reverse md:flex-row items-center justify-between gap-3 pt-4 border-t border-[#E2E8F0]">
                <button
                  onClick={prevStep}
                  disabled={isSubmitting}
                  className="w-full md:w-auto px-6 py-2 border border-[#E2E8F0] rounded-lg text-sm font-medium hover:bg-[#dae2fd] transition-colors disabled:opacity-50"
                >
                  ← Back
                </button>
                <button
                  onClick={handleConfirmConsent}
                  disabled={isSubmitting}
                  className="w-full md:w-auto px-6 py-2.5 bg-[#4648d4] text-white text-sm font-semibold rounded-lg hover:bg-[#6063ee] flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                      Signing Cryptographic Consent...
                    </>
                  ) : (
                    <>Confirm & Grant Consent →</>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* ===== STEP 4: PERMISSION GRANTED ===== */}
          {step === 4 && (
            <div className="flex flex-col items-center justify-center py-8 text-center gap-5">
              <div className="w-20 h-20 bg-[#10B981]/10 rounded-full flex items-center justify-center">
                <div className="w-14 h-14 bg-[#10B981] rounded-full flex items-center justify-center shadow-md">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M5 13l4 4L19 7"
                      stroke="white"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              </div>

              <div>
                <h1 className="text-2xl font-bold text-[#1E293B]">
                  Voiceprint and consent saved successfully
                </h1>
                <p className="text-sm text-[#64748B] max-w-md mx-auto mt-1">
                  Your audio was processed into a voiceprint, and the raw audio was not saved.
                </p>
              </div>

              {/* Cryptographic Receipt Card */}
              <div className="w-full max-w-lg bg-slate-50 border border-slate-200 rounded-xl p-4 text-left space-y-2.5">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px] text-emerald-600">verified</span>
                    Aegis Gateway Receipt
                  </span>
                  <span className="text-[11px] font-mono bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-semibold">
                    STATUS: GRANTED
                  </span>
                </div>

                <div>
                  <span className="text-xs text-[#64748B] block">Subject ID:</span>
                  <span className="text-xs font-mono font-bold text-slate-800 bg-white px-2 py-1 rounded border border-slate-200 block truncate">
                    {createdConsent?.subjectId || "Unavailable"}
                  </span>
                </div>

                {createdConsent?.jwtJti && (
                  <div>
                    <span className="text-xs text-[#64748B] block">Consent Token JTI (Audit Reference):</span>
                    <span className="text-xs font-mono text-slate-700 bg-white px-2 py-1 rounded border border-slate-200 block truncate">
                      {createdConsent.jwtJti}
                    </span>
                  </div>
                )}

                {createdConsent?.jwtToken && (
                  <div>
                    <span className="text-xs text-[#64748B] block">Cryptographic JWT Token:</span>
                    <span className="text-[10px] font-mono text-indigo-700 bg-indigo-50/70 px-2 py-1 rounded border border-indigo-200 block truncate">
                      {createdConsent.jwtToken}
                    </span>
                  </div>
                )}

                <div className="pt-2 flex flex-wrap gap-2">
                  <span
                    className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                      allowVoiceVerification
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    Voice: {allowVoiceVerification ? "✓ ALLOWED" : "✗ DENIED"}
                  </span>
                  <span
                    className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                      allowAiTraining
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    AI Training: {allowAiTraining ? "✓ ALLOWED" : "✗ DENIED"}
                  </span>
                  <span
                    className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                      allowCommercialUse
                        ? "bg-indigo-100 text-indigo-700"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    Commercial: {allowCommercialUse ? "✓ ROYALTY ELIGIBLE" : "✗ DISABLED"}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
                <button
                  onClick={() => router.push("/dashboard")}
                  className="px-6 py-2.5 bg-[#4648d4] text-white text-sm font-semibold rounded-lg hover:bg-[#6063ee] flex items-center gap-2 shadow-sm transition-all"
                >
                  Go to Dashboard →
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
