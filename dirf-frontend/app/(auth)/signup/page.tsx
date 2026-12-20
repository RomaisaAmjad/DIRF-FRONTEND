"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Alert,
  Anchor,
  Button,
  Checkbox,
  PasswordInput,
  Stack,
  TextInput,
} from "@mantine/core";
import { IconAlertCircle } from "@tabler/icons-react";
import { useAppStore } from "@/app/store/useAppStore";
import AuthFrame from "@/app/components/AuthFrame";
import { getAuthCredentials, getAuthErrorMessage, isDemoAuthResponse } from "@/app/lib/authResponse";

export default function SignupPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const setUserData = useAppStore((state) => state.setUserData);
  const login = useAppStore((state) => state.login);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (!agreedToTerms) {
      setError("You must agree to the Terms and Privacy Policy.");
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/v1/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, password }),
      });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(getAuthErrorMessage(data, "Failed to create account"));
      }
      const { token, subjectId, role } = getAuthCredentials(data);
      setUserData({ name: fullName, email });
      login(fullName, email, token, subjectId, true, role, isDemoAuthResponse(data) ? "demo" : "backend");
      router.push("/consent");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to create account.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthFrame heading="Create your account" description="Start managing your digital identity rights.">
      <form onSubmit={handleSubmit}>
      <Stack gap="md">
        {error && <Alert color="red" icon={<IconAlertCircle size={16} />}>{error}</Alert>}
        <TextInput
          label="Full name"
          placeholder="Jane Doe"
          value={fullName}
          onChange={(event) => setFullName(event.currentTarget.value)}
          required
        />
        <TextInput
          label="Email address"
          type="email"
          placeholder="you@company.com"
          value={email}
          onChange={(event) => setEmail(event.currentTarget.value)}
          required
        />
        <PasswordInput
          label="Password"
          placeholder="At least 8 characters"
          value={password}
          onChange={(event) => setPassword(event.currentTarget.value)}
          required
        />
        <Checkbox
          label="I agree to the Terms and Privacy Policy"
          checked={agreedToTerms}
          onChange={(event) => setAgreedToTerms(event.currentTarget.checked)}
          size="xs"
          required
        />
        <Button type="submit" fullWidth loading={isLoading} size="md">Create account</Button>
        <Anchor component={Link} href="/login" size="sm" ta="center">
          Already registered? Sign in
        </Anchor>
      </Stack>
      </form>
    </AuthFrame>
  );
}
