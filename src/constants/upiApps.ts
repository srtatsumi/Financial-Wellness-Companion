// src/constants/upiApps.ts
export const upiApps = [
  { id: 'googlepay',  label: 'GPay',        color: '#4285F4', pkg: 'com.google.android.apps.nbu.paisa.user' },
  { id: 'phonepe',    label: 'PhonePe',     color: '#6739B7', pkg: 'com.phonepe.app' },
  { id: 'paytm',      label: 'Paytm',       color: '#00BAF2', pkg: 'net.one97.paytm' },
  { id: 'bhim',       label: 'BHIM',        color: '#00A651', pkg: 'in.org.npci.upiapp' },
  { id: 'amazonpay',  label: 'Amazon Pay',  color: '#FF9900', pkg: 'in.amazon.mShop.android.shopping' },
  { id: 'whatsapp',   label: 'WhatsApp',    color: '#25D366', pkg: 'com.whatsapp' },
] as const

export type UpiAppId = typeof upiApps[number]['id']
