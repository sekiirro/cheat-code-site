import {describe,expect,test} from 'vitest';
import {evaluateRecommendations} from '../src/catalog';
import {approvedRouteCatalog} from '../src/approved-catalog';
import {routeCatalog} from '../src/routes';
import type {Answers} from '../src/quiz';

const complete:Answers={
 name:'Offline catalog check',library:'men',equipment:'gym',ageYears:'29',heightCm:'180',weightKg:'80',
 experienceBand:'18plus',regularLast18Months:'yes',dietConsistency:'no',goal:'hypertrophy',
 trainingSchedule:'five-weekly',scheduleMode:'fixed',sessionTimeCap:'90',focusPair:'chestBack',
 legPlacement:'any',legAttitude:'neutral',postureConcern:'no',
};

describe('approved production route catalog',()=>{
 test('materializes every approved route without making any program published',()=>{
  expect(routeCatalog).toHaveLength(40);
  expect(approvedRouteCatalog).toHaveLength(520);
  expect(new Set(approvedRouteCatalog.map(plan=>plan.canonicalSplitId))).toEqual(new Set(routeCatalog.map(route=>route.id)));
  expect(approvedRouteCatalog.every(plan=>plan.publicationStatus==='unpublished')).toBe(true);
 });

 test('the recommendation engine returns offline structural matches without fulfillment files',()=>{
  const result=evaluateRecommendations(complete,approvedRouteCatalog);
  expect(result.status).toBe('provisional');
  expect(result.recommendations).toHaveLength(5);
  expect(result.recommendations.every(plan=>plan.publicationStatus==='unpublished')).toBe(true);
 });

 test('Sculpt Mode fixed three-day Full Body and rolling Full Body EOD are distinct routes',()=>{
  const fixed=approvedRouteCatalog.find(plan=>plan.canonicalSplitId==='sculpt-fb-fixed3');
  const rolling=approvedRouteCatalog.find(plan=>plan.canonicalSplitId==='sculpt-fb-eod3');
  expect(fixed?.schedule.mode).toBe('fixed');
  expect(fixed?.entryScheduleIds).toContain('three-nonconsecutive');
  expect(rolling?.schedule.mode).toBe('rolling');
  expect(rolling?.schedule.cycleId).toBe('sculpt-full-body-eod');
  expect(rolling?.schedule.weeklySessionCounts).toEqual([3,4]);
 });
});
