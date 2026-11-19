import { CALCULATOR_CONFIG, type BodyFatRangeKey } from './config';

export type BiologicalSex = 'male' | 'female';
export type Goal = 'bulk' | 'cut' | 'miniCut';
export type Budget = 'low' | 'any';
export type Occupation = 'sedentary' | 'light' | 'moderate' | 'demanding';
export type SessionDuration = 'under30' | '30to60' | 'over60';
export type TrainingType = 'resistance' | 'cardio' | 'mixed' | 'none';
export type MiniCutSafety = 'clear' | 'needs-guidance' | 'not-applicable';

export type CalculatorInput = {
  sex: BiologicalSex;
  ageYears: number;
  heightCm: number;
  weightKg: number;
  bodyFatRange: BodyFatRangeKey;
  bodyFatPercentage: number;
  goal: Goal;
  budget: Budget;
  trainingDays: number;
  sessionDuration: SessionDuration;
  trainingType: TrainingType;
  occupation: Occupation;
  miniCutSafety: MiniCutSafety;
};

export type ActivityEstimate = {
  factor: number;
  band: 'sedentary' | 'light' | 'moderate' | 'very-active' | 'extreme';
  substantialSessions: boolean;
  method: string;
};

export type MacroEstimate = { grams: number; kcal: number; shareOfTarget: number };
export type MiniCutBlockReason = 'health-review' | 'female-target' | 'already-at-target' | 'weekly-rate' | 'nonpositive-calories' | 'very-low-calories' | 'macro-fit';
export type MiniCutEstimate = {
  durationWeeks: number;
  targetBodyFatPercent: number;
  targetWeightKg: number;
  requiredWeightLossKg: number;
  requiredDailyDeficitKcal: number;
  theoreticalCaloriesKcal: number;
  weeklyRequiredLossKg: number;
  weeklyRequiredLossPercent: number;
  feasible: boolean;
  blockReasons: MiniCutBlockReason[];
  conservativeTargetCaloriesKcal: number | null;
  conservativeTimelineWeeks: number | null;
};

export type CalculatorResult = {
  configVersion: string;
  input: CalculatorInput;
  bodyFatMidpoint: number;
  fatMassKg: number;
  leanBodyMassKg: number;
  equation: 'mifflin-st-jeor' | 'katch-mcardle';
  bmrKcal: number;
  mifflinReferenceKcal: number;
  activity: ActivityEstimate;
  tdeeKcal: number;
  goalMultiplier: number | null;
  adjustmentKcal: number | null;
  targetKcal: number | null;
  estimatedWeeklyChangeKg: number | null;
  proteinBasis: 'total-body-weight' | 'lean-body-mass';
  proteinMultiplier: number;
  protein: MacroEstimate | null;
  carbohydrates: MacroEstimate | null;
  fat: MacroEstimate | null;
  fiberGrams: number | null;
  needsProfessionalReview: boolean;
  miniCut: MiniCutEstimate | null;
  uncertainty: { estimate: true; note: string };
};

export type CalculationErrorCode = 'invalid-input' | 'needs-review' | 'bulk-restriction' | 'mini-cut-review' | 'non-finite-result';
export class CalculationError extends Error {
  constructor(public readonly code: CalculationErrorCode, message: string) { super(message); this.name = 'CalculationError'; }
}

const finite = (value: number) => Number.isFinite(value);
export const poundsToKilograms = (pounds: number) => pounds / CALCULATOR_CONFIG.unitConversions.poundsPerKg;
export const kilogramsToPounds = (kilograms: number) => kilograms * CALCULATOR_CONFIG.unitConversions.poundsPerKg;
export const feetAndInchesToCentimeters = (feet: number, inches: number) => (feet * CALCULATOR_CONFIG.unitConversions.inchesPerFoot + inches) * CALCULATOR_CONFIG.unitConversions.cmPerInch;
export const centimetersToFeetAndInches = (centimeters: number) => {
  const totalInches = centimeters / CALCULATOR_CONFIG.unitConversions.cmPerInch;
  const feet = Math.floor(totalInches / CALCULATOR_CONFIG.unitConversions.inchesPerFoot);
  return { feet, inches: totalInches - feet * CALCULATOR_CONFIG.unitConversions.inchesPerFoot };
};
function requireRange(name: string, value: number, min: number, max: number) {
  if (!finite(value) || value < min || value > max) throw new CalculationError('invalid-input', `${name} must be between ${min} and ${max}.`);
}

