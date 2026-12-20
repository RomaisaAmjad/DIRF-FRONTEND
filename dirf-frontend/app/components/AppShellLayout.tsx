"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AppShell,
  Avatar,
  Burger,
  Button,
  Group,
  Menu,
  NavLink,
  Paper,
  Stack,
  Text,
  TextInput,
  UnstyledButton,
} from "@mantine/core";
import {
  IconActivity,
  IconAlertTriangle,
  IconBook,
  IconFingerprint,
  IconGridDots,
  IconHelpCircle,
  IconHistory,
  IconLicense,
  IconListCheck,
  IconSearch,
  IconSettings,
  IconLogout,
} from "@tabler/icons-react";
import PermissionDrawer from "./PermissionDrawer";
import FallbackNotice from "./FallbackNotice";
import { useAppStore } from "../store/useAppStore";

const mainNavigation = [
  { label: "Overview", href: "/dashboard", icon: IconGridDots },
  { label: "Security alerts", href: "/alerts", icon: IconAlertTriangle },
  { label: "Provenance tags", href: "/ownership-tag", icon: IconLicense },
  { label: "AI training gate", href: "/training-authorization", icon: IconListCheck },
  { label: "Behavioral memory", href: "/behavioral-memory", icon: IconHistory },
  { label: "User memory", href: "/user-memory", icon: IconFingerprint },
  { label: "Asset Rights", href: "/asset-rights", icon: IconActivity },
  { label: "Royalty Ledger", href: "/royalties", icon: IconHistory },
];

const comingSoon = [
  { label: "Compliance log", icon: IconBook },
  { label: "Integrations", icon: IconFingerprint },
  { label: "Settings", icon: IconSettings },
];

