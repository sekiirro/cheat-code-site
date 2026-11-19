import type {Plan,DisplayName,Library,Tier} from './catalog';
import type {ProgramCycleId} from './routes';
import type {FocusId} from './quiz';
import {routeCatalog} from './routes';

const n=(en:string,ar:string):DisplayName=>({en,ar});
const levels:Tier[]=['beginner','advanced'];
const environments=['gym','home'] as const;
const timeVersions=['standard','time-efficient'] as const;
const focusNames:Record<FocusId,DisplayName>={
 chestBack:n('Chest & Back','الصدر والظهر'),
 armsShoulders:n('Shoulders & Arms','الكتف والذراع'),
 glutesHamstrings:n('Glutes & Hamstrings','الأرداف والخلفية'),
};
function materialize(def:typeof routeCatalog[number],level:Tier,focus:FocusId,environment:'gym'|'home',timeVersion:'standard'|'time-efficient'):Plan{
 const editionId=environment==='home'?'cave-code-home':'gym';
 const assetId=environment==='gym'&&timeVersion==='standard'?def.assetByLevelFocus?.[`${level}.${focus}`]??null:null;
 const id=`${def.id}.${level}.${focus}.${environment}.${timeVersion}`;
 const levelLabel=level==='advanced'?'Advanced':'Beginner';
 const envLabel=environment==='home'?'Cave Code · at home':'Gym edition';
 const timeLabel=timeVersion==='time-efficient'?'Time-efficient':'Standard';
 const unresolved=[...(def.notes??[])];
 if(!assetId)unresolved.push(environment==='home'?'local home-file mapping missing':timeVersion==='time-efficient'?'local time-efficient file mapping missing':'exact tier/focus file mapping missing');
 const sessionDuration=timeVersion==='time-efficient'?{min:30,max:59,includesWarmup:true}:{min:60,max:90,includesWarmup:true};
 const focusLabel=focusNames[focus];
 const technicalName=n(`${def.brandName.en} · ${def.splitName.en} · ${levelLabel.toUpperCase()} · ${focusLabel.en} · ${environment==='home'?'CAVE CODE HOME':'GYM'} · ${timeLabel.toUpperCase()}`,`${def.brandName.ar} · ${def.splitName.ar} · ${level==='advanced'?'متقدم':'مبتدئ'} · ${focusLabel.ar} · ${environment==='home'?'كود البيت':'الجيم'} · ${timeVersion==='time-efficient'?'موفر للوقت':'قياسي'}`);
 const proposedDisplayName=n(`${def.brandName.en} · ${def.splitName.en} · ${levelLabel} · ${focusLabel.en}`,`${def.brandName.ar} · ${def.splitName.ar} · ${level==='advanced'?'متقدم':'مبتدئ'} · ${focusLabel.ar}`);
 return {
  id,version:1,canonicalSplitId:def.id,structureOrder:def.order,technicalName,
  sourceLabel:`${def.brandSource} — ${def.splitSource} — ${level} — ${focus} — ${environment} — ${timeVersion}`,
  brand:{id:def.brandId,sourceLabel:def.brandSource,displayName:def.brandName},
  splitFamily:{id:def.splitId,sourceLabel:def.splitSource,displayName:def.splitName},proposedDisplayName,
  routeMode:def.mode,entryScheduleIds:[...def.entryScheduleIds],candidateScheduleIds:[...def.entryScheduleIds],
  schedule:{id:def.mode==='fixed'?def.entryScheduleIds[0]:null,mode:def.mode,cycleId:def.cycleId as ProgramCycleId,daysPerWeek:def.mode==='fixed'?def.daysPerWeek:null,cycleDays:def.cycleDays,sessionsPerCycle:def.sessionsPerCycle,weeklySessionCounts:def.weeklySessionCounts?([...def.weeklySessionCounts] as [number,number]):null,sessionSequence:[...def.sessionSequence],source:def.mode==='fixed'?'owner-inventory':'owner-confirmation'},
  level,focus,sourceFocusLabel:focus,libraryScope:[...def.libraryScope] as Library[],
  edition:{id:editionId,sourceLabel:environment==='home'?'CAVE CODE — AT HOME':'GYM',displayName:n(envLabel,environment==='home'?'كود البيت · في البيت':'نسخة الجيم'),environment},environment,
  requiredEquipment:environment==='home'?['dumbbells','resistance-bands']:['full-gym'],
  legPlacement:def.hasDedicatedLegDay?'separate':'mixed',dedicatedLegDaysPerCycle:def.dedicatedLegDaysPerCycle,requiresGymAllWeek:def.requiresGymAllWeek,
  legExposures:def.mode==='fixed'?{count:def.dedicatedLegDaysPerCycle,periodDays:7}:null,sessionDuration,
  timeVersion,assetId,sourceAssetIds:[...def.sourceAssetIds],assetMappingStatus:assetId?'mapped':'unmapped',publicationStatus:'unpublished',
  goalTags:[],confirmationStatus:'owner-confirmed',fulfillmentReadiness:def.readiness??(assetId?'ready':'asset-unmapped'),
  unresolvedFields:[...new Set(unresolved)],reviewFlags:[...(def.notes??[])],priority:null,
 };
}
/**
 * Runtime recommendation records derived only from the approved split routes.
 * These records carry no workout files and are always unpublished; they let the
 * production engine recommend a structurally compatible split offline.
 */
export const approvedRouteCatalog:Plan[]=routeCatalog.flatMap(def=>def.focus.flatMap(focus=>levels.flatMap(level=>environments.flatMap(environment=>timeVersions.map(timeVersion=>materialize(def,level,focus,environment,timeVersion))))));
