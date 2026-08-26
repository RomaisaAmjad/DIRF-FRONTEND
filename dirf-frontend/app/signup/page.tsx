"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAppStore } from "../store/useAppStore";
import Button from "../components/Button";

export default function Home() {
  const [name, setName] = useState("");
  const router = useRouter();
  const login = useAppStore((state) => state.login);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    login(name);
    router.push("/dashboard");
  }

  return (
    <div className="min-h-screen flex bg-surface-container-lowest">
      <div className="hidden lg:flex lg:flex-1 lg:flex-col lg:justify-between bg-surface-container-low px-12 py-12 border-r border-border-subtle">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-full bg-primary" />
          <span className="font-semibold text-on-surface">DIRF Gateway</span>
        </div>

        <div className="max-w-md">
          <h1 className="text-4xl font-bold text-on-surface mb-4 leading-tight">
            Take Control of Your Digital Identity
          </h1>
          <p className="text-lg text-secondary">
            Create your DIRF Gateway account and manage your identity permissions in one place.
          </p>
        </div>

        <div className="flex items-center gap-8 text-secondary text-sm">
          <div>
            <div className="font-bold text-on-surface">Secure</div>
            <div>Identity</div>
          </div>
          <div>
            <div className="font-bold text-on-surface">Consent</div>
            <div>First</div>
          </div>
          <div>
            <div className="font-bold text-on-surface">Privacy</div>
            <div>Always</div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col justify-center px-6 py-12 lg:px-24">
        <div className="mx-auto w-full max-w-sm">
          <h2 className="text-2xl font-semibold text-on-surface mb-2">
            Create Your Account
          </h2>
          <p className="text-secondary mb-8">
            Start managing your digital identity rights.
          </p>

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-sm font-medium text-on-surface mb-1" htmlFor="full-name">
                Full Name
              </label>
              <input
                id="full-name"
                name="full-name"
                type="text"
                placeholder="John Doe"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="block w-full px-3 py-2 border border-border-subtle rounded-md bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-on-surface mb-1" htmlFor="email">
                Email Address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="you@company.com"
                required
                className="block w-full px-3 py-2 border border-border-subtle rounded-md bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-on-surface mb-1" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                placeholder="********"
                required
                className="block w-full px-3 py-2 border border-border-subtle rounded-md bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-on-surface mb-1" htmlFor="confirm-password">
                Confirm Password
              </label>
              <input
                id="confirm-password"
                name="confirm-password"
                type="password"
                placeholder="********"
                required
                className="block w-full px-3 py-2 border border-border-subtle rounded-md bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            <div className="flex items-center">
              <input
                id="terms"
                name="terms"
                type="checkbox"
                required
                className="h-4 w-4 text-primary border-border-subtle rounded"
              />
              <label htmlFor="terms" className="ml-2 text-sm text-secondary">
                I agree to the <a href="#" className="text-primary">Terms</a> and{" "}
                <a href="#" className="text-primary">Privacy Policy</a>
              </label>
            </div>

            <Button type="submit">
              Create Account
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-secondary">
            Already have an account?{" "}
            <Link href="/login" className="text-primary hover:underline font-medium">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}