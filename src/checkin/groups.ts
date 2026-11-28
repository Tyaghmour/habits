/** Colour for each check-in group label (pillar accents from the design tokens). */
export const GROUP_COLORS: Record<string, string> = {
  Ratings: 'var(--color-sleep)',
  Body: 'var(--color-fitness)',
  'Mind and time': 'var(--color-school)',
  Reflection: 'var(--color-projects)',
}

export const groupColor = (group: string) => GROUP_COLORS[group] ?? 'var(--color-habits)'
