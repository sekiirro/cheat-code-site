import {test,expect} from '@playwright/test';
import fs from 'node:fs';

fs.mkdirSync('audit/screenshots',{recursive:true});
const hasArabic=(value:string)=>/[\u0600-\u06ff]/u.test(value);
const hasMojibake=(value:string)=>/[\u00c0-\u00ff](?:\u00c0|\u00d8|\u00d9|\u00e2|\u00c2)/u.test(value);

for(const locale of ['en','ar'] as const){
 test(`FAQ, About copy, typography and layout (${locale})`,async({page})=>{
  await page.addInitScript(value=>{sessionStorage.setItem('cc-locale',value);sessionStorage.removeItem('cc-draft');},locale);
  await page.setViewportSize({width:1440,height:900});
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/faq');
  await page.evaluate(()=>document.fonts.ready);
  await expect(page.locator('html')).toHaveAttribute('lang',locale==='en'?'en':'ar-EG');
  await expect(page.locator('html')).toHaveAttribute('dir',locale==='en'?'ltr':'rtl');
  await expect(page.locator('.faq-row')).toHaveCount(12);
  const faq=await page.locator('.faq-row').evaluateAll(rows=>rows.map(row=>({question:row.querySelector('h2')?.textContent??'',paragraphs:Array.from(row.querySelectorAll('p'),p=>p.textContent??'')})));
  expect(faq.every(row=>row.question.trim().length>15&&row.paragraphs.length>0&&row.paragraphs.every(p=>p.trim().length>25))).toBe(true);
  expect(faq.reduce((sum,row)=>sum+row.paragraphs.length,0)).toBeGreaterThanOrEqual(faq.length);
  const faqCopy=faq.map(row=>row.question+' '+row.paragraphs.join(' ')).join(' ');
  expect(hasMojibake(faqCopy)).toBe(false);
  if(locale==='ar')expect(hasArabic(faqCopy)).toBe(true);else expect(hasArabic(faqCopy)).toBe(false);
  await page.screenshot({animations:'disabled',path:`audit/screenshots/locale-parity-faq-${locale}.png`,fullPage:true});

  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/about');
  await page.evaluate(()=>document.fonts.ready);
  const about=page.locator('.founder-copy section').first();
  await expect(about.locator('h2')).toHaveText(locale==='en'?'What is Cheat Code?':'يعني إيه Cheat Code؟');
  await expect(about.locator('p')).toHaveCount(5);
  const aboutCopy=await about.innerText();
  expect(hasMojibake(aboutCopy)).toBe(false);
  if(locale==='ar')expect(hasArabic(aboutCopy)).toBe(true);else expect(hasArabic(aboutCopy)).toBe(false);
  await page.screenshot({animations:'disabled',path:`audit/screenshots/locale-parity-about-${locale}.png`,fullPage:true});

  const typography=await page.evaluate(()=>{
   const root=getComputedStyle(document.documentElement).fontFamily;
   const h=getComputedStyle(document.querySelector('.founder-copy h2')!).fontFamily;
   const p=getComputedStyle(document.querySelector('.founder-copy p:not(.about-tagline)')!).fontFamily;
   return {root,heading:h,body:p,loaded:Array.from(document.fonts).filter(face=>face.family.toLowerCase().includes('thmanyah')).map(face=>({family:face.family,status:face.status}))};
  });
  if(locale==='ar'){
   expect(typography.root).toContain('thmanyah Sans');
   expect(typography.heading).toContain('thmanyah Serif Display');
   expect(typography.body).toContain('thmanyah Serif Text');
   for(const family of ['thmanyah Sans','thmanyah Serif Display','thmanyah Serif Text'])expect(typography.loaded.some(face=>face.family===family&&face.status==='loaded')).toBe(true);
  }else expect(typography.root).toMatch(/Manrope|Inter Variable/);

  for(const width of [320,360,390,430]){
   await page.setViewportSize({width,height:844});await page.goto('/faq');await page.evaluate(()=>document.fonts.ready);
   const layout=await page.evaluate(()=>({width:document.documentElement.scrollWidth,viewport:innerWidth,links:Array.from(document.querySelectorAll('header nav a'),el=>({height:el.getBoundingClientRect().height,visible:(el as HTMLElement).getClientRects().length>0})),answerSize:Number.parseFloat(getComputedStyle(document.querySelector('.faq-row p')!).fontSize)}));
   expect(layout.width,`FAQ overflow at ${width}px (${locale})`).toBeLessThanOrEqual(width);
   expect(layout.links).toHaveLength(3);expect(layout.links.every(link=>link.visible&&link.height>=44)).toBe(true);
   expect(layout.answerSize).toBeGreaterThanOrEqual(16);
   if(width===390)await page.screenshot({animations:'disabled',path:`audit/screenshots/locale-parity-faq-${locale}-mobile.png`,fullPage:true});
  }
  expect(errors).toEqual([]);
 });
}


test('FAQ answers remain complete, with keyboard-accessible disclosure',async({page})=>{
 await page.goto('/faq');
 const trigger=page.locator('.faq-trigger').first();
 const answer=page.locator('#faq-answer-0');
 await expect(trigger).toHaveAttribute('aria-expanded','true');
 await expect(answer).toContainText('Cheat Code');
 await trigger.click();
 await expect(trigger).toHaveAttribute('aria-expanded','false');
 await expect(answer).toHaveAttribute('aria-hidden','true');
 await expect.poll(()=>answer.evaluate(el=>el.getBoundingClientRect().height)).toBe(0);
 await trigger.focus();await page.keyboard.press('Space');
 await expect(trigger).toHaveAttribute('aria-expanded','true');
 await expect(answer).toContainText('Cheat Code');
});
