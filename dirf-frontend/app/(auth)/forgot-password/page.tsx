// "use client";

// import { useState } from "react";
// import Link from "next/link";

// export default function ForgotPasswordPage() {
//   const [email, setEmail] = useState("");
//   const [submitted, setSubmitted] = useState(false);

//   const handleSubmit = (e: React.FormEvent) => {
//     e.preventDefault();
//     if (email) {
//       setSubmitted(true);
//     }
//   };

//   const logoUrl =
//     "https://lh3.googleusercontent.com/aida-public/AB6AXuB0nEEfhlEJjUwarAeJCkjmoREJzgqBek2hdSXNmHPdn5BEpxcrs3Ysre36recsfkwwrwIRQxeRLBM6piMsGD6h7lkdIICL0f2w5dMTPp6omcum93rUwJI7b0NB0LC8pranAFWr6H2kAYrG8ps6hy6hK4Xo_nOi625KbEVSxkDcU-77Oy5TKXmJ6wsICKhwff-6h6xifHe_wY0GvcUFRBKtkA-OL6AN0oBHY1KLyf5tsZTb6W4HNry7vZCFhugOEqRmnA";

//   return (
//     <div className="min-h-screen flex w-full bg-[#FAF8FF] font-sans antialiased">
      
//       {/* ===== LEFT SIDE: Forgot Password Form (Purple Theme) ===== */}
//       <div className="flex-1 flex flex-col justify-center items-center px-4 sm:px-8 lg:px-16 xl:px-24 py-12 bg-white">
//         <div className="w-full max-w-sm sm:max-w-md">
          
//           {/* Logo */}
//           <div className="flex justify-center mb-6">
//             <img src={logoUrl} alt="DIRF Gateway" className="h-10 w-auto" />
//           </div>

//           {/* Heading */}
//           <h1 className="text-2xl font-bold text-[#1E293B] text-center">
//             Forgotten Password?
//           </h1>
//           <p className="text-sm text-[#64748B] text-center mt-1">
//             Enter your email address and we'll send you a link to reset your password.
//           </p>

//           {/* Form */}
//           {!submitted ? (
//             <form onSubmit={handleSubmit} className="mt-6 space-y-4">
//               <div>
//                 <label
//                   htmlFor="email"
//                   className="block text-xs font-semibold text-[#1E293B] uppercase tracking-wider mb-1.5"
//                 >
//                   Email Address
//                 </label>
//                 <input
//                   id="email"
//                   type="email"
//                   placeholder="you@company.com"
//                   value={email}
//                   onChange={(e) => setEmail(e.target.value)}
//                   required
//                   className="w-full px-4 py-2.5 border border-[#E2E8F0] rounded-md text-sm bg-white text-[#1E293B] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#4648d4]/20 focus:border-[#4648d4] transition-all"
//                 />
//               </div>

//               <button
//                 type="submit"
//                 className="w-full py-2.5 px-4 bg-[#4648d4] hover:bg-[#3638b8] text-white text-sm font-medium rounded-md shadow-sm transition-colors"
//               >
//                 Send Reset Link
//               </button>
//             </form>
//           ) : (
//             <div className="mt-6 text-center">
//               <div className="w-14 h-14 bg-[#10B981]/10 rounded-full flex items-center justify-center mx-auto mb-4">
//                 <span className="text-[#10B981] text-2xl">✓</span>
//               </div>
//               <p className="text-sm text-[#1E293B] font-medium">Reset link sent!</p>
//               <p className="text-xs text-[#64748B] mt-1">
//                 If an account exists for <strong>{email}</strong>, you'll receive a password reset link shortly.
//               </p>
//               <button
//                 onClick={() => {
//                   setSubmitted(false);
//                   setEmail("");
//                 }}
//                 className="mt-4 text-sm text-[#4648d4] hover:underline"
//               >
//                 Send again
//               </button>
//             </div>
//           )}

//           {/* Back to Sign In */}
//           <div className="mt-6 text-center border-t border-[#E2E8F0] pt-5">
//             <Link
//               href="/login"
//               className="text-sm text-[#4648d4] hover:underline font-medium"
//             >
//               ← Back to Sign In
//             </Link>
//           </div>
//         </div>
//       </div>

