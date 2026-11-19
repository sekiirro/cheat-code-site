import { CALCULATOR_CONFIG, type BodyFatRangeKey } from './config';
import type { BiologicalSex } from './engine';

export const ORIGINAL_BODY_FAT_ASSET_METADATA = {
  sourceDirectory: 'YBS_Body_Fat_Assets_Review',
  sourceUrl: 'https://cdn.builtwithscience.com/images/new-quiz-bodyfat-images',
  width: 4045,
  height: 3467,
  format: 'PNG',
  alpha: true,
  male: [10, 12, 15, 18, 20, 22, 25, 28, 30, 32, 35, 40],
  female: [18, 20, 22, 25, 28, 30, 32, 35, 38, 40, 42, 45, 50],
} as const;

export type BodyFatVisual = {
  id: string;
  sex: BiologicalSex;
  referencePercent: number | null;
  rangeKey: BodyFatRangeKey;
  imagePath?: string;
  fallback: boolean;
};

export function bodyFatRangeForReference(percent: number): BodyFatRangeKey | null {
  return CALCULATOR_CONFIG.bodyFat.ranges.find(range =>
    (percent > range.lower || range.lowerInclusive && percent === range.lower) && percent <= range.upper,
  )?.key ?? null;
}

const femaleReferenceFallbacks: BodyFatVisual[] = CALCULATOR_CONFIG.bodyFat.ranges.slice(0, 3).map(range => ({
  id: `female-no-source-${range.key}`, sex: 'female', referencePercent: null, rangeKey: range.key, fallback: true,
}));

function imageChoices(sex: BiologicalSex, percentages: readonly number[]): BodyFatVisual[] {
  return percentages.map(referencePercent => {
    const rangeKey = bodyFatRangeForReference(referencePercent);
    if (!rangeKey) throw new Error(`The ${sex} ${referencePercent}% source reference is outside the calculator bands.`);
    return {
      id: `${sex}-${referencePercent}`,
      sex,
      referencePercent,
      rangeKey,
      imagePath: `/assets/body-fat/${sex}/${referencePercent}.png`,
      fallback: false,
    };
  });
}

const maleChoices = imageChoices('male', ORIGINAL_BODY_FAT_ASSET_METADATA.male);
const femaleChoices = [...femaleReferenceFallbacks, ...imageChoices('female', ORIGINAL_BODY_FAT_ASSET_METADATA.female)];

export function bodyFatVisualsForSex(sex: BiologicalSex): BodyFatVisual[] {
  return sex === 'male' ? maleChoices : femaleChoices;
}

export function bodyFatRangeLabelKey(key: BodyFatRangeKey): string {
  return `bfLabel_${key}`;
}
