// src/screens/sanctuary/SanctuaryScreen.tsx
// Minimal Sanctuary stub (D-01): calm header plus a single functional Log Out
// button wired to authStore.logout(). Full Sanctuary settings are Phase 7.
import React from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { colors } from '../../constants/colors'
import { fonts, fontSize, spacing } from '../../constants/typography'
import { PillButton } from '../../components/PillButton'
import { useAuthStore } from '../../store/authStore'

export function SanctuaryScreen() {
  function handleLogout() {
    useAuthStore.getState().logout()
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Sanctuary</Text>
        <Text style={styles.subtitle}>Settings coming soon</Text>
      </View>
      <View style={styles.footer}>
        <PillButton label="Log Out" onPress={handleLogout} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex:            1,
    backgroundColor: colors.bg,
    justifyContent:  'space-between',
  },
  header: {
    alignItems: 'center',
    marginTop:  spacing['3xl'],
  },
  title: {
    fontFamily: fonts.display,
    fontSize:   fontSize['3xl'],
    color:      colors.text,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize:   fontSize.lg,
    color:      colors.muted,
    marginTop:  spacing.xs,
  },
  footer: {
    marginBottom: spacing['3xl'],
  },
})
