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
const MAX_ATTEMPTS_BEFORE_LOCKOUT = 5
const LOCKOUT_MS = 30000

export function PinUnlockScreen() {
  const insets = useSafeAreaInsets()
  const [pin, setPin] = useState('')
  const [wrongPin, setWrongPin] = useState(false)
  const [failedAttempts, setFailedAttempts] = useState(0)
  const [lockedUntil, setLockedUntil] = useState<number | null>(null)
  const [lockoutSecondsLeft, setLockoutSecondsLeft] = useState(0)
  const errorTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lockoutInterval = useRef<ReturnType<typeof setInterval> | null>(null)
  const isLockedOut = lockedUntil !== null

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
      if (lockoutInterval.current) clearInterval(lockoutInterval.current)
    }
  }, [])

  // Cool-down countdown: ticks every second while locked out, then clears the
  // lockout and resets the failed-attempt counter once time has elapsed.
  useEffect(() => {
    if (lockedUntil === null) return

    function tick() {
      const remainingMs = lockedUntil! - Date.now()
      if (remainingMs <= 0) {
        setLockedUntil(null)
        setLockoutSecondsLeft(0)
        setFailedAttempts(0)
        if (lockoutInterval.current) {
          clearInterval(lockoutInterval.current)
          lockoutInterval.current = null
        }
      } else {
        setLockoutSecondsLeft(Math.ceil(remainingMs / 1000))
      }
    }

    tick()
    lockoutInterval.current = setInterval(tick, 1000)
    return () => {
      if (lockoutInterval.current) clearInterval(lockoutInterval.current)
    }
  }, [lockedUntil])

  function registerFailedAttempt() {
    setWrongPin(true)
    setPin('')
    errorTimer.current = setTimeout(() => {
      setWrongPin(false)
    }, ERROR_CLEAR_MS)

    setFailedAttempts((prev) => {
      const next = prev + 1
      if (next >= MAX_ATTEMPTS_BEFORE_LOCKOUT) {
        setLockedUntil(Date.now() + LOCKOUT_MS)
        return 0
      }
      return next
    })
  }

  function clearError() {
    if (errorTimer.current) {
      clearTimeout(errorTimer.current)
      errorTimer.current = null
    }
    setWrongPin(false)
  }

  async function handleKeyPress(digit: string) {
    if (isLockedOut) return
    if (wrongPin) clearError()
    if (pin.length >= PIN_LENGTH) return

    const next = pin + digit
    setPin(next)

    if (next.length === PIN_LENGTH) {
      try {
        const ok = await verifyPin(next)
        if (ok) {
          setFailedAttempts(0)
          useAuthStore.getState().setAuthenticated(true)
        } else {
          registerFailedAttempt()
        }
      } catch (e) {
        // SecureStore failed to read the PIN — fail toward the same "wrong PIN" UX
        // rather than leaving the keypad silently unresponsive.
        registerFailedAttempt()
      }
    }
  }

  function handleBackspace() {
    if (isLockedOut) return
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
      <PinDots filledCount={pin.length} error={wrongPin || isLockedOut} />
      {wrongPin && !isLockedOut && <Text style={styles.error}>Incorrect PIN — try again.</Text>}
      {isLockedOut && (
        <Text style={styles.error}>Too many attempts. Try again in {lockoutSecondsLeft}s.</Text>
      )}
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
