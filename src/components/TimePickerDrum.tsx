// src/components/TimePickerDrum.tsx
// Custom snap-scroll time picker drum (HH · MM · AM/PM) — no external picker library.
import React, { useCallback, useRef } from 'react'
import { View, Text, FlatList, StyleSheet, NativeSyntheticEvent, NativeScrollEvent } from 'react-native'
import { colors } from '../constants/colors'
import { fonts, fontSize } from '../constants/typography'

export interface TimePickerDrumValue {
  hour:   number
  minute: number
  period: 'AM' | 'PM'
}

export interface TimePickerDrumProps {
  value:    TimePickerDrumValue
  onChange: (v: TimePickerDrumValue) => void
}

const ITEM_HEIGHT = 40
const VISIBLE_ROWS = 3
// Leading/trailing padding that centers the first/last item within the 3-row viewport.
// NOTE: this padding must NOT be added into getItemLayout's offset. `initialScrollIndex`
// scrolls so that getItemLayout(index).offset lands at the very top of the viewport, while
// `handleMomentumScrollEnd` below treats scroll offset as `index * ITEM_HEIGHT` (no padding
// term) — the DRUM_PADDING around the content is what makes that convention centre the
// active row. getItemLayout's offset must match that same convention or the initial
// scroll position will misalign the active item to the top instead of the centre.
const DRUM_PADDING = ITEM_HEIGHT * Math.floor(VISIBLE_ROWS / 2)

const HOURS   = Array.from({ length: 12 }, (_, i) => i + 1) // 1-12
const MINUTES = Array.from({ length: 60 }, (_, i) => i)      // 0-59
const PERIODS: Array<'AM' | 'PM'> = ['AM', 'PM']

function pad(n: number): string {
  return n.toString().padStart(2, '0')
}

interface ColumnProps<T> {
  data:          T[]
  selectedIndex: number
  renderLabel:   (item: T) => string
  onSelect:      (index: number) => void
}

function DrumColumn<T>({ data, selectedIndex, renderLabel, onSelect }: ColumnProps<T>) {
  const listRef = useRef<FlatList<T>>(null)

  const handleMomentumScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const index = Math.round(e.nativeEvent.contentOffset.y / ITEM_HEIGHT)
      const clamped = Math.max(0, Math.min(data.length - 1, index))
      onSelect(clamped)
    },
    [data.length, onSelect]
  )

  return (
    <View style={styles.columnWrapper}>
      <View pointerEvents="none" style={styles.railTop} />
      <FlatList
        ref={listRef}
        data={data}
        keyExtractor={(_, index) => `item-${index}`}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_HEIGHT}
        decelerationRate="fast"
        getItemLayout={(_, index) => ({
          length: ITEM_HEIGHT,
          offset: ITEM_HEIGHT * index,
          index,
        })}
        initialScrollIndex={selectedIndex}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        contentContainerStyle={{
          paddingVertical: DRUM_PADDING,
        }}
        style={{ height: ITEM_HEIGHT * VISIBLE_ROWS }}
        renderItem={({ item, index }) => (
          <View style={styles.item}>
            <Text style={index === selectedIndex ? styles.activeLabel : styles.adjacentLabel}>
              {renderLabel(item)}
            </Text>
          </View>
        )}
      />
      <View pointerEvents="none" style={styles.railBottom} />
    </View>
  )
}

export function TimePickerDrum({ value, onChange }: TimePickerDrumProps) {
  const hourIndex   = HOURS.indexOf(value.hour)
  const minuteIndex = MINUTES.indexOf(value.minute)
  const periodIndex = PERIODS.indexOf(value.period)

  return (
    <View style={styles.container}>
      <DrumColumn
        data={HOURS}
        selectedIndex={hourIndex < 0 ? 0 : hourIndex}
        renderLabel={(h) => pad(h)}
        onSelect={(index) => onChange({ ...value, hour: HOURS[index] })}
      />
      <Text style={styles.separator}>:</Text>
      <DrumColumn
        data={MINUTES}
        selectedIndex={minuteIndex < 0 ? 0 : minuteIndex}
        renderLabel={(m) => pad(m)}
        onSelect={(index) => onChange({ ...value, minute: MINUTES[index] })}
      />
      <DrumColumn
        data={PERIODS}
        selectedIndex={periodIndex < 0 ? 0 : periodIndex}
        renderLabel={(p) => p}
        onSelect={(index) => onChange({ ...value, period: PERIODS[index] })}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems:    'center',
    justifyContent: 'center',
  },
  columnWrapper: {
    width:    56,
    height:   ITEM_HEIGHT * VISIBLE_ROWS,
    position: 'relative',
  },
  item: {
    height:         ITEM_HEIGHT,
    alignItems:     'center',
    justifyContent: 'center',
  },
  activeLabel: {
    fontFamily: fonts.mono,
    fontSize:   fontSize['4xl'],
    color:      colors.text,
  },
  adjacentLabel: {
    fontFamily: fonts.mono,
    fontSize:   fontSize.sm,
    color:      colors.muted,
  },
  separator: {
    fontFamily:       fonts.mono,
    fontSize:         fontSize['4xl'],
    color:            colors.text,
    marginHorizontal: 2,
  },
  railTop: {
    position:        'absolute',
    top:             ITEM_HEIGHT,
    left:            0,
    right:           0,
    height:          1,
    backgroundColor: colors.surface,
  },
  railBottom: {
    position:        'absolute',
    top:             ITEM_HEIGHT * 2,
    left:            0,
    right:           0,
    height:          1,
    backgroundColor: colors.surface,
  },
})
