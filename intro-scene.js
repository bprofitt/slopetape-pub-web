// SPDX-License-Identifier: MPL-2.0
import {figure} from './intro-figure.js?v=4';

const {sin,cos,PI}=Math, tau=2*PI;
// Pause the orbit for a comic beat. All movement and wipes are driven by
// this one timeline, including the controls while the app is offline.
const insert=1.6,cut=8.24;
export const duration=cut+insert;
const latch=2.24,smack=3.08;
export const cues=[0,2.1,3.67,3.51+insert,4.64+insert,6.03+insert];
export const colors=['#27ffdf','#ff489a','#ffc343'];
const impact=[3.17,4.14,5.51];
const mix=(a,b,t)=>a+(b-a)*t;
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const span=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
function ease(t,a,b){
 const s=span(t,a,b);
 return s*s*(3-2*s);
}
function timing(seconds){
 const t=seconds-insert*ease(seconds,1.15,3.8);
 const tap=ease(seconds,latch-.19,latch)*(1-ease(seconds,smack,smack+.11));
 const hit=ease(seconds,smack-.07,smack)*(1-ease(seconds,smack+.11,smack+.39));
 const recoil=ease(seconds,smack+.055,smack+.32);
 const lift=ease(seconds,1.54,2.13)*(1-ease(seconds,3.43,4.12));
 const nod=ease(seconds,2.24,2.53)*(1-ease(seconds,2.82,3.33));
 const wind=ease(seconds,2.55,2.89);
 const strike=ease(seconds,2.865,smack);
 const follow=ease(seconds,smack+.07,3.34);
 const shot=ease(seconds,1.58,2.21)*(1-ease(seconds,smack+.05,3.69));
 return {seconds,t,tap,hit,recoil,lift,nod,wind,strike,follow,shot};
}
function lens(w,h,pose,ski,close,bend){
 const {t,shot,seconds,hit}=pose;
 // Camera moves around the same rig throughout. Coordinates are in metres,
 // +Z upwards. Distance controls perspective independently of field of view.
 const pan=ease(t,0,2.52),low=ease(t,2.1,2.98),across=ease(t,3.22,3.94);
 const rise=ease(t,4.23,5.25),back=ease(t,5.76,6.65),rush=ease(t,7.57,cut);
 const angle=mix(mix(.92-1.31*pan+.64*across-.48*rise+.56*back-.46*rush,-.126+.21*(seconds-2.57),shot),
    (ski?0:-.82)+.23*(t-6.49),close);
 const pitch=mix(.48-.4*pan+.09*low-.22*rise+.26*back-.13*rush,.055,close);
 // Pull back from a macro view of the case to reveal the three planes.
 const reveal=ease(t,.06,.94);
 const wide=blend(orbit(2,t),[.22*low-.445*across+.285*rise-.06*back,.0,
  .8-.49*low+.81*rise-.33*back+.35*rush],reveal);
 // Push in on the helmet after the last watch locks.
 const head=ski?[0,-.273-.0403*bend,1.383-.1053*bend]:[.17,-.029,1.444-.08775*bend];
 // Hold both the visor and cuff in the reaction shot. Pull out on the
 // rebound, so we can follow the same watch all the way to the front boot.
 const upper=ski?[.037,-.312,1.183]:[.16,-.121,1.236];
 const target=blend(blend(wide,upper,shot),head,close);
 const width=3.42-.64*pan-1.56*low-.16*rise+1.39*back;
 const height=3.2-.63*pan-1.67*low+.24*rise+1.23*back;
 // Give portrait phones a tighter shot of the boots, while retaining
 // clearance above the helmet and below the board on the wide shot.
 const portrait=1-ease(w/h,.51,1.08);
 // Lead the rebound in narrow frames so the watch never leaves the shot.
 const rebound=ease(seconds,3.10,3.33)*(1-ease(seconds,3.4,3.75));
 const track=ease(seconds,3.89,4.27)*(1-ease(seconds,4.36,4.7));
 target[0]+=portrait*(.208*rebound+.095*track);
 const tighter=1+portrait*(.13+.34*low-.35*rise+.1*back);
 const unit=mix(mix(Math.min(tighter*w/width,h/height)*(1+3.1*rush)*mix(3.12,1,reveal),
    Math.min(w/1.29,h/1.122)*(1+.058*(seconds-2.22)+.04*hit),shot),
    Math.min(w/.45,h/.5)*(1+.12*(t-6.5)),close);
 const dist=4.8-.86*pan-1.04*low+back-1.28*rush;
 const ca=cos(angle),sa=sin(angle),sp=sin(pitch),cp=cos(pitch);
 function proj([x,y,z]){
  x-=target[0];y-=target[1];z-=target[2];
  const along=x*sa+y*ca,depth=along*cp-z*sp;
  const k=unit*dist/Math.max(.15,dist+depth);
  const p=[w*(.5+.05*close+.064*ease(w/h,.83,1.6)*(1-close))+k*(x*ca-y*sa),h*(.49+.036*close)-k*(along*sp+z*cp)];
  p.depth=depth;p.k=k;
  return p;
 }
 return {proj,unit,angle,pitch};
}

