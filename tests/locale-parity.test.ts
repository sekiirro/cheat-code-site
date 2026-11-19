import {describe,expect,it} from 'vitest';
import {dictionaries,faqs,bookTitles,bookDescriptions} from '../src/content';
import {activeQuestions,questions,choicesFor} from '../src/quiz';
import {calculatorCopy} from '../src/calculator/copy';

const hasArabic=(value:string)=>/[\u0600-\u06ff]/u.test(value);
const hasMojibake=(value:string)=>/[\u00c0-\u00ff](?:[\u00c0-\u00ff]|\u0080-\u009f)/u.test(value);

describe('English and Arabic content parity',()=>{
 it('keeps every dictionary key translated and readable',()=>{
  expect(Object.keys(dictionaries.ar).sort()).toEqual(Object.keys(dictionaries.en).sort());
  for(const [key,value] of Object.entries(dictionaries.en)){
   expect(value.trim(),`empty English value: ${key}`).not.toBe('');
   expect(hasArabic(value),`Arabic text in English value: ${key}`).toBe(false);
  }
  for(const [key,value] of Object.entries(dictionaries.ar)){
   expect(value.trim(),`empty Arabic value: ${key}`).not.toBe('');
   expect(hasMojibake(value),`mojibake in Arabic value: ${key}`).toBe(false);
   expect(value).not.toMatch(/\?{3,}/u);
  }
 });

 it('localizes every calculator result label and uses the Coach title in English About content',()=>{
  const keys=['calcMaintenanceGoal','calcTargetCutTitle','calcTargetCutExplanation','calcTargetBulkTitle','calcTargetBulkExplanation','calcTargetMaintenanceTitle','calcTargetMaintenanceExplanation','calcMaintenanceLabel','calcMaintenanceExplanation','calcWeeklyEstimateLabel','calcWeeklyCut','calcWeeklyBulk','calcWeeklyApproximation','calcTotalWeightGainNote','calcMacrosTitle','calcFiber','calcForGutHealth','calcFiberExplanation','calcFiberBasis','calcGramsPerDay','calcCalorieTargetUnit','calcEstimateDisclaimer'] as const;
  for(const key of keys){expect(dictionaries.en[key].trim(),`missing English ${key}`).not.toBe('');expect(dictionaries.ar[key].trim(),`missing Arabic ${key}`).not.toBe('');expect(hasArabic(dictionaries.en[key]),`Arabic inside English ${key}`).toBe(false);expect(hasArabic(dictionaries.ar[key]),`missing Arabic script in ${key}`).toBe(true);}
  expect(dictionaries.en.hasTitle).toBe('Hello, I’m Coach Hassan Ali');
  expect(dictionaries.en.hasBody).toContain('certified personal trainer');
  expect(dictionaries.en.hasTitle).not.toContain('Captain');
 });

 it('keeps every newly added calculator safety, unit, activity, and method message bilingual',()=>{
  expect(Object.keys(calculatorCopy.ar).sort()).toEqual(Object.keys(calculatorCopy.en).sort());
  for(const [key,value] of Object.entries(calculatorCopy.en)){
   expect(value.trim(),`empty English calculator copy: ${key}`).not.toBe('');
   expect(hasArabic(value),`Arabic in English calculator copy: ${key}`).toBe(false);
  }
  for(const [key,value] of Object.entries(calculatorCopy.ar)){
   expect(value.trim(),`empty Arabic calculator copy: ${key}`).not.toBe('');
   expect(hasArabic(value),`missing Arabic calculator copy: ${key}`).toBe(true);
   expect(hasMojibake(value),`mojibake in Arabic calculator copy: ${key}`).toBe(false);
  }
 });

 it('translates each questionnaire question, choice, helper, validation and action',()=>{
  expect(questions).toHaveLength(15);
  expect(activeQuestions({equipment:'gym'}).map(question=>question.id)).not.toContain('homeEquipment');
  expect(activeQuestions({equipment:'home'}).map(question=>question.id)).toContain('homeEquipment');
  for(const question of questions){
   expect(question.en.trim()).not.toBe('');expect(hasArabic(question.en)).toBe(false);
   expect(question.ar.trim()).not.toBe('');expect(hasArabic(question.ar)).toBe(true);
   for(const choice of choicesFor(question,{library:'men'})){
    expect(choice.en.trim()).not.toBe('');expect(hasArabic(choice.en)).toBe(false);
    expect(choice.ar.trim()).not.toBe('');expect(hasArabic(choice.ar)).toBe(true);
   }
  }
  const focusOptions=choicesFor(questions.find(question=>question.id==='focusPair')!,{library:'women'});
  expect(focusOptions.map(choice=>choice.value)).toEqual(['glutesHamstrings']);
  const glutes=focusOptions.find(choice=>choice.value==='glutesHamstrings')!;
  expect(glutes.supportEn).toBe('Available in the women’s library');expect(glutes.supportAr).toBeTruthy();
  for(const choice of focusOptions){expect(hasArabic(choice.ar)).toBe(true);expect(hasArabic(choice.en)).toBe(false);if(choice.supportEn)expect(hasArabic(choice.supportEn)).toBe(false);if(choice.supportAr)expect(hasArabic(choice.supportAr)).toBe(true);}
  for(const key of ['required','invalid','nameError','unusual','confirm','next','back','edit','clear','postureInstruction','postureRequired','buyNow'] as const){
   expect(dictionaries.en[key].trim()).not.toBe('');expect(hasArabic(dictionaries.en[key])).toBe(false);
   expect(dictionaries.ar[key].trim()).not.toBe('');expect(hasArabic(dictionaries.ar[key])).toBe(true);
  }
 });

 it('keeps all 12 complete FAQ answers, four About introduction paragraphs and five handbook pairs',()=>{
  expect(faqs.en).toHaveLength(12);expect(faqs.ar).toHaveLength(12);
  expect(faqs.en.reduce((sum,item)=>sum+item[1].length,0)).toBe(23);
  expect(faqs.ar.reduce((sum,item)=>sum+item[1].length,0)).toBeGreaterThanOrEqual(17);
  for(const [locale,items] of Object.entries(faqs))for(const [question,paragraphs] of items){
   expect(question.trim().length).toBeGreaterThan(10);expect(paragraphs.length).toBeGreaterThan(0);
   expect(paragraphs.every(paragraph=>paragraph.trim().length>25)).toBe(true);
   const content=[question,...paragraphs].join(' ');
   expect(hasMojibake(content)).toBe(false);
   expect(hasArabic(content),`Arabic parity failed for ${locale} FAQ`).toBe(locale==='ar');
  }
  expect(dictionaries.en.aboutProjectBody.split('\n\n')).toHaveLength(4);
  expect(dictionaries.ar.aboutProjectBody.split('\n\n')).toHaveLength(4);
  expect(Object.keys(bookTitles.en)).toHaveLength(5);expect(Object.keys(bookTitles.ar)).toHaveLength(5);
  expect(Object.keys(bookDescriptions.en)).toHaveLength(5);expect(Object.keys(bookDescriptions.ar)).toHaveLength(5);
  for(const id of Object.keys(bookTitles.en)){
   expect(bookTitles.en[id].trim()).not.toBe('');expect(hasArabic(bookTitles.en[id])).toBe(false);
   expect(bookTitles.ar[id].trim()).not.toBe('');expect(hasArabic(bookTitles.ar[id])).toBe(true);
   expect(bookTitles.ar[id]).not.toMatch(/[?\uFFFD]{2,}/);
   expect(bookDescriptions.en[id].length).toBeGreaterThan(80);expect(hasArabic(bookDescriptions.en[id])).toBe(false);
   expect(bookDescriptions.ar[id].length).toBeGreaterThan(50);expect(hasArabic(bookDescriptions.ar[id])).toBe(true);
   expect(bookDescriptions.ar[id]).not.toMatch(/[?\uFFFD]{2,}/);
  }
 });
});
