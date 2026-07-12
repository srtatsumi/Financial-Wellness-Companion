// src/navigation/MainTabs.tsx
// 6-item bottom tab shell: Pay, Cash, Garden (default), Growth, Stack (badge), Sanctuary (real screen).
import React from 'react'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '../constants/colors'
import { fonts, fontSize } from '../constants/typography'
import { useTransactionStore } from '../store/transactionStore'
import { TabStub } from '../screens/stubs/TabStub'
import { SanctuaryScreen } from '../screens/sanctuary/SanctuaryScreen'
import type { MainTabsParamList } from './types'

const Tab = createBottomTabNavigator<MainTabsParamList>()

function PayStub() {
  return <TabStub title="Pay" icon="send-outline" />
}

function CashStub() {
  return <TabStub title="Cash" icon="cash-outline" />
}

function GardenStub() {
  return <TabStub title="Garden" icon="leaf-outline" />
}

function GrowthStub() {
  return <TabStub title="Growth" icon="bar-chart-outline" />
}

function StackStub() {
  return <TabStub title="Stack" icon="layers-outline" />
}

export function MainTabs() {
  const stackCount = useTransactionStore((s) => s.stackCount)

  return (
    <Tab.Navigator
      initialRouteName="Garden"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopColor: colors.surface,
          borderTopWidth: 1,
        },
        tabBarLabelStyle: {
          fontFamily: fonts.bodyBd,
          fontSize: fontSize.sm,
        },
      }}
    >
      <Tab.Screen
        name="Pay"
        component={PayStub}
        options={{ tabBarIcon: ({ color }) => <Ionicons name="send-outline" size={24} color={color} /> }}
      />
      <Tab.Screen
        name="Cash"
        component={CashStub}
        options={{ tabBarIcon: ({ color }) => <Ionicons name="cash-outline" size={24} color={color} /> }}
      />
      <Tab.Screen
        name="Garden"
        component={GardenStub}
        options={{ tabBarIcon: ({ color }) => <Ionicons name="leaf-outline" size={24} color={color} /> }}
      />
      <Tab.Screen
        name="Growth"
        component={GrowthStub}
        options={{ tabBarIcon: ({ color }) => <Ionicons name="bar-chart-outline" size={24} color={color} /> }}
      />
      <Tab.Screen
        name="Stack"
        component={StackStub}
        options={{
          tabBarIcon: ({ color }) => <Ionicons name="layers-outline" size={24} color={color} />,
          tabBarBadge: stackCount > 0 ? stackCount : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.alert, color: colors.white },
        }}
      />
      <Tab.Screen
        name="Sanctuary"
        component={SanctuaryScreen}
        options={{ tabBarIcon: ({ color }) => <Ionicons name="settings-outline" size={24} color={color} /> }}
      />
    </Tab.Navigator>
  )
}