function line(c,a,b,color,width){
 c.strokeStyle=color;c.lineWidth=width;
 c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();
}
function oval(c,x,y,rx,ry,color,width=0){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);
 if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
 else {c.fillStyle=color;c.fill()}
}
function halo(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
function facet(c,a,b,d,fill){
 c.fillStyle=fill;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.lineTo(...d);c.fill();
}
// Orthographic slices of a seeded snow field. Draw once at full detail,
// then move the ridgelines at different rates as the lens orbits. No tiles
// or remote imagery. The demonstration landscape is illustrative.
function noiseField(){
 let seed=381327;
 const samples=Float32Array.from({length:65536},()=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
 });
 return (x,z)=>{
  const i=Math.floor(x),j=Math.floor(z);
  x-=i;z-=j;
  const a=(i&255)+((j&255)<<8),b=((i+1)&255)+((j&255)<<8);
  const u=x*x*(3-2*x),v=z*z*(3-2*z);
  return mix(mix(samples[a],samples[b],u),mix(samples[(a+256)&65535],samples[(b+256)&65535],u),v);
 };
}
function highCountry(far){
 const w=2560,h=432,layer=document.createElement('canvas');
 layer.width=w;layer.height=h;
 const ctx=layer.getContext('2d'),img=ctx.createImageData(w,h);
 const n=noiseField(),row=new Float32Array(w),prev=new Float32Array(w);
 const snow=far?[255,224,200]:[255,236,215],shadow=far?[130,138,178]:[70,101,151];
 const fog=far?[255,197,173]:[185,194,228];
 // Broad massifs, narrow gullies and high-frequency wind crust, shaded
 // from horizontal and depth gradients of the same continuous surface.
 for(let d=0;d<265;d++){
  const z=d+(far?1850:131);
  for(let x=0;x<w;x++){
   const k=x+d*.47;
   const drift=61*n(k/157,z/177)+12*n(k/54,z/58);
   const v=k+drift;
   const ridge=1-Math.abs(2*n(v/112,z/156)-1);
   const crags=24*Math.abs(2*n(v/44,z/72)-1)+12*n(v/15,z/46)+5*n(v/6,z/12)+2*n(v/2,z/4);
   row[x]=(far?131:194)+d*1.56+159*n(x/261,z/271)-72*ridge+crags;
  }
  for(let x=0;x<w;x++){
   const y=row[x],slope=row[Math.min(w-1,x+1)]-y;
   const depth=d?y-prev[x]:1;
   const light=(depth*.48-slope*.84)/Math.hypot(slope,depth,1);
   const lit=ease(light,-.08,.67), mist=ease(y,110,440)*.81;
   const stone=ease(Math.abs(slope)-depth*.62,.8,2.4)*.43;
   const top=Math.max(0,Math.floor(d?Math.min(prev[x],y):y));
   const bottom=Math.min(h-1,Math.floor(y));
   for(let q=top;q<=bottom;q++){
    const offset=(q*w+x)*4;
    for(let i=0;i<3;i++)img.data[offset+i]=mix(mix(shadow[i],snow[i],lit)*(1-stone),fog[i],mist);
    img.data[offset+3]=255;
   }
   prev[x]=y;
  }
 }
 ctx.putImageData(img,0,0);
 return layer;
}
function firs(){
 const layer=document.createElement('canvas');
 layer.width=2304;layer.height=280;
 const c=layer.getContext('2d');
 for(let band=0;band<3;band++){
  const col=['#7b92b8','#4b678e','#253e64'][band];
  for(let x=-20;x<2340;x+=3+band*2){
   const f=x+213*band,random=.5+.5*sin(f*5.77);
   const y=135+band*39+27*sin(f*.018)+17*cos(f*.039)+7*random;
   const size=12+(.26+random)*(.68+.32*cos(f*.009))*(33+band*34);
   const peak=y-size;
   c.fillStyle=col;c.fillRect(x-5,y-2,11,282-y);
   for(let j=1;j<=6;j++){
    const r=size*(.047+.02*j),base=mix(peak,y,j/6);
    facet(c,[x,base-size*.36],[x-r,base+1],[x+r,base],col);
    facet(c,[x,base-size*.36],[x+r*.45,base-.5],[x+r,base],'#eef6ff99');
   }
  }
 }
 return layer;
}
let scenery;
function alpine(c,w,h,t,{angle,pitch,unit,proj},ski){
 scenery??=[highCountry(true),highCountry(false),firs()];
 const [cx,cy]=proj([0,0,0]);
 const base=Math.max(.31*h,Math.min(cy-.028*h,h*(.665-.27*pitch)));
 const scale=Math.max(h/905,w/1880);
 const sunX=w*.74+angle*scale*155,sunY=Math.max(h*.13,base-scale*355);
 const sky=c.createLinearGradient(0,0,0,base);
 for(const [p,col] of [[0,'#172a59'],[.31,'#537cb1'],[.62,'#ffb79b'],[.84,'#ffe9c3'],[1,'#ffdab6']])sky.addColorStop(p,col);
 c.fillStyle=sky;c.fillRect(0,0,w,h);
 halo(c,sunX,sunY,h*.52,'#ffc083f7');
 halo(c,sunX,sunY,h*.186,'#ffeebd');
 oval(c,sunX,sunY,h*.043,h*.043,'#fffdea');
 for(let j=0;j<3;j++){
  const layer=scenery[j],u=scale;
  const x=Math.min(0,Math.max(w-layer.width*u,(w-layer.width*u)*.5+angle*(j===0?100:j===1?238:346)*scale));
  const size=j===2?u*.63:u;
  c.drawImage(layer,x,base-layer.height*size+2,layer.width*u,layer.height*size);
  if(j===0)halo(c,sunX,sunY,h*.32,'#ffcc91ab');
 }
 // A rounded snow lip, blue shadows, soft wind ripples and old tracks.
 const ground=c.createLinearGradient(0,base,0,h);
 ground.addColorStop(0,'#fff9f1');ground.addColorStop(.19,'#d9e8ff');
 ground.addColorStop(.74,'#9bb6de');ground.addColorStop(1,'#7190c5');
 c.beginPath();c.moveTo(0,h);c.lineTo(0,base-h*.071);
 c.bezierCurveTo(.26*w,base-h*.025,.72*w,base+h*.031,w,base-h*.075);
 c.lineTo(w,h);c.closePath();c.fillStyle=ground;c.fill();
 c.save();c.clip();
 for(let j=0;j<134;j++){
  const f=(j*.7523)%1;
  const y=base+(h-base)*f*f;
  const x=(.5+.64*sin(j*855.4)+angle*.2)*w;
  line(c,[x,y],[x+(14+f*62)*cos(j),y-f*2],j%3?'#fbfeff73':'#6d87b638',.7+f*1.45);
 }
 for(let j=0;j<4;j++){
  c.beginPath();
  const off=(j%2)*.036*w+Math.floor(j/2)*w*.28;
  c.moveTo(w*.32+off,base);
  c.quadraticCurveTo(w*.55+off,base+h*.045,-w*.24+off+angle*.18*w,h);
  c.lineWidth=h*.005;c.strokeStyle='#718aba49';c.stroke();
  c.translate(0,1.8);c.strokeStyle='#ecf8ff79';c.stroke();c.translate(0,-1.8);
 }
 c.restore();
 const r=Math.min(w,h);
 halo(c,sunX,sunY,r*.28,'#ffdda977');
 c.save();c.globalAlpha=ease(t,.17,.59);
 const [edgeX,edgeY]=proj([.5,0,0]);
 c.save();c.translate(cx,cy);c.rotate(Math.atan2(edgeY-cy,edgeX-cx));
 for(const [width,height,alpha] of [[1.03,.095,'36'],[.82,.065,'54'],[.7,.035,'75']]){
  oval(c,-unit*.13,0,unit*width*(ski?.65:cos(angle)),unit*height,'#203568'+alpha);
 }
 c.restore();
 for(const d of [-1,1]){
  const contact=ski?[d*.2,0,.01]:[d*.29,0,.01];
  const [x,y]=proj(contact);
  oval(c,x,y,unit*.16,unit*.025,'#131d4a47');
 }
 c.restore();
 // Sun shafts and drifting crystals cross the ridges at different depths.
 for(let i=0;i<3;i++){
  const dx=(.24+i*.19)*h;
  const g=c.createLinearGradient(sunX,sunY,sunX-dx,sunY+.6*h);
  g.addColorStop(0,'#fff5cf31');g.addColorStop(1,'#fff9cb00');
  facet(c,[sunX,sunY],[sunX-dx,h],[sunX-dx*1.33,h],g);
 }
 for(let i=0;i<112;i++){
  const speed=.4+(i%7)/8;
  const x=((.57+sin(i*49)*.6+angle*.24-t*.084*speed+2)%1)*w;
  const y=((.5+.51*cos(i*67)+t*.061*speed+1)%1)*h;
  const radius=(.4+speed**3)*Math.min(1.5,h/600);
  oval(c,x,y,radius,radius*.92,'#fffcf4ba');
 }
}

