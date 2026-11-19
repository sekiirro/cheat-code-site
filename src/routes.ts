import type {FocusId, ScheduleId, ScheduleMode} from './quiz';
type Library='men'|'women';

export type ProgramCycleId = 'fixed-weekly' | 'flexible-two-session' | 'full-body-rolling' | 'full-body-eod' | 'upper-lower-rolling' | 'anterior-posterior-rolling' | 'torso-limbs-rolling' | 'sculpt-full-body-eod' | 'upper-lower-repeating';
export type LocalizedName = {en:string; ar:string};
export type RouteDefinition = {
 id:string; order:number; brandId:string; brandSource:string; brandName:LocalizedName;
 splitId:string; splitSource:string; splitName:LocalizedName; splitSequence:string[];
 mode:ScheduleMode; entryScheduleIds:ScheduleId[]; cycleId:ProgramCycleId;
 cycleDays:number; sessionsPerCycle:number; weeklySessionCounts:[number,number]|null; sessionSequence:string[];
 daysPerWeek:number; hasDedicatedLegDay:boolean; dedicatedLegDaysPerCycle:number; requiresGymAllWeek:boolean;
 libraryScope:Library[]; focus:FocusId[]; sourceAssetIds:string[]; assetByLevelFocus?:Record<string,string>;
 notes?:string[]; readiness?:'needs-review';
};
const n=(en:string,ar:string):LocalizedName=>({en,ar});
const names:Record<string,{source:string;en:string;ar:string}>={
 'essential-code':{source:'ESSENTIAL CODE',en:'ESSENTIAL CODE',ar:'إسينشال كود'},
 'tripeak-code':{source:'TRICORE CODE',en:'TRIPEAK CODE',ar:'TRIPEAK CODE'},
 'core-limbs-code':{source:'CORE & LIMBS CODE',en:'CORE & LIMBS CODE',ar:'CORE & LIMBS CODE'},
 'symmetry-code':{source:'SYMMETRY CODE',en:'SYMMETRY CODE',ar:'SYMMETRY CODE'},
 'mirror-code':{source:'MIRROR CODE',en:'MIRROR CODE',ar:'MIRROR CODE'},
 'hybrid-core-code':{source:'HYPRID CORE CODE',en:'HYBRID CORE CODE',ar:'HYBRID CORE CODE'},
 'arnold-split':{source:'ARNOLD + ANT POST',en:'HYPRID CORE CODE',ar:'HYPRID CORE CODE'},
 'full-body-program':{source:'FULL BODY',en:'FULL BODY',ar:'FULL BODY'},
 'rhythm-code':{source:'RYTHM CODE',en:'RHYTHM CODE',ar:'RHYTHM CODE'},
 'pulse-code':{source:'PULSE CODE',en:'PULSE CODE',ar:'PULSE CODE'},
 'mirror-flow-code':{source:'MIRROR FLOW CODE',en:'MIRROR FLOW CODE',ar:'MIRROR FLOW CODE'},
 'sculpt-mode':{source:'SCULPT MODE',en:'SCULPT MODE',ar:'SCULPT MODE'},
};
const days:Record<string,string>={'Upper':'علوي','Lower':'سفلي','Anterior':'أمامي','Posterior':'خلفي','Torso':'الجذع','Limbs':'الأطراف','Full Body':'جسم كامل','Full Body A':'جسم كامل A','Full Body B':'جسم كامل B','Full Body C':'جسم كامل C','Push':'دفع','Pull':'سحب','Leg':'رجل','Legs':'رجل','Chest & Back':'صدر وظهر','Shoulders & Arms':'كتف وذراع'};
const male:Library[]=['men'], female:Library[]=['women'];
const maleFocus:FocusId[]=['chestBack','armsShoulders'], femaleFocus:FocusId[]=['glutesHamstrings'];
type Input=Omit<RouteDefinition,'brandSource'|'brandName'|'splitName'>;
function make(input:Input):RouteDefinition{const brand=names[input.brandId];return {...input,brandSource:brand.source,brandName:n(brand.en,brand.ar),splitName:n(input.splitSequence.join(' / '),input.splitSequence.map(x=>days[x]??x).join(' / '))};}
function fixed(id:string,order:number,brandId:string,splitId:string,seq:string[],schedule:ScheduleId[],legs:number,focus:FocusId[]=maleFocus,extra:Partial<Input>={}):RouteDefinition{
 const daysPerWeek=schedule[0]==='two-weekly'?2:schedule[0]==='four-weekly'?4:schedule[0]==='five-weekly'?5:3;
 return make({id,order,brandId,splitId,splitSource:seq.join(' / '),splitSequence:seq,mode:'fixed',entryScheduleIds:schedule,cycleId:'fixed-weekly',cycleDays:7,sessionsPerCycle:seq.length,weeklySessionCounts:null,sessionSequence:seq,daysPerWeek,hasDedicatedLegDay:legs>0,dedicatedLegDaysPerCycle:legs,requiresGymAllWeek:false,libraryScope:brandId==='sculpt-mode'?female:male,focus:brandId==='sculpt-mode'?femaleFocus:focus,sourceAssetIds:[],...extra});
}
function rolling(id:string,order:number,brandId:string,splitId:string,seq:string[],schedule:ScheduleId[],cycleId:ProgramCycleId,cycleDays:number,sessions:number,weekly:[number,number],cycle:string[],legs:number,focus:FocusId[]=maleFocus,requiresGymAllWeek=false,extra:Partial<Input>={}):RouteDefinition{
 const daysPerWeek=schedule[0]==='two-weekly'?2:schedule[0]==='four-weekly'?4:3;
 return make({id,order,brandId,splitId,splitSource:seq.join(' / '),splitSequence:seq,mode:'rolling',entryScheduleIds:schedule,cycleId,cycleDays,sessionsPerCycle:sessions,weeklySessionCounts:weekly,sessionSequence:cycle,daysPerWeek,hasDedicatedLegDay:legs>0,dedicatedLegDaysPerCycle:legs,requiresGymAllWeek,libraryScope:brandId==='sculpt-mode'?female:male,focus:brandId==='sculpt-mode'?femaleFocus:focus,sourceAssetIds:[],...extra});
}
const two:ScheduleId[]=['two-weekly'], cons:ScheduleId[]=['three-consecutive'], non:ScheduleId[]=['three-nonconsecutive'], three:ScheduleId[]=[...cons,...non], four:ScheduleId[]=['four-weekly'], five:ScheduleId[]=['five-weekly'];
const ppl=['Push','Pull','Leg'];
const asset=(key:string)=>({sourceAssetIds:[key]});
export const routeCatalog:RouteDefinition[]=[
 // Men's fixed schedules.
 fixed('essential-fb2',10,'essential-code','full-body-ab2',['Full Body A','Full Body B'],two,0),
 fixed('tripeak-ulu-fixed3',20,'tripeak-code','upper-lower-upper-3',['Upper','Lower','Upper'],three,1,['chestBack','armsShoulders'],{sourceAssetIds:['ADD-04','ADD-05','ADD-06','ADD-07'],assetByLevelFocus:{'beginner.chestBack':'ADD-04','beginner.armsShoulders':'ADD-05','advanced.chestBack':'ADD-06','advanced.armsShoulders':'ADD-07'},readiness:'needs-review'}),
 fixed('tripeak-ulfb-fixed3',30,'tripeak-code','upper-lower-full-body-3',['Upper','Lower','Full Body'],cons,1),
 fixed('core-limbs-tlfb-fixed3',40,'core-limbs-code','torso-limbs-full-body-3',['Torso','Limbs','Full Body'],three,0),
 fixed('tripeak-ulfb-fixed3-nonconsecutive',50,'tripeak-code','upper-lower-full-body-3',['Upper','Lower','Full Body'],non,1),
 fixed('tripeak-apfb-fixed3',60,'tripeak-code','anterior-posterior-full-body-3',['Anterior','Posterior','Full Body'],non,0,['chestBack','armsShoulders'],{sourceAssetIds:['ADD-03'],assetByLevelFocus:{'advanced.chestBack':'ADD-03'},readiness:'needs-review',notes:['Source ADD-03 has conflicting rest notes; the approved route is fixed nonconsecutive 3 days.']}),
 fixed('tripeak-fb-fixed3',70,'tripeak-code','full-body-3',['Full Body','Full Body','Full Body'],non,0,['chestBack','armsShoulders'],asset('34f00b2d596b8073a9aaf772caa1c651')),
 fixed('core-limbs-tlt-fixed3',80,'core-limbs-code','torso-limbs-torso-3',['Torso','Limbs','Torso'],non,0,['chestBack']),
 fixed('core-limbs-ltl-fixed3',90,'core-limbs-code','limbs-torso-limbs-3',['Limbs','Torso','Limbs'],non,0,['armsShoulders']),
 fixed('symmetry-ul4',100,'symmetry-code','upper-lower-4',['Upper 1','Lower 1','Upper 2','Lower 2'],four,2),
 fixed('mirror-ap4',110,'mirror-code','anterior-posterior-4',['Anterior 1','Posterior 1','Anterior 2','Posterior 2'],four,0,['chestBack','armsShoulders'],{sourceAssetIds:['34e00b2d596b806ab88dd8cbd6376392','34f00b2d596b80199782f61ad7dad82c','34e00b2d596b80019d4fd43668e8f9a4','34f00b2d596b80009f14d2f0feb5be87'],assetByLevelFocus:{'beginner.chestBack':'34e00b2d596b806ab88dd8cbd6376392','advanced.chestBack':'34f00b2d596b80199782f61ad7dad82c','beginner.armsShoulders':'34e00b2d596b80019d4fd43668e8f9a4','advanced.armsShoulders':'34f00b2d596b80009f14d2f0feb5be87'}}),
 fixed('core-limbs-tl4',120,'core-limbs-code','torso-limbs-4',['Torso 1','Limbs 1','Torso 2','Limbs 2'],four,0),
 fixed('hybrid-ppl-ul5',130,'hybrid-core-code','ppl-upper-lower',[...ppl,'Upper','Lower'],five,2,maleFocus,{sourceAssetIds:['34b00b2d596b80b0bf86ef56809208f1','34b00b2d596b80a99f21cd18d69a55aa'],assetByLevelFocus:{'beginner.chestBack':'34b00b2d596b80b0bf86ef56809208f1','advanced.chestBack':'34b00b2d596b80a99f21cd18d69a55aa'}}),
 fixed('hybrid-ppl-ap5',140,'hybrid-core-code','ppl-anterior-posterior',[...ppl,'Anterior','Posterior'],five,1,maleFocus,asset('ADD-01')),
 fixed('hybrid-ppl-tl5',150,'hybrid-core-code','ppl-torso-limbs',[...ppl,'Torso','Limbs'],five,1,maleFocus),
 fixed('arnold-ap5',160,'arnold-split','arnold-anterior-posterior',['Chest & Back','Shoulders & Arms','Leg','Anterior','Posterior'],five,1,maleFocus,{sourceAssetIds:['ADD-02'],assetByLevelFocus:{'advanced.armsShoulders':'ADD-02'},readiness:'needs-review'}),
 fixed('arnold-ul5',170,'arnold-split','arnold-upper-lower',['Chest & Back','Shoulders & Arms','Leg','Upper','Lower'],five,2,maleFocus),

 // Men's rolling schedules.
 rolling('essential-fb2-rolling',180,'essential-code','full-body-ab2',['Full Body A','Full Body B'],two,'flexible-two-session',7,2,[2,2],['Full Body A','Full Body B'],0),
 rolling('tripeak-ulu-rolling3',190,'tripeak-code','upper-lower-upper-3',['Upper','Lower','Upper'],cons,'upper-lower-repeating',7,3,[3,3],['Upper','Lower','Upper'],1),
 rolling('full-body-rolling3',200,'full-body-program','full-body-rolling3',['Full Body A','Full Body B','Full Body C'],non,'full-body-rolling',7,3,[3,3],['Full Body A','Full Body B','Full Body C'],0),
 rolling('rhythm-fbeod3',210,'rhythm-code','full-body-eod',['Full Body'],non,'full-body-eod',2,1,[3,4],['Train','Rest'],0,maleFocus,true,{sourceAssetIds:['34f00b2d596b801c9a19d8e1b64e0419','34f00b2d596b80d6b6b1dbaf8d9c7230']}),
 rolling('tripeak-ulfb-rolling3',220,'tripeak-code','upper-lower-full-body-3',['Upper','Lower','Full Body'],non,'upper-lower-repeating',7,3,[3,3],['Upper','Lower','Full Body'],1),
 rolling('tripeak-apfb-rolling3',230,'tripeak-code','anterior-posterior-full-body-3',['Anterior','Posterior','Full Body'],non,'anterior-posterior-rolling',7,3,[3,3],['Anterior','Posterior','Full Body'],0),
 rolling('core-limbs-tlfb-rolling3',240,'core-limbs-code','torso-limbs-full-body-3',['Torso','Limbs','Full Body'],non,'torso-limbs-rolling',7,3,[3,3],['Torso','Limbs','Full Body'],0),
 rolling('pulse-ul-rolling4',250,'pulse-code','upper-lower-4',['Upper','Lower'],four,'upper-lower-rolling',3,2,[4,5],['Upper','Lower','Rest'],1,maleFocus,true),
 rolling('mirror-flow-ap-rolling4',260,'mirror-flow-code','anterior-posterior-4',['Anterior','Posterior'],four,'anterior-posterior-rolling',3,2,[4,5],['Anterior','Posterior','Rest'],0,maleFocus,true),
 rolling('core-limbs-tl-rolling4',270,'core-limbs-code','torso-limbs-4',['Torso','Limbs'],four,'torso-limbs-rolling',3,2,[4,5],['Torso','Limbs','Rest'],0,maleFocus,true),

 // Women's SCULPT MODE routes. Fixed FB3 and rolling Full Body EOD are separate routes.
 fixed('sculpt-fb2-fixed',280,'sculpt-mode','full-body-ab2',['Full Body A','Full Body B'],two,0),
 fixed('sculpt-lul-fixed3',290,'sculpt-mode','lower-upper-lower-3',['Lower','Upper','Lower'],three,2),
 fixed('sculpt-lufb-fixed3',300,'sculpt-mode','lower-upper-full-body-3',['Lower','Upper','Full Body'],three,1),
 fixed('sculpt-fb-fixed3',310,'sculpt-mode','full-body-fixed-3',['Full Body','Full Body','Full Body'],non,0,femaleFocus,{sourceAssetIds:['34f00b2d596b80c4af14f915bffa152d']}),
 fixed('sculpt-ul4',320,'sculpt-mode','upper-lower-4',['Upper 1','Lower 1','Upper 2','Lower 2'],four,2,['glutesHamstrings'],{sourceAssetIds:['34f00b2d596b80508335e6ffbc2fabf1']}),
 fixed('sculpt-ap4',330,'sculpt-mode','anterior-posterior-4',['Anterior 1','Posterior 1','Anterior 2','Posterior 2'],four,0),
 rolling('sculpt-fb2-rolling',340,'sculpt-mode','full-body-ab2',['Full Body A','Full Body B'],two,'flexible-two-session',7,2,[2,2],['Full Body A','Full Body B'],0),
 rolling('sculpt-lul-rolling3',350,'sculpt-mode','lower-upper-lower-3',['Lower','Upper','Lower'],three,'upper-lower-repeating',7,3,[3,3],['Lower','Upper','Lower'],2),
 rolling('sculpt-lufb-rolling3',360,'sculpt-mode','lower-upper-full-body-3',['Lower','Upper','Full Body'],non,'upper-lower-repeating',7,3,[3,3],['Lower','Upper','Full Body'],1),
 rolling('sculpt-fb-eod3',370,'sculpt-mode','full-body-eod',['Full Body'],non,'sculpt-full-body-eod',2,1,[3,4],['Train','Rest'],0,femaleFocus,true,{sourceAssetIds:['34f00b2d596b80c4af14f915bffa152d']}),
 rolling('sculpt-ul-rolling4',380,'sculpt-mode','upper-lower-4',['Upper','Lower'],four,'upper-lower-rolling',3,2,[4,5],['Upper','Lower','Rest'],2,femaleFocus,true),
 rolling('sculpt-ap-rolling4',390,'sculpt-mode','anterior-posterior-4',['Anterior','Posterior'],four,'anterior-posterior-rolling',3,2,[4,5],['Anterior','Posterior','Rest'],0,femaleFocus,true),
 rolling('sculpt-tl-rolling4',400,'sculpt-mode','torso-limbs-4',['Torso','Limbs'],four,'torso-limbs-rolling',3,2,[4,5],['Torso','Limbs','Rest'],0,femaleFocus,true),
];

