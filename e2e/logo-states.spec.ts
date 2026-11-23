import {expect,test} from '@playwright/test';
import {mkdir} from 'node:fs/promises';

const screenshots='audit/screenshots/task-4';

for(const width of [375,1440]){
 test(`lightning logo keeps its gold treatment across states at ${width}px`,async({page})=>{
  await mkdir(screenshots,{recursive:true});
  await page.setViewportSize({width,height:900});
  await page.goto('/');
  const brand=page.locator('header .brand'),mark=brand.locator('svg');
  await expect(brand).toBeVisible();
  const appearance=async()=>mark.evaluate(svg=>({color:getComputedStyle(svg).color,filter:getComputedStyle(svg).filter,fill:getComputedStyle(svg.querySelector('path')!).fill}));
  const base=await appearance();
  expect(base.color).toBe('rgb(215, 199, 165)');
  expect(base.filter).toContain('drop-shadow');
  expect(base.fill).toBe(base.color);
  await page.screenshot({path:`${screenshots}/logo-${width}-default.png`,animations:'disabled'});
  await brand.hover();
  expect(await appearance()).toEqual(base);
  await page.screenshot({path:`${screenshots}/logo-${width}-hover.png`,animations:'disabled'});
  await brand.focus();
  expect(await appearance()).toEqual(base);
  await page.screenshot({path:`${screenshots}/logo-${width}-focus.png`,animations:'disabled'});
  const box=await brand.boundingBox();
  if(!box)throw new Error('Logo has no layout box.');
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await page.mouse.down();
  await expect(brand).toHaveCSS('color','rgb(215, 199, 165)');
  expect(await appearance()).toEqual(base);
  await page.screenshot({path:`${screenshots}/logo-${width}-active.png`,animations:'disabled'});
  await page.mouse.up();
 });
}
