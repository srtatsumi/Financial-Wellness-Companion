// src/constants/categories.ts
export const categories = [
  { id: 'food',      label: 'Food & Dining', icon: 'restaurant', color: '#E07A5F' },
  { id: 'transport', label: 'Transport',      icon: 'car',        color: '#6B9080' },
  { id: 'bills',     label: 'Bills',          icon: 'flash',      color: '#829FA1' },
  { id: 'health',    label: 'Health',         icon: 'heart',      color: '#C5A3C5' },
  { id: 'shopping',  label: 'Shopping',       icon: 'bag',        color: '#F4D35E' },
  { id: 'fun',       label: 'Fun',            icon: 'film',       color: '#7BADD4' },
  { id: 'cash',      label: 'Cash',           icon: 'cash',       color: '#A8D5BA' },
  { id: 'others',    label: 'Others',         icon: 'ellipsis-h', color: '#AAAAAA' },
] as const

export type CategoryId = typeof categories[number]['id']
