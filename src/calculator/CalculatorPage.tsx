import { useEffect, useMemo, useRef, useState, type Dispatch, type FormEvent, type PointerEvent, type SetStateAction } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, ImageOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Locale } from '../content';
import { dictionaries } from '../content';
import { normalizeNumber } from '../quiz';
import { whatsappUrl } from '../purchase';
import { bodyFatVisualsForSex, type BodyFatVisual } from './body-fat-assets';
import { calculateTargets, CalculationError, inputFromAnswers, centimetersToFeetAndInches, feetAndInchesToCentimeters, kilogramsToPounds, poundsToKilograms, type CalculatorResult } from './engine';
import { CALCULATOR_CONFIG, type BodyFatRangeKey } from './config';
import { calculatorCopy } from './copy';

type Copy = typeof dictionaries.en;
type Answers = Record<string, string>;
type Props = { locale: Locale; t: Copy; answers: Answers; setAnswers: Dispatch<SetStateAction<Answers>> };
type CopyKey = keyof Copy;

const labels: Record<string, CopyKey> = {
  bf_8_10:'calcRange_bf_8_10',bf_10_12:'calcRange_bf_10_12',bf_12_15:'calcRange_bf_12_15',bf_15_20:'calcRange_bf_15_20',
  bf_20_25:'calcRange_bf_20_25',bf_25_30:'calcRange_bf_25_30',bf_30_35:'calcRange_bf_30_35',bf_35_60:'calcRange_bf_35_60',
};
function formatNumber(locale: Locale, value: number, fractionDigits = 0) {
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-EG', { maximumFractionDigits:fractionDigits, minimumFractionDigits:fractionDigits }).format(value);
}
function formatFlexibleNumber(locale: Locale, value: number, fractionDigits = 1) {
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-EG', { maximumFractionDigits:fractionDigits, minimumFractionDigits:0 }).format(value);
}
function translated(t: Copy, key: string) { return t[key as CopyKey] as string; }
function replaceTokens(template: string, values: Record<string,string>) {
  return template.replace(/\{([a-zA-Z]+)\}/g, (_, key: string) => values[key] ?? '');
}

function bodyFatOptionLabel(t: Copy, key: BodyFatRangeKey) { return translated(t, labels[key]); }

