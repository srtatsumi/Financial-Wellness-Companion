// src/screens/onboarding/OnboardingScreen.tsx
// 3-slide onboarding carousel (Welcome, Privacy, Reminders) shown to first-time users before PIN setup.
import React, { useRef, useState } from 'react'
import { View, Text, FlatList, StyleSheet, useWindowDimensions, NativeSyntheticEvent, NativeScrollEvent } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import type { StackScreenProps } from '@react-navigation/stack'
import { colors } from '../../constants/colors'
import { fonts, fontSize, spacing } from '../../constants/typography'
import { PillButton } from '../../components/PillButton'
import type { AuthStackParamList } from '../../navigation/types'

type Props = StackScreenProps<AuthStackParamList, 'Onboarding'>

const SLIDE_COUNT = 3

export function OnboardingScreen({ navigation }: Props) {
  const { width } = useWindowDimensions()
  const listRef = useRef<FlatList>(null)
  const [activeIndex, setActiveIndex] = useState(0)

  function goToSlide(index: number) {
    listRef.current?.scrollToIndex({ index, animated: true })
    setActiveIndex(index)
  }

  function handleMomentumScrollEnd(e: NativeSyntheticEvent<NativeScrollEvent>) {
    const index = Math.round(e.nativeEvent.contentOffset.x / width)
    setActiveIndex(index)
  }

  const slides = [
    <View key="slide-1" style={[styles.slide, { width }]}>
      <View style={styles.focalCircle}>
        <Ionicons name="leaf" size={56} color={colors.primary} />
      </View>
      <Text style={styles.appName}>Financial Wellness Companion</Text>
      <Text style={styles.tagline}>Your calm space for every rupee.</Text>
      <PillButton label="Get Started" onPress={() => goToSlide(1)} />
      <Text style={styles.footer}>No account needed · All data stays on your phone.</Text>
    </View>,
    <View key="slide-2" style={[styles.slide, { width }]}>
      <View style={styles.focalCircle}>
        <Ionicons name="shield-checkmark" size={56} color={colors.primary} />
      </View>
      <Text style={styles.heading}>Your money, your phone.</Text>
      <View style={styles.bulletList}>
        <View style={styles.bulletRow}>
          <Ionicons name="checkmark" size={16} color={colors.muted} style={styles.bulletIcon} />
          <Text style={styles.bulletText}>No SMS access ever</Text>
        </View>
        <View style={styles.bulletRow}>
          <Ionicons name="checkmark" size={16} color={colors.muted} style={styles.bulletIcon} />
          <Text style={styles.bulletText}>No cloud, no login</Text>
        </View>
        <View style={styles.bulletRow}>
          <Ionicons name="checkmark" size={16} color={colors.muted} style={styles.bulletIcon} />
          <Text style={styles.bulletText}>Export your data anytime</Text>
        </View>
      </View>
      <PillButton label="Sounds good →" onPress={() => goToSlide(2)} />
    </View>,
    <View key="slide-3" style={[styles.slide, { width }]}>
      <Text style={styles.heading}>Slide 3 placeholder</Text>
    </View>,
  ]

  return (
    <View style={styles.container}>
      <FlatList
        ref={listRef}
        data={slides}
        renderItem={({ item }) => item}
        keyExtractor={(_, index) => `slide-${index}`}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleMomentumScrollEnd}
      />
      <View style={styles.dotsRow}>
        {Array.from({ length: SLIDE_COUNT }).map((_, index) => (
          <View
            key={`dot-${index}`}
            style={[styles.dot, index === activeIndex ? styles.dotActive : styles.dotInactive]}
          />
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex:            1,
    backgroundColor: colors.bg,
  },
  slide: {
    flex:           1,
    alignItems:     'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  focalCircle: {
    width:            120,
    height:           120,
    borderRadius:     60,
    backgroundColor:  colors.surface,
    alignItems:       'center',
    justifyContent:   'center',
    marginBottom:     spacing['2xl'],
  },
  appName: {
    fontFamily:   fonts.display,
    fontSize:     fontSize['3xl'],
    color:        colors.text,
    textAlign:    'center',
    marginBottom: spacing.sm,
  },
  tagline: {
    fontFamily:   fonts.body,
    fontSize:     fontSize.lg,
    color:        colors.muted,
    textAlign:    'center',
    marginBottom: spacing['3xl'],
  },
  heading: {
    fontFamily:   fonts.display,
    fontSize:     fontSize['3xl'],
    color:        colors.text,
    textAlign:    'center',
    marginBottom: spacing['2xl'],
  },
  bulletList: {
    alignSelf:    'stretch',
    marginBottom: spacing['3xl'],
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems:    'center',
    marginBottom:  spacing.sm,
  },
  bulletIcon: {
    marginRight: spacing.sm,
  },
  bulletText: {
    fontFamily: fonts.body,
    fontSize:   fontSize.lg,
    color:      colors.text,
  },
  footer: {
    fontFamily: fonts.body,
    fontSize:   fontSize.sm,
    color:      colors.muted,
    textAlign:  'center',
    marginTop:  spacing.xl,
  },
  dotsRow: {
    flexDirection:  'row',
    justifyContent: 'center',
    alignItems:     'center',
    paddingBottom:  spacing['2xl'],
  },
  dot: {
    width:        8,
    height:       8,
    borderRadius: 4,
    marginHorizontal: spacing.xs / 2,
  },
  dotActive: {
    backgroundColor: colors.primary,
  },
  dotInactive: {
    backgroundColor: colors.surface,
  },
})