// Orthogonal local axes, tilted together. Each watch runs on a different
// great circle, then leaves its orbit along a tangent into a curved dive.
function orbit(i,t){
 const a=t*[2.38,2.84,-2.16][i]+[.36,2.54,4.82][i];
 const v=[0,0,0];
 v[i]=cos(a);v[(i+1)%3]=sin(a);
 const y=v[1]*.8-v[2]*.6,z=v[1]*.6+v[2]*.8;
 return [v[0]*.8-y*.6,v[0]*.6+y*.8,.89+z*.87];
}
function bezier(a,b,c,d,s){
 const p=blend(a,b,s),q=blend(b,c,s),r=blend(c,d,s);
 return blend(blend(p,q,s),blend(q,r,s),s);
}
function flight(i,seconds,mount,cuff){
 const t=seconds-insert*ease(seconds,1.15,3.8);
 if(i===0){
  if(seconds<=1.46)return orbit(0,seconds);
  // He expects a watch on his wrist. The leading watch thinks so too.
  if(seconds<latch){
   return bezier(orbit(0,1.46),[.25,-1,.18],[1.13,-.68,1.46],cuff,ease(seconds,1.46,latch));
  }
  if(seconds<=smack+.055)return cuff;
  if(seconds>=impact[0]+insert)return mount;
  // Hold on the impact frame, then flick out, tumble and home in.
  const peak=[.765,-.476,1.006];
  if(seconds<3.82){
   const s=span(seconds,smack+.055,3.82);
   return bezier(cuff,[.683,-.485,1.29],[.811,-.47,1.27],peak,1-(1-s)**1.85);
  }
  return bezier(peak,[.759,-.48,.63],[.624,-.49,.161],mount,span(seconds,3.82,impact[0]+insert)**1.42);
 }

 // During the cutaway the other two watches swing round the far
 // shoulder. Leave the leading boot clear for the corrected approach.
 if(seconds>2.2){
  if(i===1){
   if(t>=impact[1])return mount;
   const perch=[-.738,.249,.878];
   if(t<3.07)return bezier(orbit(i,1.61),[.28,.22,1.82],[-.893,.86,1.57],perch,span(t,1.61,3.07));
   return bezier(perch,[-.771,-.36,.27],[-.481,-.87,.508],mount,span(t,3.07,impact[1])**1.36);
  }
  if(t<3.46)return bezier(orbit(i,1.61),[1.05,.48,1.89],[.17,.835,1.59],orbit(i,3.46),span(t,1.61,3.46));
 }
 const end=impact[i],start=end-.98;
 if(t<=start)return orbit(i,t);
 if(t>=end)return mount;
 const a=orbit(i,start),b=blend(a,orbit(i,start+.1),2);
 const gate=[[.73,-.84,.49],[-.81,-.83,.34],[.57,-1,1.31]][i];
 const s=span(t,start,end)**1.55;
 return bezier(a,b,gate,mount,s);
}
function metal(c,x1,y1,x2,y2,colors){
 const g=c.createLinearGradient(x1,y1,x2,y2);
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
 return g;
}
function watch(c,p,r,i,pose){
 const {t,seconds}=pose;
 const tap=i===0?pose.tap:0;
 const spin=i===0?ease(seconds,smack+.06,3.96):0;
 const col=colors[i],lock=Math.max(tap,ease(t,impact[i]-.42,impact[i]));
 const turn=i===2?ease(t,.01,.81):1;
 const yaw=(1-lock)*mix(.26,sin(t*3.1+i)*.93,turn);
 c.save();c.translate(...p);
 halo(c,0,0,r*2.35,col+'8b');
 c.rotate(tau*spin+(1-lock)*mix(-.32,.72*sin(3*t+i*3)+.21,turn)-.27*tap);
 c.scale(r*cos(yaw),r);
 const satin=metal(c,-.96,-.66,.82,.53,['#6d87a8','#dbefff','#314057','#637591','#f7fcff','#283956']);
 const nylon=metal(c,-.5,0,.49,.06,['#050b1a','#2e3c56','#111a32','#27344b','#080f24']);
 for(const d of [-1,1]){
  const h=1.42*(1-lock);
  c.save();c.scale(1,d);
  // Flexible strap ends roll away into the back of the case before docking.
  const length=.88+h,bc=.42+.045*sin(t*6+i+d);
  c.beginPath();c.moveTo(-.43,.67);c.lineTo(-bc,length-.12);
  c.quadraticCurveTo(-bc,length,-.26,length);
  c.lineTo(.26,length);c.quadraticCurveTo(bc,length,bc,length-.12);
  c.lineTo(.43,.67);c.closePath();c.fillStyle=nylon;c.fill();
  c.strokeStyle='#060f22';c.lineWidth=.038;c.stroke();
  for(const x of [-.32,.32]){
   line(c,[x,.79],[x,length-.05],col,.087);
   line(c,[x-.02,.79],[x-.02,length-.05],'#fff9',.013);
  }
  for(let j=1.03;j<length-.08;j+=.081)line(c,[-.39,j],[.39,j],'#7799aa52',.019);
  for(let j=1.28;j<length-.08;j+=.22)oval(c,0,j,.07,.044,'#050d23');
  c.fillStyle=satin;c.fillRect(-.455,.8,.91,.26);
  c.fillStyle=nylon;c.fillRect(-.36,.82,.72,.24);
  c.restore();
 }
 const side=.26*Math.tan(yaw);
 c.fillStyle=satin;c.fillRect(.82+side*.4,-.48,.27,.29);c.fillRect(.82+side*.4,.13,.25,.24);
 c.fillStyle=col;c.fillRect(1.02+side*.4,-.445,.05,.22);
 oval(c,side,.06,1.02,1.02,'#040c1b');
 oval(c,side,.04,1,1,nylon);
 oval(c,side*.5,.025,1,1,satin);
 oval(c,0,0,1.02,1.02,'#070d1d');
 oval(c,0,0,.996,.996,satin);
 oval(c,0,0,.941,.941,nylon);
 oval(c,0,0,.893,.893,'#020a19');
 for(let k=0;k<36;k++){
  const x=cos(k*tau/36),y=sin(k*tau/36);
  const a=k%3?.815:.773;
  line(c,[x*.86,y*.86],[x*a,y*a],k%3?'#8a9eb2':col,k%3?.014:.032);
 }
 const crystal=c.createRadialGradient(-.36,-.44,.05,0,0,.75);
 crystal.addColorStop(0,'#1c344f');crystal.addColorStop(.72,'#071226');crystal.addColorStop(1,'#02081a');
 oval(c,0,0,.747,.747,crystal);
 oval(c,0,0,.616,.616,col+'37',.048);
 c.strokeStyle=col;c.lineWidth=.058;
 c.beginPath();c.arc(0,0,.616,-PI/2,-PI/2+tau*(.64+.13*sin(t*2+i)+.23*lock));c.stroke();
 // The reels blink into a puzzled little face just as the rider looks down.
 if(tap>.95){
  const blink=ease(seconds,2.49,2.55)*(1-ease(seconds,2.55,2.637));
  for(const x of [-.21,.21])oval(c,x,-.071,.078,.164-.143*blink,paper);
  oval(c,0,.2,.072,.077,pink,.042);
 }else{
  // The two tape reels are also the pair of sensors on the app icon.
  c.strokeStyle=col;c.lineWidth=.044;
  c.beginPath();c.moveTo(-.34,-.16);c.lineTo(.34,-.16);
  c.quadraticCurveTo(.398,-.16,.398,-.09);c.lineTo(.398,.165);
  c.quadraticCurveTo(.398,.24,.31,.24);c.lineTo(-.31,.24);
  c.quadraticCurveTo(-.398,.24,-.398,.16);c.lineTo(-.398,-.09);
  c.quadraticCurveTo(-.398,-.16,-.34,-.16);c.stroke();
  for(const x of [-.213,.213]){
   oval(c,x,.035,.086,.086,x>0?'#ff509c':'#2bffe3',.047);
   const a=t*3.8;
   oval(c,x+cos(a)*.045,.035+sin(a)*.045,.014,.014,'#fff');
  }
  line(c,[-.31,-.272],[.26,-.272],col,.058);
  line(c,[.323,-.272],[.34,-.272],'#ff439a',.058);
 }
 const sweep=.25*sin(3*t+i);
 const lens=metal(c,-.7+sweep,-.66,.67+sweep,.57,['#ffffff00','#b3e4ff58','#dcfcff0e','#f4faff00','#a6f2ff19']);
 oval(c,0,0,.885,.885,lens);
 c.strokeStyle='#fff9';c.lineWidth=.022;
 c.beginPath();c.arc(0,0,.963,-2.62+sweep,-1.69+sweep);c.stroke();
 const glint=(1-lock)*(.5+.5*cos(t*6+i))**3;
 if(glint>.04){
  c.translate(.966*cos(-2.01+sweep),.966*sin(-2.01+sweep));
  c.globalAlpha*=glint;
  halo(c,0,0,.31,'#fffae4');
  line(c,[-.27,0],[.27,0],'#fff9',.011);
  line(c,[0,-.12],[0,.12],'#ffff',.014);
 }
 c.restore();
}
function dock(c,[x,y],r,i,time){
 const col=colors[i],s=span(time,0,.47);
 if(s===0||s===1)return;
 c.save();c.globalAlpha=(1-s)**2;
 const radius=r*(1+5*Math.sqrt(s));
 oval(c,x,y,radius,radius,col,r*.16);
 halo(c,x,y,r*5,'#efffffda');
 for(let k=0;k<19;k++){
  const a=k*tau/19,d=radius*(.54+.7*sin(k*33)**2),dx=d*cos(a),dy=d*sin(a);
  line(c,[x+dx,y+dy],[x+dx*1.3,y+dy*1.3],k%3?col:'#fff',r*.088);
 }
 c.restore();
}

