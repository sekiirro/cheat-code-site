import {bookTitles, type Locale} from './content';
import {classify, displayEnvironment, displayFocus, displayLevel, displaySchedule, type Plan} from './catalog';
import {parsePostureIds, postureChoices, type Answers, type FocusId, type ScheduleId} from './quiz';

export type PackageId='Plus'|'Pro'|'Max';
export const packages={
 Plus:{price:300,months:3,customNutrition:false,bookPolicy:'none' as const},
 Pro:{price:500,months:6,customNutrition:true,bookPolicy:'one' as const},
 Max:{price:1000,months:12,customNutrition:true,bookPolicy:'all' as const},
};
export const bookIds:string[]=['hypertrophy','nutrition','posture','supplements','sleep'];
export type HandbookId=typeof bookIds[number];
export function handbooks(packageId:PackageId,selection:string|string[]|null):string[]{
 const books=Array.isArray(selection)?selection:selection?[selection]:[];
 if(packageId==='Max')return [...bookIds];
 if(packageId==='Pro')return [...new Set(books.filter(book=>bookIds.includes(book as HandbookId)))].slice(0,3);
 return [];
}

const postureLabels=(answers:Answers,locale:Locale)=>parsePostureIds(answers.postureIds)
 .map(id=>postureChoices.find(choice=>choice.value===id)?.[locale]??id);

export function formatVariantSubtitle(answers:Answers,plan:Plan,locale:Locale):string{
 const gender=answers.library==='women'?(locale==='en'?'female trainee':'متدربة'):(locale==='en'?'male trainee':'متدرب');
 const parts=[
  gender,
  displayLevel(plan.level,locale),
  displayFocus(plan.focus,locale),
  displayEnvironment(plan.environment,locale),
  locale==='en'?(plan.timeVersion==='time-efficient'?'Time-efficient':'Standard'):(plan.timeVersion==='time-efficient'?'موفر للوقت':'قياسي'),
 ];
 if(plan.schedule.mode==='rolling'){
  const cycleDays=plan.schedule.cycleDays??7;
  parts.push(locale==='en'?`rolling ${cycleDays}-day cycle`:`دورة متحركة كل ${cycleDays} يوم`);
  if(plan.schedule.weeklySessionCounts){
   parts.push(locale==='en'?`${plan.schedule.weeklySessionCounts[0]} / ${plan.schedule.weeklySessionCounts[1]} sessions per week`:`${plan.schedule.weeklySessionCounts[0]} / ${plan.schedule.weeklySessionCounts[1]} حصص أسبوعيًا`);
  }
 }else{
  parts.push(locale==='en'?'fixed weekly schedule':'جدول أسبوعي ثابت');
 }
 const days=displaySchedule(answers.trainingSchedule as ScheduleId,locale);
 if(days)parts.push(days);
 if(plan.schedule.sessionSequence.length){
  parts.push(locale==='en'?`Sessions: ${plan.schedule.sessionSequence.join(' → ')}`:`الحصص: ${plan.schedule.sessionSequence.join(' ← ')}`);
 }
 const posture=postureLabels(answers,locale);
 if(posture.length)parts.push(`${locale==='en'?'Posture concerns':'الملاحظات القوامية'}: ${posture.join(locale==='en'?', ':'، ')}`);
 return parts.join(' · ');
}

