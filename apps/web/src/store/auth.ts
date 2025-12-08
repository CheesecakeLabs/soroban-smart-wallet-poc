import { create } from "zustand";
import { persist } from "zustand/middleware";

interface AuthState {
  walletAddress: string | null;
  email: string | null;
  isAuthenticated: boolean;
  setAuth: (walletAddress: string, email: string) => void;
  signOut: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      walletAddress: null,
      email: null,
      isAuthenticated: false,
      setAuth: (walletAddress: string, email: string) =>
        set({ walletAddress, email, isAuthenticated: true }),
      signOut: () =>
        set({ walletAddress: null, email: null, isAuthenticated: false }),
    }),
    {
      name: "auth-storage",
    }
  )
);
