import type {Locale} from './content';
import {needsGymAvailabilityQuestion,routeCatalog,routeCouldMatch} from './routes';

export type Answers=Record<string,string>;
export type ScheduleId='two-weekly'|'three-consecutive'|'three-nonconsecutive'|'four-weekly'|'five-weekly';
export type ScheduleMode='fixed'|'rolling';
export type FocusId='chestBack'|'armsShoulders'|'glutesHamstrings';
export type PostureId='rounded-shoulders'|'anterior-pelvic-tilt'|'scapular-winging';
export type Choice={value:string;en:string;ar:string;supportEn?:string;supportAr?:string};
export type Question={id:string;en:string;ar:string;type?:'name'|'number'|'measurements';choices?:Choice[]};
const c=(value:string,en:string,ar:string):Choice=>({value,en,ar});
const yesNo=[c('yes','Yes','أيوه'),c('no','No','لأ')];
const focusChoices=():Choice[]=>[
 c('chestBack','Chest & Back','صدر وظهر'),
 c('armsShoulders','Shoulders & Arms','كتف وذراع'),
 {...c('glutesHamstrings','Glutes & Hamstrings','الأرداف والخلفية'),supportEn:'Available in the women’s library',supportAr:'متاح في مكتبة السيدات'},
];
export const postureChoices:Choice[]=[
 c('rounded-shoulders','Rounded shoulders','انحناء الكتاف للأمام'),
 c('anterior-pelvic-tilt','Anterior pelvic tilt','ميل الحوض للأمام'),
 c('scapular-winging','Scapular winging','تجنح لوح الكتف'),
];
export const questions:Question[]=[
 {id:'name',en:'What should we call you?',ar:'تحب نناديك بإيه؟',type:'name'},
 {id:'library',en:'Which program library should we show you?',ar:'تحب تشوف برامج مين؟',choices:[c('men','Men','الرجال'),c('women','Women','السيدات')]},
 {id:'equipment',en:'Where will you train?',ar:'هتتمرن فين؟',choices:[c('gym',"I'll train at the gym",'هتمرن في الجيم'),c('home',"I'll train at home",'هتمرن في البيت')]},
 {id:'homeEquipment',en:'Do you have BOTH dumbbells and resistance bands?',ar:'عندك دامبل وريزيستنس باند؟',choices:[c('yes','Yes, I have both','أيوه، عندي الاتنين'),c('no','No, I am missing at least one','لأ، ناقصني واحد منهم على الأقل')]},
 {id:'ageYears',en:'How old are you?',ar:'عندك كام سنة؟',type:'number'},
 {id:'experienceBand',en:'How long have you been training?',ar:'بقالك قد إيه بتتمرن؟',choices:[c('under18','Less than 18 months','أقل من ١٨ شهر'),c('18plus','18 months or more','١٨ شهر أو أكتر')]},
 {id:'regularLast18Months',en:'Have you trained consistently over the past 18 months?',ar:'كنت منتظم في التمرين خلال آخر ١٨ شهر؟',choices:yesNo},
 {id:'trainingSchedule',en:'How many days can you train?',ar:'تقدر تتمرن كام يوم؟',choices:[c('two-weekly','2 days per week','يومين في الأسبوع'),c('three-consecutive','3 consecutive days','٣ أيام ورا بعض'),c('three-nonconsecutive','3 nonconsecutive days per week','٣ أيام غير متتالية في الأسبوع'),c('four-weekly','4 days per week','٤ أيام في الأسبوع'),c('five-weekly','5 days per week','٥ أيام في الأسبوع')]},
 {id:'scheduleMode',en:'How would you like to organize your training?',ar:'تحب تنظم تمرينك إزاي؟',choices:[c('fixed','A fixed number of training days each week','أيام تمرين ثابتة كل أسبوع'),c('rolling','A repeating training/rest cycle, regardless of the day of the week','دورة تمرين وراحة متكررة بغض النظر عن أيام الأسبوع')]},
 {id:'gymAvailableAllWeek',en:'Can you reach the gym throughout the rolling cycle?',ar:'تقدر توصل للجيم في كل أيام دورة التمرين المتحركة؟',choices:[c('yes','Yes, I can train any day','أيوه، أقدر أتمرن في أي يوم'),c('no','No, some days are unavailable','لأ، في أيام مش هقدر أتمرن فيها')]},
 {id:'sessionTimeCap',en:'How much time can you allow for a session?',ar:'قد إيه وقتك المتاح في التمرين؟',choices:[c('59','Under 60 minutes, including warm-up','أقل من ساعة، شامل الإحماء'),c('90','60–90 minutes, including warm-up','من ساعة لساعة ونص، شامل الإحماء')]},
 {id:'focusPair',en:'Which muscle groups would you like to prioritize?',ar:'تحب تركز على أنهي مجموعة عضلية؟',choices:focusChoices()},
 {id:'legPlacement',en:'Which best describes your leg-training preference?',ar:'إيه الأقرب لتفضيلك في تمرين الرجل؟',choices:[c('separate','I prefer dedicated leg days','أفضل أيام مخصصة للرجل'),c('mixed','I prefer legs mixed with other muscle groups','أفضل تمرين الرجل مع مجموعات عضلية تانية'),c('any','No preference','مفيش تفضيل')]},
 {id:'legAttitude',en:'Do you enjoy training legs?',ar:'بتحب تمرين الرجل؟',choices:[c('love','Yes, I enjoy it','أيوه، بحبه'),c('hard','No, I do not enjoy it','لأ، مش بحبه'),c('neutral','No strong preference','مفيش تفضيل واضح')]},
 {id:'postureConcern',en:'Do you have a postural concern you would like a guide for?',ar:'عندك أي مشكلة قوامية؟',choices:yesNo},
];
const questionOrder=questions.map(q=>q.id);
export function activeQuestions(a:Answers){return questions.filter(q=>q.id==='homeEquipment'?a.equipment==='home':q.id==='gymAvailableAllWeek'?needsGymAvailabilityQuestion(a):true);}
function precedingAnswers(q:Question,a:Answers):Answers{const index=questionOrder.indexOf(q.id),prior=new Set(questionOrder.slice(0,index));return Object.fromEntries(Object.entries(a).filter(([key])=>prior.has(key)));}
export function choicesFor(q:Question,a:Answers){
 const choices=q.choices??[];
 if(!['library','equipment','trainingSchedule','scheduleMode','focusPair','legPlacement'].includes(q.id))return choices;
 const previous=precedingAnswers(q,a);
 return choices.filter(choice=>routeCatalog.some(route=>routeCouldMatch({...previous,[q.id]:choice.value},route)));
}
export function parsePostureIds(value:string|undefined):PostureId[]{if(!value)return [];try{const parsed=JSON.parse(value);if(!Array.isArray(parsed))return [];return postureChoices.map(item=>item.value as PostureId).filter(id=>parsed.includes(id));}catch{return [];}}
export function serializePostureIds(ids:PostureId[]){return JSON.stringify(postureChoices.map(item=>item.value as PostureId).filter(id=>ids.includes(id)));}
export function normalizeNumber(value:string){return value.replace(/[٠-٩]/g,x=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(x))).replace(/[۰-۹]/g,x=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(x))).replace(/[٬,]/g,'.');}
export function validate(q:Question,a:Answers):'required'|'invalid'|'nameError'|'gymConfirmationError'|null{
 if(q.id==='homeEquipment'&&a.equipment!=='home')return null;
 if(q.type==='name')return a.name?.trim().length>=2&&a.name.trim().length<=80?null:'nameError';
 if(q.id==='ageYears')return a.ageYears?.trim()&&Number.isInteger(Number(normalizeNumber(a.ageYears)))&&Number(normalizeNumber(a.ageYears))>0?null:'invalid';
 if(q.type==='measurements')return ['heightCm','weightKg'].every(k=>a[k]?.trim()&&Number.isFinite(Number(normalizeNumber(a[k])))&&Number(normalizeNumber(a[k]))>0)?null:'invalid';
 if(q.id==='postureConcern'&&a.postureConcern==='yes'&&!parsePostureIds(a.postureIds).length)return 'required';
 return choicesFor(q,a).some(choice=>choice.value===a[q.id])?null:'required';
}
export function firstMissing(a:Answers){return activeQuestions(a).findIndex(q=>validate(q,a)!==null);}
export function unusual(a:Answers){const height=Number(normalizeNumber(a.heightCm??'')),weight=Number(normalizeNumber(a.weightKg??''));return height<120||height>230||weight<35||weight>250;}
export function answerLabel(q:Question,a:Answers,l:Locale){
 if(q.id==='measurements')return `${a.heightCm} ${l==='en'?'cm':'سم'} / ${a.weightKg} ${l==='en'?'kg':'كجم'}`;
 if(q.id==='postureConcern'&&a.postureConcern==='yes')return parsePostureIds(a.postureIds).map(id=>postureChoices.find(item=>item.value===id)?.[l]).filter(Boolean).join(l==='en'?', ':'، ');
 return choicesFor(q,a).find(choice=>choice.value===a[q.id])?.[l]??a[q.id]??'';
}
