import {expect,test,type Page} from '@playwright/test';

type Goal='cut'|'bulk'|'miniCut';
async function enterResults(page:Page,goal:Goal,budget:'low'|'any'='any',bodyFatReference=10,sex:'male'|'female'='male'){
 await page.goto('/calorie-calculator');
 await page.locator(`input[name="sex"][value="${sex}"]`).check({force:true});await page.getByRole('button',{name:'Continue'}).click();
 await page.locator('#calc-ageYears').fill('30');await page.getByRole('button',{name:'Continue'}).click();
 await page.locator('#calc-heightCm').fill('180');await page.getByRole('button',{name:'Continue'}).click();
 await page.locator('#calc-weightKg').fill('80');await page.getByRole('button',{name:'Continue'}).click();
 await expect(page.getByTestId('bodyfat-visual-choice')).toBeVisible();
 for(let index=0;index<15;index++){
  const current=Number(await page.getByTestId('bodyfat-visual-choice').getAttribute('data-reference-percent'));
  if(current===bodyFatReference)break;
  await page.getByRole('button',{name:'Next body-fat reference'}).click();
  await expect.poll(()=>page.getByTestId('bodyfat-visual-choice').getAttribute('data-reference-percent')).not.toBe(String(current));
 }
 await page.getByTestId('bodyfat-visual-choice').click();await page.getByRole('button',{name:'Continue'}).click();
 await expect(page.locator('input[name="goal"]')).toHaveCount(3);await expect(page.locator('input[name="goal"][value="maintenance"]')).toHaveCount(0);
 await page.locator(`input[name="goal"][value="${goal}"]`).check({force:true});await page.getByRole('button',{name:'Continue'}).click();
 await page.locator(`input[name="budget"][value="${budget}"]`).check({force:true});await page.getByRole('button',{name:'Continue'}).click();
 await page.locator('input[name="trainingDays"][value="4"]').check({force:true});await page.getByRole('button',{name:'Continue'}).click();
 await page.locator('input[name="sessionDuration"][value="30to60"]').check({force:true});await page.getByRole('button',{name:'Continue'}).click();
 await page.locator('input[name="trainingType"][value="resistance"]').check({force:true});await page.getByRole('button',{name:'Continue'}).click();
 await page.locator('input[name="occupation"][value="light"]').check({force:true});
 if(goal==='miniCut'){
  await page.getByRole('button',{name:'Continue'}).click();
  await expect(page.getByRole('heading',{name:'Before an aggressive six-week plan, do you need individualized clinical or nutrition guidance?'})).toBeVisible();
  await page.locator('input[name="miniCutSafety"][value="clear"]').check({force:true});await page.getByRole('button',{name:'View my estimate'}).click();
  if(sex==='female'||bodyFatReference<=12||bodyFatReference>=18)await expect(page.getByTestId('calc-mini-cut-review')).toBeVisible();
  else await expect(page.getByTestId('calculator-results')).toBeVisible();
 }else{
  await page.getByRole('button',{name:'View my estimate'}).click();
  if(goal==='bulk'&&bodyFatReference>=25)await expect(page.getByTestId('calc-bulk-restriction')).toBeVisible();
  else await expect(page.getByTestId('calculator-results')).toBeVisible();
 }
}

test('homepage calculator CTA opens the independent calculator route in English',async({page})=>{
 await page.goto('/');await page.getByRole('link',{name:'Calorie Calculator'}).click();
 await expect(page).toHaveURL(/\/calorie-calculator$/);await expect(page.locator('html')).toHaveAttribute('dir','ltr');
 await expect(page.getByRole('heading',{name:'What is your gender?'})).toBeVisible();await expect(page.locator('.motion-control')).toHaveCount(0);
 expect(await page.locator('.calc-progress-track i').evaluate(node=>getComputedStyle(node).backgroundColor)).toBe('rgb(198, 40, 40)');
 expect(await page.locator('.calc-actions .next-action').evaluate(node=>getComputedStyle(node).backgroundColor)).toBe('rgb(29, 29, 29)');
 await page.locator('.language').click();await expect(page.locator('html')).toHaveAttribute('dir','rtl');
 await expect(page.getByRole('heading',{name:'\u0627\u0644\u0646\u0648\u0639\u061f'})).toBeVisible();
});

