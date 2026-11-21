import {test,expect} from '@playwright/test';
import fs from 'node:fs';
const shots='audit/screenshots';fs.mkdirSync(shots,{recursive:true});
for(const locale of ['en','ar'] as const){
 for(const mobile of [false,true]){
 test(`full journey ${locale} ${mobile?'mobile':'desktop'}`,async({page})=>{
  await page.setViewportSize(mobile?{width:390,height:844}:{width:1440,height:900});
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/');
  if(locale==='ar')await page.getByRole('button',{name:'Switch to Arabic'}).click();
  await page.evaluate(()=>document.fonts.ready);
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));await page.mouse.move(0,0);await page.screenshot({animations:'disabled',path:`${shots}/home-${locale}-${mobile?'mobile':'desktop'}.png`,fullPage:true});
  await expect(page.locator('html')).toHaveAttribute('dir',locale==='ar'?'rtl':'ltr');
  await expect(page.locator('.header-actions>.pill')).toHaveCount(0);await expect(page.locator('.hero-actions>.pill')).toHaveCount(2);
  const heroTypography=await page.locator('.home-wordmark').evaluate(el=>({family:getComputedStyle(el).fontFamily,weight:getComputedStyle(el).fontWeight}));expect(heroTypography.family).toMatch(/Manrope|Inter Variable/);expect(heroTypography.weight).toBe('900');
  const heroEdges=await page.evaluate(()=>{const side=document.documentElement.dir==='rtl'?'right':'left',copy=document.querySelector('.home-copy')!,box=copy.getBoundingClientRect(),style=getComputedStyle(copy),inset=Number.parseFloat(style[side==='right'?'paddingRight':'paddingLeft']),edge=(selector:string)=>document.querySelector(selector)!.getBoundingClientRect()[side as 'left'|'right'];return [side==='right'?box.right-inset:box.left+inset,...['.home-wordmark','.tagline','.hero-brief','.hero-actions'].map(edge)];});expect(Math.max(...heroEdges)-Math.min(...heroEdges)).toBeLessThan(5);
  if(locale==='ar'){const family=await page.locator('.tagline').evaluate(el=>getComputedStyle(el).fontFamily);expect(family).toContain('thmanyah Sans');}
  await page.locator('.hero-actions .pill').first().click();
  const next=async()=>{const submit=page.locator('button[type=submit]');const finalQuestion=await page.locator('input[name=postureConcern]').count()>0;const previous=await page.locator('.question-panel h1').innerText();await expect(submit).toBeEnabled();await submit.click();if(finalQuestion)await expect(page).toHaveURL(/results/);else{await expect(page.locator('.question-panel h1')).not.toHaveText(previous,{timeout:5000});await expect(submit).toBeEnabled();}};
  await page.locator('button[type=submit]').click();await expect(page.locator('[role=alert]')).not.toBeEmpty();
  await page.locator('[name=name]').fill(locale==='en'?'Local Journey Tester':'مستخدم اختبار محلي');await next();
  await page.locator('input[value=men]').check({force:true});await next();
  await page.locator('input[value=gym]').check({force:true});await next();
  await page.locator('[name=ageYears]').fill('26');await next();
  await page.locator('[name=heightCm]').fill('175');await page.locator('[name=weightKg]').fill('75');await next();
  await page.locator('input[name=experienceBand][value="18plus"]').check({force:true});await next();
  await page.locator('input[name=regularLast18Months][value=yes]').check({force:true});await next();
  await page.locator('input[name=dietConsistency][value=no]').check({force:true});await next();
  await page.locator('input[value=hypertrophy]').check({force:true});await next();
  await page.locator('input[value=four-weekly]').check({force:true});await next();
  await page.locator('input[value=fixed]').check();await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));await page.mouse.move(0,0);await page.screenshot({animations:'disabled',path:`${shots}/quiz-long-${locale}-${mobile?'mobile':'desktop'}.png`,fullPage:true});await next();
  await page.locator('input[value="90"]').check({force:true});await next();
  await expect.poll(()=>page.locator('video').evaluate((v:HTMLVideoElement)=>v.ended||v.currentTime>v.duration-.1),{timeout:12000}).toBe(true);
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));await page.mouse.move(0,0);await page.screenshot({animations:'disabled',path:`${shots}/quiz-${locale}-${mobile?'mobile':'desktop'}.png`,fullPage:true});
  // Mid-step locale switch must preserve both progress and previous answers.
  await page.locator('.language').click();await expect(page.locator('input[name=focusPair]')).toHaveCount(2);await page.locator('.language').click();
  await page.locator('input[value=chestBack]').check({force:true});await next();
  await page.locator('input[value=any]').check({force:true});await next();
  await page.locator('input[value=neutral]').check({force:true});await next();
  await page.locator('input[value=no]').check({force:true});
  if(locale==='ar'){const controls=await page.locator('.quiz-actions button').evaluateAll(nodes=>nodes.map(el=>({text:el.textContent,box:el.getBoundingClientRect().toJSON()})));expect(controls[0].box.x+controls[0].box.width/2).toBeLessThan(controls[1].box.x+controls[1].box.width/2);}
  await next();
  await expect(page).toHaveURL(/results/);await expect(page.locator('.result-card')).toHaveCount(3);
  const selectedCard=page.locator('.result-card').first();const selectedBrand=await selectedCard.locator('.result-brand').innerText();const selectedSplit=await selectedCard.locator('.result-split').innerText();
  await page.reload();await expect(page.locator('.result-card')).toHaveCount(3);
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));await page.mouse.move(0,0);await page.screenshot({animations:'disabled',path:`${shots}/results-${locale}-${mobile?'mobile':'desktop'}.png`,fullPage:true});
  await page.locator('.result-buy').first().click();
  await expect(page).toHaveURL(/pricing/);const summaryText=(await page.locator('.split-summary').innerText()).toLocaleLowerCase();expect(summaryText).toContain(selectedBrand.toLocaleLowerCase());expect(summaryText).toContain(selectedSplit.toLocaleLowerCase());
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));await page.mouse.move(0,0);await page.screenshot({animations:'disabled',path:`${shots}/pricing-${locale}-${mobile?'mobile':'desktop'}.png`,fullPage:true});
  await page.locator('.price-card .pricing-action').nth(1).click();
  await expect(page.locator('.pro-book-picker input[type=checkbox]')).toHaveCount(5);
  await page.locator('.price-card').nth(1).locator('.pricing-action').click();await expect(page.locator('.pro-book-picker')).toBeVisible();
  await page.locator('.pro-book-picker .book-option').last().click();await page.locator('.price-card').nth(1).locator('.pricing-action').click();
  await expect(page).toHaveURL(/review/);await expect(page.getByTestId('whatsapp-draft')).toHaveAttribute('aria-disabled','true');await expect(page.locator('.selection-details')).not.toContainText('not-authored');
  await page.locator('.consent input').check();
  const href=await page.getByTestId('whatsapp-draft').getAttribute('href');const url=new URL(href!);const draft=url.searchParams.get('text')!;
  expect(url.origin+url.pathname).toBe('https://wa.me/201015501390');expect(draft).toContain('Pro');expect(draft).toContain('عايز');expect(draft.toLocaleLowerCase()).toContain(selectedBrand.toLocaleLowerCase());expect(draft).toContain('متقدم');expect(draft).toContain('الصدر والظهر');expect(draft).toContain('نسخة الجيم');expect(draft).toContain('قياسي');expect(draft).toContain('٤ أيام في الأسبوع');expect(draft).toContain('6 شهور');expect(draft).toContain('كتاب النوم والتعافي');expect(draft).not.toContain('500');expect(draft).not.toContain('175');expect(draft).not.toContain('75');expect(draft).not.toContain('CC-V4-TEST');expect(draft).not.toContain('undefined');
  // Inspect URL only. Never navigate to WhatsApp or transmit the draft.
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));await page.mouse.move(0,0);await page.screenshot({animations:'disabled',path:`${shots}/review-${locale}-${mobile?'mobile':'desktop'}.png`,fullPage:true});
  for(const route of ['faq','about']){await page.goto('/'+route);await page.evaluate(()=>document.fonts.ready);await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));if(route==='faq')await expect(page.locator('.faq-page>.pill')).toHaveCount(0);else{await expect(page.locator('.about-reveal .pill')).toHaveCount(0);await expect(page.locator('.about-final .pill')).toHaveCount(0);}await page.mouse.move(0,0);await page.screenshot({animations:'disabled',path:`${shots}/${route}-${locale}-${mobile?'mobile':'desktop'}.png`,fullPage:route!=='about'});}
  await expect(page.locator('video')).toHaveCount(1);
  await page.goto('/faq');await expect(page.locator('video')).toHaveCount(0);
  expect(errors).toEqual([]);
 });
 }
}
test('women Home Full Body fixed route is visible while its local workout files remain unmapped',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/start');
 const next=async()=>{const submit=page.locator('button[type=submit]');const finalQuestion=await page.locator('input[name=postureConcern]').count()>0;const previous=await page.locator('.question-panel h1').innerText();await expect(submit).toBeEnabled();await submit.click();if(finalQuestion)await expect(page).toHaveURL(/results/);else{await expect(page.locator('.question-panel h1')).not.toHaveText(previous,{timeout:5000});await expect(submit).toBeEnabled();}};
 await page.locator('[name=name]').fill('Sculpt Home Tester');await next();await page.locator('input[value=women]').check({force:true});await next();
 await page.locator('input[value=home]').check({force:true});await next();await expect(page.locator('input[name=homeEquipment]')).toHaveCount(2);await page.locator('input[name=homeEquipment][value=yes]').check({force:true});await next();
 await page.locator('[name=ageYears]').fill('27');await next();await page.locator('[name=heightCm]').fill('168');await page.locator('[name=weightKg]').fill('65');await next();
 await page.locator('input[name=experienceBand][value="18plus"]').check({force:true});await next();await page.locator('input[name=regularLast18Months][value=yes]').check({force:true});await next();
 await page.locator('input[name=dietConsistency][value=no]').check({force:true});await next();await page.locator('input[value=hypertrophy]').check({force:true});await next();
 await page.locator('input[value=three-nonconsecutive]').check({force:true});await next();await page.locator('input[value=fixed]').check({force:true});await next();
 await page.locator('input[value="90"]').check({force:true});await next();await page.locator('input[value=glutesHamstrings]').check({force:true});await next();
 await page.locator('input[value=any]').check({force:true});await next();await page.locator('input[value=neutral]').check({force:true});await next();
 await page.locator('input[name=postureConcern][value=no]').check({force:true});await next();
 await expect(page).toHaveURL(/results/);await expect(page.locator('.result-card')).toHaveCount(3);
 await expect(page.locator('.result-brand').first()).toContainText('Cave Code');await expect(page.locator('.result-split').filter({hasText:'Full Body'})).toHaveCount(2);await expect(page.locator('.result-subtitle')).toHaveCount(0);
 await expect(page.locator('.result-buy')).toHaveCount(3);await expect(page.locator('.result-card').filter({hasText:/file mapping pending|owner-confirmed|needs program review|actual program cycle/i})).toHaveCount(0);
});

