import {expect, test} from '@playwright/test';
import fs from 'node:fs';

const evidence='audit/food-swapper';
fs.mkdirSync(evidence,{recursive:true});

test('Food Swapper lazy-loads its public database and compares portions by calories',async({page})=>{
 const databaseRequests:string[]=[];
 page.on('request',request=>{if(request.url().includes('/foodswap/foods.json'))databaseRequests.push(request.url());});
 await page.setViewportSize({width:1440,height:960});
 await page.goto('/');
 const cta=page.getByRole('link',{name:'Food Swapper'});
 await expect(cta).toBeVisible();
 expect(databaseRequests).toHaveLength(0);
 await cta.click();
 await expect(page).toHaveURL(/\/food-swapper$/);
 await expect(page.getByRole('heading',{name:'Food Swapper'})).toBeVisible();
 await expect(page.locator('.food-swap-preview')).toContainText('USDA SR Legacy estimates');
 await expect(page.getByTestId('food-swap-record-count')).toContainText('2,000');
 expect(databaseRequests).toHaveLength(1);

 const originalSearch=page.getByRole('searchbox',{name:'Search foods in English or Arabic'});
 await originalSearch.fill('Rice, white, medium-grain, cooked, unenriched');
 await originalSearch.press('Tab');
 await page.keyboard.press('Enter');
 await expect(page.locator('.food-swap-selected .food-swap-name')).toContainText('Rice, white, medium-grain, cooked, unenriched');
 await expect(page.locator('.food-swap-source-totals')).toContainText('130 kcal');

 await page.getByLabel('Amount').fill('200');
 await expect(page.locator('.food-swap-source-totals')).toContainText('260 kcal');
 await expect(page.getByTestId('food-swap-alternative')).toHaveCount(8);
 expect(await page.locator('[data-testid="food-swap-alternative"]').evaluateAll(cards=>cards.every(card=>card.getAttribute('data-food-category')==='carbs'))).toBe(true);

 await page.getByRole('button',{name:'All foods'}).click();
 const alternativeSearch=page.getByRole('searchbox',{name:'Search for a specific alternative'});
 await alternativeSearch.fill('Broccoli, cooked, boiled, drained, without salt');
 const broccoli=page.getByTestId('food-swap-alternative');
 await expect(broccoli).toHaveCount(1);
 await expect(broccoli).toHaveAttribute('data-food-category','vegetables');
 await expect(broccoli).toContainText('Broccoli, cooked, boiled, drained, without salt');
 await expect(broccoli.locator('.food-swap-weight strong')).toContainText('742.9 g');
 await expect(broccoli.locator('.food-swap-calorie-comparison')).toContainText('260 kcal');
 await expect(broccoli.locator('.food-swap-nutrition')).toContainText('Carbohydrates');
 expect(databaseRequests).toHaveLength(1);
 await page.screenshot({path:`${evidence}/food-swapper-en-desktop.png`,fullPage:true});
});

test('Food Swapper supports Arabic RTL, Arabic digits, and a mobile viewport',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>sessionStorage.setItem('cc-locale','ar'));
 await page.goto('/food-swapper');
 await expect(page.locator('html')).toHaveAttribute('dir','rtl');
 await expect(page.getByRole('heading',{name:'بدايل الأكل'})).toBeVisible();
 const originalSearch=page.getByRole('searchbox',{name:'ابحث بالإنجليزي أو العربي'});
 await originalSearch.fill('أرز أبيض متوسط الحبة مطبوخ بدون تدعيم');
 await page.getByRole('button',{name:/أرز أبيض متوسط الحبة مطبوخ بدون تدعيم/}).click();
 await page.getByLabel('الكمية').fill('١٠٠');
 await expect(page.locator('.food-swap-source-totals')).toContainText('١٣٠ سعرة');
 await page.getByRole('button',{name:'كل الأطعمة'}).click();
 const altSearch=page.getByRole('searchbox',{name:'ابحث عن بديل معين'});
 await altSearch.fill('بروكلي مسلوق بدون ملح');
 await expect(page.getByTestId('food-swap-alternative')).toHaveCount(1);
 const dimensions=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth}));
 expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.client+1);
 await page.screenshot({path:`${evidence}/food-swapper-ar-mobile.png`,fullPage:true});
});
