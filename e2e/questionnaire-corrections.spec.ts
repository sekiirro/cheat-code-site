import {test,expect} from '@playwright/test';

const completeAnswers:Record<string,string>={
 name:'Local Corrections Tester',library:'men',equipment:'gym',ageYears:'28',heightCm:'172.5',weightKg:'68.5',
 experienceBand:'18plus',regularLast18Months:'yes',dietConsistency:'no',goal:'hypertrophy',
 trainingSchedule:'five-weekly',scheduleMode:'fixed',sessionTimeCap:'90',focusPair:'chestBack',
 legPlacement:'separate',legAttitude:'love',postureConcern:'yes',postureIds:'["rounded-shoulders","anterior-pelvic-tilt"]',
};
async function seed(page:any,answers:Record<string,string>,stepId:string,locale='en'){
 await page.addInitScript(({initialAnswers,id,language}:any)=>{sessionStorage.setItem('cc-draft',JSON.stringify({schema:7,answers:initialAnswers,step:0,stepId:id,planId:null,planVersion:null,packageId:null,book:null,snapshot:null,revision:0,reference:'CC-CORRECTIONS',timestamp:'2026-10-22T00:00:00.000Z'}));sessionStorage.setItem('cc-locale',language);},{initialAnswers:answers,id:stepId,language:locale});
}

