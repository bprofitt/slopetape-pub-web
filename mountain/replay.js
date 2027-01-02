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
 return projectLocal(x-center[0],y-center[1],z-center[2]);
}
// In the local frame X increases downhill. Use the same height profile as
// the fixes for the snow detail and camera, and the same common grade as
// the two aligned traces in Overlay. Never alter the measured positions.
const profile=Array.from({length:71},(_,i)=>gps(track[0][0]+i/5));
function snowZ(x){
 if(ghost)return -.13*x;
 let lo=0,hi=profile.length-1;
 while(hi-lo>1){
  const i=(lo+hi)>>1;
  if(profile[i][0]>x)hi=i;else lo=i;
 }
 const a=profile[lo],b=profile[hi];
 return mix(a[2],b[2],(x-a[0])/(b[0]-a[0]));
}
function singleView(m){
 return m==='rider'||trackingView(m);
}
function alpineView(){
 return mode==='chase'||(singleView(mode)&&mode!=='sky'&&document.documentElement?.hasAttribute('data-preview'));
}
function camera(){
 lensDistance=Infinity;
 if(singleView(mode)){
  let v=ghost?focus:active();
  const f=local(v);
  center=v.pos(f);
  scale=Math.min(W*.32,H*(mode==='rider'?.315:.23))*zoom;
  cy=H*(mode==='rider'?.696:mode==='sky'?.53:.605);
  if(W<=600 && H<250){
   // Reserve the camera and Linked controls in a short embedded view.
   cy=H*(mode==='sky'?.51:.61);
   scale=Math.min(scale,Math.max(1,cy-47)/1.78*zoom);
  }else if(W<=850 && H<325){
   // In tablet width the cameras still sit above the rider's helmet.
   scale=Math.min(scale,Math.max(1,H-91)/2.13*zoom);cy=H*.68;
  }
  if(alpineView()){
   cy=.707*H;
   scale=Math.min(W*.28,H*(mode==='rider'?.355:.317))*zoom;
  }
  if(mode!=='rider'){
   const a=ghost?v.pos(0):turns[0].pos(0),b=ghost?v.pos(1):turns.at(-1).pos(1);
   const heading=mode==='chase'||mode==='offset'?pose(v).heading*pi/180:Math.atan2(b[1]-a[1],b[0]-a[0]);
   angle=sightline(mode,heading)+orbitOffset;
  }
  if(mode==='chase'){
   cy=.57*H;
   scale=Math.min(W*.185,H*.194)*zoom;
   followLens(6.4,dx=>snowZ(center[0]+dx)-center[2]);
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
 cameraPath(g,p,c,line);
}
function dot(p,r,c){if(behind(p))return;g.fillStyle=c;g.beginPath();g.arc(p[0],p[1],r,0,2*pi);g.fill()}
function gradient(y,h,c,d){let b=g.createLinearGradient(0,y,0,h);b.addColorStop(0,c);b.addColorStop(1,d);return b}
// A hand-inked horizon for the anonymised turn clips. Its relief is
// decorative only. The separate full descent uses the surveyed ground.
function horizon(){
 if(mode==='chase')return H*clamp(.47-.67*tilt-.25*pitch,.001,.45);
 if(alpineView())return Math.max(.035,Math.min(.545-.185*pitch,(pi/2-pitch)*.7))*H;
 return mode==='top'||mode==='sky'?0:clamp(.325-.204*pitch,.035,.28)*H;
}
// The close-up illustration uses the camera heading for its layered skyline.
// Snow moves in the local metric frame. None of the art changes the track.
function alpineScene(sky){
 const limit=1.12*sky,span=Math.min(W*.64,H),drift=sin(angle-.34);
 g.save();
 g.fillStyle=gradient(0,sky,'#34407c','#ffab72');
 g.fillStyle.addColorStop(.4,'#a565a8');
 g.fillStyle.addColorStop(.67,'#ff838a');
 g.fillRect(0,0,W,H);
 const x=.733*W+drift*.14*span,y=.578*sky,r=Math.min(span*.099,sky*.247);
 const halo=g.createRadialGradient(x,y,0,x,y,5*r);
 halo.addColorStop(0,'#fff6b8');halo.addColorStop(.24,'#ffd382b0');halo.addColorStop(1,'#ff804800');
 g.fillStyle=halo;g.fillRect(0,0,W,limit);
 dot([x,y],r,'#fff3b1');
 // Horizontal streamers pick up the last light above the peaks.
 for(let i=0;i<8;i++){
  g.save();
  g.translate(W*(i*.15-.07)+span*.1*drift,sky*(.36+.2*sin(i*3.93+4)));
  g.scale(span*.0016,sky*.0012);
  ink('M-216 7 L-29 -6 L-4 -5 L32 -13 L127 -11 L66 -8 L120 -8 L-63 7Z M-108 14 L-28 9 L-1 10Z',i%3?'#ffc9a77d':'#ed94ae98');
  g.restore();
 }
 // Two parallax ranges. The sunlit face switches across the valley.
 for(const [spacing,depth,base,shade,snow,light] of [
  [.26,.39,'#a972a2','#815f97','#ffccbd','#efa8b2'],
  [.53,.66,'#50629d','#333d72','#fff2dd','#ffb9b2']
 ]){
  const step=span*spacing;
  for(let i=-Math.ceil(W/(2*step))-2;i<=Math.ceil(W/(2*step))+2;i++){
   const left=W*.5+step*(i-.31+.15*sin(i*8.6)+drift*.77);
   const h=sky*depth*(.8+.28*cos(i*27+.6)+.08*sin(i*11.75));
   g.save();
   g.translate(left,sky*1.04);
   g.scale((i>1?-1:1)*step*.008,h*.01);
   ink('M-120 12 L-83 -29 L-76 -28 L-57 -47 L-39 -50 L-20 -82 L-12 -85 L-3 -100 L2 -98 L17 -80 L23 -79 L33 -67 L37 -69 L49 -54 L60 -48 L68 -37 L78 -42 L138 12Z',base);
   ink('M-3 -99 L-17 -69 L-29 -59 L-50 -29 L-39 -39 L-66 -5 L-39 -19 L-54 1 L11 4 L-6 -19 L-2 -37 L-19 -18 L-2 -54 L-9 -52 L-1 -79Z M-57 -46 L-64 -30 L-82 -12 L-75 -25Z M36 -68 L23 -45 L16 -42 L-6 -13 L13 -25 L6 -9 L43 -21 L30 -35Z',shade);
   ink('M-79 -5 L-49 -26 L-37 -45 L-28 -49 L-17 -67 L-29 -55 L-20 -78 L-3 -99 L-12 -84 L-21 -81 L-40 -50 L-57 -46 L-73 -28 L-54 -39 L-56 -34 L-44 -39 L-53 -22Z M-3 -99 L-17 -65 L-6 -72 L-14 -43 L-1 -67 L-5 -54 L1 -57 L-2 -36 L10 -55 L29 -27 L15 -55 L21 -52 L14 -72 L29 -63 L17 -79 L4 -84Z',light);
   ink('M-13 -84 L-3 -100 L2 -98 L17 -80 L22 -79 L34 -64 L24 -73 L31 -57 L16 -68 L20 -59 L3 -78 L1 -68 L-4 -85 L-16 -71 L-7 -91Z M17 -50 L37 -69 L55 -47 L48 -50 L60 -29 L38 -56 L43 -41 L33 -55 L23 -49 L32 -61Z M-42 -46 L-23 -78 L-38 -49 L-46 -41Z M59 -28 L78 -42 L101 -22 L78 -35 L81 -30Z',snow);
   if(depth>.5){
    ink('M-65 -1 L-43 -17 L-53 -3 L-32 -22 L-22 -27 L-27 -20 L-13 -30 L-23 -11 L-5 -31 L-9 -19 L3 -29 L-3 -10 L25 -21 L17 -11 L40 -27 L55 -19 L46 -30 L79 -16 L121 11 L-97 11Z','#8896c0');
    ink('M-26 -34 L-14 -51 L-22 -35 L-34 -25Z M-38 -12 L-7 -36 L-23 -17Z M-1 -43 L5 -54 L-1 -35Z M5 -9 L12 -22 L20 -24Z M38 -39 L47 -28 L74 -8Z','#bfcee2');
   }
   g.restore();
  }
 }
 // A soft violet tree line separates the shaded valley from the piste.
 const ridge=(f,d)=>sky*(.995-.13*cos(f*6+drift*d)-.052*cos(f*15+drift*d));
 const edge=Array.from({length:108},(_,i)=>[i*W/107,ridge(i/107,1.4)-sky*.037*sin(i*88)**2]);
 poly([[0,limit],...edge,[W,limit]],'#394674');
 const snow=gradient(sky,H,'#fff4ea','#82afe4');
 snow.addColorStop(.23,'#dfeaff');snow.addColorStop(.7,'#b3cff6');
 g.fillStyle=snow;g.fillRect(0,limit,W,H-limit);
 // Banks and small groups of pines, with longer shadows nearer the camera.
 for(const side of [-1,1]){
  g.save();
  g.translate(side===1?0:W,0);g.scale(side,1);
  const off=side*drift*.06*span+.018*span*sin(center[0]*.27+side);
  const bank=t=>limit+sky*(-.225+.78*t+.028*sin(14*t));
  poly([[0,bank(0)],[W*.12,bank(.12)],[W*.24,bank(.24)],[W*.45,limit+sky*.1],[0,limit+sky*.25]],'#d6e5fc');
  poly([[0,bank(0)],[W*.16,bank(.16)],[W*.37,limit+sky*.1],[W*.18,limit+sky*.05],[0,limit]],'#ffede7');
  for(let i=22;i>=0;i--){
   const u=(i+1)/24,f=(.27*u-.034+.027*sin(i*41+side))+off/W;
   const a=f*W,b=bank(f)+sky*(.05+.19*(1-u)),s=sky*(.58-.45*u)*(.48+.48*sin(6.7*i+side)**2);
   if(a<-.3*s)continue;
   g.save();g.translate(a,b);g.scale(s*.01,s*.01);
   ink('M-26 -5 L132 24 L86 20 L108 26 L-26 5Z','#546db736');
   ink('M-3 5 L-3 -7 L-27 -3 L-15 -25 L-22 -22 L-11 -46 L-17 -42 L-7 -65 L-11 -62 L0 -100 L11 -61 L7 -64 L17 -43 L11 -46 L22 -21 L15 -25 L26 -3 L3 -7 L3 5Z',u>.57?'#435b93':'#1c355e');
   ink('M-1 -88 L-7 -68 L-2 -71 L-12 -47 L-7 -49 L-18 -26 L-7 -30 L-22 -9 L2 -19 L-6 -19 L1 -31 L-3 -34 L4 -49 L-3 -50Z','#37789f');
   ink('M0 -101 L-11 -69 L0 -79 L8 -71Z M-8 -63 L-19 -40 L-6 -52 L-8 -48 L2 -57 L14 -50 L9 -62 L-1 -67Z M-12 -40 L-23 -22 L-6 -30 L-3 -38 L4 -34 L3 -40 L-3 -47Z M-13 -25 L-28 -5 L-6 -20Z','#e7effe');
   g.restore();
  }
  g.restore();
 }
 // Brush strokes follow the local slope through a seek, including rewind.
 g.beginPath();g.rect(0,limit,W,H);g.clip();
 const floor=(x,y)=>proj([x,y,mode==='chase'?snowZ(x)-.04:center[2]-.13*(x-center[0])-.04]);
 for(let i=0;i<155;i++){
  const x=center[0]+((i*.76-center[0]%16+16)%16)-8,y=center[1]+((i*3.13-center[1]%16+16)%16)-8;
  const a=floor(x,y),size=.28+1.15*sin(i*21.2)**2;
  poly([a,floor(x+.13,y+.027),floor(x+size,y-.017)],i%3?'#ffffffb9':'#5f87d078');
  if(i%3===0)dot(floor(x+.035,y+.045),1.25,'#ffffffdd');
 }
 for(let i=-16;i<16;i++){
  const d=i*1.1;
  const line=mode==='chase'?Array.from({length:36},(_,k)=>floor(center[0]-16+2*k,d)):[floor(-70,d),floor(160,d)];
  poly(line,i%4?'#ffffff41':'#ffffff98',i%4?1:1.75);
 }
 g.restore();
}
function scenery(){
 const sky=horizon();
 if(alpineView())return alpineScene(sky);
 g.save();g.lineJoin=g.lineCap='round';
 g.fillStyle=gradient(0,H,'#f9fcff','#bfdef8');g.fillRect(0,0,W,H);
 if(sky>0){
  g.fillStyle=gradient(0,sky,'#447aca','#ffb9b6');g.fillRect(0,0,W,sky*1.1);
  const x=W*(.64+.035*sin(angle));
  dot([x,sky*.48],sky*.59,'#ffb89639');dot([x,sky*.48],sky*.37,'#fff0aa');
  for(let i=0;i<5;i++){
   g.save();g.translate(W*(i*.24-.11+.06*sin(i*7+angle)),sky*(.42+.2*sin(i*5)));
   g.scale(W*.0023,sky*.01);
   ink('M-18 6 Q1 5 8 -1 T20 -7 Q32 -21 38 -7 Q44 -9 48 -3 L90 0 L54 2 L62 4Z','#fff2e975');
   g.restore();
  }
  for(let i=-1;i<=9;i++){
   // Inset ridges slide a little in orbit so the camera motion reads at a glance.
   g.save();
   g.translate(W*(i/8+.067*sin(angle)+.035*sin(i*314.35)),sky*1.09);
   g.scale(W*(.0011+.0005*cos(i*27)),sky*(.0075+.0027*sin(i*71)));
   ink('M-127 0 L-90 -24 L-79 -22 L-55 -55 L-43 -54 L-6 -90 L5 -87 L24 -56 L32 -62 L55 -33 L64 -36 L99 -7 L117 0Z','#7e94ce',1.8,'#385589');
   ink('M-5 -89 L5 -85 L25 -52 L31 -60 L55 -31 L64 -34 L108 -2 L-13 -2 L18 -12 L-5 -12 L11 -32 L-2 -22 L6 -50 L-11 -39 L-3 -74Z','#46568c');
   ink('M-102 -14 L-90 -22 L-80 -20 L-55 -53 L-44 -52 L-6 -89 L5 -86 L20 -62 L5 -72 L2 -61 L-6 -73 L-28 -44 L-16 -46 L-45 -25 L-38 -45 L-66 -20 L-52 -40 L-74 -25 L-83 -15Z','#fffaf5');
   ink('M32 -60 L48 -39 L33 -48 L27 -34 L29 -45 L7 -26Z M65 -34 L89 -14 L66 -23 L49 -14Z','#b9ceea');
   ink('M-7 -74 L-25 -45 L-18 -47 L-39 -29 M5 -67 L21 -45 L16 -48 L18 -40 M32 -49 L22 -27 L30 -34 L25 -25',null,1.3,'#334d80');
   g.restore();
  }
  g.save();g.scale(W/1000,sky/110);
  ink('M0 85 Q120 79 296 109 Q388 116 545 105 Q735 92 1000 81 L1000 121 L0 121Z','#c1dcff');
  ink('M0 89 Q180 91 265 108 L140 103 Q277 109 316 115 L0 126Z M1000 83 Q891 82 737 110 L891 94 L780 117 L1000 120Z','#edf9ff');
  g.restore();
 }
 g.beginPath();g.rect(0,sky*1.12,W,H);g.clip();
 const floor=(x,y)=>proj([x,y,center[2]-.13*(x-center[0])-.3]);
 // Sparse brush strokes on the snow preserve visual separation from the data.
 for(let i=0;i<180;i++){
  const x=34+78*sin(i*23.88),y=22*cos(i*42.83);
  const width=1.35+.85*sin(44*i);
  const a=floor(x,y);
  if(a[0]<-scale*width||a[0]>W+scale*width||a[1]<-scale*width||a[1]>H+scale*width)continue;
  poly([a,floor(x+.2,y+.065),floor(x+width,y-.03)],i%3?'#ffffffb9':'#8bb2e33a');
 }
 for(let i=-35;i<=35;i++){
  const d=i*(ghost?2.45:5);
  poly([floor(-120,d),floor(190,d)],i%5?'#ffffff44':'#ffffff98',i%5?1:1.75);
 }
 g.restore();
 if(singleView(mode))return;
 g.save();
 const trees=[];
 for(let i=0;i<130;i++){
  const x=(ghost?18:55)+(ghost?42:99)*sin(i*17.88),y=(i%2?1:-1)*((ghost?14:23)+10*sin(i*42.1)**2)+(ghost?6:0);
  const [u,v]=floor(x,y),size=scale*(1.55+3*sin(i*16.1)**2);
  if(u>-size&&u<W+size&&v>sky*1.12&&v<H+size&&size<H*.58)trees.push([u,v,size]);
 }
 trees.sort((a,b)=>a[1]-b[1]).forEach(([x,y,s])=>{
  g.save(); g.translate(x,y);g.scale(s/100,s/100);
  ink('M-25 -9 Q-4 4 19 -3 L56 13 L45 11 L69 22 L37 17 L44 22Z','#4776b756');
  const h=cos(pitch);
  g.scale(1,.36+.64*h);
  ink('M0 -100 L-14 -64 L-7 -66 L-21 -37 L-12 -40 L-28 -8 L-7 -12 L-10 -6 L-2 -1 L8 -7 L29 -9 L15 -30 L23 -28 L9 -57 L14 -55Z','#1e416d',2.2,'#263961');
  ink('M-1 -88 L-12 -68 L-4 -73 L-18 -40 L-6 -44 L-24 -12 L-3 -20 L2 -31 L-3 -31 L6 -58Z','#337a95');
  ink('M1 -101 Q0 -88 -18 -68 Q-14 -65 -8 -71 L-9 -63 L-1 -68 L8 -65 L2 -79 L12 -67Z M-5 -63 Q-7 -55 -22 -42 L-9 -46 L-12 -41 L-3 -47 L7 -49Z M-16 -34 L-28 -14 L-11 -24 L-12 -19 L-2 -29Z','#ebfaff');
  g.restore();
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
// The outfit stays the rider's choice in both attempts. Numbered callouts
// preserve the original cyan / pink identities even when paths coincide.
function turnNumber(v){
 const [x,y]=proj(v.pos(local(v))),d=v.n===53?-1:1;
 const u=x+d*(displaySize()*scale*.94+15),b=y-21;
 if(u<15||u>W-15||b<15||b>H-15)return;
 poly([[x+d*8,y],[u,b]],'#152543',3);
 poly([[x+d*8,y],[u,b]],v.color,1.4);
 dot([u,b],12,'#10182d');dot([u,b],10,v.color);
 g.font='bold 11px "Space Grotesk",sans-serif';
 g.textAlign='center';g.fillStyle='#10182d';g.fillText(v.n,u,b+4);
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
 return singleView(mode)?1:clamp((ghost?36:28)/scale,1,ghost?3:5);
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
 if(!W||!H||!views||!canvas.width||!canvas.height)return;
 camera();scenery();g.save();
 const single=singleView(mode);
 if(single){g.beginPath();g.rect(0,horizon()*1.12,W,H);g.clip()}
 const visible=single&&ghost?[focus]:views;
 if($('trail').getAttribute('aria-pressed')==='true')visible.forEach(trail);
 if($('ribbon').getAttribute('aria-pressed')==='true')visible.forEach(ribbon);
 g.restore();if(!single)views.forEach(peak);
 const v=ghost?focus:active();
 if(!document.documentElement?.hasAttribute('data-preview')||document.documentElement.hasAttribute('data-guides'))headingGuides(v);
 if(ghost&&!single)views.forEach(turnNumber);
 (single?[v]:ghost?views:[active()]).forEach(rider);
 readout(v);
 window.refreshMeter?.();
 indicateSlow(phase*seconds,windows);
 $('seek').value=phase*10000;$('seek').setAttribute('aria-valuetext',ghost?Math.round(phase*100)+' percent':(phase*11.76).toFixed(2)+' seconds');$('time').textContent=ghost?(phase*100).toFixed(1)+'%':(phase*11.76).toFixed(1)+' s';

}
function setCamera(m){
 $('ghost').setAttribute('aria-pressed',ghost&&!singleView(m));
 mode=m;$('camera').value=m;orbitOffset=m==='offset'?-.91:0;angle=m==='rider'?-.54:m==='top'?0:ghost?-.34:-.12;pitch=m==='rider'?.31:m==='top'||m==='sky'?pi/2:m==='offset'?.89:m==='face'?.59:m==='side'?.47:.77;zoom=1;
 tilt=.245;
 ['rider','orbit','top','chase'].forEach(id=>$(id).setAttribute('aria-pressed',m===id));draw()
}
let raf;function pause(){
 cancelAnimationFrame(raf);
 playing=false;$('play').textContent='▶';$('play').setAttribute('aria-label','Play')
}
let seconds,windows;
function setup(compare){
 pause();initial=true;ghost=compare;focus=turns[0];views=ghost?[turns[0],turns[2]]:turns;phase=ghost?.47:.38;
 $('ghost').setAttribute('aria-pressed',ghost);$('run').setAttribute('aria-pressed',!ghost);
 // In overlay, map each measured peak to the primary turn's phase clock.
 seconds=ghost?turns[0].duration:turns.at(-1).start+turns.at(-1).duration;
 windows=slowWindows(views.map(v=>ghost?seconds*v.pt/v.duration:v.start+v.pt),seconds);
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
 document.querySelector('.rail svg').innerHTML=svg;setCamera('chase')
}
function tick(now){
 if(!playing)return;
 phase=Math.min(1,advanceReplay(phase*seconds,Math.max(0,(now-last)/1000),$('speed').value,windows)/seconds);last=now;draw();
 if(phase===1)pause();else raf=requestAnimationFrame(tick)
}
$('play').onclick=()=>{if(playing)return pause();if(initial||phase>=1)phase=0;initial=false;playing=true;last=performance.now();$('play').textContent='Ⅱ';$('play').setAttribute('aria-label','Pause');raf=requestAnimationFrame(tick)};
$('camera').onchange=()=>setCamera($('camera').value);
$('speed').onchange=()=>indicateSlow(phase*seconds,windows);
$('seek').oninput=e=>{pause();initial=false;phase=e.target.value/10000;draw()};
for(const id of ['plane','trail','ribbon'])$(id).onclick=()=>{$(id).setAttribute('aria-pressed',$(id).getAttribute('aria-pressed')!=='true');draw()};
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
 orbitDrag(e.x-prev.x,e.y-prev.y);
 if(!singleView(mode)){mode='orbit';$('camera').value=mode}['rider','orbit','top','chase'].forEach(id=>$(id).setAttribute('aria-pressed',mode===id));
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
 orbit(step,e.key==='ArrowUp'?-.1:e.key==='ArrowDown'?.1:0);draw()
};
