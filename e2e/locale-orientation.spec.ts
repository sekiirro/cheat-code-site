import {test,expect} from '@playwright/test';

for(const width of [390,1440])test(`switching Arabic and English preserves page orientation at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.goto('/');

 const pageRotation=()=>page.evaluate(()=>{
  const targets=['html','body','#root','.route-frame','main'];
  return Object.fromEntries(targets.map(selector=>{
   const element=document.querySelector(selector);
   const transform=element?getComputedStyle(element).transform:'none';
   const matrix=new DOMMatrixReadOnly(transform==='none'?undefined:transform);
   const degrees=Math.atan2(matrix.b,matrix.a)*180/Math.PI;
   return [selector,{transform,degrees}];
  }));
 });
 const expectUpright=async()=>{
  const rotations=await pageRotation();
  for(const [selector,value] of Object.entries(rotations))
   expect(Math.abs(value.degrees),`${selector} rotation (${value.transform})`).toBeLessThan(1);
 };

 await expect(page.locator('html')).toHaveAttribute('dir','ltr');
 await expectUpright();
 await page.getByRole('button',{name:'Switch to Arabic'}).click();
 await expect(page.locator('html')).toHaveAttribute('dir','rtl');
 await expect(page.locator('.language')).toHaveAccessibleName('حوّل للإنجليزي');
 await expectUpright();
 await expect(page.locator('.brand')).toBeVisible();
 await page.getByRole('button',{name:'حوّل للإنجليزي'}).click();
 await expect(page.locator('html')).toHaveAttribute('dir','ltr');
 await expect(page.locator('.language')).toHaveAccessibleName('Switch to Arabic');
 await expectUpright();
 await expect(page.locator('.brand')).toBeVisible();
});
