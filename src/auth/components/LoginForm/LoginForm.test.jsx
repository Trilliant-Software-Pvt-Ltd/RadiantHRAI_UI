// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import LoginForm from "./LoginForm";
import MfaVerification from "../../mfa/MfaVerification";
import useAuthStore from "../../store/authStore";
import { loginApi } from "../../services/loginApi";
import { microsoftLoginApi } from "../../services/microsoftLoginApi";
import { verifyMfa } from "../../services/mfaApi";

vi.mock("../../services/getClientIP", () => ({ default: vi.fn().mockResolvedValue("127.0.0.1") }));
vi.mock("../../services/loginApi", () => ({ loginApi: vi.fn() }));
vi.mock("../../services/microsoftLoginApi", () => ({ microsoftLoginApi: vi.fn() }));
vi.mock("../../services/mfaApi", () => ({
  verifyMfa: vi.fn(),
  verifyMfaRecoveryCode: vi.fn(),
  cancelMfaSetup: vi.fn(),
}));
vi.mock("../../msal/msalConfig", () => ({
  microsoftScope: "test-scope",
  msalInstance: {
    initialize: vi.fn().mockResolvedValue(undefined),
    loginPopup: vi.fn().mockResolvedValue({ account: {}, accessToken: "microsoft-token" }),
    setActiveAccount: vi.fn(),
  },
}));

const challengeResponse = {
  AuthenticationState: "MFARequired",
  Token: null,
  User: { EmployeeID: 123 },
  MFAChallengeId: "challenge-id",
  ChallengeToken: "challenge-token",
  ExpiresInSeconds: 300,
};

const renderLogin = () => render(
  <MemoryRouter initialEntries={["/login"]}>
    <Routes>
      <Route path="/login" element={<LoginForm />} />
      <Route path="/mfa/verify" element={<MfaVerification />} />
      <Route path="/dashboard" element={<div>Dashboard</div>} />
    </Routes>
  </MemoryRouter>,
);

describe("MFA login", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_CLIENT_ID", "test-client");
    vi.stubEnv("VITE_MICROSOFT_SSO_ENABLED", "true");
    useAuthStore.getState().logout();
  });

  afterEach(() => {
    cleanup();
    useAuthStore.getState().logout();
    vi.clearAllMocks();
    vi.unstubAllEnvs();
  });

  it("shows the code input and completes password MFA after verification", async () => {
    loginApi.mockResolvedValue(challengeResponse);
    verifyMfa.mockResolvedValue({
      Success: true,
      Status: "Authenticated",
      Token: "final-token",
      User: { EmployeeID: 123 },
    });
    renderLogin();

    fireEvent.change(screen.getByPlaceholderText("Enter Username"), { target: { value: "user" } });
    fireEvent.change(screen.getByPlaceholderText("Enter Password"), { target: { value: "password" } });
    fireEvent.click(screen.getByRole("button", { name: "SIGN IN" }));

    const input = await screen.findByLabelText("Six-digit code");
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    fireEvent.change(input, { target: { value: "123456" } });
    fireEvent.click(screen.getByRole("button", { name: "VERIFY" }));

    expect(await screen.findByText("Dashboard")).toBeTruthy();
    expect(verifyMfa).toHaveBeenCalledWith(
      expect.objectContaining({
        clientId: "test-client",
        employeeId: 123,
        challengeId: "challenge-id",
        challengeToken: "challenge-token",
      }),
      "123456",
    );
    expect(useAuthStore.getState().token).toBe("final-token");
  });

  it("shows the code input for the Microsoft MFARequired response", async () => {
    microsoftLoginApi.mockResolvedValue(challengeResponse);
    renderLogin();

    fireEvent.click(screen.getByRole("button", { name: "Sign in with Microsoft" }));

    expect(await screen.findByLabelText("Six-digit code")).toBeTruthy();
    await waitFor(() => expect(useAuthStore.getState().mfaChallenge?.authenticationSource).toBe("microsoft"));
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });
});
