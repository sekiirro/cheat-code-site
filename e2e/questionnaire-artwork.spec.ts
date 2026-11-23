import {test,expect,type Page} from '@playwright/test';
import fs from 'node:fs';

const shots='audit/questionnaire-responsive-v5';
fs.mkdirSync(shots,{recursive:true});
const answers={name:'Artwork Tester',library:'men',equipment:'home',homeEquipment:'yes',ageYears:'29',heightCm:'180',weightKg:'80',experienceBand:'18plus',regularLast18Months:'yes',dietConsistency:'no',goal:'hypertrophy',trainingSchedule:'four-weekly',scheduleMode:'rolling',gymAvailableAllWeek:'yes',sessionTimeCap:'90',focusPair:'chestBack',legPlacement:'any',legAttitude:'neutral',postureConcern:'no'};
const completeDraft={schema:7,answers,step:0,stepId:'name',planId:null,planVersion:null,packageId:null,book:null,snapshot:null,revision:0,reference:'CC-ARTWORK',timestamp:'2026-10-18T00:00:00.000Z'};
const emptyDraft={...completeDraft,answers:{},step:0,stepId:'name'};
const questionArt:Record<string,string>={name:'1',library:'2',equipment:'3',homeEquipment:'3',ageYears:'4',experienceBand:'5',regularLast18Months:'6',trainingSchedule:'7',scheduleMode:'8',gymAvailableAllWeek:'8',sessionTimeCap:'9',focusPair:'10',legPlacement:'11',legAttitude:'12',postureConcern:'13'};
const viewports=[{label:'1920x1080',width:1920,height:1080},{label:'1440x900',width:1440,height:900},{label:'768x1024',width:768,height:1024},{label:'430x844',width:430,height:844},{label:'390x844',width:390,height:844},{label:'375x812',width:375,height:812},{label:'320x760',width:320,height:760}];

async function seed(page:Page,locale:'en'|'ar',stage:'quiz'|'results',stepId='name',complete=true){
 const stepAnswers={...answers};
 if(stepId==='gymAvailableAllWeek'){stepAnswers.equipment='gym';delete stepAnswers.homeEquipment;}
 await page.goto('/');
 await page.evaluate(({draft,language})=>{sessionStorage.setItem('cc-locale',language);sessionStorage.setItem('cc-draft',JSON.stringify(draft));},{draft:stage==='results'?completeDraft:complete?{...completeDraft,answers:stepAnswers,stepId}:{...emptyDraft,stepId},language:locale});
 await page.goto(stage==='results'?'/results':'/start');
 await expect(page.locator('html')).toHaveAttribute('dir',locale==='ar'?'rtl':'ltr');
 await expect(page.locator('.stage-background')).toHaveAttribute('src','/media/questionnaire/background.png');
 await expect.poll(()=>page.locator('.stage-background').evaluate((image:HTMLImageElement)=>image.complete&&image.naturalWidth===1672&&image.naturalHeight===941)).toBe(true);
 await expect(page.locator('.stage-character')).toBeVisible();
 await expect.poll(()=>page.locator('.stage-character').evaluate((image:HTMLImageElement)=>Number(getComputedStyle(image).opacity))).toBeGreaterThan(.99);
 if(stage==='quiz'){
  await expect.poll(()=>page.locator('.question-panel').evaluate(el=>Number(getComputedStyle(el).opacity))).toBeGreaterThan(.99);
  await expect.poll(()=>page.locator('.question-panel h1').evaluate(el=>Number(getComputedStyle(el).opacity))).toBeGreaterThan(.99);
 }
}

test('question artwork follows the 13 stable question slots, with topic art for conditional follow-ups',async({page})=>{
 for(const [stepId,asset] of Object.entries(questionArt)){
  await seed(page,'en','quiz',stepId);
  await expect(page.locator('.stage-artwork')).toHaveAttribute('data-character',asset);
  await expect(page.locator('.stage-character')).toHaveAttribute('src',`/media/questionnaire/${asset}.png`);
  await expect.poll(()=>page.locator('.stage-character').evaluate((image:HTMLImageElement)=>image.complete&&image.naturalWidth>0)).toBe(true);
 }
});