function validateInput(input: CalculatorInput) {
  const limits = CALCULATOR_CONFIG.supported;
  if (!['male', 'female'].includes(input.sex) || !['bulk', 'cut', 'miniCut'].includes(input.goal) || !['low', 'any'].includes(input.budget)) throw new CalculationError('invalid-input', 'Choose a supported sex, goal, and budget.');
  if (!['clear', 'needs-guidance', 'not-applicable'].includes(input.miniCutSafety)) throw new CalculationError('invalid-input', 'Complete the mini-cut safety check.');
  const selectedRange = CALCULATOR_CONFIG.bodyFat.ranges.find(range => range.key === input.bodyFatRange);
  if (!selectedRange) throw new CalculationError('invalid-input', 'Choose a body-fat range.');
  if (!['sedentary', 'light', 'moderate', 'demanding'].includes(input.occupation)) throw new CalculationError('invalid-input', 'Choose a daily activity level.');
  if (!['under30', '30to60', 'over60'].includes(input.sessionDuration)) throw new CalculationError('invalid-input', 'Choose a session duration.');
  if (!['resistance', 'cardio', 'mixed', 'none'].includes(input.trainingType)) throw new CalculationError('invalid-input', 'Choose a training type.');
  requireRange('Age', input.ageYears, limits.ageYears.min, limits.ageYears.max);
  requireRange('Height', input.heightCm, limits.heightCm.min, limits.heightCm.max);
  requireRange('Weight', input.weightKg, limits.weightKg.min, limits.weightKg.max);
  requireRange('Body fat', input.bodyFatPercentage, limits.bodyFatPercent.min, limits.bodyFatPercent.max);
  if (input.bodyFatPercentage < selectedRange.lower || input.bodyFatPercentage > selectedRange.upper || (!selectedRange.lowerInclusive && input.bodyFatPercentage === selectedRange.lower)) throw new CalculationError('invalid-input', 'The selected body-fat value does not match its visual range.');
  requireRange('Training days', input.trainingDays, limits.trainingDays.min, limits.trainingDays.max);
  if (!Number.isInteger(input.ageYears) || !Number.isInteger(input.trainingDays)) throw new CalculationError('invalid-input', 'Age and training days must be whole numbers.');
  if (input.trainingDays === 0 && input.trainingType !== 'none') throw new CalculationError('invalid-input', 'Choose no training when exercise days are zero.');
  if (input.trainingDays > 0 && input.trainingType === 'none') throw new CalculationError('invalid-input', 'Choose the training type for your exercise days.');
  if (input.goal === 'miniCut' && input.miniCutSafety === 'not-applicable') throw new CalculationError('invalid-input', 'Complete the mini-cut safety check.');
}

/** Deterministic conservative mapping; session type is descriptive and never adds calories a second time. */
export function estimateActivity(input: Pick<CalculatorInput, 'trainingDays' | 'sessionDuration' | 'trainingType' | 'occupation'>): ActivityEstimate {
  const factors = CALCULATOR_CONFIG.activity.factors;
  const substantialSessions = input.trainingDays > 0 && input.sessionDuration !== 'under30';
  let band: ActivityEstimate['band'];
  if (input.occupation === 'sedentary') {
    band = input.trainingDays <= 1 && !substantialSessions ? 'sedentary' : input.trainingDays <= 3 ? 'light' : 'moderate';
  } else if (input.occupation === 'light') {
    band = input.trainingDays <= 2 ? 'light' : input.trainingDays <= 5 || !substantialSessions ? 'moderate' : 'very-active';
  } else if (input.occupation === 'moderate') {
    band = input.trainingDays <= 2 ? 'moderate' : input.trainingDays <= 6 || !substantialSessions ? 'very-active' : 'extreme';
  } else {
    band = input.trainingDays >= 4 && substantialSessions ? 'extreme' : input.trainingDays >= 3 ? 'very-active' : 'moderate';
  }
  const factor = factors[band === 'very-active' ? 'veryActive' : band];
  return { factor, band, substantialSessions, method: 'Daily non-exercise activity and exercise frequency/duration use a single conservative category; training type does not add a separate multiplier.' };
}

