import { create } from "zustand";

export type PermissionsState = {
  voiceVerification: boolean;
  aiTraining: boolean;
  commercialUse: boolean;
};

type AppState = {
  isLoggedIn: boolean;
  userName: string;
  userEmail: string;
  idNumber: string;
  permissions: PermissionsState;
  login: (name: string, email?: string) => void;
  logout: () => void;
  setUserData: (data: { name?: string; email?: string; idNumber?: string }) => void;
  setPermissions: (permissions: Partial<PermissionsState>) => void;
};

export const useAppStore = create<AppState>((set) => ({
  isLoggedIn: false,
  userName: "",
  userEmail: "",
  idNumber: "",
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
}));