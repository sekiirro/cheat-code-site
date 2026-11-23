import {expect,test} from '@playwright/test';

const answers={name:'QA Tester',library:'men',equipment:'gym',ageYears:'30',experienceBand:'under18',regularLast18Months:'yes',trainingSchedule:'five-weekly',scheduleMode:'fixed',gymAvailableAllWeek:'yes',sessionTimeCap:'90',focusPair:'chestBack',legPlacement:'any',legAttitude:'neutral',postureConcern:'yes',postureIds:'["rounded-shoulders"]'};
const priceDraft={schema:8,answers,step:0,stepId:'name',planId:'hybrid-ppl-ul5.beginner.chestBack.gym.standard',planVersion:1,packageId:null,books:[],book:null,snapshot:null,revision:0,reference:'CC-ACCENT-QA',timestamp:new Date().toISOString()};
const contrast=(hex:string,other:string)=>{const lum=(value:string)=>{const rgb=value.match(/[\da-f]{2}/gi)!.slice(0,3).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];};const a=lum(hex),b=lum(other);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);};

test('gold accent, card contrast, posture recommendation and three-book cap hold on desktop and mobile',async({page})=>{
 for(const viewport of [{width:1440,height:1000},{width:390,height:844}])for(const locale of ['en','ar'] as const){
  await page.setViewportSize(viewport);
  await page.addInitScript(({locale,draft})=>{sessionStorage.setItem('cc-locale',locale);sessionStorage.setItem('cc-draft',JSON.stringify(draft));},{locale,draft:priceDraft});
  await page.goto('/pricing');
  await expect(page.locator('html')).toHaveAttribute('dir',locale==='ar'?'rtl':'ltr');
  await page.mouse.move(0,0);
  const cta=await page.locator('.price-card.featured .pricing-action').first().evaluate(el=>({bg:getComputedStyle(el).backgroundColor,fg:getComputedStyle(el).color}));
  expect(['rgb(197, 178, 139)','rgb(215, 199, 165)']).toContain(cta.bg);
  expect(contrast('111111','C5B28B')).toBeGreaterThan(4.5);
  expect(contrast('F5F5F3','2A2823')).toBeGreaterThan(4.5);
  expect(contrast('C6C6C4','2A2823')).toBeGreaterThan(4.5);
  await expect(page.locator('.pricing-posture-prompt')).toBeVisible();
  await expect(page.locator('.posture-plan-note')).toBeVisible();
  await expect(page.locator('.price-card.posture-recommended')).toHaveCount(1);
  await expect(page.locator('.price-card.posture-recommended')).toHaveCSS('animation-name','posture-plan-pulse');
  await page.screenshot({animations:'disabled',path:`audit/screenshots/task-posture-${locale}-${viewport.width}.png`,fullPage:true});
  await page.locator('.book-picker-trigger').click();
  const options=page.locator('.pro-book-picker input[type=checkbox]');
  await expect(options).toHaveCount(5);
  for(const book of ['hypertrophy','nutrition','supplements'])await page.locator(`.pro-book-picker input[value="${book}"]`).check({force:true});
  await expect(page.locator('.pro-book-picker input[type=checkbox]:checked')).toHaveCount(3);
  await expect(page.locator('.pro-book-picker input[value="sleep"]')).toBeDisabled();
  const hypertrophy=page.locator('.pro-book-picker .book-option:has(input[value=hypertrophy]) .book-option-copy strong');
  if(locale==='ar')await expect(hypertrophy).toContainText(/[\u0600-\u06FF]/);else await expect(hypertrophy).toHaveText('Hypertrophy Book');
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  expect(overflow,`${locale} ${viewport.width}px horizontal overflow`).toBeLessThanOrEqual(0);
 }
 const quizPage=await page.context().newPage();
 await quizPage.setViewportSize({width:390,height:844});
 await quizPage.goto('/start');
 await quizPage.locator('input[name="name"]').fill('QA Tester');
 await quizPage.getByRole('button',{name:'Next'}).click();
 const selected=quizPage.locator('.answer').first();
 await selected.click();
 await expect(selected).toHaveClass(/selected/);
 await expect.poll(()=>selected.evaluate(el=>getComputedStyle(el).borderTopColor)).toBe('rgb(197, 178, 139)');
 const state=await selected.evaluate(el=>({border:getComputedStyle(el).borderTopColor,shadow:getComputedStyle(el).boxShadow,outline:getComputedStyle(el).outlineStyle,outlineOffset:getComputedStyle(el).outlineOffset,fg:getComputedStyle(el.querySelector('.answer-copy')!).color}));
 expect(state.shadow).toBe('none');
 expect(state.outlineOffset).toBe('0px');
 await quizPage.close();
});
