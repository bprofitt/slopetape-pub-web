// SPDX-License-Identifier: MPL-2.0
import {figure} from './intro-figure.js';

const {sin,cos,PI}=Math, tau=2*PI;
export const duration=7.6;
export const colors=['#27ffdf','#ff489a','#ffc343'];
const impact=[3.17,4.14,5.51];
const mix=(a,b,t)=>a+(b-a)*t;
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const span=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
function ease(t,a,b){
 const s=span(t,a,b);
 return s*s*(3-2*s);
}
function lens(w,h,t){
 // Camera moves around the same rig throughout. Coordinates are in metres,
 // +Z upwards. Distance controls perspective independently of field of view.
 const pan=ease(t,0,2.52),low=ease(t,2.1,2.98),across=ease(t,3.22,3.94);
 const rise=ease(t,4.23,5.25),back=ease(t,5.76,6.65),rush=ease(t,6.92,duration);
 const angle=.92-1.31*pan+.64*across-.48*rise+.56*back-.46*rush;
 const pitch=.48-.4*pan+.09*low-.22*rise+.26*back-.13*rush;
 const target=[.22*low-.445*across+.285*rise-.06*back,.0,
  .8-.49*low+.75*rise-.27*back+.35*rush];
 const width=3.42-.64*pan-1.56*low-.16*rise+1.39*back;
 const height=3.2-.63*pan-1.67*low+.055*rise+1.42*back;
 const unit=Math.min(w/width,h/height)*(1+3.1*rush);
 const dist=4.8-.86*pan-1.04*low+back-1.28*rush;
 const ca=cos(angle),sa=sin(angle),sp=sin(pitch),cp=cos(pitch);
 function proj([x,y,z]){
  x-=target[0];y-=target[1];z-=target[2];
  const along=x*sa+y*ca,depth=along*cp-z*sp;
  const k=unit*dist/Math.max(.15,dist+depth);
  const p=[w*.5+k*(x*ca-y*sa),h*.49-k*(along*sp+z*cp)];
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
function alpine(c,w,h,t,{angle,pitch,unit,proj}){
 const floor=proj([0,0,0])[1], horizon=Math.min(floor-.05*h,h*(.64-pitch*.36));
 const sky=c.createLinearGradient(0,0,0,horizon);
 for(const [p,col] of [[0,'#080e28'],[.42,'#263b76'],[.76,'#ad6197'],[.92,'#ff977d'],[1,'#ffdb98']])sky.addColorStop(p,col);
 c.fillStyle=sky;c.fillRect(0,0,w,h);
 const sunX=w*.74+angle*h*.22,sunY=horizon-h*.195;
 halo(c,sunX,sunY,h*.41,'#ffa1668a');
 oval(c,sunX,sunY,h*.086,h*.086,'#fff2bb');
 for(let i=1;i<=84;i++){
  const x=((.57+sin(i*49)*.53+angle*.09+1)%1)*w,y=(.5+.5*cos(i*67))*.53*horizon;
  c.fillStyle=i%6?'#ccfcffa8':'#ffe8ba';c.fillRect(x,y,1+i%3*.45,1+i%3*.45);
 }
 // Layers shift at different rates as the camera cranes up.
 for(let j=0;j<3;j++){
  const step=h*(.25+j*.09),shift=w/2+angle*h*(.41+j*.15);
  for(let i=Math.floor(-shift/step)-2;i<(w-shift)/step+1;i++){
   const x=shift+step*i,base=horizon+h*.07;
   const peak=[x,horizon-h*(.27-j*.083+.086*sin(i*7.9+j*14)+.058*cos(i*14.9-j))];
   const a=[x-step*1.14,base],b=[x+step*1.22,base];
   const spur=blend(peak,a,.23+.08*sin(i*8+j));
   const ridge=[x+step*(.26*sin(i*12+j)),base];
   facet(c,a,peak,b,['#6d6c9f','#484c83','#222f5c'][j]);
   facet(c,peak,ridge,x<sunX?b:a,['#ffceae','#a995bd','#576395'][j]);
   facet(c,peak,spur,[x+step*.38,base],['#aba2c6','#7075a7','#344979'][j]);
   facet(c,peak,blend(peak,b,.41),[x+step*.115,peak[1]+h*.077],['#ffe9c9','#d5d8fa','#91a3cb'][j]);
  }
 }
 const ice=c.createLinearGradient(0,horizon,0,h);
 ice.addColorStop(0,'#6789b0');ice.addColorStop(.33,'#283f6a');ice.addColorStop(1,'#0c1731');
 c.fillStyle=ice;c.fillRect(0,horizon,w,h-horizon);
 const [x,y]=proj([0,0,0]);
 halo(c,x,y,unit*1.18,'#70fffc56');
 for(let i=-15;i<=15;i++){
  line(c,[w*.5+i*unit*.12,horizon],[w*.5+i*unit*.82,h],'#88cfff26',1);
  if(i>=0)line(c,[0,mix(horizon,h,(i/15)**2)],[w,mix(horizon,h,(i/15)**2)],'#88cfff22',1);
 }
 oval(c,x,y,unit*.85,unit*.096,'#06172e99');
 for(let i=0;i<3;i++)oval(c,x,y,unit*(1.17+i*.052),unit*(.146+i*.014),'#63edef6a',i===1?2:1);
 for(let i=0;i<65;i++){
  const px=(.54+sin(i*9.5)*.51+angle*.3-t*(1+i%4)*.017+2)%1*w;
  const py=(cos(i*33.8)*.5+.52+t*.067)%1*h;
  const r=(i%5+1)*.43;
  line(c,[px,py],[px-r,py+r*.6],'#cef5ff97',r);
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
function flight(i,t,mount){
 const end=impact[i],start=end-.98;
 if(t<=start)return orbit(i,t);
 if(t>=end)return mount;
 const a=orbit(i,start),b=blend(a,orbit(i,start+.1),2);
 const gate=[[.73,-.84,.49],[-.81,-.83,.34],[.57,-1,1.31]][i];
 const s=span(t,start,end)**1.55;
 const p=blend(a,b,s),q=blend(b,gate,s),r=blend(gate,mount,s);
 return blend(blend(p,q,s),blend(q,r,s),s);
}
function watch(c,p,r,i,t){
 const col=colors[i],lock=ease(t,impact[i]-.42,impact[i]);
 c.save();c.translate(...p);
 halo(c,0,0,r*2.35,col+'8b');
 c.rotate((1-lock)*(.6*sin(3*t+i*3)+.25));
 c.scale(r*(1-.36*(1-lock)*sin(t*4+i)**2),r);
 // Raised bezel, long woven bands, crown and side key.
 for(const d of [-1,1]){
  const h=1.12*(1-lock);
  c.fillStyle='#0a1630';c.fillRect(-.53,d*.64,1.06,d*(.43+h));
  c.fillStyle=col;c.fillRect(-.425,d*.72,.85,d*(.24+h));
  c.fillStyle='#111f4366';
  for(let j=0;j<h*9;j++)c.fillRect(-.42,d*(.96+j*.11),.84,.042*d);
 }
 c.fillStyle='#b8d5ef';c.fillRect(.85,-.46,.24,.31);c.fillRect(.85,.16,.18,.22);
 oval(c,0,.065,1.035,1.02,'#070d24');
 oval(c,0,0,1,1,'#31496a');
 oval(c,0,0,.948,.948,'#d7ebff',.059);
 oval(c,0,0,.854,.854,'#081225');
 for(let k=0;k<24;k++){
  const x=cos(k*tau/24),y=sin(k*tau/24);
  line(c,[x*.8,y*.8],[x*.725,y*.725],k%3?'#7187a6':col,k%3?.028:.051);
 }
 c.strokeStyle=col;c.lineWidth=.077;
 c.beginPath();c.arc(0,0,.59,-PI/2,-PI/2+tau*(.71+.28*lock));c.stroke();
 c.beginPath();c.moveTo(-.41,.03);c.lineTo(-.22,.03);c.lineTo(-.1,-.28);
 c.lineTo(.06,.27);c.lineTo(.18,-.045);c.lineTo(.39,-.045);c.stroke();
 facet(c,[-.72,-.38],[.19,-.77],[-.57,.41],'#cdf2ff26');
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

export function paintScene(c,w,h,t,ski=false,id='tide'){
 c.save();c.lineJoin='round';c.lineCap='round';
 const cam=lens(w,h,t),{proj,unit}=cam;
 alpine(c,w,h,t,cam);
 const reaction=impact.reduce((s,n)=>s+(t<n?0:.46*sin((t-n)*12)*Math.exp(-5*(t-n))),0);
 const rider=figure(c,cam,ski,.27+.1*sin(t*3)+reaction+.55*ease(t,6.43,7.23),id);
 const paths=rider.mounts.map((mount,i)=>{
  const t0=Math.min(t,impact[i]);
  return Array.from({length:42},(_,j)=>proj(flight(i,t0-j*.021,mount)));
 });
 function pass(far){
  paths.forEach((path,i)=>{
   const fade=1-ease(t,impact[i],impact[i]+.27);
   if(!fade)return;
   for(let j=path.length-1;j>0;j--){
    const a=path[j],b=path[j-1],s=1-j/path.length;
    if((a.depth>0)!==far)continue;
    const k=unit*s;
    c.globalAlpha=fade*s*.22;line(c,a,b,colors[i],k*.054);
    c.globalAlpha=fade*s;line(c,a,b,colors[i],k*.018);
    line(c,a,b,'#efffff',k*.005);
   }
   c.globalAlpha=1;
  });
  paths.forEach(([p],i)=>{
   const age=t-impact[i],size=mix(.133,.051,ease(age,-.43,0)),r=p.k*size;
   if((age<0&&p.depth>0)!==far)return;
   if(age>=0){
    // Strap closes across the cuff, or across the chest harness.
    const span=r*(i===2?4.1:1.9)*ease(age,0,.14);
    line(c,[p[0]-span,p[1]],[p[0]+span,p[1]],'#0a162f',r*1.01);
    line(c,[p[0]-span,p[1]],[p[0]+span,p[1]],colors[i],r*.61);
   }
   watch(c,p,r,i,t);dock(c,p,r,i,age);
  });
 }
 pass(true);rider.draw();pass(false);
 const vignette=c.createRadialGradient(w/2,h/2,.27*Math.min(w,h),w/2,h/2,.57*Math.hypot(w,h));
 vignette.addColorStop(0,'#07092100');vignette.addColorStop(1,'#040820aa');
 c.fillStyle=vignette;c.fillRect(0,0,w,h);
 const zoom=ease(t,6.93,7.45);
 if(zoom){
  c.globalAlpha=zoom;
  for(let i=0;i<66;i++){
   const a=i*tau/66,r=Math.hypot(w,h),d=(.13+.28*sin(i*4+t*6)**2)*r;
   line(c,[w/2+d*cos(a),h/2+d*sin(a)],[w/2+r*cos(a),h/2+r*sin(a)],i%2?'#79f8ff9a':'#fee8c369',1+i%4);
  }
  halo(c,w/2,h/2,Math.hypot(w,h)*zoom,'#adfffe');
 }
 c.restore();
}
