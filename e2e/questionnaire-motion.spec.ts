import {test,expect,type Page} from '@playwright/test';
import fs from 'node:fs';

const shots='audit/questionnaire-motion-v1';
fs.mkdirSync(shots,{recursive:true});

const emptyDraft={schema:7,answers:{},step:0,stepId:'name',planId:null,planVersion:null,packageId:null,book:null,snapshot:null,revision:0,reference:'CC-MOTION',timestamp:'2026-11-04T00:00:00.000Z'};
const flow=[
 {id:'library',value:'men',art:'2'},
 {id:'equipment',value:'gym',art:'3'},
 {id:'ageYears',value:'29',art:'4'},
 {id:'experienceBand',value:'18plus',art:'5'},
 {id:'regularLast18Months',value:'yes',art:'6'},
 {id:'trainingSchedule',value:'four-weekly',art:'7'},
 {id:'scheduleMode',value:'fixed',art:'8'},
 {id:'sessionTimeCap',value:'90',art:'9'},
 {id:'focusPair',value:'chestBack',art:'10'},
 {id:'legPlacement',value:'mixed',art:'11'},
 {id:'legAttitude',value:'neutral',art:'12'},
 {id:'postureConcern',value:'no',art:'13'},
];

async function start(page:Page,locale:'en'|'ar',mobile:boolean){
 await page.setViewportSize(mobile?{width:390,height:844}:{width:1440,height:900});
 await page.goto('/');
 await page.evaluate(({draft,language})=>{sessionStorage.setItem('cc-locale',language);sessionStorage.setItem('cc-draft',JSON.stringify(draft));},{draft:emptyDraft,language:locale});
 await page.goto('/start');
 await expect(page.locator('html')).toHaveAttribute('dir',locale==='ar'?'rtl':'ltr');
 await expect(page.locator('.stage-artwork')).toHaveAttribute('data-character','1');
 await expect(page.locator('.stage-character')).toHaveAttribute('src','/media/questionnaire/1.png');
 await expect.poll(()=>page.locator('.stage-character').evaluate((image:HTMLImageElement)=>image.complete&&image.naturalWidth>0&&Number(getComputedStyle(image).opacity)>.99)).toBe(true);
 await expect.poll(()=>page.locator('.question-panel').evaluate(el=>Number(getComputedStyle(el).opacity))).toBeGreaterThan(.99);
 await expect.poll(()=>page.locator('.question-panel h1').evaluate(el=>Number(getComputedStyle(el).opacity))).toBeGreaterThan(.99);
}

async function nextTo(page:Page,art:string){
 await expect(page.locator('.next-action')).toBeEnabled();
 const before=await page.locator('.quiz-content').evaluate(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y+window.scrollY}});
 await page.locator('.next-action').click();
 await expect(page.locator('.stage-artwork')).toHaveAttribute('data-character',art);
 await expect(page.locator('.stage-character').last()).toHaveAttribute('src',`/media/questionnaire/${art}.png`);
 await expect(page.locator('.next-action')).toBeEnabled();
 const after=await page.locator('.quiz-content').evaluate(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y+window.scrollY}});
 expect(after.x).toBe(before.x);
 expect(after.y).toBe(before.y);
 await expect.poll(()=>page.locator('.stage-character').last().evaluate((image:HTMLImageElement)=>image.complete&&Number(getComputedStyle(image).opacity)>.99)).toBe(true);
}

for(const locale of ['en','ar'] as const){
 test(`animated onboarding completes all 13 questions in ${locale}`,async({page})=>{
  const mobile=locale==='ar';
  await start(page,locale,mobile);
  await page.screenshot({animations:'disabled',path:`${shots}/start-${locale}-${mobile?'390x844':'1440x900'}.png`});

  await page.locator('[name="name"]').fill('Motion Tester');
  const staticBackground=await page.locator('.stage-background').evaluate(el=>({opacity:getComputedStyle(el).opacity,transform:getComputedStyle(el).transform,rect:(()=>{const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()}));
  await page.locator('.next-action').click();
  await expect.poll(()=>page.locator('.question-panel').first().evaluate(el=>Number(getComputedStyle(el).opacity))).toBeLessThan(.99);
  const exitX=await page.locator('.question-panel').first().evaluate(el=>new DOMMatrixReadOnly(getComputedStyle(el).transform).m41);
  expect(exitX*(locale==='en'?1:-1)).toBeLessThan(0);
  await page.waitForTimeout(75);
  if(locale==='en')await page.screenshot({animations:'disabled',path:`${shots}/transition-en-1440x900.png`});
  else await page.screenshot({animations:'disabled',path:`${shots}/transition-ar-390x844.png`});
  expect(await page.locator('.stage-background').evaluate(el=>({opacity:getComputedStyle(el).opacity,transform:getComputedStyle(el).transform,rect:(()=>{const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()}))).toEqual(staticBackground);
  await expect(page.locator('.stage-artwork')).toHaveAttribute('data-character','2');
  await expect(page.locator('.next-action')).toBeEnabled();
  await page.locator('.back-action').click();
  await expect(page.locator('.stage-artwork')).toHaveAttribute('data-character','1');
  await expect(page.locator('.next-action')).toBeEnabled();
  await expect(page.locator('[name="name"]')).toHaveValue('Motion Tester');
  await page.locator('.next-action').click();
  await expect(page.locator('.stage-artwork')).toHaveAttribute('data-character','2');
  await expect(page.locator('.next-action')).toBeEnabled();

  for(let index=0;index<flow.length;index++){
   const {id,value,art}=flow[index];
   await expect(page.locator('.stage-artwork')).toHaveAttribute('data-character',art);
   if(id==='ageYears')await page.locator('[name="ageYears"]').fill(value);
   else await page.locator(`input[name="${id}"][value="${value}"]`).check({force:true});
   if(index<flow.length-1)await nextTo(page,flow[index+1].art);
  }
  await expect(page.locator('.question-panel .eyebrow bdi')).toHaveText('13 / 13');
  await page.screenshot({animations:'disabled',path:`${shots}/question-13-${locale}-${mobile?'390x844':'1440x900'}.png`});
  await page.locator('.next-action').click();
  await expect(page).toHaveURL(/results/);
  await expect(page.locator('.stage-artwork')).toHaveAttribute('data-character','result');
  await expect(page.locator('.stage-character')).toHaveAttribute('src','/media/questionnaire/result.png');
  await expect(page.locator('.stage-character')).toBeVisible();
  await expect.poll(()=>page.locator('.stage-character').evaluate((image:HTMLImageElement)=>image.complete&&Number(getComputedStyle(image).opacity)>.99)).toBe(true);
  await page.screenshot({animations:'disabled',path:`${shots}/results-${locale}-${mobile?'390x844':'1440x900'}.png`});
 });
}

test('reduced motion keeps a short fade and removes directional travel',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await start(page,'en',false);
 await page.locator('[name="name"]').fill('Reduced Motion');
 await page.locator('.next-action').click();
 await expect(page.locator('.stage-artwork')).toHaveAttribute('data-character','2');
 await page.waitForTimeout(35);
 const current=await page.locator('.question-panel').first().evaluate(el=>({opacity:Number(getComputedStyle(el).opacity),transform:new DOMMatrixReadOnly(getComputedStyle(el).transform)}));
 expect(current.opacity).toBeGreaterThan(0);
 expect(current.opacity).toBeLessThan(1);
 expect(current.transform.m41).toBe(0);
 expect(current.transform.m42).toBe(0);
 await expect(page.locator('.next-action')).toBeEnabled();
});
