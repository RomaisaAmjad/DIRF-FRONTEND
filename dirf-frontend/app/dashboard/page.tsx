"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AlertsSection from "../components/AlertsSection";
import AppBSandboxModal from "../components/AppBSandboxModal";

export default function DashboardPage() {
  const router = useRouter();
  const [isSandboxOpen, setIsSandboxOpen] = useState(false);

  const logoUrl =
    "https://lh3.googleusercontent.com/aida-public/AB6AXuAVflrJ2ebcQ3qr7Y2_Fb9bQdVRERpkGRXxecZmwjH093oAPVWSMAqyUrNHgXc-kHRGNdYFRxMh8e43dU0KhLeqtA10cumRUPTSsApzl2CX0au2oDF8V38QWjvK4S_e0o1KbSAXT69j_p_0pVvbZYe98vruylAqDGK_zzdcu7_IWxIDDd_ps1Ug75MSnmisJ__ddSzJmmlnUulWimgHa7Wjd8xuWHN47L8731-UHzwuXFozU-Aesxpb9GrAY7vPrCWLIA";

  return (
    <div className="bg-[#F8F9FC] text-[#1E293B] font-sans antialiased flex h-screen overflow-hidden">
      {/* ===== SIDEBAR ===== */}
      <aside className="fixed h-full w-[260px] left-0 top-0 border-r border-[#E2E8F0] shadow-sm bg-white flex flex-col py-4 px-3 overflow-y-auto z-50">
        {/* Logo - UPDATED TO h-12 */}
        <div className="px-4 mb-6 flex items-center justify-center">
          <img
            src={logoUrl}
            alt="DIRF Gateway Logo"
            className="h-12 w-auto object-contain"
          />
        </div>

        {/* New Permission Button */}
        <div className="px-4 mb-6">
          <button
            onClick={() => router.push("/consent")}
            className="w-full bg-[#4648d4] hover:bg-[#6063ee] text-white py-2 px-4 rounded-md text-sm font-medium transition-colors duration-200 shadow-sm flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            New Permission
          </button>
          <button
            onClick={() => setIsSandboxOpen(true)}
            className="w-full bg-slate-900 hover:bg-slate-800 text-white py-2 px-4 rounded-md text-sm font-medium transition-colors duration-200 shadow-sm flex items-center justify-center gap-2 cursor-pointer border border-slate-700"
          >
            <span className="material-symbols-outlined text-[18px] text-amber-400">science</span>
            App B Simulator
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-[2px]">
          {[
            { icon: "dashboard", label: "Dashboard", href: "/dashboard", active: true },
            { icon: "fingerprint", label: "Identity Registry", href: "/consent" },
            { icon: "warning", label: "Security Alerts", href: "/alerts" },
            { icon: "gavel", label: "Provenance Tags", href: "/ownership-tag" },
            { icon: "fact_check", label: "AI Training Gate", href: "/training-authorization" },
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

        {/* Footer Links */}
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
          {/* Left: Search */}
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

          {/* Center: Nav Links */}
          <nav className="hidden md:flex flex-1 justify-center gap-8 h-full items-end">
            {["Overview", "Reports", "Audits"].map((item, index) => (
              <a
                key={item}
                href="#"
                className={`text-sm font-medium pb-3 border-b-2 transition-all ${
                  index === 0
                    ? "text-[#4648d4] border-[#4648d4]"
                    : "text-[#5c5f61] border-transparent hover:border-[#4648d4]/50 hover:text-[#4648d4]"
                }`}
              >
                {item}
              </a>
            ))}
          </nav>

          {/* Right: Actions */}
          <div className="flex-1 flex items-center justify-end gap-3">
            <button
              onClick={() => setIsSandboxOpen(true)}
              className="bg-slate-900 hover:bg-slate-800 text-white px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all border border-slate-700 hover:border-indigo-400 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px] text-amber-400">science</span>
              App B Simulator
            </button>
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
            <img
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuBxXhfhCe_IEfpQ2i6t2E6YkE0QXDN1Sh4jZmmY4bwXapIOsWhhVo8AcykjRFwXK97pxcO-0H9UQgARTolTxc0G8zLRWf57jEL_2TwIZYBiGQsNU-lJnDUAf-zFWPEp2-4S55RAVhGQeSqCaB-t0yCS5Re6l8TKyQTIqUNdrAk3zEdLjv2KV5DyWqsUe-_8qBobtk6mtCM5-tKHGaEjo5_eAbU__39GbjQ12ZrqTkGN-I0m_MRvSvE3"
              alt="Avatar"
              className="w-8 h-8 rounded-full border border-[#E2E8F0] object-cover shadow-sm cursor-pointer hover:opacity-90 transition-opacity"
            />
          </div>
        </header>

        {/* ===== MAIN CONTENT SCROLLABLE ===== */}
        <main className="flex-1 overflow-y-auto bg-[#F8F9FC] p-6">
          <div className="max-w-[1280px] mx-auto space-y-6">
            {/* Page Header */}
            <div className="mb-4">
              <h2 className="text-3xl font-bold text-[#1E293B] tracking-tight mb-1">
                Dashboard
              </h2>
              <p className="text-lg text-[#5c5f61]">
                Manage your digital identity permissions and activity.
              </p>
            </div>

            {/* Stats Grid */}
            <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  label: "Identity Status",
                  icon: "verified_user",
                  value: "Protected",
                  color: "text-[#10B981]",
                  bg: "bg-[#10B981]/10",
                  dot: true,
                },
                {
                  label: "Active Permissions",
                  icon: "key",
                  value: "3",
                  color: "",
                  bg: "",
                  dot: false,
                },
                {
                  label: "Pending Alerts",
                  icon: "warning",
                  value: "2",
                  color: "text-[#b55d00]",
                  bg: "bg-[#b55d00]/10",
                  dot: false,
                  badge: "Requires Attention",
                },
                {
                  label: "Audit Events (24h)",
                  icon: "history",
                  value: "12",
                  color: "",
                  bg: "",
                  dot: false,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-white rounded-lg border border-[#E2E8F0] p-4 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium text-[#5c5f61]">
                      {stat.label}
                    </span>
                    <span className="material-symbols-outlined text-[#5c5f61] text-[20px]">
                      {stat.icon}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {stat.dot && (
                      <div className="w-3 h-3 rounded-full bg-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.4)]"></div>
                    )}
                    <span className="text-3xl font-bold text-[#1E293B]">
                      {stat.value}
                    </span>
                  </div>
                  {stat.badge && (
                    <span className={`text-xs font-medium ${stat.color} ${stat.bg} px-2 py-0.5 rounded mt-1 inline-block`}>
                      {stat.badge}
                    </span>
                  )}
                </div>
              ))}
            </section>

            {/* Alerts + Audit */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Alerts */}
              <section className="lg:col-span-1">
                <AlertsSection />
              </section>

              {/* Audit Table */}
              <section className="lg:col-span-2 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-semibold text-[#1E293B]">
                    Recent Audit Activity
                  </h3>
                  <button className="p-1.5 text-[#5c5f61] border border-[#E2E8F0] rounded hover:bg-[#f2f3ff] transition-colors">
                    <span className="material-symbols-outlined text-[18px]">
                      filter_list
                    </span>
                  </button>
                </div>

                <div className="bg-white rounded-lg border border-[#E2E8F0] overflow-hidden shadow-sm flex-1">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#f2f3ff] border-b border-[#E2E8F0]">
                        {["Time", "Action", "Application", "Status"].map(
                          (heading) => (
                            <th
                              key={heading}
                              className="px-4 py-2 text-xs font-semibold text-[#5c5f61] uppercase tracking-wider"
                            >
                              {heading}
                            </th>
                          )
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        {
                          time: "10:42 AM",
                          action: "Token Request",
                          app: "HR Portal",
                          status: "Granted",
                          success: true,
                        },
                        {
                          time: "09:15 AM",
                          action: "Profile Read",
                          app: "Marketing CRM",
                          status: "Granted",
                          success: true,
                        },
                        {
                          time: "Yesterday",
                          action: "Consent Revoked",
                          app: "Legacy App",
                          status: "Revoked",
                          success: false,
                        },
                        {
                          time: "Yesterday",
                          action: "Admin Login",
                          app: "Gateway Console",
                          status: "Success",
                          success: true,
                        },
                      ].map((row, index) => (
                        <tr
                          key={index}
                          className="border-b border-[#E2E8F0] hover:bg-[#F8F9FC] transition-colors last:border-b-0"
                        >
                          <td className="px-4 py-3 text-sm text-[#5c5f61] whitespace-nowrap">
                            {row.time}
                          </td>
                          <td className="px-4 py-3 text-sm font-medium text-[#1E293B]">
                            {row.action}
                          </td>
                          <td className="px-4 py-3 text-sm text-[#5c5f61]">
                            {row.app}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${
                                row.success
                                  ? "border border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981]"
                                  : "border border-[#5c5f61]/30 bg-[#f2f3ff] text-[#5c5f61]"
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  row.success ? "bg-[#10B981]" : "bg-[#5c5f61]"
                                }`}
                              ></span>
                              {row.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <button className="bg-white border border-[#E2E8F0] text-[#1E293B] px-6 py-2 rounded-md text-sm font-medium hover:bg-[#f2f3ff] transition-colors shadow-sm self-end">
                  View Full Audit Log
                </button>
              </section>
            </div>
          </div>
        </main>
      </div>
      <AppBSandboxModal
        isOpen={isSandboxOpen}
        onClose={() => setIsSandboxOpen(false)}
      />
    </div>
  );
}