test('maintenance appears first and only the selected goal target is displayed',async({page})=>{
 for(const [goal,bf] of [['cut',10],['bulk',10],['miniCut',15]] as const){
  await enterResults(page,goal,'any',bf);
  const values=await page.evaluate(()=>({target:Number(document.querySelector('[data-testid="calc-target"]')?.getAttribute('data-exact-value')),maintenance:Number(document.querySelector('[data-testid="calc-tdee"]')?.getAttribute('data-exact-value')),weekly:Number(document.querySelector('[data-testid="calc-weekly-change"]')?.getAttribute('data-exact-value')),fiber:Number(document.querySelector('[data-testid="calc-fiber"]')?.getAttribute('data-exact-value'))}));
  expect(values.maintenance).toBeGreaterThan(0);expect(values.target).toBeGreaterThan(0);
  const cards=await page.locator('.calc-result-list>.calc-result-card').evaluateAll(items=>items.map(item=>item.className));expect(cards[0]).toContain('maintenance');expect(cards[1]).toContain('primary');
  if(goal==='miniCut'){
   expect(await page.getByTestId('calculator-results').getAttribute('data-mini-cut-feasible')).toBe('true');
   const deficit=Number(await page.getByTestId('calc-mini-daily-deficit').getAttribute('data-exact-value'));
   expect(values.target).toBeCloseTo(values.maintenance-deficit,10);expect(values.weekly).toBeCloseTo(deficit*7/7700,10);
   await expect(page.getByText('Aggressive Mini Cut Calories (estimated)')).toBeVisible();
   await expect(page.getByText('Bulking Calories')).toHaveCount(0);await expect(page.getByText('Cutting Calories')).toHaveCount(0);
  }else{
   expect(values.target).toBeCloseTo(values.maintenance*(goal==='cut'?.85:1.1),10);
   expect(values.weekly).toBeCloseTo(Math.abs((values.target-values.maintenance)*7/7700),10);
   await expect(page.getByText(goal==='cut'?'Cutting Calories':'Bulking Calories')).toBeVisible();
   await expect(page.getByText(goal==='cut'?'Bulking Calories':'Cutting Calories')).toHaveCount(0);
  }
  expect(values.fiber).toBeCloseTo(values.target*14/1000,8);
  await page.getByRole('button',{name:'Edit answers'}).click();
 }
});

test('the exact 25% boundary uses Katch and lean mass and blocks bulking',async({page})=>{
 await enterResults(page,'cut','any',25);
 const results=page.getByTestId('calculator-results');await expect(results).toHaveAttribute('data-body-fat-percentage','25');
 await expect(results).toHaveAttribute('data-equation','katch-mcardle');await expect(results).toHaveAttribute('data-protein-basis','lean-body-mass');
 await page.getByRole('button',{name:'Edit answers'}).click();await enterResults(page,'bulk','any',25);
 await expect(page.getByTestId('calc-bulk-restriction')).toContainText('25% or higher');await expect(page.getByTestId('calc-target')).toHaveCount(0);
 await page.getByRole('button',{name:'Change Goal'}).click();await expect(page.locator('input[name="goal"][value="bulk"]')).toBeChecked();
});

test('standard cutting and bulking protein follows both budget multipliers',async({page})=>{
 for(const [budget,goal,expected] of [['low','bulk',104],['any','bulk',128],['low','cut',128],['any','cut',160]] as const){
  await enterResults(page,goal,budget,10);await expect(page.locator('[data-testid="calc-macro-protein"]')).toHaveAttribute('data-exact-grams',String(expected));
  await page.getByRole('button',{name:'Edit answers'}).click();
 }
});