test('numeric answers use typing-friendly controls and retain decimals without wheel changes',async({page})=>{
 const answers={...completeAnswers};delete answers.ageYears;
 await seed(page,answers,'ageYears');await page.setViewportSize({width:390,height:844});await page.goto('/start');
 const age=page.locator('[name=ageYears]');await expect(age).toHaveAttribute('type','text');await expect(age).toHaveAttribute('inputmode','numeric');
 await age.fill('29');await age.focus();await page.mouse.wheel(0,500);await expect(age).toHaveValue('29');
 await expect(page.locator('input[type=number]')).toHaveCount(0);await page.locator('.next-action').click();
 const height=page.locator('[name=heightCm]'),weight=page.locator('[name=weightKg]');
 await expect(height).toHaveAttribute('inputmode','decimal');await expect(weight).toHaveAttribute('inputmode','decimal');
 await height.fill('172.5');await weight.fill('68.5');await page.locator('.next-action').click();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('age safety review waits until the full age answer is submitted',async({page})=>{
 const answers={...completeAnswers};delete answers.ageYears;
 await seed(page,answers,'ageYears');await page.goto('/start');
 const age=page.locator('[name=ageYears]');await age.fill('17');
 await expect(page).toHaveURL(/start/);await expect(age).toHaveValue('17');
 await page.locator('.next-action').click();await expect(page).toHaveURL(/no-match/);
 await expect(page.locator('.no-match-page h1')).toContainText('review your age');
});

test('experience bands remain explicit',async({page})=>{
 const answers={...completeAnswers};delete answers.experienceBand;
 await seed(page,answers,'experienceBand');await page.goto('/start');
 await expect(page.locator('input[name=experienceBand]')).toHaveCount(2);
 await expect(page.locator('.answer-copy')).toHaveText(['Less than 18 months','18 months or more']);
 await page.locator('input[name=experienceBand][value="18plus"]').check({force:true});
 await expect(page.locator('input[name=experienceBand][value="18plus"]')).toBeChecked();
});

test('focus choices are filtered to programs that exist in the selected library',async({page})=>{
 const focusAnswers={...completeAnswers,library:'women',trainingSchedule:'four-weekly',scheduleMode:'fixed',legPlacement:'any'};delete focusAnswers.focusPair;
 await seed(page,focusAnswers,'focusPair');await page.goto('/start');
 await expect(page.locator('input[name=focusPair]')).toHaveCount(1);
 await page.screenshot({animations:'disabled',path:'audit/screenshots/smart-options-filtered-focus-en.png',fullPage:true});
 const glutes=page.locator('.answer').filter({has:page.locator('input[value=glutesHamstrings]')});
 await expect(glutes).toContainText('Available in the women’s library');
 await glutes.click();await expect(page.locator('input[value=glutesHamstrings]')).toBeChecked();
});

test('postural cards are multi-select, accessible, and the removed pain answer cannot block results',async({page})=>{
 const answers={...completeAnswers};delete answers.postureConcern;delete answers.postureIds;answers.affectsTraining='yes';
 await seed(page,answers,'postureConcern');await page.setViewportSize({width:360,height:800});await page.goto('/start');
 await expect(page.locator('input[name=affectsTraining]')).toHaveCount(0);await expect(page.locator('#quiz-error')).toBeEmpty();
 await page.locator('input[name=postureConcern][value=yes]').check({force:true});
 await expect(page.locator('.posture-options legend')).toHaveText('Select all that apply.');
 await expect(page.locator('.posture-choice')).toHaveCount(3);await expect(page.locator('#quiz-error')).toBeEmpty();
 await page.locator('.next-action').click();await expect(page.locator('#quiz-error')).toContainText('Select at least one concern');
 await page.locator('.posture-choice').nth(0).click();await page.locator('.posture-choice').nth(1).click();
 const third=page.locator('.posture-options input[type=checkbox]').nth(2);await third.focus();await page.keyboard.press('Space');
 await expect(page.locator('.posture-options input[type=checkbox]:checked')).toHaveCount(3);await expect(page.locator('#quiz-error')).toBeEmpty();
 await page.locator('.next-action').click();await expect(page).toHaveURL(/results/);await expect(page.locator('.result-card')).toHaveCount(5);
 const saved=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('cc-draft')??'{}'));
 expect(saved.answers.affectsTraining).toBeUndefined();expect(saved.answers.postureIds).toBe('["rounded-shoulders","anterior-pelvic-tilt","scapular-winging"]');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('every result card buys its exact variant and keeps chosen posture add-ons',async({page})=>{
 await seed(page,completeAnswers,'postureConcern');await page.setViewportSize({width:360,height:800});await page.goto('/results');
 const cards=page.locator('.result-card');await expect(cards).toHaveCount(5);
 await expect(page.locator('.result-buy')).toHaveCount(5);
 const cardCopy=(await cards.allInnerTexts()).join(' ');expect(cardCopy).not.toMatch(/actual program cycle|dedicated leg days per cycle|needs program review|owner-confirmed|file mapping pending|not published/i);
 for(let index=0;index<2;index++){
  const card=cards.nth(index),expectedId=await card.getAttribute('data-plan-id'),expectedVersion=await card.getAttribute('data-plan-version');
  await card.locator('.result-buy').click();await expect(page).toHaveURL(/pricing/);
  const selected=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('cc-draft')??'{}'));
  expect(selected.planId).toBe(expectedId);expect(String(selected.planVersion)).toBe(expectedVersion);expect(selected.answers.postureIds).toBe(completeAnswers.postureIds);
  await page.goto('/results');await expect(page.locator('.result-buy')).toHaveCount(5);
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('Glutes & Hamstrings reaches the women Sculpt routes',async({page})=>{
 const women={...completeAnswers,library:'women',focusPair:'glutesHamstrings',trainingSchedule:'four-weekly',legPlacement:'any',legAttitude:'neutral'};
 await seed(page,women,'postureConcern');await page.goto('/results');
 await expect(page.locator('.result-card')).toHaveCount(2);await expect(page.locator('.result-brand').first()).toHaveText(/Sculpt Mode/i);await expect(page.locator('.result-subtitle')).toHaveCount(0);
});

for(const locale of ['en','ar'] as const){
 test(`posture choice cards fit a narrow screen (${locale})`,async({page})=>{
  await seed(page,completeAnswers,'postureConcern',locale);await page.setViewportSize({width:390,height:844});await page.goto('/start');
  await page.locator('input[name=postureConcern][value=yes]').check({force:true});
  await expect(page.locator('.question-panel .helper')).toHaveText(locale==='en'?"If you have a specific postural concern, you'll need the PRO package, which includes exercises and specialized corrective approaches tailored to your condition.":'\u0644\u0648 \u0643\u0640\u0627\u0646 \u0639\u0646\u062f\u0643 \u0627\u0646\u062d\u0631\u0627\u0641 \u0642\u0648\u0627\u0645\u064a \u0645\u0639\u064a\u0640\u0646 \u0648\u0642\u062a\u0647\u0627 \u0647\u062a\u062d\u062a\u0627\u062c \u062a\u0634\u062a\u0640\u0631\u0643 \u0641\u064a \u0628\u0640\u0627\u0642\u0629 \u0627\u0644\u0640 PRO \u0627\u0644\u0644\u064a \u0647\u064a\u0640\u0643\u0648\u0646 \u0641\u064a\u0647\u0627 \u062a\u0645\u0627\u0631\u064a\u0646 \u0648\u0639\u0644\u0627\u062c\u0627\u062a \u0645\u062a\u062e\u0635\u0635\u0647 \u0644\u062d\u0627\u0644\u062a\u0643');
  await expect(page.locator('.posture-choice')).toHaveCount(3);
  await page.screenshot({animations:'disabled',path:`audit/screenshots/posture-cards-${locale}-mobile.png`,fullPage:true});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(locale==='ar')expect(await page.locator('.posture-choice').first().evaluate(el=>getComputedStyle(el).fontFamily)).toContain('thmanyah Sans');
 });
}
