"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAppStore } from "@/app/store/useAppStore";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const router = useRouter();
  const login = useAppStore((state) => state.login);
  const setUserData = useAppStore((state) => state.setUserData);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Please fill in all fields.");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || data.message || "Invalid email or password");
      }
      const token = data.token;
      const subjectId = data.user?.id || "";
      const username = email.split("@")[0] || "User";

      setUserData({ name: username, email });
      login(username, email, token, subjectId);
      router.push("/consent");
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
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
                <label className="block text-xs font-semibold text-on-surface uppercase tracking-wider" htmlFor="password">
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
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-10 pr-10 py-2.5 border border-border-subtle rounded-md bg-surface-container-lowest text-on-surface text-sm placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-text-muted hover:text-on-surface cursor-pointer focus:outline-none"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {showPassword ? "visibility_off" : "visibility"}
                  </span>
                </button>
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
              disabled={isLoading}
              className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-md shadow-sm font-medium text-sm text-on-primary bg-primary hover:bg-primary-container focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary transition-colors duration-200 cursor-pointer disabled:opacity-60"
            >
              {isLoading ? "Signing In..." : "Sign In"}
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
