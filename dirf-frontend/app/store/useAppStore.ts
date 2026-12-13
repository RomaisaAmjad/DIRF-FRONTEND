import { create } from "zustand";
import type { UserRole } from "../lib/authResponse";

export type PermissionsState = {
  voiceVerification: boolean;
  aiTraining: boolean;
  commercialUse: boolean;
};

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
};

type AppState = {
  userName: string;
  userEmail: string;
  userRole: UserRole;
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
  ) => void;
  logout: () => void;
  setUserData: (data: { name?: string; email?: string }) => void;
  setPermissions: (permissions: Partial<PermissionsState>) => void;
  setSubjectId: (subjectId: string) => void;
  setConsentRecord: (record: ConsentRecordInfo | null) => void;
};

export const useAppStore = create<AppState>((set) => ({
  userName: "Alex Morgan",
  userEmail: "alex.morgan@company.com",
  userRole: "identity_subject",
  subjectId: "",
  token: null,
  consentRecord: null,
  permissions: {
    voiceVerification: false,
    aiTraining: false,
    commercialUse: false,
  },
  login: (name: string, email?: string, token?: string, subjectId?: string, rememberMe = true, role = "identity_subject") => {
    set({
      userName: name,
      userEmail: email ?? "",
      userRole: role,
      token: token || null,
      subjectId: subjectId || "",
      consentRecord: null,
      permissions: { voiceVerification: false, aiTraining: false, commercialUse: false },
    });
    if (typeof window !== "undefined") {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("subjectId");
      localStorage.removeItem("userRole");
      sessionStorage.removeItem("accessToken");
      sessionStorage.removeItem("subjectId");
      sessionStorage.removeItem("userRole");
      const storage = rememberMe ? localStorage : sessionStorage;
      if (token) storage.setItem("accessToken", token);
      if (subjectId) storage.setItem("subjectId", subjectId);
      storage.setItem("userRole", role);
    }
  },
  logout: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("subjectId");
      localStorage.removeItem("userRole");
      sessionStorage.removeItem("accessToken");
      sessionStorage.removeItem("subjectId");
      sessionStorage.removeItem("userRole");
    }
    set({
      userName: "",
      userEmail: "",
      userRole: "identity_subject",
      subjectId: "",
      token: null,
      consentRecord: null,
      permissions: { voiceVerification: false, aiTraining: false, commercialUse: false },
    });
  },
  setUserData: (data) =>
    set((state) => ({
      userName: data.name ?? state.userName,
      userEmail: data.email ?? state.userEmail,
    })),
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
