// "use client";

// import { useState } from "react";
// import { useRouter } from "next/navigation";
// import Link from "next/link";
// import { useAppStore } from "@/app/store/useAppStore";

// export default function SignupPage() {
//   const [fullName, setFullName] = useState("");
//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");
//   const [confirmPassword, setConfirmPassword] = useState("");
//   const [agreedToTerms, setAgreedToTerms] = useState(false);
//   const [error, setError] = useState("");

//   const router = useRouter();
//   const setUserData = useAppStore((state) => state.setUserData);
//   const login = useAppStore((state) => state.login);

//   function handleSubmit(e: React.FormEvent) {
//     e.preventDefault();
//     setError("");

//     if (password !== confirmPassword) {
//       setError("Passwords do not match. Please re-enter.");
//       return;
//     }

//     if (!agreedToTerms) {
//       setError("You must agree to the Terms and Privacy Policy.");
//       return;
//     }

//     setUserData({ name: fullName, email });
//     login(fullName, email);
//     router.push("/login");
//   }

//   const logoUrl =
//     "https://lh3.googleusercontent.com/aida-public/AB6AXuB0nEEfhlEJjUwarAeJCkjmoREJzgqBek2hdSXNmHPdn5BEpxcrs3Ysre36recsfkwwrwIRQxeRLBM6piMsGD6h7lkdIICL0f2w5dMTPp6omcum93rUwJI7b0NB0LC8pranAFWr6H2kAYrG8ps6hy6hK4Xo_nOi625KbEVSxkDcU-77Oy5TKXmJ6wsICKhwff-6h6xifHe_wY0GvcUFRBKtkA-OL6AN0oBHY1KLyf5tsZTb6W4HNry7vZCFhugOEqRmnA";

//   return (
//     <div className="min-h-screen flex w-full bg-[#FAF8FF] font-sans antialiased text-[#1E293B]">
//       {/* Left Side: Branding with Animated Fingerprint Background */}
//       <div className="hidden lg:flex lg:flex-1 lg:flex-col lg:justify-between bg-surface-container-low px-12 xl:px-16 py-12 border-r border-border-subtle relative overflow-hidden">
        
//         {/* ===== ANIMATED FINGERPRINT BACKGROUND ===== */}
//         <div className="absolute inset-0 pointer-events-none overflow-hidden">
//           {/* Base gradient */}
//           <div className="absolute inset-0 bg-gradient-to-br from-surface-container-low via-surface-container-low/90 to-white z-0" />

//           {/* Animated fingerprint with glow */}
//           <div
//             className="absolute inset-0 z-0"
//             style={{
//               backgroundImage: "url('/images/auth-pattern.png')",
//               backgroundSize: "70%",
//               backgroundPosition: "center",
//               backgroundRepeat: "no-repeat",
//               opacity: 0.3,
//               mixBlendMode: "multiply",
//               animation: "fingerprintBreathe 4s ease-in-out infinite",
//             }}
//           />

//           {/* Flowing glow overlay */}
//           <div
//             className="absolute inset-0 z-0 pointer-events-none"
//             style={{
//               backgroundImage: `
//                 radial-gradient(ellipse at 30% 50%, rgba(70, 72, 212, 0.15) 0%, transparent 60%),
//                 radial-gradient(ellipse at 70% 50%, rgba(70, 72, 212, 0.1) 0%, transparent 60%)
//               `,
//               backgroundSize: "200% 200%",
//               backgroundPosition: "center",
//               animation: "fingerprintFlow 4s ease-in-out infinite",
//               mixBlendMode: "overlay",
//             }}
//           />

//           {/* Subtle moving radial glow */}
//           <div
//             className="absolute inset-0 z-0 pointer-events-none"
//             style={{
//               background:
//                 "radial-gradient(circle at center, rgba(70, 72, 212, 0.06) 0%, transparent 70%)",
//               animation: "fingerprintPulse 5s ease-in-out infinite",
//             }}
//           />
//         </div>

//         {/* Logo */}
//         <div className="relative z-10 flex items-center gap-2">
//           <img alt="DIRF Gateway Logo" className="h-12 w-auto" src={logoUrl} />
//         </div>

//         {/* Heading */}
//         <div className="relative z-10 max-w-xl my-auto py-8">
//           <h1 className="text-3xl lg:text-4xl xl:text-[44px] font-bold text-on-surface leading-[1.2] tracking-tight mb-4">
//             Take Control of<br />Your Digital Identity
//           </h1>
//           <p className="text-base xl:text-lg text-secondary leading-relaxed max-w-md">
//             Create your DIRF Gateway account and manage your identity permissions
//             in one place.
//           </p>
//         </div>