export function calculateMacros(targetKcal: number, proteinGrams: number, fatShare: number) {
  if (![targetKcal, proteinGrams, fatShare].every(finite) || targetKcal <= 0 || proteinGrams < 0 || fatShare <= 0 || fatShare > CALCULATOR_CONFIG.fat.maximumShare) {
    throw new CalculationError('invalid-input', 'Macro inputs are outside the supported range.');
  }
  const proteinKcal = proteinGrams * CALCULATOR_CONFIG.protein.kcalPerGram;
  const fatKcal = targetKcal * fatShare;
  if (proteinKcal + fatKcal > targetKcal) throw new CalculationError('needs-review', 'The prescribed protein and fat allocations do not fit within this calorie target.');
  const carbohydrateKcal = targetKcal - proteinKcal - fatKcal;
  const values = [proteinKcal, fatKcal, carbohydrateKcal];
  if (!values.every(finite) || carbohydrateKcal < 0) throw new CalculationError('non-finite-result', 'The estimated macro result is not finite.');
  return {
    protein: { grams: proteinGrams, kcal: proteinKcal, shareOfTarget: proteinKcal / targetKcal },
    fat: { grams: fatKcal / CALCULATOR_CONFIG.fat.kcalPerGram, kcal: fatKcal, shareOfTarget: fatKcal / targetKcal },
    carbohydrates: { grams: carbohydrateKcal / CALCULATOR_CONFIG.carbohydrates.kcalPerGram, kcal: carbohydrateKcal, shareOfTarget: carbohydrateKcal / targetKcal },
  };
}

export function calculateProteinTarget(input: Pick<CalculatorInput, 'goal' | 'budget' | 'bodyFatPercentage' | 'weightKg'>, leanBodyMassKg: number) {
  const atOrAboveThreshold = input.bodyFatPercentage >= CALCULATOR_CONFIG.bodyFat.equationCutoffPercent;
  const basis: CalculatorResult['proteinBasis'] = atOrAboveThreshold ? 'lean-body-mass' : 'total-body-weight';
  const baseKg = atOrAboveThreshold ? leanBodyMassKg : input.weightKg;
  const multiplier = input.goal === 'miniCut'
    ? atOrAboveThreshold ? CALCULATOR_CONFIG.protein.miniCutAtOrAboveThreshold : CALCULATOR_CONFIG.protein.miniCutBelowThreshold
    : (input.budget === 'low' ? CALCULATOR_CONFIG.protein.lowBudget : CALCULATOR_CONFIG.protein.anyBudget)[input.goal];
  return { grams: baseKg * multiplier, multiplier, baseKg, basis };
}

function mifflinStJeor(input: CalculatorInput) {
  const equation = CALCULATOR_CONFIG.equations.mifflinStJeor;
  return equation.weight * input.weightKg + equation.height * input.heightCm - equation.age * input.ageYears
    + (input.sex === 'male' ? equation.maleConstant : equation.femaleConstant);
}