// Sweep a soft-edged ribbon along projected flight samples. Adjacent spans
// share their normals, so the highlight stays continuous around tight bends.
function contrail(c,path,col,unit,fade,far){
 const vertices=path.map((p,j)=>{
  const a=path[Math.max(0,j-1)],b=path[Math.min(path.length-1,j+1)];
  const dx=b[0]-a[0],dy=b[1]-a[1];
  const k=unit*(1-j/path.length)/Math.max(.0001,Math.hypot(dx,dy));
  return [p[0],p[1],-dy*k,dx*k];
 });
 for(let begin=0;begin<path.length-1;){
  const front=path[begin].depth<=0;
  let end=begin+1;
  while(end<path.length-1&&(path[end].depth<=0)===front)end++;
  if(front!==far){
   for(const [w,color,alpha] of [[.046,col,.11],[.021,ink,.68],[.014,col,1],[.004,'#fff',1]]){
    c.globalAlpha=fade*alpha;
    c.fillStyle=color;c.beginPath();
    for(let i=begin;i<=end;i++){
     const [x,y,a,b]=vertices[i];
     c.lineTo(x+a*w,y+b*w);
    }
    for(let i=end;i>=begin;i--){
     const [x,y,a,b]=vertices[i];
     c.lineTo(x-a*w,y-b*w);
    }
    c.fill();
   }
  }
  begin=end;
 }
 c.globalAlpha=1;
}