//         {/* Feature Badges */}
//         <div className="relative z-10 flex items-center gap-8 text-secondary">
//           <div className="flex items-center gap-2">
//             <span className="material-symbols-outlined text-primary text-[24px]">verified_user</span>
//             <div className="flex flex-col">
//               <span className="text-xs font-bold text-on-surface">Secure</span>
//               <span className="text-xs text-secondary">Identity</span>
//             </div>
//           </div>
//           <div className="flex items-center gap-2">
//             <span className="material-symbols-outlined text-primary text-[24px]">fingerprint</span>
//             <div className="flex flex-col">
//               <span className="text-xs font-bold text-on-surface">Consent</span>
//               <span className="text-xs text-secondary">First</span>
//             </div>
//           </div>
//           <div className="flex items-center gap-2">
//             <span className="material-symbols-outlined text-primary text-[24px]">lock</span>
//             <div className="flex flex-col">
//               <span className="text-xs font-bold text-on-surface">Privacy</span>
//               <span className="text-xs text-secondary">Always</span>
//             </div>
//           </div>
//         </div>
//       </div>

//       {/* Right Side: Signup Form */}
//       <div className="flex-1 flex flex-col justify-center items-center px-4 sm:px-8 lg:px-16 xl:px-24 py-12 bg-surface-container-lowest">
//         {/* Mobile Logo */}
//         <div className="lg:hidden flex items-center gap-2 mb-8 justify-center">
//           <img alt="DIRF Gateway Logo" className="h-12 w-auto" src={logoUrl} />
//         </div>

//         <div className="w-full max-w-sm sm:max-w-md">
//           <div className="mb-6">
//             <h2 className="text-2xl sm:text-3xl font-bold text-on-surface tracking-tight">
//               Create Your Account
//             </h2>
//             <p className="text-sm text-secondary mt-1">
//               Start managing your digital identity rights.
//             </p>
//           </div>

//           {error && (
//             <div className="mb-4 p-3 rounded-md bg-error-container text-error text-xs font-medium border border-error/20">
//               {error}
//             </div>
//           )}

//           <form className="space-y-4" onSubmit={handleSubmit}>
//             <div>
//               <label className="block text-xs font-semibold text-on-surface uppercase tracking-wider mb-1.5" htmlFor="full-name">
//                 Full Name
//               </label>
//               <div className="relative rounded-md shadow-xs">
//                 <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-muted">
//                   <span className="material-symbols-outlined text-[20px]">person</span>
//                 </div>
//                 <input
//                   id="full-name"
//                   type="text"
//                   placeholder="John Doe"
//                   required
//                   value={fullName}
//                   onChange={(e) => setFullName(e.target.value)}
//                   className="block w-full pl-10 pr-3 py-2.5 border border-border-subtle rounded-md bg-surface-container-lowest text-on-surface text-sm placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
//                 />
//               </div>
//             </div>

//             <div>
//               <label className="block text-xs font-semibold text-on-surface uppercase tracking-wider mb-1.5" htmlFor="email">
//                 Email Address
//               </label>
//               <div className="relative rounded-md shadow-xs">
//                 <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-muted">
//                   <span className="material-symbols-outlined text-[20px]">mail</span>
//                 </div>
//                 <input
//                   id="email"
//                   type="email"
//                   placeholder="you@company.com"
//                   required
//                   value={email}
//                   onChange={(e) => setEmail(e.target.value)}
//                   className="block w-full pl-10 pr-3 py-2.5 border border-border-subtle rounded-md bg-surface-container-lowest text-on-surface text-sm placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
//                 />
//               </div>
//             </div>

//             <div>
//               <label className="block text-xs font-semibold text-on-surface uppercase tracking-wider mb-1.5" htmlFor="password">
//                 Password
//               </label>
//               <div className="relative rounded-md shadow-xs">
//                 <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-muted">
//                   <span className="material-symbols-outlined text-[20px]">lock</span>
//                 </div>
//                 <input
//                   id="password"
//                   type="password"
//                   placeholder="••••••••"
//                   required
//                   value={password}
//                   onChange={(e) => setPassword(e.target.value)}
//                   className="block w-full pl-10 pr-3 py-2.5 border border-border-subtle rounded-md bg-surface-container-lowest text-on-surface text-sm placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
//                 />
//               </div>
//             </div>

//             <div>
//               <label className="block text-xs font-semibold text-on-surface uppercase tracking-wider mb-1.5" htmlFor="confirm-password">
//                 Confirm Password
//               </label>
//               <div className="relative rounded-md shadow-xs">
//                 <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-muted">
//                   <span className="material-symbols-outlined text-[20px]">lock</span>
//                 </div>
//                 <input
//                   id="confirm-password"
//                   type="password"
//                   placeholder="••••••••"
//                   required
//                   value={confirmPassword}
//                   onChange={(e) => setConfirmPassword(e.target.value)}
//                   className="block w-full pl-10 pr-3 py-2.5 border border-border-subtle rounded-md bg-surface-container-lowest text-on-surface text-sm placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
//                 />
//               </div>
//             </div>

