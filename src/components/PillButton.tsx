// src/components/PillButton.tsx
// Full-width sage pill CTA button used by Onboarding, Biometric Enroll, and Sanctuary.
import React from 'react'
import { TouchableOpacity, Text, StyleSheet } from 'react-native'
import { colors } from '../constants/colors'
import { fonts, fontSize, radius, spacing } from '../constants/typography'

export interface PillButtonProps {
  label: string
  onPress: () => void
  disabled?: boolean
}

export function PillButton({ label, onPress, disabled }: PillButtonProps) {
  return (
    <TouchableOpacity
      style={[styles.button, disabled && styles.buttonDisabled]}
      activeOpacity={0.85}
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
    >
      <Text style={styles.label}>{label}</Text>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  button: {
    height:           56,
    backgroundColor:  colors.primary,
    borderRadius:     radius.btn,
    alignItems:       'center',
    justifyContent:   'center',
    marginHorizontal: spacing['2xl'],
    alignSelf:        'stretch',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  label: {
    fontFamily: fonts.bodyBd,
    fontSize:   fontSize.sm,
    color:      colors.white,
  },
})