// The print layers are cut from the same clock as the camera. No independent
// CSS animation can run past a pause, a hidden tab or the replay handoff.
const ink='#070b1f', paper='#fff9e7', pink='#ff257a', mint='#24f7d8';
function shape(c,col,points){
 c.beginPath();
 for(const [x,y] of points)c.lineTo(x,y);
 c.closePath();
 c.fillStyle=col;c.fill();
}
function star(c,x,y,r,color,rotation=0){
 c.save();c.translate(x,y);c.rotate(rotation);
 shape(c,color,[[0,-r],[.14*r,-.14*r],[r,0],[.14*r,.14*r],[0,r],[-.14*r,.14*r],[-r,0],[-.14*r,-.14*r]]);
 c.restore();
}
let screenTone;
function tone(c,x,y,w,h,opacity=1){
 if(!screenTone){
  const tile=document.createElement('canvas');
  tile.width=tile.height=14;
  const g=tile.getContext('2d');
  for(const a of [3.5,10.5])oval(g,a,a,2.7,2.7,ink);
  screenTone=tile;
 }
 c.save();
 c.globalAlpha*=opacity;
 c.fillStyle=c.createPattern(screenTone,'repeat');
 c.fillRect(x,y,w,h);
 c.restore();
}
function slashes(c,w,h,t,accent,level){
 // A hand-cut diagonal frame. Keep the centre clear for the orbit paths.
 c.save();
 c.translate(w*.5,h*.5);
 const u=Math.min(w,h),dx=u*.056*sin(t*3);
 for(let side=0;side<2;side++){
  const color=side?accent:pink;
  const a=-w*.5,b=h*.5;
  c.save();
  c.translate(-u*.26*(1-level),u*.12*(1-level));
  shape(c,ink,[[a,b],[a,b-h*.73+dx],[a+w*.073,b-h*.51+dx],[a+w*.036,b-h*.56+dx],[a+w*.096,b-h*.33],[a+w*.47,b]]);
  shape(c,color,[[a,b],[a,b-h*.56+dx],[a+w*.078,b-h*.31],[a+w*.052,b-h*.34],[a+w*.33,b]]);
  c.save();c.clip();tone(c,a,b-h,w,h,.51);c.restore();
  shape(c,paper,[[a,b-h*.41+dx],[a+w*.12,b-h*.177],[a,b-h*.332+dx]]);
  shape(c,ink,[[a,b-h*.13],[a+w*.23,b-h*.085],[a+w*.53,b],[a,b]]);
  for(let i=0;i<5;i++){
   const k=(i+.45)*.045, x=a+k*w;
   facet(c,[x,b],[x+w*.02,b],[x-w*.033,b-h*(.085-k*.28)],i===0?paper:color);
  }
  c.restore();
  c.scale(-1,-1);
 }
 c.restore();
}
function poster(c,w,h,t,close,beat){
 const u=Math.min(w,h),opening=1-ease(t,.25,.96);
 const rise=ease(t,.45,1.08)*(1-ease(t,2.11,2.59));
 const outro=ease(t,6.8,7.19);
 const amount=Math.max(opening,rise,beat,close,outro);
 const color=t<2.32?mint:t<3.51?colors[0]:t<4.64?pink:t<5.85?colors[2]:mint;
 c.save();
 c.fillStyle=ink;c.globalAlpha=.12+.34*amount;c.fillRect(0,0,w,h);
 // An offset sun, screened ink and a broken ring of registration marks.
 const x=w*(.59+.049*cos(1.7*t)),y=h*(.41+.04*sin(t*2.7));
 const size=u*(.318+.18*opening+.082*beat+.17*close+.05*rise);
 c.globalAlpha=.25+.7*amount;
 c.save();
 oval(c,x,y,size,size,t<2.32||t>=5.85?pink:color);
 c.clip();
 tone(c,x-size,y-size,size*2,size*2,.24);
 for(let i=0;i<8;i++){
  const v=i/8;
  c.fillStyle=ink;
  c.fillRect(x-size,y+size*(.32+.09*i),size*2,size*(.014+.066*v));
 }
 c.restore();
 c.save();c.translate(x,y);c.rotate(t*.57);
 for(let k=0;k<34;k++){
  if(k%17<5||k%17>12)continue;
  const a=k*tau/34;
  const l=size+(k%4?u*.027:u*.046);
  line(c,[(size+u*.012)*cos(a),(size+u*.012)*sin(a)],[l*cos(a),l*sin(a)],paper,Math.max(1.4,u*.005));
 }
 c.restore();
 // Split the alpine backdrop with two broken diagonal strips in the team colours.
 c.save();
 c.translate(w*.5,h*.57);c.transform(1,-.2,0,1,0,0);
 const move=u*(.04*sin(t*2.7)+.09*(1-amount));
 const edge=w*(.48+.08*amount);
 for(let i=0;i<2;i++){
  c.save(); c.translate(-edge,move);
  shape(c,ink,[[0,-u*.115],[.92*edge,-u*.052],[.31*edge,u*.005],[.51*edge,u*.055],[0,u*.142]]);
  shape(c,i?pink:color,[[0,-u*.073],[edge*.7,-u*.05],[.45*edge,-u*.011],[edge*.58,0],[0,u*.055]]);
  facet(c,[0,u*.073],[edge*.452,u*.03],[0,u*.101],paper);
  c.restore();c.scale(-1,-1);
 }
 c.restore();
 c.globalAlpha=.71+.29*amount;
 slashes(c,w,h,t,color,amount);
 c.restore();
}
// Graphic contact accents radiate out from the actual projected watch, so the
// burst stays on the boot even when the aspect ratio changes mid-animation.
function impactPrint(c,point,r,i,age){
 const v=span(age,-.098,.39);
 if(!v||v===1)return;
 c.save();c.translate(...point);
 const force=ease(v,0,.24)*(1-ease(v,.38,1));
 const scale=r*(3.25+3*v);
 c.rotate((i===1?-1:1)*(.18+v*.32));
 c.globalAlpha=force;
 for(const [k,col] of [[1.14,ink],[1,colors[i]],[.76,paper]]){
  const points=[];
  for(let n=0;n<26;n++){
   const a=tau*n/26;
   const d=scale*k*(n%2?.32:.54+.56*sin(n*14+i)**2);
   points.push([d*cos(a),d*sin(a)]);
  }
  shape(c,col,points);
 }
 for(let n=0;n<9;n++){
  const a=tau*n/9+.31;
  const d=scale*(1.12+.44*sin(17*n)**2);
  star(c,d*cos(a),d*sin(a),r*(.2+.49*sin(n*16)**2),n%3===0?colors[i]:paper,a);
 }
 c.restore();
}
function velocity(c,w,h,t,amount,accent){
 if(!amount)return;
 c.save();
 c.translate(w*.5,h*.48);
 const radius=Math.hypot(w,h);
 c.globalAlpha=amount;
 for(let j=0;j<68;j++){
  const a=(j+.2*sin(j*77))*tau/68;
  const d=(.48+.39*sin(j*64+t*2)**2)*(Math.abs(cos(a))*w+Math.abs(sin(a))*h)*.59;
  const dx=cos(a),dy=sin(a),thickness=(j%5===0?.009:.002)*radius;
  facet(c,[d*dx,d*dy],[radius*dx-dy*thickness,radius*dy+dx*thickness],[radius*dx+dy*thickness,radius*dy-dx*thickness],j%4===0?accent:j%3===0?ink:paper);
 }
 c.restore();
}
function splice(c,w,h,phase,col){
 if(phase<=0||phase>=1)return;
 c.save();
 const width=w+h*.61;
 c.translate(-width*.73+phase*width*2.37,0);
 c.transform(1,0,-.61,1,0,0);
 for(const [x,a,color] of [[-.43,.016,paper],[-.39,.51,ink],[-.23,.33,col],[-.22,.034,paper],[.143,.029,col],[.192,.009,paper]]){
  c.fillStyle=color;
  c.fillRect(x*width,0,a*width,h);
 }
 tone(c,-.086*width,0,.196*width,h,.42);
 c.restore();
}

