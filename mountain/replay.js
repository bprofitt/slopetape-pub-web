const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),g=canvas.getContext('2d');
const {track,turns}=turnReview,drop=[0,5.29,8.14,9.56,10.42,12.02,13.32,13.88];
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),mix=(a,b,f)=>a+(b-a)*f;
const sin=Math.sin,cos=Math.cos,pi=Math.PI;
// Relative front-boot tilt proxy at 25 Hz, referenced to walking, not the snow.
// The rear is an illustrative delay of yaw only. No rear samples exist for 54.
const leanSeries=[
 -26,-26,-26,-25,-24,-22,-21,-19,-18,-16,-14,-12,-10,-8,-6,-4,-2,-1,1,2,4,
 5,5,6,7,7,7,8,8,9,9,10,11,12,13,14,16,18,20,22,23,24,
 25,25,26,27,29,31,32,32,33,33,34,34,35,35,36,36,35,34,33,33,32,
 32,31,30,29,28,27,27,26,26,25,25,24,24,24,24,24,23,22,21,20,19,
 19,18,17,16,16,16,16,16,16,16,16,15,14,14,15,15,16,16,17,17,18,
 18,18,18,19,19,19,19,20,20,20,19,18,17,15,13,11,10,8,7,6,6,
 6,6,6,6,6,6,7,9,10,12,13,13,13,12,11,9,8,7,7,7,7,
 7,6,5,4,2,1,0,-2,-2,-3,-3,-4,-5,-5,-6,-7,-8,-9,-11,-12,-13,
 -14,-15,-16,-16,-16,-17,-17,-17,-17,-17,-17,-16,-16,-15,-14,-14,-13,-12,-11,-11,-10,
 -9,-8,-7,-6,-5,-4,-3,-3,-3,-2,-2,-2,-1,0,1,1,2,2,2,3,3,
 3,3,3,3,3,3,3,4,4,5,6,6,6,6,6,6,6,7,7,8,8,
 8,8,8,8,8,9,9,10,11,12,13,13,13,12,12,11,11,12,12,12,13,
 13,13,13,13,13,13,14,15,16,18,19,21,23,24,26,27,28,29,29,30,30,
 29,30,30,31,32,33,34,35,36,37,38,38,39,39,39,39,38,38,37,37,36,
];
const lagSamples={53:8,55:1};
function signals(v,f){
 const index=f*v.yaw.length, lag=lagSamples[v.n];
 const rear=lag===undefined || index+1e-8<lag ? null : Math.abs(sample(v.yaw,index-lag));
 const lean=sample(leanSeries,25*v.start+index);
 // Forward regular stance: the left rail is the heel edge. Require both
 // the motion-assisted bend and the observed lean polarity to support the label.
 const t=v.start+v.duration*f;
 const bend=course(t+.4)-course(t-.4);
 const edge=Math.abs(lean)<=7?'Transition':lean>7&&bend>.035?'Heel':lean< -7&&bend<-.035?'Toe':'Uncertain';
 const color=edge==='Heel'?'#13ebc9':edge==='Toe'?'#ff3898':'#f6fbff';
 return {front:v.rate(f),rear,lean,edge,color};
}
// Horizontal motion corrections in mm, every 40 ms from the first fix.
// Derived offline from timestamp-paired front-watch acceleration and gyro.
// Every fiftieth pair is zero. No simulated stream enters this path.
const motionOffsets=[
 [0,0],[41,41],[82,79],[121,114],[160,145],[197,174],[234,200],[269,224],[304,246],[337,267],
 [369,285],[400,302],[430,318],[457,333],[481,346],[503,358],[522,369],[537,379],[549,387],[557,394],
 [563,399],[565,403],[565,406],[563,407],[558,406],[551,404],[542,402],[531,398],[517,393],[501,387],
 [483,380],[462,372],[440,363],[416,353],[390,342],[363,329],[336,315],[308,299],[280,283],[253,264],
 [225,245],[199,224],[173,203],[149,180],[125,156],[102,132],[80,107],[59,82],[38,55],[19,28],
 [0,0],[-18,-28],[-35,-56],[-51,-84],[-66,-111],[-81,-137],[-94,-163],[-107,-188],[-120,-211],[-131,-234],
 [-142,-255],[-152,-276],[-161,-295],[-169,-313],[-175,-331],[-179,-347],[-182,-363],[-183,-377],[-182,-390],[-180,-402],
 [-176,-412],[-171,-420],[-165,-427],[-158,-431],[-150,-433],[-142,-433],[-133,-431],[-124,-427],[-115,-421],[-105,-413],
 [-96,-403],[-87,-390],[-79,-376],[-70,-360],[-63,-342],[-55,-323],[-49,-303],[-42,-282],[-37,-260],[-31,-237],
 [-27,-214],[-22,-191],[-18,-168],[-15,-146],[-12,-123],[-9,-101],[-6,-80],[-4,-59],[-2,-39],[-1,-19],
 [0,0],[1,18],[1,34],[2,48],[2,60],[3,71],[4,81],[5,88],[7,95],[9,100],
 [11,104],[14,106],[17,108],[20,108],[23,107],[27,105],[30,101],[34,97],[37,91],[41,84],
 [44,76],[47,67],[51,58],[54,48],[57,37],[60,27],[63,16],[66,6],[68,-5],[71,-14],
 [73,-24],[76,-32],[77,-40],[78,-46],[78,-52],[77,-56],[75,-60],[71,-62],[66,-63],[61,-62],
 [55,-61],[49,-58],[43,-54],[37,-50],[32,-45],[26,-39],[21,-33],[16,-26],[11,-18],[6,-10],
 [0,0],[-6,9],[-12,17],[-19,23],[-26,29],[-33,33],[-41,37],[-49,40],[-57,43],[-65,45],
 [-72,47],[-78,48],[-83,48],[-88,48],[-92,48],[-96,47],[-99,46],[-103,45],[-106,44],[-110,43],
 [-114,43],[-118,43],[-121,44],[-124,44],[-125,44],[-127,45],[-127,45],[-127,45],[-126,46],[-125,46],
 [-124,47],[-123,48],[-121,49],[-119,50],[-116,51],[-113,51],[-109,52],[-104,51],[-98,51],[-91,50],
 [-83,48],[-76,46],[-67,43],[-59,39],[-51,36],[-42,31],[-34,26],[-25,20],[-17,14],[-8,7],
 [0,0],[8,-7],[16,-13],[24,-20],[31,-26],[38,-32],[45,-38],[51,-44],[56,-49],[60,-54],
 [63,-58],[66,-60],[67,-62],[67,-62],[67,-62],[66,-60],[66,-58],[65,-56],[64,-53],[63,-50],
 [62,-47],[62,-43],[61,-39],[60,-35],[58,-30],[57,-25],[55,-19],[53,-13],[51,-7],[49,-1],
 [47,6],[44,12],[42,18],[40,23],[37,28],[35,32],[33,35],[31,37],[30,39],[28,40],
 [27,41],[25,41],[23,41],[20,40],[17,38],[14,35],[11,30],[8,25],[6,18],[3,10],
 [0,0],[-3,-10],[-6,-18],[-10,-25],[-14,-31],[-18,-35],[-22,-39],[-27,-41],[-31,-42],[-36,-41],
 [-40,-40],[-44,-37],[-48,-34],[-53,-29],[-57,-24],[-60,-18],[-64,-12],[-67,-5],[-70,3],[-73,10],
 [-75,18],[-77,27],[-78,35],[-80,43],[-82,51],[-83,59],[-84,66],[-86,72],[-87,78],[-87,82],
 [-88,86],[-88,88],[-88,90],[-87,90],[-86,90],[-84,89],[-82,87],[-80,85],[-77,82],[-73,79],
 [-69,76],[-64,72],[-58,67],[-53,62],[-46,56],[-39,49],[-32,41],[-25,32],[-17,22],[-9,12],
 [0,0],[9,-12],[18,-25],[26,-37],[35,-49],[43,-60],[51,-71],[58,-80],[65,-88],[70,-94],
 [75,-98],[79,-101],[82,-102],[84,-102],[86,-100],[86,-96],[86,-91],[84,-84],[82,-76],[79,-66],
 [75,-55],[70,-44],[65,-31],[59,-19],[53,-6],[48,6],[42,17],[37,27],[32,36],[28,43],
 [24,49],[21,54],[18,59],[16,62],[14,64],[12,66],[11,67],[9,67],[9,66],[8,65],
 [8,63],[8,60],[9,56],[10,52],[11,47],[12,41],[12,35],[11,28],[9,20],[5,11],
 [0,0],
];
function gps(t){
 let i=clamp(Math.floor((t+.87)/2),0,6),k=(t-track[i][0])/2;
 // Cubic interpolation through each fix with one-sided end tangents.
 const point=[2,1,0].map(j=>{
  const val=n=>j?track[n][j]:-drop[n];
  const a=val(i),b=val(i+1),m=i?(b-val(i-1))/2:b-a,n=i<6?(val(i+2)-a)/2:b-a;
  return mix(a,b,k*k*(3-2*k))+k*(1-k)*((1-k)*m-k*n);
 });
 const index=clamp((t-track[0][0])*25,0,motionOffsets.length-1);
 const a=motionOffsets[Math.floor(index)],b=motionOffsets[Math.ceil(index)];
 for(let j=0;j<2;j++)point[j]+=mix(a[j],b[j],index%1)/1000;
 return point;
}
// These eight local fixes run downhill along +X after the coordinate swap.
function course(t){
 const p=gps(t-.22),q=gps(t+.22);
 return Math.atan2(q[1]-p[1],q[0]-p[0]);
}
// Use only the original GPS chords for the independent comparator. The
// motion-assisted path already contains gyro data and would mix the inputs.
const chords=track.slice(1).map(([time,y,x],i)=>{
 const [t,u,w]=track[i];
 return {mid:(t+time)/2,angle:Math.atan2(y-u,x-w)};
});
const wrap=r=>Math.atan2(sin(r),cos(r));
function gpsBearing(t){
 const i=chords.findIndex(c=>c.mid>=t);
 if(i<0)return chords.at(-1).angle;
 if(!i)return chords[0].angle;
 const a=chords[i-1],b=chords[i];
 return a.angle+wrap(b.angle-a.angle)*(t-a.mid)/(b.mid-a.mid);
}
function headingChange(v,f){
 const entry=gpsBearing(v.start);
 const travel=wrap(gpsBearing(v.start+f*v.duration)-entry);
 const boot=sample(v.rotation,f*v.yaw.length);
 return {travel,boot,gap:wrap(boot-travel),entry};
}
turns.forEach((v,i)=>{
 v.rotation=[0];
 for(const rate of v.yaw)v.rotation.push(v.rotation.at(-1)+rate*pi/(180*25));
 v.color=['#17e5cb','#ffcf59','#ff61ae'][i];v.ink=['#007869','#ad5900','#c6146c'][i];
 v.peak=Math.max(...v.yaw.map(Math.abs));v.pt=v.yaw.map(Math.abs).indexOf(v.peak)/25;
 const [x,y]=gps(v.start),a=course(v.start);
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
 if(mode==='rider'||mode==='chase'){
  let v=ghost?focus:active();
  const f=local(v);
  center=v.pos(f);
  scale=Math.min(W*.32,H*(mode==='rider'?.33:.19))*zoom;
  cy=H*(mode==='chase'?.51:.60);
  if(mode==='chase'){
   angle=pi/2-pose(v).heading*pi/180+orbitOffset;
  }
  return
 }
 let pts=views.flatMap(v=>[0,.25,.5,.75,1].map(v.pos));
 let a=pts;
 center=[0,1,2].map(i=>a.reduce((s,p)=>s+p[i],0)/a.length);
 scale=1;cy=0;
 let [dx,dy]=[0,1].map(i=>Math.max(...a.map(p=>Math.abs(proj(p)[i]-(i?0:W/2)))));
 scale=zoom*Math.min(W*.375/Math.max(dx,1),H*.285/Math.max(dy,1),W/12,H/9);
 cy=H*.56;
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
 poly(pts,'#ffffffea',6);poly(pts,'#536886aa',3);

 g.setLineDash([]);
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
function sample(a,i){i=clamp(i,0,a.length-1);return mix(a[Math.floor(i)],a[Math.ceil(i)],i%1)}
let orbitOffset=0;
function displaySize(){
 return mode==='chase'||mode==='rider'?1:clamp((ghost?36:28)/scale,1,ghost?3:5);
}
// The GPS-anchored motion path supplies travel heading. Yaw rate stays on the gauges.
// The walking-derived polarity is positive on the regular heelside bends.
function attitude(v,f,reading){
 const t=v.start+f*v.duration;
 const p=gps(t-.2),q=gps(t+.2);
 const grade=Math.atan(ghost?-.13:clamp((q[2]-p[2])/(q[0]-p[0]),-.32,0));
 const heading=(course(t)-(ghost?course(v.start):0))*180/pi;
 return {roll:-reading.lean,heading,grade};
}
function pose(v){
 const f=local(v),reading=signals(v,f);
 return {...attitude(v,f,reading),instruments:$('plane').getAttribute('aria-pressed')==='true'?reading:null};
}
// Sweep the plane's transverse centre line through elapsed samples only.
// Rebuild at every seek so rewinding removes the future, even in Linked.
function section(v,f){
 const r=signals(v,f),a=attitude(v,f,r);
 const {P}=deckFrame(v.pos(f),a.heading*pi/180,a.roll*pi/180,a.grade,displaySize());
 return {left:P([0,.52,.015]),right:P([0,-.52,.015]),color:r.color,edge:r.edge};
}
function ribbon(v){
 const n=v.yaw.length,end=local(v)*n;
 if(end<=0)return;
 const prev=section(v,0);
 let left=proj(prev.left),right=proj(prev.right);
 const rails=[[],[]],strips=[];
 for(let i=1;i<=Math.ceil(end);i++){
  const next=section(v,Math.min(i,end)/n),l=proj(next.left),r=proj(next.right);
  const corners=[left,right,r,l];
  poly(corners,next.color+'a6');
  poly([...corners,left],next.color+'99',.8);
  if(i%5===0)poly([l,r],'#11284960',1);
  rails[0].push(left);rails[1].push(right);
  strips.push([left,l,right,r,next.color,next.edge]);
  left=l;right=r;
 }
 rails[0].push(left);rails[1].push(right);
 for(const rail of rails)poly(rail,'#0c2947',3.6);
 for(const [a,b,c,d,color,edge] of strips){
  poly([a,b],color,edge==='Heel'?2.8:1.2);
  poly([c,d],color,edge==='Toe'?2.8:1.2);
 }
}
function headingGuides(v){
 const f=local(v),d=headingChange(v,f);
 const [x,y,z]=v.pos(f),start=proj([x,y,z+.04]);
 const origin=d.entry-(ghost?course(v.start):0);
 for(const [delta,ink,length] of [[d.travel,'#ffffff',2.45],[d.boot,'#ffbc52',1.95]]){
  const u=origin+delta,L=length*displaySize();
  const dx=L*cos(u),dy=L*sin(u);
  const end=proj([x+dx,y+dy,z+.04+dx*Math.tan(attitude(v,f,{lean:0}).grade)]);
  poly([start,end],'#10182d',5);
  poly([start,end],ink,2.5);
  dot(end,4.5,'#10182d');dot(end,2.8,ink);
 }
}
function readout(v){
 const r=signals(v,local(v));
 const direction=r.edge==='Heel'||r.edge==='Toe'?'Likely '+r.edge.toLowerCase()+'side':r.edge;
 const d=headingChange(v,local(v));
 const deg=r=>Math.round(r*180/pi)+'°';
 $('bootYaw').textContent=deg(d.boot);
 $('gpsBend').textContent=deg(d.travel);
 $('difference').textContent=deg(d.gap);
 $('which').textContent='Turn '+v.n;
 $('lean').style.color=r.color;
 $('lean').textContent=' · Boot lean ≈ '+Math.round(Math.abs(r.lean))+'° · '+direction;
 for(const id of ['front','rear']){
  const value=r[id];
  $(id).textContent=value===null?'—':Math.round(value)+'°/s';
  $(id+'Bar').style.width=100*clamp(value/60,0,1)+'%';
 }
 for(const b of $('rows').children)b.setAttribute('aria-pressed',+b.dataset.turn===v.n);
}
function draw(){
 camera();scenery();g.save();
 const single=mode==='chase'||mode==='rider';
 if(single){g.beginPath();g.rect(0,H*clamp(.27-.17*pitch,.03,.24)*1.12,W,H);g.clip()}
 const visible=single&&ghost?[focus]:views;
 visible.forEach(trail);
 if($('ribbon').getAttribute('aria-pressed')==='true')visible.forEach(ribbon);
 g.restore();if(!single)views.forEach(peak);
 const v=ghost?focus:active();
 headingGuides(v);
 (single?[v]:ghost?views:[active()]).forEach(rider);
 readout(v);
 $('seek').value=phase*10000;$('seek').setAttribute('aria-valuetext',ghost?Math.round(phase*100)+' percent':(phase*11.76).toFixed(2)+' seconds');$('time').textContent=ghost?(phase*100).toFixed(1)+'%':(phase*11.76).toFixed(1)+' s';

}
function setCamera(m){
 $('ghost').setAttribute('aria-pressed',ghost&&m!=='chase'&&m!=='rider');
 mode=m;orbitOffset=.38;angle=m==='rider'?-.54:m==='top'?0:ghost?-.34:-.12;pitch=m==='rider'?.31:m==='top'?pi/2:m==='chase'?.81:.77;zoom=1;
 ['rider','orbit','top','chase'].forEach(id=>$(id).setAttribute('aria-pressed',m===id));draw()
}
let raf;function pause(){
 cancelAnimationFrame(raf);
 playing=false;$('play').textContent='▶';$('play').setAttribute('aria-label','Play')
}
function setup(compare){
 pause();initial=true;ghost=compare;focus=turns[0];views=ghost?[turns[0],turns[2]]:turns;phase=ghost?.47:.38;
 $('ghost').setAttribute('aria-pressed',ghost);$('run').setAttribute('aria-pressed',!ghost);
 $('rows').replaceChildren();let svg='';
 for(let v of views){
  let b=document.createElement('button');b.className='card';b.style.setProperty('--c',v.color);
  b.dataset.turn=v.n;
  const lag=lagSamples[v.n],hint=lag?'Rear +'+lag*40+' ms':'Front only';
  b.innerHTML='Peak '+v.n+' · '+v.pt.toFixed(2)+' s<span>'+hint+'</span>';
  b.setAttribute('aria-label','Jump to turn '+v.n+' peak at '+v.pt.toFixed(2)+' seconds. '+hint);
  b.onclick=()=>{pause();initial=false;focus=v;phase=ghost?v.pt/v.duration:(v.start+v.pt)/11.76;draw()};
  $('rows').append(b);
  let points=v.yaw.map((r,i)=>[1000*(ghost?i/v.yaw.length:(v.start+i/25)/11.76),48-Math.abs(r)*.74].join(',')).join(' ');
  if(lag){
   // Crop at the recorded turn boundary. Never extend a lag into the next turn.
   const delayed=v.yaw.slice(0,-lag).map((r,i)=>[1000*(ghost?(i+lag)/v.yaw.length:(v.start+(i+lag)/25)/11.76),48-Math.abs(r)*.74].join(',')).join(' ');
   svg+='<polyline points="'+delayed+'" stroke="'+v.color+'" stroke-width="1.8" stroke-dasharray="4 4" vector-effect="non-scaling-stroke" fill="none"/>';
  }
  svg+='<polyline points="'+points+'" stroke="'+v.color+'" stroke-width="2.5" vector-effect="non-scaling-stroke" fill="none"/>'
 }
 document.querySelector('svg').innerHTML=svg;setCamera('chase')
}
function tick(now){
 if(!playing)return;
 phase=Math.min(1,phase+(now-last)*Number($('speed').value)/(ghost?4240:11760));last=now;draw();
 if(phase===1)pause();else raf=requestAnimationFrame(tick)
}
$('play').onclick=()=>{if(playing)return pause();if(initial||phase>=1)phase=0;initial=false;playing=true;last=performance.now();$('play').textContent='Ⅱ';$('play').setAttribute('aria-label','Pause');raf=requestAnimationFrame(tick)};
$('seek').oninput=e=>{pause();initial=false;phase=e.target.value/10000;draw()};
for(const id of ['plane','ribbon'])$(id).onclick=()=>{$(id).setAttribute('aria-pressed',$(id).getAttribute('aria-pressed')!=='true');draw()};
$('ghost').onclick=()=>{if(!ghost)setup(true);setCamera('orbit')};$('run').onclick=()=>setup(false);
for(let id of ['rider','orbit','top','chase','reset'])$(id).onclick=()=>setCamera(id==='reset'?'chase':id);
function magnify(k){zoom=clamp(zoom*k,.55,4);draw()}
$('plus').onclick=()=>magnify(1.25);$('minus').onclick=()=>magnify(.8);
canvas.onwheel=e=>{if(!e.ctrlKey)return;e.preventDefault();magnify(Math.exp(-e.deltaY*.001))};
const touch=new Map(),dist=()=>{let [a,b]=touch.values();return Math.hypot(a.x-b.x,a.y-b.y)};
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);touch.set(e.pointerId,e)};
canvas.onpointermove=e=>{
 let prev=touch.get(e.pointerId);if(!prev)return;
 if(touch.size===2){let d=dist();touch.set(e.pointerId,e);magnify(dist()/Math.max(1,d));return}
 if(mode==='chase')orbitOffset+=(e.x-prev.x)*.009;else angle+=(e.x-prev.x)*.009;pitch=clamp(pitch+(e.y-prev.y)*.007,.27,pi/2);
 if(mode!=='rider'&&mode!=='chase')mode='orbit';['rider','orbit','top','chase'].forEach(id=>$(id).setAttribute('aria-pressed',mode===id));
 touch.set(e.pointerId,e);draw()
};
canvas.onlostpointercapture=e=>touch.delete(e.pointerId);
function size(){W=canvas.clientWidth;H=canvas.clientHeight;let d=Math.min(devicePixelRatio,2);canvas.width=W*d;canvas.height=H*d;g.scale(d,d)}
size();setup(true);new ResizeObserver(()=>{size();draw()}).observe(canvas);

document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
canvas.onkeydown=e=>{
 if(!e.key.startsWith('Arrow'))return;
 e.preventDefault();if(mode==='top')setCamera('orbit');
 const step=e.key==='ArrowRight'?.12:e.key==='ArrowLeft'?-.12:0;
 if(mode==='chase')orbitOffset+=step;else angle+=step;
 pitch=clamp(pitch+(e.key==='ArrowUp'?.12:e.key==='ArrowDown'?-.12:0),.27,pi/2);draw()
};
