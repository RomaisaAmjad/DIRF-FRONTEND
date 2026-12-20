"use client";

import { Group, Text, Tooltip } from "@mantine/core";
import type { IconType } from "react-icons";

export function StatusLabel({
  icon: Icon,
  label,
  color = "gray.7",
  tooltip,
}: {
  icon: IconType;
  label: string;
  color?: string;
  tooltip?: string;
}) {
  const content = (
    <Group
      gap={6}
      c={color}
      wrap="nowrap"
      style={{
        display: "inline-flex",
        alignItems: "center",
        transition: "transform 150ms ease, opacity 150ms ease",
        cursor: tooltip ? "help" : "default",
      }}
      onMouseEnter={(event) => {
        event.currentTarget.style.transform = "translateY(-1px)";
      }}
      onMouseLeave={(event) => {
        event.currentTarget.style.transform = "translateY(0)";
      }}
    >
      <Icon size={15} style={{ flexShrink: 0 }} />
      <Text size="xs" fw={600} c="inherit">
        {label}
      </Text>
    </Group>
  );

  if (tooltip) {
    return (
      <Tooltip label={tooltip} withArrow position="top">
        {content}
      </Tooltip>
    );
  }

  return content;
}
