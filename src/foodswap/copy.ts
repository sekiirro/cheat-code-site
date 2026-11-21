import type { Locale } from '../content';

const en = {
  title: 'Food Swapper', eyebrow: 'SMART FOOD SWAP', intro: 'Compare portions with similar calories. Macronutrients are shown for context only.', backHome: 'Back to home',
  preview: 'Nutrition values are USDA SR Legacy estimates per 100 g. Actual values can vary with brand and preparation; check product packaging when precision matters.',
  loading: 'Loading foods\u2026', loadError: 'The food database could not be loaded.', retry: 'Try again',
  original: 'Original food', searchOriginal: 'Search foods in English or Arabic', searchPlaceholder: 'Type a food name…', chooseOriginal: 'Choose a food to start', changeFood: 'Change food',
  amount: 'Amount', grams: 'g', kcalUnit: 'kcal', sourceTotals: 'Nutrition for your portion',
  recommended: 'Recommended swaps', allFoods: 'All foods', alternatives: 'Alternatives', searchAlternative: 'Search for a specific alternative', alternativeMode: 'Alternative mode',
  sameCategory: 'Same category', allCategories: 'All categories', noMatches: 'No foods match this search.', chooseFirst: 'Choose an original food and enter a valid amount to see swaps.', enterValidAmount: 'Enter a valid quantity from 0 to 10,000 g.', invalidAmount: 'Enter a value greater than 0 and no more than 10,000 g.', amountHint: 'Type a quantity from 0 to 10,000 g.', requiredQuantity: 'to stay close to the calorie target', records: 'foods', englishFallback: 'Arabic name not supplied',
  target: 'Original calorie target', portion: 'Calories in rounded portion', difference: 'Difference from target',
  calories: 'Calories', protein: 'Protein', carbs: 'Carbohydrates', fat: 'Fat', state: 'Preparation',
  raw: 'Raw', cooked: 'Cooked', dry: 'Dry', fried: 'Fried', raw_or_unprepared: 'Raw or unprepared', unspecified: 'Preparation not specified', canned: 'Canned', frozen_unspecified: 'Frozen · preparation not specified',
  categories: {
    vegetables: 'Vegetables', nuts_seeds: 'Nuts & seeds', legumes: 'Legumes', carbs: 'Grains & starchy foods', fruit: 'Fruit', poultry: 'Poultry', dairy_eggs: 'Dairy & eggs', seafood: 'Seafood', breakfast_cereals: 'Breakfast cereals', bakery: 'Bakery', sweets: 'Sweets', fats_oils: 'Fats & oils', beef: 'Beef', snacks: 'Snacks', prepared_meals: 'Prepared meals', soups_sauces: 'Soups & sauces', drinks: 'Drinks', spices: 'Spices', lamb_veal_game: 'Lamb, veal & game',
  },
} as const;

const ar = {
  title: 'بدايل الأكل', eyebrow: 'بدائل الأكل الذكية', intro: 'قارن بين كميات متقاربة في السعرات. الماكروز للمقارنة فقط ولا تدخل في حساب البديل.', backHome: 'العودة للرئيسية',
  preview: '\u0627\u0644\u0642\u064a\u0645 \u062a\u0642\u062f\u064a\u0631\u064a\u0629 \u0644\u0643\u0644 100 \u062c\u0631\u0627\u0645 \u0645\u0646 \u0628\u064a\u0627\u0646\u0627\u062a USDA SR Legacy\u060c \u0648\u0642\u062f \u062a\u062e\u062a\u0644\u0641 \u0628\u062d\u0633\u0628 \u0627\u0644\u0639\u0644\u0627\u0645\u0629 \u0627\u0644\u062a\u062c\u0627\u0631\u064a\u0629 \u0648\u0637\u0631\u064a\u0642\u0629 \u0627\u0644\u062a\u062d\u0636\u064a\u0631. \u0631\u0627\u062c\u0639 \u0645\u0644\u0635\u0642 \u0627\u0644\u0645\u0646\u062a\u062c \u0639\u0646\u062f \u0627\u0644\u062d\u0627\u062c\u0629 \u0644\u062f\u0642\u0629 \u0623\u0643\u0628\u0631.',
  loading: '\u062c\u0627\u0631\u064d \u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u0623\u0637\u0639\u0645\u0629\u2026', loadError: '\u062a\u0639\u0630\u0651\u0631 \u062a\u062d\u0645\u064a\u0644 \u0642\u0627\u0639\u062f\u0629 \u0627\u0644\u0628\u064a\u0627\u0646\u0627\u062a.', retry: '\u062d\u0627\u0648\u0644 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649',
  original: 'الأكل الأصلي', searchOriginal: 'ابحث بالإنجليزي أو العربي', searchPlaceholder: 'اكتب اسم الأكلة…', chooseOriginal: 'اختار أكلة عشان تبدأ', changeFood: 'غيّر الأكلة',
  amount: 'الكمية', grams: 'جم', kcalUnit: 'سعرة', sourceTotals: 'القيم الغذائية للكمية',
  recommended: 'بدائل مقترحة', allFoods: 'كل الأطعمة', alternatives: 'البدائل', searchAlternative: 'ابحث عن بديل معين', alternativeMode: 'طريقة عرض البدائل',
  sameCategory: 'من نفس الفئة', allCategories: 'كل الفئات', noMatches: 'مفيش أطعمة مطابقة للبحث.', chooseFirst: 'اختار الأكل الأصلي واكتب كمية صحيحة عشان تظهر البدائل.', enterValidAmount: 'اكتب كمية صحيحة أكبر من صفر وبحد أقصى ١٠٬٠٠٠ جم.', invalidAmount: 'اكتب كمية أكبر من صفر وبحد أقصى ١٠٬٠٠٠ جم.', amountHint: 'اكتب كمية من صفر لحد ١٠٬٠٠٠ جم.', requiredQuantity: 'للاقتراب من سعرات الأكل الأصلي', records: '\u0633\u062c\u0644 \u0637\u0639\u0627\u0645', englishFallback: 'الاسم العربي غير متوفر',
  target: 'سعرات الأكل الأصلي', portion: 'سعرات الكمية بعد التقريب', difference: 'الفرق عن السعرات الأصلية',
  calories: 'السعرات', protein: 'البروتين', carbs: 'الكربوهيدرات', fat: 'الدهون', state: 'طريقة التحضير',
  raw: 'نيء', cooked: 'مطبوخ', dry: 'جاف', fried: 'مقلي', raw_or_unprepared: 'نيء أو غير مجهز', unspecified: 'طريقة التحضير غير محددة', canned: 'معلب', frozen_unspecified: 'مجمد · التحضير غير محدد',
  categories: {
    vegetables: 'خضروات', nuts_seeds: 'مكسرات وبذور', legumes: 'بقوليات', carbs: 'حبوب وأطعمة نشوية', fruit: 'فاكهة', poultry: 'دواجن', dairy_eggs: 'ألبان وبيض', seafood: 'مأكولات بحرية', breakfast_cereals: 'حبوب إفطار', bakery: 'مخبوزات', sweets: 'حلويات', fats_oils: 'دهون وزيوت', beef: 'لحوم بقري', snacks: 'وجبات خفيفة', prepared_meals: 'وجبات جاهزة', soups_sauces: 'شوربة وصلصات', drinks: 'مشروبات', spices: 'توابل', lamb_veal_game: 'ضأن وعجل ولحوم صيد',
  },
} as const;

export const foodSwapCopy: Record<Locale, typeof en | typeof ar> = { en, ar };
