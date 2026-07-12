// src/screens/auth/PinUnlockScreen.tsx
// Every-subsequent-launch unlock screen: auto biometric prompt (gated D-03) + 6-digit PIN fallback.
import React, { useEffect, useRef, useState } from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors } from '../../constants/colors'
import { fonts, fontSize, spacing } from '../../constants/typography'
import { PinDots } from '../../components/PinDots'
import { NumericKeypad } from '../../components/NumericKeypad'
import { isBiometricAvailable, authenticate } from '../../services/biometricService'
import { verifyPin, getBiometricEnabled } from '../../services/pinService'
import { useAuthStore } from '../../store/authStore'

const PIN_LENGTH = 6
const ERROR_CLEAR_MS = 1500

export function PinUnlockScreen() {
  const insets = useSafeAreaInsets()
  const [pin, setPin] = useState('')
  const [wrongPin, setWrongPin] = useState(false)
  const errorTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    async function attemptBiometric() {
      try {
        const available = await isBiometricAvailable()
        const enabled = await getBiometricEnabled()
        if (available && enabled) {
          const ok = await authenticate('Unlock Financial Wellness Companion')
          if (ok) {
            useAuthStore.getState().setAuthenticated(true)
          }
          // if not ok: do nothing — user falls back to PIN (AUTH-06)
        }
        // if !available or !enabled: render PIN-only, do NOT call authenticate() (D-03)
      } catch {
        // Biometric check/prompt failed — silently fall back to PIN entry.
      }
    }
    attemptBiometric()
  }, [])

  useEffect(() => {
    return () => {
      if (errorTimer.current) clearTimeout(errorTimer.current)
    }
  }, [])

  function clearError() {
    if (errorTimer.current) {
      clearTimeout(errorTimer.current)
      errorTimer.current = null
    }
    setWrongPin(false)
  }

  async function handleKeyPress(digit: string) {
    if (wrongPin) clearError()
    if (pin.length >= PIN_LENGTH) return

    const next = pin + digit
    setPin(next)

    if (next.length === PIN_LENGTH) {
      try {
        const ok = await verifyPin(next)
        if (ok) {
          useAuthStore.getState().setAuthenticated(true)
        } else {
          setWrongPin(true)
          setPin('')
          errorTimer.current = setTimeout(() => {
            setWrongPin(false)
          }, ERROR_CLEAR_MS)
        }
      } catch (e) {
        // SecureStore failed to read the PIN — fail toward the same "wrong PIN" UX
        // rather than leaving the keypad silently unresponsive.
        setWrongPin(true)
        setPin('')
        errorTimer.current = setTimeout(() => {
          setWrongPin(false)
        }, ERROR_CLEAR_MS)
      }
    }
  }

  function handleBackspace() {
    if (wrongPin) clearError()
    setPin((prev) => prev.slice(0, -1))
  }

  return (
    <View style={styles.container}>
      <Ionicons
        name="leaf"
        size={48}
        color={colors.primary}
        style={[styles.logo, { marginTop: insets.top }]}
      />
      <Text style={styles.heading}>Welcome back</Text>
      <PinDots filledCount={pin.length} error={wrongPin} />
      {wrongPin && <Text style={styles.error}>Incorrect PIN — try again.</Text>}
      <View style={styles.keypadWrap}>
        <NumericKeypad onKeyPress={handleKeyPress} onBackspace={handleBackspace} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex:            1,
    backgroundColor: colors.bg,
    alignItems:      'center',
    paddingHorizontal: spacing.lg,
  },
  logo: {
    marginBottom: spacing.lg,
  },
  heading: {
    fontFamily:   fonts.display,
    fontSize:     fontSize['3xl'],
    color:        colors.text,
    textAlign:    'center',
    marginBottom: spacing['2xl'],
  },
  error: {
    fontFamily:   fonts.bodyBd,
    fontSize:     fontSize.sm,
    color:        colors.alert,
    marginTop:    spacing.sm,
  },
  keypadWrap: {
    marginTop: spacing['3xl'],
  },
})
