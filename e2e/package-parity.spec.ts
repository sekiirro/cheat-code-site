import {test,expect} from '@playwright/test';
import fs from 'node:fs';

fs.mkdirSync('audit/screenshots',{recursive:true});
const hasArabic=(value:string)=>/[\u0600-\u06ff]/u.test(value);
const hasMojibake=(value:string)=>/[\u00c0-\u00ff](?:\u00c0|\u00d8|\u00d9|\u00e2|\u00c2)/u.test(value);
const answers={name:'Package Parity',library:'men',equipment:'gym',ageYears:'26',heightCm:'175',weightKg:'75',experienceBand:'18plus',regularLast18Months:'yes',dietConsistency:'no',goal:'hypertrophy',trainingSchedule:'four-weekly',scheduleMode:'fixed',sessionTimeCap:'90',focusPair:'chestBack',legPlacement:'any',legAttitude:'neutral',postureConcern:'no',postureIds:'[]'};

for(const locale of ['en','ar'] as const){
 test(`pricing, handbook translations and locale state (${locale})`,async({page})=>{
  await page.addInitScript(({language,initialAnswers})=>{
   sessionStorage.setItem('cc-locale',language);
   sessionStorage.setItem('cc-draft',JSON.stringify({schema:7,answers:initialAnswers,step:0,stepId:'name',planId:null,planVersion:null,packageId:null,book:null,snapshot:null,revision:0,reference:'CC-PARITY',timestamp:'2026-10-18T00:00:00.000Z'}));
  },{language:locale,initialAnswers:answers});
  await page.setViewportSize({width:1440,height:1000});
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/results');await expect.poll(()=>page.locator('.result-buy').count()).toBeGreaterThan(0);
  const selectedCard=page.locator('.result-card').first();
  const selectedBrand=await selectedCard.locator('.result-brand').innerText();
  const selectedSplit=await selectedCard.locator('.result-split').innerText();
  await page.locator('.result-buy').first().click();await expect(page).toHaveURL(/pricing/);
  const firstDraft=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('cc-draft')??'{}'));
  expect(firstDraft.planId).toBeTruthy();
  const pricingSummary=(await page.locator('.split-summary').innerText()).toLocaleLowerCase();
  expect(pricingSummary).toContain(selectedBrand.toLocaleLowerCase());
  if(locale==='en')expect(pricingSummary).toContain(selectedSplit.toLocaleLowerCase());
  else expect(hasArabic(pricingSummary)).toBe(true);

  const titles=await page.locator('.price-card h2').allInnerTexts();
  expect(titles).toEqual(['Plus','Pro','Max']);
  const prices=await page.locator('.price-card .price bdi').allInnerTexts();
  expect(prices).toEqual(['300','500','1000']);
  const appDescriptions=await page.locator('.price-card .app-access-description').allInnerTexts();
  expect(appDescriptions.map(text=>text.replace(/\s+/g,' ').trim())).toHaveLength(3);
  expect(appDescriptions.every(text=>text.trim().length>25)).toBe(true);
  expect(hasMojibake(appDescriptions.join(' '))).toBe(false);
  if(locale==='ar')expect(appDescriptions.every(hasArabic)).toBe(true);
  else expect(appDescriptions.some(hasArabic)).toBe(false);

  const maxBooks=await page.locator('.price-card').nth(2).locator('.package-books li').allInnerTexts();
  expect(maxBooks).toHaveLength(5);expect(maxBooks.every(text=>text.trim().length>35)).toBe(true);
  expect(hasMojibake(maxBooks.join(' '))).toBe(false);
  if(locale==='ar')expect(maxBooks.every(hasArabic)).toBe(true);else expect(maxBooks.some(hasArabic)).toBe(false);
  const proAction=page.locator('.price-card').nth(1).locator('.pricing-action');
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({animations:'disabled',path:`audit/screenshots/locale-parity-pricing-${locale}.png`,fullPage:true});

  await proAction.click();await expect(page.locator('.pro-book-picker input[type=checkbox]')).toHaveCount(5);
  const optionCopy=await page.locator('.pro-book-picker .book-option-copy').allInnerTexts();
  expect(optionCopy).toHaveLength(5);expect(optionCopy.every(text=>text.trim().length>35)).toBe(true);
  expect(hasMojibake(optionCopy.join(' '))).toBe(false);
  if(locale==='ar')expect(optionCopy.every(hasArabic)).toBe(true);else expect(optionCopy.some(hasArabic)).toBe(false);
  await page.screenshot({animations:'disabled',path:`audit/screenshots/locale-parity-pro-picker-${locale}.png`,fullPage:true});
  await page.locator('.pro-book-picker input[value=nutrition]').check({force:true});
  await page.waitForFunction(()=>JSON.parse(sessionStorage.getItem('cc-draft')??'{}').book==='nutrition');
  const bookBefore=await page.locator('.book-picker-trigger').innerText();
  const selectedDraft=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('cc-draft')??'{}'));
  await page.locator('.language').click();
  await expect(page.locator('html')).toHaveAttribute('dir',locale==='en'?'rtl':'ltr');
  await page.waitForFunction(expected=>{
   const d=JSON.parse(sessionStorage.getItem('cc-draft')??'{}');
   return d.planId===expected.planId&&d.packageId==='Pro'&&d.book==='nutrition';
  },selectedDraft);
  const translatedBook=await page.locator('.book-picker-trigger').innerText();
  expect(translatedBook).not.toBe(bookBefore);expect(translatedBook.trim().length).toBeGreaterThan(10);
  const afterPricingToggle=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('cc-draft')??'{}'));
  expect(afterPricingToggle.answers).toEqual(answers);expect(afterPricingToggle.planId).toBe(firstDraft.planId);expect(afterPricingToggle.packageId).toBe('Pro');expect(afterPricingToggle.book).toBe('nutrition');

  const purchaseAction=page.locator('.price-card').nth(1).locator('.pricing-action');
  await expect(purchaseAction).toHaveAttribute('href',/^https:\/\/wa\.me\/201015501390\?text=/);
  await expect(purchaseAction).toHaveAttribute('target','_blank');
  await page.locator('.language').click();
  await expect(page.locator('html')).toHaveAttribute('dir',locale==='en'?'ltr':'rtl');
  const afterPurchaseToggle=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('cc-draft')??'{}'));
  expect(afterPurchaseToggle.answers).toEqual(answers);expect(afterPurchaseToggle.planId).toBe(firstDraft.planId);expect(afterPurchaseToggle.packageId).toBe('Pro');expect(afterPurchaseToggle.book).toBe('nutrition');
  expect(errors).toEqual([]);
 });
}