function miniCutEstimate(input: CalculatorInput, tdeeKcal: number, leanBodyMassKg: number) {
  const policy = CALCULATOR_CONFIG.miniCut;
  const targetWeightKg = leanBodyMassKg / (1 - policy.targetBodyFatPercent / 100);
  const requiredWeightLossKg = input.weightKg - targetWeightKg;
  const requiredDailyDeficitKcal = requiredWeightLossKg * policy.energyPerKg / policy.durationDays;
  const theoreticalCaloriesKcal = tdeeKcal - requiredDailyDeficitKcal;
  const weeklyRequiredLossKg = requiredWeightLossKg / policy.durationWeeks;
  const weeklyRequiredLossPercent = weeklyRequiredLossKg / input.weightKg * 100;
  const reasons: MiniCutBlockReason[] = [];
  if (input.miniCutSafety !== 'clear') reasons.push('health-review');
  if (input.sex === 'female') reasons.push('female-target');
  if (input.bodyFatPercentage <= policy.targetBodyFatPercent || requiredWeightLossKg <= 0) reasons.push('already-at-target');
  if (weeklyRequiredLossPercent > policy.maximumWeeklyLossPercent) reasons.push('weekly-rate');
  if (theoreticalCaloriesKcal <= 0) reasons.push('nonpositive-calories');
  // 1,200 kcal is only a conservative professional-review flag; it is not a universal safety floor.
  if (theoreticalCaloriesKcal < CALCULATOR_CONFIG.veryLowCalorieReviewKcal) reasons.push('very-low-calories');
  const proteinTarget = calculateProteinTarget(input, leanBodyMassKg);
  if (theoreticalCaloriesKcal > 0) {
    try { calculateMacros(theoreticalCaloriesKcal, proteinTarget.grams, CALCULATOR_CONFIG.fat.shareByGoal.miniCut); }
    catch (error) { if (error instanceof CalculationError && error.code === 'needs-review') reasons.push('macro-fit'); else throw error; }
  }
  const uniqueReasons = [...new Set(reasons)];
  const feasible = uniqueReasons.length === 0;
  let conservativeTargetCaloriesKcal: number | null = null;
  let conservativeTimelineWeeks: number | null = null;
  if (!feasible && !uniqueReasons.includes('health-review') && !uniqueReasons.includes('already-at-target') && input.bodyFatPercentage > policy.targetBodyFatPercent) {
    const candidate = tdeeKcal * CALCULATOR_CONFIG.goalMultipliers.cut;
    const normalProtein = calculateProteinTarget({...input,goal:'cut'},leanBodyMassKg);
    try {
      if (candidate >= CALCULATOR_CONFIG.veryLowCalorieReviewKcal) {
        calculateMacros(candidate, normalProtein.grams, CALCULATOR_CONFIG.fat.shareByGoal.cut);
        conservativeTargetCaloriesKcal = candidate;
        const weeklyLoss = (tdeeKcal - candidate) * 7 / policy.energyPerKg;
        if (weeklyLoss > 0) conservativeTimelineWeeks = requiredWeightLossKg / weeklyLoss;
      }
    } catch { /* A conservative alternative is offered only when its requested macros fit. */ }
  }
  return {
    estimate: {
      durationWeeks: policy.durationWeeks, targetBodyFatPercent: policy.targetBodyFatPercent, targetWeightKg,
      requiredWeightLossKg, requiredDailyDeficitKcal, theoreticalCaloriesKcal, weeklyRequiredLossKg,
      weeklyRequiredLossPercent, feasible, blockReasons: uniqueReasons, conservativeTargetCaloriesKcal, conservativeTimelineWeeks,
    } satisfies MiniCutEstimate,
    proteinMultiplier: proteinTarget.multiplier,
    proteinBaseKg: proteinTarget.baseKg,
  };
}

