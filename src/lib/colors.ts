import type { Pillar } from '../db/db.ts'

/**
 * Raw hex values for places that can't read CSS variables (SVG chart attributes).
 * Keep in sync with the @theme block in index.css.
 */
export const HEX = {
  school: '#5B8DEF',
  fitness: '#F5A524',
  projects: '#2DD4BF',
  sleep: '#A78BFA',
  habits: '#22C55E',
  surface: '#151922',
  surface2: '#1e2430',
  border: '#2a3140',
  text: '#e8ebf1',
  muted: '#8b93a7',
} as const satisfies Record<Pillar, string> & Record<string, string>
