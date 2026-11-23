import {expect,test} from '@playwright/test';
import {mkdir} from 'node:fs/promises';

const screenshots='audit/screenshots/task-5';

for(const locale of ['ar','en'] as const){
 test(`home CTA order fits ${locale} at mobile breakpoints`,async({page})=>{
  await mkdir(screenshots,{recursive:true});
  await page.addInitScript(value=>sessionStorage.setItem('cc-locale',value),locale);
  for(const width of [320,375,430]){
   await page.setViewportSize({width,height:844});
   await page.goto('/');
   const metrics=await page.locator('.hero-actions').evaluate(root=>{
    const buttons=Array.from(root.querySelectorAll<HTMLElement>('.pill'));
    const rects=buttons.map(button=>button.getBoundingClientRect());
    const grid=root.getBoundingClientRect();
    return {dir:getComputedStyle(root).direction,display:getComputedStyle(root).display,gap:getComputedStyle(root).gap,grid:{x:grid.x,width:grid.width},buttons:rects.map(rect=>({x:rect.x,y:rect.y,width:rect.width,height:rect.height})),justify:buttons.map(button=>getComputedStyle(button).justifyContent),overflow:buttons.map(button=>button.scrollWidth>button.clientWidth)};
   });
   expect(metrics.display).toBe('grid');
   expect(metrics.gap).toBe('10px');
   expect(metrics.buttons[0].width).toBeCloseTo(metrics.grid.width,0);
   expect(metrics.buttons[1].width).toBeCloseTo(metrics.buttons[2].width,0);
   expect(metrics.buttons[1].y).toBeCloseTo(metrics.buttons[2].y,0);
   expect(metrics.buttons[0].y).toBeGreaterThan(metrics.buttons[1].y);
   expect(metrics.buttons[0].x).toBeCloseTo(metrics.grid.x,0);
   if(metrics.dir==='rtl')expect(metrics.buttons[2].x).toBeGreaterThan(metrics.buttons[1].x);
   else expect(metrics.buttons[2].x).toBeLessThan(metrics.buttons[1].x);
   expect(metrics.buttons.map(button=>button.height)).toEqual([50,50,50]);
   expect(metrics.justify).toEqual(['center','center','center']);
   expect(metrics.overflow).toEqual([false,false,false]);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
   await page.screenshot({path:`${screenshots}/home-cta-${locale}-${width}.png`,fullPage:true,animations:'disabled'});
  }
 });
}

test('home CTA desktop layout remains a single flex row',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.goto('/');
 const layout=await page.locator('.hero-actions').evaluate(root=>({display:getComputedStyle(root).display,rows:Array.from(root.querySelectorAll<HTMLElement>('.pill')).map(button=>button.getBoundingClientRect().y)}));
 expect(layout.display).toBe('flex');
 expect(layout.rows[0]).toBe(layout.rows[1]);
 expect(layout.rows[1]).toBe(layout.rows[2]);
});