export function calculateTargets(input: CalculatorInput): CalculatorResult {
  validateInput(input);
  const visualRange = CALCULATOR_CONFIG.bodyFat.ranges.find(range => range.key === input.bodyFatRange)!;
  const bodyFatPercentage = input.bodyFatPercentage;
  const leanBodyMassKg = input.weightKg * (1 - bodyFatPercentage / 100);
  const fatMassKg = input.weightKg * bodyFatPercentage / 100;
  const mifflinReferenceKcal = mifflinStJeor(input);
  const atOrAboveThreshold = bodyFatPercentage >= CALCULATOR_CONFIG.bodyFat.equationCutoffPercent;
  const equation: CalculatorResult['equation'] = atOrAboveThreshold ? 'katch-mcardle' : 'mifflin-st-jeor';
  const bmrKcal = atOrAboveThreshold
    ? CALCULATOR_CONFIG.equations.katchMcArdle.base + CALCULATOR_CONFIG.equations.katchMcArdle.leanMass * leanBodyMassKg
    : mifflinReferenceKcal;
  const activity = estimateActivity(input);
  const tdeeKcal = bmrKcal * activity.factor;
  if (input.goal === 'bulk' && bodyFatPercentage >= CALCULATOR_CONFIG.bodyFat.equationCutoffPercent) {
    throw new CalculationError('bulk-restriction', 'Choose cutting or change the goal at this body-fat estimate.');
  }
  const standardProtein = calculateProteinTarget(input, leanBodyMassKg);
  const proteinBasis: CalculatorResult['proteinBasis'] = standardProtein.basis;
  const baseResult = {
    configVersion: CALCULATOR_CONFIG.version, input, bodyFatMidpoint: bodyFatPercentage, fatMassKg, leanBodyMassKg,
    equation, bmrKcal, mifflinReferenceKcal, activity, tdeeKcal, proteinBasis,
    needsProfessionalReview: false,
    uncertainty: { estimate: true as const, note: `Visual body-fat selections are approximate; ${visualRange.key} uses selected value ${bodyFatPercentage}%.` },
  };
  if (input.goal === 'miniCut') {
    const { estimate, proteinMultiplier, proteinBaseKg } = miniCutEstimate(input, tdeeKcal, leanBodyMassKg);
    if (!estimate.feasible) return {
      ...baseResult, goalMultiplier: null, adjustmentKcal: null, targetKcal: null, estimatedWeeklyChangeKg: null,
      proteinMultiplier, protein: null, carbohydrates: null, fat: null, fiberGrams: null,
      needsProfessionalReview: true, miniCut: estimate,
    };
    const targetKcal = estimate.theoreticalCaloriesKcal;
    const macros = calculateMacros(targetKcal, proteinBaseKg * proteinMultiplier, CALCULATOR_CONFIG.fat.shareByGoal.miniCut);
    const weeklyWeightChange = estimate.requiredDailyDeficitKcal * 7 / CALCULATOR_CONFIG.weightChange.kcalPerKg;
    return {
      ...baseResult, goalMultiplier: targetKcal / tdeeKcal, adjustmentKcal: targetKcal - tdeeKcal, targetKcal,
      estimatedWeeklyChangeKg: weeklyWeightChange, proteinMultiplier, ...macros,
      fiberGrams: targetKcal * CALCULATOR_CONFIG.fiber.gramsPerThousandKcal / 1000,
      needsProfessionalReview: targetKcal < CALCULATOR_CONFIG.veryLowCalorieReviewKcal, miniCut: estimate,
    };
  }
  const goalMultiplier = CALCULATOR_CONFIG.goalMultipliers[input.goal];
  const targetKcal = tdeeKcal * goalMultiplier;
  const proteinMultiplier = standardProtein.multiplier;
  const proteinGrams = standardProtein.grams;
  if (![fatMassKg, leanBodyMassKg, mifflinReferenceKcal, bmrKcal, tdeeKcal, targetKcal, proteinGrams].every(finite) || targetKcal <= 0) throw new CalculationError('non-finite-result', 'The estimated calorie result is not finite.');
  const macros = calculateMacros(targetKcal, proteinGrams, CALCULATOR_CONFIG.fat.shareByGoal[input.goal]);
  const adjustmentKcal = targetKcal - tdeeKcal;
  const estimatedWeeklyChangeKg = Math.abs((tdeeKcal - targetKcal) * 7 / CALCULATOR_CONFIG.weightChange.kcalPerKg);
  const fiberGrams = targetKcal * CALCULATOR_CONFIG.fiber.gramsPerThousandKcal / 1000;
  const needsProfessionalReview = targetKcal < CALCULATOR_CONFIG.veryLowCalorieReviewKcal;
  return {
    ...baseResult, goalMultiplier, adjustmentKcal, targetKcal, estimatedWeeklyChangeKg, proteinMultiplier, ...macros,
    fiberGrams, needsProfessionalReview, miniCut: null,
  };
}

const numberFrom = (answers: Record<string, string>, key: string) => Number(answers[key]);
export function inputFromAnswers(answers: Record<string, string>): CalculatorInput | null {
  const trainingDays = numberFrom(answers, 'trainingDays');
  if (!answers.sex || !answers.bodyFatRange || !answers.goal || !answers.budget || !answers.occupation) return null;
  const sessionDuration = answers.sessionDuration || (trainingDays === 0 ? 'under30' : '');
  const trainingType = answers.trainingType || (trainingDays === 0 ? 'none' : '');
  const miniCutSafety = answers.goal === 'miniCut' ? answers.miniCutSafety as MiniCutSafety : 'not-applicable';
  if (!sessionDuration || !trainingType || (answers.goal === 'miniCut' && !['clear', 'needs-guidance'].includes(miniCutSafety))) return null;
  const input = {
    sex: answers.sex as BiologicalSex, ageYears: numberFrom(answers, 'ageYears'), heightCm: numberFrom(answers, 'heightCm'), weightKg: numberFrom(answers, 'weightKg'),
    bodyFatRange: answers.bodyFatRange as BodyFatRangeKey, bodyFatPercentage: numberFrom(answers, 'bodyFatPercentage'),
    goal: answers.goal as Goal, budget: answers.budget as Budget, trainingDays,
    sessionDuration: sessionDuration as SessionDuration, trainingType: trainingType as TrainingType, occupation: answers.occupation as Occupation, miniCutSafety,
  };
  try { validateInput(input); return input; } catch { return null; }
}
