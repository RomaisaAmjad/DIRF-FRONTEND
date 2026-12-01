"use client";

import { Divider, Group, Paper, Stack, Switch, Text } from "@mantine/core";

export type PermissionKey = "voiceVerification" | "aiTraining" | "commercialUse";

const descriptions: Record<PermissionKey, { title: string; description: string; guardrail: string }> = {
  voiceVerification: {
    title: "Voice verification",
    description: "Use your enrolled voice to confirm identity.",
    guardrail: "Never allows sharing your voiceprint with third parties.",
  },
  aiTraining: {
    title: "AI training",
    description: "Let approved developers train on your voice.",
    guardrail: "Never allows training without a fresh consent check.",
  },
  commercialUse: {
    title: "Commercial use and royalties",
    description: "License your voice for paid use.",
    guardrail: "Never allows uses outside your licensed scope.",
  },
};

export function PermissionCard({
  permission,
  checked,
  onChange,
  compact = false,
}: {
  permission: PermissionKey;
  checked: boolean;
  onChange: (checked: boolean) => void;
  compact?: boolean;
}) {
  const item = descriptions[permission];

  return (
    <Paper p={compact ? "sm" : "md"}>
      <Group justify="space-between" align="flex-start" wrap="nowrap">
        <Stack gap={4}>
          <Text fw={600} size="sm">
            {item.title}
          </Text>
          <Text c="dimmed" size="sm">
            {item.description}
          </Text>
        </Stack>
        <Switch
          checked={checked}
          onChange={(event) => onChange(event.currentTarget.checked)}
          aria-label={`${item.title}: ${checked ? "allowed" : "not allowed"}`}
          color="brand"
          withThumbIndicator={false}
        />
      </Group>
      {!compact && (
        <>
          <Divider my="sm" />
          <Text c="dimmed" size="xs">{item.guardrail}</Text>
        </>
      )}
    </Paper>
  );
}
