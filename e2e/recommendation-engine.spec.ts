import {test,expect} from '@playwright/test';
import fs from 'node:fs';
fs.mkdirSync('audit/screenshots',{recursive:true});

const completeAnswers:Record<string,string>={name:'Engine V4 Tester',library:'men',equipment:'gym',ageYears:'29',heightCm:'180',weightKg:'80',experienceBand:'18plus',regularLast18Months:'yes',dietConsistency:'no',goal:'hypertrophy',trainingSchedule:'five-weekly',scheduleMode:'fixed',sessionTimeCap:'90',focusPair:'chestBack',legPlacement:'any',legAttitude:'neutral',postureConcern:'no'};
function savedDraft(answers:Record<string,string>,stepId:string|null=null,extra:Record<string,unknown>={}){return {schema:7,answers,step:0,stepId,planId:null,planVersion:null,packageId:null,book:null,snapshot:null,revision:0,reference:'CC-V4-TEST',timestamp:'2026-10-23T00:00:00.000Z',...extra};}
async function seed(page:any,answers:Record<string,string>,locale='en',stepId:string|null=null,extra:Record<string,unknown>={}){
 await page.addInitScript(({draft,language}:any)=>{sessionStorage.setItem('cc-draft',JSON.stringify(draft));sessionStorage.setItem('cc-locale',language);},{draft:savedDraft(answers,stepId,extra),language:locale});
}

test('same V4 engine returns every eligible fixed-five route and keeps the entire order context',async({page})=>{
 await seed(page,completeAnswers);await page.setViewportSize({width:1440,height:960});await page.goto('/results');
 const cards=page.locator('.result-card');await expect(cards).toHaveCount(5);
 await expect(page.locator('.result-brand').filter({hasText:'HYBRID CORE CODE'})).toHaveCount(3);
 await expect(page.locator('.result-subtitle')).toHaveCount(0);
 await expect(page.locator('.result-brand').filter({hasText:'HYPRID CORE CODE'})).toHaveCount(2);
 await expect(page.locator('.result-brand').filter({hasText:'ARNOLD SPLIT'})).toHaveCount(0);
 const arnoldCards=cards.filter({hasText:'HYPRID CORE CODE'});
 await expect(arnoldCards.filter({hasText:'Anterior / Posterior'})).toHaveCount(1);
 await expect(arnoldCards.filter({hasText:'Upper / Lower'})).toHaveCount(1);
 const internalCopy=(await cards.allInnerTexts()).join(' ');expect(internalCopy).not.toMatch(/score|asset-unmapped|source file|unpublished|needs program review/i);
 await page.screenshot({animations:'disabled',path:'audit/screenshots/v4-recommendations-en-desktop.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({animations:'disabled',path:'audit/screenshots/v4-recommendations-en-mobile.png',fullPage:true});
 await arnoldCards.first().locator('.result-buy').click();await expect(page).toHaveURL(/pricing/);await expect(page.locator('.split-summary strong')).toContainText('HYPRID CORE CODE');await page.goto('/results');await expect(cards).toHaveCount(5);const hybridCard=cards.filter({hasText:'HYBRID CORE CODE'}).first();await hybridCard.locator('.result-buy').click();await expect(page).toHaveURL(/pricing/);await expect(page.locator('.split-summary strong')).toContainText('HYBRID CORE CODE');await page.goto('/results');await expect(cards).toHaveCount(5);
 const selectedId=await cards.first().getAttribute('data-plan-id');await cards.first().locator('.result-buy').click();await expect(page).toHaveURL(/pricing/);
 await page.locator('.price-card').nth(1).locator('.pricing-action').click();await expect(page.locator('.pro-book-picker')).toBeVisible();
 const nutritionBook=page.locator('.pro-book-picker input[value=nutrition]');await expect(nutritionBook).toBeVisible();await nutritionBook.check();
 const proHref=await page.locator('.price-card').nth(1).locator('.pricing-action').getAttribute('href');expect(proHref).toMatch(/^https:\/\/wa\.me\//);
 let selected=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('cc-draft')??'{}'));
 expect(selected.planId).toBe(selectedId);expect(selected.packageId).toBe('Pro');expect(selected.book).toBe('nutrition');
 let message=new URL(proHref!).searchParams.get('text')!;expect(message).toContain('Pro');expect(message).toContain('6 ');expect(message).not.toContain(selectedId);expect(message).not.toContain('EGP');expect(message).not.toContain('500');
 await page.locator('.language').click();await expect(page.locator('html')).toHaveAttribute('dir','rtl');
 selected=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('cc-draft')??'{}'));expect(selected.planId).toBe(selectedId);expect(selected.packageId).toBe('Pro');expect(selected.book).toBe('nutrition');
});

