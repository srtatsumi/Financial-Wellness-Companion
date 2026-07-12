// src/screens/auth/PinSetupScreen.tsx
// First-launch PIN entry — collects a 6-digit PIN and auto-advances to PinConfirm.
import React, { useState } from 'react'
import { View, Text, StyleSheet } from 'react-native'
import type { StackScreenProps } from '@react-navigation/stack'
import { colors } from '../../constants/colors'
import { fonts, fontSize, spacing } from '../../constants/typography'
import { PinDots } from '../../components/PinDots'
import { NumericKeypad } from '../../components/NumericKeypad'
import type { AuthStackParamList } from '../../navigation/types'

type Props = StackScreenProps<AuthStackParamList, 'PinSetup'>

export function PinSetupScreen({ navigation }: Props) {
  const [pin, setPin] = useState('')

  function handleKeyPress(digit: string) {
    if (pin.length >= 6) return
    const next = pin + digit
    setPin(next)
    if (next.length === 6) {
      navigation.navigate('PinConfirm', { pin: next })
      setPin('')
    }
  }

  function handleBackspace() {
    setPin((prev) => prev.slice(0, -1))
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Set your garden key</Text>
      <Text style={styles.subtitle}>Used to protect your data locally</Text>
      <View style={styles.dotsWrap}>
        <PinDots filledCount={pin.length} />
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
    justifyContent:    'center',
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
  },
})