const packageNames:Record<PackageId,string>={Plus:'Plus',Pro:'Pro',Max:'Max'};
function packageBenefits(id:PackageId,selection:string|string[]|null):string[]{
 const books=Array.isArray(selection)?selection:selection?[selection]:[];
 const info=packages[id],benefits=['\u0628\u0631\u0646\u0627\u0645\u062c \u062a\u062f\u0631\u064a\u0628\u064a \u0645\u0646\u0627\u0633\u0628 \u0644\u064a\u0643 \u0648\u0644\u0647\u062f\u0641\u0643'];
 if(id==='Plus'||id==='Pro')benefits.push('\u0643\u062a\u0627\u0628 GUIDE BOOK \u0641\u064a\u0647 \u062a\u0639\u0644\u064a\u0645\u0627\u062a \u0628\u0633\u064a\u0637\u0629 \u0648\u0645\u0647\u0645\u0629 \u0639\u0646 \u0623\u0647\u0645 \u0645\u0628\u0627\u062f\u0626 \u0627\u0644\u062a\u0645\u0631\u064a\u0646 \u0648\u0648\u0638\u0627\u0626\u0641 \u0627\u0644\u0639\u0636\u0644\u0627\u062a \u0648\u0627\u0644\u062a\u063a\u0630\u064a\u0629');
 if(info.customNutrition)benefits.push('\u0646\u0638\u0627\u0645 \u062a\u063a\u0630\u064a\u0629 \u0645\u062e\u0635\u0635 \u0644\u064a\u0643 \u0628\u0627\u0644\u0643\u0627\u0645\u0644');
 benefits.push(String(info.months)+' \u0634\u0647\u0640\u0648\u0631 \u0625\u0634\u062a\u0640\u0631\u0627\u0643 \u0645\u062c\u0627\u0646\u064a \u0644\u0645\u0648\u0628\u0627\u064a\u0644 \u0623\u0628\u0644\u064a\u0643\u064a\u0634\u0646');
 if(info.bookPolicy==='one')benefits.push('\u0643\u062a\u0628 \u0627\u062e\u062a\u064a\u0627\u0631\u0643 (\u0644\u062d\u062f 3): '+(handbooks(id,books).map(book=>bookTitles.ar[book]).join('? ')||'\u0644\u0645 \u064a\u062a\u0645 \u0627\u0644\u0627\u062e\u062a\u064a\u0627\u0631 \u0628\u0639\u062f'));
 if(info.bookPolicy==='all')benefits.push('\u0627\u0644\u0643\u062a\u0628 \u0627\u0644\u062a\u0639\u0644\u064a\u0645\u064a\u0629 \u0627\u0644\u062e\u0645\u0633\u0629 \u0643\u0627\u0645\u0644\u0629');
 return benefits;
}

export function makeDraft(answers:Answers,plan:Plan,packageId:PackageId,books:string|string[]|null,_locale:Locale,_reference?:string):string{
 const who=answers.name?.trim();
 const greeting=answers.library==='women'?'عايزة':'عايز';
 const lines=[
  `أهلًا${who?`، أنا ${who}`:''}، ${greeting} أطلب خطة Cheat Code دي:`,
  `${plan.brand.displayName.en} — ${plan.splitFamily.displayName.en}`,
  formatVariantSubtitle(answers,plan,'ar'),
  `الباقة: ${packageNames[packageId]}`,
  ...packageBenefits(packageId,books).map(item=>`• ${item}.`),
  ...((packageId==='Max'||(packageId==='Pro'&&handbooks(packageId,books).includes('posture')))?[`الكتاب القوامي المختار: ${postureChoices.find(option=>option.value===(answers.postureGuide??parsePostureIds(answers.postureIds)[0]??'rounded-shoulders'))?.ar??postureChoices[0].ar}`]:[]),
  'ممكن تبعتولي خطوات الاشتراك؟',
 ];
 return lines.join('\n');
}