test('language switching mirrors the character toward the questionnaire in both directions',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await seed(page,'en','quiz','name',false);
 const panel=page.locator('.quiz-content');
 const before=await panel.boundingBox();
 const figure=page.locator('.stage-character-frame');
 const figureBefore=await figure.boundingBox();
 expect(before!.x+before!.width/2).toBeGreaterThan(720);
 expect(figureBefore!.x+figureBefore!.width/2).toBeLessThan(720);
 await expect(page.locator('.stage-character')).toHaveCSS('scale','-1 1');
 await page.locator('.language').click();
 await expect(page.locator('html')).toHaveAttribute('dir','rtl');
 await expect(page.locator('.stage-background')).toHaveCSS('transform','matrix(-1, 0, 0, 1, 0, 0)');
 await expect(page.locator('.stage-character')).toHaveCSS('scale','none');
 await expect(page.locator('.question-panel h1')).toHaveCSS('transform','matrix(1, 0, 0, 1, 0, 0)');
 const after=await panel.boundingBox();
 const figureAfter=await figure.boundingBox();
 expect(after?.width).toBe(before?.width);
 expect(after!.x+after!.width/2).toBeLessThan(720);
 expect(figureAfter!.x+figureAfter!.width/2).toBeGreaterThan(720);
 expect(figureAfter?.width).toBe(figureBefore?.width);
 await page.locator('.language').click();
 await expect(page.locator('html')).toHaveAttribute('dir','ltr');
 await expect(page.locator('.stage-background')).toHaveCSS('transform','none');
 await expect(page.locator('.stage-character')).toHaveCSS('scale','-1 1');
});

for(const locale of ['en','ar'] as const){
 test(`artwork direction and responsive coverage ${locale}`,async({page})=>{
  for(const size of viewports){
   await page.setViewportSize({width:size.width,height:size.height});
   await seed(page,locale,'quiz','name',false);
   await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
   const geometry=await page.evaluate(()=>{
    const background=document.querySelector<HTMLImageElement>('.stage-background')!;
    const character=document.querySelector<HTMLImageElement>('.stage-character')!;
    const frame=document.querySelector<HTMLElement>('.stage-character-frame')!;
    const card=document.querySelector<HTMLElement>('.quiz-content')!;
    const bg=background.getBoundingClientRect(),figure=character.getBoundingClientRect(),frameBox=frame.getBoundingClientRect(),panel=card.getBoundingClientRect();
    return {scrollWidth:document.documentElement.scrollWidth,viewport:innerWidth,bg:{x:bg.x,y:bg.y,width:bg.width,height:bg.height,fit:getComputedStyle(background).objectFit,transform:getComputedStyle(background).transform},figure:{x:frameBox.x,y:frameBox.y,width:frameBox.width,height:frameBox.height,scale:getComputedStyle(character).scale,fit:getComputedStyle(character).objectFit,position:getComputedStyle(character).objectPosition,center:frameBox.x+frameBox.width/2},panel:{x:panel.x,y:panel.y,right:panel.right,bottom:panel.bottom},direction:getComputedStyle(document.documentElement).direction};
   });
   expect(geometry.scrollWidth,`horizontal scroll at ${size.label}`).toBeLessThanOrEqual(size.width);
   expect(geometry.bg).toMatchObject({x:0,y:0,width:size.width,fit:'cover'});
   expect(geometry.bg.height).toBeGreaterThanOrEqual(size.height);
   expect(geometry.direction).toBe(locale==='ar'?'rtl':'ltr');
   expect(geometry.bg.transform).toBe(locale==='ar'?'matrix(-1, 0, 0, 1, 0, 0)':'none');
   expect(geometry.figure.scale).toBe(locale==='en'?'-1 1':'none');
   if(size.width<=767){
    if(locale==='en'){
     const overlap=geometry.figure.y+geometry.figure.height-geometry.panel.y;
     expect(overlap).toBeGreaterThan(30);
     expect(overlap).toBeLessThan(52);
    }
    if(locale==='en')expect(geometry.figure.center).toBeLessThanOrEqual(size.width/2);
    else expect(geometry.figure.center).toBeGreaterThan(size.width/2);
    expect(geometry.figure.fit).toBe('cover');
    expect(geometry.figure.position).toContain('0%');
    const fade=await page.locator('.stage-character').evaluate(el=>getComputedStyle(el).maskImage||getComputedStyle(el).webkitMaskImage);
    expect(fade).toContain('linear-gradient');
   }
   else if(locale==='en')expect(geometry.figure.center).toBeLessThan((geometry.panel.x+geometry.panel.right)/2);
   else expect(geometry.figure.center).toBeGreaterThan((geometry.panel.x+geometry.panel.right)/2);
   if(viewports.some(item=>item.label===size.label)){
    await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    await page.screenshot({animations:'disabled',path:`${shots}/quiz-${locale}-${size.label}.png`});
   }
  }
  for(const size of [{label:'1440x900',width:1440,height:900},{label:'390x844',width:390,height:844}]){
   await page.setViewportSize(size);await seed(page,locale,'results');
   await expect(page.locator('.stage-artwork')).toHaveAttribute('data-character','result');
   await expect(page.locator('.stage-character')).toHaveAttribute('src','/media/questionnaire/result.png');
    const scale=await page.locator('.stage-character').evaluate(el=>getComputedStyle(el).scale);
   expect(scale).toBe(locale==='en'?'-1 1':'none');
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(size.width);
   await page.screenshot({animations:'disabled',path:`${shots}/results-${locale}-${size.label}.png`});
  }
 });
}
