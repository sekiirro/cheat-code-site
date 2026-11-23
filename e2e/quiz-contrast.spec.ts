import {expect,test} from '@playwright/test';
import {mkdir} from 'node:fs/promises';

const screenshots='audit/screenshots/task-2';

for(const locale of ['en','ar'] as const){
 for(const width of [375,1440]){
  test(`quiz answer states meet contrast in ${locale} at ${width}px`,async({page})=>{
   await mkdir(screenshots,{recursive:true});
   await page.setViewportSize({width,height:width<768?844:900});
   await page.addInitScript(value=>sessionStorage.setItem('cc-locale',value),locale);
   await page.goto('/start');
   await expect(page.locator('html')).toHaveAttribute('dir',locale==='ar'?'rtl':'ltr');
   await page.locator('[name=name]').fill('Contrast Check');
   await page.locator('.quiz-actions button[type=submit]').click();
   await expect(page.locator('.question-panel').last().locator('.answer')).toHaveCount(2);
   const cards=page.locator('.question-panel').last().locator('.answer');
   const ratios=await cards.evaluateAll(nodes=>{
    const luminance=(rgb:string)=>{
     const channels=rgb.match(/[\d.]+/g)!.slice(0,3).map(Number).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
     return .2126*channels[0]+.7152*channels[1]+.0722*channels[2];
    };
    const contrast=(a:string,b:string)=>{const [light,dark]=[luminance(a),luminance(b)].sort((x,y)=>y-x);return (light+.05)/(dark+.05)};
    return nodes.map(node=>{
     const card=node as HTMLElement,style=getComputedStyle(card),text=getComputedStyle(card.querySelector('.answer-copy')!).color;
     const bg=style.backgroundImage==='none'?[style.backgroundColor]:style.backgroundImage.match(/rgb\([^)]*\)/g)??[style.backgroundColor];
     return {text:Math.min(...bg.map(color=>contrast(text,color))),number:contrast(getComputedStyle(card.querySelector('.choice-number')!).color,bg.at(-1)!),icon:contrast(getComputedStyle(card.querySelector('.check')!).color,bg.at(-1)!)};
    });
   });
   for(const [index,ratio] of ratios.entries()){
    expect(ratio.text,`answer ${index+1} text`).toBeGreaterThanOrEqual(4.5);
    expect(ratio.number,`answer ${index+1} number`).toBeGreaterThanOrEqual(4.5);
    expect(ratio.icon,`answer ${index+1} icon`).toBeGreaterThanOrEqual(3);
   }
   await page.screenshot({path:`${screenshots}/quiz-${locale}-${width}-default.png`,animations:'disabled'});

   const first=cards.first(),radio=first.locator('input[type=radio]');
   await first.hover();
   await expect(first).toHaveCSS('color','rgb(23, 23, 23)');
   await radio.focus();
   await expect(first).toHaveCSS('outline-style','solid');
   await radio.check({force:true});
   await expect(first).toHaveCSS('color','rgb(23, 23, 23)');
   await page.screenshot({path:`${screenshots}/quiz-${locale}-${width}-selected-focus.png`,animations:'disabled'});
   await radio.evaluate((input:HTMLInputElement)=>{input.disabled=true;});
   await expect(first).toHaveCSS('color','rgb(89, 89, 89)');
   await expect(first).toHaveCSS('cursor','not-allowed');
   await page.screenshot({path:`${screenshots}/quiz-${locale}-${width}-disabled.png`,animations:'disabled'});
  });
 }
}