const optionLabel=(id:string)=>{
 const qLabels:Record<string,string>={
  'two-weekly':'2 days per week','three-consecutive':'3 consecutive days','three-nonconsecutive':'3 nonconsecutive days per week','four-weekly':'4 days per week','five-weekly':'5 days per week',
  fixed:'fixed weekly schedule',rolling:'rolling cycle',gym:'gym',home:'home',separate:'dedicated leg days',mixed:'legs mixed with other muscle groups',any:'no leg-placement preference',love:'enjoys leg training',hard:'does not enjoy leg training',neutral:'neutral about leg training',chestBack:'Chest & Back',armsShoulders:'Shoulders & Arms',glutesHamstrings:'Glutes & Hamstrings',
 };
 return qLabels[id]??id;
};
export function makeConsultationDraft(answers:Answers,_locale:Locale,choosing=false):string{
 const who=answers.name?.trim();
 const gender=answers.library==='women'?'متدربة':answers.library==='men'?'متدرب':null;
 const details:string[]=[];
 if(gender)details.push(`المكتبة: ${answers.library==='women'?'السيدات':'الرجال'} (${gender}).`);
 if(answers.experienceBand)details.push(`الخبرة: ${displayLevel(classify(answers),'ar')}؛ ${answers.experienceBand==='18plus'&&answers.regularLast18Months==='yes'?'منتظم/ة في التمرين خلال آخر 18 شهرًا':'أقل من 18 شهرًا من التمرين المنتظم'}.`);
 if(answers.trainingSchedule)details.push(`الجدول: ${optionLabel(answers.trainingSchedule)}، ${answers.scheduleMode==='rolling'?'دورة متحركة':'أيام ثابتة كل أسبوع'}.`);
 if(answers.focusPair)details.push(`التركيز: ${optionLabel(answers.focusPair)}.`);
 if(answers.equipment)details.push(`مكان التمرين: ${answers.equipment==='home'?'البيت':'الجيم'}.`);
 if(answers.equipment==='home'&&answers.homeEquipment)details.push(`دامبل وريزيستنس باند: ${answers.homeEquipment==='yes'?'متوفران':'واحد منهما على الأقل غير متوفر'}.`);
 if(answers.scheduleMode==='rolling'&&answers.equipment==='gym'&&answers.gymAvailableAllWeek)details.push(`إمكانية الوصول للجيم طوال الدورة: ${answers.gymAvailableAllWeek==='yes'?'نعم':'لا'}.`);
 if(answers.sessionTimeCap)details.push(`الوقت المتاح للحصة: ${answers.sessionTimeCap==='59'?'أقل من 60 دقيقة':'60 إلى 90 دقيقة'} شامل الإحماء.`);
 if(answers.legPlacement)details.push(`تفضيل توزيع تمرين الرجل: ${optionLabel(answers.legPlacement)}.`);
 if(answers.legAttitude)details.push(`الاستمتاع بتمرين الرجل: ${optionLabel(answers.legAttitude)}.`);
 const posture=postureLabels(answers,'ar');
 if(posture.length)details.push(`ملاحظات قوامية: ${posture.join('، ')}.`);
 let reason=choosing?'محتار/ة بين البرامج المناسبة لإجاباتي، ومحتاج/ة مساعدتكم في الاختيار.':'ملقتش برنامج متاح مطابق لإجاباتي، ومحتاج/ة مساعدة من الفريق لاختيار تقسيمة مناسبة.';
 const age=Number(answers.ageYears);
 if(Number.isFinite(age)&&age>0&&age<18)reason='عمري أقل من 18 سنة وأحتاج إلى مراجعة الفريق قبل الترشيح.';
 else if(answers.equipment==='home'&&answers.homeEquipment==='no')reason='لا أملك الدامبل وريزيستنس باند معًا، وأحتاج معرفة الخيارات المناسبة.';
 else if(answers.scheduleMode==='rolling'&&answers.equipment==='gym'&&answers.gymAvailableAllWeek==='no')reason='لا أستطيع الوصول للجيم طوال الدورة المتحركة، وأحتاج مساعدة في اختيار جدول مناسب.';
 return [`أهلًا${who?`، أنا ${who}`:''}، ${answers.library==='women'?'عايزة':'عايز'} مساعدة من فريق Cheat Code.`,reason,...(details.length?['إجاباتي:',...details]:[])].join('\n');
}

export const whatsappUrl=(message:string)=>`https://wa.me/201015501390?text=${encodeURIComponent(message)}`;
export const contactUrl='https://wa.me/201015501390';
