import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePathname } from "next/navigation";

interface SidebarProps {
  /** current page pathname, e.g. "/training-authorization" */
  active?: string;
}

export default function Sidebar({ active = "" }: SidebarProps) {
  const router = useRouter();
  const logoUrl =
    "https://lh3.googleusercontent.com/aida-public/AB6AXuAVflrJ2ebcQ3qr7Y2_Fb9bQdVRERpkGRXxecZmwjH093oAPVWSMAqyUrNHgXc-kHRGNdYFRxMh8e43dU0KhLeqtA10cumRUPTSsApzl2CX0au2oDF8V38QWjvK4S_e0o1KbSAXT69j_p_0pVvbZYe98vruylAqDGK_zzdcu7_IWxIDDd_ps1Ug75MSnmisJ__ddSzJmmlnUulWimgHa7Wjd8xuWHN47L8731-UHzwuXFozU-Aesxpb9GrAY7vPrCWLIA";

  const items = [
    { icon: "dashboard", label: "Dashboard", href: "/dashboard" },
    { icon: "fingerprint", label: "Identity Registry", href: "/consent" },
    { icon: "warning", label: "Security Alerts", href: "/alerts" },
    { icon: "gavel", label: "Provenance Tags", href: "/ownership-tag" },
    { icon: "fact_check", label: "AI Training Gate", href: "/training-authorization" },
    { icon: "policy", label: "Framework Rights", href: "/asset-rights" },
    { icon: "payments", label: "Royalty Ledger", href: "/royalties" },
  ];

  return (
    <aside className="fixed h-full w-[260px] left-0 top-0 border-r border-[#E2E8F0] shadow-sm bg-white flex flex-col py-4 px-3 overflow-y-auto z-50">
      {/* Logo */}
      <div className="px-4 mb-6 flex items-center justify-center">
        <img src={logoUrl} alt="DIRF Gateway Logo" className="h-12 w-auto object-contain" />
      </div>

      {/* New Permission Button */}
      <div className="px-4 mb-6">
        <button
          onClick={() => window.location.assign("/consent")}
          className="w-full bg-[#4648d4] hover:bg-[#6063ee] text-white py-2 px-4 rounded-md text-sm font-medium transition-colors duration-200 shadow-sm flex items-center justify-center gap-2"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          New Permission
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-[2px]">
        {items.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className={`flex items-center gap-3 px-4 py-2 rounded-md text-sm font-medium transition-colors duration-200 ${
              active === item.href
                ? "text-[#4648d4] font-bold border-l-4 border-[#4648d4] bg-[#f2f3ff]"
                : "text-[#5c5f61] hover:bg-[#f2f3ff]"
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
            {item.label}
          </Link>
        ))}
      </nav>

      {/* Footer Links */}
      <div className="mt-auto pt-4 border-t border-[#E2E8F0] space-y-[2px]">
        {[{ icon: "help", label: "Support" }, { icon: "description", label: "Documentation" }].map((item) => (
          <a
            key={item.label}
            href="#"
            className="flex items-center gap-3 px-4 py-2 rounded-md text-sm font-medium text-[#5c5f61] hover:bg-[#f2f3ff] transition-colors duration-200"
          >
            <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
            {item.label}
          </a>
        ))}
      </div>
    </aside>
  );
}