// Hand-lettered reaction and punch line. Outline and highlights stay crisp
// even on a cold offline launch, before the display font is available.
let puzzled,nope;
function lettering(c,path){
 c.lineJoin='round';
 for(const [x,y,width,col] of [[4,7,9,ink],[2,4,6,pink],[0,0,6,ink]]){
  c.save();c.translate(x,y);c.lineWidth=width;c.strokeStyle=col;
  c.stroke(path);c.fillStyle=col;c.fill(path,'evenodd');c.restore();
 }
 c.fillStyle=paper;c.fill(path,'evenodd');
}
function wristBeat(c,w,h,pose,cam,rider,p){
 const {seconds:s,hit}=pose,{proj,unit}=cam;
 if(s<2.11||s>insert+impact[0])return;
 const [x,y]=proj(rider.head),u=Math.min(w,h);
 const question=ease(s,2.24,2.43)*(1-ease(s,2.86,3));
 if(question){
  c.save();
  c.translate(x+unit*.31,y-unit*.046);
  c.rotate(.18+.117*sin(16*s));
  const size=unit*.00273*(question+.19*sin(PI*question));
  c.scale(size,size);
  puzzled??=new Path2D('M-25 -9Q-24 -35 5 -34C33 -34 39 -5 19 6L10 11L7 18H-11L-9 5C-6 -1 8 -4 7 -12Q6 -21 -5 -15L-6 -8Z M-12 22L8 21L6 37L-14 38Z');
  lettering(c,puzzled);
  facet(c,[28,-29],[41,-48],[45,-40],mint);
  facet(c,[35,-23],[53,-27],[53,-21],paper);
  c.restore();
 }
 // The blip is local to the watch. No full-screen white flash.
 if(s>latch&&s<2.64)dock(c,p,unit*.044,0,s-latch);
 if(s>2.88&&s<3.36){
  const [a,b]=proj(rider.palm);
  c.save();
  c.globalAlpha=ease(s,2.88,3.05)*(1-ease(s,3.16,3.36));
  for(let i=0;i<3;i++){
   const k=i===0?.37:i===1?.59:.29;
   const y=b+(i-1)*unit*.045;
   c.beginPath();c.moveTo(a-.045*unit,y);
   c.quadraticCurveTo(a-unit*k*.67,y-unit*.06,a-unit*k,y-unit*.18);
   c.quadraticCurveTo(a-unit*k*.67,y-unit*.022,a-.045*unit,y+unit*.022);
   c.fillStyle=[mint,paper,pink][i];c.fill();
  }
  c.restore();
 }
 if(s>3&&s<3.7){
  const centre=proj(rider.cuff);
  const a=ease(s,3,3.115)*(1-ease(s,3.42,3.7));
  impactPrint(c,centre,u*.039,1,s-smack);
  const tall=w/h<.85;
  c.save();
  c.translate(w*(tall?.44:.235),tall?Math.max(.202*h,y-.39*unit):h*.488);
  c.rotate(-.16-.16*hit);
  const k=(tall?w*.00208:Math.min(u*.00227,w*.00144))*(a+.16*sin(a*PI));
  c.scale(k,k);
  c.transform(1,0,-.139,1,0,0);
  nope??=new Path2D('M-112 -34H-92L-80 -3V-33H-63V34H-80L-94 4L-93 34H-112Z M-57 -11C-57 -43 -8 -44 -8 -11V13C-8 43 -57 44 -57 15Z M-38 -13V13Q-32 26 -27 13V-13Q-32 -25 -38 -13Z M-1 -33H19C54 -33 56 12 20 12H18V34H-1Z M17 -17V-2C31 -2 31 -17 17 -17Z M49 -33H88V-17H68V-9H84V5H68V18H90V34H49Z M94 -40H119L114 10H98Z M97 15H115V34H97Z');
  lettering(c,nope);
  c.restore();
 }
 if(s>3.82){
  // The reticle follows the front cuff while the camera tilts down.
  const [a,b]=proj(rider.mounts[0]);
  const v=span(s,3.74,4.76);
  c.save();c.translate(a,b);
  c.globalAlpha=ease(v,0,.24)*(1-ease(v,.78,1));
  c.rotate((1-v)*1.8);
  const r=unit*(.117+.085*(1-v));
  for(let i=0;i<4;i++){
   for(const [weight,col] of [[.078,ink],[.036,mint]]){
    c.beginPath();c.arc(0,0,r,-.44,.44);c.strokeStyle=col;c.lineWidth=r*weight;c.stroke();
   }
   line(c,[r*.78,0],[r*1.12,0],paper,r*.057);
   c.rotate(PI*.5);
  }
  c.restore();
 }
}

