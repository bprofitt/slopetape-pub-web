const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),g=canvas.getContext('2d');
const {track,turns}=turnReview,drop=[0,5.29,8.14,9.56,10.42,12.02,13.32,13.88];
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),mix=(a,b,f)=>a+(b-a)*f;
const sin=Math.sin,cos=Math.cos,pi=Math.PI;
function gps(t){
 let i=clamp(Math.floor((t+.87)/2),0,6),k=(t-track[i][0])/2;
 // Cubic interpolation through each fix with one-sided end tangents.
 return [2,1,0].map(j=>{
  const val=n=>j?track[n][j]:-drop[n];
  const a=val(i),b=val(i+1),m=i?(b-val(i-1))/2:b-a,n=i<6?(val(i+2)-a)/2:b-a;
  return mix(a,b,k*k*(3-2*k))+k*(1-k)*((1-k)*m-k*n);
 });
}
turns.forEach((v,i)=>{
 v.color=['#17e5cb','#ffcf59','#ff61ae'][i];v.ink=['#007869','#ad5900','#c6146c'][i];
 v.peak=Math.max(...v.yaw.map(Math.abs));v.pt=v.yaw.map(Math.abs).indexOf(v.peak)/25;
 const [x,y]=gps(v.start),[u,w]=gps(v.start+.01),a=Math.atan2(w-y,u-x);
 v.pos=f=>{
  let p=gps(v.start+v.duration*f);
  if(!ghost)return p;
  const X=p[0]-x,Y=p[1]-y,d=X*cos(a)+Y*sin(a);
  return [d,Y*cos(a)-X*sin(a),-.13*d];
 };
 v.rate=f=>{let k=clamp(f*(v.yaw.length),0,v.yaw.length-1);return Math.abs(mix(v.yaw[Math.floor(k)],v.yaw[Math.ceil(k)],k%1))};
});
let initial=true;let focus=turns[0];let W,H,ghost=true,views,phase=.47,playing=false,last=0,mode='orbit',angle,pitch,zoom,center,scale,cy;
function local(v){return ghost?phase:clamp((phase*11.76-v.start)/v.duration,0,1)}
function active(){return turns.find(v=>v.start+v.duration>phase*11.76)||turns[2]}
function proj([x,y,z]){
 x-=center[0];y-=center[1];z-=center[2];
 return [W*.5+scale*(x*cos(angle)-y*sin(angle)),cy-scale*((x*sin(angle)+y*cos(angle))*sin(pitch)+z*cos(pitch))];
}
function camera(){
 if(mode==='rider'){
  let v=ghost?focus:active();
  center=v.pos(local(v));center[2]+=.74;scale=Math.min(W*.405,H*.34)*zoom;cy=H*.54;
  return
 }
 let pts=views.flatMap(v=>[0,.25,.5,.75,1].map(v.pos));
 let a=mode==='chase'?views.map(v=>v.pos(local(v))):pts;
 center=[0,1,2].map(i=>a.reduce((s,p)=>s+p[i],0)/a.length);
 if(mode==='chase'){
  let v=ghost?turns[0]:active(),f=local(v),p=v.pos(Math.max(0,f-.06)),q=v.pos(Math.min(1,f+.06));
  angle=pi/2-Math.atan2(q[1]-p[1],q[0]-p[0]);
 }
 scale=1;cy=0;
 let [dx,dy]=[0,1].map(i=>Math.max(...a.map(p=>Math.abs(proj(p)[i]-(i?0:W/2)))));
 scale=zoom*Math.min(W*.375/Math.max(dx,mode==='chase'?6:1),H*.285/Math.max(dy,mode==='chase'?5:1),W/12,H/9);
 cy=H*(mode==='chase'?.63:.56);
}
function poly(p,c,line=0){
 g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
 if(line){g.strokeStyle=c;g.lineWidth=line;g.stroke()}else{g.closePath();g.fillStyle=c;g.fill()}
}
function dot([x,y],r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*pi);g.fill()}
function gradient(y,h,c,d){let b=g.createLinearGradient(0,y,0,h);b.addColorStop(0,c);b.addColorStop(1,d);return b}
function scenery(){
 let sky=mode==='top'?0:clamp(.27-.17*pitch,.03,.24)*H;
 g.fillStyle=gradient(0,H,'#b2d8fa','#f4faff');g.fillRect(0,0,W,H);
 if(sky){
  g.fillStyle=gradient(0,sky,'#70b5ec','#ffcfcb');g.fillRect(0,0,W,sky);
  dot([W*.78,sky*.64],sky*.33,'#fff2cb');
  for(let i=-1;i<13;i++){
   let x=(i/9+.04*sin(i*51)+.055*sin(angle))*W,y=sky*(.48+.38*sin(49*i)),b=W*(.09+.05*cos(i*67)),h=sky*1.12;
   poly([[x-b,h],[x,y],[x+b,h]],'#7195c6');
   poly([[x,y],[x+b,h],[x+b*.25,h]],'#506ea8');
   poly([[x,y],[x-b*.72,mix(y,h,.72)],[x-b*.23,mix(y,h,.5)],[x-b*.32,mix(y,h,.82)],[x+b*.15,mix(y,h,.37)]],'#f4fcff');
   poly([[x,y],[x+b*.18,mix(y,h,.55)],[x+b*.34,mix(y,h,.46)],[x+b*.75,mix(y,h,.75)]],'#abc9ef');
  }
  g.fillStyle=gradient(sky*.86,H,'#deedff','#b3d5f3');poly([[0,sky*.88],[W*.26,sky*1.13],[W,sky*.87],[W,H],[0,H]],g.fillStyle);
 }
 g.save();g.beginPath();g.rect(0,sky*1.12,W,H);g.clip();
 let floor=(x,y)=>proj([x,y,center[2]-.13*(x-center[0])-.3]);
 for(let i=-55;i<=55;i++){
  let d=i*(ghost?1.5:4);
  poly([floor(-120,d),floor(190,d)],i%5?'#ffffff46':'#ffffff94',i%5?1:1.6);
  if(i%3===0)poly([floor(d,-120),floor(d,120)],'#799bc324',1);
 }
 g.restore();g.save();let trees=[];
 for(let i=0;i<130;i++){
  let x=(ghost?18:55)+(ghost?42:99)*sin(i*17.88),y=(i%2?1:-1)*((ghost?14:23)+10*sin(i*42.1)**2)+(ghost?6:0);
  let [u,v]=floor(x,y),size=scale*(1.55+3*sin(i*16.1)**2);
  if(u>-size&&u<W+size&&v>sky*1.12&&v<H+size)trees.push([u,v,size]);
 }
 trees.sort((a,b)=>a[1]-b[1]).forEach(([x,y,s])=>{
  let h=s*cos(pitch),w=s*.28;
  poly([[x-w,y],[x+w,y],[x+s,y+s*.36]],'#739bcc52');
  for(let j=0;j<3;j++){
   let r=w*(1-.2*j),b=y-h*.25*j,t=b-h*.57;
   poly([[x-r,b],[x,t],[x+r,b],[x,b+r*.6]],'#326383');
   poly([[x,t],[x+r,b],[x,b+r*.6]],'#1b3e60');
   poly([[x,t],[x-r*.84,mix(t,b,.84)],[x,mix(t,b,.68)],[x+r*.65,mix(t,b,.65)]],'#f3fcff');
  }
 });
 g.restore();
}
function trail(v){
 let pts=Array.from({length:101},(_,i)=>proj(v.pos(i/100)));
 if(ghost&&v.n===55)g.setLineDash([9,6]);
 poly(pts,'#ffffffea',11);poly(pts,v.ink,7);

 poly(pts,v.color,4);g.setLineDash([]);
 for(let [t] of track)if(t>v.start&&t<v.start+v.duration){
  let p=proj(v.pos((t-v.start)/v.duration));dot(p,5,v.ink);dot(p,3,'white');
 }
}
function tag(x,y,label,c){
 g.font='bold 13px Space, sans-serif';let w=g.measureText(label).width+18;
 x=clamp(x,w/2+3,W-w/2-3);y=clamp(y,14,H-16);
 g.fillStyle='#0c1932';g.beginPath();g.roundRect(x-w/2,y-13,w,26,6);g.fill();g.textAlign='center';g.fillStyle=c;g.fillText(label,x,y+5);
}
function peak(v){
 let [x,y]=proj(v.pos(v.pt/v.duration)),r=9;
 poly([[x,y-r],[x+r,y],[x,y+r],[x-r,y]],v.ink);dot([x,y],4,'white');
 if(x<0||x>W||y<0||y>H)return;
 let b=y+(v.n===55&&y<H-50?33:-32);
 if(Math.abs(local(v)-v.pt/v.duration)<.04){g.strokeStyle=v.ink;g.lineWidth=2;g.beginPath();g.arc(x,y,21,0,2*pi);g.stroke()}
 poly([[x,y],[x,b]],v.ink,1.5);tag(x,b,v.n+'  ·  '+v.pt.toFixed(2)+' s',v.color);
}
// Display angles are relative to the boot frame and an arbitrary entry heading.
const yawHistory=[0];
for(const turn of turns)for(const y of turn.yaw)yawHistory.push(yawHistory.at(-1)+y/25);
function sample(a,i){i=clamp(i,0,a.length-1);return mix(a[Math.floor(i)],a[Math.ceil(i)],i%1)}
function pose(v){
 const k=25*(v.start+local(v)*v.duration);
 return {roll:0,heading:sample(yawHistory,k)-sample(yawHistory,ghost?v.start*25:0)};
}
function draw(){
 camera();scenery();g.save();
 if(mode==='rider'){g.beginPath();g.rect(0,H*clamp(.27-.17*pitch,.03,.24)*1.12,W,H);g.clip()}
 views.forEach(trail);g.restore();if(mode!=='rider')views.forEach(peak);
 const v=ghost?focus:active();
 (mode==='rider'?[v]:ghost?views:[active()]).forEach(rider);
 $('seek').value=phase*10000;$('seek').setAttribute('aria-valuetext',ghost?Math.round(phase*100)+' percent':(phase*11.76).toFixed(2)+' seconds');$('time').textContent=ghost?(phase*100).toFixed(1)+'%':(phase*11.76).toFixed(1)+' s';

}
function setCamera(m){
 mode=m;angle=m==='rider'?-.54:m==='top'?0:ghost?-.34:-.12;pitch=m==='rider'?.31:m==='top'?pi/2:m==='chase'?.56:.77;zoom=1;
 ['rider','orbit','top','chase'].forEach(id=>$(id).setAttribute('aria-pressed',m===id));draw()
}
let raf;function pause(){
 cancelAnimationFrame(raf);
 playing=false;$('play').textContent='▶';$('play').setAttribute('aria-label','Play')
}
function setup(compare){
 pause();initial=true;ghost=compare;focus=turns[0];views=ghost?[turns[0],turns[2]]:turns;phase=ghost?.60:.38;
 $('ghost').setAttribute('aria-pressed',ghost);$('run').setAttribute('aria-pressed',!ghost);
 $('rows').replaceChildren();let svg='';
 for(let v of views){
  let b=document.createElement('button');b.className='card';b.style.setProperty('--c',v.color);
  b.innerHTML='Peak '+v.n+' · <span>'+v.pt.toFixed(2)+' s</span>';
  b.setAttribute('aria-label','Jump to turn '+v.n+' peak at '+v.pt.toFixed(2)+' seconds');
  b.onclick=()=>{pause();initial=false;focus=v;phase=ghost?v.pt/v.duration:(v.start+v.pt)/11.76;draw()};
  $('rows').append(b);
  let points=v.yaw.map((r,i)=>[1000*(ghost?i/v.yaw.length:(v.start+i/25)/11.76),48-Math.abs(r)*.74].join(',')).join(' ');
  svg+='<polyline points="'+points+'" stroke="'+v.color+'" stroke-width="2.5" vector-effect="non-scaling-stroke" fill="none"/>'
 }
 document.querySelector('svg').innerHTML=svg;setCamera(ghost?'orbit':'rider')
}
function tick(now){
 if(!playing)return;
 phase=Math.min(1,phase+(now-last)*Number($('speed').value)/(ghost?4240:11760));last=now;draw();
 if(phase===1)pause();else raf=requestAnimationFrame(tick)
}
$('play').onclick=()=>{if(playing)return pause();if(initial||phase>=1)phase=0;initial=false;playing=true;last=performance.now();$('play').textContent='Ⅱ';$('play').setAttribute('aria-label','Pause');raf=requestAnimationFrame(tick)};
$('seek').oninput=e=>{pause();initial=false;phase=e.target.value/10000;draw()};
$('ghost').onclick=()=>setup(true);$('run').onclick=()=>setup(false);
for(let id of ['rider','orbit','top','chase','reset'])$(id).onclick=()=>setCamera(id==='reset'?'orbit':id);
function magnify(k){zoom=clamp(zoom*k,.55,4);draw()}
$('plus').onclick=()=>magnify(1.25);$('minus').onclick=()=>magnify(.8);
canvas.onwheel=e=>{if(!e.ctrlKey)return;e.preventDefault();magnify(Math.exp(-e.deltaY*.001))};
const touch=new Map(),dist=()=>{let [a,b]=touch.values();return Math.hypot(a.x-b.x,a.y-b.y)};
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);touch.set(e.pointerId,e)};
canvas.onpointermove=e=>{
 let prev=touch.get(e.pointerId);if(!prev)return;
 if(touch.size===2){let d=dist();touch.set(e.pointerId,e);magnify(dist()/Math.max(1,d));return}
 angle+=(e.x-prev.x)*.009;pitch=clamp(pitch+(e.y-prev.y)*.007,.27,pi/2);
 if(mode!=='rider')mode='orbit';['rider','orbit','top','chase'].forEach(id=>$(id).setAttribute('aria-pressed',mode===id));
 touch.set(e.pointerId,e);draw()
};
canvas.onlostpointercapture=e=>touch.delete(e.pointerId);
function size(){W=canvas.clientWidth;H=canvas.clientHeight;let d=Math.min(devicePixelRatio,2);canvas.width=W*d;canvas.height=H*d;g.scale(d,d)}
size();setup(true);new ResizeObserver(()=>{size();draw()}).observe(canvas);

document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
canvas.onkeydown=e=>{
 if(!e.key.startsWith('Arrow'))return;
 e.preventDefault();if(mode!=='rider'&&mode!=='orbit')setCamera('orbit');
 angle+=e.key==='ArrowRight'?.12:e.key==='ArrowLeft'?-.12:0;
 pitch=clamp(pitch+(e.key==='ArrowUp'?.12:e.key==='ArrowDown'?-.12:0),.27,pi/2);draw()
};
