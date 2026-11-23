import {expect,test} from '@playwright/test';
import {mkdir} from 'node:fs/promises';

const screenshots='audit/screenshots/calculator-answer-hover';

for(const locale of ['en','ar'] as const){
 for(const width of [390,1440]){
  test(`calculator answer text stays readable on hover (${locale}, ${width}px)`,async({page})=>{
   await mkdir(screenshots,{recursive:true});
   await page.setViewportSize({width,height:900});
   await page.addInitScript(value=>sessionStorage.setItem('cc-locale',value),locale);
   await page.goto('/calorie-calculator');
   await expect(page.locator('html')).toHaveAttribute('dir',locale==='ar'?'rtl':'ltr');
   const cards=page.locator('.calc-question-panel .calc-answer');
   await expect(cards).toHaveCount(2);
   const first=cards.first();
   const answerText=first.locator('.answer-copy');
   await first.hover();
   await expect(first).toHaveCSS('background-color','rgb(29, 29, 29)');
   await expect(answerText).toHaveCSS('color','rgb(245, 245, 243)');
   const ratio=await page.evaluate(()=>{
    const text=getComputedStyle(document.querySelector('.calc-question-panel .calc-answer .answer-copy')!).color;
    const background=getComputedStyle(document.querySelector('.calc-question-panel .calc-answer')!).backgroundColor;
    const luminance=(rgb:string)=>{const c=rgb.match(/[\d.]+/g)!.slice(0,3).map(Number).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];};
    const [light,dark]=[luminance(text),luminance(background)].sort((a,b)=>b-a);
    return (light+.05)/(dark+.05);
   });
   expect(ratio).toBeGreaterThanOrEqual(4.5);
   await page.screenshot({path:`${screenshots}/calculator-${locale}-${width}-hover.png`,animations:'disabled'});
   await first.locator('input[type=radio]').check({force:true});
   await first.hover();
   await expect(first).toHaveCSS('color','rgb(245, 245, 243)');
   await page.screenshot({path:`${screenshots}/calculator-${locale}-${width}-selected-hover.png`,animations:'disabled'});
  });
 }
}
