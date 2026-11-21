import {test,expect,type Page} from '@playwright/test';
import fs from 'node:fs';

const answers={
 name:'Production Build Tester',library:'men',equipment:'gym',ageYears:'29',heightCm:'180',weightKg:'80',
 experienceBand:'18plus',regularLast18Months:'yes',dietConsistency:'no',goal:'hypertrophy',
 trainingSchedule:'five-weekly',scheduleMode:'fixed',sessionTimeCap:'90',focusPair:'chestBack',
 legPlacement:'any',legAttitude:'neutral',postureConcern:'no',
};
const emptyDraft={schema:7,answers:{},step:0,stepId:'name',planId:null,planVersion:null,packageId:null,book:null,snapshot:null,revision:0,reference:'CC-PROD001',timestamp:'2026-10-23T00:00:00.000Z'};
const output='audit/production-build';
const internalCustomerLabels=/provisional|unpublished|not published|missing (?:program )?file|file mapping|asset.?unmapped|not authored|metadata only|needs review|pending owner|fulfillment|\u0645\u0628\u062f\u0626\u064a|\u063a\u064a\u0631 \u0645\u0646\u0634\u0648\u0631|\u0631\u0628\u0637 \u0627\u0644\u0645\u0644\u0641|\u0628\u064a\u0627\u0646\u0627\u062a \u0641\u0642\u0637/i;
fs.mkdirSync(output,{recursive:true});

test('the production build serves Food Swapper and its public food database',async({page})=>{
 const base=process.env.CHEAT_TEST_BASE_URL??'http://127.0.0.1:4173';
 const origin=new URL(base).origin,databaseRequests:string[]=[],pageErrors:string[]=[];
 page.on('request',request=>{if(request.url().includes('/foodswap/foods.json'))databaseRequests.push(request.url());});
 page.on('pageerror',error=>pageErrors.push(error.message));
 await page.route('**/*',async route=>{
  if(new URL(route.request().url()).origin!==origin){await route.abort();return;}
  await route.continue();
 });
 await page.goto(new URL('/food-swapper',base).toString());
 await expect(page.getByRole('heading',{name:'Food Swapper'})).toBeVisible();
 await expect(page.getByTestId('food-swap-record-count')).toContainText('2,000');
 expect(databaseRequests).toHaveLength(1);
 expect(pageErrors).toEqual([]);
});

async function openBuiltResults(page:Page,selectedAnswers:Record<string,string>){
 const base=process.env.CHEAT_TEST_BASE_URL??'http://127.0.0.1:4173';
 const origin=new URL(base).origin,externalRequests:string[]=[],pageErrors:string[]=[];
 await page.route('**/*',async route=>{
  const url=route.request().url();
  if(new URL(url).origin!==origin){externalRequests.push(url);await route.abort();return;}
  await route.continue();
 });
 page.on('pageerror',error=>pageErrors.push(error.message));
 await page.addInitScript(({draft,answers:chosen}:any)=>{
  sessionStorage.setItem('cc-draft',JSON.stringify({...draft,answers:chosen}));
  sessionStorage.setItem('cc-locale','en');
 },{draft:emptyDraft,answers:selectedAnswers});
 await page.setViewportSize({width:1440,height:960});
 await page.goto(new URL('/results',base).toString());
 await expect(page.locator('.result-card').first()).toBeVisible();
 return {externalRequests,pageErrors};
}

test('the built bundle recommends from the approved V4 route rules without remote runtime services',async({page})=>{
 const {externalRequests,pageErrors}=await openBuiltResults(page,answers);
 const cards=page.locator('.result-card');
 await expect(cards).toHaveCount(5);
 await expect(page.locator('.result-brand').filter({hasText:'HYBRID CORE CODE'})).toHaveCount(3);
 await expect(page.locator('.result-subtitle')).toHaveCount(0);
 await expect(page.locator('.result-brand').filter({hasText:'HYPRID CORE CODE'})).toHaveCount(2);
 await expect(page.locator('.result-brand').filter({hasText:'ARNOLD SPLIT'})).toHaveCount(0);
 await page.screenshot({animations:'disabled',path:`${output}/production-v4-men-five-day.png`,fullPage:true});
 expect(externalRequests).toEqual([]);
 expect(pageErrors).toEqual([]);
});

