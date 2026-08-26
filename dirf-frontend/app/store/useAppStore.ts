import { create } from "zustand";

type AppState = {
  isLoggedIn: boolean;
  userName: string;
  login: (name: string) => void;
  logout: () => void;
};

export const useAppStore = create<AppState>((set) => ({
  isLoggedIn: false,
  userName: "",
  login: (name: string) => set({ isLoggedIn: true, userName: name }),
  logout: () => set({ isLoggedIn: false, userName: "" }),
}));