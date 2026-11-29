"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import AlertsSection from "../components/AlertsSection";
import RoyaltyLedgerCard from "../components/RoyaltyLedgerCard";
import AuditLedgerCard from "../components/AuditLedgerCard";
import AppBSandboxModal from "../components/AppBSandboxModal";
import ManagePermissionsModal from "../components/ManagePermissionsModal";
import { useAppStore } from "../store/useAppStore";

const DEFAULT_USER_ID = "afab7626-3584-4162-9315-c180478b8ec4";

type StatsData = {
  identityStatus: string;
  isIdentityProtected: boolean;
  activePermissionsCount: number;
  pendingAlertsCount: number;
  auditEvents24h: number;
};

export default function DashboardPage() {
  const storeIdNumber = useAppStore((state) => state.idNumber);
  const storeSubjectId = useAppStore((state) => state.subjectId);
  const voiceVerification = useAppStore((state) => state.permissions.voiceVerification);
  const aiTraining = useAppStore((state) => state.permissions.aiTraining);
  const commercialUse = useAppStore((state) => state.permissions.commercialUse);
  const consentRecord = useAppStore((state) => state.consentRecord);
  const setStorePermissions = useAppStore((state) => state.setPermissions);
  const setConsentRecord = useAppStore((state) => state.setConsentRecord);

  // Allow URL query parameter ?userId= or ?subjectId= to override store / default
  const [urlUserId, setUrlUserId] = useState<string | null>(null);
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const qUser = params.get("userId") || params.get("subjectId");
      if (qUser) setUrlUserId(qUser);
    }
  }, []);

  // Priority: URL param > IdentitySubject ID from store/consent > User ID > default
  const activeUserId = urlUserId || storeSubjectId || consentRecord?.subjectId || storeIdNumber || DEFAULT_USER_ID;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSandboxOpen, setIsSandboxOpen] = useState(false);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [isRevoking, setIsRevoking] = useState(false);
  const [statsLoading, setStatsLoading] = useState(true);
  const [unreadAlertsCount, setUnreadAlertsCount] = useState<number>(0);
  const [stats, setStats] = useState<StatsData>({
    identityStatus: "Protected",
    isIdentityProtected: true,
    activePermissionsCount: 0,
    pendingAlertsCount: 0,
    auditEvents24h: 0,
  });

  // Sync state from server on load so modal and KPI cards always reflect latest state
  useEffect(() => {
    async function syncPermissionsFromServer() {
      try {
        const res = await fetch("/api/consent");
        if (res.ok) {
          const data = await res.json();
          if (data?.latestPermissions) {
            setStorePermissions({
              voiceVerification: Boolean(data.latestPermissions.voice),
              aiTraining: Boolean(data.latestPermissions.ai),
              commercialUse: Boolean(data.latestPermissions.comm),
            });
            if (consentRecord) {
              setConsentRecord({
                ...consentRecord,
                status: data.latestPermissions.status || "granted",
                allowVoiceVerification: Boolean(data.latestPermissions.voice),
                allowAiTraining: Boolean(data.latestPermissions.ai),
                allowCommercialUse: Boolean(data.latestPermissions.comm),
              });
            }
          }
        }
      } catch (err) {
        console.error("Failed to sync server permissions", err);
      }
    }
    syncPermissionsFromServer();
  }, []);

  const fetchDashboardStats = useCallback(async () => {
    try {
      setStatsLoading(true);
      // Calculate active permissions
      let activePerms = 0;
      if (voiceVerification) activePerms++;
      if (aiTraining) activePerms++;
      if (commercialUse) activePerms++;

      // Fetch alert stats
      let pendingAlerts = 0;
      try {
        const alertStatsRes = await fetch(
          `/api/alerts/stats?userId=${encodeURIComponent(activeUserId)}`,
          { cache: "no-store" }
        );
        if (alertStatsRes.ok) {
          const json = await alertStatsRes.json();
          if (json?.success && json?.data) {
            pendingAlerts = Number(json.data.unread) || 0;
          }
        }
      } catch (e) {
        console.error("Failed to fetch alert stats", e);
      }
      setUnreadAlertsCount(pendingAlerts);

      // Fetch audit events for last 24h
      let auditCount24h = 0;
      try {
        const auditRes = await fetch("/api/audit-log", { cache: "no-store" });
        if (auditRes.ok) {
          const auditJson = await auditRes.json();
          if (Array.isArray(auditJson?.logs)) {
            const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
            auditCount24h = auditJson.logs.filter((l: any) => l.createdAt && new Date(l.createdAt).getTime() >= dayAgo).length;
          } else if (typeof auditJson?.count === "number") {
            auditCount24h = auditJson.count;
          }
        }
      } catch (e) {
        console.error("Failed to fetch audit log", e);
      }

      const isProtected = activePerms > 0 && consentRecord?.status !== "revoked";
      setStats({
        identityStatus: isProtected ? "Protected" : "Revoked / Inactive",
        isIdentityProtected: isProtected,
        activePermissionsCount: isProtected ? activePerms : 0,
        pendingAlertsCount: pendingAlerts,
        auditEvents24h: auditCount24h,
      });
    } catch (e) {
      console.error(e);
    } finally {
      setStatsLoading(false);
    }
  }, [activeUserId, voiceVerification, aiTraining, commercialUse, consentRecord?.status]);

  useEffect(() => {
    fetchDashboardStats();
  }, [fetchDashboardStats]);

  const handleUnreadCountChange = useCallback((count: number) => {
    setUnreadAlertsCount((prev) => (prev === count ? prev : count));
    setStats((prev) => (prev.pendingAlertsCount === count ? prev : { ...prev, pendingAlertsCount: count }));
  }, []);

  const handleRevokeConsent = async () => {
    if (!confirm("Are you sure you want to revoke your consent? This will invalidate all active permissions and append a revocation receipt to the SHA-256 audit chain.")) {
      return;
    }
    try {
      setIsRevoking(true);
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
        if (consentRecord) {
          setConsentRecord({ ...consentRecord, status: "revoked" });
        }
        await fetchDashboardStats();
      }
    } catch (e) {
      console.error("Revoke error:", e);
    } finally {
      setIsRevoking(false);
    }
  };

  const logoUrl = "https://lh3.googleusercontent.com/aida-public/AB6AXuAVflrJ2ebcQ3qr7Y2_Fb9bQdVRERpkGRXxecZmwjH093oAPVWSMAqyUrNHgXc-kHRGNdYFRxMh8e43dU0KhLeqtA10cumRUPTSsApzl2CX0au2oDF8V38QWjvK4S_e0o1KbSAXT69j_p_0pVvbZYe98vruylAqDGK_zzdcu7_IWxIDDd_ps1Ug75MSnmisJ__ddSzJmmlnUulWimgHa7Wjd8xuWHN47L8731-UHzwuXFozU-Aesxpb9GrAY7vPrCWLIA";

  return (
    <div className="bg-[#F8F9FC] text-[#1E293B] font-sans antialiased flex min-h-screen overflow-x-hidden">
      {mobileMenuOpen && (
        <div className="fixed inset-0 bg-black/40 z-40 md:hidden backdrop-blur-xs" onClick={() => setMobileMenuOpen(false)} />
      )}
      <aside className={`fixed h-full w-[260px] left-0 top-0 border-r border-[#E2E8F0] shadow-sm bg-white flex flex-col py-4 px-3 overflow-y-auto z-50 transition-transform duration-300 ease-in-out ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}>
        <div className="px-4 mb-6 flex items-center justify-between">
          <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)}>
            <img src={logoUrl} alt="Aegis Gateway Logo" className="h-12 w-auto object-contain cursor-pointer" />
          </Link>
          <button onClick={() => setMobileMenuOpen(false)} className="md:hidden text-[#5c5f61] p-1 rounded hover-bg-[#f2f3ff]">
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
        <div className="px-4 mb-6">
          <Link href="/consent" onClick={() => setMobileMenuOpen(false)} className="w-full bg-[#4648d4] hover:bg-[#6063ee] text-white py-2 px-4 rounded-md text-sm font-medium transition-colors duration-200 shadow-sm flex items-center justify-center gap-2">
            <span className="material-symbols-outlined text-[18px]">add</span>
            New Permission
          </Link>
        </div>
        <nav className="flex-1 space-y-[2px]">
          <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 px-4 py-2 rounded-md text-sm font-bold border-l-4 border-[#4648d4] bg-[#f2f3ff] text-[#4648d4]">
            <span className="material-symbols-outlined text-[20px]">dashboard</span>
            Dashboard
          </Link>
          <Link href="/alerts" onClick={() => setMobileMenuOpen(false)} className="flex items-center justify-between px-4 py-2 rounded-md text-sm font-medium text-[#5c5f61] hover:bg-[#f2f3ff]">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[20px]">security</span>
              Security Alerts
            </div>
            {unreadAlertsCount > 0 && (
              <span className="bg-[#EF4444] text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">{unreadAlertsCount}</span>
            )}
          </Link>
          <Link href="/ownership-tag" onClick={() => setMobileMenuOpen(false)} className="flex items-center justify-between px-4 py-2 rounded-md text-sm font-medium text-[#5c5f61] hover:bg-[#f2f3ff]">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[20px]">sell</span>
              Provenance Tags
            </div>
            <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-bold">Phase 2</span>
          </Link>
          <Link href="/training-authorization" onClick={() => setMobileMenuOpen(false)} className="flex items-center justify-between px-4 py-2 rounded-md text-sm font-medium text-[#5c5f61] hover:bg-[#f2f3ff]">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[20px]">model_training</span>
              AI Training Gate
            </div>
            <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-bold">Phase 2</span>
          </Link>
          {[{ icon: "gavel", label: "Framework Rights" }, { icon: "fact_check", label: "Compliance Log" }, { icon: "hub", label: "Integrations" }, { icon: "settings", label: "Settings" }].map((item) => (
            <div key={item.label} className="flex items-center justify-between px-4 py-2 rounded-md text-sm font-medium text-[#94A3B8] cursor-not-allowed">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                {item.label}
              </div>
              <span className="text-[9px] bg-slate-100 text-slate-400 px-1.5 py-0.5 rounded">Coming Soon</span>
            </div>
          ))}
        </nav>
        <div className="mt-auto pt-4 border-t border-[#E2E8F0] space-y-[2px]">
          {[{ icon: "help", label: "Support" }, { icon: "description", label: "Documentation" }].map((item) => (
            <a key={item.label} href="#" className="flex items-center gap-3 px-4 py-2 rounded-md text-sm font-medium text-[#5c5f61] hover:bg-[#f2f3ff]">
              <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
              {item.label}
            </a>
          ))}
        </div>
      </aside>

      <div className="flex-1 flex flex-col md:ml-[260px] min-h-screen overflow-x-hidden">
        <header className="sticky top-0 w-full z-40 border-b border-[#E2E8F0] bg-white flex items-center justify-between px-4 sm:px-6 h-16 shadow-sm">
          <div className="flex-1 flex items-center gap-3">
            <button onClick={() => setMobileMenuOpen(true)} className="md:hidden text-[#5c5f61] hover:text-[#4648d4] p-1.5 rounded hover:bg-[#f2f3ff]" aria-label="Open sidebar">
              <span className="material-symbols-outlined text-[24px]">menu</span>
            </button>
            <div className="relative w-full max-w-xs sm:max-w-sm">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#5c5f61] text-[20px]">search</span>
              <input type="text" placeholder="Search..." className="w-full pl-10 pr-3 py-1.5 rounded border border-[#E2E8F0] bg-white focus:ring-2 focus:ring-[#4648d4]/20 outline-none text-sm text-[#1E293B] placeholder:text-[#c5c6c9]" />
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Live Demo Trigger: App B Clone Check */}
            <button
              onClick={() => setIsSandboxOpen(true)}
              className="flex items-center gap-2 bg-[#4648d4] hover:bg-[#6063ee] text-white px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all shadow-xs hover:shadow-sm"
              title="Launch external App B clone check simulator"
            >
              <svg className="w-4 h-4 fill-none stroke-current stroke-2 shrink-0" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 008 11a4 4 0 118 0c0 1.017-.07 2.019-.203 3m-2.118 6.844A21.88 21.88 0 0015.171 17m3.839 1.132c.645-2.266.99-4.659.99-7.132A8 8 0 004.07 9m5.93 7a4 4 0 01-1.009-2.684" />
              </svg>
              <span className="hidden sm:inline">Simulate App B (Clone Check)</span>
              <span className="sm:hidden">App B Simulator</span>
            </button>

            <Link href="/alerts" title={`${unreadAlertsCount} unread security alerts`} className="text-[#5c5f61] hover:text-[#4648d4] p-1.5 rounded-full hover:bg-[#f2f3ff] relative">
              <span className="material-symbols-outlined text-[22px]">notifications</span>
              {unreadAlertsCount > 0 && (
                <span className="absolute top-0 right-0 min-w-[16px] h-[16px] px-1 bg-[#EF4444] text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white">{unreadAlertsCount}</span>
              )}
            </Link>
          </div>
        </header>

        <main className="flex-1 p-6 overflow-y-auto space-y-6">
          {/* Top KPI Cards */}
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-white rounded-lg shadow-xs border border-[#E2E8F0] flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-semibold text-[#5c5f61] uppercase tracking-wider mb-1">Identity Status</h3>
                <div className="flex items-center gap-2">
                  <span className={`inline-block w-2.5 h-2.5 rounded-full ${stats.isIdentityProtected ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`} />
                  <p className="text-lg font-bold text-[#1E293B]">{stats.identityStatus}</p>
                </div>
                {stats.isIdentityProtected && consentRecord?.expiresAt && (
                  <p className="text-[10px] text-[#64748B] mt-1 flex items-center gap-1">
                    <span className="material-symbols-outlined text-[13px] text-[#4648d4]">timer</span>
                    Expires: {new Date(consentRecord.expiresAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  </p>
                )}
              </div>
              <div className="mt-3">
                {stats.isIdentityProtected ? (
                  <button
                    onClick={() => setIsManageModalOpen(true)}
                    className="text-xs font-semibold text-[#4648d4] hover:text-[#6063ee] bg-[#f2f3ff] hover:bg-[#e0e1ff] border border-[#4648d4]/30 px-2.5 py-1 rounded transition-colors"
                  >
                    ⚙ Manage / Revoke Permissions
                  </button>
                ) : (
                  <Link
                    href="/consent"
                    className="inline-block text-xs font-semibold text-[#4648d4] hover:underline"
                  >
                    + Grant New Consent
                  </Link>
                )}
              </div>
            </div>

            <div className="p-4 bg-white rounded-lg shadow-xs border border-[#E2E8F0]">
              <h3 className="text-xs font-semibold text-[#5c5f61] uppercase tracking-wider mb-1">Active Permissions</h3>
              <p className="text-2xl font-bold text-[#1E293B]">{stats.activePermissionsCount}</p>
              <p className="text-[11px] text-[#64748B] mt-1">Granular Consent Flags</p>
            </div>

            <div className="p-4 bg-white rounded-lg shadow-xs border border-[#E2E8F0]">
              <h3 className="text-xs font-semibold text-[#5c5f61] uppercase tracking-wider mb-1">Pending Alerts</h3>
              <p className="text-2xl font-bold text-[#EF4444]">{stats.pendingAlertsCount}</p>
              <p className="text-[11px] text-[#64748B] mt-1">Unauthorized attempts</p>
            </div>

            <div className="p-4 bg-white rounded-lg shadow-xs border border-[#E2E8F0]">
              <h3 className="text-xs font-semibold text-[#5c5f61] uppercase tracking-wider mb-1">Audit Events (24h)</h3>
              <p className="text-2xl font-bold text-[#4648d4]">{stats.auditEvents24h}</p>
              <p className="text-[11px] text-[#64748B] mt-1">SHA-256 Hash Chain Blocks</p>
            </div>
          </section>

          {/* Phase 1 Core: Audit Ledger & Mutation Explorer */}
          <section>
            <AuditLedgerCard />
          </section>

          {/* Real-time Alerts */}
          <section>
            <AlertsSection userId={activeUserId} onUnreadCountChange={handleUnreadCountChange} />
          </section>

          {/* Royalty Settlement */}
          <section>
            <RoyaltyLedgerCard userId={activeUserId} />
          </section>
        </main>
      </div>

      {/* Simulator Modal for Live Demo */}
      <AppBSandboxModal
        isOpen={isSandboxOpen}
        onClose={() => {
          setIsSandboxOpen(false);
          fetchDashboardStats();
        }}
      />

      {/* Granular Revocation Modal */}
      <ManagePermissionsModal
        isOpen={isManageModalOpen}
        onClose={() => setIsManageModalOpen(false)}
        onUpdated={() => fetchDashboardStats()}
      />
    </div>
  );
}
