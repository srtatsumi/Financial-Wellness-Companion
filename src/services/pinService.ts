// src/services/pinService.ts
// Secure-store wrapper for the 6-digit PIN and the biometric-enabled flag. AUTH-09: PIN lives here only.
import * as SecureStore from 'expo-secure-store'

const PIN_KEY = 'fwc_pin'
const BIOMETRIC_KEY = 'fwc_biometric_enabled'

export async function setPin(pin: string): Promise<void> {
  await SecureStore.setItemAsync(PIN_KEY, pin)
}

export async function hasStoredPin(): Promise<boolean> {
  return (await SecureStore.getItemAsync(PIN_KEY)) !== null
}

export async function verifyPin(pin: string): Promise<boolean> {
  const stored = await SecureStore.getItemAsync(PIN_KEY)
  return stored !== null && stored === pin
}

export async function setBiometricEnabled(val: boolean): Promise<void> {
  await SecureStore.setItemAsync(BIOMETRIC_KEY, val ? '1' : '0')
}

export async function getBiometricEnabled(): Promise<boolean> {
  return (await SecureStore.getItemAsync(BIOMETRIC_KEY)) === '1'
}
