// SPDX-License-Identifier: MPL-2.0
import {colors, cues, duration, paintScene} from './intro-scene.js?v=4';

let active=false;

// Skip, Escape and completion all hand off to the same player. There is no
// second video clock and no storage, remote media or sensor access here.
export async function playIntro({ski=false,id='tide',logo='assets/slopetape-logo-dark.png',start}){
 if(active)return;
 active=true;
 const modal=document.createElement('dialog');
 modal.className='watchIntro';
 modal.setAttribute('aria-label','How the three watches fit');
 modal.innerHTML=`
  <canvas aria-hidden="true"></canvas>
  <div class="introHead"><img alt="SlopeTape">
   <div><button type="button" class="introPause">Pause</button>
    <button type="button" autofocus class="introSkip">Skip intro</button></div>
  </div>
  <div class="introTitle" aria-hidden="true"><span></span><strong></strong></div>
  <p>A watch flies to the rider’s wrist. The rider swats it down to the boot. Two watches on the boots track each leg. An optional third watch on the chest tracks the upper body.</p>
  <div class="introTime" aria-hidden="true"></div>`;
 const find=key=>modal.querySelector(key);
 find('img').src=logo;
 const canvas=find('canvas'),c=canvas.getContext('2d',{alpha:false});
 const title=find('.introTitle'),bar=find('.introTime'),pause=find('.introPause');
 const captions=[
  ['SlopeTape  /  Setup','Two boots. One rider.'],
  ['01  /  First try','On the wrist?'],
  ['01  /  Boot',ski?'Left ski':'Front foot'],
  ['02  /  Boot',ski?'Right ski':'Rear foot'],
  ['03  /  Optional','Chest'],
  ['Mountain replay',ski?'Skis':'Snowboard']
 ];
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const events=new AbortController(),options={signal:events.signal};
 let budget=2200000,slowFrames=0;
 let animation,seconds=0,stamp,paused=false,stage=-1,started=false;
 const handoff=()=>{if(!started){started=true;start()}};
 try {
  if(!c||!modal.showModal)return handoff();
  document.body.append(modal);
  modal.showModal();
  await new Promise(resolve=>{
   function draw(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(budget/(w*h)));
    const width=Math.round(w*dpr),height=Math.round(h*dpr);
    if(canvas.width!==width||canvas.height!==height){
     canvas.width=width;canvas.height=height;
     c.setTransform(width/w,0,0,height/h,0,0);
    }
    paintScene(c,w,h,seconds,ski,id);
    let next=0;
    while(next+1<cues.length&&seconds>=cues[next+1])next++;
    // Slide in, overshoot, settle. The photographic cut and its caption
    // both use elapsed scene time so pause and resume freeze the lettering.
    const slide=Math.min(1,(seconds-cues[next])/.29);
    const offset=-116*(1-slide)**3+7*Math.sin(slide*Math.PI);
    title.hidden=seconds>=3&&seconds<3.67;
    title.style.setProperty('--offset',offset+'%');
    if(stage!==next){
     stage=next;
     title.firstElementChild.textContent=captions[stage][0];
     title.lastElementChild.textContent=captions[stage][1];
     title.style.setProperty('--tone',stage===1?'#ffbd50':colors[stage-2]||'#24f7d8');
    }
    bar.style.transform='scaleX('+seconds/duration+')';
    if(seconds>duration-.37){
     handoff();
     modal.style.opacity=Math.max(0,(duration-seconds)/.37);
    }
   }
   function tick(now){
    if(paused||document.hidden)return;
    // Wall time keeps the cut in sync even on a busy GPU. Reduce the
    // drawing buffer, not the CSS size or the text, after repeated slow frames.
    if(stamp!=null){
     const dt=Math.max(0,now-stamp);
     seconds=Math.min(duration,seconds+dt/1000);
     slowFrames=dt>55?slowFrames+1:0;
     if(slowFrames>=3){
      budget=Math.max(720000,Math.min(budget,canvas.width*canvas.height)*.5);
      slowFrames=0;
     }
    }
    const opening=stamp==null;
    stamp=now;
    try{draw()}catch(error){console.warn('Opening animation unavailable',error);return resolve()}
    // Exclude the one-time landscape generation from the animation clock.
    if(opening)stamp=performance.now();
    if(seconds>=duration)resolve();
    else animation=requestAnimationFrame(tick);
   }
   function schedule(){
    cancelAnimationFrame(animation);
    stamp=null;
    if(!paused&&!document.hidden)animation=requestAnimationFrame(tick);
   }
   pause.onclick=()=>{
    paused=!paused;
    pause.textContent=paused?'Resume':'Pause';
    schedule();
   };
   find('.introSkip').onclick=()=>resolve();
   modal.oncancel=e=>{e.preventDefault();resolve()};
   modal.onclose=()=>resolve();
   modal.onkeydown=e=>e.stopPropagation();
   document.addEventListener('visibilitychange',schedule,options);
   window.addEventListener('resize',()=>{if(paused)draw()},options);
   window.addEventListener('pagehide',resolve,options);
   motion.addEventListener('change',resolve,options);
   schedule();
  });
 }finally{
  cancelAnimationFrame(animation);
  events.abort();
  if(modal.open)modal.close();
  modal.remove();
  active=false;
  handoff();
 }
}
