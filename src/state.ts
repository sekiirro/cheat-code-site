import {activeQuestions,choicesFor,firstMissing,parsePostureIds,serializePostureIds,validate,type Answers} from './quiz';
import {packages,bookIds,type PackageId} from './purchase';
import {ENGINE_VERSION,CATALOG_VERSION,snapshotPlanMetadata,type Plan,type PlanMetadataSnapshot} from './catalog';
export type SelectionSnapshot={answersRevision:number;engineVersion:string;catalogVersion:string;variantId:string;variantVersion:number;variantMetadata:PlanMetadataSnapshot;packageId:PackageId;handbookIds:string[]|null;postureAddOnIds:string[];appMonths:number;priceEGP:number;timestamp:string};
export type Draft={schema:8;answers:Answers;step:number;stepId:string|null;planId:string|null;planVersion:number|null;packageId:PackageId|null;books:string[];book:string|null;snapshot:SelectionSnapshot|null;revision:number;reference:string;timestamp:string};
export function fresh():Draft{return {schema:8,answers:{},step:0,stepId:'name',planId:null,planVersion:null,packageId:null,books:[],book:null,snapshot:null,revision:0,reference:`CC-${crypto.randomUUID().slice(0,8).toUpperCase()}`,timestamp:new Date().toISOString()};}
export function selectionSnapshot(d:Draft,plan:Plan,packageId:PackageId,handbooks:string|string[]|null):SelectionSnapshot{return {answersRevision:d.revision,engineVersion:ENGINE_VERSION,catalogVersion:CATALOG_VERSION,variantId:plan.id,variantVersion:plan.version,variantMetadata:snapshotPlanMetadata(plan),packageId,handbookIds:packageId==='Pro'?(Array.isArray(handbooks)?handbooks:handbooks?[handbooks]:[]):null,postureAddOnIds:parsePostureIds(d.answers.postureIds),appMonths:packages[packageId].months,priceEGP:packages[packageId].price,timestamp:new Date().toISOString()};}
function clearVariant(d:any){d.planId=null;d.planVersion=null;d.snapshot=null;}
function mapLegacyAnswers(answers:Answers){
 const a={...answers};
 if(a.equipment==='limited')a.equipment='home';
 if(a.equipment!=='home')delete a.homeEquipment;
 if(a.equipment==='home'&&a.homeEquipment!=='yes'&&a.homeEquipment!=='no')delete a.homeEquipment;
 if(['three-consecutive','three-nonconsecutive','four-weekly','five-weekly','two-weekly'].includes(a.trainingSchedule)){if(!a.scheduleMode)a.scheduleMode='fixed';}else{delete a.trainingSchedule;delete a.scheduleMode;}
 if(a.scheduleMode!=='fixed'&&a.scheduleMode!=='rolling')delete a.scheduleMode;
 if(a.focusPair==='fullArms'||a.focusPair==='shouldersArms')a.focusPair='armsShoulders';
 const oldMonths=Number(a.trainingMonths);
 if(a.trainingMonths?.trim()&&Number.isFinite(oldMonths)&&oldMonths>=0)a.experienceBand=oldMonths>=18?'18plus':'under18';
 else if(['under18','18plus'].includes(a.experienceBand??'')){}else if(['lessThan18','less-than-18','under-18'].includes(a.experienceBand??''))a.experienceBand='under18';else if(['18-or-more','18monthsplus','18+'].includes(a.experienceBand??''))a.experienceBand='18plus';else delete a.experienceBand;
 delete a.trainingMonths;delete a.legFrequency;delete a.affectsTraining;delete a.healthDetails;
 a.postureIds=serializePostureIds(parsePostureIds(a.postureIds));
 if(a.legPlacement==='no-dedicated')a.legPlacement='mixed';
 return a;
}
function migrateDraft(d:any){
 const previousStepId=d.stepId,previousStep=d.step;d.answers=mapLegacyAnswers(d.answers);d.books=Array.isArray(d.books)?[...new Set(d.books.filter((id:string)=>bookIds.includes(id)))].slice(0,3):d.book&&bookIds.includes(d.book)?[d.book]:[];d.book=d.books[0]??null;d.schema=8;d.revision=(Number.isInteger(d.revision)?d.revision:0)+1;
 const active=activeQuestions(d.answers),savedStep=active.findIndex(q=>q.id===previousStepId),missing=firstMissing(d.answers);
 d.step=savedStep>=0?savedStep:missing>=0?missing:Math.min(Math.max(0,Number(previousStep)||0),active.length-1);d.stepId=active[d.step]?.id??null;clearVariant(d);return d;
}
function reconcileAnswers(answers:Answers){
 const next={...answers};
 if(next.equipment!=='home')delete next.homeEquipment;
 if(!activeQuestions(next).some(q=>q.id==='gymAvailableAllWeek'))delete next.gymAvailableAllWeek;
 for(const q of activeQuestions(next)){
  if(!next[q.id]||!q.choices)continue;
  if(!choicesFor(q,next).some(choice=>choice.value===next[q.id]))delete next[q.id];
 }
 return next;
}
export function restore(raw:string|null):Draft{
 try{
  const d=JSON.parse(raw??'null');
  if(!d||![1,2,3,4,5,6,7,8].includes(d.schema)||!d.answers||typeof d.answers!=='object'||Array.isArray(d.answers)||Object.values(d.answers).some(v=>typeof v!=='string')||!Number.isInteger(d.step)||d.step<0||d.step>30||typeof d.reference!=='string'||typeof d.timestamp!=='string'||!Number.isInteger(d.revision)||!(d.planId===null||typeof d.planId==='string')||!(d.packageId===null||d.packageId in packages)||!(d.book===null||d.book===undefined||bookIds.includes(d.book))||(d.books!==undefined&&(!Array.isArray(d.books)||d.books.some((id:string)=>!bookIds.includes(id)))))return fresh();
  if(d.schema<8)migrateDraft(d);else{d.books=[...new Set(d.books?.length?d.books:(d.book?[d.book]:[]))].slice(0,3);d.book=d.books[0]??null;delete d.answers.affectsTraining;delete d.answers.healthDetails;delete d.answers.trainingMonths;if(d.answers.legPlacement==='no-dedicated')d.answers.legPlacement='mixed';d.answers=reconcileAnswers(d.answers);}
  const active=activeQuestions(d.answers),savedStep=active.findIndex(q=>q.id===d.stepId);if(savedStep>=0)d.step=savedStep;else{d.step=Math.min(d.step,Math.max(0,active.length-1));d.stepId=active[d.step]?.id??active[0]?.id??null;}
  if(d.planId&&(!Number.isInteger(d.planVersion)||(d.packageId&&(!d.snapshot||d.snapshot.catalogVersion!==CATALOG_VERSION||d.snapshot.engineVersion!==ENGINE_VERSION||d.snapshot.variantId!==d.planId||d.snapshot.variantVersion!==d.planVersion||d.snapshot.priceEGP!==packages[d.packageId as PackageId].price))))clearVariant(d);
  const missing=firstMissing(d.answers);if(missing>=0){d.step=Math.min(d.step,missing);d.stepId=active[d.step]?.id??active[missing]?.id??null;clearVariant(d);}
  return d as Draft;
 }catch{return fresh();}
}
export function changeAnswer(d:Draft,key:string,value:string):Draft{
 if(d.answers[key]===value)return d;
 const raw={...d.answers,[key]:value};
 if(key==='equipment'){delete raw.homeEquipment;delete raw.gymAvailableAllWeek;}
 if(key==='scheduleMode')delete raw.gymAvailableAllWeek;
 if(key==='postureConcern'&&value==='no')delete raw.postureIds;
 const answers=reconcileAnswers(raw),postureOnly=key==='postureIds'||key==='postureConcern',contextOnly=['name','heightCm','weightKg','dietConsistency','goal'].includes(key),revision=d.revision+1;
 const snapshot=postureOnly&&d.snapshot?{...d.snapshot,answersRevision:revision,postureAddOnIds:parsePostureIds(answers.postureIds)}:contextOnly&&d.snapshot?{...d.snapshot,answersRevision:revision}:null;
 return {...d,schema:8,answers,revision,snapshot,...(postureOnly||contextOnly?{}:{planId:null,planVersion:null})};
}
export const completed=(a:Answers)=>activeQuestions(a).filter(q=>!validate(q,a)).length;
export function stepIdAt(a:Answers,index:number){return activeQuestions(a)[index]?.id??null;}
export function stepIndexFor(d:Draft){const active=activeQuestions(d.answers),byId=active.findIndex(q=>q.id===d.stepId);return byId>=0?byId:Math.min(d.step,Math.max(0,active.length-1));}
