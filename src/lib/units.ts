/**
 * Weight is stored in kg (same as Hevy) and shown/entered in lbs.
 * Keeping one storage unit means old entries and imports never need converting.
 */
const KG_PER_LB = 0.45359237

/** kg -> lbs, rounded to 0.1 for display. */
export const kgToLb = (kg: number) => Math.round((kg / KG_PER_LB) * 10) / 10

/** lbs -> kg, unrounded so converting back shows exactly what was typed. */
export const lbToKg = (lb: number) => lb * KG_PER_LB

export const WEIGHT_UNIT = 'lbs'
