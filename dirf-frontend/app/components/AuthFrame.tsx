"use client";

import Link from "next/link";
import {
  Anchor,
  Box,
  Card,
  Center,
  Divider,
  Group,
  Paper,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useReducedMotion } from "@mantine/hooks";
import { IconCheck, IconFingerprint, IconX } from "@tabler/icons-react";

export default function AuthFrame({
  heading,
  description,
  children,
}: {
  heading: string;
  description: string;
  children: React.ReactNode;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <Group align="stretch" gap={0} mih="100vh" wrap="nowrap">
      <Stack
        flex={1}
        justify="space-between"
        p={{ base: "md", sm: 48 }}
        maw={700}
        mx="auto"
        w="100%"
      >
        <Anchor component={Link} href="/signup" underline="never" c="dark.8">
          <Group gap={8}>
            <IconFingerprint size={22} color="var(--mantine-color-brand-7)" />
            <Text fw={700}>AEGIS</Text>
          </Group>
        </Anchor>
        <Stack w="100%" maw={400} mx="auto" gap="lg">
          <Stack gap={6}>
            <Title order={1} size={32}>{heading}</Title>
            <Text c="dimmed">{description}</Text>
          </Stack>
          {children}
          <Text size="xs" c="dimmed" ta="center">
            Terms · Privacy
          </Text>
        </Stack>
        <Text size="xs" c="dimmed">Secure, consent-first identity protection.</Text>
      </Stack>

      <Paper
        visibleFrom="md"
        flex={1}
        mih="calc(100vh - 32px)"
        pos="relative"
        m={16}
        bg="brand.0"
        radius="xl"
        shadow="xs"
        withBorder={false}
      >
        <Center pos="absolute" top={0} left={0} right={0} bottom={0}>
          <Box
            component="svg"
            pos="absolute"
            top={0}
            left={0}
            w="100%"
            h="100%"
            viewBox="0 0 640 720"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
          >
            {[0, 2, 4].map((delay) => (
              <circle
                key={delay}
                cx="320"
                cy="350"
                r="54"
                fill="none"
                stroke="var(--mantine-color-brand-4)"
                strokeWidth="1.5"
                opacity={reduceMotion ? 0.16 : undefined}
              >
                {!reduceMotion && (
                  <>
                    <animate
                      attributeName="r"
                      values="54;270"
                      dur="6s"
                      begin={`-${delay}s`}
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="opacity"
                      values="0.34;0"
                      dur="6s"
                      begin={`-${delay}s`}
                      repeatCount="indefinite"
                    />
                  </>
                )}
              </circle>
            ))}
          </Box>
          <Stack pos="relative" w="80%" maw={470} gap="lg">
            <Stack gap="xs">
              <Title order={2} size={32}>Know who can use your voice.</Title>
              <Text c="dimmed" maw={400}>
                Every permission you give is recorded as a signed receipt you can check at any time.
              </Text>
            </Stack>
            <Card shadow="sm" p="lg">
              <Group justify="space-between" mb="sm">
                <Text fw={700}>Consent receipt</Text>
                <Text size="xs" c="dimmed" ff="monospace">#0001</Text>
              </Group>
              <Divider />
              <Group justify="space-between" py="sm">
                <Text size="sm">Voice verification</Text>
                <Group gap={6} c="success.7">
                  <IconCheck size={16} /><Text size="sm" fw={600}>Allowed</Text>
                </Group>
              </Group>
              <Divider />
              <Group justify="space-between" py="sm">
                <Text size="sm">AI training</Text>
                <Group gap={6} c="red.7">
                  <IconX size={16} /><Text size="sm" fw={600}>Not allowed</Text>
                </Group>
              </Group>
              <Divider />
              <Group justify="space-between" py="sm">
                <Text size="sm">Commercial use</Text>
                <Group gap={6} c="success.7">
                  <IconCheck size={16} /><Text size="sm" fw={600}>Allowed</Text>
                </Group>
              </Group>
              <Divider mt="xs" />
              <Text size="xs" c="dimmed" ff="monospace" mt="sm">seal 6003046ac...ef5440</Text>
            </Card>
          </Stack>
        </Center>
      </Paper>
    </Group>
  );
}
