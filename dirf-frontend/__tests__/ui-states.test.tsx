import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import Providers from "@/app/providers";
import LoginPage from "@/app/(auth)/login/page";
import ConsentPage from "@/app/consent/page";
import { useAppStore } from "@/app/store/useAppStore";

const mockPush = vi.fn();
const mockReplace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
  }),
  usePathname: () => "/consent",
}));

describe("UI Loading, Empty & Error States", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockPush.mockReset();
    mockReplace.mockReset();
    localStorage.clear();
    sessionStorage.clear();
    useAppStore.getState().logout();
  });

  it("shows loading state and error alert on failed login", async () => {
    let resolveFetch!: (res: Response) => void;
    vi.spyOn(globalThis, "fetch").mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );

    render(
      <Providers>
        <LoginPage />
      </Providers>,
    );

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "romaisa@aegis.dev" },
    });
    fireEvent.change(screen.getByPlaceholderText("Password"), {
      target: { value: "wrongpass" },
    });
    const submitBtn = screen.getByRole("button", { name: /sign in/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(submitBtn).toHaveAttribute("data-loading", "true");
    });

    resolveFetch(
      new Response(JSON.stringify({ error: "Invalid email or password" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }),
    );

    await waitFor(() => {
      expect(screen.getByText("Invalid email or password")).toBeInTheDocument();
    });
    expect(submitBtn).not.toHaveAttribute("data-loading", "true");
  });

  it("shows loading state on ConsentPage and redirects unauthenticated users to /login", async () => {
    render(
      <Providers>
        <ConsentPage />
      </Providers>,
    );

    expect(screen.getByText("Verifying authorization…")).toBeInTheDocument();

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/login");
    });
  });

  it("shows validation error when continuing on ConsentPage without a voice sample", async () => {
    useAppStore.getState().login("Romaisa", "romaisa@aegis.dev", "tok-1", "", true);
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ subjectId: null }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    render(
      <Providers>
        <ConsentPage />
      </Providers>,
    );

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /continue/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /continue/i }));

    await waitFor(() => {
      expect(screen.getByText("Record or upload a voice sample to continue.")).toBeInTheDocument();
    });
  });
});
