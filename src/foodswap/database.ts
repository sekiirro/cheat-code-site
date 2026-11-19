import { isFoodRecord, type FoodRecord } from './engine';

const STAGING_DATA_URL = '/__internal/foodswap/staging.json';
let cachedFoods: Promise<FoodRecord[]> | undefined;

export function parseFoodDatabase(value: unknown): FoodRecord[] {
  if (!Array.isArray(value)) throw new Error('Food database must be a JSON array.');
  const records = value.filter(isFoodRecord);
  if (records.length === 0) throw new Error('No usable food records were found.');
  return records;
}

export function loadFoodDatabase(): Promise<FoodRecord[]> {
  if (!cachedFoods) {
    cachedFoods = fetch(STAGING_DATA_URL, { cache: 'no-store', credentials: 'same-origin' })
      .then(async response => {
        if (!response.ok) throw new Error(`Food database request failed (${response.status}).`);
        return parseFoodDatabase(await response.json());
      })
      .catch(error => {
        cachedFoods = undefined;
        throw error;
      });
  }
  return cachedFoods;
}
