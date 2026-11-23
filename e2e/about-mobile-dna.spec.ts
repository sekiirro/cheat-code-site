import {expect,test} from '@playwright/test';
import {mkdir} from 'node:fs/promises';

const screenshots='audit/screenshots/task-1';

for(const locale of ['ar','en'] as const){
 test(`About hero DNA positioning at mobile widths (${locale})`,async({page})=>{
  await mkdir(screenshots,{recursive:true});
  await page.addInitScript(value=>sessionStorage.setItem('cc-locale',value),locale);
  for(const width of [320,375,430]){
   await page.setViewportSize({width,height:844});
   await page.goto('/about');
   await expect(page.locator('html')).toHaveAttribute('dir',locale==='ar'?'rtl':'ltr');
   const hero=page.locator('.about-static-hero');
   const image=hero.locator('img');
   await expect(image).toBeVisible();
   const layout=await page.evaluate(()=>({
    viewport:document.documentElement.clientWidth,
    document:document.documentElement.scrollWidth,
    objectPosition:getComputedStyle(document.querySelector('.about-static-hero img')!).objectPosition,
    headline:document.querySelector('.about-static-hero h1')!.getBoundingClientRect().toJSON(),
   }));
   expect(layout.document,`${locale} horizontal overflow at ${width}px`).toBeLessThanOrEqual(layout.viewport);
   expect(layout.objectPosition).toContain('calc(65% - 35px)');
   expect(layout.headline.width).toBeGreaterThan(0);
   await page.screenshot({path:`${screenshots}/about-${locale}-${width}.png`,animations:'disabled'});
  }
 });
}

test('About hero DNA positioning stays unchanged on desktop',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.goto('/about');
 await expect(page.locator('.about-static-hero img')).toBeVisible();
 await expect(page.locator('.about-static-hero img')).toHaveCSS('object-position','50% 50%');
});