export default function AppShellLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const userName = useAppStore((state) => state.userName);
  const userEmail = useAppStore((state) => state.userEmail);
  const authMode = useAppStore((state) => state.authMode);
  const setUserData = useAppStore((state) => state.setUserData);
  const setAuthMode = useAppStore((state) => state.setAuthMode);
  const logout = useAppStore((state) => state.logout);
  const [opened, setOpened] = useState(false);
  const [permissionDrawerOpen, setPermissionDrawerOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const storedAuthMode = sessionStorage.getItem("authMode") || localStorage.getItem("authMode");
      setAuthMode(storedAuthMode === "demo" ? "demo" : "backend");
      const token = localStorage.getItem("accessToken") || sessionStorage.getItem("accessToken");
      if (!token) {
        router.replace("/login");
        return;
      }
      if (!userName) {
        const storedName = sessionStorage.getItem("userName") || localStorage.getItem("userName") || "";
        const storedEmail = sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail") || "";
        if (storedName || storedEmail) {
          setUserData({ name: storedName || storedEmail.split("@")[0], email: storedEmail });
        } else {
          try {
            const payloadPart = token.split(".")[1];
            if (payloadPart) {
              const decoded = JSON.parse(atob(payloadPart.replace(/-/g, "+").replace(/_/g, "/"))) as Record<string, unknown>;
              const jwtEmail = typeof decoded.email === "string" ? decoded.email : "";
              const jwtName =
                (typeof decoded.fullName === "string" && decoded.fullName) ||
                (typeof decoded.name === "string" && decoded.name) ||
                (jwtEmail ? jwtEmail.split("@")[0] : "");
              if (jwtName || jwtEmail) {
                setUserData({ name: jwtName, email: jwtEmail });
              }
            }
          } catch {
            // Ignore malformed token payload
          }
        }
      }
      setAuthChecked(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [router, setAuthMode, setUserData, userName]);

  if (!authChecked) return null;

  const displayName = userName || userEmail || "Account";
  const initials = displayName
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "AE";

  return (
    <>
      <AppShell
        header={{ height: 56 }}
        navbar={{
          width: 248,
          breakpoint: "sm",
          collapsed: { mobile: !opened },
        }}
        mode="static"
        mih="100vh"
        padding={0}
        bg="gray.0"
      >
        <AppShell.Header bg="gray.0" withBorder={false}>
          <Group h="100%" px="md" justify="space-between" wrap="nowrap">
            <Group gap="sm" wrap="nowrap">
              <Burger
                opened={opened}
                onClick={() => setOpened((value) => !value)}
                hiddenFrom="sm"
                size="sm"
                aria-label="Toggle navigation"
              />
              <Group gap={8} wrap="nowrap">
                <IconFingerprint size={22} color="var(--mantine-color-brand-7)" />
                <Text fw={700} size="sm" c="dark.8" visibleFrom="xs">AEGIS</Text>
              </Group>
            </Group>
            <TextInput
              leftSection={<IconSearch size={16} />}
              placeholder="Search"
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              w={{ base: 180, sm: 360, lg: 440 }}
              size="sm"
              radius="xl"
              aria-label="Search"
            />
            <Group gap="sm" wrap="nowrap">
              <Button
                leftSection={<IconSettings size={16} />}
                onClick={() => setPermissionDrawerOpen(true)}
                size="sm"
                visibleFrom="xs"
              >
                Manage permissions
              </Button>
              <Menu position="bottom-end" withinPortal>
                <Menu.Target>
                  <UnstyledButton aria-label="Open account menu">
                    <Avatar size={30} radius="xl" color="gray">{initials}</Avatar>
                  </UnstyledButton>
                </Menu.Target>
                <Menu.Dropdown>
                  <Menu.Label>{displayName}</Menu.Label>
                  <Menu.Item
                    leftSection={<IconLogout size={16} />}
                    onClick={() => {
                      logout();
                      router.replace("/login");
                    }}
                  >
                    Sign out
                  </Menu.Item>
                </Menu.Dropdown>
              </Menu>
            </Group>
          </Group>
        </AppShell.Header>

        <AppShell.Navbar bg="gray.0" p="sm" bdrs={{ base: 0, sm: "xl" }} withBorder={false}>
          <Stack gap={18} h="100%" justify="space-between">
            <Stack gap={18}>
              <Button
                leftSection={<IconSettings size={16} />}
                onClick={() => setPermissionDrawerOpen(true)}
                hiddenFrom="xs"
                fullWidth
                size="sm"
              >
                Manage permissions
              </Button>
              <Stack gap={4}>
                <Text size="xs" fw={700} c="dimmed" px="sm" mb={2}>Protection</Text>
                {mainNavigation.slice(0, 2).map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <NavLink
                      key={item.href}
                      component={Link}
                      href={item.href}
                      label={item.label}
                      leftSection={<Icon size={16} />}
                      active={isActive}
                      onClick={() => setOpened(false)}
                      variant="subtle"
                      color="dark"
                      styles={{
                        root: isActive
                          ? {
                              backgroundColor: "#ffffff",
                              color: "var(--mantine-color-dark-8)",
                              fontWeight: 600,
                              borderRadius: "var(--mantine-radius-sm)",
                              boxShadow: "0 1px 2px rgba(15, 23, 42, 0.06)",
                            }
                          : {
                              borderRadius: "var(--mantine-radius-sm)",
                            },
                      }}
                    />
                  );
                })}
                <Text size="xs" fw={700} c="dimmed" px="sm" mb={2} mt="md">Governance</Text>
                {mainNavigation.slice(2).map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <NavLink
                      key={item.href}
                      component={Link}
                      href={item.href}
                      label={item.label}
                      leftSection={<Icon size={16} />}
                      active={isActive}
                      onClick={() => setOpened(false)}
                      variant="subtle"
                      color="dark"
                      styles={{
                        root: isActive
                          ? {
                              backgroundColor: "#ffffff",
                              color: "var(--mantine-color-dark-8)",
                              fontWeight: 600,
                              borderRadius: "var(--mantine-radius-sm)",
                              boxShadow: "0 1px 2px rgba(15, 23, 42, 0.06)",
                            }
                          : {
                              borderRadius: "var(--mantine-radius-sm)",
                            },
                      }}
                    />
                  );
                })}
              </Stack>
              <Stack gap={8}>
                {comingSoon.map(({ label, icon: Icon }) => (
                  <Group key={label} gap="sm" wrap="nowrap" px="sm" py={6}>
                    <Icon size={16} color="var(--mantine-color-gray-6)" />
                    <Stack gap={1}>
                      <Text size="sm" c="dimmed">{label}</Text>
                      <Text size="xs" c="dimmed">Coming soon</Text>
                    </Stack>
                  </Group>
                ))}
              </Stack>
            </Stack>
            <Stack gap={2} pb="xs">
              <NavLink label="Support" leftSection={<IconHelpCircle size={16} />} />
              <NavLink label="Documentation" leftSection={<IconBook size={16} />} />
            </Stack>
          </Stack>
        </AppShell.Navbar>

        <AppShell.Main bg="gray.0" p={{ base: "xs", sm: "md" }}>
          <Paper
            bg="white"
            radius="xl"
            shadow="xs"
            withBorder={false}
            p={{ base: "md", sm: "xl" }}
            mih="calc(100vh - 80px)"
          >
            <Stack gap="lg" maw={1440} mx="auto">
              <FallbackNotice kind="demo-auth" source={authMode} />
              {children}
            </Stack>
          </Paper>
        </AppShell.Main>
      </AppShell>
      <PermissionDrawer
        key={permissionDrawerOpen ? `open-${permissionDrawerOpen}` : "closed"}
        opened={permissionDrawerOpen}
        onClose={() => setPermissionDrawerOpen(false)}
        mode="manage"
      />
    </>
  );
}
