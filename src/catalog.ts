import type {Answers,FocusId,PostureId,ScheduleId,ScheduleMode} from './quiz';
import {parsePostureIds} from './quiz';
import type {Locale} from './content';
import type {ProgramCycleId} from './routes';

export type Tier='beginner'|'advanced';
export type Library='men'|'women';
export type Environment='gym'|'home';
export type FulfillmentReadiness='ready'|'asset-unmapped'|'not-authored'|'needs-review';
export type DisplayName={en:string;ar:string};
export type Plan={
 id:string;version:number;canonicalSplitId:string;structureOrder:number;technicalName:DisplayName;sourceLabel:string;
 brand:{id:string;sourceLabel:string;displayName:DisplayName};splitFamily:{id:string;sourceLabel:string;displayName:DisplayName};proposedDisplayName:DisplayName;
 routeMode:ScheduleMode;entryScheduleIds:ScheduleId[];
 schedule:{id:ScheduleId|null;mode:ScheduleMode;cycleId:ProgramCycleId;daysPerWeek:number|null;cycleDays:number|null;sessionsPerCycle:number|null;weeklySessionCounts:[number,number]|null;sessionSequence:string[];source:'owner-inventory'|'owner-confirmation'|'owner-confirmation-pending'};
 candidateScheduleIds:ScheduleId[];level:Tier;focus:FocusId;sourceFocusLabel:string;libraryScope:Library[];
 edition:{id:'gym'|'cave-code-home';sourceLabel:string;displayName:DisplayName;environment:Environment};environment:Environment;
 requiredEquipment:string[];legPlacement:'separate'|'mixed'|null;dedicatedLegDaysPerCycle:number;requiresGymAllWeek:boolean;
 legExposures:{count:number;periodDays:7|14}|null;sessionDuration:{min:number;max:number;includesWarmup:boolean};timeVersion:'standard'|'time-efficient';
 assetId:string|null;sourceAssetIds:string[];assetMappingStatus:'mapped'|'unmapped';publicationStatus:'published'|'unpublished';goalTags:string[];
 confirmationStatus:'owner-supplied'|'owner-confirmed';fulfillmentReadiness:FulfillmentReadiness;unresolvedFields:string[];reviewFlags:string[];priority:number|null;parentVariantId?:string;
};
export type PlanMetadataSnapshot=Pick<Plan,'id'|'version'|'canonicalSplitId'|'structureOrder'|'technicalName'|'sourceLabel'|'brand'|'splitFamily'|'proposedDisplayName'|'routeMode'|'entryScheduleIds'|'schedule'|'level'|'focus'|'sourceFocusLabel'|'libraryScope'|'edition'|'environment'|'requiredEquipment'|'legPlacement'|'dedicatedLegDaysPerCycle'|'requiresGymAllWeek'|'legExposures'|'sessionDuration'|'timeVersion'|'assetId'|'sourceAssetIds'|'assetMappingStatus'|'publicationStatus'|'confirmationStatus'|'fulfillmentReadiness'|'unresolvedFields'|'reviewFlags'>;
export type MatchReason='route'|'level'|'focus'|'library'|'environment'|'time-version'|'equipment'|'leg-placement'|'leg-enjoyment'|'posture-addons';
export type ExclusionRule='route'|'level'|'focus'|'library'|'environment'|'duration'|'equipment'|'leg-placement'|'availability'|'safety';
export type ScoreFactor='focus'|'experience'|'leg-placement'|'leg-enjoyment';
export type ScoreLine={factor:ScoreFactor;match:0|25|50|75|100;weight:number;points:number};
export type Recommendation=Plan&{score:number;scoreBreakdown:ScoreLine[];fitStatus:'mapped'|'asset-unmapped';reasons:MatchReason[];tradeoffs:MatchReason[];unverifiedFields:string[];postureAddOnIds:PostureId[]};
export type RecommendationAnalysis={status:'confirmed'|'provisional'|'uncovered'|'catalog-empty'|'human-review'|'home-equipment-unavailable'|'gym-availability-required';tier:Tier;recommendations:Recommendation[];eligible:Recommendation[];excludedByRule:Record<ExclusionRule,number>;missingFields:string[];gapCodes:string[]};
export const EXPERIENCE_BOUNDARY_MONTHS=18;
export const ENGINE_VERSION='4.0.0';
export const CATALOG_VERSION='approved-split-routes-2026-10-23-v4';
export const publishedCatalog:Plan[]=[];
export const aliasMap=[
 {source:'FEOD',canonical:'Full Body Every Other Day',status:'owner-confirmed-equivalent' as const,reason:'FEOD retains its source label; its confirmed cycle is TRAIN / REST.'},
 {source:'FBEOD',canonical:'Full Body Every Other Day',status:'owner-confirmed-equivalent' as const,reason:'FBEOD retains its source label; its confirmed cycle is TRAIN / REST.'},
 {source:'PPL / UL',canonical:'PPL / Upper / Lower',status:'normalized-display-only' as const,reason:'Kept distinct from PPL / Push / Pull.'},
 {source:'HYPRID CORE CODE',canonical:'HYBRID CORE CODE',status:'corrected-display-only' as const,reason:'Original spelling remains available on each source asset.'},
 {source:'TRICORE CODE',canonical:'TRIPEAK CODE',status:'owner-requested-display-normalization' as const,reason:'Source asset labels are retained; the display name follows the approved catalog.'},
];
export const rankingPolicy={weights:{focus:40,experience:30,legPlacement:20,legEnjoyment:10},source:'Approved V4 ranking weights; eligibility is evaluated before ranking.'} as const;
export function classify(a:Answers):Tier{return a.experienceBand==='18plus'&&a.regularLast18Months==='yes'?'advanced':'beginner';}
export function snapshotPlanMetadata(p:Plan):PlanMetadataSnapshot{
 const {id,version,canonicalSplitId,structureOrder,technicalName,sourceLabel,brand,splitFamily,proposedDisplayName,routeMode,entryScheduleIds,schedule,level,focus,sourceFocusLabel,libraryScope,edition,environment,requiredEquipment,legPlacement,dedicatedLegDaysPerCycle,requiresGymAllWeek,legExposures,sessionDuration,timeVersion,assetId,sourceAssetIds,assetMappingStatus,publicationStatus,confirmationStatus,fulfillmentReadiness,unresolvedFields,reviewFlags}=p;
 return {id,version,canonicalSplitId,structureOrder,technicalName,sourceLabel,brand,splitFamily,proposedDisplayName,routeMode,entryScheduleIds:[...entryScheduleIds],schedule:{...schedule,weeklySessionCounts:schedule.weeklySessionCounts?[...schedule.weeklySessionCounts] as [number,number]:null,sessionSequence:[...schedule.sessionSequence]},level,focus,sourceFocusLabel,libraryScope:[...libraryScope],edition,environment,requiredEquipment:[...requiredEquipment],legPlacement,dedicatedLegDaysPerCycle,requiresGymAllWeek,legExposures:legExposures?{...legExposures}:null,sessionDuration:{...sessionDuration},timeVersion,assetId,sourceAssetIds:[...sourceAssetIds],assetMappingStatus,publicationStatus,confirmationStatus,fulfillmentReadiness,unresolvedFields:[...unresolvedFields],reviewFlags:[...reviewFlags]};
}
export function displayBrand(p:Plan,locale:Locale){return p.edition.id==='cave-code-home'?p.edition.displayName[locale]:p.brand.displayName[locale];}
export function displayProgram(p:Plan,locale:Locale){return p.proposedDisplayName[locale];}
const focusLabels:Record<FocusId,DisplayName>={chestBack:{en:'Chest & Back',ar:'الصدر والظهر'},armsShoulders:{en:'Shoulders & Arms',ar:'الكتف والذراع'},glutesHamstrings:{en:'Glutes & Hamstrings',ar:'الأرداف والخلفية'}};
export function displayFocus(value:FocusId|null,locale:Locale){return value?focusLabels[value][locale]:(locale==='en'?'Focus pending':'التركيز غير محدد');}
export function displayLevel(value:Tier|null,locale:Locale){return !value?(locale==='en'?'Level pending':'المستوى غير محدد'):locale==='en'?(value==='advanced'?'ADVANCED':'BEGINNER'):(value==='advanced'?'متقدم':'مبتدئ');}
const scheduleLabels:Record<ScheduleId,DisplayName>={'two-weekly':{en:'2 days per week',ar:'يومين في الأسبوع'},'three-consecutive':{en:'3 consecutive days',ar:'٣ أيام متتالية'},'three-nonconsecutive':{en:'3 nonconsecutive days per week',ar:'٣ أيام غير متتالية في الأسبوع'},'four-weekly':{en:'4 days per week',ar:'٤ أيام في الأسبوع'},'five-weekly':{en:'5 days per week',ar:'٥ أيام في الأسبوع'}};
export function displaySchedule(value:ScheduleId|null,locale:Locale){return value?scheduleLabels[value][locale]:(locale==='en'?'Program cycle':'دورة البرنامج');}
export function displayEnvironment(value:Environment,locale:Locale){return locale==='en'?(value==='home'?'Cave Code · at home':'Gym edition'):(value==='home'?'كود البيت · في البيت':'نسخة الجيم');}
const readinessLabels:Record<FulfillmentReadiness,DisplayName>={ready:{en:'Ready for delivery',ar:'جاهز للتسليم'},'asset-unmapped':{en:'Workout file mapping pending',ar:'ربط ملف التمرين غير مكتمل'},'not-authored':{en:'Workout not authored',ar:'التمرين لم يُكتب بعد'},'needs-review':{en:'Needs program review',ar:'البرنامج يحتاج مراجعة'}};
export function displayReadiness(value:FulfillmentReadiness,locale:Locale){return readinessLabels[value][locale];}
export function displaySplit(p:Plan,locale:Locale){return p.splitFamily.displayName[locale];}
export function displayTimeVersion(value:Plan['timeVersion'],locale:Locale){return locale==='en'?(value==='time-efficient'?'TIME-EFFICIENT':'STANDARD'):(value==='time-efficient'?'موفر للوقت':'قياسي');}

