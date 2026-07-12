// App.tsx
// Root component. Gates the app behind initDatabase() + font loading.

import 'react-native-gesture-handler'  // MUST be first import for gesture handler on Android
import React from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { Ionicons } from '@expo/vector-icons'

import { useAppBootstrap } from './src/hooks/useAppBootstrap'
import { colors } from './src/constants/colors'
import { fonts, fontSize } from './src/constants/typography'

export default function App() {
  const { dbReady, fontsReady, error } = useAppBootstrap()

  const ready = dbReady && fontsReady

  if (error) {
    // Minimal error view — will be replaced in Phase 8 with a proper crash screen
    return (
      <View style={styles.loading}>
        <Text style={{ color: colors.alert }}>Failed to start: {error.message}</Text>
      </View>
    )
  }

  if (!ready) {
    // Leaf-centered loading view per UI-SPEC RootNavigator section.
    // No spinner, no progress bar. Fonts may not be ready — do NOT use custom fontFamily here.
    return (
      <View style={styles.loading}>
        <Ionicons name="leaf" size={48} color={colors.primary} />
      </View>
    )
  }

  // TODO(plan-02/03): Replace with <RootNavigator /> once navigation shell exists.
  // This placeholder is ONLY for plan 01 verification — it proves bootstrap works.
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <View style={styles.placeholder}>
          <Ionicons name="leaf" size={48} color={colors.primary} />
          <Text style={styles.appName}>Financial Wellness Companion</Text>
          <Text style={styles.tagline}>Bootstrap OK — navigation shell pending</Text>
        </View>
        <StatusBar style="dark" />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}

const styles = StyleSheet.create({
  root:        { flex: 1 },
  loading:     { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  placeholder: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', gap: 16 },
  appName:     { fontFamily: fonts.display, fontSize: fontSize['3xl'], color: colors.text },
  tagline:     { fontFamily: fonts.body, fontSize: fontSize.lg, color: colors.muted },
})
