import {expect,test} from '@playwright/test';

const widths=[320,360,375,390,430,767,768,1023,1024,1280,1440];

test('pricing cards keep catalog order and fit responsive widths in both locales',async({page})=>{
 await page.setViewportSize({width:1024,height:900});
 await page.addInitScript(()=>{sessionStorage.setItem('cc-locale','en');sessionStorage.setItem('cc-draft',JSON.stringify({
  schema:7,answers:{name:'Pricing Tester',library:'men',equipment:'gym',ageYears:'30',experienceBand:'under18',regularLast18Months:'yes',trainingSchedule:'five-weekly',scheduleMode:'fixed',gymAvailableAllWeek:'yes',sessionTimeCap:'90',focusPair:'chestBack',legPlacement:'any',legAttitude:'neutral',postureConcern:'no'},
  step:0,stepId:'name',planId:'hybrid-ppl-ul5.beginner.chestBack.gym.standard',planVersion:1,packageId:null,book:null,snapshot:null,revision:0,reference:'CC-PRICINGTEST',timestamp:new Date().toISOString(),
 }));});
 await page.goto('/pricing');
 for(const locale of ['en','ar'] as const){
  if((await page.locator('html').getAttribute('dir'))!==(locale==='ar'?'rtl':'ltr'))await page.locator('.language').click();
  await expect(page.locator('html')).toHaveAttribute('dir',locale==='ar'?'rtl':'ltr');
  for(const width of widths){
   await page.setViewportSize({width,height:900});
   await page.evaluate(()=>document.fonts.ready);
   const layout=await page.evaluate(()=>{
    const cards=[...document.querySelectorAll<HTMLElement>('.price-card')].map(card=>({
     name:card.querySelector('h2')?.textContent?.trim()??'',
     left:card.getBoundingClientRect().left,
     top:card.getBoundingClientRect().top,
     right:card.getBoundingClientRect().right,
     width:card.getBoundingClientRect().width,
    })).sort((a,b)=>innerWidth<768?a.top-b.top:a.left-b.left);
    return {scrollWidth:document.documentElement.scrollWidth,clientWidth:document.documentElement.clientWidth,cards};
   });
   expect(layout.scrollWidth,`${locale} horizontal overflow at ${width}px`).toBeLessThanOrEqual(layout.clientWidth);
   expect(layout.cards.map(card=>card.name)).toEqual(width<768||locale==='en'?['Plus','Pro','Max']:['Max','Pro','Plus']);
   for(const card of layout.cards){
    expect(card.left,`${locale} ${card.name} left edge at ${width}px`).toBeGreaterThanOrEqual(-1);
    expect(card.right,`${locale} ${card.name} right edge at ${width}px`).toBeLessThanOrEqual(width+1);
    expect(card.width,`${locale} ${card.name} width at ${width}px`).toBeGreaterThan(0);
   }
  }
  const priceLayout=await page.locator('.price-card .price').first().evaluate(el=>({dir:getComputedStyle(el).direction,numberDir:getComputedStyle(el.querySelector('bdi')!).direction}));
  if(locale==='ar')expect(priceLayout).toEqual({dir:'rtl',numberDir:'ltr'});

  const picker=page.locator('.price-card').filter({has:page.locator('h2', {hasText:'Pro'})}).locator('.book-picker-trigger');
  if(await picker.getAttribute('aria-expanded')!=='true')await picker.click();
  const options=page.locator('.book-option');
  await expect(options).toHaveCount(5);
  for(const title of await options.locator('.book-option-copy strong').allTextContents()){
   expect(title).not.toMatch(/[?\uFFFD]{2,}/);
   if(locale==='ar')expect(title).toMatch(/[\u0600-\u06FF]/);
  }
  await expect(picker).toHaveAttribute('aria-expanded','true');
  const posture=page.locator('.price-card').filter({has:page.locator('h2',{hasText:'Max'})}).locator('.posture-guide-picker select');
  await expect(posture).toBeVisible();
  if(locale==='ar')await expect(page.locator('.posture-guide-picker')).toContainText(/[\u0600-\u06FF]/);
  await posture.selectOption('rounded-shoulders');
  await expect(posture).toHaveValue('rounded-shoulders');
 }
});
