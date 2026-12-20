import { Alert } from "@mantine/core";

type FallbackNoticeKind = "demo-auth" | "consent" | "audit";

const noticeContent: Record<FallbackNoticeKind, { source: string; title: string; message: string }> = {
  "demo-auth": {
    source: "demo",
    title: "Demo authentication",
    message: "This account was created by the local demo sign-in path, not authenticated by the backend.",
  },
  consent: {
    source: "local",
    title: "Local consent fallback",
    message: "This consent data exists only in process memory and was not saved by the backend.",
  },
  audit: {
    source: "local",
    title: "Not real audit evidence",
    message:
      "Process-local records are temporary and may disappear when the server restarts. Do not treat them as durable or authoritative evidence.",
  },
};

export default function FallbackNotice({
  kind,
  source,
}: {
  kind: FallbackNoticeKind;
  source: string | null;
}) {
  const notice = noticeContent[kind];
  if (source !== notice.source) return null;

  return (
    <Alert color="orange" title={notice.title} role="alert">
      {notice.message}
    </Alert>
  );
}