export function routeCouldMatch(a:Record<string,string|undefined>,r:RouteDefinition,options:{ignoreGymAvailability?:boolean}={}):boolean{
 if(a.library&&!r.libraryScope.includes(a.library as Library))return false;
 if(a.scheduleMode&&r.mode!==a.scheduleMode)return false;
 if(a.trainingSchedule&&!r.entryScheduleIds.includes(a.trainingSchedule as ScheduleId))return false;
 if(a.focusPair&&!r.focus.includes(a.focusPair as FocusId))return false;
 if(a.legPlacement==='separate'&&!r.hasDedicatedLegDay)return false;
 if(a.legPlacement==='mixed'&&r.hasDedicatedLegDay)return false;
 if(a.equipment==='home'&&a.homeEquipment==='no')return false;
 if(!options.ignoreGymAvailability&&r.requiresGymAllWeek&&a.equipment==='gym'&&a.gymAvailableAllWeek==='no')return false;
 return true;
}
export function needsGymAvailabilityQuestion(a:Record<string,string|undefined>):boolean{return a.equipment==='gym'&&routeCatalog.some(r=>r.requiresGymAllWeek&&routeCouldMatch(a,r,{ignoreGymAvailability:true}));}
export function routeIdsForPartialAnswers(a:Record<string,string|undefined>):string[]{return routeCatalog.filter(r=>routeCouldMatch(a,r)).map(r=>r.id);}
