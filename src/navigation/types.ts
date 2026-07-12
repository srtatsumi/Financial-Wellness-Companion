// src/navigation/types.ts
// Navigation param-list contracts for the auth funnel and the main tab shell.
export type AuthStackParamList = {
  Onboarding:      undefined
  PinSetup:        undefined
  PinConfirm:      { pin: string }
  BiometricEnroll: undefined
  PinUnlock:       undefined
}

export type MainTabsParamList = {
  Pay:       undefined
  Cash:      undefined
  Garden:    undefined
  Growth:    undefined
  Stack:     undefined
  Sanctuary: undefined
}
