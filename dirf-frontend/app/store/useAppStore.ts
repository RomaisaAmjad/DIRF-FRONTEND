import { create } from "zustand";
import type { UserRole } from "../lib/authResponse";

export type PermissionsState = {
  voiceVerification: boolean;
  aiTraining: boolean;
  commercialUse: boolean;
};

export type AuthMode = "backend" | "demo";

export type ConsentRecordInfo = {
  id?: string;
  subjectId?: string;
  jwtToken?: string;
  jwtJti?: string;
  status?: string;
  grantedAt?: string;
  expiresAt?: string;
  allowVoiceVerification?: boolean;
  allowAiTraining?: boolean;
  allowCommercialUse?: boolean;
  source?: "backend" | "local";
};

type AppState = {
  userName: string;
  userEmail: string;
  userRole: UserRole;
  authMode: AuthMode;
  subjectId: string;
  token: string | null;
  consentRecord: ConsentRecordInfo | null;
  permissions: PermissionsState;
  login: (
    name: string,
    email?: string,
    token?: string,
    subjectId?: string,
    rememberMe?: boolean,
    role?: UserRole,
    authMode?: AuthMode,
  ) => void;
  setAuthMode: (authMode: AuthMode) => void;
  logout: () => void;
  setUserData: (data: { name?: string; email?: string }) => void;
  setPermissions: (permissions: Partial<PermissionsState>) => void;
  setSubjectId: (subjectId: string) => void;
  setConsentRecord: (record: ConsentRecordInfo | null) => void;
};

export const useAppStore = create<AppState>((set) => ({
  userName: "",
  userEmail: "",
  userRole: "identity_subject",
  authMode: "backend",
  subjectId: "",
  token: null,
  consentRecord: null,
  permissions: {
    voiceVerification: false,
    aiTraining: false,
    commercialUse: false,
  },
  login: (
    name: string,
    email?: string,
    token?: string,
    subjectId?: string,
    rememberMe = true,
    role = "identity_subject",
    authMode: AuthMode = "backend",
  ) => {
    set({
      userName: name,
      userEmail: email ?? "",
      userRole: role,
      authMode,
      token: token || null,
      subjectId: subjectId || "",
      consentRecord: null,
      permissions: { voiceVerification: false, aiTraining: false, commercialUse: false },
    });
    if (typeof window !== "undefined") {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("subjectId");
      localStorage.removeItem("userRole");
      localStorage.removeItem("userName");
      localStorage.removeItem("userEmail");
      localStorage.removeItem("authMode");
      sessionStorage.removeItem("accessToken");
      sessionStorage.removeItem("subjectId");
      sessionStorage.removeItem("userRole");
      sessionStorage.removeItem("userName");
      sessionStorage.removeItem("userEmail");
      sessionStorage.removeItem("authMode");
      const storage = rememberMe ? localStorage : sessionStorage;
      if (token) storage.setItem("accessToken", token);
      if (subjectId) storage.setItem("subjectId", subjectId);
      if (name) storage.setItem("userName", name);
      if (email) storage.setItem("userEmail", email);
      storage.setItem("userRole", role);
      if (authMode === "demo") storage.setItem("authMode", authMode);
    }
  },
  logout: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("subjectId");
      localStorage.removeItem("userRole");
      localStorage.removeItem("userName");
      localStorage.removeItem("userEmail");
      localStorage.removeItem("authMode");
      sessionStorage.removeItem("accessToken");
      sessionStorage.removeItem("subjectId");
      sessionStorage.removeItem("userRole");
      sessionStorage.removeItem("userName");
      sessionStorage.removeItem("userEmail");
      sessionStorage.removeItem("authMode");
    }
    set({
      userName: "",
      userEmail: "",
      userRole: "identity_subject",
      authMode: "backend",
      subjectId: "",
      token: null,
      consentRecord: null,
      permissions: { voiceVerification: false, aiTraining: false, commercialUse: false },
    });
  },
  setUserData: (data) =>
    set((state) => {
      const nextName = data.name ?? state.userName;
      const nextEmail = data.email ?? state.userEmail;
      if (typeof window !== "undefined") {
        const storage = sessionStorage.getItem("accessToken") ? sessionStorage : localStorage;
        if (nextName) storage.setItem("userName", nextName);
        if (nextEmail) storage.setItem("userEmail", nextEmail);
      }
      return {
        userName: nextName,
        userEmail: nextEmail,
      };
    }),
  setAuthMode: (authMode) => set({ authMode }),
  setPermissions: (permissions) =>
    set((state) => ({
      permissions: { ...state.permissions, ...permissions },
    })),
  setSubjectId: (subjectId) => {
    if (typeof window !== "undefined") {
      const storage = sessionStorage.getItem("accessToken") ? sessionStorage : localStorage;
      storage.setItem("subjectId", subjectId);
    }
    set({ subjectId });
  },
  setConsentRecord: (consentRecord) => set({ consentRecord }),
}));
