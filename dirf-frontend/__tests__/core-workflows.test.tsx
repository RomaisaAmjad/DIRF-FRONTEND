import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import Providers from "@/app/providers";
import OwnershipTagPage from "@/app/ownership-tag/page";
import SecurityAlertsPage from "@/app/alerts/page";
import RoyaltyLedgerPage from "@/app/royalties/page";
import { useAppStore } from "@/app/store/useAppStore";

const navigation = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => navigation,
}));

vi.mock("@/app/components/AppShellLayout", () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function verificationResult(decision: "ALLOW" | "BORDERLINE" | "DENY") {
  return {
    requestId: `request-${decision.toLowerCase()}`,
    subjectId: "subject-1",
    match: true,
    decision,
    similarity: 0.87,
    confidence: 0.92,
    provenance: {
      ownerDisplayName: "Registered Owner",
      ownerOrg: "Example Organization",
      sourceType: "registered source",
      status: "verified",
    },
  };
}

async function selectAudioFile(container: HTMLElement) {
  const fileInput = container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!fileInput) throw new Error("Audio file input was not rendered.");

  fireEvent.change(fileInput, {
    target: { files: [new File(["test audio"], "sample.wav", { type: "audio/wav" })] },
  });

  await waitFor(() => {
    expect(screen.getByRole("button", { name: "Verify audio" })).toBeEnabled();
  });
}

function renderPage(page: ReactNode) {
  return render(<Providers>{page}</Providers>);
}

describe("core workflows", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    navigation.push.mockReset();
    navigation.replace.mockReset();
    localStorage.clear();
    sessionStorage.clear();
    useAppStore.getState().logout();
  });

  describe("voice verification requests", () => {
    it("shows loading and then the successful response", async () => {
      let resolveRequest!: (response: Response) => void;
      const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(
        () => new Promise<Response>((resolve) => {
          resolveRequest = resolve;
        }),
      );
      const { container } = renderPage(<OwnershipTagPage />);
      await selectAudioFile(container);

      const verifyButton = screen.getByRole("button", { name: "Verify audio" });
      fireEvent.click(verifyButton);
      await waitFor(() => expect(verifyButton).toHaveAttribute("data-loading", "true"));

      resolveRequest(jsonResponse(verificationResult("ALLOW")));

      expect(await screen.findByText("Verification result")).toBeInTheDocument();
      expect(screen.getAllByText("ALLOW").length).toBeGreaterThan(0);
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/clone-detection",
        expect.objectContaining({ method: "POST" }),
      );
    });

    it("shows a clear error when the verification request fails", async () => {
      vi.spyOn(globalThis, "fetch").mockResolvedValue(
        jsonResponse({ error: "Voice verification service is unavailable." }, 503),
      );
      const { container } = renderPage(<OwnershipTagPage />);
      await selectAudioFile(container);

      fireEvent.click(screen.getByRole("button", { name: "Verify audio" }));

      expect(
        await screen.findByText("Voice verification service is unavailable."),
      ).toBeInTheDocument();
      expect(screen.queryByText("Verification result")).not.toBeInTheDocument();
    });

    it.each(["ALLOW", "BORDERLINE", "DENY"] as const)(
      "displays a %s decision",
      async (decision) => {
        vi.spyOn(globalThis, "fetch").mockResolvedValue(
          jsonResponse(verificationResult(decision)),
        );
        const { container } = renderPage(<OwnershipTagPage />);
        await selectAudioFile(container);

        fireEvent.click(screen.getByRole("button", { name: "Verify audio" }));

        await screen.findAllByText(decision);
        expect(screen.getAllByText(decision).length).toBeGreaterThan(0);
      },
    );
  });

  it("displays alerts returned by the mocked alerts API", async () => {
    useAppStore.getState().login(
      "Tayyaba",
      "tayyaba@example.test",
      "test-token",
      "subject-alert",
    );
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({
        success: true,
        data: [{
          id: "alert-1",
          decision: "DENY",
          severity: "CRITICAL",
          message: "Review this security event.",
          is_read: false,
          createdAt: "2026-12-20T12:00:00.000Z",
        }],
      }),
    );

    renderPage(<SecurityAlertsPage />);

    expect(await screen.findByText("Unauthorized voice clone detected")).toBeInTheDocument();
    expect(screen.getByText("Review this security event.")).toBeInTheDocument();
    expect(screen.getByText("CRITICAL")).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(String(fetchSpy.mock.calls[0]?.[0])).toContain("/api/alerts?userId=subject-alert");
  });

  it("displays royalty records and summary returned by the mocked API", async () => {
    useAppStore.getState().login(
      "Tayyaba",
      "tayyaba@example.test",
      "test-token",
      "subject-royalty",
    );
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      if (String(input).includes("/api/royalties/stats")) {
        return jsonResponse({
          currencies: {
            USD: {
              pending: { count: 1, amount: "24.50" },
              paid: { count: 0, amount: "0.00" },
              rejected: { count: 0, amount: "0.00" },
              totalAccrued: "24.50",
            },
          },
        });
      }

      return jsonResponse({
        royalties: [{
          id: "royalty-1",
          clientAppName: "Sample Client",
          amount: "24.50",
          currency: "USD",
          status: "pending",
          usageType: "training",
          createdAt: "2026-12-20T12:00:00.000Z",
        }],
        pagination: { total: 1, totalPages: 1, page: 1 },
      });
    });

    renderPage(<RoyaltyLedgerPage />);

    expect(await screen.findByText("Sample Client")).toBeInTheDocument();
    expect(screen.getByText("Accrued, not paid")).toBeInTheDocument();
    expect(screen.getAllByText("USD 24.50").length).toBeGreaterThan(0);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});
