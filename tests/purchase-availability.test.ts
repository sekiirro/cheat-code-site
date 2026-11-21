import {describe,expect,test} from 'vitest';
import {evaluateRecommendations} from '../src/catalog';
import {approvedRouteCatalog} from '../src/approved-catalog';
import {bookIds,type PackageId,packages,handbooks,makeDraft} from '../src/purchase';
import type {Answers} from '../src/quiz';

const internalLabels=/provisional|unpublished|not published|missing (?:program )?file|file mapping|asset.?unmapped|not authored|metadata only|needs review|pending owner|fulfillment|owner-supplied|sourceAssetIds|publication status/i;

function scenarioFor(plan:(typeof approvedRouteCatalog)[number]):Answers{
 const advanced=plan.level==='advanced';
 return {
  name:'Purchase acceptance',library:plan.libraryScope[0],equipment:plan.environment,homeEquipment:'yes',ageYears:'29',
  heightCm:'180',weightKg:'80',experienceBand:advanced?'18plus':'under18',regularLast18Months:advanced?'yes':'no',
  dietConsistency:'no',goal:'hypertrophy',trainingSchedule:plan.entryScheduleIds[0],scheduleMode:plan.routeMode,
  sessionTimeCap:plan.timeVersion==='time-efficient'?'59':'90',focusPair:plan.focus,legPlacement:'any',legAttitude:'neutral',
  gymAvailableAllWeek:'yes',postureConcern:'no',
 };
}

describe('owner-approved route purchase availability',()=>{
 test('all 520 variants remain eligible and produce customer-safe purchase messages regardless of file metadata',()=>{
  let mapped=0,unmapped=0;
  for(const plan of approvedRouteCatalog){
   if(plan.assetMappingStatus==='mapped')mapped++;else unmapped++;
   expect(plan.publicationStatus).toBe('unpublished');
   const answers=scenarioFor(plan),analysis=evaluateRecommendations(answers,approvedRouteCatalog);
   const eligible=analysis.eligible.find(candidate=>candidate.id===plan.id);
   expect(eligible,`expected ${plan.id} to remain eligible`).toBeDefined();
   for(const packageId of ['Plus','Pro','Max'] as PackageId[]){
    const handbook=packageId==='Pro'?'nutrition':null;
    const message=makeDraft(answers,eligible!,packageId,handbook,'en');
    expect(message,`${plan.id} / ${packageId}`).toContain(packageId);
    expect(message,`${plan.id} / ${packageId}`).not.toMatch(internalLabels);
   }
  }
  expect(mapped).toBeGreaterThan(0);
  expect(unmapped).toBeGreaterThan(0);
 });

 test('Plus is the entry tier, Pro allows up to three handbooks, and Max includes all five',()=>{
  expect(packages.Plus.price).toBeLessThan(packages.Pro.price);
  expect(packages.Pro.price).toBeLessThan(packages.Max.price);
  expect(bookIds).toHaveLength(5);
  expect(handbooks('Plus',null)).toEqual([]);
  expect(handbooks('Pro',null)).toEqual([]);
  expect(handbooks('Pro','nutrition')).toEqual(['nutrition']);
  expect(handbooks('Pro',['hypertrophy','nutrition','posture','sleep'])).toEqual(['hypertrophy','nutrition','posture']);
  expect(handbooks('Max',null)).toEqual(bookIds);
 });

 test('mapped and unmapped owner-approved routes share the same eligible purchase path',()=>{
  const mapped=approvedRouteCatalog.find(plan=>plan.canonicalSplitId==='hybrid-ppl-ul5'&&plan.level==='advanced'&&plan.focus==='chestBack'&&plan.environment==='gym'&&plan.timeVersion==='standard');
  const unmapped=approvedRouteCatalog.find(plan=>plan.canonicalSplitId==='hybrid-ppl-tl5'&&plan.level==='advanced'&&plan.focus==='chestBack'&&plan.environment==='gym'&&plan.timeVersion==='standard');
  expect(mapped?.assetMappingStatus).toBe('mapped');
  expect(unmapped?.assetMappingStatus).toBe('unmapped');
  for(const plan of [mapped,unmapped]){
   const answers=scenarioFor(plan!);
   expect(evaluateRecommendations(answers,approvedRouteCatalog).eligible.some(candidate=>candidate.id===plan!.id)).toBe(true);
  }
 });
});
