import { create } from "zustand";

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
  isLoggedIn: boolean;
  userName: string;
  userEmail: string;
  idNumber: string;
  subjectId: string;
  token: string | null;
  consentRecord: ConsentRecordInfo | null;
  permissions: PermissionsState;
  login: (name: string, email?: string, token?: string, subjectId?: string) => void;
  logout: () => void;
  setUserData: (data: { name?: string; email?: string; idNumber?: string }) => void;
  setPermissions: (permissions: Partial<PermissionsState>) => void;
  setSubjectId: (subjectId: string) => void;
  setConsentRecord: (record: ConsentRecordInfo | null) => void;
};

export const useAppStore = create<AppState>((set) => ({
  isLoggedIn: false,
  userName: "Alex Morgan",
  userEmail: "alex.morgan@company.com",
  idNumber: "",
  subjectId: "",
  token: null,
  consentRecord: null,
  permissions: {
    voiceVerification: false,
    aiTraining: false,
    commercialUse: false,
  },
  login: (name: string, email?: string, token?: string, subjectId?: string) => {
    set({
      isLoggedIn: true,
      userName: name,
      userEmail: email ?? "",
      token: token || null,
      subjectId: subjectId || "",
      consentRecord: null,
      permissions: { voiceVerification: false, aiTraining: false, commercialUse: false },
    });
    if (typeof window !== "undefined") {
      if (token) localStorage.setItem("accessToken", token);
      if (subjectId) localStorage.setItem("subjectId", subjectId);
      else localStorage.removeItem("subjectId");
    }
  },
  logout: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("subjectId");
    }
    set({
      isLoggedIn: false,
      userName: "",
      userEmail: "",
      idNumber: "",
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
      idNumber: data.idNumber ?? state.idNumber,
    })),
  setPermissions: (permissions) =>
    set((state) => ({
      permissions: { ...state.permissions, ...permissions },
    })),
  setSubjectId: (subjectId) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("subjectId", subjectId);
    }
    set({ subjectId });
  },
  setConsentRecord: (consentRecord) => set({ consentRecord }),
}));
