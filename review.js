"use strict";
(()=>{
 const {track,turns}=window.turnReview;
 const el=id=>document.getElementById(id);
 const buttons=[...document.querySelectorAll('.turns button')];
 const teal='#00d6bd', pink='#ff36ac', snow='#f4f7ff', muted='#b9c9de';
 let turn,peak,peakTime,t,frame;
 function chart(id){
   const c=el(id),w=c.clientWidth,h=c.clientHeight,d=Math.min(devicePixelRatio||1,3);
   c.width=Math.round(w*d);c.height=Math.round(h*d);
   const g=c.getContext('2d');g.scale(d,d);g.lineJoin=g.lineCap='round';
   function path(points,color,width){
     g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
     g.strokeStyle=color;g.lineWidth=width;g.stroke();
   }
   function dot([x,y],size,color){g.fillStyle=color;g.beginPath();g.arc(x,y,size,0,Math.PI*2);g.fill()}
   function label(text,x,y,align='left'){g.font='13px system-ui';g.fillStyle=muted;g.textAlign=align;g.fillText(text,x,y)}
   return {g,w,h,path,dot,label};
 }
 const pair=[turns[0],turns[2]];
 const phases=pair.map(q=>q.yaw.map(Math.abs).indexOf(Math.max(...q.yaw.map(Math.abs)))/q.yaw.length);
 let phase=phases[0],comparison=false;
 // Local coordinates in metres. Align each entry segment with the positive x axis.
 function position(s){
   const i=track.findIndex(p=>p[0]>=s),p=track[i-1],q=track[i];
   return p.slice(1).map((v,k)=>v+(q[k+1]-v)*(s-p[0])/(q[0]-p[0]));
 }
 const tracks=pair.map(q=>{
   const start=position(q.start),next=track.find(p=>p[0]>q.start);
   const dx=next[1]-start[0],dy=next[2]-start[1],length=Math.hypot(dx,dy);
   const local=s=>{
     const [a,b]=position(s),u=a-start[0],v=b-start[1];
     return [(u*dx+v*dy)/length,(dx*v-dy*u)/length];
   };
   const end=q.start+q.duration;
   const fixes=track.filter(p=>p[0]>q.start&&p[0]<end).map(p=>local(p[0]));
   return {fixes,line:[[0,0],...fixes,local(end)],at:f=>local(q.start+f*q.duration)};
 });
 function drawMap(){
   const a=chart('paths'),all=tracks.flatMap(r=>r.line);
   const maxX=Math.max(...all.map(p=>p[0])),maxY=Math.max(...all.map(p=>p[1]));
   const minY=Math.min(...all.map(p=>p[1]));
   const scale=Math.min((a.w-54)/maxX,(a.h-82)/(maxY-minY));
   const left=(a.w-maxX*scale)/2,base=(a.h+(maxY+minY)*scale)/2;
   const point=([x,y])=>[left+x*scale,base-y*scale];
   for(let m=0;m<=maxX;m+=5)a.path([point([m,minY]),point([m,maxY])],'#263653',1);
   for(let m=Math.ceil(minY/5)*5;m<=maxY;m+=5)a.path([point([0,m]),point([maxX,m])],'#263653',1);
   a.label('Start',left,base+22,'center');
   a.path([[a.w-16-scale*5,a.h-12],[a.w-16,a.h-12]],muted,2);
   a.label('5 m',a.w-22-scale*5,a.h-8,'right');
   tracks.forEach((r,j)=>{
     const color=j?pink:teal;
     a.g.setLineDash(j?[7,6]:[]);
     a.path(r.line.map(point),color,3.5);a.g.setLineDash([]);
     r.fixes.forEach(p=>a.dot(point(p),3,snow));
     const [x,y]=point(r.at(phases[j]));
     a.path([[x,y-9],[x+9,y],[x,y+9],[x-9,y],[x,y-9]],color,3);
     a.label(pair[j].n+' peak',x,j?y-30:y-22,j?'right':'center');
     const cursor=point(r.at(phase));
     a.dot(cursor,6,snow);a.dot(cursor,4,color);
   });
 }
 const examples = [...document.querySelectorAll('[data-peak]')];
 const details = document.querySelector('.turn-details');
 function compare(){
   examples.forEach((button,j)=>{
     button.style.setProperty('--point',100*phases[j]+'%');
     button.setAttribute('aria-pressed',String(Math.abs(phase-phases[j])<.001));
   });
   el('rider-finding').textContent = Math.abs(phase-phases[0])<.001 ?
     'Turn 53 · There were still 3.60 seconds left after the front boot turned fastest.' :
     Math.abs(phase-phases[1])<.001 ?
     'Turn 55 · Just 0.68 seconds remained after the front boot turned fastest. That’s almost three seconds less than in turn 53.' :
     phase<phases[0] ? 'Both turns are still building towards their fastest rotation.' :
     phase<phases[1] ? 'The front boot has already reached its fastest rotation in turn 53. In 55, that moment is still to come.' :
     'Both peaks have passed. How much time would you want to set up your next turn?';
   if(!details.open)return;
   drawMap();
   const b=chart('both'),x=f=>34+(b.w-56)*f,y=v=>b.h-32-(b.h-66)*v/60;
   for(const v of [0,20,40,60]){
     b.path([[x(0),y(v)],[x(1),y(v)]],'#41516d',1);
     b.label(v,24,y(v)+4,'right');
   }
   for(const f of [0,.25,.5,.75,1]) b.label(f*100+'%',x(f),b.h-8,'center');
   b.path([[x(phase),27],[x(phase),y(0)]],snow,1.5);
   const readings=pair.map((q,j)=>{
     const vals=q.yaw.map(Math.abs),color=j?pink:teal,n=vals.length;
     b.g.setLineDash(j?[7,6]:[]);
     b.path(vals.map((v,i)=>[x(i/n),y(v)]),color,3);
     b.g.setLineDash([]);
     const top=Math.max(...vals),px=x(phases[j]);
     b.dot([px,y(top)],5,color);
     b.label(q.n+' · '+Math.round(phases[j]*100)+'%',px,y(top)-12,'center');
     const pos=phase*n,i=Math.floor(pos),value=vals[i];
     if(value===undefined)return q.n+' · End of turn';
     const v=value+((vals[i+1]??value)-value)*(pos-i);
     b.dot([x(phase),y(v)],7,snow);b.dot([x(phase),y(v)],4,color);
     return q.n+' · '+(phase*q.duration).toFixed(2)+' s · '+v.toFixed(1)+'°/s';
   });
   el('reading').textContent=readings.join('     /     ');
   el('percent').textContent=(phase*100).toFixed(1)+'%';
   el('phaseSeek').value=phase*100;
 }
 el('phaseSeek').oninput=e=>{phase=+e.target.value/100;compare()};
 ['firstPeak','lastPeak'].forEach((id,j)=>el(id).onclick=()=>{phase=phases[j];compare()});
 function draw(){
   if(comparison)return compare();
   const a=chart('route'),b=chart('rate');
   const scale=Math.min((a.w-24)/track.at(-1)[2],(a.h-24)/14.2);
   const point=([time,x,y])=>[a.w/2+(y-track.at(-1)[2]/2)*scale,a.h/2+(1.55-x)*scale];
   function at(s){
     const i=track.findIndex(p=>p[0]>=s),p=track[i-1],q=track[i];
     return point(p.map((v,k)=>v+(q[k]-v)*(s-p[0])/(q[0]-p[0])));
   }
   const start=turn.start,end=start+turn.duration;
   a.path(track.map(point),'#607391',4);
   a.path([at(start),...track.filter(p=>p[0]>start&&p[0]<end).map(point),at(end)],teal,6);
   track.forEach(p=>a.dot(point(p),3,snow));
   const marker=at(start+t);
   a.dot(marker,9,snow);a.dot(marker,6,pink);
   const x=s=>34+(b.w-47)*s/turn.duration,y=v=>b.h-27-v*(b.h-42)/60;
   for(const v of [0,20,40,60]){
     b.path([[34,y(v)],[b.w-13,y(v)]],'#41516d',1);
     b.label(v,25,y(v)+4,'right');
   }
   for(const s of [0,turn.duration/2,turn.duration]) b.label(s.toFixed(2)+' s',x(s),b.h-6,s===0?'left':s===turn.duration?'right':'center');
   b.path(turn.yaw.map((v,i)=>[x(i/25),y(Math.abs(v))]),teal,3);
   b.dot([x(peakTime),y(peak)],5,snow);
   b.path([[x(t),7],[x(t),y(0)]],pink,2);
   b.dot([x(t),y(Math.abs(turn.yaw[Math.min(turn.yaw.length-1,Math.round(t*25))]))],5,pink);
   el('time').textContent=t.toFixed(2)+' s';
   el('seek').value=t;
 }
 function stop(){cancelAnimationFrame(frame);frame=null;el('play').textContent=t>=turn.duration?'Replay':'Play'}
 function select(i){
   comparison=i===0;
   el('overlay').hidden=!comparison;
   el('single').hidden=comparison;
   buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
   if(comparison){cancelAnimationFrame(frame);frame=null;compare();return}
   turn=turns[i-1];peak=Math.max(...turn.yaw.map(Math.abs));peakTime=turn.yaw.map(Math.abs).indexOf(peak)/25;
   t=peakTime;stop();el('play').textContent='Replay';
   el('focus').textContent='Turn '+turn.n+' · '+turn.side;
   el('duration').textContent=turn.duration.toFixed(2)+' s';
   el('peak').textContent=peak.toFixed(1)+'°/s';
   el('phase').textContent=peakTime.toFixed(2)+' s';
   const pct=Math.round(100*t/turn.duration);
   el('finding').textContent='Rotation peaked '+pct+'% of the way through. This turn lasted '+(turn.duration-turn.median).toFixed(2)+' s longer than the median '+turn.side+' turn in this session ('+turn.median.toFixed(2)+' s).';
   el('rate').setAttribute('aria-label','Turn '+turn.n+' boot rotation peaked at '+peak+' degrees per second after '+t+' seconds.');
   el('seek').max=turn.duration;draw();
 }
 buttons.forEach((b,i)=>b.onclick=()=>select(i));
 el('jump').onclick=()=>{t=peakTime;stop();draw()};
 el('seek').oninput=e=>{t=+e.target.value;stop();draw()};
 el('play').onclick=()=>{
   if(frame){stop();return}
   if(el('play').textContent==='Replay')t=0;
   const origin=performance.now()-t*1000;
   el('play').textContent='Pause';
   function tick(now){
     t=Math.max(0,Math.min(turn.duration,(now-origin)/1000));draw();
     if(t>=turn.duration)stop();else frame=requestAnimationFrame(tick);
   }
   frame=requestAnimationFrame(tick);
 };
 examples.forEach((button,j)=>button.addEventListener('click',()=>{
   phase=phases[j];select(0);
 }));
 details.addEventListener('toggle',()=>{
   if(details.open)draw();
   else if(frame)stop();
 });
 select(0);window.addEventListener('resize',draw);
})();
