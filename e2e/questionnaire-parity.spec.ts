import {test,expect,type Locator} from '@playwright/test';
import fs from 'node:fs';

fs.mkdirSync('audit/screenshots',{recursive:true});
const hasArabic=(value:string)=>/[\u0600-\u06ff]/u.test(value);
const hasMojibake=(value:string)=>/[\u00c0-\u00ff](?:\u00c0|\u00d8|\u00d9|\u00e2|\u00c2)/u.test(value);
async function checkAnswerContrast(panel:Locator){
 const ratios=await panel.locator('.answer').evaluateAll(nodes=>{
  const luminance=(rgb:string)=>{const c=rgb.match(/[\d.]+/g)!.slice(0,3).map(Number).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];};
  const contrast=(a:string,b:string)=>{const [light,dark]=[luminance(a),luminance(b)].sort((x,y)=>y-x);return (light+.05)/(dark+.05);};
  return nodes.map(node=>{const card=node as HTMLElement,style=getComputedStyle(card),bg=style.backgroundImage==='none'?[style.backgroundColor]:style.backgroundImage.match(/rgb\([^)]*\)/g)??[style.backgroundColor];return {text:Math.min(...bg.map(color=>contrast(getComputedStyle(card.querySelector('.answer-copy')!).color,color))),number:contrast(getComputedStyle(card.querySelector('.choice-number')!).color,bg.at(-1)!),icon:contrast(getComputedStyle(card.querySelector('.check')!).color,bg.at(-1)!),backgroundImage:style.backgroundImage,backgroundColor:style.backgroundColor,foreground:getComputedStyle(card.querySelector('.answer-copy')!).color};});
 });
 for(const [index,ratio] of ratios.entries()){expect(ratio.text,`answer ${index+1} text contrast ${JSON.stringify(ratio)}`).toBeGreaterThanOrEqual(4.5);expect(ratio.number,`answer ${index+1} number contrast`).toBeGreaterThanOrEqual(4.5);expect(ratio.icon,`answer ${index+1} icon contrast`).toBeGreaterThanOrEqual(3);}
}

