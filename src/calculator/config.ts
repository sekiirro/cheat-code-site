/** Deterministic calculator policy. Activity bands are starting estimates, not measured energy expenditure. */
export const CALCULATOR_CONFIG = {
  version: 'cheat-code-calorie-v4',
  supported: {
    ageYears: { min: 18, max: 100 },
    heightCm: { min: 120, max: 230 },
    weightKg: { min: 30, max: 300 },
    bodyFatPercent: { min: 8, max: 60 },
    trainingDays: { min: 0, max: 7 },
  },
  contactName: { minLength: 2, maxLength: 80 },
  bodyFat: {
    equationCutoffPercent: 25,
    maleBulkRestrictionPercent: 22,
    ranges: [
      { key: 'bf_8_10', lower: 8, upper: 10, lowerInclusive: true, midpoint: 9 },
      { key: 'bf_10_12', lower: 10, upper: 12, lowerInclusive: false, midpoint: 11 },
      { key: 'bf_12_15', lower: 12, upper: 15, lowerInclusive: false, midpoint: 13.5 },
      { key: 'bf_15_20', lower: 15, upper: 20, lowerInclusive: false, midpoint: 17.5 },
      { key: 'bf_20_25', lower: 20, upper: 25, lowerInclusive: false, midpoint: 22.5 },
      { key: 'bf_25_30', lower: 25, upper: 30, lowerInclusive: false, midpoint: 27.5 },
      { key: 'bf_30_35', lower: 30, upper: 35, lowerInclusive: false, midpoint: 32.5 },
      { key: 'bf_35_60', lower: 35, upper: 60, lowerInclusive: false, midpoint: 47.5 },
    ],
  },
  equations: {
    mifflinStJeor: { weight: 10, height: 6.25, age: 5, maleConstant: 5, femaleConstant: -161 },
    katchMcArdle: { base: 370, leanMass: 21.6 },
  },
  activity: {
    /** Session type is captured for context; it is intentionally not multiplied into expenditure. */
    factors: { sedentary: 1.2, light: 1.375, moderate: 1.55, veryActive: 1.725, extreme: 1.9 },
  },
  goalMultipliers: { bulk: 1.1, cut: 0.85 },
  protein: {
    lowBudget: { bulk: 1.3, cut: 1.6 },
    anyBudget: { bulk: 1.6, cut: 2 },
    miniCutBelowThreshold: 2,
    miniCutAtOrAboveThreshold: 2.2,
    kcalPerGram: 4,
  },
  fat: { shareByGoal: { bulk: 0.3, cut: 0.25, miniCut: 0.2 }, maximumShare: 0.35, kcalPerGram: 9 },
  carbohydrates: { kcalPerGram: 4 },
  weightChange: { kcalPerKg: 7700 },
  fiber: { gramsPerThousandKcal: 14 },
  veryLowCalorieReviewKcal: 1200,
  miniCut: { durationWeeks: 6, durationDays: 42, targetBodyFatPercent: 12, energyPerKg: 7700, maximumWeeklyLossPercent: 1, preferredMinimumWeeklyLossPercent: 0.5 },
  unitConversions: { poundsPerKg: 2.2046226218, cmPerInch: 2.54, inchesPerFoot: 12 },
} as const;

export type BodyFatRangeKey = typeof CALCULATOR_CONFIG.bodyFat.ranges[number]['key'];
