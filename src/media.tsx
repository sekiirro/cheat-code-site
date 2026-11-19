import { useEffect,useRef,useState,type RefObject } from 'react';
type Mode='loop'|'once'|'boomerang'|'scrub';
export function Media({name,mode='loop',paused=false,className='',progress=0,scrubRef}:{name:string;mode?:Mode;paused?:boolean;className?:string;progress?:number;scrubRef?:RefObject<((progress:number)=>void)|null>}){
 const ref=useRef<HTMLVideoElement>(null),seen=useRef(false),initialName=useRef(name),targetProgress=useRef(progress),pausedRef=useRef(paused),control=useRef<(()=>void)|null>(null);
 pausedRef.current=paused;
 const [failed,setFailed]=useState(false);
 targetProgress.current=progress;
 useEffect(()=>{
  const v=ref.current;if(!v)return;
  let raf=0,alive=true,reverse=false,target=0,last:number|null=null,pending=false,finishing=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const stopped=()=>pausedRef.current||document.hidden||reduced.matches;
  const play=()=>{if(alive&&!stopped())void v.play().catch(error=>{if(alive&&!(error instanceof DOMException&&error.name==='AbortError'))setFailed(true);});};
  const seek=()=>{if(!alive||!Number.isFinite(v.duration))return;if(v.seeking){pending=true;return;}pending=false;v.currentTime=Math.max(0,Math.min(v.duration-.025,target));};
  const frame=(ts:number)=>{
   raf=0;if(!alive||stopped()){last=null;return;}
   if(!reverse)return;
   const dt=last===null?0:Math.min((ts-last)/1000,.1);last=ts;target=Math.max(0,target-dt);seek();
   if(target<=0){finishing=true;if(!v.seeking)finish();return;}raf=requestAnimationFrame(frame);
  };
  const finish=()=>{finishing=false;reverse=false;last=null;v.currentTime=0;play();};
  const sought=()=>{if(finishing){if(v.currentTime>.05){target=0;seek();}else finish();}else if(pending&&(reverse||mode==='scrub'))seek();};
  const ended=()=>{if(mode==='boomerang'){reverse=true;target=v.duration;last=null;if(!raf&&!stopped())raf=requestAnimationFrame(frame);}else if(mode==='once'){seen.current=true;v.pause();}};
  const ready=()=>{
   if(mode==='scrub'){v.pause();target=targetProgress.current*Math.max(0,v.duration-.05);seek();}
   else if(mode==='once'&&(seen.current||initialName.current!==name||reduced.matches)){target=v.duration-.05;seek();seen.current=true;}
   else play();
  };
  const visibility=()=>{cancelAnimationFrame(raf);raf=0;last=null;if(stopped())v.pause();else if(mode==='scrub')ready();else if(reverse)raf=requestAnimationFrame(frame);else if(mode!=='once'||v.currentTime<v.duration-.1)play();};
  control.current=visibility;
  if(scrubRef)scrubRef.current=(fraction:number)=>{targetProgress.current=fraction;target=fraction*Math.max(0,v.duration-.05);if(!stopped()&&Number.isFinite(target)&&Math.abs(v.currentTime-target)>.04)seek();};
  v.addEventListener('loadedmetadata',ready);v.addEventListener('ended',ended);v.addEventListener('seeked',sought);document.addEventListener('visibilitychange',visibility);reduced.addEventListener('change',visibility);
  if(!v.currentSrc.endsWith(`/media/${name}.mp4`))v.load();
  if(v.readyState>=1)ready();
  return()=>{alive=false;control.current=null;if(scrubRef)scrubRef.current=null;v.pause();cancelAnimationFrame(raf);v.removeEventListener('loadedmetadata',ready);v.removeEventListener('ended',ended);v.removeEventListener('seeked',sought);document.removeEventListener('visibilitychange',visibility);reduced.removeEventListener('change',visibility);};
 },[name,mode]);
 useEffect(()=>{control.current?.();},[paused]);
 useEffect(()=>{setFailed(false);},[name]);
 return <div className={`media ${className}`} aria-hidden="true"><img className="media-poster" src={`/media/${name}.jpg`} alt=""/>{!failed&&<video key={name} ref={ref} poster={`/media/${name}.jpg`} muted playsInline loop={mode==='loop'} preload="metadata" onError={()=>setFailed(true)}><source src={`/media/${name}.mp4`} type="video/mp4"/></video>}</div>;
}
export function useReducedMotion(){const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);useEffect(()=>{const m=matchMedia('(prefers-reduced-motion: reduce)'),fn=()=>setReduced(m.matches);m.addEventListener('change',fn);return()=>m.removeEventListener('change',fn);},[]);return reduced;}
