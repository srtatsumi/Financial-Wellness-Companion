// src/store/authStore.ts
import { create } from 'zustand'

interface AuthStore {
  isAuthenticated:  boolean
  hasPin:           boolean
  biometricEnabled: boolean
  setAuthenticated:    (val: boolean) => void
  setHasPin:           (val: boolean) => void
  setBiometricEnabled: (val: boolean) => void
  /** Clears session — PIN required on next open. Does NOT delete the PIN. */
  logout: () => void
}

export const useAuthStore = create<AuthStore>((set) => ({
  isAuthenticated:  false,
  hasPin:           false,
  biometricEnabled: false,

  setAuthenticated:    (val) => set({ isAuthenticated: val }),
  setHasPin:           (val) => set({ hasPin: val }),
  setBiometricEnabled: (val) => set({ biometricEnabled: val }),

  logout: () => set({ isAuthenticated: false }),
}))
