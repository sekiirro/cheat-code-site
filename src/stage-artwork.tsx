import {useEffect} from 'react';
import {AnimatePresence,motion} from 'motion/react';
import {motionTokens} from './motion-tokens';

type StageArtworkProps={character:string;nextCharacter?:string;className?:string;reducedMotion?:boolean};

export function StageArtwork({character,nextCharacter,className='',reducedMotion=false}:StageArtworkProps){
 useEffect(()=>{
  if(!nextCharacter||nextCharacter===character)return;
  const preload=new Image();
  preload.fetchPriority='low';
  preload.decoding='async';
  preload.src=`/media/questionnaire/${nextCharacter}.png`;
  void preload.decode().catch(()=>{});
 },[character,nextCharacter]);

 return <div className={`stage-artwork ${className}`} data-character={character} aria-hidden="true">
  <img className="stage-background" src="/media/questionnaire/background.png" alt=""/>
  <div className="stage-character-frame">
   <AnimatePresence mode="sync">
    <motion.img
     key={character}
     className="stage-character"
     src={`/media/questionnaire/${character}.png`}
     alt=""
     draggable={false}
     initial={{opacity:0,transform:`translate3d(0,${reducedMotion?0:10}px,0) scale(${reducedMotion?1:.985})`}}
     animate={{opacity:1,transform:'translate3d(0,0,0) scale(1)'}}
     exit={{opacity:0,transform:`translate3d(0,${reducedMotion?0:-4}px,0) scale(.995)`}}
     transition={{duration:reducedMotion?motionTokens.reduced:motionTokens.character,ease:motionTokens.ease}}
    />
   </AnimatePresence>
  </div>
 </div>;
}