for(const locale of ['en','ar'] as const){
 test(`questionnaire questions, answers, helpers, validation and state (${locale})`,async({page})=>{
  await page.addInitScript(value=>{sessionStorage.setItem('cc-locale',value);sessionStorage.removeItem('cc-draft');},locale);
  await page.setViewportSize({width:1440,height:900});
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/start');await page.evaluate(()=>document.fonts.ready);
  await expect(page.locator('html')).toHaveAttribute('dir',locale==='en'?'ltr':'rtl');
  const totalQuestions=14;
  const textByQuestion:string[]=[];
  const submit=page.locator('.quiz-actions button[type=submit]');
  for(let step=0;step<totalQuestions;step++){
   const panel=page.locator('.question-panel').last();
   const title=await panel.locator('h1').innerText();
   const helper=await panel.locator('.helper').innerText();
   const options=await panel.locator('.answer').allInnerTexts();
   await checkAnswerContrast(panel);
   const content=[title,helper,...options].join(' ');
   expect(content.trim().length).toBeGreaterThan(0);
   expect(hasMojibake(content),`mojibake in ${locale} question ${step+1}`).toBe(false);
   if(locale==='ar')expect(hasArabic(content),`Arabic copy missing in question ${step+1}`).toBe(true);
   else expect(hasArabic(content),`Arabic leaked into English question ${step+1}`).toBe(false);
   textByQuestion.push(content);
   if(await panel.locator('[name=ageYears]').count()){
    const age=panel.locator('[name=ageYears]');await expect(age).toHaveAttribute('type','text');await expect(age).toHaveAttribute('inputmode','numeric');
   }
   await expect(panel.locator('[name=heightCm],[name=weightKg]')).toHaveCount(0);
   if(await panel.locator('input[name=experienceBand]').count())await expect(panel.locator('input[name=experienceBand]')).toHaveCount(2);

   if(step===9){
    await page.screenshot({animations:'disabled',path:`audit/screenshots/locale-parity-questionnaire-${locale}.png`,fullPage:true});
    const before=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('cc-draft')??'{}'));
    await page.locator('.language').click();
    await expect(page.locator('html')).toHaveAttribute('dir',locale==='en'?'rtl':'ltr');
    const after=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('cc-draft')??'{}'));
    expect(after.answers).toEqual(before.answers);expect(after.step).toBe(before.step);
    expect(after.planId).toBe(before.planId);expect(after.packageId).toBe(before.packageId);expect(after.book).toBe(before.book);
    await page.locator('.language').click();
    await expect(page.locator('html')).toHaveAttribute('dir',locale==='en'?'ltr':'rtl');
   }

   await submit.click();
   await expect(page.locator('#quiz-error')).not.toBeEmpty();
   const errorText=await page.locator('#quiz-error').innerText();
   expect(hasMojibake(errorText)).toBe(false);
   if(locale==='ar')expect(hasArabic(errorText)).toBe(true);else expect(hasArabic(errorText)).toBe(false);

   const radios=panel.locator('input[type=radio]');
   if(await radios.count()){
    const names=await radios.evaluateAll(nodes=>Array.from(new Set(nodes.map(node=>(node as HTMLInputElement).name))));
    const name=names[0];
    if(name==='equipment')await panel.locator('input[value=home]').check({force:true});
    else if(name==='postureConcern'){await panel.locator('input[value=yes]').check({force:true});await expect(panel.locator('.posture-options legend')).toHaveText(locale==='en'?'Select all that apply.':'اختار كل اللي ينطبق عليك.');await expect(panel.getByText(locale==='en'?'Select all that apply.':'اختار كل اللي ينطبق عليك.',{exact:true})).toHaveCount(1);await panel.locator('.posture-options input[type=checkbox]').nth(0).check({force:true});await panel.locator('.posture-options input[type=checkbox]').nth(2).check({force:true});}
    else await panel.locator(`input[name="${name}"]`).first().check({force:true});
    await page.waitForTimeout(250);
    await checkAnswerContrast(panel);
   }else{
    const fields=panel.locator('.input-label input');
    const count=await fields.count();
    const fieldNames=await fields.evaluateAll(nodes=>nodes.map(node=>(node as HTMLInputElement).name));
    if(fieldNames.includes('name'))await panel.locator('[name=name]').fill('Parity Tester');
    else if(fieldNames.includes('ageYears'))await panel.locator('[name=ageYears]').fill('27');
    else throw new Error(`Unexpected questionnaire input at step ${step+1} (${count} fields).`);
   }
   await expect(submit).toBeVisible();await submit.click();
   if(step<totalQuestions-1){await expect(page.locator('.question-panel').last().locator('h1')).not.toHaveText(title,{timeout:5000});await expect(submit).toBeEnabled();}
  }
  await expect(page).toHaveURL(/results/);
  expect(textByQuestion).toHaveLength(totalQuestions);
  expect(errors).toEqual([]);
 });
}
test('question transition locks rapid submit, then resumes and supports back navigation',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/start');
 await page.locator('[name=name]').fill('Transition Lock Tester');
 const submit=page.locator('.quiz-actions button[type=submit]');
 await submit.click();
 await page.evaluate(()=>document.querySelector<HTMLButtonElement>('.quiz-actions button[type=submit]')?.click());
 await expect(page.locator('input[name=library]')).toHaveCount(2);
 await expect(page.locator('input[name=ageYears]')).toHaveCount(0);
 await expect(submit).toBeEnabled();
 await page.locator('input[value=men]').check({force:true});
 await expect(page.locator('input[name=library]')).toHaveCount(2);
 await expect(page.locator('input[name=equipment]')).toHaveCount(0);
 await submit.click();
 await expect(page.locator('input[name=equipment]')).toHaveCount(2);
 await expect(submit).toBeEnabled();
 await page.locator('.quiz-actions .text-button').click();
 await expect(page.locator('input[name=library]')).toHaveCount(2);
 await expect(submit).toBeEnabled();
});
