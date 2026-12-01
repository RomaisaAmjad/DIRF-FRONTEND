"use client";

import { useState } from "react";
import Link from "next/link";
import { Alert, Anchor, Button, Stack, Text, TextInput } from "@mantine/core";
import AuthFrame from "@/app/components/AuthFrame";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  return (
    <AuthFrame
      heading="Reset your password"
      description="Enter your email address and we will send a reset link if an account exists."
    >
      {submitted ? (
        <Stack gap="md">
          <Alert color="green">If an account exists for {email}, you will receive a reset link shortly.</Alert>
          <Button variant="default" onClick={() => setSubmitted(false)}>Send another link</Button>
        </Stack>
      ) : (
        <Stack
          component="form"
          gap="md"
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitted(true);
          }}
        >
          <TextInput
            label="Email address"
            type="email"
            placeholder="you@company.com"
            value={email}
            onChange={(event) => setEmail(event.currentTarget.value)}
            required
          />
          <Button type="submit" fullWidth>Send reset link</Button>
        </Stack>
      )}
      <Anchor component={Link} href="/login" size="sm" ta="center">
        Back to sign in
      </Anchor>
      <Text size="xs" c="dimmed" ta="center">
        Password reset will be available when the account service is connected.
      </Text>
    </AuthFrame>
  );
}
