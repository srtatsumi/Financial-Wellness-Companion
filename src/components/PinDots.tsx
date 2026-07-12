// src/components/PinDots.tsx
// 6-dot PIN progress display with a reanimated shake on error.
import React, { useEffect } from 'react'
import { View, StyleSheet } from 'react-native'
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
} from 'react-native-reanimated'
import { colors } from '../constants/colors'
import { spacing } from '../constants/typography'

const DOT_COUNT = 6
const DOT_SIZE = 14
const SHAKE_AMPLITUDE = 6

export interface PinDotsProps {
  filledCount: number
  error?: boolean
}

export function PinDots({ filledCount, error }: PinDotsProps) {
  const offset = useSharedValue(0)

  useEffect(() => {
    if (error) {
      offset.value = withSequence(
        withTiming(-SHAKE_AMPLITUDE, { duration: 50 }),
        withTiming(SHAKE_AMPLITUDE, { duration: 50 }),
        withTiming(-SHAKE_AMPLITUDE, { duration: 50 }),
        withTiming(SHAKE_AMPLITUDE, { duration: 50 }),
        withTiming(-SHAKE_AMPLITUDE, { duration: 50 }),
        withTiming(0, { duration: 50 })
      )
    }
  }, [error, offset])

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.value }],
  }))

  return (
    <Animated.View style={[styles.row, animatedStyle]}>
      {Array.from({ length: DOT_COUNT }).map((_, index) => (
        <View
          key={index}
          style={[
            styles.dot,
            index < filledCount ? styles.dotFilled : styles.dotEmpty,
          ]}
        />
      ))}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection:  'row',
    justifyContent: 'center',
    alignItems:     'center',
    gap:            spacing.md,
  },
  dot: {
    width:        DOT_SIZE,
    height:       DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
  },
  dotEmpty: {
    borderWidth:     2,
    borderColor:     colors.muted,
    backgroundColor: colors.surface,
  },
  dotFilled: {
    backgroundColor: colors.primary,
  },
})
