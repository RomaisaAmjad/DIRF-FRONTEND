// "use client";

// import { useState } from "react";
// import { useRouter } from "next/navigation";
// import Link from "next/link";
// import { useAppStore } from "@/app/store/useAppStore";

// export default function LoginPage() {
//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");
//   const [rememberMe, setRememberMe] = useState(false);
//   const [error, setError] = useState("");

//   const router = useRouter();
//   const login = useAppStore((state) => state.login);

//   function handleSubmit(e: React.FormEvent) {
//     e.preventDefault();
//     setError("");

//     if (!email || !password) {
//       setError("Please fill in all fields.");
//       return;
//     }

//     const username = email.split("@")[0] || "User";
//     login(username, email);
//     router.push("/consent");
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

//       {/* Right Side: Login Form */}
//       <div className="flex-1 flex flex-col justify-center items-center px-4 sm:px-8 lg:px-16 xl:px-24 py-12 bg-surface-container-lowest">
//         {/* Mobile Logo */}
//         <div className="lg:hidden flex items-center gap-2 mb-8 justify-center">
//           <img alt="DIRF Gateway Logo" className="h-12 w-auto" src={logoUrl} />
//         </div>

//         <div className="w-full max-w-sm sm:max-w-md">
//           <div className="mb-6 text-center">
//             <h2 className="text-2xl sm:text-3xl font-bold text-on-surface tracking-tight">
//               Welcome Back
//             </h2>
//             <p className="text-sm text-secondary mt-1">
//               Sign in to manage your digital identity rights.
//             </p>
//           </div>

//           {error && (
//             <div className="mb-4 p-3 rounded-md bg-error-container text-error text-xs font-medium border border-error/20">
//               {error}
//             </div>
//           )}

//           <form className="space-y-4" onSubmit={handleSubmit}>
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
//               <div className="flex items-center justify-between mb-1.5">
//                 <label className="block text-xs font-semibold text-on-surface" htmlFor="password">
//                   Password
//                 </label>
//                 <Link
//                   href="/forgot-password"
//                   className="text-xs font-medium text-[#4648d4] hover:text-[#3638b8]"
//                 >
//                   Forgot password?
//                 </Link>
//               </div>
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

//             <div className="flex items-center">
//               <input
//                 id="remember-me"
//                 type="checkbox"
//                 checked={rememberMe}
//                 onChange={(e) => setRememberMe(e.target.checked)}
//                 className="h-4 w-4 text-primary border-border-subtle rounded bg-surface-container-lowest focus:ring-primary/20 cursor-pointer"
//               />
//               <label htmlFor="remember-me" className="ml-2 block text-sm text-secondary cursor-pointer select-none">
//                 Remember me
//               </label>
//             </div>

//             <button
//               type="submit"
//               className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-md shadow-sm font-medium text-sm text-on-primary bg-primary hover:bg-primary-container focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary transition-colors duration-200 cursor-pointer"
//             >
//               Sign In
//             </button>
//           </form>

//           <div className="relative my-6">
//             <div className="absolute inset-0 flex items-center">
//               <div className="w-full border-t border-border-subtle" />
//             </div>
//             <div className="relative flex justify-center text-xs uppercase">
//               <span className="bg-surface-container-lowest px-3 text-secondary font-semibold tracking-wider">OR</span>
//             </div>
//           </div>

//           <button
//             type="button"
//             onClick={() => {
//               login("Google User", "user@google.com");
//               router.push("/consent");
//             }}
//             className="w-full inline-flex justify-center items-center gap-2.5 py-2.5 px-4 border border-border-subtle rounded-md bg-white font-medium text-sm text-on-surface hover:bg-surface-container transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer shadow-xs"
//           >
//             <svg className="w-5 h-5" viewBox="0 0 24 24">
//               <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
//               <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
//               <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
//               <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
//             </svg>
//             <span>Continue with Google</span>
//           </button>

//           <div className="mt-6 text-center">
//             <p className="text-sm text-secondary">
//               Don't have an account?{" "}
//               <Link href="/signup" className="font-medium text-primary hover:text-primary-container transition-colors">
//                 Sign Up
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

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");

  const router = useRouter();
  const login = useAppStore((state) => state.login);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Please fill in all fields.");
      return;
    }

    const username = email.split("@")[0] || "User";
    login(username, email);
    router.push("/consent");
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

      {/* Right Side: Login Form */}
      <div className="flex-1 flex flex-col justify-center items-center px-4 sm:px-8 lg:px-16 xl:px-24 py-12 bg-surface-container-lowest">
        {/* Mobile Logo */}
        <div className="lg:hidden flex items-center gap-2 mb-8 justify-center">
          <img alt="DIRF Gateway Logo" className="h-16 w-auto" src={logoUrl} />
        </div>

        <div className="w-full max-w-sm sm:max-w-md">
          <div className="mb-6 text-center">
            <h2 className="text-2xl sm:text-3xl font-bold text-on-surface tracking-tight">
              Welcome Back
            </h2>
            <p className="text-sm text-secondary mt-1">
              Sign in to manage your digital identity rights.
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-md bg-error-container text-error text-xs font-medium border border-error/20">
              {error}
            </div>
          )}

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

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-on-surface" htmlFor="password">
                  Password
                </label>
                <Link href="/forgot-password" className="text-xs font-medium text-primary hover:text-primary-container transition-colors">
                  Forgot password?
                </Link>
              </div>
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

            <div className="flex items-center">
              <input
                id="remember-me"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 text-primary border-border-subtle rounded bg-surface-container-lowest focus:ring-primary/20 cursor-pointer"
              />
              <label htmlFor="remember-me" className="ml-2 block text-sm text-secondary cursor-pointer select-none">
                Remember me
              </label>
            </div>

            <button
              type="submit"
              className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-md shadow-sm font-medium text-sm text-on-primary bg-primary hover:bg-primary-container focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary transition-colors duration-200 cursor-pointer"
            >
              Sign In
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-secondary">
              Don't have an account?{" "}
              <Link href="/signup" className="font-medium text-primary hover:text-primary-container transition-colors">
                Sign Up
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