export function frameAt(c,w,h,seconds,ski,id){
 const pose=timing(seconds),{t}=pose;
 const close=ease(t,5.87,6.12)*(1-ease(t,6.87,7.13));
 const beat=impact.reduce((s,n)=>s+ease(t,n-.21,n)*(1-ease(t,n+.06,n+.43)),0);
 const reaction=impact.reduce((s,n)=>s+(t<n?0:.46*sin((t-n)*12)*Math.exp(-5*(t-n))),0);
 const bend=.27+.1*sin(t*3)+reaction+.55*ease(t,7.18,7.91)+.19*pose.nod-.16*pose.wind*pose.lift;
 const cam=lens(w,h,pose,ski,close,bend),{proj}=cam;
 const rider=figure(c,cam,ski,bend,id,pose);
 const paths=rider.mounts.map((mount,i)=>{
  const t0=Math.min(seconds,insert+impact[i]);
  return Array.from({length:42},(_,j)=>proj(flight(i,t0-j*.021,mount,rider.cuff)));
 });
 return {pose,rider,paths,cam,close,beat};
}
export function paintScene(c,w,h,seconds,ski=false,id='tide'){
 c.save();c.lineJoin='round';c.lineCap='round';
 const {pose,rider,paths,cam,close,beat}=frameAt(c,w,h,seconds,ski,id);
 const {t,hit,shot}=pose,{unit}=cam;
 alpine(c,w,h,t,cam,ski);
 poster(c,w,h,t,close,Math.max(beat,shot*.84));
 function pass(far){
  paths.forEach((path,i)=>{
   const fade=ease(t,.22,.59)*(1-ease(t,impact[i],impact[i]+.27));
   if(!fade)return;
   contrail(c,path,colors[i],unit,fade*(i?1-shot:1-ease(seconds,2.22,2.56)*(1-ease(seconds,3.12,3.38))),far);
  });
  paths.forEach(([p],i)=>{
   const age=t-impact[i],size=mix(.133,.051,ease(age,-.43,0));
   const r=p.k*(i?size:mix(size,.078,pose.tap));
   if(i&&shot===1)return;
   if((age<0&&p.depth>0)!==far)return;
   impactPrint(c,p,r,i,age);
   if(age>=0){
    // Strap closes across the cuff, or across the chest harness.
    const span=r*(i===2?4.1:1.9)*ease(age,0,.14);
    line(c,[p[0]-span,p[1]],[p[0]+span,p[1]],'#0a162f',r*1.01);
    const x=p[0],y=p[1];
    const strap=metal(c,x-span,y,x+span+.01,y,['#132040',colors[i],colors[i],'#101c36']);
    line(c,[x-span,y],[x+span,y],strap,r*.59);
    line(c,[x-span,y],[x+span,y],'#08152b85',r*.28);
    line(c,[x-span,y-r*.23],[x+span,y-r*.23],'#fff9',r*.024);
   }
   c.globalAlpha=(i===2?1:ease(t,.11,.5))*(i?1-shot:1);
   watch(c,p,r,i,pose);dock(c,p,r,i,age);
   c.globalAlpha=1;
  });
 }
 pass(true);
 c.globalAlpha=ease(t,.23,.42);
 rider.draw();
 c.globalAlpha=1;
 // A short optical bloom bridges the product shot and the change in focus.
 if(t<.68)halo(c,w*.54,h*.42,h*.68,'#ffe8c8'+Math.round(148*Math.sin(PI*t/.68)**3).toString(16).padStart(2,'0'));
 pass(false);
 const vignette=c.createRadialGradient(w/2,h/2,.27*Math.min(w,h),w/2,h/2,.57*Math.hypot(w,h));
 vignette.addColorStop(0,'#07092100');vignette.addColorStop(1,'#040820aa');
 c.fillStyle=vignette;c.fillRect(0,0,w,h);
 const zoom=ease(t,7.5,8.05);
 velocity(c,w,h,t,Math.max(beat*.96,zoom,.32*close,hit),t<4.64?mint:pink);
 wristBeat(c,w,h,pose,cam,rider,paths[0][0]);
 if(close){
  const u=Math.min(w,h),p=ease(t,6.13,6.78);
  const x=w*.55+u*(-.22+p*.46),y=h*.526+u*(.018-.049*p);
  const r=u*.081*sin(PI*p);
  star(c,x,y,r,paper,-.15);
  halo(c,x,y,r*1.72+.1,'#fffae76a');
 }
 // The cut crosses the close-up twice. Keep the shot still enough to read.
 splice(c,w,h,span(t,5.84,6.17),pink);
 splice(c,w,h,span(t,6.82,7.17),mint);
 splice(c,w,h,span(t,7.66,8.245),mint);
 c.restore();
}
