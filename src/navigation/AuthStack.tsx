// src/navigation/AuthStack.tsx
// Auth funnel stack: Onboarding -> PinSetup -> PinConfirm -> BiometricEnroll; PinUnlock for returning users.
import React from 'react'
import { createStackNavigator } from '@react-navigation/stack'
import { OnboardingScreen } from '../screens/onboarding/OnboardingScreen'
import { PinSetupScreen } from '../screens/auth/PinSetupScreen'
import { PinConfirmScreen } from '../screens/auth/PinConfirmScreen'
import { BiometricEnrollScreen } from '../screens/auth/BiometricEnrollScreen'
import { PinUnlockScreen } from '../screens/auth/PinUnlockScreen'
import type { AuthStackParamList } from './types'

const Stack = createStackNavigator<AuthStackParamList>()

export interface AuthStackProps {
  initialRouteName: keyof AuthStackParamList
}

export function AuthStack({ initialRouteName }: AuthStackProps) {
  return (
    <Stack.Navigator
      initialRouteName={initialRouteName}
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name="Onboarding" component={OnboardingScreen} options={{ gestureEnabled: false }} />
      <Stack.Screen name="PinSetup" component={PinSetupScreen} />
      <Stack.Screen name="PinConfirm" component={PinConfirmScreen} options={{ gestureEnabled: false }} />
      <Stack.Screen name="BiometricEnroll" component={BiometricEnrollScreen} options={{ gestureEnabled: false }} />
      <Stack.Screen name="PinUnlock" component={PinUnlockScreen} options={{ gestureEnabled: false }} />
    </Stack.Navigator>
  )
}
