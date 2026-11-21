/// <reference types="vite/client" />
import React,{ createContext,lazy,Suspense,useContext,useEffect,useLayoutEffect,useRef,useState } from 'react';
import {AnimatePresence,MotionConfig,motion,useReducedMotion as useMotionReducedMotion} from 'motion/react';
import {motionTokens} from './motion-tokens';
import {createRoot} from 'react-dom/client';
import {BrowserRouter,Routes,Route,Link,NavLink,Navigate,useLocation,useNavigate} from 'react-router-dom';
import {ArrowUpRight,ArrowRight,ArrowLeft,ArrowDown,Check,ChevronDown,Pause,Play} from 'lucide-react';
import {dictionaries,faqs,bookTitles,bookDescriptions,type Locale} from './content';
import {questions,activeQuestions,choicesFor,normalizeNumber,validate,firstMissing,unusual,answerLabel,parsePostureIds,serializePostureIds,postureChoices,type PostureId} from './quiz';
import {classify,displayBrand,displayEnvironment,displayFocus,displayLevel,displayReadiness,displaySchedule,displaySplit,displayTimeVersion,evaluateRecommendations,type Plan} from './catalog';
import {approvedRouteCatalog} from './approved-catalog';
import {routeIdsForPartialAnswers} from './routes';
import {packages,bookIds,makeDraft,makeConsultationDraft,whatsappUrl,contactUrl,type PackageId} from './purchase';
import {restore,fresh,changeAnswer,completed,selectionSnapshot,stepIndexFor,type Draft} from './state';
import {Media,useReducedMotion} from './media';
import {StageArtwork} from './stage-artwork';
import {CalculatorPage} from './calculator/CalculatorPage';
const FoodSwapPage=lazy(()=>import('./foodswap/FoodSwapPage').then(module=>({default:module.FoodSwapPage})));
const foodSwapEnabled=import.meta.env.DEV&&typeof window!=='undefined'&&['localhost','127.0.0.1','[::1]'].includes(window.location.hostname);
import './style.css';
import './parity.css';
import './thmanyah-fonts.css';
import './faq-header.css';
import './baki-media.css';
import './tokens.css';
import './craft.css';
import './calculator/calculator.css';
import './refinement.css';
import './stage-artwork.css';
import './deep-red-theme.css';
const isDev=import.meta.env.DEV;
const catalog=approvedRouteCatalog;
const questionnaireArt=new Map(questions.filter(q=>!['homeEquipment','gymAvailableAllWeek'].includes(q.id)).map((q,index)=>[q.id,String(index+1)]));
const MotionLink=motion.create(Link);
const Context=createContext<null|{locale:Locale;setLocale:(l:Locale)=>void;t:typeof dictionaries.en;draft:Draft;setDraft:React.Dispatch<React.SetStateAction<Draft>>;calculatorAnswers:Record<string,string>;setCalculatorAnswers:React.Dispatch<React.SetStateAction<Record<string,string>>>;paused:boolean;setPaused:(v:boolean)=>void}>(null);
function useApp(){return useContext(Context)!;}
function App(){
 const [locale,setLocale]=useState<Locale>(()=>sessionStorage.getItem('cc-locale')==='ar'?'ar':'en');
 const [draft,setDraft]=useState(()=>restore(sessionStorage.getItem('cc-draft'))),[paused,setPaused]=useState(false);
 const [calculatorAnswers,setCalculatorAnswers]=useState<Record<string,string>>({});
 const loc=useLocation();
 const reducedMotion=useMotionReducedMotion();
  const isArtworkStage=loc.pathname==='/start'||loc.pathname==='/results';
 useLayoutEffect(()=>{document.documentElement.lang=locale==='ar'?'ar-EG':'en';document.documentElement.dir=locale==='ar'?'rtl':'ltr';sessionStorage.setItem('cc-locale',locale);},[locale]);
 useEffect(()=>{if(locale==='ar')void Promise.all(['400 16px "thmanyah Sans"','700 24px "thmanyah Serif Display"','400 18px "thmanyah Serif Text"'].map(font=>document.fonts.load(font))).catch(()=>{});},[locale]);
 useEffect(()=>{sessionStorage.setItem('cc-draft',JSON.stringify(draft));},[draft]);
 useEffect(()=>{window.scrollTo(0,0);document.querySelector<HTMLElement>('main')?.focus({preventScroll:true});},[loc.pathname]);
 return <Context.Provider value={{locale,setLocale,t:dictionaries[locale],draft,setDraft,calculatorAnswers,setCalculatorAnswers,paused,setPaused}}><MotionConfig reducedMotion="user" transition={{duration:motionTokens.hover,ease:motionTokens.ease}}><Header/><motion.div className="route-frame" key={loc.pathname} initial={loc.pathname==="/about"||isArtworkStage?false:{opacity:0}} animate={{opacity:1}} transition={{duration:reducedMotion?0.14:motionTokens.route,ease:motionTokens.ease}}><Routes location={loc}><Route path="/" element={<Home/>}/><Route path="/start" element={<Quiz/>}/><Route path="/results" element={<Results/>}/><Route path="/calorie-calculator" element={<CalculatorPage locale={locale} t={dictionaries[locale]} answers={calculatorAnswers} setAnswers={setCalculatorAnswers}/>}/><Route path="/food-swapper" element={foodSwapEnabled?<Suspense fallback={<main className="food-swap-page"><p className="food-swap-status" role="status">Loading Food Swapper…</p></main>}><FoodSwapPage locale={locale}/></Suspense>:<NotFound/>}/><Route path="/no-match" element={<NoMatch/>}/><Route path="/pricing" element={<Pricing/>}/><Route path="/books" element={<Navigate to="/pricing" replace/>}/><Route path="/review" element={<Navigate to="/pricing" replace/>}/><Route path="/about" element={<About/>}/><Route path="/faq" element={<FAQ/>}/><Route path="/privacy" element={<Policy/>}/><Route path="/terms" element={<Policy terms/>}/><Route path="*" element={<NotFound/>}/></Routes></motion.div><MotionControl/></MotionConfig></Context.Provider>;
}
function Mark(){return <svg viewBox="0 0 32 42" fill="none" aria-hidden="true"><path d="M20 1 2 24h13l-3 17 19-25H18L20 1Z" fill="currentColor"/><path d="m19 6-2 12h10L14 35l3-13H6L19 6Z" fill="#080808"/></svg>;}
function Header(){
 const {locale,setLocale,t,draft,setDraft}=useApp();
 const location=useLocation(),navigate=useNavigate();
 const [confirmReset,setConfirmReset]=useState(false);
 const complete=firstMissing(draft.answers)<0;
 const startPath=complete?'/results':'/start';
 const showStart=!['/','/start','/results','/calorie-calculator','/no-match'].includes(location.pathname);
 const hasJourney=Object.keys(draft.answers).length>0||!!draft.planId||!!draft.packageId;
 const reset=()=>{setDraft(fresh());setConfirmReset(false);navigate('/start');};
 return <><a href="#main" className="skip">{t.skip}</a><motion.header initial={{opacity:0,transform:'translate3d(0,-8px,0)'}} animate={{opacity:1,transform:'translate3d(0,0,0)'}} transition={{duration:motionTokens.nav,ease:motionTokens.ease}}>
  <Link className="brand" to="/" aria-label={t.home}><Mark/></Link>
  <nav aria-label={t.mainNav}><NavLink to="/about">{t.about}</NavLink><NavLink to="/faq">{t.faq}</NavLink><a href={contactUrl} target="_blank" rel="noreferrer">{t.contact}<ArrowUpRight size={14}/></a></nav>
  <div className="header-actions">{hasJourney&&<button className="text-button start-over" type="button" onClick={()=>setConfirmReset(true)}>{locale==='en'?'Start over':'ابدأ من جديد'}</button>}<button className="language" type="button" onClick={()=>setLocale(locale==='en'?'ar':'en')} aria-label={t.language}>{t.languageName}</button>{showStart&&<Link className="pill small" to={startPath}>{t.start}<Arrow/></Link>}</div>
 </motion.header>{confirmReset&&<div className="confirm-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setConfirmReset(false);}}><section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="reset-title"><h2 id="reset-title">{locale==='en'?'Start a new recommendation?':'تبدأ ترشيح جديد؟'}</h2><p>{locale==='en'?'This clears your answers, selected split, package and handbook.':'ده هيمسح إجاباتك والتقسيمة والباقة والكتاب المختار.'}</p><div><button className="text-button" type="button" onClick={()=>setConfirmReset(false)}>{locale==='en'?'Cancel':'إلغاء'}</button><button className="pill" type="button" onClick={reset}>{locale==='en'?'Start over':'ابدأ من جديد'}</button></div></section></div>}</>;
}
function MotionControl(){const {t,paused,setPaused}=useApp(),{pathname}=useLocation();if(['/calorie-calculator','/food-swapper','/start','/results'].includes(pathname))return null;return <button className="motion-control" onClick={()=>setPaused(!paused)} aria-label={paused?t.resume:t.pause} title={paused?t.resume:t.pause}>{paused?<Play size={14}/>:<Pause size={14}/>}<span>{paused?t.resume:t.pause}</span></button>;}
function Arrow(){const {locale}=useApp();return locale==='en'?<ArrowRight size={18}/>:<ArrowLeft size={18}/>;}
function Footer(){const {t}=useApp();return <footer><span>CHEAT CODE <span className="muted">/ {t.footer}</span></span><div><Link to="/privacy">{t.privacy}</Link><Link to="/terms">{t.terms}</Link></div></footer>;}
function Demo(){const {t}=useApp();return isDev?<p className="demo-note">{t.catalogPreviewNotice}</p>:null;}
function Home(){
 const {t,paused,draft,locale}=useApp();
 const complete=firstMissing(draft.answers)<0;
 const reducedMotion=useMotionReducedMotion();
 const group={hidden:{},visible:{transition:{staggerChildren:reducedMotion?0:motionTokens.stagger}}};
 const item={hidden:{opacity:0,transform:'translate3d(0,12px,0)'},visible:{opacity:1,transform:'translate3d(0,0,0)',transition:{duration:reducedMotion?0.12:motionTokens.hero,ease:motionTokens.ease}}};
 return <main id="main" tabIndex={-1} className="home"><Media name="home" paused={paused} className="portal"/><div className="portal-fade"/><motion.div className="home-copy" variants={group} initial="hidden" animate="visible"><motion.h1 variants={item}><bdi className="home-wordmark" dir="ltr">CHEAT<br/>CODE</bdi></motion.h1><motion.p className="tagline" variants={item}>{t.tagline}</motion.p><motion.p className="hero-brief" variants={item}>{t.brief}</motion.p><motion.div className="hero-actions" variants={item}><MotionLink to={complete?'/results':'/start'} className="pill">{t.start}<Arrow/></MotionLink><MotionLink to="/calorie-calculator" className="pill secondary">{t.calcStart}<Arrow/></MotionLink>{foodSwapEnabled&&<MotionLink to="/food-swapper" className="pill secondary food-swap-home-cta">{locale==='ar'?'بدايل الأكل':'Food Swapper'}<Arrow/></MotionLink>}</motion.div></motion.div><motion.div className="founder-strip" initial={{opacity:0,transform:'translate3d(0,8px,0)'}} animate={{opacity:1,transform:'translate3d(0,0,0)'}} transition={{delay:reducedMotion?0:motionTokens.hero+motionTokens.stagger*4,duration:reducedMotion?0.12:0.36,ease:motionTokens.ease}}><span className="founder-mark"><span>DR / SEKIRO</span></span><span className="founder-separator"/><span className="founder-mark"><span>C / HASSAN ALI</span></span></motion.div></main>;
}

function Quiz(){
 const {t,locale,draft,setDraft,paused}=useApp();
 const navigate=useNavigate();
 const active=activeQuestions(draft.answers);
 const step=Math.min(stepIndexFor(draft),active.length-1);
 const q=active[step];
 const title=useRef<HTMLHeadingElement>(null);
 const transitionLock=useRef(false);
 const enteringQuestion=useRef<string|null>(null);
 const transitionTimer=useRef<number|null>(null);
 const [direction,setDirection]=useState(1);
 const [isTransitioning,setIsTransitioning]=useState(false);
 const [error,setError]=useState('');
 const [confirmed,setConfirmed]=useState(false);
 const [confirmClear,setConfirmClear]=useState(false);
 const reducedMotion=useMotionReducedMotion();
 useEffect(()=>{const active=activeQuestions(draft.answers),byId=active.findIndex(q=>q.id===draft.stepId),target=byId>=0?byId:Math.min(stepIndexFor(draft),active.length-1),stepId=active[target]?.id??null;if(draft.step!==target||draft.stepId!==stepId)setDraft(d=>({...d,step:target,stepId}));},[draft.answers,draft.step,draft.stepId]);
 useEffect(()=>{setError('');setConfirmed(false);},[step]);
 useEffect(()=>()=>{if(transitionTimer.current!==null)window.clearTimeout(transitionTimer.current);},[]);
 const update=(key:string,value:string)=>{if(transitionLock.current)return;setError('');setConfirmed(false);const next=changeAnswer(draft,key,value);setDraft(next);const routeAnswer=['library','equipment','homeEquipment','trainingSchedule','scheduleMode','gymAvailableAllWeek','focusPair','legPlacement'].includes(key);if(routeAnswer&&routeIdsForPartialAnswers(next.answers).length===0)navigate('/no-match');};
 const finishPanel=(id:string)=>{
  if(enteringQuestion.current!==id)return;
  enteringQuestion.current=null;
  if(transitionTimer.current!==null)window.clearTimeout(transitionTimer.current);
  transitionTimer.current=null;
  transitionLock.current=false;
  setIsTransitioning(false);
  const activeTitle=title.current;
  requestAnimationFrame(()=>{if(activeTitle&&title.current===activeTitle)activeTitle.focus({preventScroll:true});});
 };
 const moveToStep=(target:number,dir:number)=>{
  if(transitionLock.current)return;
  const nextActive=activeQuestions(draft.answers);
  const nextQuestion=nextActive[target];
  if(!nextQuestion)return;
  transitionLock.current=true;
  enteringQuestion.current=nextQuestion.id;
  window.scrollTo({top:0,behavior:reducedMotion?'instant':'smooth'});
  setIsTransitioning(true);
  setDirection(dir);
  setDraft(d=>({...d,step:target,stepId:nextQuestion.id}));
  transitionTimer.current=window.setTimeout(()=>finishPanel(nextQuestion.id),motionTokens.transitionFallback*1000);
 };
 const next=(e:React.FormEvent)=>{
  e.preventDefault();
  if(transitionLock.current)return;
  const invalid=validate(q,draft.answers);
  if(invalid){setError(q.id==='postureConcern'&&draft.answers.postureConcern==='yes'?t.postureRequired:t[invalid]);return;}
  if(q.id==='ageYears'&&Number(normalizeNumber(draft.answers.ageYears))<18){navigate('/no-match');return;}
  if(q.type==='measurements'&&unusual(draft.answers)&&!confirmed){setError(t.unusual);return;}
  if(step===active.length-1)navigate('/results');
  else moveToStep(step+1,1);
 };
  const field=(key:string,label:string)=>{const numeric=['ageYears','heightCm','weightKg'].includes(key);return <motion.label className="input-label" key={key} variants={contentVariants}>{label}<input name={key} type="text" autoComplete={key==='name'?'given-name':'off'} inputMode={key==='ageYears'?'numeric':numeric?'decimal':'text'} maxLength={key==='name'?80:numeric?12:180} value={draft.answers[key]??''} aria-invalid={!!error} aria-describedby={error?'quiz-error':undefined} onChange={e=>update(key,numeric?normalizeNumber(e.target.value):e.target.value)}/></motion.label>;};
  const helperKeys:Record<string,keyof typeof dictionaries.en>={name:'nameHelp',library:'libraryHelp',ageYears:'ageHelp',measurements:'measurementsHelp',experienceBand:'experienceHelp',regularLast18Months:'regularHelp',dietConsistency:'dietHelp',goal:'goalHelp',trainingSchedule:'scheduleHelp',scheduleMode:'scheduleModeHelp',gymAvailableAllWeek:'scheduleModeHelp',sessionTimeCap:'sessionHelp',focusPair:'focusHelp',legPlacement:'legPlacementHelp',legAttitude:'legAttitudeHelp',equipment:'equipmentHelp',homeEquipment:'homeEquipmentHelp',postureConcern:'postureConcernHelp'};
  const helper=q.id==='scheduleMode'&&draft.answers.scheduleMode==='fixed'?t.fixedScheduleHelp:q.id==='scheduleMode'&&draft.answers.scheduleMode==='rolling'?t.rollingScheduleHelp:t[helperKeys[q.id]??'quizHint'];
 const total=active.length,done=completed(draft.answers),homeUnavailable=q.id==='homeEquipment'&&draft.answers.homeEquipment==='no';
 const sign=locale==='ar'?-1:1;
 const panelVariants={enter:({direction:dir,sign:rtlSign}: {direction:number;sign:number})=>({opacity:0,transform:reducedMotion?'translate3d(0,0,0)':`translate3d(${dir*rtlSign*14}px,8px,0)`}),center:{opacity:1,transform:'translate3d(0,0,0)',transition:{duration:reducedMotion?motionTokens.reduced:motionTokens.question,ease:motionTokens.ease,delayChildren:reducedMotion?0:.03,staggerChildren:reducedMotion?0:motionTokens.stagger}},exit:({direction:dir,sign:rtlSign}: {direction:number;sign:number})=>({opacity:0,transform:reducedMotion?'translate3d(0,0,0)':`translate3d(${-dir*rtlSign*12}px,-4px,0)`,transition:{duration:reducedMotion?motionTokens.reduced:motionTokens.questionExit,ease:motionTokens.ease}})};
 const contentVariants={enter:{opacity:0,transform:reducedMotion?'translate3d(0,0,0)':'translate3d(0,7px,0)'},center:{opacity:1,transform:'translate3d(0,0,0)',transition:{duration:reducedMotion?motionTokens.reduced:motionTokens.content,ease:motionTokens.ease}},exit:{opacity:0,transform:reducedMotion?'translate3d(0,0,0)':'translate3d(0,-3px,0)',transition:{duration:reducedMotion?motionTokens.reduced:motionTokens.questionExit,ease:motionTokens.ease}}};
 const clearAnswers=()=>{if(transitionTimer.current!==null)window.clearTimeout(transitionTimer.current);transitionTimer.current=null;enteringQuestion.current=null;transitionLock.current=false;setIsTransitioning(false);setConfirmClear(false);setDraft(fresh());};
 const artFor=(id:string)=>id==='homeEquipment'?'3':id==='gymAvailableAllWeek'?'8':questionnaireArt.get(id)??'1';
 const characterArt=artFor(q.id),nextCharacter=active[step+1]?artFor(active[step+1].id):'result';
 return <main id="main" tabIndex={-1} className="stage quiz-stage"><StageArtwork character={characterArt} nextCharacter={nextCharacter} reducedMotion={!!reducedMotion}/><section className="quiz-content">
  <div className="progress-meta"><span>{t.quizEyebrow}</span><span><bdi dir="ltr">{done} / {total}</bdi> {t.complete}</span></div>
  <div className="progress-track" role="progressbar" aria-label={t.complete} aria-valuenow={done} aria-valuemin={0} aria-valuemax={total}><motion.i initial={false} animate={{transform:`scaleX(${done/total})`}} style={{transformOrigin:locale==='ar'?'right center':'left center'}} transition={{duration:reducedMotion?motionTokens.reduced:motionTokens.progress,ease:motionTokens.ease}}/></div>
  <form onSubmit={next} noValidate><div className="question-panel-stack"><AnimatePresence mode="sync" custom={{direction,sign}}><motion.div className="question-panel" key={q.id} custom={{direction,sign}} variants={panelVariants} initial="enter" animate="center" exit="exit" onAnimationComplete={()=>finishPanel(q.id)}>
   <motion.p className="eyebrow" variants={contentVariants}><span>{t.question}</span> <bdi dir="ltr">{String(step+1).padStart(2,'0')} / {total}</bdi></motion.p>
   <motion.h1 ref={title} tabIndex={-1} variants={contentVariants}>{q[locale]}</motion.h1><motion.p className="helper" variants={contentVariants}>{helper}</motion.p>
    <fieldset className="question-fields" disabled={isTransitioning}><div className="answers">{q.type==='name'?field('name',t.name):q.type==='number'?field(q.id,t.age):q.type==='measurements'?<motion.div className="measurement-fields" variants={contentVariants}>{field('heightCm',t.height)}{field('weightKg',t.weight)}</motion.div>:<fieldset><legend className="sr-only">{q[locale]}</legend>{choicesFor(q,draft.answers).map((choice,i)=>{const selected=draft.answers[q.id]===choice.value;return <motion.label variants={contentVariants} whileTap={{transform:reducedMotion?'translate3d(0,0,0)':'scale(.99)'}} transition={{duration:motionTokens.selection,ease:motionTokens.ease}} className={`answer ${selected?'selected':''}`} key={choice.value}><input type="radio" name={q.id} value={choice.value} checked={selected} onChange={()=>update(q.id,choice.value)}/><span className="choice-number">{String(i+1).padStart(2,'0')}</span><span className="answer-copy"><span>{choice[locale]}</span>{choice.supportEn&&<small>{locale==='en'?choice.supportEn:choice.supportAr}</small>}</span><motion.span className="check" animate={{transform:reducedMotion||selected?'scale(1)':'scale(.94)',backgroundColor:selected?'var(--cc-accent)':'transparent',color:selected?'#111':'#777',borderColor:selected?'var(--cc-accent)':'#999'}} transition={{duration:motionTokens.selection,ease:motionTokens.ease}}>{selected?<Check size={16}/>:<ArrowUpRight size={16}/>}</motion.span></motion.label>})}</fieldset>}
     {q.id==='postureConcern'&&draft.answers.postureConcern==='yes'&&<fieldset className="posture-options" aria-describedby={error?'quiz-error':undefined}><legend>{t.postureInstruction}</legend><div className="posture-choice-grid">{postureChoices.map(choice=>{const selected=parsePostureIds(draft.answers.postureIds).includes(choice.value as PostureId);return <motion.label variants={contentVariants} whileTap={{transform:reducedMotion?'translate3d(0,0,0)':'scale(.99)'}} transition={{duration:motionTokens.selection,ease:motionTokens.ease}} className={`posture-choice ${selected?'selected':''}`} key={choice.value}><input type="checkbox" name="postureIds" value={choice.value} checked={selected} onChange={event=>{const current=parsePostureIds(draft.answers.postureIds);const ids=event.target.checked?[...current,choice.value as PostureId]:current.filter(id=>id!==choice.value);update('postureIds',serializePostureIds(ids));}}/><span className="posture-choice-label">{choice[locale]}</span><span className="posture-check" aria-hidden="true">{selected&&<Check size={15}/>}</span></motion.label>;})}</div></fieldset>}
    {q.type==='measurements'&&unusual(draft.answers)&&draft.answers.heightCm&&draft.answers.weightKg&&<label className="consent"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>{t.confirm}</label>}
   </div></fieldset></motion.div></AnimatePresence></div>
   <p className="error" id="quiz-error" role="alert">{error}</p>
   {homeUnavailable?<div className="home-equipment-block"><p>{t.homeEquipmentUnavailable}</p><button className="text-button" type="button" disabled={isTransitioning} onClick={()=>moveToStep(activeQuestions(draft.answers).findIndex(item=>item.id==='equipment'),-1)}>{t.changeEquipment}</button><a href={contactUrl} target="_blank" rel="noreferrer">{t.contact}<ArrowUpRight size={15}/></a></div>:<div className="quiz-actions questionnaire-actions"><button type="button" className="text-button back-action" disabled={isTransitioning} onClick={()=>step?moveToStep(step-1,-1):navigate('/')}>{locale==='en'?<ArrowLeft size={16}/>:<ArrowRight size={16}/>} {t.back}</button><button className="pill next-action" type="submit" disabled={isTransitioning}>{t.next}<Arrow/></button></div>}
  </form><button className="clear-button" type="button" disabled={isTransitioning} onClick={()=>setConfirmClear(true)}>{t.clear}</button>
 </section>{confirmClear&&<div className="confirm-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setConfirmClear(false);}}><section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="quiz-reset-title"><h2 id="quiz-reset-title">{locale==='en'?'Start a new recommendation?':'تبدأ ترشيح جديد؟'}</h2><p>{locale==='en'?'This clears your answers, selected split, package and handbook.':'ده هيمسح إجاباتك والتقسيمة والباقة والكتاب المختار.'}</p><div><button className="text-button" type="button" onClick={()=>setConfirmClear(false)}>{locale==='en'?'Cancel':'إلغاء'}</button><button className="pill" type="button" onClick={clearAnswers}>{locale==='en'?'Start over':'ابدأ من جديد'}</button></div></section></div>}</main>;
}

function Guard({children}:{children:React.ReactNode}){const {draft}=useApp();return firstMissing(draft.answers)>=0?<Navigate to="/start" replace/>:<>{children}</>;}
function NoMatch(){
 const {draft,setDraft,locale,t}=useApp();
 const navigate=useNavigate();
 const age=Number(normalizeNumber(draft.answers.ageYears??''));
 const homeMissing=draft.answers.equipment==='home'&&draft.answers.homeEquipment==='no';
 const gymUnavailable=draft.answers.equipment==='gym'&&draft.answers.gymAvailableAllWeek==='no';
 const title=age>0&&age<18?(locale==='en'?'A team member needs to review your age.':'فريقنا محتاج يراجع حالتك بسبب السن.'):homeMissing?(locale==='en'?'Both home equipment items are required.':'التمرين في البيت محتاج دامبل وريزيستنس باند.'):gymUnavailable?(locale==='en'?'Your gym schedule leaves no matching rolling plan.':'مواعيد الجيم الحالية مش مناسبة لأي برنامج متحرك.'):t.noMatch;
 const explanation=age>0&&age<18?(locale==='en'?'We’ll ask the team to review your suitability before recommending a plan.':'فريقنا هيراجع ملاءمة التمرين ليك قبل ما نرشح برنامج.'):homeMissing?(locale==='en'?'Every home option needs dumbbells and resistance bands for the intended results. Change your equipment answer or ask the team about alternatives.':'كل برامج البيت محتاجة دامبل وريزيستنس باند للنتيجة المطلوبة. غيّر إجابتك عن المعدات أو اسأل الفريق عن البدائل.'):gymUnavailable?(locale==='en'?'The available rolling plans need gym access throughout their training/rest cycle. Change the availability answer or choose a fixed weekly schedule.':'البرامج المتحركة المتاحة محتاجة توافر الجيم خلال دورة التمرين والراحة. غيّر إجابة التوافر أو اختار جدول أسبوعي ثابت.'):t.noMatchHelp;
 const target=age>0&&age<18?'ageYears':homeMissing?'homeEquipment':gymUnavailable?'gymAvailableAllWeek':'trainingSchedule';
 const edit=()=>{const index=activeQuestions(draft.answers).findIndex(q=>q.id===target);setDraft(d=>({...d,step:Math.max(0,index),stepId:target}));navigate('/start');};
 const message=makeConsultationDraft(draft.answers,locale);
 return <main id="main" tabIndex={-1} className="reading-page no-match-page"><p className="eyebrow">CHEAT CODE / {t.resultEyebrow}</p><h1>{title}</h1><p className="helper">{explanation}</p><section className="no-match-summary"><h2>{locale==='en'?'Your answers':'إجاباتك'}</h2><dl className="answer-summary">{activeQuestions(draft.answers).filter(q=>draft.answers[q.id]).map(q=><div key={q.id}><dt>{q[locale]}</dt><dd>{answerLabel(q,draft.answers,locale)}</dd></div>)}</dl></section><div className="quiz-actions"><button className="pill" type="button" onClick={edit}>{locale==='en'?'Change an answer':'غيّر إجابة'}<Arrow/></button><a className="text-button" href={whatsappUrl(message)} target="_blank" rel="noreferrer">{t.openContact}<ArrowUpRight size={15}/></a></div></main>;
}
function PlanSchedule({plan}:{plan:Plan}){
 const {t,locale}=useApp();
 const localized:Record<string,string>={Upper:'علوي',Lower:'سفلي',Anterior:'أمامي',Posterior:'خلفي',Torso:'الجذع',Limbs:'الأطراف','Full Body':'جسم كامل',Train:t.train,Rest:t.rest,Leg:'رجل',Push:'دفع',Pull:'سحب','Chest & Back':'صدر وظهر','Shoulders & Arms':'كتف ودراع'};
 const sequence=plan.schedule.sessionSequence;
 if(!sequence)return <details className="schedule-preview"><summary>{plan.schedule.mode==='rolling'?t.rollingCycle:t.preview}</summary><p className="small-text">{t.cycleUnresolved}</p></details>;
 return <details className="schedule-preview"><summary>{plan.schedule.mode==='rolling'?t.rollingCycle:t.preview}</summary><ol className="schedule">{sequence.map((session,i)=><li key={i}><span>{i+1}</span>{locale==='ar'?localized[session]??session:session}</li>)}</ol>{plan.schedule.cycleDays&&<p className="small-text">{t.cycleLength.replace('{days}',String(plan.schedule.cycleDays))}</p>}</details>;
}
function unresolvedCopy(field:string,t:typeof dictionaries.en){
 const f=field.toLowerCase();
 if(f.includes('duration'))return t.durationPending;
 if(f.includes('equipment'))return t.equipmentPending;
 if(f.includes('schedule')||f.includes('calendar')||f.includes('eod')||f.includes('feod'))return t.scheduleAliasPending;
 if(f.includes('level')||f.includes('experience'))return t.candidateLevelPending;
 if(f.includes('focus'))return t.focusMappingPending;
 if(f.includes('library'))return t.libraryPending;
 if(f.includes('sequence'))return t.sequencePending;
 if(f.includes('leg placement'))return t.legPlacementPending;
 if(f.includes('leg exposure'))return t.legExposurePending;
 if(f.includes('goal'))return t.goalTagsPending;
 if(f.includes('brand'))return t.candidateBrandPending;
 if(f.includes('authored')||f.includes('workout'))return t.notAuthored;
 return field;
}
function matchReasonCopy(reason:string,t:typeof dictionaries.en){
 const map:Record<string,string>={schedule:t.scheduleReason,level:t.levelReason,focus:t.focusReason,library:t.libraryReason,environment:t.environmentReason,'session-duration':t.durationPending,equipment:t.equipmentPending,'leg-placement':t.legPlacementReason,'leg-frequency':t.legFrequencyReason,'leg-adherence':t.legAdherenceReason,goal:t.goalReason};
 return map[reason]??reason;
}
function Results(){
 const {draft,t,locale,setDraft,paused}=useApp();
 const navigate=useNavigate();
 const reducedMotion=useMotionReducedMotion();
 const analysis=evaluateRecommendations(draft.answers,catalog);
 const plans=analysis.recommendations;
 const jumpTo=(id:string)=>{const step=activeQuestions(draft.answers).findIndex(q=>q.id===id);if(step>=0){setDraft(d=>({...d,step,stepId:id}));navigate('/start');}};
 const editAll=()=>{const id=activeQuestions(draft.answers)[0]?.id??null;setDraft(d=>({...d,step:0,stepId:id}));navigate('/start');};
 const exclusionLabels:Record<string,string>={environment:t.environment,route:t.schedule,level:t.level,focus:t.focus,library:t.libraryAvailability,duration:t.sessionDurationRule,equipment:t.equipmentRequirement,safety:t.safetyReview};
  const combination=[answerLabel(questions.find(q=>q.id==='library')!,draft.answers,locale),displayLevel(analysis.tier,locale),answerLabel(questions.find(q=>q.id==='trainingSchedule')!,draft.answers,locale),answerLabel(questions.find(q=>q.id==='scheduleMode')!,draft.answers,locale),answerLabel(questions.find(q=>q.id==='focusPair')!,draft.answers,locale),answerLabel(questions.find(q=>q.id==='equipment')!,draft.answers,locale),displayTimeVersion(draft.answers.sessionTimeCap==='59'?'time-efficient':'standard',locale)].join(' · ');
  const select=(p:(typeof plans)[number])=>{setDraft(d=>({...d,planId:p.id,planVersion:p.version,snapshot:null}));navigate('/pricing');};
 return <Guard><main id="main" tabIndex={-1} className="stage results-stage"><StageArtwork character="result" reducedMotion={!!reducedMotion}/><section className="results-content"><div className="results-heading"><div><p className="eyebrow">{t.resultEyebrow}</p><h1>{t.resultsTitle}</h1></div><button className="text-button" type="button" onClick={editAll}>{t.edit}</button></div>
    {analysis.status==='human-review'?<div className="empty-state"><h2>{t.human}</h2><p>{t.humanHelp}</p><button className="text-button" type="button" onClick={()=>jumpTo('ageYears')}>{t.edit}</button></div>:analysis.status==='home-equipment-unavailable'?<div className="empty-state equipment-blocked-state"><h2>{t.homeEquipmentUnavailable}</h2><button className="pill" type="button" onClick={()=>jumpTo('equipment')}>{t.changeEquipment}</button><a className="text-button" href={contactUrl} target="_blank" rel="noreferrer">{t.contact}<ArrowUpRight size={15}/></a></div>:analysis.status==='gym-availability-required'?<div className="empty-state"><h2>{t.gymConfirmationError}</h2><button className="pill" type="button" onClick={()=>jumpTo('gymAvailableAllWeek')}>{t.editSchedule}</button></div>:plans.length===0?<div className="empty-state"><h2>{t.uncoveredTitle}</h2><p>{analysis.status==='catalog-empty'?t.catalogEmptyHelp:t.uncoveredHelp}</p>{analysis.status==='uncovered'&&Object.entries(analysis.excludedByRule).some(([,count])=>count>0)&&<div className="result-rule-list"><strong>{t.excludedRulesTitle}</strong><ul>{Object.entries(analysis.excludedByRule).filter(([,count])=>count>0).map(([rule,count])=><li key={rule}><span>{exclusionLabels[rule]??rule}</span><bdi>{count}</bdi></li>)}</ul></div>}<div className="combination-summary"><strong>{t.combination}</strong><p>{combination}</p></div><div className="empty-actions"><button className="pill" type="button" onClick={editAll}>{t.edit}</button><button className="text-button" type="button" onClick={()=>jumpTo('trainingSchedule')}>{t.editSchedule}</button><button className="text-button" type="button" onClick={()=>jumpTo('focusPair')}>{t.editFocus}</button><button className="text-button" type="button" onClick={()=>jumpTo('equipment')}>{t.editEquipment}</button><a className="text-button" href={whatsappUrl(makeConsultationDraft(draft.answers,locale))} target="_blank" rel="noreferrer">{t.openContact}<ArrowUpRight size={15}/></a></div></div>:<div className="result-list">{plans.map((p,i)=><motion.article className="result-card result-card-selectable" key={p.id} data-plan-id={p.id} data-plan-version={p.version} initial={{opacity:0}} animate={{opacity:1}} transition={{duration:reducedMotion?0.12:0.28,delay:reducedMotion?0:i*motionTokens.stagger,ease:motionTokens.ease}}><div className="result-card-heading"><span className="result-number">{String(i+1).padStart(2,'0')}</span><div className="result-copy"><span className="result-brand">{displayBrand(p,locale)}</span><h2 className="result-split">{displaySplit(p,locale)}</h2></div></div><button className="pill result-buy" type="button" aria-label={`${t.buyNow}: ${displayBrand(p,locale)} — ${displaySplit(p,locale)}`} onClick={()=>select(p)}>{t.buyNow}<Arrow/></button></motion.article>)}</div>}
 <aside className="recommendation-help"><h2>{locale==='ar'?'محتار بين البرامج؟':'Need a hand choosing?'}</h2><p>{locale==='ar'?'لو محتار بينهم ابعتلنا وإحنا نقولك إيه أنسب حاجة ليك':'Send us your choices and we’ll help you find the right fit.'}</p><a className="pill secondary" href={whatsappUrl(makeConsultationDraft(draft.answers,locale,true))} target="_blank" rel="noreferrer">{t.contact}<Arrow/></a></aside></section></main></Guard>;
}

function useSelectedPlan(){const {draft}=useApp();return evaluateRecommendations(draft.answers,catalog).eligible.find(p=>p.id===draft.planId&&p.version===draft.planVersion);}function Pricing(){
 const {t,locale,draft,setDraft,paused}=useApp();
 const navigate=useNavigate();
 const plan=useSelectedPlan();
 const postureDetected=parsePostureIds(draft.answers.postureIds).length>0;
 const [pickerOpen,setPickerOpen]=useState(false);
 const pickerRef=useRef<HTMLFieldSetElement>(null);
 const reducedMotion=useMotionReducedMotion();
 useEffect(()=>{if(pickerOpen)requestAnimationFrame(()=>pickerRef.current?.querySelector<HTMLInputElement>('input')?.focus({preventScroll:true}));},[pickerOpen]);
 const choose=(packageId:PackageId)=>{
  if(!plan){navigate(firstMissing(draft.answers)>=0?'/start':'/results');return;}
  if(packageId==='Pro'){
    if(draft.books.length){setDraft(d=>({...d,packageId:'Pro',snapshot:selectionSnapshot(d,plan,'Pro',d.books)}));return;}
    setDraft(d=>({...d,packageId:'Pro',snapshot:null}));setPickerOpen(true);return;
  }
  setDraft(d=>({...d,packageId,snapshot:selectionSnapshot(d,plan,packageId,d.book)}));
 };
 const selectBook=(id:string)=>{if(!plan)return;setDraft(d=>{const books=d.books.includes(id)?d.books.filter(book=>book!==id):d.books.length<3?[...d.books,id]:d.books;return {...d,packageId:'Pro',books,book:books[0]??null,snapshot:books.length?selectionSnapshot(d,plan,'Pro',books):null};});};
 const appAccessBenefit=(months:number)=>t.appAccessDescription.replace('{months}',String(months));
 return <><main id="main" tabIndex={-1} className="pricing-page"><Media name="pricing" mode="boomerang" paused={paused} className="pricing-media"/><div className="pricing-watermark" aria-hidden="true">PRICING</div><section className="pricing-content">
  <div className="pricing-heading"><div><p className="eyebrow">CHEAT CODE / PRICING</p><h1>{t.pricingTitle}</h1></div>{postureDetected&&<p className="pricing-posture-prompt">{locale==='ar'?'\u0645\u0646 \u0625\u062c\u0627\u0628\u0627\u062a\u0643 \u0648\u0627\u0636\u062d \u0625\u0646 \u0639\u0646\u062f\u0643 \u0627\u0646\u062d\u0631\u0627\u0641 \u0642\u0648\u0627\u0645\u064a. \u0628\u0627\u0642\u0629 Pro \u0641\u064a\u0647\u0627 \u0625\u0631\u0634\u0627\u062f\u0627\u062a \u0648\u062a\u0645\u0627\u0631\u064a\u0646 \u0645\u0648\u062c\u0647\u0629 \u062a\u0646\u0627\u0633\u0628 \u062d\u0627\u0644\u062a\u0643':'Your answers include a posture concern. Pro adds guided instructions and exercises tailored to that concern.'}</p>}</div>
   <div className="split-summary compact">{plan?<><div><span className="summary-label">{t.selectedProgram}</span><strong><bdi>{displayBrand(plan,locale)}</bdi></strong><span className="split-summary-name">{displaySplit(plan,locale)}</span></div><Link to="/results">{t.changeSplit}<ArrowUpRight size={15}/></Link></>:<><span>{t.noSplit}</span><Link to={firstMissing(draft.answers)>=0?'/start':'/results'}>{t.changeSplit}<ArrowUpRight size={15}/></Link></>}</div>
  <div className="pricing-grid">{(Object.keys(packages) as PackageId[]).map((packageId,index)=>{
   const item=packages[packageId];
   return <motion.article className={'price-card '+(index===1?'featured ':'')+(packageId==='Pro'&&postureDetected?'posture-recommended':'')} key={packageId} initial={{opacity:0}} animate={{opacity:1}} transition={{duration:reducedMotion?0.12:0.34,delay:reducedMotion?0:index*motionTokens.stagger,ease:motionTokens.ease}}>
    <span className="package-index"><bdi dir="ltr">0{index+1}</bdi></span><h2><bdi dir="ltr">{packageId}</bdi></h2><p className="package-copy">{t[packageId==='Plus'?'plusCopy':packageId==='Pro'?'proCopy':'maxCopy']}</p>
    <p className="price"><bdi dir="ltr">{item.price}</bdi><span>{t.egp}</span><del className="price-original" dir="ltr">{item.price*2} {t.egp}</del></p>
    <p className="app-access-description">{appAccessBenefit(item.months)}</p>
    {packageId==='Pro'&&postureDetected&&<aside className="posture-plan-note" role="status">{locale==='ar'?'\u0628\u0645\u0627 \u0625\u0646\u0643 \u0627\u062e\u062a\u0631\u062a \u0627\u0646\u062d\u0631\u0627\u0641 \u0642\u0648\u0627\u0645\u064a\u060c \u0628\u0627\u0642\u0629 Pro \u0634\u0627\u0645\u0644\u0629 \u0625\u0631\u0634\u0627\u062f\u0627\u062a \u0648\u062a\u0645\u0627\u0631\u064a\u0646 \u0645\u0648\u062c\u0647\u0629 \u0644\u0644\u062a\u0639\u0627\u0645\u0644 \u0645\u0639 \u0627\u0644\u0645\u0634\u0643\u0644\u0629 \u0627\u0644\u0644\u064a \u0627\u062e\u062a\u0631\u062a\u0647\u0627':'Since you selected a posture concern, Pro includes guided instructions and exercises focused on the concern you chose.'}</aside>}<ul className="package-features"><li><span className="feature-check"><Check size={13}/></span>{t.workout}</li>{item.customNutrition&&<li><span className="feature-check"><Check size={13}/></span>{t.nutrition}</li>}</ul>
    <section className="package-guide-book"><span className="feature-check"><Check size={13}/></span><span><strong>{locale==='ar'?'GUIDE BOOK':'GUIDE BOOK'}</strong><small>{locale==='ar'?'\u062f\u0644\u064a\u0644 \u0639\u0645\u0644\u064a \u0644\u0623\u0647\u0645 \u0645\u0628\u0627\u062f\u0626 \u0627\u0644\u062a\u062f\u0631\u064a\u0628 \u0648\u0648\u0638\u0627\u0626\u0641 \u0627\u0644\u0639\u0636\u0644\u0627\u062a \u0648\u0627\u0644\u062a\u063a\u0630\u064a\u0629':'A practical guide to training principles, muscle functions, and nutrition.'}</small></span></section>
    {item.bookPolicy==='one'&&<section className="pro-book-picker"><button className="book-picker-trigger" type="button" aria-expanded={pickerOpen} aria-controls="pro-book-options" onClick={()=>setPickerOpen(value=>!value)}><span><strong>{locale==='ar'?'\u0627\u062e\u062a\u0627\u0631 \u0644\u062d\u062f \u0663 \u0643\u062a\u0628':'Choose up to 3 handbooks'}</strong><small>{draft.books.length?draft.books.map(id=>bookTitles[locale][id]).join(' / '):(locale==='ar'?'\u0627\u062e\u062a\u0627\u0631 \u0643\u062a\u0627\u0628 \u0648\u0627\u062d\u062f \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644':'Choose at least one handbook')}</small></span><ChevronDown className={pickerOpen?'is-open':''} size={19} aria-hidden="true"/></button><motion.div className="book-picker-panel" id="pro-book-options" initial={false} animate={{height:pickerOpen?'auto':0,opacity:pickerOpen?1:0}} transition={{duration:reducedMotion?0.1:0.26,ease:motionTokens.ease}} aria-hidden={!pickerOpen} inert={!pickerOpen}><fieldset ref={pickerRef} aria-label={t.selectHandbook}>{bookIds.map((id,index)=>{const selected=draft.books.includes(id);return <label className={'book-option '+(selected?'selected':'')} key={id}><input type="checkbox" name="pro-handbook" value={id} checked={selected} disabled={!selected&&draft.books.length>=3} onChange={()=>selectBook(id)}/><span className="book-cover"><span>CHEAT<br/>CODE</span><b>{String(index+1).padStart(2,'0')}</b></span><span className="book-option-copy"><strong>{bookTitles[locale][id]}</strong><small>{bookDescriptions[locale][id]}</small></span><Check className={selected?'':'invisible'} size={19}/></label>;})}</fieldset></motion.div></section>}
    {item.bookPolicy==='all'&&<section className="package-books"><h3>{t.includedHandbooks}</h3><ul>{bookIds.map(id=><li key={id}><span className="feature-check"><Check size={13}/></span><span><strong>{bookTitles[locale][id]}</strong><small>{bookDescriptions[locale][id]}</small></span></li>)}</ul></section>}
    {(packageId==='Max'||(packageId==='Pro'&&draft.books.includes('posture')))&&<label className="posture-guide-picker">{locale==='ar'?'اختار الانحراف القوامي للكتاب':'Choose the posture guide'}<select value={draft.answers.postureGuide??parsePostureIds(draft.answers.postureIds)[0]??'rounded-shoulders'} onChange={e=>setDraft(d=>({...d,answers:{...d.answers,postureGuide:e.target.value}}))}>{postureChoices.map(option=><option key={option.value} value={option.value}>{option[locale]}</option>)}</select></label>}
    {plan&&(packageId!=='Pro'||draft.books.length>0)?<a className="pill pricing-action" href={whatsappUrl(makeDraft(draft.answers,plan,packageId,draft.books,locale,draft.reference))} target="_blank" rel="noreferrer" onClick={()=>choose(packageId)}>{t.choose}<Arrow/></a>:<button className="pill pricing-action" type="button" onClick={()=>choose(packageId)}>{packageId==='Pro'?t.selectHandbook:t.choose}<Arrow/></button>}
   </motion.article>;
  })}</div><p className="pricing-policy">{t.baseline}</p>
 </section></main><Footer/></>;
}
function About(){
 const {t,draft}=useApp(),complete=firstMissing(draft.answers)<0;
 const blocks=[[t.aboutProject,t.aboutProjectBody],[t.sekTitle,t.sekBody],[t.hasTitle,t.hasBody]];
 return <><main id="main" tabIndex={-1} className="about-refined"><section className="about-static-hero"><img src="/media/dna-refined.webp" alt="" width="1536" height="1024" fetchPriority="high"/><h1>{t.aboutTitle} <span>{t.aboutAccent}</span></h1></section><div className="reading-page founder-copy">{blocks.map(([heading,body],i)=><section key={i}><h2>{heading}</h2>{i===0&&<p className="about-tagline">{t.aboutTagline}</p>}{body.split('\n\n').map((paragraph,index)=><p key={index}>{paragraph}</p>)}</section>)}{!complete&&<Link className="pill" to="/start">{t.start}<Arrow/></Link>}</div></main><Footer/></>;
}
function FAQ(){
 const {t,locale,draft}=useApp();
 const complete=firstMissing(draft.answers)<0;
 const reducedMotion=useMotionReducedMotion();
 const [openRows,setOpenRows]=useState<Set<number>>(()=>new Set(faqs[locale].map((_,index)=>index)));
 const toggleRow=(index:number)=>setOpenRows(current=>{const next=new Set(current);if(next.has(index))next.delete(index);else next.add(index);return next;});
 return <><main id="main" tabIndex={-1} className="faq-page"><p className="eyebrow">{t.faqEyebrow}</p><h1>{t.faqTitle}</h1><div className="faq-list">{faqs[locale].map(([question,paragraphs],index)=>{const isOpen=openRows.has(index);return <article className="faq-row" key={index}><span className="faq-number">{String(index+1).padStart(2,'0')}</span><div><h2><button className="faq-trigger" type="button" aria-expanded={isOpen} aria-controls={`faq-answer-${index}`} onClick={()=>toggleRow(index)}>{question}<motion.span className="faq-chevron" aria-hidden="true" animate={{transform:`rotate(${isOpen?180:0}deg)`}} transition={{duration:reducedMotion?0.1:0.22,ease:motionTokens.ease}}><ChevronDown size={20}/></motion.span></button></h2><motion.div className="faq-answer" id={`faq-answer-${index}`} initial={false} animate={{height:isOpen?'auto':0,opacity:isOpen?1:0}} transition={{duration:reducedMotion?0.1:0.24,ease:motionTokens.ease}} aria-hidden={!isOpen} inert={!isOpen}><div className="faq-answer-inner">{paragraphs.map((paragraph,paragraphIndex)=><p key={paragraphIndex}>{paragraph}</p>)}{index===11&&<a className="faq-contact-link" href={contactUrl} target="_blank" rel="noreferrer">{t.openContact}<ArrowUpRight size={15}/></a>}</div></motion.div></div></article>;})}</div>{!complete&&<Link className="pill" to="/start">{t.start}<Arrow/></Link>}</main><Footer/></>;
}

function Policy({terms=false}:{terms?:boolean}){const {t}=useApp();return <><main id="main" tabIndex={-1} className="reading-page policy"><p className="eyebrow">CHEAT CODE</p><h1>{terms?t.terms:t.privacy}</h1><p>{terms?t.termsBody:t.privacyBody}</p></main><Footer/></>;}
function NotFound(){const {t}=useApp();return <main id="main" tabIndex={-1} className="reading-page"><h1>{t.notFound}</h1><Link to="/">{t.returnHome}</Link></main>;}
createRoot(document.getElementById('root')!).render(<React.StrictMode><BrowserRouter><App/></BrowserRouter></React.StrictMode>);
