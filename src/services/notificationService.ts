// src/services/notificationService.ts
// expo-notifications permission request — called from Onboarding Slide 3 CTA (Phase 1 scope: request only).
import * as Notifications from 'expo-notifications'

export async function requestNotificationPermission(): Promise<boolean> {
  const existing = await Notifications.getPermissionsAsync()
  if (existing.granted) return true
  const req = await Notifications.requestPermissionsAsync()
  return req.granted
}