test('mini cut uses its fixed protein rules independent of budget and explains both choices',async({page})=>{
 for(const budget of ['low','any'] as const){
  await enterResults(page,'miniCut',budget,15);await expect(page.locator('[data-testid="calc-macro-protein"]')).toHaveAttribute('data-exact-grams','160');
  await expect(page.getByText(budget==='low'?'With Low Budget, meeting the requested higher mini-cut protein target may take more planning. Your selected multiplier stays unchanged; you can review your goal if needed.':'Any Budget is recommended because this aggressive deficit needs particular attention to adequate protein. Low Budget is still available; its requested protein multiplier will not be changed. Expensive foods are not required.')).toBeVisible();
  await page.getByRole('button',{name:'Edit answers'}).click();
 }
});

test('infeasible mini cuts show the required loss but never recommend theoretical calories',async({page})=>{
 for(const [bf,sex,safety] of [[25,'male','clear'],[18,'female','clear'],[15,'male','needs-guidance'],[12,'male','clear']] as const){
  await page.goto('/calorie-calculator');
  await page.locator(`input[name="sex"][value="${sex}"]`).check({force:true});await page.getByRole('button',{name:'Continue'}).click();
  await page.locator('#calc-ageYears').fill('30');await page.getByRole('button',{name:'Continue'}).click();await page.locator('#calc-heightCm').fill('180');await page.getByRole('button',{name:'Continue'}).click();await page.locator('#calc-weightKg').fill('80');await page.getByRole('button',{name:'Continue'}).click();
  for(let i=0;i<15&&Number(await page.getByTestId('bodyfat-visual-choice').getAttribute('data-reference-percent'))!==bf;i++)await page.getByRole('button',{name:'Next body-fat reference'}).click();
  await page.getByTestId('bodyfat-visual-choice').click();await page.getByRole('button',{name:'Continue'}).click();await page.locator('input[name="goal"][value="miniCut"]').check({force:true});await page.getByRole('button',{name:'Continue'}).click();
  await page.locator('input[name="budget"][value="any"]').check({force:true});await page.getByRole('button',{name:'Continue'}).click();await page.locator('input[name="trainingDays"][value="4"]').check({force:true});await page.getByRole('button',{name:'Continue'}).click();
  await page.locator('input[name="sessionDuration"][value="30to60"]').check({force:true});await page.getByRole('button',{name:'Continue'}).click();await page.locator('input[name="trainingType"][value="resistance"]').check({force:true});await page.getByRole('button',{name:'Continue'}).click();
  await page.locator('input[name="occupation"][value="light"]').check({force:true});await page.getByRole('button',{name:'Continue'}).click();await page.locator(`input[name="miniCutSafety"][value="${safety}"]`).check({force:true});await page.getByRole('button',{name:'View my estimate'}).click();
  await expect(page.getByTestId('calc-mini-cut-review')).toBeVisible();await expect(page.getByTestId('calc-tdee')).toBeVisible();await expect(page.getByTestId('calc-target')).toHaveCount(0);
  await expect(page.getByText(/Theoretical weight loss required/)).toBeVisible();
  await expect(page.getByText(/Aggressive Mini Cut Calories/)).toHaveCount(0);
 }
});

test('height and weight inputs convert between metric and imperial units before calculation',async({page})=>{
 await page.goto('/calorie-calculator');await page.locator('input[name="sex"][value="male"]').check({force:true});await page.getByRole('button',{name:'Continue'}).click();
 await page.locator('#calc-ageYears').fill('30');await page.getByRole('button',{name:'Continue'}).click();await page.getByRole('button',{name:'ft / in'}).click();
 await page.locator('#calc-heightFeet').fill('5');await page.locator('#calc-heightInches').fill('11');await page.getByRole('button',{name:'Continue'}).click();
 await page.getByRole('button',{name:'lb',exact:true}).click();await page.locator('#calc-weightKg').fill('176.37');await page.getByRole('button',{name:'Continue'}).click();
 await expect(page.getByTestId('bodyfat-visual-choice')).toBeVisible();await expect(page.getByTestId('calculator-questionnaire')).toHaveAttribute('data-calculated-height-cm','180.34');
 expect(Number(await page.getByTestId('calculator-questionnaire').getAttribute('data-calculated-weight-kg'))).toBeCloseTo(80,2);
});

