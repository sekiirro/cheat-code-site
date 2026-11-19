export type FoodRecord = {
  id: string;
  name_ar: string | null;
  name_en: string;
  category: string;
  food_state: string;
  calories_kcal_per_100g: number;
  protein_g_per_100g: number | null;
  carbs_g_per_100g: number | null;
  fat_g_per_100g: number | null;
  source_fdc_id: number | string;
  source: string;
  arabic_status: string;
  publication_status: string;
};

export type NutritionTotals = {
  kcal: number;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
};

export function isFoodRecord(value: unknown): value is FoodRecord {
  if (!value || typeof value !== 'object') return false;
  const food = value as Partial<FoodRecord>;
  return typeof food.id === 'string' && typeof food.name_en === 'string' &&
    typeof food.category === 'string' && typeof food.food_state === 'string' &&
    typeof food.calories_kcal_per_100g === 'number' &&
    typeof food.publication_status === 'string';
}

export function filterPublicFoods(foods: readonly FoodRecord[]): FoodRecord[] {
  return foods.filter(food => food.publication_status === 'APPROVED' && validFood(food));
}

export function validWeight(grams: unknown): grams is number | string {
  if (grams === '' || grams === null || grams === undefined) return false;
  const value = typeof grams === 'number' ? grams : Number(grams);
  return Number.isFinite(value) && value > 0 && value <= 10000;
}

export function parseGrams(value: string): number | null {
  let normalized = value.replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 1632))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 1776))
    .trim().replace(/[٬\s]/g, '').replace(/٫/g, '.');
  const commas = (normalized.match(/,/g) ?? []).length;
  if (commas && !normalized.includes('.')) normalized = commas === 1 && !/,\d{3}$/.test(normalized) ? normalized.replace(',', '.') : normalized.replaceAll(',', '');
  else normalized = normalized.replaceAll(',', '');
  if (!normalized || !/^\d+(\.\d+)?$/.test(normalized)) return null;
  const grams = Number(normalized);
  return Number.isFinite(grams) && grams > 0 && grams <= 10000 ? grams : null;
}

export function validFood(food: FoodRecord | null | undefined): food is FoodRecord {
  return Boolean(food && Number.isFinite(food.calories_kcal_per_100g) && food.calories_kcal_per_100g > 0);
}

export function calories(food: FoodRecord | null | undefined, grams: unknown): number | null {
  if (!validFood(food) || !validWeight(grams)) return null;
  return Number(grams) * food.calories_kcal_per_100g / 100;
}

export function equivalentWeight(sourceFood: FoodRecord, sourceGrams: unknown, alternativeFood: FoodRecord): number | null {
  const target = calories(sourceFood, sourceGrams);
  if (target === null || !validFood(alternativeFood)) return null;
  return target * 100 / alternativeFood.calories_kcal_per_100g;
}

export function displayedSwap(sourceFood: FoodRecord, sourceGrams: unknown, alternativeFood: FoodRecord, precision = 1) {
  const unroundedGrams = equivalentWeight(sourceFood, sourceGrams, alternativeFood);
  if (unroundedGrams === null || !Number.isInteger(precision) || precision < 0 || precision > 2 || unroundedGrams > 10000) return null;
  const grams = Number(unroundedGrams.toFixed(precision));
  const displayedKcal = calories(alternativeFood, grams);
  const targetKcal = calories(sourceFood, sourceGrams);
  return displayedKcal === null || targetKcal === null ? null : { grams, displayedKcal, targetKcal };
}

export function macroTotals(food: FoodRecord | null | undefined, grams: unknown): NutritionTotals | null {
  const kcal = calories(food, grams);
  if (kcal === null || !food) return null;
  const scale = Number(grams) / 100;
  const total = (per100g: number | null | undefined) => typeof per100g === 'number' && Number.isFinite(per100g) ? per100g * scale : null;
  return { kcal, protein_g: total(food.protein_g_per_100g), carbs_g: total(food.carbs_g_per_100g), fat_g: total(food.fat_g_per_100g) };
}

export function normalizeSearch(value: unknown): string {
  return String(value ?? '').normalize('NFKC').toLocaleLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/[ى]/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim();
}

export type SearchableFood = FoodRecord & { search_ar: string; search_en: string };

export function indexFoods(foods: readonly FoodRecord[]): SearchableFood[] {
  return foods.map(food => ({ ...food, search_ar: normalizeSearch(food.name_ar), search_en: normalizeSearch(food.name_en) }));
}

export function searchFoods(foods: readonly SearchableFood[], term: string, limit = 8): SearchableFood[] {
  const query = normalizeSearch(term);
  if (!query || limit <= 0) return [];
  return foods.filter(food => food.search_ar.includes(query) || food.search_en.includes(query))
    .sort((a, b) => a.name_en.localeCompare(b.name_en)).slice(0, limit);
}

export function findAlternatives(foods: readonly SearchableFood[], source: FoodRecord, term: string, mode: 'recommended' | 'all', limit = 8): SearchableFood[] {
  const query = normalizeSearch(term);
  return foods.filter(food => food.id !== source.id && validFood(food) &&
    (mode === 'all' || food.category === source.category) &&
    (!query || food.search_ar.includes(query) || food.search_en.includes(query)))
    .sort((a, b) => a.name_en.localeCompare(b.name_en)).slice(0, limit);
}