export function CalculatorPage({ locale,t,answers,setAnswers }: Props) {
  const navigate=useNavigate();
  const reducedMotion=useReducedMotion();
  const c=calculatorCopy[locale];
  const text=(key:string)=>key in c?c[key as keyof typeof c]:translated(t,key);
  const [step,setStep]=useState(()=>{
    const order=['sex','ageYears','heightCm','weightKg','bodyFatRange','goal','budget','trainingDays','sessionDuration','trainingType','occupation',...(answers.goal==='miniCut'?['miniCutSafety']:[])];
    const support=CALCULATOR_CONFIG.supported;
    const limits={ageYears:[support.ageYears.min,support.ageYears.max,true],heightCm:[support.heightCm.min,support.heightCm.max,false],weightKg:[support.weightKg.min,support.weightKg.max,false],trainingDays:[support.trainingDays.min,support.trainingDays.max,true]} as const;
    const valid=(key:string)=>{
      if(key==='sex')return answers.sex==='male'||answers.sex==='female';
      if(key==='bodyFatRange')return Boolean(answers.bodyFatRange&&answers.bodyFatVisualId&&Number.isFinite(Number(answers.bodyFatPercentage)));
      if(key==='goal')return answers.goal==='bulk'||answers.goal==='cut'||answers.goal==='miniCut';
      if(key==='miniCutSafety')return answers.miniCutSafety==='clear'||answers.miniCutSafety==='needs-guidance';
      if(key==='budget')return answers.budget==='low'||answers.budget==='any';
      if(key==='sessionDuration')return Number(answers.trainingDays)===0||['under30','30to60','over60'].includes(answers.sessionDuration??'');
      if(key==='trainingType')return Number(answers.trainingDays)===0?(!answers.trainingType||answers.trainingType==='none'):['resistance','cardio','mixed'].includes(answers.trainingType??'');
      if(key==='occupation')return ['sedentary','light','moderate','demanding'].includes(answers.occupation??'');
      const [min,max,integer]=limits[key as keyof typeof limits];
      if(!answers[key])return false;
      const value=Number(normalizeNumber(answers[key]));
      return Number.isFinite(value)&&value>=min&&value<=max&&(!integer||Number.isInteger(value));
    };
    const missing=order.findIndex(key=>!valid(key));
    return missing<0?order.length-1:missing;
  });
  const [showResults,setShowResults]=useState(()=>Boolean(inputFromAnswers(answers)));
  const [touched,setTouched]=useState<Record<string,boolean>>({});
  const [contactOpen,setContactOpen]=useState(false);
  const [activeVisualId,setActiveVisualId]=useState('');
  const [imageFailed,setImageFailed]=useState(false);
  const [visualSlide,setVisualSlide]=useState(0);
  const [editingExisting,setEditingExisting]=useState(false);
  const [swipeStart,setSwipeStart]=useState<number|null>(null);
  const suppressClick=useRef(false);
  const nameRef=useRef<HTMLInputElement>(null);
  const questionHeading=useRef<HTMLHeadingElement>(null);

  const sex=answers.sex==='female'?'female':answers.sex==='male'?'male':null;
  const visuals=useMemo(()=>sex?bodyFatVisualsForSex(sex):[],[sex]);
  const input=inputFromAnswers(answers);
  const calculation=useMemo(()=>{
    if (!input) return {result:null,error:null as string|null};
    try { return {result:calculateTargets(input),error:null as string|null}; }
    catch (error) { return {result:null,error:error instanceof CalculationError?error.code:'non-finite-result'}; }
  },[input?.sex,input?.ageYears,input?.heightCm,input?.weightKg,input?.bodyFatRange,input?.bodyFatPercentage,input?.goal,input?.budget,input?.trainingDays,input?.sessionDuration,input?.trainingType,input?.occupation]);
  const {result, error: calculationError}=calculation;

  useEffect(()=>{
    if (!sex) return;
    const existing=visuals.find(item=>item.id===answers.bodyFatVisualId);
    const selectedBand=answers.bodyFatRange ? visuals.find(item=>item.rangeKey===answers.bodyFatRange) : undefined;
    const initial=existing??selectedBand??visuals[0];
    setActiveVisualId(initial?.id??'');
    setVisualSlide(Math.max(0,visuals.findIndex(item=>item.id===initial?.id)));
    if(initial)setAnswers(previous=>({...previous,bodyFatRange:initial.rangeKey,bodyFatVisualId:initial.id,bodyFatPercentage:String(initial.referencePercent??CALCULATOR_CONFIG.bodyFat.ranges.find(range=>range.key===initial.rangeKey)!.midpoint)}));
  },[sex]);

  useEffect(()=>{ if(contactOpen) requestAnimationFrame(()=>nameRef.current?.focus({preventScroll:true})); },[contactOpen]);
  useEffect(()=>{if(!showResults)requestAnimationFrame(()=>questionHeading.current?.focus({preventScroll:true}));},[step,showResults]);
  useEffect(()=>setImageFailed(false),[activeVisualId]);

  const change=(key:string,value:string)=>{
    setAnswers(previous=>({...previous,[key]:value}));
    setTouched(previous=>({...previous,[key]:true}));
  };
  const chooseVisual=(item:BodyFatVisual)=>{
    const range=CALCULATOR_CONFIG.bodyFat.ranges.find(candidate=>candidate.key===item.rangeKey)!;
    setAnswers(previous=>({...previous,bodyFatRange:item.rangeKey,bodyFatVisualId:item.id,bodyFatPercentage:String(item.referencePercent??range.midpoint)}));
    setActiveVisualId(item.id);
  };
  const activeVisual=visuals.find(item=>item.id===activeVisualId)??visuals[0];
  const activeVisualIndex=Math.max(0,visuals.findIndex(item=>item.id===activeVisual?.id));
  const selectVisualIndex=(next:number)=>{
    if (!visuals.length) return;
    const index=(next+visuals.length)%visuals.length;
    setVisualSlide(index);
    chooseVisual(visuals[index]);
  };

  const rangeValid=(value:string|undefined,min:number,max:number,integer=false)=>{
    if(!value?.trim()) return false;
    const numeric=Number(normalizeNumber(value));
    return Number.isFinite(numeric)&&numeric>=min&&numeric<=max&&(!integer||Number.isInteger(numeric));
  };
  const validity=[
    answers.sex==='male'||answers.sex==='female',
    rangeValid(answers.ageYears,CALCULATOR_CONFIG.supported.ageYears.min,CALCULATOR_CONFIG.supported.ageYears.max,true),rangeValid(answers.heightCm,CALCULATOR_CONFIG.supported.heightCm.min,CALCULATOR_CONFIG.supported.heightCm.max),rangeValid(answers.weightKg,CALCULATOR_CONFIG.supported.weightKg.min,CALCULATOR_CONFIG.supported.weightKg.max),
    Boolean(answers.bodyFatRange&&answers.bodyFatVisualId&&rangeValid(answers.bodyFatPercentage,CALCULATOR_CONFIG.supported.bodyFatPercent.min,CALCULATOR_CONFIG.supported.bodyFatPercent.max)),answers.goal==='bulk'||answers.goal==='cut'||answers.goal==='miniCut',answers.budget==='low'||answers.budget==='any',
    rangeValid(answers.trainingDays,CALCULATOR_CONFIG.supported.trainingDays.min,CALCULATOR_CONFIG.supported.trainingDays.max,true),
    Number(answers.trainingDays)===0||['under30','30to60','over60'].includes(answers.sessionDuration??''),
    (Number(answers.trainingDays)===0&&(!answers.trainingType||answers.trainingType==='none'))||(Number(answers.trainingDays)>0&&['resistance','cardio','mixed'].includes(answers.trainingType??'')),
    ['sedentary','light','moderate','demanding'].includes(answers.occupation??''),
    answers.goal==='miniCut'?(answers.miniCutSafety==='clear'||answers.miniCutSafety==='needs-guidance'):true,
  ];
  const allValid=validity.every(Boolean);

  const questions=[
    {id:'sex',title:'calcSexQuestion',help:'calcSexHelp'}, {id:'ageYears',title:'calcAgeQuestion',help:'calcAgeHelp'},
    {id:'heightCm',title:'calcHeightQuestion',help:'calcHeightHelp'}, {id:'weightKg',title:'calcWeightQuestion',help:'calcWeightHelp'},
    {id:'bodyFatRange',title:'calcBodyFatQuestion',help:'calcBodyFatHelp'}, {id:'goal',title:'calcGoalQuestion',help:'calcGoalHelp'},
    {id:'budget',title:'calcBudgetQuestion',help:'calcBudgetHelp'}, {id:'trainingDays',title:'calcTrainingQuestion',help:'calcTrainingHelp'},
    {id:'sessionDuration',title:'durationQuestion',help:'durationHelp'}, {id:'trainingType',title:'trainingTypeQuestion',help:'trainingTypeHelp'},
    {id:'occupation',title:'calcOccupationQuestion',help:'calcOccupationHelp'},
  ];
  if(answers.goal==='miniCut')questions.push({id:'miniCutSafety',title:'miniCutSafetyQuestion',help:'miniCutSafetyHelp'});

  const goNext=(event:FormEvent)=>{
    event.preventDefault();
    if(!validity[step]) return;
    if(step===7&&Number(answers.trainingDays)===0){
      setAnswers(previous=>({...previous,sessionDuration:'under30',trainingType:'none'}));
      setStep(10);window.scrollTo(0,0);return;
    }
    if(step===questions.length-1){
      if(inputFromAnswers(answers)){setShowResults(true);setEditingExisting(false);window.scrollTo(0,0);}
    } else {setStep(current=>Math.min(current+1,questions.length-1));window.scrollTo(0,0);}
  };
  const goBack=()=>{
    if(step===0){navigate('/');return;}
    setStep(current=>Math.max(0,current-1));
  };
  const editAnswers=()=>{setShowResults(false);setEditingExisting(true);setStep(0);setContactOpen(false);window.scrollTo(0,0);};

  const handleVisualPointerDown=(event:PointerEvent<HTMLDivElement>)=>{if(event.pointerType==='touch'||event.pointerType==='pen')setSwipeStart(event.clientX);};
  const handleVisualPointerUp=(event:PointerEvent<HTMLDivElement>)=>{
    if(swipeStart===null)return;
    const delta=event.clientX-swipeStart;setSwipeStart(null);
    if(Math.abs(delta)<48)return;
    suppressClick.current=true;window.setTimeout(()=>{suppressClick.current=false;},350);
    const next=locale==='ar'?(delta>0?1:-1):(delta<0?1:-1);
    selectVisualIndex(activeVisualIndex+next);
  };
  const visualClick=(item:BodyFatVisual)=>{
    if(suppressClick.current)return;
    chooseVisual(item);
  };
  const chooseAlternateGoal=(goal:'cut')=>{
    setAnswers(previous=>({...previous,goal}));
    setShowResults(true);setEditingExisting(false);window.scrollTo(0,0);
  };
  const editGoal=()=>{setShowResults(false);setEditingExisting(true);setStep(5);window.scrollTo(0,0);};
  if(showResults&&calculationError==='bulk-restriction') return <main className="stage calculator-stage" data-testid="calc-bulk-restriction">
    <div className="calculator-shell calc-guidance-card" role="status">
      <p className="eyebrow">{t.calcEyebrow}</p><h1>{c.bulkRestrictionTitle}</h1><p>{c.bulkRestrictionBody}</p>
        <div className="calc-guidance-actions"><button type="button" className="pill" onClick={()=>chooseAlternateGoal('cut')}>{c.switchToCutting}</button><button type="button" className="text-button" onClick={editGoal}>{c.changeGoal}</button></div>
    </div>
  </main>;
  if(showResults&&calculationError==='needs-review') return <main className="stage calculator-stage" data-testid="calc-needs-review">
    <div className="calculator-shell calc-guidance-card" role="alert"><p className="eyebrow">{t.calcEyebrow}</p><h1>{c.needsReviewTitle}</h1><p>{c.needsReviewBody}</p><button type="button" className="text-button" onClick={editAnswers}>{t.calcEdit}</button></div>
  </main>;
  if(showResults&&result?.input.goal==='miniCut'&&result.miniCut&&!result.miniCut.feasible){
    const estimate=result.miniCut;
    const reasonKeys:Record<string,string>={'health-review':'miniCutBlockHealth','female-target':'miniCutBlockFemale','already-at-target':'miniCutBlockAlready','weekly-rate':'miniCutBlockRate','nonpositive-calories':'miniCutBlockNonpositive','very-low-calories':'miniCutBlockLowCalories','macro-fit':'miniCutBlockMacros'};
    return <main className="stage calculator-stage" data-testid="calc-mini-cut-review" data-mini-cut-feasible="false">
      <div className="calculator-shell calc-results-shell">
        <header className="calc-page-heading"><div><p className="eyebrow">{t.calcEyebrow}</p><h1>{c.miniCutBlockedTitle}</h1><p className="helper">{c.miniCutTheoreticalIntro}</p></div><button type="button" className="text-button calc-edit" onClick={editAnswers}><ArrowLeft size={16}/>{t.calcEdit}</button></header>
        <section className="calc-result-card calc-result-card--maintenance"><div><h2>{c.miniCutMaintenanceTitle}</h2><p>{t.calcMaintenanceExplanation}</p></div><strong data-testid="calc-tdee" data-exact-value={result.tdeeKcal}><bdi dir="ltr">{formatNumber(locale,result.tdeeKcal)} <span>{t.calcCalorieTargetUnit}</span></bdi></strong></section>
        <section className="calc-result-card calc-method-details" aria-label={c.miniCutTheoreticalIntro}>
          <p>{c.miniCutCurrentBodyFat}: <bdi dir="ltr">{formatFlexibleNumber(locale,result.bodyFatMidpoint)}%</bdi></p>
          <p>{c.miniCutTargetWeight}: <bdi dir="ltr">{formatFlexibleNumber(locale,estimate.targetWeightKg)} kg</bdi></p>
          <p>{c.miniCutRequiredLoss}: <bdi dir="ltr">{formatFlexibleNumber(locale,Math.max(0,estimate.requiredWeightLossKg))} kg</bdi></p>
          <p>{c.miniCutDuration}: {c.sixWeeks}</p>
          <p>{c.miniCutWeeklyRate}: <bdi dir="ltr">{formatFlexibleNumber(locale,Math.max(0,estimate.weeklyRequiredLossKg))} kg ({formatFlexibleNumber(locale,Math.max(0,estimate.weeklyRequiredLossPercent))}%)</bdi></p>
          {estimate.requiredDailyDeficitKcal>0&&<p>{c.miniCutDailyDeficit}: <bdi dir="ltr">{formatNumber(locale,estimate.requiredDailyDeficitKcal)} kcal/day</bdi></p>}
        </section>
        <section className="calc-guidance-card" role="alert"><h2>{c.miniCutBlockedTitle}</h2>{estimate.blockReasons.map(reason=><p key={reason}>{c[reasonKeys[reason] as keyof typeof c]}</p>)}</section>
        {estimate.conservativeTargetCaloriesKcal!==null&&<section className="calc-result-card calc-mini-cut-alternative"><h2>{c.miniCutAlternativeTitle}</h2><p>{c.miniCutAlternativeBody}</p><p><bdi dir="ltr">{formatNumber(locale,estimate.conservativeTargetCaloriesKcal)} {t.calcCalorieTargetUnit}</bdi></p>{estimate.conservativeTimelineWeeks!==null&&<p>{c.miniCutTimeline}: <bdi dir="ltr">{formatFlexibleNumber(locale,estimate.conservativeTimelineWeeks)} {c.weeks}</bdi></p>}<button type="button" className="pill" onClick={()=>chooseAlternateGoal('cut')}>{c.miniCutAlternativeButton}</button></section>}
      </div>
    </main>;
  }
  if(showResults&&result&&allValid&&result.targetKcal!==null&&result.protein&&result.carbohydrates&&result.fat&&result.fiberGrams!==null){
    const format=(value:number,digits=0)=>formatNumber(locale,value,digits);
    const selectedDuration=text(({under30:'under30','30to60':'from30to60',over60:'over60'} as const)[result.input.sessionDuration]);
    const selectedTrainingType=text(({resistance:'resistance',cardio:'cardio',mixed:'mixed',none:'noTraining'} as const)[result.input.trainingType]);
    const whatsappText=replaceTokens(t.calcWhatsAppMessage,{
      name:answers.contactName?.trim()??'',age:format(result.input.ageYears),height:format(result.input.heightCm,1),weight:format(result.input.weightKg,1),
      sex:result.input.sex==='male'?t.calcMale:t.calcFemale,bodyFat:`${format(result.bodyFatMidpoint,1)}%`,goal:result.input.goal==='bulk'?t.calcBulk:result.input.goal==='cut'?t.calcCut:c.miniCutGoal,
      budget:result.input.budget==='low'?t.calcLowBudget:t.calcAnyBudget,trainingDays:format(result.input.trainingDays),trainingDuration:selectedDuration,trainingType:selectedTrainingType,
      occupation:translated(t,({sedentary:'calcSedentary',light:'calcLight',moderate:'calcModerate',demanding:'calcDemanding'} as const)[result.input.occupation]),factor:format(result.activity.factor,3),bmr:format(result.bmrKcal),tdee:format(result.tdeeKcal),target:format(result.targetKcal),
      protein:format(result.protein.grams),carbohydrates:format(result.carbohydrates.grams),fat:format(result.fat.grams),
    });
    const name=answers.contactName?.trim()??'';
    const validName=name.length>=CALCULATOR_CONFIG.contactName.minLength&&name.length<=CALCULATOR_CONFIG.contactName.maxLength;
    const macroRows=[
      {key:'protein',label:t.calcProtein,value:result.protein.grams,kcal:result.protein.kcal,share:result.protein.shareOfTarget},
      {key:'carbohydrates',label:t.calcCarbohydrates,value:result.carbohydrates.grams,kcal:result.carbohydrates.kcal,share:result.carbohydrates.shareOfTarget},
      {key:'fat',label:t.calcFat,value:result.fat.grams,kcal:result.fat.kcal,share:result.fat.shareOfTarget},
    ] as const;
    const formatExact=(value:number,digits=1)=>formatFlexibleNumber(locale,value,digits);
    const goalLabel=result.input.goal==='bulk'?t.calcBulk:result.input.goal==='cut'?t.calcCut:c.miniCutGoal;
    const activityLabel=text(({sedentary:'activitySedentary',light:'activityLight',moderate:'activityModerate','very-active':'activityVeryActive',extreme:'activityExtreme'} as const)[result.activity.band]);
    const durationLabel=selectedDuration;
    const trainingTypeLabel=selectedTrainingType;
    const occupationLabel=translated(t,({sedentary:'calcSedentary',light:'calcLight',moderate:'calcModerate',demanding:'calcDemanding'} as const)[result.input.occupation]);
    const goalCopy=result.input.goal==='miniCut'
      ? {title:c.miniCutCaloriesTitle,explanation:c.miniCutFeasibleDisclaimer}
      : result.input.goal==='cut'
      ? {title:t.calcTargetCutTitle,explanation:t.calcTargetCutExplanation}
      : result.input.goal==='bulk'
        ? {title:t.calcTargetBulkTitle,explanation:t.calcTargetBulkExplanation}
        : {title:t.calcTargetMaintenanceTitle,explanation:t.calcTargetMaintenanceExplanation};
    return <motion.main id="main" tabIndex={-1} className="stage calculator-stage" data-testid="calculator-results" data-goal={result.input.goal} data-mini-cut-feasible={result.input.goal==='miniCut'?String(result.miniCut?.feasible):undefined} data-body-fat-range={result.input.bodyFatRange} data-body-fat-midpoint={result.bodyFatMidpoint} data-body-fat-percentage={result.input.bodyFatPercentage} data-equation={result.equation} data-activity-factor={result.activity.factor} data-protein-multiplier={result.proteinMultiplier} data-protein-basis={result.proteinBasis} initial={{opacity:0,y:reducedMotion?0:8}} animate={{opacity:1,y:0}} transition={{duration:reducedMotion?0.1:0.22,ease:[0.22,1,0.36,1]}}>
      <div className="calculator-shell calc-results-shell">
        <header className="calc-page-heading"><div><p className="eyebrow">{t.calcEyebrow}</p><h1>{t.calcResultTitle}</h1><p className="helper">{t.calcResultIntro}</p></div><button type="button" className="text-button calc-edit" onClick={editAnswers}><ArrowLeft size={16}/>{t.calcEdit}</button></header>
        <div className="calc-result-list" aria-label={t.calcResultTitle}>
          <section className="calc-result-card calc-result-card--maintenance" aria-labelledby="calc-maintenance-title">
            <div><h2 id="calc-maintenance-title">{t.calcMaintenanceLabel}</h2><p>{t.calcMaintenanceExplanation}</p></div>
            <strong data-testid="calc-tdee" data-exact-value={result.tdeeKcal}><bdi dir="ltr">{format(result.tdeeKcal)} <span>{t.calcCalorieTargetUnit}</span></bdi></strong>
          </section>
          <section className="calc-result-card calc-result-card--primary" aria-labelledby="calc-target-title">
            <p className="calc-result-label">{t.calcDailyTarget}</p>
            <h2 id="calc-target-title">{goalCopy.title}</h2>
            <strong className="calc-primary-value" data-testid="calc-target" data-exact-value={result.targetKcal}><bdi dir="ltr">{format(result.targetKcal)} <span>{t.calcCalorieTargetUnit}</span></bdi></strong>
            <p>{goalCopy.explanation}</p>
          </section>
          {result.estimatedWeeklyChangeKg!==null&&<section className="calc-result-card calc-result-card--weekly" aria-label={t.calcWeeklyEstimateLabel}>
            <h2>{result.input.goal==='miniCut'?c.miniCutWeeklyRate:t.calcWeeklyEstimateLabel}</h2>
            <strong data-testid="calc-weekly-change" data-exact-value={result.estimatedWeeklyChangeKg}>{result.input.goal==='miniCut'?replaceTokens(c.miniCutWeeklyValue,{value:format(result.estimatedWeeklyChangeKg,1)}):replaceTokens(result.input.goal==='cut'?t.calcWeeklyCut:t.calcWeeklyBulk,{value:format(result.estimatedWeeklyChangeKg,1)})}</strong>
            <p>{t.calcWeeklyApproximation}{result.input.goal==='bulk'?` ${t.calcTotalWeightGainNote}`:''}</p>
          </section>}
          {result.input.goal==='miniCut'&&result.miniCut&&<section className="calc-result-card calc-method-details" aria-label={c.miniCutTheoreticalIntro}>
            <h2>{c.miniCutTheoreticalIntro}</h2><dl>
              <div><dt>{c.miniCutCurrentBodyFat}</dt><dd><bdi dir="ltr">{formatFlexibleNumber(locale,result.bodyFatMidpoint)}%</bdi></dd></div>
              <div><dt>{c.miniCutTargetWeight}</dt><dd><bdi dir="ltr">{formatFlexibleNumber(locale,result.miniCut.targetWeightKg)} kg</bdi></dd></div>
              <div><dt>{c.miniCutRequiredLoss}</dt><dd><bdi dir="ltr">{formatFlexibleNumber(locale,result.miniCut.requiredWeightLossKg)} kg</bdi></dd></div>
              <div><dt>{c.miniCutDuration}</dt><dd>{c.sixWeeks}</dd></div>
              <div><dt>{c.miniCutWeeklyRate}</dt><dd><bdi dir="ltr">{formatFlexibleNumber(locale,result.miniCut.weeklyRequiredLossKg)} kg ({formatFlexibleNumber(locale,result.miniCut.weeklyRequiredLossPercent)}%)</bdi></dd></div>
              <div><dt>{c.miniCutDailyDeficit}</dt><dd data-testid="calc-mini-daily-deficit" data-exact-value={result.miniCut.requiredDailyDeficitKcal}><bdi dir="ltr">{formatNumber(locale,result.miniCut.requiredDailyDeficitKcal)} kcal/day</bdi></dd></div>
            </dl><p>{c.miniCutFeasibleDisclaimer}</p>
          </section>}
          <section className="calc-result-card calc-result-card--macros" aria-labelledby="calc-macros-title">
            <h2 id="calc-macros-title">{t.calcMacrosTitle}</h2>
            <div className="calc-macro-list">{macroRows.map(macro=><div key={macro.key} className="calc-macro-row" data-testid={`calc-macro-${macro.key}`} data-exact-grams={macro.value} data-exact-kcal={macro.kcal} data-exact-share={macro.share}>
              <span>{macro.label}</span><strong><bdi dir="ltr">{formatExact(macro.value)} {t.calcGramsPerDay}</bdi></strong>
            </div>)}</div>
          </section>
          <section className="calc-result-card calc-result-card--fiber" aria-labelledby="calc-fiber-title">
            <div><h2 id="calc-fiber-title">{t.calcFiber}</h2><p className="calc-result-kicker">{t.calcForGutHealth}</p><p>{t.calcFiberExplanation}</p><small>{t.calcFiberBasis}</small></div>
            <strong data-testid="calc-fiber" data-exact-value={result.fiberGrams}><bdi dir="ltr">{formatExact(result.fiberGrams)} {t.calcGramsPerDay}</bdi></strong>
          </section>
        </div>
        <section className="calc-result-card calc-method-details" aria-labelledby="calc-details-title">
          <h2 id="calc-details-title">{c.resultDetails}</h2>
          <dl>
            <div><dt>{c.selectedGoal}</dt><dd>{goalLabel}</dd></div>
            <div><dt>{c.bodyFatEstimate}</dt><dd>{formatExact(result.bodyFatMidpoint)}%</dd></div>
            <div><dt>{c.fatMass}</dt><dd>{formatExact(result.fatMassKg)} kg</dd></div>
            <div><dt>{c.leanMass}</dt><dd>{formatExact(result.leanBodyMassKg)} kg</dd></div>
            <div><dt>{c.restingMetabolism}</dt><dd>{format(result.bmrKcal)} kcal/day</dd></div>
            <div><dt>{c.selectedEquation}</dt><dd>{result.equation==='mifflin-st-jeor'?c.mifflinMethod:c.katchMethod}</dd></div>
            {result.equation==='katch-mcardle'&&<div><dt>{c.mifflinReference}</dt><dd>{format(result.mifflinReferenceKcal)} kcal/day</dd></div>}
            <div><dt>{c.activityInputs}</dt><dd>{activityLabel} · {result.input.trainingDays} {t.calcDays} · {durationLabel} · {trainingTypeLabel} · {occupationLabel}</dd></div>
            <div><dt>{c.activityMultiplier}</dt><dd>×{formatExact(result.activity.factor,3)}</dd></div>
            <div><dt>{c.proteinRate}</dt><dd>{formatExact(result.proteinMultiplier)} {c.gramsPerKg}</dd></div>
            <div><dt>{c.proteinBase}</dt><dd>{result.proteinBasis==='total-body-weight'?t.calcTotalWeight:t.calcLeanWeight}</dd></div>
            <div><dt>{c.fatAllocation}</dt><dd>{formatExact(result.fat.shareOfTarget*100)}%</dd></div>
          </dl>
          <p>{c.boundaryNote}</p>
          <p>{c.activityMethod}</p>
          <p>{c.proteinContext}</p>
          <p>{c.roundingNote}</p>
        </section>
        {result.input.goal==='miniCut'&&<aside className="calc-guidance-note" role="note"><strong>{c.miniCutBudgetLabel}</strong><p>{result.input.budget==='any'?c.miniCutBudgetAny:c.miniCutBudgetLow}</p></aside>}
        {result.needsProfessionalReview&&<aside className="calc-guidance-note" role="note"><strong>{c.lowCaloriesTitle}</strong><p>{c.lowCaloriesBody}</p></aside>}
        <aside className="calc-guidance-note" role="note"><p>{c.healthConsult}</p></aside>
        <p className="calc-disclaimer">{t.calcEstimateDisclaimer} {c.estimatesOnly}</p>
        <section className="calc-contact-panel" aria-labelledby="calc-contact-heading">
          <div><h2 id="calc-contact-heading">{t.calcContactTitle}</h2><p>{t.calcContactHelp}</p></div>
          {!contactOpen?<button type="button" className="pill calc-whatsapp-cta" onClick={()=>setContactOpen(true)}>{t.calcWhatsAppCta}<ArrowRight size={18}/></button>:<div className="calc-contact-form">
            <label className="input-label" htmlFor="calc-contact-name">{t.calcNameLabel}<input ref={nameRef} id="calc-contact-name" type="text" autoComplete="given-name" maxLength={CALCULATOR_CONFIG.contactName.maxLength} value={answers.contactName??''} aria-invalid={Boolean(name)&&!validName} aria-describedby="calc-name-help" onChange={event=>change('contactName',event.target.value)}/></label>
            <p id="calc-name-help" className="calc-contact-help">{validName?t.calcNameHelp:(name?t.calcNameError:t.calcNameRequired)}</p>
            {validName&&<a className="pill calc-whatsapp-cta" href={whatsappUrl(whatsappText)} target="_blank" rel="noreferrer">{t.calcOpenWhatsApp}<ArrowRight size={18}/></a>}
            <p className="calc-privacy-notice">{t.calcWhatsAppNotice}</p>
          </div>}
        </section>
      </div>
    </motion.main>;
  }

  const question=[
    'calcSexQuestion','calcAgeQuestion','calcHeightQuestion','calcWeightQuestion','calcBodyFatQuestion','calcGoalQuestion','calcBudgetQuestion','calcTrainingQuestion','durationQuestion','trainingTypeQuestion','calcOccupationQuestion',
  ][step]??(step===11?'miniCutSafetyQuestion':'');
  const helper=[
    'calcSexHelp','calcAgeHelp','calcHeightHelp','calcWeightHelp','calcBodyFatHelp','calcGoalHelp','calcBudgetHelp','calcTrainingHelp','durationHelp','trainingTypeHelp','calcOccupationHelp',
  ][step]??(step===11?'miniCutSafetyHelp':'');
  const percent=(step+1)/questions.length*100;
  const supported=CALCULATOR_CONFIG.supported;
  const numericFields=step===1?[{id:'ageYears',min:supported.ageYears.min,max:supported.ageYears.max,decimals:false,label:'calcAgeQuestion'}]:step===2?[{id:'heightCm',min:supported.heightCm.min,max:supported.heightCm.max,decimals:true,label:'calcHeightQuestion'}]:step===3?[{id:'weightKg',min:supported.weightKg.min,max:supported.weightKg.max,decimals:true,label:'calcWeightQuestion'}]:[];
  const choiceSets:Record<number,{value:string;label:string}[]>={
    0:[{value:'male',label:'calcMale'},{value:'female',label:'calcFemale'}],
    5:[{value:'bulk',label:'calcBulk'},{value:'cut',label:'calcCut'},{value:'miniCut',label:'miniCutGoal'}],
    6:[{value:'low',label:'calcLowBudget'},{value:'any',label:'calcAnyBudget'}],
    8:[{value:'under30',label:'under30'},{value:'30to60',label:'from30to60'},{value:'over60',label:'over60'}],
    9:[{value:'resistance',label:'resistance'},{value:'cardio',label:'cardio'},{value:'mixed',label:'mixed'},{value:'none',label:'noTraining'}],
    10:[{value:'sedentary',label:'calcSedentary'},{value:'light',label:'calcLight'},{value:'moderate',label:'calcModerate'},{value:'demanding',label:'calcDemanding'}],
    11:[{value:'clear',label:'miniCutSafetyClear'},{value:'needs-guidance',label:'miniCutSafetyReview'}],
  };
  const field=numericFields[0];
  const invalidValue=field?Boolean(answers[field.id])&&!rangeValid(answers[field.id],field.min,field.max,!field.decimals):false;
  const errorVisible=field?invalidValue&&(touched[field.id]??false):false;
  const heightUnit=answers.heightUnit??'cm';
  const weightUnit=answers.weightUnit??'kg';
  const heightParts=answers.heightCm?centimetersToFeetAndInches(Number(answers.heightCm)):{feet:5,inches:0};
  const displayedWeight=answers.weightKg?weightUnit==='lb'?kilogramsToPounds(Number(answers.weightKg)).toFixed(1):answers.weightKg:'';
  const setHeightUnit=(unit:'cm'|'ftin')=>{
    setAnswers(previous=>{
      if(unit==='ftin'){
        const parts=centimetersToFeetAndInches(Number(previous.heightCm)||170);
        const inches=Number(parts.inches.toFixed(1));
        return {...previous,heightUnit:unit,heightFeet:String(parts.feet),heightInches:String(inches),heightCm:String(feetAndInchesToCentimeters(parts.feet,inches))};
      }
      const heightCm=previous.heightUnit==='ftin'?String(feetAndInchesToCentimeters(Number(previous.heightFeet)||0,Number(previous.heightInches)||0)):previous.heightCm;
      return {...previous,heightUnit:unit,heightCm};
    });
  };
  const setImperialHeight=(key:'heightFeet'|'heightInches',value:string)=>{
    const normalized=normalizeNumber(value);
    setAnswers(previous=>{
      const feet=key==='heightFeet'?normalized:previous.heightFeet??'';
      const inches=key==='heightInches'?normalized:previous.heightInches??'0';
      return {...previous,[key]:normalized,heightUnit:'ftin',heightCm:feet?String(feetAndInchesToCentimeters(Number(feet),Number(inches)||0)):''};
    });
    setTouched(previous=>({...previous,heightCm:true}));
  };
  const setWeightUnit=(unit:'kg'|'lb')=>setAnswers(previous=>({...previous,weightUnit:unit}));
  const setDisplayedWeight=(value:string)=>{
    const normalized=normalizeNumber(value);
    const kg=normalized?weightUnit==='lb'?poundsToKilograms(Number(normalized)):Number(normalized):'';
    setAnswers(previous=>({...previous,weightKg:String(kg)}));
    setTouched(previous=>({...previous,weightKg:true}));
  };
  const ageTooYoung=step===1&&Boolean(answers.ageYears)&&Number(answers.ageYears)<supported.ageYears.min;
  const optionChoices=choiceSets[step]??(step===7?Array.from({length:supported.trainingDays.max-supported.trainingDays.min+1},(_,index)=>{const day=supported.trainingDays.min+index;return {value:String(day),label:`calcDay_${day}`};}):[]);
  const progressText=replaceTokens(t.calcVisualCount,{current:formatNumber(locale,activeVisualIndex+1),total:formatNumber(locale,visuals.length)});
  const activeRange=activeVisual?bodyFatOptionLabel(t,activeVisual.rangeKey):'';
  const selectedVisualId=answers.bodyFatVisualId;
  const isSelected=Boolean(activeVisual&&answers.bodyFatRange===activeVisual.rangeKey&&selectedVisualId===activeVisual.id);
  const buttonDirection=(action:'back'|'next')=>locale==='ar'?(action==='back'?<ArrowRight size={16}/>:<ArrowLeft size={16}/>):(action==='back'?<ArrowLeft size={16}/>:<ArrowRight size={16}/>);

  return <motion.main id="main" tabIndex={-1} className="stage calculator-stage" data-testid="calculator-questionnaire" data-calculated-height-cm={answers.heightCm??''} data-calculated-weight-kg={answers.weightKg??''} initial={{opacity:0,y:reducedMotion?0:6}} animate={{opacity:1,y:0}} transition={{duration:reducedMotion?0.1:0.2,ease:[0.22,1,0.36,1]}}>
    <div className="calculator-shell">
      <div className="calc-progress-meta"><span>{t.calcEyebrow}</span><span><bdi dir="ltr">{t.calcProgress} {formatNumber(locale,step+1)} {t.calcOf} {questions.length}</bdi></span></div>
      <div className="progress-track calc-progress-track" role="progressbar" aria-label={`${t.calcProgress} ${formatNumber(locale,step+1)} ${t.calcOf} ${questions.length}`} aria-valuenow={step+1} aria-valuemin={1} aria-valuemax={questions.length}><i style={{transform:`scaleX(${percent/100})`}}/></div>
      <aside className="calc-health-notice" role="note">{c.healthConsult}</aside>
      <form onSubmit={goNext} noValidate>
        <AnimatePresence initial={false} mode="wait">
          <motion.section className="calc-question-panel" key={step} initial={{opacity:0,x:reducedMotion?0:locale==='ar'?12:-12}} animate={{opacity:1,x:0}} exit={{opacity:0,x:reducedMotion?0:locale==='ar'?-8:8}} transition={{duration:reducedMotion?0.1:0.22,ease:[0.22,1,0.36,1]}} aria-labelledby="calc-question-title">
            <p className="eyebrow"><span>{t.calcProgress} <bdi dir="ltr">{formatNumber(locale,step+1)} / {questions.length}</bdi></span></p>
            <h1 id="calc-question-title" ref={questionHeading} tabIndex={-1}>{text(question)}</h1>{text(helper)&&<p className="helper">{text(helper)}</p>}
            {step===4&&sex&&activeVisual&&<section className="calc-bodyfat-selector" aria-label={t.calcBodyFatQuestion}>
              <div className="calc-bodyfat-carousel-header"><span aria-live="polite">{progressText}</span><span>{t.calcBodyFatDisclaimer}</span></div>
              <div className="calc-bodyfat-carousel" role="group" aria-roledescription={t.calcCarouselRole} aria-label={t.calcBodyFatQuestion} onPointerDown={handleVisualPointerDown} onPointerUp={handleVisualPointerUp} onPointerCancel={()=>setSwipeStart(null)} onKeyDown={event=>{if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();selectVisualIndex(visualSlide+(event.key==='ArrowRight'?1:-1));}}}>
                <button className="calc-icon-control calc-visual-nav" type="button" aria-label={t.calcPreviousReference} onClick={()=>selectVisualIndex(visualSlide-1)}><ChevronLeft size={19}/></button>
                <AnimatePresence initial={false} mode="wait">
                  <motion.button className={`calc-bodyfat-card ${isSelected?'is-selected':''}`} key={activeVisual.id} type="button" aria-pressed={isSelected} data-testid="bodyfat-visual-choice" data-range-key={activeVisual.rangeKey} data-reference-percent={activeVisual.referencePercent??''} data-midpoint={CALCULATOR_CONFIG.bodyFat.ranges.find(item=>item.key===activeVisual.rangeKey)!.midpoint} onClick={()=>visualClick(activeVisual)} onFocus={()=>chooseVisual(activeVisual)} initial={{opacity:0,x:reducedMotion?0:locale==='ar'?18:-18,scale:reducedMotion?1:.985}} animate={{opacity:1,x:0,scale:1}} exit={{opacity:0,x:reducedMotion?0:locale==='ar'?-12:12,scale:reducedMotion?1:.99}} transition={{duration:reducedMotion?0.1:0.2,ease:[0.22,1,0.36,1]}}>
                    <span className="calc-bodyfat-image-wrap">{activeVisual.imagePath?(imageFailed?<span className="calc-bodyfat-fallback" role="status"><ImageOff aria-hidden="true" size={24}/>{t.calcImageFailed}</span>:<img src={activeVisual.imagePath} width={4045} height={3467} decoding="async" fetchPriority="high" draggable={false} alt={`${translated(t,sex==='male'?'calcReferenceAltMale':'calcReferenceAltFemale')} ${formatNumber(locale,activeVisual.referencePercent!,0)}%`} onError={()=>setImageFailed(true)}/>):<span className="calc-bodyfat-fallback"><ImageOff aria-hidden="true" size={27}/><strong>{t.calcNoSourceTitle}</strong><span>{t.calcNoSourceBody}</span></span>}</span>
                    <span className="calc-bodyfat-labels"><span className="calc-bodyfat-reference"><bdi dir="ltr">{activeVisual.referencePercent===null?activeRange:`${activeVisual.referencePercent}%`}</bdi></span><span className="calc-bodyfat-band">{t.calcBodyFatLabel}</span></span><span className="sr-only">{isSelected?t.calcSelected:''}</span>
                  </motion.button>
                </AnimatePresence>
                <button className="calc-icon-control calc-visual-nav" type="button" aria-label={t.calcNextReference} onClick={()=>selectVisualIndex(visualSlide+1)}><ChevronRight size={19}/></button>
              </div>
              <div className="calc-bodyfat-mobile-controls"><button type="button" className="text-button" onClick={()=>selectVisualIndex(visualSlide-1)}><ArrowLeft size={16}/>{t.calcPreviousReference}</button><button type="button" className="text-button" onClick={()=>selectVisualIndex(visualSlide+1)}>{t.calcNextReference}<ArrowRight size={16}/></button></div>
              <p className="calc-field-help">{replaceTokens(c.bodyFatSelected,{value:formatFlexibleNumber(locale,Number(answers.bodyFatPercentage??activeVisual.referencePercent??0),1)})}</p>
            </section>}
            {field&&step===2&&<div className="calc-number-field"><span className="calc-unit-label">{c.heightUnits}</span><div className="calc-unit-toggle" role="group" aria-label={c.heightUnits}><button type="button" aria-pressed={heightUnit==='cm'} onClick={()=>setHeightUnit('cm')}>{c.centimeters}</button><button type="button" aria-pressed={heightUnit==='ftin'} onClick={()=>setHeightUnit('ftin')}>{c.feetInches}</button></div>{heightUnit==='cm'?<label className="input-label" htmlFor="calc-heightCm">{translated(t,field.label)}<div className="calc-number-input-wrap"><input id="calc-heightCm" name="heightCm" type="text" inputMode="decimal" autoComplete="off" maxLength={12} value={answers.heightCm??''} aria-invalid={errorVisible} aria-describedby={errorVisible?'calc-error-heightCm':'calc-help-heightCm'} onChange={event=>change('heightCm',normalizeNumber(event.target.value))} onBlur={()=>setTouched(previous=>({...previous,heightCm:true}))}/><span>{c.centimeters}</span></div></label>:<div className="calc-imperial-height"><label className="input-label" htmlFor="calc-heightFeet">{c.feet}<input id="calc-heightFeet" name="heightFeet" type="text" inputMode="numeric" value={answers.heightFeet??String(heightParts.feet)} onChange={event=>setImperialHeight('heightFeet',event.target.value)} /></label><label className="input-label" htmlFor="calc-heightInches">{c.inches}<input id="calc-heightInches" name="heightInches" type="text" inputMode="decimal" value={answers.heightInches??heightParts.inches.toFixed(1)} onChange={event=>setImperialHeight('heightInches',event.target.value)} /></label></div>}<p id="calc-help-heightCm" className="calc-field-help">{translated(t,field.label)} · {translated(t,helper)}</p>{errorVisible&&<p id="calc-error-heightCm" className="calc-inline-error" role="alert">{t.invalid}</p>}</div>}
            {field&&step===3&&<div className="calc-number-field"><span className="calc-unit-label">{c.weightUnits}</span><div className="calc-unit-toggle" role="group" aria-label={c.weightUnits}><button type="button" aria-pressed={weightUnit==='kg'} onClick={()=>setWeightUnit('kg')}>{c.kilograms}</button><button type="button" aria-pressed={weightUnit==='lb'} onClick={()=>setWeightUnit('lb')}>{c.pounds}</button></div><label className="input-label" htmlFor="calc-weightKg">{translated(t,field.label)}<div className="calc-number-input-wrap"><input id="calc-weightKg" name="weightKg" type="text" inputMode="decimal" autoComplete="off" maxLength={12} value={displayedWeight} aria-invalid={errorVisible} aria-describedby={errorVisible?'calc-error-weightKg':'calc-help-weightKg'} onChange={event=>setDisplayedWeight(event.target.value)} onBlur={()=>setTouched(previous=>({...previous,weightKg:true}))}/><span>{weightUnit==='lb'?c.pounds:c.kilograms}</span></div></label><p id="calc-help-weightKg" className="calc-field-help">{translated(t,helper)}</p>{errorVisible&&<p id="calc-error-weightKg" className="calc-inline-error" role="alert">{t.invalid}</p>}</div>}
            {field&&step===1&&<div className="calc-number-field"><label className="input-label" htmlFor="calc-ageYears">{translated(t,field.label)}<div className="calc-number-input-wrap"><input id="calc-ageYears" name="ageYears" type="text" inputMode="numeric" autoComplete="off" maxLength={12} value={answers.ageYears??''} aria-invalid={errorVisible} aria-describedby={ageTooYoung?'calc-age-error':'calc-help-ageYears'} onChange={event=>change('ageYears',normalizeNumber(event.target.value))} onBlur={()=>setTouched(previous=>({...previous,ageYears:true}))}/></div></label><p id="calc-help-ageYears" className="calc-field-help">{translated(t,helper)}</p>{errorVisible&&<p id="calc-age-error" className="calc-inline-error" role="alert">{ageTooYoung?c.ageAdultOnly:t.invalid}</p>}</div>}
            {optionChoices.length>0&&<fieldset className={`calc-choice-grid calc-choice-grid-${step}`}><legend className="sr-only">{text(question)}</legend>{optionChoices.filter(option=>step!==9||(Number(answers.trainingDays)===0?option.value==='none':option.value!=='none')).map((option,index)=>{
              const selected=answers[questions[step].id]===option.value;
              return <label className={`answer calc-answer ${selected?'selected':''}`} key={option.value}><input type="radio" name={questions[step].id} value={option.value} checked={selected} onChange={()=>change(questions[step].id,option.value)}/><span className="choice-number">{formatNumber(locale,index+1).padStart(2,'0')}</span><span className="answer-copy">{option.label.startsWith('calcDay_')?<><span>{formatNumber(locale,Number(option.value))}</span><small>{t.calcDays}</small></>:<span>{text(option.label)}</span>}</span><span className="check">{selected?<Check size={16}/>:<span aria-hidden="true"/>}</span></label>;
            })}</fieldset>}
            {step===5&&answers.goal==='miniCut'&&<p className="calc-field-help">{c.miniCutGoalHelp}</p>}

          </motion.section>
        </AnimatePresence>
        {step===questions.length-1&&calculationError&&<p className="calc-inline-error" role="alert">{calculationError==='needs-review'?c.macroReview:t.invalid}</p>}
        {step===5&&answers.goal==='miniCut'&&<p className="calc-guidance-note">{c.miniCutBudgetAny}</p>}
        {step===6&&answers.goal==='miniCut'&&answers.budget==='low'&&<p className="calc-guidance-note">{c.miniCutBudgetLow}</p>}
        <div className="quiz-actions questionnaire-actions calc-actions"><button type="button" className="text-button back-action" onClick={goBack}>{buttonDirection('back')} {t.back}</button><button type="submit" className="pill next-action" disabled={!validity[step]}>{step===questions.length-1?(editingExisting?t.calcRecalculate:t.calcCalculate):t.calcContinue}{buttonDirection('next')}</button></div>
      </form>

    </div>
  </motion.main>;
}