const exclusionRules:ExclusionRule[]=['route','level','focus','library','environment','duration','equipment','leg-placement','availability','safety'];
function emptyCounts():Record<ExclusionRule,number>{return Object.fromEntries(exclusionRules.map(rule=>[rule,0])) as Record<ExclusionRule,number>;}
export type CandidateConditionTrace={rule:ExclusionRule;status:'passed'|'failed'|'unverified';actual:string;required:string;note?:string};
const durationFor=(a:Answers)=>a.sessionTimeCap==='59'?'time-efficient':'standard';
function enjoymentScore(a:Answers,p:Plan):ScoreLine['match']{
 if(a.legAttitude==='neutral'||!a.legAttitude)return 50;
 const count=p.dedicatedLegDaysPerCycle;
 const value=a.legAttitude==='love'?(count===0?25:count===1?75:100):(count===0?100:count===1?75:25);
 return value as ScoreLine['match'];
}
function candidateFor(a:Answers,p:Plan,counts:Record<ExclusionRule,number>,trace?:CandidateConditionTrace[]):Recommendation|null{
 const fail=(rule:ExclusionRule,actual:string,required:string)=>{trace?.push({rule,status:'failed',actual,required});counts[rule]++;return null;};
 const pass=(rule:ExclusionRule,actual:string,required:string,note?:string)=>trace?.push({rule,status:'passed',actual,required,...(note?{note}:{})});
 const expectedEnvironment=a.equipment==='home'?'home':'gym';
 if(p.environment!==expectedEnvironment)return fail('environment',a.equipment??'unanswered',p.environment);pass('environment',p.environment,p.environment);
 if(p.routeMode!==a.scheduleMode||!p.entryScheduleIds.includes(a.trainingSchedule as ScheduleId))return fail('route',`${a.scheduleMode}/${a.trainingSchedule}`,`${p.routeMode}/${p.entryScheduleIds.join('|')}`);pass('route',`${p.routeMode}/${a.trainingSchedule}`,`${p.routeMode}/${p.entryScheduleIds.join('|')}`);
 const tier=classify(a);
 if(p.level!==tier)return fail('level',tier,p.level);pass('level',tier,p.level);
 if(!p.libraryScope.includes(a.library as Library))return fail('library',a.library??'unanswered',p.libraryScope.join('|'));pass('library',a.library,p.libraryScope.join('|'));
 if(p.focus!==a.focusPair)return fail('focus',a.focusPair??'unanswered',p.focus);pass('focus',p.focus,p.focus);
 if(expectedEnvironment==='home'&&a.homeEquipment!=='yes')return fail('equipment',a.homeEquipment==='no'?'missing at least one item':'not confirmed','dumbbells AND resistance bands');pass('equipment',expectedEnvironment==='home'?'both home items confirmed':'gym selected',p.requiredEquipment.join(' + '));
 if(p.timeVersion!==durationFor(a))return fail('duration',durationFor(a),p.timeVersion);pass('duration',durationFor(a),p.timeVersion);
 if(p.requiresGymAllWeek&&expectedEnvironment==='gym'&&a.gymAvailableAllWeek!=='yes'){
  if(a.gymAvailableAllWeek==='no')return fail('availability','gym not available every day','gym available throughout the rolling cycle');
  trace?.push({rule:'availability',status:'unverified',actual:'not answered',required:'gym availability throughout the rolling cycle'});
  counts.availability++;
  return null;
 }
 pass('availability',p.requiresGymAllWeek?'gym available throughout cycle':'not required',p.requiresGymAllWeek?'yes':'no');
 if(a.legPlacement==='separate'&&p.dedicatedLegDaysPerCycle===0)return fail('leg-placement',a.legPlacement,'at least one dedicated leg day');
 if(a.legPlacement==='mixed'&&p.dedicatedLegDaysPerCycle>0)return fail('leg-placement',a.legPlacement,'no dedicated leg-only days');
 pass('leg-placement',a.legPlacement??'unanswered',`${p.dedicatedLegDaysPerCycle} dedicated leg days per cycle`);
 const focusMatch=100,experienceMatch=100,placementMatch=100;
 const enjoyment=enjoymentScore(a,p);
 const scoreBreakdown:ScoreLine[]=[
  {factor:'focus',match:focusMatch,weight:rankingPolicy.weights.focus,points:focusMatch*rankingPolicy.weights.focus/100},
  {factor:'experience',match:experienceMatch,weight:rankingPolicy.weights.experience,points:experienceMatch*rankingPolicy.weights.experience/100},
  {factor:'leg-placement',match:placementMatch,weight:rankingPolicy.weights.legPlacement,points:placementMatch*rankingPolicy.weights.legPlacement/100},
  {factor:'leg-enjoyment',match:enjoyment,weight:rankingPolicy.weights.legEnjoyment,points:enjoyment*rankingPolicy.weights.legEnjoyment/100},
 ];
 const score=Math.round(scoreBreakdown.reduce((sum,line)=>sum+line.points,0)*100)/100;
 const tradeoffs:MatchReason[]=[];
 if(a.legAttitude==='love'&&p.dedicatedLegDaysPerCycle===0||a.legAttitude==='hard'&&p.dedicatedLegDaysPerCycle>1)tradeoffs.push('leg-enjoyment');
 const postureAddOnIds=parsePostureIds(a.postureIds),reasons:MatchReason[]=['route','level','focus','library','environment','time-version','equipment'];
 if(a.legPlacement==='separate'||a.legPlacement==='mixed')reasons.push('leg-placement');
 if(a.legAttitude==='love'||a.legAttitude==='hard')reasons.push('leg-enjoyment');
 if(postureAddOnIds.length)reasons.push('posture-addons');
 const unverified=[...new Set(p.unresolvedFields)];
 return {...p,score,scoreBreakdown,fitStatus:p.assetId?'mapped':'asset-unmapped',reasons,tradeoffs,unverifiedFields:unverified,postureAddOnIds};
}
export function evaluateRecommendations(a:Answers,catalog:Plan[]):RecommendationAnalysis{
 const tier=classify(a),excludedByRule=emptyCounts();
 if(Number(a.ageYears)<18)return {status:'human-review',tier,recommendations:[],eligible:[],excludedByRule,missingFields:[],gapCodes:['outside-ordinary-matching']};
 if(a.equipment==='home'&&a.homeEquipment==='no')return {status:'home-equipment-unavailable',tier,recommendations:[],eligible:[],excludedByRule,missingFields:['dumbbells','resistance bands'],gapCodes:['home-equipment-not-available']};
 if(!catalog.length)return {status:'catalog-empty',tier,recommendations:[],eligible:[],excludedByRule,missingFields:['recommendation catalog'],gapCodes:['no-recommendation-routes']};
 const eligible=catalog.map(plan=>candidateFor(a,plan,excludedByRule)).filter((plan):plan is Recommendation=>plan!==null);
 eligible.sort((left,right)=>right.score-left.score||left.structureOrder-right.structureOrder||left.canonicalSplitId.localeCompare(right.canonicalSplitId)||left.id.localeCompare(right.id));
 const missingFields=[...new Set(eligible.flatMap(plan=>plan.unverifiedFields))].sort();
 const potentialAvailability=catalog.some(p=>p.requiresGymAllWeek&&p.environment===(a.equipment==='home'?'home':'gym')&&p.routeMode===a.scheduleMode&&p.entryScheduleIds.includes(a.trainingSchedule as ScheduleId)&&p.level===tier&&p.focus===a.focusPair&&p.libraryScope.includes(a.library as Library));
 const status:RecommendationAnalysis['status']=eligible.length?(eligible.every(plan=>plan.assetId&&plan.fulfillmentReadiness==='ready'&&plan.publicationStatus==='published'&&plan.unresolvedFields.length===0)?'confirmed':'provisional'):potentialAvailability&&a.equipment==='gym'&&a.gymAvailableAllWeek!=='yes'&&a.gymAvailableAllWeek!=='no'?'gym-availability-required':'uncovered';
 const gapCodes=eligible.length?missingFields.map(field=>`unverified:${field}`):[...new Set(Object.entries(excludedByRule).filter(([,count])=>count>0).map(([rule])=>`filtered:${rule}`))];
 return {status,tier,recommendations:eligible,eligible,excludedByRule,missingFields,gapCodes};
}
export function recommend(a:Answers,catalog:Plan[]){return evaluateRecommendations(a,catalog).recommendations;}
export type PlanDecisionTrace={plan:Plan;disposition:'recommended'|'ranked-lower'|'tied'|'incompatible'|'not-evaluated';rank:number|null;firstExclusionRule?:ExclusionRule;recommendation?:Recommendation;conditions:CandidateConditionTrace[];gateReason?:RecommendationAnalysis['status']};
export type RecommendationTrace={analysis:RecommendationAnalysis;decisions:PlanDecisionTrace[];filterStages:{rule:ExclusionRule;excluded:number;remaining:number}[];shortCircuit:RecommendationAnalysis['status']|null};
const filterOrder:ExclusionRule[]=['environment','route','level','library','focus','equipment','duration','availability','leg-placement'];
export function traceRecommendations(a:Answers,catalog:Plan[]):RecommendationTrace{
 const analysis=evaluateRecommendations(a,catalog),gate=['human-review','home-equipment-unavailable','catalog-empty'].includes(analysis.status)?analysis.status:null;
 const ranks=new Map(analysis.eligible.map((item,index)=>[item.id,index+1]));
 const filterStages:{rule:ExclusionRule;excluded:number;remaining:number}[]=[];let remaining=catalog.length;
 for(const rule of filterOrder){remaining=Math.max(0,remaining-(analysis.excludedByRule[rule]??0));filterStages.push({rule,excluded:analysis.excludedByRule[rule]??0,remaining});}
 const decisions=catalog.map((plan):PlanDecisionTrace=>{
  if(gate)return {plan,disposition:'not-evaluated',rank:null,conditions:[],gateReason:gate};
  const rank=ranks.get(plan.id),recommendation=analysis.eligible.find(item=>item.id===plan.id),counts=emptyCounts(),conditions:CandidateConditionTrace[]=[];
  candidateFor(a,plan,counts,conditions);const firstExclusionRule=conditions.find(condition=>condition.status==='failed'||condition.status==='unverified')?.rule;
  if(rank&&recommendation){const prev=analysis.eligible[rank-2],next=analysis.eligible[rank];const tied=(prev?.score===recommendation.score)||(next?.score===recommendation.score);return {plan,disposition:tied?'tied':rank===1?'recommended':'ranked-lower',rank,recommendation,conditions};}
  return {plan,disposition:'incompatible',rank:null,conditions,...(firstExclusionRule?{firstExclusionRule}:{})};
 });
 return {analysis,decisions,filterStages,shortCircuit:gate};
}
export function catalogFingerprint(catalog:Plan[]){const payload=JSON.stringify(catalog);let hash=2166136261;for(let i=0;i<payload.length;i++)hash=Math.imul(hash^payload.charCodeAt(i),16777619);return `fnv1a32-${(hash>>>0).toString(16).padStart(8,'0')}`;}
