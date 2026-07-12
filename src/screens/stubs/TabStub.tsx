// src/screens/stubs/TabStub.tsx
// Reusable calm placeholder body for the five non-Sanctuary Phase 1 tabs.
import React from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '../../constants/colors'
import { fonts, fontSize, spacing } from '../../constants/typography'

export interface TabStubProps {
  title: string
  icon: keyof typeof Ionicons.glyphMap
}

export function TabStub({ title, icon }: TabStubProps) {
  return (
    <View style={styles.container}>
      <Ionicons name={icon} size={48} color={colors.muted} />
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>Coming soon</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex:            1,
    backgroundColor: colors.bg,
    alignItems:      'center',
    justifyContent:  'center',
  },
  title: {
    fontFamily: fonts.display,
    fontSize:   fontSize['3xl'],
    color:      colors.text,
    marginTop:  spacing.lg,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize:   fontSize.lg,
    color:      colors.muted,
    marginTop:  spacing.xs,
  },
})
