// src/constants/typography.ts
export const fonts = {
  display: 'PlayfairDisplay_600SemiBold', // headings, amounts
  body:    'Nunito_400Regular',           // body copy, labels
  bodyMd:  'Nunito_500Medium',
  bodySm:  'Nunito_600SemiBold',
  bodyBd:  'Nunito_700Bold',              // buttons
  mono:    'SpaceMono_400Regular',        // amounts, UPI IDs, dates, ref IDs
}

export const fontSize = {
  xs:    11,
  sm:    12,
  base:  14,
  md:    15,
  lg:    16,
  xl:    18,
  '2xl': 22,
  '3xl': 28,
  '4xl': 32,
  '5xl': 40,
  '6xl': 48,
  '7xl': 52,
}

export const spacing = {
  xs:    4,
  sm:    8,
  md:    12,
  lg:    16,
  xl:    20,
  '2xl': 24,
  '3xl': 32,
}

export const radius = {
  sm:   8,
  md:   13,
  lg:   20,
  xl:   22,
  card: 24,
  btn:  100,
}

export const shadow = {
  card: {
    shadowColor:   '#6B9080',
    shadowOffset:  { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius:  16,
    elevation:     6,
  },
}
