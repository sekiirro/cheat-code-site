import {describe,expect,it} from 'vitest';
import {catalogFingerprint,ENGINE_VERSION,evaluateRecommendations,recommend,rankingPolicy,traceRecommendations,type Plan} from '../src/catalog';
import {developmentFixtures} from '../src/fixtures';
import {activeQuestions,choicesFor,parsePostureIds,questions,serializePostureIds,type Answers} from '../src/quiz';
import {changeAnswer,fresh,restore,selectionSnapshot} from '../src/state';
import {formatVariantSubtitle,handbooks,makeConsultationDraft,makeDraft,whatsappUrl} from '../src/purchase';
import {routeCatalog} from '../src/routes';

const base=(overrides:Partial<Answers>={}):Answers=>({
 library:'men',equipment:'gym',homeEquipment:'yes',experienceBand:'under18',regularLast18Months:'yes',ageYears:'30',
 scheduleMode:'fixed',trainingSchedule:'five-weekly',sessionTimeCap:'90',focusPair:'chestBack',legPlacement:'any',legAttitude:'neutral',gymAvailableAllWeek:'yes',...overrides,
});
const variants=(a:Answers)=>developmentFixtures.filter(p=>p.environment===(a.equipment==='home'?'home':'gym')&&p.level===(a.experienceBand==='18plus'&&a.regularLast18Months==='yes'?'advanced':'beginner')&&p.focus===a.focusPair&&p.timeVersion===(a.sessionTimeCap==='59'?'time-efficient':'standard'));
const ids=(a:Answers,catalog:Plan[]=variants(a))=>[...new Set(recommend(a,catalog).map(p=>p.canonicalSplitId))];
const matrix:[string,Partial<Answers>,string[]][]=[
 ['men fixed 2',{library:'men',scheduleMode:'fixed',trainingSchedule:'two-weekly'},['essential-fb2']],
 ['men fixed 3 consecutive',{library:'men',scheduleMode:'fixed',trainingSchedule:'three-consecutive'},['tripeak-ulu-fixed3','tripeak-ulfb-fixed3','core-limbs-tlfb-fixed3']],
 ['men fixed 3 nonconsecutive',{library:'men',scheduleMode:'fixed',trainingSchedule:'three-nonconsecutive'},['tripeak-ulu-fixed3','core-limbs-tlfb-fixed3','tripeak-ulfb-fixed3-nonconsecutive','tripeak-apfb-fixed3','tripeak-fb-fixed3','core-limbs-tlt-fixed3']],
 ['men fixed 4',{library:'men',scheduleMode:'fixed',trainingSchedule:'four-weekly'},['symmetry-ul4','mirror-ap4','core-limbs-tl4']],
 ['men fixed 5 chest/back',{library:'men',scheduleMode:'fixed',trainingSchedule:'five-weekly',focusPair:'chestBack'},['hybrid-ppl-ul5','hybrid-ppl-ap5','hybrid-ppl-tl5','arnold-ap5','arnold-ul5']],
 ['men rolling 2',{library:'men',scheduleMode:'rolling',trainingSchedule:'two-weekly'},['essential-fb2-rolling']],
 ['men rolling 3 consecutive',{library:'men',scheduleMode:'rolling',trainingSchedule:'three-consecutive'},['tripeak-ulu-rolling3']],
 ['men rolling 3 nonconsecutive',{library:'men',scheduleMode:'rolling',trainingSchedule:'three-nonconsecutive'},['full-body-rolling3','rhythm-fbeod3','tripeak-ulfb-rolling3','tripeak-apfb-rolling3','core-limbs-tlfb-rolling3']],
 ['men rolling 4',{library:'men',scheduleMode:'rolling',trainingSchedule:'four-weekly'},['pulse-ul-rolling4','mirror-flow-ap-rolling4','core-limbs-tl-rolling4']],
 ['men rolling 5',{library:'men',scheduleMode:'rolling',trainingSchedule:'five-weekly'},[]],
 ['women fixed 2',{library:'women',focusPair:'glutesHamstrings',scheduleMode:'fixed',trainingSchedule:'two-weekly'},['sculpt-fb2-fixed']],
 ['women fixed 3 consecutive',{library:'women',focusPair:'glutesHamstrings',scheduleMode:'fixed',trainingSchedule:'three-consecutive'},['sculpt-lul-fixed3','sculpt-lufb-fixed3']],
 ['women fixed 3 nonconsecutive',{library:'women',focusPair:'glutesHamstrings',scheduleMode:'fixed',trainingSchedule:'three-nonconsecutive'},['sculpt-lul-fixed3','sculpt-lufb-fixed3','sculpt-fb-fixed3']],
 ['women fixed 4',{library:'women',focusPair:'glutesHamstrings',scheduleMode:'fixed',trainingSchedule:'four-weekly'},['sculpt-ul4','sculpt-ap4']],
 ['women fixed 5',{library:'women',focusPair:'glutesHamstrings',scheduleMode:'fixed',trainingSchedule:'five-weekly'},[]],
 ['women rolling 2',{library:'women',focusPair:'glutesHamstrings',scheduleMode:'rolling',trainingSchedule:'two-weekly'},['sculpt-fb2-rolling']],
 ['women rolling 3 consecutive',{library:'women',focusPair:'glutesHamstrings',scheduleMode:'rolling',trainingSchedule:'three-consecutive'},['sculpt-lul-rolling3']],
 ['women rolling 3 nonconsecutive',{library:'women',focusPair:'glutesHamstrings',scheduleMode:'rolling',trainingSchedule:'three-nonconsecutive'},['sculpt-lul-rolling3','sculpt-lufb-rolling3','sculpt-fb-eod3']],
 ['women rolling 4',{library:'women',focusPair:'glutesHamstrings',scheduleMode:'rolling',trainingSchedule:'four-weekly'},['sculpt-ul-rolling4','sculpt-ap-rolling4','sculpt-tl-rolling4']],
 ['women rolling 5',{library:'women',focusPair:'glutesHamstrings',scheduleMode:'rolling',trainingSchedule:'five-weekly'},[]],
];