test('zero exercise days skip duration and type and retain a valid activity estimate',async({page})=>{
 await page.goto('/calorie-calculator');await page.locator('input[name="sex"][value="male"]').check({force:true});await page.getByRole('button',{name:'Continue'}).click();
 await page.locator('#calc-ageYears').fill('30');await page.getByRole('button',{name:'Continue'}).click();await page.locator('#calc-heightCm').fill('180');await page.getByRole('button',{name:'Continue'}).click();await page.locator('#calc-weightKg').fill('80');await page.getByRole('button',{name:'Continue'}).click();
 await page.getByRole('button',{name:'Continue'}).click();await page.locator('input[name="goal"][value="cut"]').check({force:true});await page.getByRole('button',{name:'Continue'}).click();
 await page.locator('input[name="budget"][value="any"]').check({force:true});await page.getByRole('button',{name:'Continue'}).click();await page.locator('input[name="trainingDays"][value="0"]').check({force:true});await page.getByRole('button',{name:'Continue'}).click();
 await expect(page.getByRole('heading',{name:'How active is your work or daily routine outside training?'})).toBeVisible();await page.locator('input[name="occupation"][value="sedentary"]').check({force:true});await page.getByRole('button',{name:'View my estimate'}).click();
 await expect(page.getByTestId('calculator-results')).toHaveAttribute('data-activity-factor','1.2');
});

test('underage input stops the adult calculation flow with professional guidance',async({page})=>{
 await page.goto('/calorie-calculator');await page.locator('input[name="sex"][value="male"]').check({force:true});await page.getByRole('button',{name:'Continue'}).click();
 await page.locator('#calc-ageYears').fill('17');await page.locator('#calc-ageYears').blur();await expect(page.getByRole('alert')).toContainText('For minors, consult a pediatric clinician');
 await expect(page.getByRole('button',{name:'Continue'})).toBeDisabled();
});

test('Arabic mini-cut questionnaire and results switch with RTL, then return to English LTR',async({page})=>{
 await enterResults(page,'miniCut','any',15);await page.locator('.language').click();await expect(page.locator('html')).toHaveAttribute('dir','rtl');
 await expect(page.getByRole('heading',{name:/سعرات التنشيف المكثف/})).toBeVisible();await expect(page.getByText(/الوزن النظري عند 12٪ دهون/)).toBeVisible();
 await page.locator('.language').click();await expect(page.locator('html')).toHaveAttribute('dir','ltr');await expect(page.getByRole('heading',{name:'Aggressive Mini Cut Calories (estimated)'})).toBeVisible();
});

test('calculator remains within mobile viewport widths',async({page})=>{
 for(const width of [320,375,390,430]){
  await page.setViewportSize({width,height:844});await enterResults(page,'cut');
  const dimensions=await page.evaluate(()=>({client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));expect(dimensions.scroll,`overflow at ${width}px`).toBeLessThanOrEqual(dimensions.client+1);
 }
});

test('About keeps the approved English professional title and Arabic title',async({page})=>{
 await page.goto('/about');await expect(page.getByRole('heading',{name:'Hello, I’m Coach Hassan Ali'})).toBeVisible();
 await page.locator('.language').click();await expect(page.locator('html')).toHaveAttribute('dir','rtl');await expect(page.getByRole('heading',{name:/كابتن حسن علي/})).toBeVisible();
});