//       {/* ===== RIGHT SIDE: Growth Index Chart (Hidden on mobile) ===== */}
//       <div className="hidden lg:flex lg:flex-1 lg:flex-col lg:justify-center lg:items-center bg-[#f2f3ff] px-12 xl:px-16 py-12 border-l border-[#E2E8F0] relative overflow-hidden">
        
//         {/* Purple background effect */}
//         <div className="absolute inset-0 pointer-events-none overflow-hidden">
//           <div className="absolute inset-0 bg-gradient-to-br from-[#e8eaff] via-[#f0f2ff] to-white z-0" />
//           <div
//             className="absolute inset-0 z-0"
//             style={{
//               backgroundImage: "url('/images/auth-pattern.png')",
//               backgroundSize: "70%",
//               backgroundPosition: "center",
//               backgroundRepeat: "no-repeat",
//               opacity: 0.15,
//               mixBlendMode: "multiply",
//             }}
//           />
//         </div>

//         {/* Content */}
//         <div className="relative z-10 w-full max-w-md text-center">
//           {/* Small badge */}
//           <div className="inline-block px-3 py-1 bg-[#4648d4]/10 rounded-full text-xs font-semibold text-[#4648d4] uppercase tracking-wider mb-4">
//             Growth Index
//           </div>

//           {/* Chart */}
//           <div className="bg-white p-6 rounded-xl border border-[#E2E8F0] shadow-sm">
//             <div className="flex items-center justify-between mb-4">
//               <span className="text-sm font-semibold text-[#1E293B]">Growth Index</span>
//               <span className="text-2xl font-bold text-[#10B981]">+12.4%</span>
//             </div>

//             {/* Bar Chart */}
//             <div className="flex items-end justify-between gap-1 h-32 mt-2">
//               <div className="w-8 bg-[#4648d4]/30 rounded-sm h-8"></div>
//               <div className="w-8 bg-[#4648d4]/40 rounded-sm h-12"></div>
//               <div className="w-8 bg-[#4648d4]/50 rounded-sm h-16"></div>
//               <div className="w-8 bg-[#4648d4]/70 rounded-sm h-20"></div>
//               <div className="w-8 bg-[#4648d4] rounded-sm h-28"></div>
//               <div className="w-8 bg-[#4648d4]/70 rounded-sm h-20"></div>
//               <div className="w-8 bg-[#4648d4]/50 rounded-sm h-16"></div>
//               <div className="w-8 bg-[#4648d4]/30 rounded-sm h-10"></div>
//             </div>

//             {/* Chart labels */}
//             <div className="flex justify-between mt-2 text-[10px] text-[#64748B]">
//               <span>Jan</span>
//               <span>Feb</span>
//               <span>Mar</span>
//               <span>Apr</span>
//               <span>May</span>
//               <span>Jun</span>
//               <span>Jul</span>
//               <span>Aug</span>
//             </div>
//           </div>

//           {/* Subtext */}
//           <p className="text-xs text-[#64748B] mt-4">
//             Make smarter decisions using powerful analytics and insights.
//           </p>
//         </div>
//       </div>
//     </div>
//   );
// }
"use client";

import { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!email) {
      setError("Please enter your email address.");
      return;
    }

    // TODO: wire up to real password-reset endpoint once backend is ready
    setSubmitted(true);
  }

  const logoUrl =
    "https://lh3.googleusercontent.com/aida-public/AB6AXuB0nEEfhlEJjUwarAeJCkjmoREJzgqBek2hdSXNmHPdn5BEpxcrs3Ysre36recsfkwwrwIRQxeRLBM6piMsGD6h7lkdIICL0f2w5dMTPp6omcum93rUwJI7b0NB0LC8pranAFWr6H2kAYrG8ps6hy6hK4Xo_nOi625KbEVSxkDcU-77Oy5TKXmJ6wsICKhwff-6h6xifHe_wY0GvcUFRBKtkA-OL6AN0oBHY1KLyf5tsZTb6W4HNry7vZCFhugOEqRmnA";

  return (
    <div className="min-h-screen flex w-full bg-[#FAF8FF] font-sans antialiased text-[#1E293B]">
      {/* Left Side: Branding with Animated Fingerprint Background */}
      <div className="hidden lg:flex lg:flex-1 lg:flex-col lg:justify-between bg-surface-container-low px-12 xl:px-16 py-12 border-r border-border-subtle relative overflow-hidden">

        {/* ===== ANIMATED FINGERPRINT BACKGROUND ===== */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {/* Base gradient */}
          <div className="absolute inset-0 bg-gradient-to-br from-surface-container-low via-surface-container-low/90 to-white z-0" />

          {/* Static faint fingerprint */}
          <div className="fingerprint-shape fingerprint-base z-0" />

          {/* Traveling glow -- sweeps through the ridges, then vanishes */}
          <div className="fingerprint-shape fingerprint-glow z-0" />
        </div>

        {/* Logo */}
        <div className="relative z-10 flex items-center gap-2">
          <img alt="DIRF Gateway Logo" className="h-20 w-auto" src={logoUrl} />
        </div>

        {/* Heading */}
        <div className="relative z-10 max-w-xl my-auto py-8">
          <h1 className="text-3xl lg:text-4xl xl:text-[44px] font-bold text-on-surface leading-[1.2] tracking-tight mb-4">
            Take Control of<br />Your Digital Identity
          </h1>
          <p className="text-base xl:text-lg text-secondary leading-relaxed max-w-md">
            Create your DIRF Gateway account and manage your identity permissions
            in one place.
          </p>
        </div>

        {/* Feature Badges */}
        <div className="relative z-10 flex items-center gap-8 text-secondary">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[24px]">verified_user</span>
            <div className="flex flex-col">
              <span className="text-xs font-bold text-on-surface">Secure</span>
              <span className="text-xs text-secondary">Identity</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[24px]">fingerprint</span>
            <div className="flex flex-col">
              <span className="text-xs font-bold text-on-surface">Consent</span>
              <span className="text-xs text-secondary">First</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[24px]">lock</span>
            <div className="flex flex-col">
              <span className="text-xs font-bold text-on-surface">Privacy</span>
              <span className="text-xs text-secondary">Always</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side: Forgot Password Form */}
      <div className="flex-1 flex flex-col justify-center items-center px-4 sm:px-8 lg:px-16 xl:px-24 py-12 bg-surface-container-lowest">
        {/* Mobile Logo */}
        <div className="lg:hidden flex items-center gap-2 mb-8 justify-center">
          <img alt="DIRF Gateway Logo" className="h-16 w-auto" src={logoUrl} />
        </div>

        <div className="w-full max-w-sm sm:max-w-md">
          <div className="mb-6 text-center">
            <h2 className="text-2xl sm:text-3xl font-bold text-on-surface tracking-tight">
              Forgot Password?
            </h2>
            <p className="text-sm text-secondary mt-1">
              Enter your email and we&apos;ll send you instructions to reset your password.
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-md bg-error-container text-error text-xs font-medium border border-error/20">
              {error}
            </div>
          )}

          {submitted ? (
            <div className="mb-4 p-3 rounded-md bg-surface-container text-on-surface text-sm font-medium border border-border-subtle">
              If an account exists for <span className="font-semibold">{email}</span>, we&apos;ve sent a reset link to it.
            </div>
          ) : (
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div>
                <label className="block text-xs font-semibold text-on-surface uppercase tracking-wider mb-1.5" htmlFor="email">
                  Email Address
                </label>
                <div className="relative rounded-md shadow-xs">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-muted">
                    <span className="material-symbols-outlined text-[20px]">mail</span>
                  </div>
                  <input
                    id="email"
                    type="email"
                    placeholder="you@company.com"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2.5 border border-border-subtle rounded-md bg-surface-container-lowest text-on-surface text-sm placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-md shadow-sm font-medium text-sm text-on-primary bg-primary hover:bg-primary-container focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary transition-colors duration-200 cursor-pointer"
              >
                Send Email
              </button>
            </form>
          )}

          <div className="mt-6 text-center">
            <p className="text-sm text-secondary">
              Remembered your password?{" "}
              <Link href="/login" className="font-medium text-primary hover:text-primary-container transition-colors">
                Sign In
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
