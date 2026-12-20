import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import Providers from "@/app/providers";
import LoginPage from "@/app/(auth)/login/page";
import { getAuthCredentials, getAuthErrorMessage } from "@/app/lib/authResponse";
import { useAppStore } from "@/app/store/useAppStore";

const mockPush = vi.fn();
const mockReplace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
  }),
  usePathname: () => "/login",
}));

describe("Auth & Session Handling", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockPush.mockReset();
    mockReplace.mockReset();
    localStorage.clear();
    sessionStorage.clear();
    useAppStore.getState().logout();
  });

  it("extracts valid auth credentials and rejects malformed responses", () => {
    expect(
      getAuthCredentials({
        token: "jwt-123",
        user: { id: 42, role: "identity_subject", subjectId: "sub-42", fullName: "Romaisa" },
      }),
    ).toEqual({
      token: "jwt-123",
      role: "identity_subject",
      subjectId: "sub-42",
      fullName: "Romaisa",
    });

    expect(() => getAuthCredentials({ user: { id: 1 } })).toThrow(
      "Authentication service returned an invalid response.",
    );
    expect(() => getAuthCredentials({ token: "jwt", user: {} })).toThrow(
      "Authentication response did not include a valid user ID.",
    );
    expect(() => getAuthCredentials({ token: "jwt", user: { id: 1 } })).toThrow(
      "Authentication response did not include a valid user role.",
    );
  });

  it("resolves auth error messages with fallback", () => {
    expect(getAuthErrorMessage({ error: "Invalid credentials" }, "Fallback")).toBe("Invalid credentials");
    expect(getAuthErrorMessage({ message: "Account locked" }, "Fallback")).toBe("Account locked");
    expect(getAuthErrorMessage(null, "Fallback")).toBe("Fallback");
  });

  it("persists session in localStorage or sessionStorage based on rememberMe and clears on logout", () => {
    useAppStore.getState().login("Romaisa", "romaisa@aegis.dev", "tok-local", "sub-1", true);
    expect(localStorage.getItem("accessToken")).toBe("tok-local");
    expect(localStorage.getItem("subjectId")).toBe("sub-1");
    expect(sessionStorage.getItem("accessToken")).toBeNull();

    useAppStore.getState().login("Romaisa", "romaisa@aegis.dev", "tok-sess", "sub-2", false);
    expect(sessionStorage.getItem("accessToken")).toBe("tok-sess");
    expect(sessionStorage.getItem("subjectId")).toBe("sub-2");
    expect(localStorage.getItem("accessToken")).toBeNull();

    useAppStore.getState().logout();
    expect(sessionStorage.getItem("accessToken")).toBeNull();
    expect(localStorage.getItem("accessToken")).toBeNull();
    expect(useAppStore.getState().token).toBeNull();
  });

  it("submits login form, stores session, and redirects to dashboard on success", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          token: "tok-login-1",
          user: { id: "u-1", role: "identity_subject", subjectId: "sub-login-1", fullName: "Romaisa Khan" },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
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
      target: { value: "StrongPass123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith("/dashboard");
    });
    expect(useAppStore.getState().token).toBe("tok-login-1");
    expect(useAppStore.getState().subjectId).toBe("sub-login-1");
  });
});