test('women fixed Full Body 3 and rolling Full Body EOD remain separate recommendation routes',async({page})=>{
 const womenFixed={...completeAnswers,library:'women',equipment:'gym',trainingSchedule:'three-nonconsecutive',scheduleMode:'fixed',focusPair:'glutesHamstrings',legPlacement:'any',legAttitude:'neutral'};
 await seed(page,womenFixed);await page.setViewportSize({width:1280,height:900});await page.goto('/results');await expect(page.locator('.result-card')).toHaveCount(3);
 const fixedIds=await page.locator('.result-card').evaluateAll(nodes=>nodes.map(el=>el.getAttribute('data-plan-id')));
 expect(fixedIds.some(id=>id?.startsWith('sculpt-fb-fixed3.'))).toBe(true);expect(fixedIds.some(id=>id?.startsWith('sculpt-fb-eod3.'))).toBe(false);
 await expect(page.locator('.result-subtitle')).toHaveCount(0);
 const womenRolling={...womenFixed,scheduleMode:'rolling',gymAvailableAllWeek:'yes'};
 await seed(page,womenRolling);await page.goto('/results');await expect(page.locator('.result-card')).toHaveCount(3);
 const rollingIds=await page.locator('.result-card').evaluateAll(nodes=>nodes.map(el=>el.getAttribute('data-plan-id')));
 expect(rollingIds.some(id=>id?.startsWith('sculpt-fb-eod3.'))).toBe(true);expect(rollingIds.some(id=>id?.startsWith('sculpt-fb-fixed3.'))).toBe(false);
 const eod=page.locator('.result-card[data-plan-id^="sculpt-fb-eod3."]');await expect(eod).toBeVisible();await expect(page.locator('.result-subtitle')).toHaveCount(0);
 await page.screenshot({animations:'disabled',path:'audit/screenshots/v4-sculpt-eod-en.png',fullPage:true});
});

test('smart filtering hides unsupported choices and no-match explains a hard equipment gap early',async({page})=>{
 const early={...completeAnswers,library:'women',equipment:'gym',focusPair:'glutesHamstrings',trainingSchedule:'two-weekly',scheduleMode:'fixed'};
 await seed(page,early,'en','trainingSchedule');await page.goto('/start');
 await expect(page.locator('input[name=trainingSchedule][value=five-weekly]')).toHaveCount(0);
 await expect(page.locator('input[name=trainingSchedule][value=two-weekly]')).toBeVisible();
 const home={...completeAnswers,library:'men',equipment:'home',focusPair:'chestBack'};delete home.homeEquipment;
 await seed(page,home,'en','homeEquipment',{packageId:'Pro',book:'posture'});await page.goto('/start');
 await page.locator('input[name=homeEquipment][value=no]').check({force:true});await expect(page).toHaveURL(/no-match/);
 await expect(page.locator('.no-match-page h1')).toContainText('Both home equipment items');await expect(page.locator('.no-match-summary')).toContainText('missing at least one');
 let saved=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('cc-draft')??'{}'));expect(saved.packageId).toBe('Pro');expect(saved.book).toBe('posture');
 await page.locator('.no-match-page .pill').click();await expect(page).toHaveURL(/start/);await page.locator('input[name=homeEquipment][value=yes]').check({force:true});
 saved=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('cc-draft')??'{}'));expect(saved.answers.homeEquipment).toBe('yes');expect(saved.packageId).toBe('Pro');expect(saved.book).toBe('posture');
});

test('start over confirms before clearing the journey and preserves the current language',async({page})=>{
 await seed(page,completeAnswers,'en','review',{planId:'selected',planVersion:1,packageId:'Pro',book:'nutrition'});await page.goto('/review');
 await page.getByRole('button',{name:'Start over'}).click();await expect(page.getByRole('dialog')).toBeVisible();await page.getByRole('button',{name:'Cancel'}).click();
 expect((await page.evaluate(()=>JSON.parse(sessionStorage.getItem('cc-draft')??'{}'))).packageId).toBe('Pro');
 await page.getByRole('button',{name:'Start over'}).click();await page.getByRole('dialog').getByRole('button',{name:'Start over'}).click();await expect(page).toHaveURL(/start/);
 const saved=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('cc-draft')??'{}'));expect(saved.answers).toEqual({});expect(saved.planId).toBeNull();expect(saved.packageId).toBeNull();expect(await page.evaluate(()=>sessionStorage.getItem('cc-locale'))).toBe('en');
});
