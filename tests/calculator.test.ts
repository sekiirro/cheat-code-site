import {describe, expect, test} from 'vitest';
import {existsSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {CALCULATOR_CONFIG} from '../src/calculator/config';
import {bodyFatRangeForReference, bodyFatVisualsForSex, ORIGINAL_BODY_FAT_ASSET_METADATA} from '../src/calculator/body-fat-assets';
import {calculateMacros, calculateProteinTarget, calculateTargets, centimetersToFeetAndInches, estimateActivity, feetAndInchesToCentimeters, inputFromAnswers, kilogramsToPounds, poundsToKilograms, type CalculatorInput} from '../src/calculator/engine';

const base: CalculatorInput = {
  sex:'male',ageYears:30,heightCm:180,weightKg:80,bodyFatRange:'bf_15_20',bodyFatPercentage:18,
  goal:'cut',budget:'any',trainingDays:4,sessionDuration:'30to60',trainingType:'resistance',occupation:'moderate',miniCutSafety:'not-applicable',
};
function complete(result: ReturnType<typeof calculateTargets>) {
  expect(result.targetKcal).not.toBeNull();expect(result.protein).not.toBeNull();expect(result.carbohydrates).not.toBeNull();expect(result.fat).not.toBeNull();expect(result.fiberGrams).not.toBeNull();
  return result as typeof result & {targetKcal:number;protein:NonNullable<typeof result.protein>;carbohydrates:NonNullable<typeof result.carbohydrates>;fat:NonNullable<typeof result.fat>;fiberGrams:number};
}

describe('final calculator product rules',()=>{
  test('24.9% uses Mifflin and total weight; 25% and 25.1% use Katch and lean mass',()=>{
    const below=complete(calculateTargets({...base,bodyFatPercentage:24.9,bodyFatRange:'bf_20_25'}));
    expect(below.equation).toBe('mifflin-st-jeor');expect(below.proteinBasis).toBe('total-body-weight');expect(below.protein.grams).toBe(160);
    for(const bodyFatPercentage of [25,25.1]){
      const result=calculateTargets({...base,goal:'cut',bodyFatRange:bodyFatPercentage===25?'bf_20_25':'bf_25_30',bodyFatPercentage});
      expect(result.equation).toBe('katch-mcardle');expect(result.proteinBasis).toBe('lean-body-mass');expect(result.mifflinReferenceKcal).toBe(1780);
      expect(result.protein?.grams).toBeCloseTo(80*(1-bodyFatPercentage/100)*2,10);
    }
    expect(CALCULATOR_CONFIG.bodyFat.equationCutoffPercent).toBe(25);
  });

  test.each([['low','bulk',1.3],['any','bulk',1.6],['low','cut',1.6],['any','cut',2]] as const)('%s budget %s uses its exact protein multiplier', (budget,goal,multiplier)=>{
    const result=complete(calculateTargets({...base,bodyFatPercentage:18,bodyFatRange:'bf_15_20',budget,goal}));
    expect(result.proteinMultiplier).toBe(multiplier);expect(result.protein.grams).toBe(80*multiplier);
  });

  test('bulking is blocked for men at 22% and above without changing the requested goal',()=>{
    for(const bodyFatPercentage of [22,25,25.1]){
      const input={...base,goal:'bulk' as const,bodyFatPercentage,bodyFatRange:bodyFatPercentage<=25?'bf_20_25' as const:'bf_25_30' as const};
      expect(()=>calculateTargets(input)).toThrowError(expect.objectContaining({code:'bulk-restriction'}));
      expect(input.goal).toBe('bulk');
    }
    expect(complete(calculateTargets({...base,goal:'bulk',bodyFatPercentage:21.9,bodyFatRange:'bf_20_25'})).targetKcal).toBeGreaterThan(0);
    expect(complete(calculateTargets({...base,sex:'female',goal:'bulk',bodyFatPercentage:30,bodyFatRange:'bf_25_30'})).targetKcal).toBeGreaterThan(0);
  });

  test('normal cutting and bulking use 15% deficit and 10% surplus; maintenance is informational only',()=>{
    for(const [goal,multiplier,fatShare] of [['cut',.85,.25],['bulk',1.1,.30]] as const){
      const result=complete(calculateTargets({...base,bodyFatPercentage:18,bodyFatRange:'bf_15_20',goal}));
      expect(result.targetKcal).toBe(result.tdeeKcal*multiplier);expect(result.fat.kcal).toBeCloseTo(result.targetKcal*fatShare,10);
      expect(result.goalMultiplier).toBe(multiplier);expect(result.tdeeKcal).toBeGreaterThan(0);
    }
  });

  test('mini cut below 25% uses total weight x 2.0 g/kg and fixed 20% fat',()=>{
    const result=complete(calculateTargets({...base,goal:'miniCut',budget:'low',bodyFatPercentage:15,bodyFatRange:'bf_12_15',miniCutSafety:'clear'}));
    expect(result.miniCut?.feasible).toBe(true);expect(result.proteinBasis).toBe('total-body-weight');expect(result.proteinMultiplier).toBe(2);expect(result.protein.grams).toBe(160);
    expect(result.fat.shareOfTarget).toBeCloseTo(.2,10);expect(result.targetKcal).toBeCloseTo(result.miniCut!.theoreticalCaloriesKcal,10);
    expect(result.miniCut!.durationWeeks).toBe(6);expect(result.miniCut!.requiredDailyDeficitKcal).toBeCloseTo(result.miniCut!.requiredWeightLossKg*7700/42,10);
  });

  test('mini cut at and above 25% uses lean mass x 2.2 g/kg',()=>{
    for(const bodyFatPercentage of [25,25.1]){
      const result=calculateTargets({...base,goal:'miniCut',bodyFatPercentage,bodyFatRange:bodyFatPercentage===25?'bf_20_25':'bf_25_30',miniCutSafety:'clear'});
      expect(result.equation).toBe('katch-mcardle');expect(result.proteinBasis).toBe('lean-body-mass');expect(result.proteinMultiplier).toBe(2.2);
      const protein=calculateProteinTarget({...result.input,goal:'miniCut'},result.leanBodyMassKg);
      expect(protein.grams).toBeCloseTo(result.leanBodyMassKg*2.2,10);
    }
  });

  test('mini cut uses exact target-weight, required-loss, daily-deficit, and weekly-rate equations',()=>{
    const result=calculateTargets({...base,goal:'miniCut',bodyFatPercentage:15,bodyFatRange:'bf_12_15',miniCutSafety:'clear'});
    const estimate=result.miniCut!;
    expect(estimate.targetWeightKg).toBeCloseTo(result.leanBodyMassKg/.88,10);
    expect(estimate.requiredWeightLossKg).toBeCloseTo(80-estimate.targetWeightKg,10);
    expect(estimate.requiredDailyDeficitKcal).toBeCloseTo(estimate.requiredWeightLossKg*7700/42,10);
    expect(estimate.theoreticalCaloriesKcal).toBeCloseTo(result.tdeeKcal-estimate.requiredDailyDeficitKcal,10);
    expect(estimate.weeklyRequiredLossKg).toBeCloseTo(estimate.requiredWeightLossKg/6,10);
    expect(estimate.weeklyRequiredLossPercent).toBeCloseTo(estimate.weeklyRequiredLossKg/80*100,10);
  });

  test.each([
    ['female target is blocked',{sex:'female' as const,bodyFatPercentage:18,bodyFatRange:'bf_15_20' as const},'female-target'],
    ['already at or below target is blocked',{bodyFatPercentage:12,bodyFatRange:'bf_10_12' as const},'already-at-target'],
    ['weekly loss above 1% is blocked',{bodyFatPercentage:25,bodyFatRange:'bf_20_25' as const},'weekly-rate'],
    ['health concern blocks aggressive prescription',{bodyFatPercentage:15,bodyFatRange:'bf_12_15' as const,miniCutSafety:'needs-guidance' as const},'health-review'],
  ] as const)('mini-cut feasibility: %s',(_label,overrides,reason)=>{
    const result=calculateTargets({...base,goal:'miniCut',miniCutSafety:'clear',...overrides});
    expect(result.miniCut?.feasible).toBe(false);expect(result.miniCut?.blockReasons).toContain(reason);
    expect(result.targetKcal).toBeNull();expect(result.protein).toBeNull();expect(result.fat).toBeNull();
  });

  test('zero/negative and very low theoretical targets are blocked and never emitted as recommendations',()=>{
    const impossible=calculateTargets({...base,goal:'miniCut',bodyFatPercentage:60,bodyFatRange:'bf_35_60',weightKg:300,miniCutSafety:'clear'});
    expect(impossible.miniCut?.blockReasons).toContain('nonpositive-calories');expect(impossible.targetKcal).toBeNull();
    const low=calculateTargets({...base,goal:'miniCut',bodyFatPercentage:16,bodyFatRange:'bf_15_20',ageYears:100,heightCm:120,weightKg:40,trainingDays:0,sessionDuration:'under30',trainingType:'none',occupation:'sedentary',miniCutSafety:'clear'});
    expect(low.miniCut?.feasible).toBe(false);expect(low.targetKcal).toBeNull();
  });

  test('mini cut exposes a conservative alternative only when moderate target and macros fit',()=>{
    const result=calculateTargets({...base,goal:'miniCut',bodyFatPercentage:25,bodyFatRange:'bf_20_25',miniCutSafety:'clear'});
    expect(result.miniCut?.feasible).toBe(false);expect(result.miniCut?.conservativeTargetCaloriesKcal).toBeGreaterThan(0);
    expect(result.miniCut?.conservativeTimelineWeeks).toBeGreaterThan(0);expect(result.targetKcal).toBeNull();
  });

  test('macro allocations use exact 4/4/9 energy, exact fixed fat shares, and nonnegative carbs',()=>{
    for(const [goal,fatShare,bf] of [['cut',.25,18],['bulk',.3,18],['miniCut',.2,15]] as const){
      const result=calculateTargets({...base,goal,bodyFatPercentage:bf,bodyFatRange:bf===15?'bf_12_15':'bf_15_20',miniCutSafety:'clear'});
      if(goal==='miniCut'&&!result.miniCut?.feasible)continue;
      const completeResult=complete(result);
      expect(completeResult.protein.kcal).toBe(completeResult.protein.grams*4);expect(completeResult.fat.kcal).toBeCloseTo(completeResult.targetKcal*fatShare,10);
      expect(completeResult.carbohydrates.kcal).toBe(completeResult.carbohydrates.grams*4);expect(completeResult.carbohydrates.grams).toBeGreaterThanOrEqual(0);
      expect(completeResult.protein.kcal+completeResult.fat.kcal+completeResult.carbohydrates.kcal).toBeCloseTo(completeResult.targetKcal,10);
    }
  });

  test('does not silently reduce prescribed fat or protein when macros do not fit',()=>{
    expect(()=>calculateMacros(1000,200,.25)).toThrowError(expect.objectContaining({code:'needs-review'}));
    const result=calculateMacros(1000,100,.3);expect(result.fat.shareOfTarget).toBeCloseTo(.3,10);expect(result.carbohydrates.grams).toBeGreaterThanOrEqual(0);
  });

  test('fiber is 14 g per 1,000 target calories and is not a fourth macro',()=>{
    const result=complete(calculateTargets({...base,goal:'cut'}));expect(result.fiberGrams).toBeCloseTo(result.targetKcal/1000*14,12);
    expect(result.protein.kcal+result.fat.kcal+result.carbohydrates.kcal).toBeCloseTo(result.targetKcal,10);
  });

  test('flags very low normal-cut estimates without imposing a calorie floor',()=>{
    const result=complete(calculateTargets({...base,ageYears:100,heightCm:120,weightKg:30,bodyFatRange:'bf_20_25',bodyFatPercentage:25,goal:'cut',occupation:'sedentary',trainingDays:0,sessionDuration:'under30',trainingType:'none'}));
    expect(result.targetKcal).toBeLessThan(1200);expect(result.needsProfessionalReview).toBe(true);
  });

  test('activity combines daily activity with exercise duration and frequency without double counting type',()=>{
    const activity=(occupation:CalculatorInput['occupation'],trainingDays:number,sessionDuration:CalculatorInput['sessionDuration']='under30',trainingType:CalculatorInput['trainingType']=trainingDays?'resistance':'none')=>estimateActivity({occupation,trainingDays,sessionDuration,trainingType});
    expect(activity('sedentary',0).factor).toBe(1.2);expect(activity('sedentary',2,'30to60').factor).toBe(1.375);expect(activity('sedentary',4,'30to60').factor).toBe(1.55);
    expect(activity('light',0).factor).toBe(1.375);expect(activity('light',3,'30to60').factor).toBe(1.55);expect(activity('light',6,'30to60').factor).toBe(1.725);
    expect(activity('moderate',0).factor).toBe(1.55);expect(activity('moderate',3,'30to60').factor).toBe(1.725);expect(activity('demanding',5,'over60').factor).toBe(1.9);
    expect(activity('light',4,'30to60','cardio').factor).toBe(activity('light',4,'30to60','resistance').factor);
    expect(activity('sedentary',1,'under30').factor).toBe(1.2);
  });

  test('validates adult, physical ranges, selected visual reference, and mini-cut safety response',()=>{
    expect(()=>calculateTargets({...base,ageYears:17})).toThrowError(/Age must be between/);expect(()=>calculateTargets({...base,weightKg:0})).toThrowError(/Weight must be between/);
    expect(()=>calculateTargets({...base,trainingDays:8})).toThrowError(/Training days must be between/);expect(()=>calculateTargets({...base,bodyFatPercentage:Number.NaN})).toThrowError(/Body fat/);
    expect(()=>calculateTargets({...base,heightCm:100})).toThrowError(/Height must be between/);expect(()=>calculateTargets({...base,goal:'miniCut',miniCutSafety:'not-applicable'})).toThrowError(/safety check/);
    expect(inputFromAnswers({})).toBeNull();
  });

  test('converts imperial and metric units accurately and validates answer conversion',()=>{
    expect(poundsToKilograms(176.3698097)).toBeCloseTo(80,7);expect(kilogramsToPounds(80)).toBeCloseTo(176.3698,3);expect(feetAndInchesToCentimeters(5,11)).toBeCloseTo(180.34,2);
    const imperial=centimetersToFeetAndInches(180.34);expect(imperial.feet).toBe(5);expect(imperial.inches).toBeCloseTo(11,8);
    const fromAnswers=inputFromAnswers({sex:'male',ageYears:'30',heightCm:'180',weightKg:'80',bodyFatRange:'bf_20_25',bodyFatPercentage:'25',goal:'miniCut',budget:'any',trainingDays:'3',sessionDuration:'30to60',trainingType:'mixed',occupation:'light',miniCutSafety:'clear'});
    expect(fromAnswers?.bodyFatPercentage).toBe(25);expect(fromAnswers?.miniCutSafety).toBe('clear');
    const withoutRemovedScreening=inputFromAnswers({sex:'male',ageYears:'30',heightCm:'180',weightKg:'80',bodyFatRange:'bf_20_25',bodyFatPercentage:'25',goal:'miniCut',budget:'any',trainingDays:'3',sessionDuration:'30to60',trainingType:'mixed',occupation:'light'});
    expect(withoutRemovedScreening?.miniCutSafety).toBe('clear');
  });
});

describe('approved body-fat images',()=>{
  test('maps every verified image reference to a numeric range without replacing the assets',()=>{
    expect(bodyFatRangeForReference(25)).toBe('bf_20_25');expect(ORIGINAL_BODY_FAT_ASSET_METADATA.male).toHaveLength(12);expect(ORIGINAL_BODY_FAT_ASSET_METADATA.female).toHaveLength(13);
    const all=[...bodyFatVisualsForSex('male'),...bodyFatVisualsForSex('female')];expect(all.filter(item=>!item.fallback)).toHaveLength(25);
    for(const visual of all.filter(item=>!item.fallback))expect(visual.rangeKey).toBe(bodyFatRangeForReference(visual.referencePercent!));
  });
  test('retains every verified transparent source PNG',()=>{
    for(const sex of ['male','female'] as const)for(const percent of ORIGINAL_BODY_FAT_ASSET_METADATA[sex]){
      const bytes=readFileSync(join(process.cwd(),'public','assets','body-fat',sex,`${percent}.png`));
      expect(existsSync(join(process.cwd(),'public','assets','body-fat',sex,`${percent}.png`))).toBe(true);expect(bytes.toString('ascii',1,4)).toBe('PNG');
      expect(bytes.readUInt32BE(16)).toBe(ORIGINAL_BODY_FAT_ASSET_METADATA.width);expect(bytes.readUInt32BE(20)).toBe(ORIGINAL_BODY_FAT_ASSET_METADATA.height);expect(bytes[25]).toBe(6);
    }
  });
});