describe('Recommendation Engine V4 approved routes',()=>{
 it('implements all 20 gender, schedule-mode and day-count categories',()=>{
  expect(matrix).toHaveLength(20);
  for(const [name,override,expected] of matrix){expect(ids(base({...override,legPlacement:'any'})),name).toEqual(expected);}
  expect(ENGINE_VERSION).toBe('4.0.0');expect(catalogFingerprint(developmentFixtures)).toMatch(/^fnv1a32-[0-9a-f]{8}$/);
 });

 it('preserves focus-specific routes and female library restrictions',()=>{
  const menChest=ids(base({trainingSchedule:'three-nonconsecutive',focusPair:'chestBack'}));
  const menArms=ids(base({trainingSchedule:'three-nonconsecutive',focusPair:'armsShoulders'}));
  expect(menChest).toContain('core-limbs-tlt-fixed3');expect(menChest).not.toContain('core-limbs-ltl-fixed3');
  expect(menArms).toContain('core-limbs-ltl-fixed3');expect(menArms).not.toContain('core-limbs-tlt-fixed3');
  expect(ids(base({trainingSchedule:'five-weekly',focusPair:'chestBack'}))).toEqual(['hybrid-ppl-ul5','hybrid-ppl-ap5','hybrid-ppl-tl5','arnold-ap5','arnold-ul5']);
  expect(ids(base({trainingSchedule:'five-weekly',focusPair:'armsShoulders'}))).toEqual(['hybrid-ppl-ul5','hybrid-ppl-ap5','hybrid-ppl-tl5','arnold-ap5','arnold-ul5']);
  expect(ids(base({library:'men',focusPair:'glutesHamstrings',trainingSchedule:'four-weekly'}))).toEqual([]);
  expect(ids(base({library:'women',focusPair:'chestBack',trainingSchedule:'four-weekly'}))).toEqual([]);
  const womenFocus=choicesFor(questions.find(q=>q.id==='focusPair')!,{library:'women'}).map(c=>c.value);
  expect(womenFocus).toEqual(['glutesHamstrings']);
 });

 it('keeps fixed Sculpt Full Body 3 and rolling Sculpt EOD as distinct plans',()=>{
  const fixed=developmentFixtures.find(p=>p.canonicalSplitId==='sculpt-fb-fixed3'&&p.level==='beginner'&&p.focus==='glutesHamstrings'&&p.environment==='gym'&&p.timeVersion==='standard')!;
  const eod=developmentFixtures.find(p=>p.canonicalSplitId==='sculpt-fb-eod3'&&p.level==='beginner'&&p.focus==='glutesHamstrings'&&p.environment==='gym'&&p.timeVersion==='standard')!;
  expect(fixed.routeMode).toBe('fixed');expect(fixed.schedule.cycleDays).toBe(7);expect(fixed.schedule.sessionsPerCycle).toBe(3);
  expect(eod.routeMode).toBe('rolling');expect(eod.schedule.cycleDays).toBe(2);expect(eod.schedule.weeklySessionCounts).toEqual([3,4]);
  expect(ids(base({library:'women',focusPair:'glutesHamstrings',scheduleMode:'fixed',trainingSchedule:'three-nonconsecutive'}))).toContain('sculpt-fb-fixed3');
  expect(ids(base({library:'women',focusPair:'glutesHamstrings',scheduleMode:'rolling',trainingSchedule:'three-nonconsecutive'}))).toContain('sculpt-fb-eod3');
  expect(routeCatalog.filter(r=>r.id==='sculpt-fb-fixed3'||r.id==='sculpt-fb-eod3')).toHaveLength(2);
 });

 it('keeps leg placement hard and leg enjoyment soft and symmetric',()=>{
  const fixed5=base({trainingSchedule:'five-weekly',focusPair:'chestBack',legPlacement:'any'});
  const all=ids(fixed5);
  expect(ids({...fixed5,legPlacement:'separate'})).toEqual(['hybrid-ppl-ul5','hybrid-ppl-ap5','hybrid-ppl-tl5','arnold-ap5','arnold-ul5']);
  expect(ids({...fixed5,legPlacement:'mixed'})).toEqual([]);
  expect(all).toHaveLength(5);
  const loves=recommend({...fixed5,legAttitude:'love'},variants(fixed5));
  const dislikes=recommend({...fixed5,legAttitude:'hard'},variants(fixed5));
  expect(loves.map(p=>p.canonicalSplitId)).toEqual(['hybrid-ppl-ul5','arnold-ul5','hybrid-ppl-ap5','hybrid-ppl-tl5','arnold-ap5']);
  expect(dislikes.map(p=>p.canonicalSplitId)).toEqual(['hybrid-ppl-ap5','hybrid-ppl-tl5','arnold-ap5','hybrid-ppl-ul5','arnold-ul5']);
  expect(ids({...fixed5,legPlacement:'separate',legAttitude:'hard'})).toEqual(['hybrid-ppl-ap5','hybrid-ppl-tl5','arnold-ap5','hybrid-ppl-ul5','arnold-ul5']);
  expect(recommend({...fixed5,legAttitude:'neutral'},variants(fixed5)).map(p=>p.score)).toEqual([95,95,95,95,95]);
 });

 it('derives TRAINED only from 18+ months plus consistency and leaves nutrition out',()=>{
  for(const [experienceBand,regularLast18Months,tier] of [['under18','yes','beginner'],['under18','no','beginner'],['18plus','yes','advanced'],['18plus','no','beginner']] as const){
   const a=base({experienceBand,regularLast18Months,dietConsistency:'yes'});expect(evaluateRecommendations(a,variants(a)).tier).toBe(tier);
  }
  expect(rankingPolicy.weights).toEqual({focus:40,experience:30,legPlacement:20,legEnjoyment:10});
 });

 it('ranks every eligible candidate with the approved factor breakdown and marks score ties',()=>{
  const a=base({trainingSchedule:'four-weekly',legPlacement:'mixed',focusPair:'chestBack'}),trace=traceRecommendations(a,variants(a));
  expect(trace.analysis.recommendations.map(p=>p.canonicalSplitId)).toEqual(['mirror-ap4','core-limbs-tl4']);
  expect(trace.analysis.recommendations.map(p=>p.score)).toEqual([95,95]);
  expect(trace.analysis.recommendations[0].scoreBreakdown).toEqual([
   {factor:'focus',match:100,weight:40,points:40},{factor:'experience',match:100,weight:30,points:30},
   {factor:'leg-placement',match:100,weight:20,points:20},{factor:'leg-enjoyment',match:50,weight:10,points:5},
  ]);
  expect(trace.decisions.filter(d=>d.disposition==='tied').map(d=>d.plan.canonicalSplitId)).toEqual(['mirror-ap4','core-limbs-tl4']);
  expect(trace.decisions.some(d=>d.disposition==='recommended')).toBe(false);
  expect(trace.decisions.find(d=>d.plan.canonicalSplitId==='symmetry-ul4')?.firstExclusionRule).toBe('leg-placement');
 });

 it('does not block recommendation on file mapping, authorship or publication state',()=>{
  const a=base({trainingSchedule:'three-consecutive'}),result=evaluateRecommendations(a,developmentFixtures);
  expect(result.recommendations.length).toBeGreaterThan(0);expect(result.status).toBe('provisional');
  expect(result.recommendations.every(p=>p.publicationStatus==='unpublished')).toBe(true);
  const unmapped=result.recommendations.find(p=>p.assetId===null)!;expect(unmapped.fulfillmentReadiness).toBe('asset-unmapped');
  expect(result.recommendations).toContain(unmapped);
  const reviewed=developmentFixtures.find(p=>p.canonicalSplitId==='tripeak-apfb-fixed3'&&p.level==='advanced'&&p.focus==='chestBack'&&p.environment==='gym'&&p.timeVersion==='standard')!;
  expect(reviewed.assetId).toBe('ADD-03');expect(reviewed.fulfillmentReadiness).toBe('needs-review');
 });

 it('asks gym-all-week only on a route that needs it, excludes only that route when unavailable',()=>{
  expect(activeQuestions({equipment:'gym',scheduleMode:'fixed',trainingSchedule:'four-weekly'}).some(q=>q.id==='gymAvailableAllWeek')).toBe(false);
  expect(activeQuestions({equipment:'gym',scheduleMode:'rolling',trainingSchedule:'four-weekly'}).some(q=>q.id==='gymAvailableAllWeek')).toBe(true);
  const a=base({scheduleMode:'rolling',trainingSchedule:'four-weekly',gymAvailableAllWeek:'no'});
  const result=evaluateRecommendations(a,variants(a));expect(result.recommendations.map(p=>p.canonicalSplitId)).toEqual([]);expect(result.status).toBe('uncovered');
  const unknown=evaluateRecommendations({...a,gymAvailableAllWeek:''},variants(a));expect(unknown.status).toBe('gym-availability-required');
  const full=evaluateRecommendations({...a,gymAvailableAllWeek:'yes'},variants(a));expect(full.recommendations).toHaveLength(3);
 });

 it('filters impossible choices and exits early when a hard requirement leaves no route',()=>{
  const scheduleQuestion=questions.find(q=>q.id==='trainingSchedule')!;
  expect(choicesFor(scheduleQuestion,{library:'women'}).map(c=>c.value)).not.toContain('five-weekly');
  const modeQuestion=questions.find(q=>q.id==='scheduleMode')!;
  expect(choicesFor(modeQuestion,{library:'women',trainingSchedule:'five-weekly'}).map(c=>c.value)).toEqual([]);
  expect(evaluateRecommendations(base({equipment:'home',homeEquipment:'no'}),developmentFixtures).status).toBe('home-equipment-unavailable');
 });

 it('preserves selected package and handbook while changing answers and switching bundles',()=>{
  expect(handbooks('Plus','nutrition')).toEqual([]);expect(handbooks('Pro','nutrition')).toEqual(['nutrition']);expect(handbooks('Max','nutrition')).toHaveLength(5);
  const a=base({trainingSchedule:'four-weekly',focusPair:'chestBack',postureConcern:'yes',postureIds:serializePostureIds(['anterior-pelvic-tilt'])});
  const p=developmentFixtures.find(plan=>plan.canonicalSplitId==='mirror-ap4'&&plan.level==='beginner'&&plan.focus==='chestBack'&&plan.environment==='gym'&&plan.timeVersion==='standard')!;
  let d=fresh();d.answers=a;d.revision=7;d.planId=p.id;d.planVersion=p.version;d.packageId='Plus';d.book='posture';d.snapshot=selectionSnapshot(d,p,'Plus','posture');
  d=changeAnswer(d,'goal','fatLoss');expect(d.planId).toBe(p.id);expect(d.packageId).toBe('Plus');expect(d.book).toBe('posture');
  d=changeAnswer(d,'equipment','home');expect(d.planId).toBeNull();expect(d.packageId).toBe('Plus');expect(d.book).toBe('posture');
  const restored=restore(JSON.stringify({...d,answers:{...a,trainingSchedule:'four-weekly'},step:0,stepId:'name',planId:p.id,planVersion:p.version,snapshot:selectionSnapshot(d,p,'Pro','posture'),packageId:'Pro',book:'posture'}));
  expect(restored.packageId).toBe('Pro');expect(restored.book).toBe('posture');
 });

 it('carries the complete variant and actual package benefits in a concise Arabic message',()=>{
  const a=base({name:'Mona',library:'women',focusPair:'glutesHamstrings',trainingSchedule:'three-nonconsecutive',scheduleMode:'rolling',legPlacement:'any',equipment:'home',homeEquipment:'yes',sessionTimeCap:'59',postureConcern:'yes',postureIds:serializePostureIds(['anterior-pelvic-tilt','rounded-shoulders'])});
  const p=developmentFixtures.find(plan=>plan.canonicalSplitId==='sculpt-fb-eod3'&&plan.level==='beginner'&&plan.focus==='glutesHamstrings'&&plan.environment==='home'&&plan.timeVersion==='time-efficient')!;
  const subtitle=formatVariantSubtitle(a,p,'en');expect(subtitle).toContain('rolling 2-day cycle');expect(subtitle).toContain('Glutes & Hamstrings');expect(subtitle).toContain('Cave Code');expect(subtitle).toContain('Time-efficient');expect(subtitle).toContain('Anterior pelvic tilt');expect(subtitle).toContain('Rounded shoulders');
  const message=makeDraft(a,p,'Pro','posture','en','CC-PRIVATE');expect(message).toContain('أهلًا، أنا Mona، عايزة');expect(message).toContain('SCULPT MODE — Full Body');expect(message).toContain('متدربة');expect(message).toContain('مبتدئ');expect(message).toContain('الأرداف والخلفية');expect(message).toContain('كود البيت');expect(message).toContain('موفر للوقت');expect(message).toContain('دورة متحركة كل 2 يوم');expect(message).toContain('انحناء الكتاف للأمام');expect(message).toContain('ميل الحوض للأمام');expect(message).toContain('Pro');expect(message).toContain('6 \u0634\u0647\u0640\u0648\u0631');expect(message).toContain('كتاب للانحراف القوامي المخصص');expect(message).not.toContain('CC-PRIVATE');expect(message).not.toContain(p.id);expect(message).not.toContain('EGP');expect(message).not.toContain('175');expect(message).not.toContain('65');expect(message).not.toContain('fully customized');
  const ar=makeDraft(a,p,'Pro','posture','ar','CC-PRIVATE');expect(ar).toContain('عايزة');expect(ar).not.toContain(p.id);expect(ar).not.toContain('EGP');
  const plus=makeDraft(a,p,'Plus','posture','ar');expect(plus).toContain('Plus');expect(plus).toContain('3 \u0634\u0647\u0640\u0648\u0631');expect(plus).not.toContain('كتاب واحد');
  const max=makeDraft(a,p,'Max','posture','ar');expect(max).toContain('Max');expect(max).toContain('12 \u0634\u0647\u0640\u0648\u0631');expect(max).toContain('الكتب التعليمية الخمسة كاملة');expect(max).not.toContain('كتاب للانحراف القوامي المخصص');
  expect(new URL(whatsappUrl(message)).searchParams.get('text')).toBe(message);
  expect(makeConsultationDraft(a,'ar')).toContain('ملقتش برنامج متاح');
 });

 it('migrates old numeric experience and retired answers, while preserving the selected bundle',()=>{
  const old={schema:6,answers:{name:'Tester',library:'men',equipment:'gym',trainingSchedule:'four-weekly',trainingMonths:'17',regularLast18Months:'yes',affectsTraining:'yes',healthDetails:'old note',focusPair:'fullArms',dietConsistency:'yes',legPlacement:'no-dedicated',legFrequency:'2',postureIds:'["rounded-shoulders"]'},step:7,stepId:'affectsTraining',planId:'legacy',planVersion:1,packageId:'Pro',book:'nutrition',snapshot:null,revision:3,reference:'CC-OLD',timestamp:'2026-10-20T00:00:00.000Z'};
  const d=restore(JSON.stringify(old));expect(d.schema).toBe(8);expect(d.answers.scheduleMode).toBe('fixed');expect(d.answers.experienceBand).toBe('under18');expect(d.answers.focusPair).toBe('armsShoulders');expect(d.answers.legPlacement).toBe('mixed');expect(d.planId).toBeNull();expect(d.packageId).toBe('Pro');expect(d.book).toBe('nutrition');
  const current=changeAnswer({...fresh(),answers:{library:'men',equipment:'gym',trainingSchedule:'five-weekly',scheduleMode:'fixed',focusPair:'chestBack'}},'library','women');
  expect(current.answers.focusPair).toBeUndefined();expect(current.answers.trainingSchedule).toBeUndefined();
  expect(parsePostureIds(serializePostureIds(['rounded-shoulders']))).toEqual(['rounded-shoulders']);
 });
});
