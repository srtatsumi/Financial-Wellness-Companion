// src/components/NumericKeypad.tsx
// 3x4 numeric keypad (1-9, backspace, 0) used by PIN Setup/Confirm/Unlock screens.
import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '../constants/colors'
import { fonts, fontSize, spacing } from '../constants/typography'

export interface NumericKeypadProps {
  onKeyPress: (digit: string) => void
  onBackspace: () => void
}

const ROWS: string[][] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
]

export function NumericKeypad({ onKeyPress, onBackspace }: NumericKeypadProps) {
  return (
    <View style={styles.container}>
      {ROWS.map((row, rowIndex) => (
        <View key={rowIndex} style={styles.row}>
          {row.map((digit) => (
            <TouchableOpacity
              key={digit}
              style={styles.key}
              activeOpacity={0.7}
              onPress={() => onKeyPress(digit)}
            >
              <Text style={styles.keyText}>{digit}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ))}
      <View style={styles.row}>
        <TouchableOpacity
          style={styles.key}
          activeOpacity={0.7}
          accessibilityLabel="Delete"
          onPress={onBackspace}
        >
          <Ionicons name="backspace-outline" size={24} color={colors.muted} />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.key}
          activeOpacity={0.7}
          onPress={() => onKeyPress('0')}
        >
          <Text style={styles.keyText}>0</Text>
        </TouchableOpacity>
        <View style={styles.spacer} />
      </View>
    </View>
  )
}

const KEY_SIZE = 72

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap:        spacing.lg,
  },
  row: {
    flexDirection: 'row',
    gap:           spacing.md,
  },
  key: {
    width:          KEY_SIZE,
    height:         KEY_SIZE,
    borderRadius:   KEY_SIZE / 2,
    backgroundColor: colors.surface,
    alignItems:      'center',
    justifyContent:  'center',
  },
  keyText: {
    fontFamily: fonts.bodyBd,
    fontSize:   fontSize.lg,
    color:      colors.text,
  },
  spacer: {
    width:  KEY_SIZE,
    height: KEY_SIZE,
  },
})
