// src/screens/auth/PinConfirmScreen.tsx
// Confirm-step PIN entry — verifies the PIN matches, persists via pinService, then routes onward.
import React, { useState } from 'react'
import { View, Text, StyleSheet } from 'react-native'
import type { StackScreenProps } from '@react-navigation/stack'
import { colors } from '../../constants/colors'
import { fonts, fontSize, spacing } from '../../constants/typography'
import { PinDots } from '../../components/PinDots'
import { NumericKeypad } from '../../components/NumericKeypad'
import { setPin } from '../../services/pinService'
import { isBiometricAvailable } from '../../services/biometricService'
import { useAuthStore } from '../../store/authStore'
import type { AuthStackParamList } from '../../navigation/types'

type Props = StackScreenProps<AuthStackParamList, 'PinConfirm'>

export function PinConfirmScreen({ navigation, route }: Props) {
  const [confirmPin, setConfirmPin] = useState('')
  const [mismatch, setMismatch] = useState(false)
  const [setupError, setSetupError] = useState(false)

  function handleKeyPress(digit: string) {
    if (confirmPin.length >= 6) return
    const next = confirmPin + digit
    setConfirmPin(next)
    if (next.length === 6) {
      void handleComplete(next)
    }
  }

  function handleBackspace() {
    setConfirmPin((prev) => prev.slice(0, -1))
  }

  async function handleComplete(candidate: string) {
    if (candidate === route.params.pin) {
      try {
        setSetupError(false)
        await setPin(route.params.pin)
        useAuthStore.getState().setHasPin(true)

        const available = await isBiometricAvailable()
        if (available) {
          navigation.navigate('BiometricEnroll')
        } else {
          useAuthStore.getState().setAuthenticated(true)
        }
      } catch (e) {
        // SecureStore failed to persist the PIN — surface an inline error and let the
        // user retry rather than leaving the keypad silently unresponsive.
        setSetupError(true)
        setConfirmPin('')
      }
    } else {
      setMismatch(true)
      setConfirmPin('')
      setTimeout(() => setMismatch(false), 300)
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Confirm your key</Text>
      <Text style={styles.subtitle}>Enter the same 6-digit PIN</Text>
      <View style={styles.dotsWrap}>
        <PinDots filledCount={confirmPin.length} error={mismatch || setupError} />
        {mismatch && (
          <Text style={styles.errorText}>{"PINs don't match. Try again."}</Text>
        )}
        {setupError && (
          <Text style={styles.errorText}>Couldn&apos;t save your PIN. Please try again.</Text>
        )}
      </View>
      <NumericKeypad onKeyPress={handleKeyPress} onBackspace={handleBackspace} />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex:              1,
    backgroundColor:   colors.bg,
    alignItems:        'center',
    paddingTop:        spacing['3xl'],
    paddingHorizontal: spacing.lg,
  },
  heading: {
    fontFamily: fonts.display,
    fontSize:   fontSize['3xl'],
    color:      colors.text,
    textAlign:  'center',
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize:   fontSize.lg,
    color:      colors.muted,
    textAlign:  'center',
    marginTop:  spacing.sm,
  },
  dotsWrap: {
    marginTop:    spacing['3xl'],
    marginBottom: spacing['3xl'],
    alignItems:   'center',
  },
  errorText: {
    fontFamily: fonts.bodyBd,
    fontSize:   fontSize.sm,
    color:      colors.alert,
    marginTop:  spacing.md,
  },
})
