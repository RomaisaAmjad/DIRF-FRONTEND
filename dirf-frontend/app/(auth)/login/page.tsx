"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Alert,
  Anchor,
  Button,
  Checkbox,
  Group,
  PasswordInput,
  Stack,
  TextInput,
} from "@mantine/core";
import { IconAlertCircle } from "@tabler/icons-react";
import { useAppStore } from "@/app/store/useAppStore";
import AuthFrame from "@/app/components/AuthFrame";
import { getAuthCredentials, getAuthErrorMessage, isDemoAuthResponse } from "@/app/lib/authResponse";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const login = useAppStore((state) => state.login);
  const setUserData = useAppStore((state) => state.setUserData);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsLoading(true);
    try {
      const response = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, rememberMe }),
      });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(getAuthErrorMessage(data, "Invalid email or password"));
      }
      const { token, subjectId, fullName, role } = getAuthCredentials(data);
      const username = fullName || email.split("@")[0] || "User";
      setUserData({ name: username, email });
      login(username, email, token, subjectId, rememberMe, role, isDemoAuthResponse(data) ? "demo" : "backend");
      router.push("/dashboard");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to sign in.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthFrame heading="Welcome back" description="Sign in to manage your permissions.">
      <form onSubmit={handleSubmit}>
      <Stack gap="md">
        {error && <Alert color="red" icon={<IconAlertCircle size={16} />}>{error}</Alert>}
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
          placeholder="Password"
          value={password}
          onChange={(event) => setPassword(event.currentTarget.value)}
          required
        />
        <Group justify="space-between" align="center">
          <Checkbox
            label="Keep me signed in"
            checked={rememberMe}
            onChange={(event) => setRememberMe(event.currentTarget.checked)}
            size="xs"
          />
          <Anchor component={Link} href="/forgot-password" size="xs">
            Forgot password?
          </Anchor>
        </Group>
        <Button type="submit" fullWidth loading={isLoading} size="md">Sign in</Button>
        <Anchor component={Link} href="/signup" size="sm" ta="center">
          New here? Create an account
        </Anchor>
      </Stack>
      </form>
    </AuthFrame>
  );
}