test('home equipment no answer offers change and contact without a false gym match',async({page})=>{
 const answers={name:'No Gear Tester',library:'men',equipment:'home',homeEquipment:'yes',ageYears:'30',heightCm:'180',weightKg:'80',experienceBand:'18plus',regularLast18Months:'yes',dietConsistency:'no',goal:'hypertrophy',trainingSchedule:'four-weekly',scheduleMode:'fixed',sessionTimeCap:'90',focusPair:'chestBack',legPlacement:'any',legAttitude:'neutral',postureConcern:'no'};
 await page.addInitScript(a=>{sessionStorage.setItem('cc-locale','en');sessionStorage.setItem('cc-draft',JSON.stringify({schema:7,answers:a,step:3,stepId:'homeEquipment',planId:null,planVersion:null,packageId:null,book:null,snapshot:null,revision:0,reference:'CC-NOGEAR',timestamp:'2026-10-18T00:00:00.000Z'}));},answers);
 await page.goto('/start');await expect(page.locator('input[name=homeEquipment]')).toHaveCount(2);await page.locator('input[value=no]').check({force:true});
 await expect(page).toHaveURL(/no-match/);await expect(page.locator('.no-match-page h1')).toHaveText('Both home equipment items are required.');await expect(page.locator('.no-match-summary')).toContainText('missing at least one');await expect(page.locator('.no-match-page a')).toHaveAttribute('href',/wa\.me/);
 await page.locator('.no-match-page .pill').click();await expect(page).toHaveURL(/start/);await expect(page.locator('input[name=homeEquipment]')).toHaveCount(2);
});