//             <div className="flex items-start pt-1">
//               <input
//                 id="terms"
//                 type="checkbox"
//                 required
//                 checked={agreedToTerms}
//                 onChange={(e) => setAgreedToTerms(e.target.checked)}
//                 className="h-4 w-4 mt-0.5 text-primary border-border-subtle rounded bg-surface-container-lowest focus:ring-primary/20 cursor-pointer"
//               />
//               <label htmlFor="terms" className="ml-2 block text-xs text-secondary leading-relaxed cursor-pointer select-none">
//                 I agree to the{" "}
//                 <a href="#" className="font-medium text-primary hover:text-primary-container transition-colors">Terms</a> and{" "}
//                 <a href="#" className="font-medium text-primary hover:text-primary-container transition-colors">Privacy Policy</a>
//               </label>
//             </div>

//             <button
//               type="submit"
//               className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-md shadow-sm font-medium text-sm text-on-primary bg-primary hover:bg-primary-container focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary transition-colors duration-200 cursor-pointer"
//             >
//               Create Account
//             </button>
//           </form>

//           <div className="mt-6 text-center">
//             <p className="text-sm text-secondary">
//               Already have an account?{" "}
//               <Link href="/login" className="font-medium text-primary hover:text-primary-container transition-colors">
//                 Sign In
//               </Link>
//             </p>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAppStore } from "@/app/store/useAppStore";

export default function SignupPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [error, setError] = useState("");

  const router = useRouter();
  const setUserData = useAppStore((state) => state.setUserData);
  const login = useAppStore((state) => state.login);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match. Please re-enter.");
      return;
    }

    if (!agreedToTerms) {
      setError("You must agree to the Terms and Privacy Policy.");
      return;
    }

    setUserData({ name: fullName, email });
    login(fullName, email);
    router.push("/login");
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

      {/* Right Side: Signup Form */}
      <div className="flex-1 flex flex-col justify-center items-center px-4 sm:px-8 lg:px-16 xl:px-24 py-12 bg-surface-container-lowest">
        {/* Mobile Logo */}
        <div className="lg:hidden flex items-center gap-2 mb-8 justify-center">
          <img alt="DIRF Gateway Logo" className="h-16 w-auto" src={logoUrl} />
        </div>

        <div className="w-full max-w-sm sm:max-w-md">
          <div className="mb-6">
            <h2 className="text-2xl sm:text-3xl font-bold text-on-surface tracking-tight">
              Create Your Account
            </h2>
            <p className="text-sm text-secondary mt-1">
              Start managing your digital identity rights.
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-md bg-error-container text-error text-xs font-medium border border-error/20">
              {error}
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-xs font-semibold text-on-surface uppercase tracking-wider mb-1.5" htmlFor="full-name">
                Full Name
              </label>
              <div className="relative rounded-md shadow-xs">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-muted">
                  <span className="material-symbols-outlined text-[20px]">person</span>
                </div>
                <input
                  id="full-name"
                  type="text"
                  placeholder="John Doe"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2.5 border border-border-subtle rounded-md bg-surface-container-lowest text-on-surface text-sm placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
                />
              </div>
            </div>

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

            <div>
              <label className="block text-xs font-semibold text-on-surface uppercase tracking-wider mb-1.5" htmlFor="password">
                Password
              </label>
              <div className="relative rounded-md shadow-xs">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-muted">
                  <span className="material-symbols-outlined text-[20px]">lock</span>
                </div>
                <input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2.5 border border-border-subtle rounded-md bg-surface-container-lowest text-on-surface text-sm placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-on-surface uppercase tracking-wider mb-1.5" htmlFor="confirm-password">
                Confirm Password
              </label>
              <div className="relative rounded-md shadow-xs">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-muted">
                  <span className="material-symbols-outlined text-[20px]">lock</span>
                </div>
                <input
                  id="confirm-password"
                  type="password"
                  placeholder="••••••••"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2.5 border border-border-subtle rounded-md bg-surface-container-lowest text-on-surface text-sm placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
                />
              </div>
            </div>

            <div className="flex items-start pt-1">
              <input
                id="terms"
                type="checkbox"
                required
                checked={agreedToTerms}
                onChange={(e) => setAgreedToTerms(e.target.checked)}
                className="h-4 w-4 mt-0.5 text-primary border-border-subtle rounded bg-surface-container-lowest focus:ring-primary/20 cursor-pointer"
              />
              <label htmlFor="terms" className="ml-2 block text-xs text-secondary leading-relaxed cursor-pointer select-none">
                I agree to the{" "}
                <a href="#" className="font-medium text-primary hover:text-primary-container transition-colors">Terms</a> and{" "}
                <a href="#" className="font-medium text-primary hover:text-primary-container transition-colors">Privacy Policy</a>
              </label>
            </div>

            <button
              type="submit"
              className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-md shadow-sm font-medium text-sm text-on-primary bg-primary hover:bg-primary-container focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary transition-colors duration-200 cursor-pointer"
            >
              Create Account
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-secondary">
              Already have an account?{" "}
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
