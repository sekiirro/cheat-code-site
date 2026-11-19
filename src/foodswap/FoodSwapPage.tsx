import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Locale } from '../content';
import { foodSwapCopy as copy } from './copy';
import { loadFoodDatabase } from './database';
import { displayedSwap, findAlternatives, indexFoods, macroTotals, parseGrams, searchFoods, type FoodRecord, type SearchableFood } from './engine';
import './foodswap.css';

type Props = { locale: Locale };
const stateLabel = (state: string, locale: Locale) => copy[locale][state as keyof typeof copy.en] as string | undefined;
const categoryLabel = (category: string, locale: Locale) => copy[locale].categories[category as keyof typeof copy.en.categories] ?? category.replaceAll('_', ' ');

function quantity(value: number | null, locale: Locale) {
  return value === null ? '—' : new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-EG', { maximumFractionDigits: 1 }).format(value);
}

function FoodName({ food, locale }: { food: FoodRecord; locale: Locale }) {
  const arabicAvailable = Boolean(food.name_ar?.trim());
  const name = locale === 'ar' && arabicAvailable ? food.name_ar! : food.name_en;
  return <span className="food-swap-name-wrap"><span className="food-swap-name" dir={locale === 'ar' && arabicAvailable ? 'rtl' : 'ltr'}>{name}</span>{locale === 'ar' && !arabicAvailable && <small className="food-swap-language-note">{copy.ar.englishFallback}</small>}</span>;
}

function Nutrition({ food, grams, locale }: { food: FoodRecord; grams: number | null; locale: Locale }) {
  const c = copy[locale];
  const totals = grams === null ? null : macroTotals(food, grams);
  const values = [
    [c.calories, totals?.kcal ?? null, c.kcalUnit],
    [c.protein, totals?.protein_g ?? null, c.grams],
    [c.carbs, totals?.carbs_g ?? null, c.grams],
    [c.fat, totals?.fat_g ?? null, c.grams],
  ] as const;
  return <dl className="food-swap-nutrition">{values.map(([label, value, unit]) => <div key={label}><dt>{label}</dt><dd>{quantity(value, locale)} <span>{unit}</span></dd></div>)}</dl>;
}

function SuggestionList({ items, locale, onPick, labelId }: { items: SearchableFood[]; locale: Locale; onPick: (food: SearchableFood) => void; labelId: string }) {
  return <ul className="food-swap-suggestions" aria-labelledby={labelId}>
    {items.map(food => <li key={food.id}><button type="button" onClick={() => onPick(food)}>
      <FoodName food={food} locale={locale}/><span className="food-swap-suggestion-meta">{categoryLabel(food.category, locale)} · {stateLabel(food.food_state, locale) ?? food.food_state}</span>
    </button></li>)}
  </ul>;
}

