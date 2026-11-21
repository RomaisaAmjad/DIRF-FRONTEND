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
  consentRecord: ConsentRecordInfo | null;
  permissions: PermissionsState;
  login: (name: string, email?: string) => void;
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
  consentRecord: null,
  permissions: {
    voiceVerification: true,
    aiTraining: false,
    commercialUse: false,
  },
  login: (name: string, email?: string) =>
    set({ isLoggedIn: true, userName: name, userEmail: email ?? "" }),
  logout: () =>
    set({
      isLoggedIn: false,
      userName: "",
      userEmail: "",
      idNumber: "",
      subjectId: "",
      consentRecord: null,
      permissions: { voiceVerification: true, aiTraining: false, commercialUse: false },
    }),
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
  setSubjectId: (subjectId) => set({ subjectId }),
  setConsentRecord: (consentRecord) => set({ consentRecord }),
}));