test('every displayed eligible recommendation reaches pricing and WhatsApp without exposing file status, and package rules remain intact',async({page})=>{
 const {externalRequests,pageErrors}=await openBuiltResults(page,answers);
 const ids=await page.locator('.result-card').evaluateAll(nodes=>nodes.map(el=>el.getAttribute('data-plan-id')));
 expect(ids).toHaveLength(5);
 expect(ids.some(id=>id?.startsWith('hybrid-ppl-tl5.'))).toBe(true);
 expect((await page.locator('.result-list').innerText())).not.toMatch(internalCustomerLabels);

 const priceCards=page.locator('.price-card');
 let packagesVerified=false;

 const verifyWhatsApp=async(packageName:string,card:any)=>{
  const handoff=card.locator('.pricing-action');
  await expect(handoff).toHaveAttribute('target','_blank');
  const href=await handoff.getAttribute('href');
  expect(href).toMatch(/^https:\/\/wa\.me\/201015501390\?text=/);
  const url=new URL(href!);
  const decodedMessage=url.searchParams.get('text')??'';
  expect(decodedMessage).toContain(packageName);
  expect(decodedMessage).not.toMatch(internalCustomerLabels);
 };

 // Exercise Buy Now for each visible recommendation, including mapped and unmapped variants.
 for(let index=0;index<ids.length;index++){
  const card=page.locator('.result-card').nth(index);
  expect((await card.innerText())).not.toMatch(internalCustomerLabels);
  await card.locator('.result-buy').click();
  await expect(page).toHaveURL(/pricing/);
  expect((await page.locator('.pricing-content').innerText())).not.toMatch(internalCustomerLabels);
  expect((await page.locator('.split-summary').innerText())).not.toMatch(internalCustomerLabels);
  if(!packagesVerified){
   const packageNames=await priceCards.locator('h2').allTextContents();
   const prices=await priceCards.locator('.price bdi').allTextContents();
   expect(packageNames).toEqual(['Plus','Pro','Max']);
   expect(prices.map(Number)).toEqual([300,500,1000]);
   await expect(priceCards.nth(0).locator('.package-guide-book')).toBeVisible();
   await expect(priceCards.nth(1).locator('.book-picker-panel input[name="pro-handbook"]')).toHaveCount(5);
   await expect(priceCards.nth(2).locator('.package-books li')).toHaveCount(5);
   packagesVerified=true;
  }
  await priceCards.nth(0).locator('.pricing-action').click();
  await verifyWhatsApp('Plus',priceCards.nth(0));
  await page.goto(new URL('/results',process.env.CHEAT_TEST_BASE_URL??'http://127.0.0.1:4173').toString());
  await expect(page.locator('.result-card').first()).toBeVisible();
 }

 // Continue an explicitly unmapped route through Pro, then Max.
 await page.locator('.result-card[data-plan-id^="hybrid-ppl-tl5."] .result-buy').click();
 await expect(page).toHaveURL(/pricing/);
 const pro=priceCards.nth(1);
 await pro.locator('.pricing-action').click();
 await expect(page).toHaveURL(/pricing/);
 await expect(pro.locator('.book-picker-trigger')).toHaveAttribute('aria-expanded','true');
 await pro.locator('input[name="pro-handbook"][value="nutrition"]').check({force:true});
 await verifyWhatsApp('Pro',pro);
 await page.goto(new URL('/results',process.env.CHEAT_TEST_BASE_URL??'http://127.0.0.1:4173').toString());
 await page.locator('.result-card[data-plan-id^="hybrid-ppl-tl5."] .result-buy').click();
 await expect(page).toHaveURL(/pricing/);
 await expect(priceCards.nth(2).locator('.package-books li')).toHaveCount(5);
 await verifyWhatsApp('Max',priceCards.nth(2));
 expect(externalRequests).toEqual([]);
 expect(pageErrors).toEqual([]);
});

test('the built rules keep Sculpt Mode fixed Full Body 3 separate from rolling EOD',async({page})=>{
 const fixedAnswers={...answers,library:'women',trainingSchedule:'three-nonconsecutive',scheduleMode:'fixed',focusPair:'glutesHamstrings'};
 const {externalRequests,pageErrors}=await openBuiltResults(page,fixedAnswers);
 const fixedIds=await page.locator('.result-card').evaluateAll(nodes=>nodes.map(el=>el.getAttribute('data-plan-id')));
 expect(fixedIds).toHaveLength(3);
 expect(fixedIds.some(id=>id?.startsWith('sculpt-fb-fixed3.'))).toBe(true);
 expect(fixedIds.some(id=>id?.startsWith('sculpt-fb-eod3.'))).toBe(false);
 await page.screenshot({animations:'disabled',path:`${output}/production-sculpt-fixed-three-day.png`,fullPage:true});
 expect(externalRequests).toEqual([]);
 expect(pageErrors).toEqual([]);
});

test('the built rules recommend Sculpt Mode Full Body EOD on its separate rolling route',async({page})=>{
 const rollingAnswers={...answers,library:'women',trainingSchedule:'three-nonconsecutive',scheduleMode:'rolling',focusPair:'glutesHamstrings',gymAvailableAllWeek:'yes'};
 const {externalRequests,pageErrors}=await openBuiltResults(page,rollingAnswers);
 const rollingIds=await page.locator('.result-card').evaluateAll(nodes=>nodes.map(el=>el.getAttribute('data-plan-id')));
 expect(rollingIds).toHaveLength(3);
 expect(rollingIds.some(id=>id?.startsWith('sculpt-fb-eod3.'))).toBe(true);
 expect(rollingIds.some(id=>id?.startsWith('sculpt-fb-fixed3.'))).toBe(false);
 await expect(page.locator('.result-card[data-plan-id^="sculpt-fb-eod3."]')).toBeVisible();await expect(page.locator('.result-subtitle')).toHaveCount(0);
 await page.screenshot({animations:'disabled',path:`${output}/production-sculpt-full-body-eod.png`,fullPage:true});
 expect(externalRequests).toEqual([]);
 expect(pageErrors).toEqual([]);
});
