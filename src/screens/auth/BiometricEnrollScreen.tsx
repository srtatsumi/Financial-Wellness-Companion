// src/screens/auth/BiometricEnrollScreen.tsx
// Post-PIN biometric opt-in: Enable (fires OS prompt, persists flag) or Skip (persists disabled).
import React from 'react'
import { View, Text, Pressable, StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '../../constants/colors'
import { fonts, fontSize, spacing } from '../../constants/typography'
import { PillButton } from '../../components/PillButton'
import { authenticate } from '../../services/biometricService'
import { setBiometricEnabled } from '../../services/pinService'
import { useAuthStore } from '../../store/authStore'

export function BiometricEnrollScreen() {
  async function handleEnable() {
    try {
      const ok = await authenticate('Enable biometric unlock')
      if (ok) {
        await setBiometricEnabled(true)
        useAuthStore.getState().setBiometricEnabled(true)
        useAuthStore.getState().setAuthenticated(true)
      }
      // if not ok: remain on screen — user can retry or Skip
    } catch {
      // Biometric prompt or persistence failed — remain on screen, user can retry or Skip.
    }
  }

  async function handleSkip() {
    try {
      await setBiometricEnabled(false)
      useAuthStore.getState().setBiometricEnabled(false)
    } catch {
      // Non-fatal — proceed even if persisting the disabled flag failed.
    }
    useAuthStore.getState().setAuthenticated(true)
  }

  return (
    <View style={styles.container}>
      <Ionicons name="finger-print" size={64} color={colors.primary} />
      <Text style={styles.heading}>Unlock faster</Text>
      <Text style={styles.subtitle}>Use Face ID or fingerprint instead of your PIN</Text>
      <View style={styles.ctaGroup}>
        <PillButton label="Enable biometrics" onPress={handleEnable} />
        <Pressable onPress={handleSkip}>
          <Text style={styles.skip}>Skip for now</Text>
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex:            1,
    backgroundColor: colors.bg,
    alignItems:      'center',
    justifyContent:  'center',
    paddingHorizontal: spacing.lg,
    gap:             spacing.lg,
  },
  heading: {
    fontFamily: fonts.display,
    fontSize:   fontSize['3xl'],
    color:      colors.text,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize:   fontSize.lg,
    color:      colors.muted,
    textAlign:  'center',
  },
  ctaGroup: {
    width: '100%',
    marginTop: spacing['2xl'],
    gap:  spacing.lg,
  },
  skip: {
    fontFamily: fonts.body,
    fontSize:   fontSize.lg,
    color:      colors.muted,
    textAlign:  'center',
  },
})
