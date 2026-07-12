// src/hooks/useAppBootstrap.ts
// Bootstrap hook — runs DB init and font loading in parallel, returns readiness flags.

import { useEffect, useState } from 'react'
import { useFonts } from 'expo-font'
import { PlayfairDisplay_600SemiBold } from '@expo-google-fonts/playfair-display'
import { Nunito_400Regular, Nunito_700Bold } from '@expo-google-fonts/nunito'
import { SpaceMono_400Regular } from '@expo-google-fonts/space-mono'
import { initDatabase } from '../db/database'

export interface BootstrapState {
  dbReady:    boolean
  fontsReady: boolean
  error:      Error | null
}

export function useAppBootstrap(): BootstrapState {
  const [dbReady, setDbReady] = useState(false)
  const [error, setError]     = useState<Error | null>(null)

  const [fontsReady] = useFonts({
    PlayfairDisplay_600SemiBold,
    Nunito_400Regular,
    Nunito_700Bold,
    SpaceMono_400Regular,
  })

  useEffect(() => {
    let cancelled = false
    initDatabase()
      .then(() => { if (!cancelled) setDbReady(true) })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e : new Error(String(e)))
      })
    return () => { cancelled = true }
  }, [])

  return { dbReady, fontsReady, error }
}