export function FoodSwapPage({ locale }: Props) {
  const c = copy[locale];
  const [foods, setFoods] = useState<FoodRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reload, setReload] = useState(0);
  const [sourceQuery, setSourceQuery] = useState('');
  const [source, setSource] = useState<SearchableFood | null>(null);
  const [gramsText, setGramsText] = useState('100');
  const [alternativeQuery, setAlternativeQuery] = useState('');
  const [mode, setMode] = useState<'recommended' | 'all'>('recommended');
  const sourceGrams = parseGrams(gramsText);
  const indexedFoods = useMemo(() => indexFoods(foods), [foods]);
  const sourceResults = useMemo(() => sourceQuery.trim() ? searchFoods(indexedFoods, sourceQuery) : [], [indexedFoods, sourceQuery]);
  const alternatives = useMemo(() => source ? findAlternatives(indexedFoods, source, alternativeQuery, mode, 8) : [], [indexedFoods, source, alternativeQuery, mode]);
  const sourceTotals = useMemo(() => source && sourceGrams !== null ? macroTotals(source, sourceGrams) : null, [source, sourceGrams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);
    loadFoodDatabase().then(records => { if (active) setFoods(records); })
      .catch(() => { if (active) setLoadError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reload]);

  const chooseSource = (food: SearchableFood) => {
    setSource(food);
    setSourceQuery('');
    setAlternativeQuery('');
  };
  const back = locale === 'ar' ? <ArrowRight size={17}/> : <ArrowLeft size={17}/>;

  return <main id="main" tabIndex={-1} className="food-swap-page">
    <div className="food-swap-heading">
      <div><p className="eyebrow">{c.eyebrow}</p><h1>{c.title}</h1><p className="helper">{c.intro}</p></div>
      <Link className="food-swap-back" to="/">{back}{c.backHome}</Link>
    </div>

    <aside className="food-swap-preview" role="note"><span className="food-swap-preview-mark" aria-hidden="true">!</span><p>{c.preview}</p><span className="food-swap-record-count" data-testid="food-swap-record-count">{foods.length ? `${quantity(foods.length, locale)} ${c.records}` : ''}</span></aside>

    {loading && <p className="food-swap-status" role="status">{c.loading}</p>}
    {!loading && loadError && <div className="food-swap-error" role="alert"><p>{c.loadError}</p><button type="button" className="pill" onClick={() => setReload(value => value + 1)}>{c.retry}</button></div>}

    {!loading && !loadError && <div className="food-swap-grid">
      <section className="food-swap-panel" aria-labelledby="food-swap-original-title">
        <p className="food-swap-step">01</p><h2 id="food-swap-original-title">{c.original}</h2>
        {!source ? <div className="food-swap-search-block">
          <label className="food-swap-label" id="food-swap-source-label" htmlFor="food-swap-source-search">{c.searchOriginal}</label>
          <div className="food-swap-search-wrap"><Search size={17} aria-hidden="true"/><input id="food-swap-source-search" type="search" autoComplete="off" value={sourceQuery} onChange={event => setSourceQuery(event.target.value)} placeholder={c.searchPlaceholder} aria-label={c.searchOriginal} aria-controls="food-swap-source-suggestions" /></div>
          {sourceResults.length > 0 ? <div id="food-swap-source-suggestions"><SuggestionList items={sourceResults} locale={locale} onPick={chooseSource} labelId="food-swap-source-label"/></div> : <p className="food-swap-hint">{sourceQuery ? c.noMatches : c.chooseOriginal}</p>}
        </div> : <div className="food-swap-selected">
          <div><FoodName food={source} locale={locale}/><p className="food-swap-suggestion-meta">{categoryLabel(source.category, locale)} · {stateLabel(source.food_state, locale) ?? source.food_state}</p></div>
          <button type="button" className="food-swap-text-button" onClick={() => { setSource(null); setSourceQuery(''); }}>{c.changeFood}</button>
          <p className="food-swap-source-id">USDA FDC · {source.source_fdc_id}</p>
        </div>}

        <div className="food-swap-amount">
          <label className="food-swap-label" htmlFor="food-swap-grams">{c.amount}</label>
          <div className="food-swap-amount-input"><input id="food-swap-grams" type="text" inputMode="decimal" autoComplete="off" value={gramsText} onChange={event => setGramsText(event.target.value)} aria-invalid={Boolean(gramsText.trim() && sourceGrams === null)} aria-describedby="food-swap-amount-help"/><span>{c.grams}</span></div>
          <p id="food-swap-amount-help" className={gramsText.trim() && sourceGrams === null ? 'food-swap-error-copy' : 'food-swap-hint'}>{gramsText.trim() && sourceGrams === null ? c.invalidAmount : c.amountHint}</p>
        </div>
        {source && sourceTotals && <section className="food-swap-source-totals" aria-label={c.sourceTotals}>
          <div className="food-swap-subheading"><h3>{c.sourceTotals}</h3><span>{quantity(sourceGrams, locale)} {c.grams}</span></div>
          <Nutrition food={source} grams={sourceGrams} locale={locale}/>
        </section>}
      </section>

      <section className="food-swap-panel food-swap-results" aria-labelledby="food-swap-alternatives-title">
        <p className="food-swap-step">02</p><h2 id="food-swap-alternatives-title">{c.alternatives}</h2>
        <div className="food-swap-tabs" role="group" aria-label={c.alternativeMode}>
          <button type="button" aria-pressed={mode === 'recommended'} onClick={() => setMode('recommended')}>{c.recommended}</button>
          <button type="button" aria-pressed={mode === 'all'} onClick={() => setMode('all')}>{c.allFoods}</button>
        </div>
        {source && <p className="food-swap-category-note">{mode === 'recommended' ? c.sameCategory : c.allCategories} · {mode === 'recommended' ? categoryLabel(source.category, locale) : c.allFoods}</p>}
        <label className="food-swap-label" htmlFor="food-swap-alternative-search">{c.searchAlternative}</label>
        <div className="food-swap-search-wrap"><Search size={17} aria-hidden="true"/><input id="food-swap-alternative-search" type="search" autoComplete="off" value={alternativeQuery} onChange={event => setAlternativeQuery(event.target.value)} placeholder={c.searchPlaceholder} aria-label={c.searchAlternative}/></div>

        {!source || !sourceTotals ? <p className="food-swap-hint food-swap-empty">{!source ? c.chooseFirst : c.enterValidAmount}</p> : alternatives.length === 0 ? <p className="food-swap-hint food-swap-empty">{c.noMatches}</p> : <div className="food-swap-alternative-list" aria-live="polite">
          {alternatives.map(food => {
            const swap = displayedSwap(source, sourceGrams, food, 1);
            if (!swap) return null;
            const difference = Math.abs(swap.displayedKcal - swap.targetKcal);
            return <article className="food-swap-alternative" key={food.id} data-food-category={food.category} data-testid="food-swap-alternative">
              <div className="food-swap-alternative-heading"><FoodName food={food} locale={locale}/><span className="food-swap-state">{stateLabel(food.food_state, locale) ?? food.food_state}</span></div>
              <p className="food-swap-weight"><strong>{quantity(swap.grams, locale)} {c.grams}</strong><span>{c.requiredQuantity}</span></p>
              <dl className="food-swap-calorie-comparison"><div><dt>{c.target}</dt><dd>{quantity(swap.targetKcal, locale)} {c.kcalUnit}</dd></div><div><dt>{c.portion}</dt><dd>{quantity(swap.displayedKcal, locale)} {c.kcalUnit}</dd></div><div><dt>{c.difference}</dt><dd>{quantity(difference, locale)} {c.kcalUnit}</dd></div></dl>
              <Nutrition food={food} grams={swap.grams} locale={locale}/>
            </article>;
          })}
        </div>}
      </section>
    </div>}
  </main>;
}