test('rolling gym unavailability opens an editable no-match with consultation',async({page})=>{
 const answers={name:'Gap Tester',library:'men',equipment:'gym',ageYears:'30',heightCm:'170',weightKg:'68',experienceBand:'18plus',regularLast18Months:'yes',dietConsistency:'no',goal:'hypertrophy',trainingSchedule:'four-weekly',scheduleMode:'rolling',sessionTimeCap:'90',focusPair:'chestBack',legPlacement:'any',legAttitude:'neutral',postureConcern:'no'};
 await page.addInitScript(a=>{sessionStorage.setItem('cc-locale','en');sessionStorage.setItem('cc-draft',JSON.stringify({schema:7,answers:a,step:0,stepId:'gymAvailableAllWeek',planId:null,planVersion:null,packageId:null,book:null,snapshot:null,revision:0,reference:'CC-GAP',timestamp:'2026-10-18T00:00:00.000Z'}));},answers);
 await page.setViewportSize({width:1440,height:1000});await page.goto('/start');await expect(page.locator('input[name=gymAvailableAllWeek]')).toHaveCount(2);await page.locator('input[name=gymAvailableAllWeek][value=no]').check({force:true});await expect(page).toHaveURL(/no-match/);await expect(page.locator('.no-match-page h1')).toHaveText('Your gym schedule leaves no matching rolling plan.');await expect(page.locator('.no-match-summary')).toContainText('4 days per week');await expect(page.locator('.no-match-page a')).toHaveAttribute('href',/wa\.me/);await page.screenshot({animations:'disabled',path:'audit/screenshots/uncovered-gap-en-desktop.png',fullPage:true});await page.locator('.language').click();await expect(page.locator('.no-match-page h1')).not.toContainText('Your gym schedule');await page.screenshot({animations:'disabled',path:'audit/screenshots/uncovered-gap-ar-desktop.png',fullPage:true});await expect(page.locator('.no-match-page a')).toHaveAttribute('href',/wa\.me/);await page.setViewportSize({width:390,height:844});await expect(page.locator('.no-match-page a')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({animations:'disabled',path:'audit/screenshots/uncovered-gap-ar-mobile.png',fullPage:true});
});


test('responsive, reduced-motion, media failure, keyboard and persistence',async({page})=>{
 await page.goto('/results');await expect(page).toHaveURL(/start/);
 await page.locator('[name=name]').fill('A very long local tester name for checking keyboard and wrapping');
 await page.keyboard.press('Enter');await expect(page.locator('.answer')).toHaveCount(2);
 await page.reload();await expect(page.locator('.answer')).toHaveCount(2);
 for(const width of [320,390,768,1440,1487]){await page.setViewportSize({width,height:900});for(const path of ['/','/start','/pricing','/faq','/review']){await page.goto(path);const size=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,view:innerWidth}));expect(size.scroll<=size.view,`horizontal overflow at ${width}px on ${path}: ${size.scroll}/${size.view}`).toBe(true);}}
 await page.setViewportSize({width:844,height:390});await page.goto('/start');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/about');await expect(page.locator('.founder-copy section')).toHaveCount(3);
 await page.route('**/media/*.mp4',r=>r.abort());await page.goto('/');await expect(page.locator('.hero-actions .pill').first()).toBeVisible();await expect(page.locator('.portal img')).toBeVisible();
 await page.setViewportSize({width:390,height:844});await expect(page.locator('.menu-toggle')).toHaveCount(0);await expect(page.locator('header nav a')).toHaveCount(3);await expect(page.locator('header nav a').first()).toBeVisible();await expect(page.locator('header nav a').last()).toBeVisible();
});
test('start CTA resumes the first unanswered step and resets with Clear',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/');await expect(page.locator('.header-actions>.pill')).toHaveCount(0);await expect(page.locator('.hero-actions>.pill')).toHaveCount(2);
 const measure=async()=>page.evaluate(()=>{const side=document.documentElement.dir==='rtl'?'right':'left',copy=document.querySelector('.home-copy')!,box=copy.getBoundingClientRect(),style=getComputedStyle(copy),inset=Number.parseFloat(style[side==='right'?'paddingRight':'paddingLeft']),edge=(selector:string)=>document.querySelector(selector)!.getBoundingClientRect()[side as 'left'|'right'];return [side==='right'?box.right-inset:box.left+inset,...['.home-wordmark','.tagline','.hero-brief','.hero-actions'].map(edge)];});
 expect(Math.max(...await measure())-Math.min(...await measure())).toBeLessThan(5);
 await page.locator('.language').click();await expect(page.locator('html')).toHaveAttribute('dir','rtl');await page.evaluate(()=>document.fonts.ready);expect(Math.max(...await measure())-Math.min(...await measure())).toBeLessThan(5);
 await page.locator('.hero-actions>.pill').first().click();await page.locator('[name=name]').fill('Resume Check');await page.locator('button[type=submit]').click();await expect(page.locator('.question-panel>.eyebrow')).toContainText('02');
 await page.locator('.brand').click();await expect(page.locator('.hero-actions>.pill')).toHaveCount(2);await page.locator('.hero-actions>.pill').first().click();await expect(page.locator('.question-panel>.eyebrow')).toContainText('02');
 await page.reload();await expect(page.locator('.question-panel>.eyebrow')).toContainText('02');await page.locator('.clear-button').click();await page.getByRole('dialog').getByRole('button').last().click();await expect(page.locator('.question-panel>.eyebrow')).toContainText('01');
 await page.locator('.brand').click();await expect(page.locator('.hero-actions>.pill')).toHaveCount(2);await expect(page.locator('.header-actions>.pill')).toHaveCount(0);
});
test('pricing boomerang endpoints repeat, pause and route cleanup',async({page})=>{
 await page.goto('/pricing');await page.locator('video').evaluate(async(v:HTMLVideoElement)=>{if(v.readyState<1)await new Promise(r=>v.addEventListener('loadedmetadata',r,{once:true}));});
 for(let i=0;i<2;i++){
  await page.locator('video').evaluate((v:HTMLVideoElement)=>{v.currentTime=v.duration-.15;void v.play();});
  await page.waitForTimeout(500);const before=await page.locator('video').evaluate((v:HTMLVideoElement)=>v.currentTime);await page.waitForTimeout(800);const after=await page.locator('video').evaluate((v:HTMLVideoElement)=>v.currentTime);expect(after).toBeLessThan(before);
  await page.waitForTimeout(5000);expect(await page.locator('video').evaluate((v:HTMLVideoElement)=>v.paused)).toBe(false);
 }
 await page.getByRole('button',{name:'Pause motion',exact:true}).click();expect(await page.locator('video').evaluate((v:HTMLVideoElement)=>v.paused)).toBe(true);
 await page.goto('/faq');await expect(page.locator('video')).toHaveCount(0);
});
test('About scrub, sequential reveals and reverse scrolling',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.goto('/about');
 await expect.poll(()=>page.locator('video').evaluate((v:HTMLVideoElement)=>v.currentSrc)).toContain('about-scrub.webm');
 for(const fraction of [.08,.18,.31,.48]){await page.evaluate(f=>window.scrollTo(0,innerHeight*6*f),fraction);await page.waitForTimeout(70);}
 await page.evaluate(()=>window.scrollTo(0,innerHeight*6*.3));
 await expect.poll(()=>page.locator('video').evaluate((v:HTMLVideoElement)=>v.currentTime),{timeout:8000}).toBeGreaterThan(3);
 for(const [index,fraction] of [[0,.70],[1,.82],[2,.96]]){
  await page.evaluate(f=>window.scrollTo(0,innerHeight*6*f),fraction);
  await expect.poll(()=>page.locator('.about-reveal').nth(index).evaluate(el=>Number(getComputedStyle(el).opacity))).toBeGreaterThan(.7);
 }
 await page.mouse.move(0,0);await page.screenshot({animations:'disabled',path:`${shots}/about-founder-desktop.png`});await page.screenshot({animations:'disabled',path:'audit/fixes/after-about-founder-en-desktop.png'});
 await page.locator('.language').click();await expect.poll(()=>page.evaluate(()=>Array.from(document.fonts).some(face=>face.family.includes('thmanyah Serif Display')&&face.status==='loaded'))).toBe(true);await page.mouse.move(0,0);await page.screenshot({animations:'disabled',path:'audit/fixes/after-about-founder-ar-desktop.png'});
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>window.scrollTo(0,innerHeight*6*.96));await expect.poll(()=>page.locator('.about-reveal').nth(2).evaluate(el=>Number(getComputedStyle(el).opacity))).toBeGreaterThan(.7);await page.mouse.move(0,0);await page.screenshot({animations:'disabled',path:'audit/fixes/after-about-founder-ar-mobile.png'});
 await page.locator('.language').click();await page.mouse.move(0,0);await page.screenshot({animations:'disabled',path:'audit/fixes/after-about-founder-en-mobile.png'});
 await page.setViewportSize({width:1440,height:900});await page.evaluate(()=>window.scrollTo(0,innerHeight*6*.96));
 await page.evaluate(()=>window.scrollTo(0,0));
 await expect.poll(()=>page.locator('.about-hero').evaluate(el=>Number(getComputedStyle(el).opacity))).toBeGreaterThan(.95);
 await expect.poll(()=>page.locator('video').evaluate((v:HTMLVideoElement)=>v.currentTime)).toBeLessThan(.3);
 for(const fraction of [.94,.08,.82,.03,.94]){await page.evaluate(f=>window.scrollTo(0,innerHeight*6*f),fraction);await page.waitForTimeout(18);}
 await expect.poll(()=>page.locator('video').evaluate((v:HTMLVideoElement)=>v.currentTime),{timeout:8000}).toBeGreaterThan(6.5);
 await page.evaluate(()=>window.scrollTo(0,innerHeight*6*.04));await expect.poll(()=>page.locator('video').evaluate((v:HTMLVideoElement)=>v.currentTime),{timeout:8000}).toBeLessThan(1);
 await page.goto('/faq');await expect(page.locator('video')).toHaveCount(0);await page.goto('/about');await expect(page.locator('video')).toHaveCount(1);
 await page.evaluate(()=>window.scrollTo(0,innerHeight*6*.82));await expect.poll(()=>page.locator('.about-reveal').nth(1).evaluate(el=>Number(getComputedStyle(el).opacity))).toBeGreaterThan(.7);
});
test('keyboard-only journey to review and checked handoff URL',async({page})=>{
 await page.goto('/start');
 await expect(page.locator('[name=name]')).toBeVisible();
 for(let i=0;i<15;i++){if(await page.locator('[name=name]').evaluate(el=>el===document.activeElement))break;await page.keyboard.press('Tab');}
 await expect(page.locator('[name=name]')).toBeFocused();await page.keyboard.type('Keyboard Local Tester');await page.keyboard.press('Enter');await expect(page.locator('h1')).toBeFocused();
 const choice=async(index=0)=>{await expect(page.locator('.question-panel h1')).toBeFocused();await page.keyboard.press('Tab');for(let i=0;i<index;i++)await page.keyboard.press('ArrowDown');await page.keyboard.press('Space');await page.keyboard.press('Enter');await expect.poll(()=>page.evaluate(()=>document.activeElement?.matches('.question-panel h1')||document.activeElement?.matches('main'))).toBe(true);};
 await choice(); // men
 await choice(); // gym
 await expect(page.locator('.question-panel h1')).toBeFocused();await page.keyboard.press('Tab');await page.keyboard.type('26');await page.keyboard.press('Enter');await expect(page.locator('.question-panel h1')).toBeFocused();
 await page.keyboard.press('Tab');await page.keyboard.type('175');await page.keyboard.press('Tab');await page.keyboard.type('75');await page.keyboard.press('Enter');await expect(page.locator('.question-panel h1')).toBeFocused();
 await choice(1); // 18 months or more
 await choice(); // consistent training
 await choice(1); // diet plan: no
 await choice(); // muscle gain
 await choice(3); // four fixed days
 await choice(); // fixed schedule mode
 await choice(1); // standard session duration
 await choice(); // chest and back
 await choice(1); // legs mixed with other muscle groups
 await choice(); // enjoys leg training
 await choice(1); // no postural concern
 await expect(page).toHaveURL(/results/);await expect.poll(()=>page.locator('.result-card').count()).toBeGreaterThan(0);
 await expect(page.locator('main')).toBeFocused();const firstProgram=page.locator('.result-buy').first();for(let i=0;i<40;i++){if(await firstProgram.evaluate(el=>el===document.activeElement))break;await page.keyboard.press('Tab');}await expect(firstProgram).toBeFocused();await page.keyboard.press('Enter');
 await expect(page).toHaveURL(/pricing/);
 await expect(page.locator('main')).toBeFocused();
 for(let i=0;i<15;i++){if(await page.locator('.price-card .pricing-action').first().evaluate(el=>el===document.activeElement))break;await page.keyboard.press('Tab');}
 await expect(page.locator('.price-card .pricing-action').first()).toBeFocused();await page.keyboard.press('Enter');
 await expect(page).toHaveURL(/review/);
 for(let i=0;i<20;i++){if(await page.locator('.consent input').evaluate(el=>el===document.activeElement))break;await page.keyboard.press('Tab');}
 await expect(page.locator('.consent input')).toBeFocused();await page.keyboard.press('Space');
 const href=await page.getByTestId('whatsapp-draft').getAttribute('href');expect(new URL(href!).searchParams.get('text')).toContain('Keyboard Local Tester');
});
test('skip link stays offscreen until keyboard focus',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/start');await expect(page.locator('[name=name]')).toBeVisible();
 await page.locator('.language').click();
 expect(await page.locator('.skip').evaluate(el=>el.getBoundingClientRect().bottom)).toBeLessThan(0);
});
test('hidden-tab lifecycle and About controller cleanup',async({page})=>{
 await page.addInitScript(()=>{
  const request=window.requestAnimationFrame.bind(window),cancel=window.cancelAnimationFrame.bind(window),pending=new Set<number>();
  Object.assign(window,{ccPendingFrames:pending,ccMaxFrames:0});
  window.requestAnimationFrame=fn=>{const id=request(ts=>{pending.delete(id);fn(ts);});pending.add(id);(window as any).ccMaxFrames=Math.max((window as any).ccMaxFrames,pending.size);return id;};
  window.cancelAnimationFrame=id=>{pending.delete(id);cancel(id);};
 });
 await page.goto('/');await expect.poll(()=>page.locator('video').evaluate((v:HTMLVideoElement)=>v.currentTime)).toBeGreaterThan(.1);
 const visibility=async(hidden:boolean)=>page.evaluate(value=>{Object.defineProperty(document,'hidden',{configurable:true,value});document.dispatchEvent(new Event('visibilitychange'));},hidden);
 await visibility(true);expect(await page.locator('video').evaluate((v:HTMLVideoElement)=>v.paused)).toBe(true);
 await visibility(false);await expect.poll(()=>page.locator('video').evaluate((v:HTMLVideoElement)=>v.paused)).toBe(false);
 await page.goto('/about');await expect.poll(()=>page.evaluate(()=>(window as any).ccPendingFrames.size)).toBe(0);await page.waitForTimeout(360);await page.evaluate(()=>{(window as any).ccMaxFrames=0;});
 await page.evaluate(()=>window.scrollTo(0,innerHeight*6*.3));await expect.poll(()=>page.evaluate(()=>(window as any).ccPendingFrames.size)).toBe(1);expect(await page.evaluate(()=>(window as any).ccMaxFrames)).toBeLessThanOrEqual(1);
 await visibility(true);await expect.poll(()=>page.evaluate(()=>(window as any).ccPendingFrames.size)).toBe(0);
 await visibility(false);await expect.poll(()=>page.evaluate(()=>(window as any).ccPendingFrames.size)).toBe(1);
 await page.locator('header a[href="/faq"]').first().click();await expect.poll(()=>page.evaluate(()=>(window as any).ccPendingFrames.size)).toBe(0);
});
