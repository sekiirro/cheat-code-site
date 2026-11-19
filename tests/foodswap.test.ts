import {describe, expect, it} from 'vitest';
import {displayedSwap, filterPublicFoods, findAlternatives, indexFoods, macroTotals, normalizeSearch, parseGrams, searchFoods, type FoodRecord} from '../src/foodswap/engine';

function food(overrides: Partial<FoodRecord> = {}): FoodRecord {
  return {
    id: 'rice', name_ar: 'أرز أبيض', name_en: 'White rice, cooked', category: 'carbs', food_state: 'cooked',
    calories_kcal_per_100g: 130, protein_g_per_100g: 2.7, carbs_g_per_100g: 28.2, fat_g_per_100g: 0.3,
    source_fdc_id: 1, source: 'USDA SR Legacy', arabic_status: 'curated_draft_needs_native_review',
    publication_status: 'REVIEW_REQUIRED_NOT_FOR_LIVE_USE', ...overrides,
  };
}

describe('Food Swapper calculations and safeguards', () => {
  it('uses calories only to find an equivalent portion, regardless of macro differences', () => {
    const rice = food();
    const alternative = food({id: 'potato', name_en: 'Potato, boiled', category: 'vegetables', calories_kcal_per_100g: 86, protein_g_per_100g: 100});
    const swap = displayedSwap(rice, 100, alternative);
    expect(swap?.grams).toBe(151.2);
    expect(swap?.displayedKcal).toBeCloseTo(130, 1);
    expect(swap?.targetKcal).toBe(130);
  });

  it('rejects blank, zero, negative, malformed, and out-of-range quantities while accepting Arabic digits', () => {
    expect(parseGrams('')).toBeNull();
    expect(parseGrams('0')).toBeNull();
    expect(parseGrams('-12')).toBeNull();
    expect(parseGrams('10,0g')).toBeNull();
    expect(parseGrams('١٠٠٫٥')).toBe(100.5);
    expect(parseGrams('10,000')).toBe(10000);
    expect(parseGrams('10000.1')).toBeNull();
  });

  it('rejects foods with missing or zero calories and safely handles missing macros', () => {
    expect(displayedSwap(food(), 100, food({calories_kcal_per_100g: 0}))).toBeNull();
    expect(macroTotals(food({protein_g_per_100g: null}), 100)?.protein_g).toBeNull();
  });

  it('normalizes and searches Arabic and English names', () => {
    const indexed = indexFoods([food(), food({id: 'beans', name_ar: null, name_en: 'Fava beans, cooked', category: 'legumes'})]);
    expect(normalizeSearch('أَرُزّ أبيض')).toBe('ارز ابيض');
    expect(searchFoods(indexed, 'rice').map(item => item.id)).toContain('rice');
    expect(searchFoods(indexed, 'أرز').map(item => item.id)).toContain('rice');
    expect(searchFoods(indexed, 'fava').map(item => item.id)).toContain('beans');
  });

  it('keeps recommended swaps in the same category and All Foods searches every category', () => {
    const source = food();
    const indexed = indexFoods([source, food({id: 'rice-2', name_en: 'Brown rice'}), food({id: 'potato', name_en: 'Potato', category: 'vegetables'})]);
    expect(findAlternatives(indexed, source, '', 'recommended').map(item => item.id)).toEqual(['rice-2']);
    expect(findAlternatives(indexed, source, 'potato', 'recommended')).toEqual([]);
    expect(findAlternatives(indexed, source, 'potato', 'all').map(item => item.id)).toEqual(['potato']);
  });

  it('allows only explicitly approved records through the public publication filter', () => {
    expect(filterPublicFoods([food(), food({id: 'approved', publication_status: 'APPROVED'})]).map(item => item.id)).toEqual(['approved']);
  });
});
