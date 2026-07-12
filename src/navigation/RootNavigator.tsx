// src/navigation/RootNavigator.tsx
// Auth gate: renders AuthStack when unauthenticated, MainTabs when authenticated.
// Hydrates hasPin/biometricEnabled from expo-secure-store on launch (Pitfall 9) before
// deciding the AuthStack initial route (PinUnlock for returning users, Onboarding for new).
import React, { useEffect, useState } from 'react'
import { View, StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '../constants/colors'
import { useAuthStore } from '../store/authStore'
import { hasStoredPin, getBiometricEnabled } from '../services/pinService'
import { AuthStack } from './AuthStack'
import { MainTabs } from './MainTabs'

export function RootNavigator() {
  const [hydrated, setHydrated] = useState(false)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const hasPin = useAuthStore((s) => s.hasPin)

  useEffect(() => {
    async function hydrate() {
      try {
        const storedPin = await hasStoredPin()
        const biometricEnabled = await getBiometricEnabled()
        useAuthStore.getState().setHasPin(storedPin)
        useAuthStore.getState().setBiometricEnabled(biometricEnabled)
      } catch (e) {
        // Fail safe: treat as a fresh install rather than hanging forever
        // (e.g. SecureStore unavailable on Web, or no device passcode on iOS).
        useAuthStore.getState().setHasPin(false)
        useAuthStore.getState().setBiometricEnabled(false)
      } finally {
        setHydrated(true)
      }
    }
    hydrate()
  }, [])

  if (!hydrated) {
    return (
      <View style={styles.loading}>
        <Ionicons name="leaf" size={48} color={colors.primary} />
      </View>
    )
  }

  if (isAuthenticated) {
    return <MainTabs />
  }

  return <AuthStack initialRouteName={hasPin ? 'PinUnlock' : 'Onboarding'} />
}

const styles = StyleSheet.create({
  loading: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
})
