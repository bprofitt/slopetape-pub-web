const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),g=canvas.getContext('2d'),base=document.createElement('canvas'),bg=base.getContext('2d');
const {sin,cos,PI:pi}=Math,clamp=(v,l,h)=>Math.max(l,Math.min(v,h)),mix=(a,b,t)=>a+(b-a)*t;
let W,H,cy,scale,angle,orbitOffset,pitch,zoom,center,mode,dem,features,ride,time=106.5,initial=true,playing=false,stamp,raf,point,dirty=true;
// Alternate simulated laps change the turn spacing and lateral excursion as
// well as the clock. The original descent stays the reference for VS.
const laps=[
 {seconds:240,tempo:1,width:1},
 {seconds:260,tempo:.84,width:1},
 {seconds:225,tempo:1.16,width:.76}
];
let duration=laps[0].seconds;
const samplesPerSecond=4;
const clock=s=>Math.floor(s/60).toString().padStart(2,'0')+':'+Math.floor(s%60).toString().padStart(2,'0');
function proj([x,y,z]){
 return projectLocal(x-center[0],y-center[1],z-center[2]);
}
function elevation(x,y){
 let a=clamp(x/10-.5,0,398.9999),b=clamp(-y/10-.5,0,298.9999),k=Math.floor(a)+400*Math.floor(b);
 a%=1;b%=1;return mix(mix(dem[k],dem[k+1],a),mix(dem[k+400],dem[k+401],a),b)/10
}
function gps(t,{fix}=ride){
 let lo=1,hi=fix.length-1;while(lo<hi){let mid=(lo+hi)>>1;if(fix[mid][0]<t)lo=mid+1;else hi=mid}let i=lo;
 let a=fix[i-1],b=fix[i],u=clamp((t-a[0])/(b[0]-a[0]),0,1);
 let x=mix(a[1],b[1],u),y=-mix(a[2],b[2],u);
 return [x,y,elevation(x,y)]
}
// Both demos traverse the same public piste at a constant along-piste speed.
function course(seconds){
 const path=features.filter(([name])=>name==='Sutten-Talabfahrt').sort((a,b)=>b[2].length-a[2].length)[0][2];
 const length=[0];
 for(let i=1;i<path.length;i++)length.push(length[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
 return t=>{
  const d=t/seconds*length.at(-1),i=Math.max(1,length.findIndex(v=>v>=d)),[x,y]=path[i-1],[u,v]=path[i];
  const f=(d-length[i-1])/(length[i]-length[i-1]);
  return [mix(x,u,f),mix(y,v,f),Math.atan2(v-y,u-x),f];
 };
}
function demo({seconds,tempo,width}=laps[0]){
 const at=course(seconds),fix=[];
 for(let t=0;t<=seconds;t++){
  const [x,y,a,f]=at(t),offset=t===seconds?0:7*width*sin(t*tempo*pi/4)*Math.sin(f*pi)**.5;
  const X=x-sin(a)*offset,Y=y+cos(a)*offset;
  fix.push([t,X,Y,elevation(X,-Y)]);
 }
 return {fix}
}
// A single snowboard boot cannot measure a ski track. Use only its 25 Hz
// turn timing and yaw shape. Each turn sweeps a nominal 60 degrees so turns
// join at the same heading. Integrate the lateral slope at each midpoint.
function skiPattern(turns){
 const hz=25,offsets=[0];
 if(!Array.isArray(turns)||turns.length!==3)return null;
 for(const [i,turn] of turns.entries()){
  if(turn?.n!==53+i||!Array.isArray(turn.yaw)||!turn.yaw.length||
     turn.duration!==turn.yaw.length/hz||turn.side!==(i===1?'right':'left'))return null;
  const direction=turn.side==='left'?1:-1;
  const total=turn.yaw.reduce((s,v)=>s+Math.abs(v),0);
  if(!Number.isFinite(total)||!total)return null;
  let phase=0;
  for(const yaw of turn.yaw){
   const step=Math.abs(yaw)/total;
   offsets.push(offsets.at(-1)+direction*Math.tan((2*phase+step-1)*pi/6));
   phase+=step;
  }
 }
 // Mirror turns 53–55 to alternate direction and cancel cross-piste drift.
 // Centre the join and limit the whole pattern to seven metres either side.
 const n=offsets.length-1,centre=offsets[n]/2;
 const scale=7/Math.max(...offsets.map(v=>Math.abs(v-centre)));
 return t=>{
  const k=t*hz%(2*n),u=k%n,i=Math.floor(u);
  return (mix(offsets[i],offsets[i+1],u-i)-centre)*scale*(k<n?1:-1);
 };
}
function skiDemo({seconds,tempo,width}){
 const lateral=skiPattern(window.turnReview?.turns);
 if(!lateral)return null;
 const at=course(seconds),fix=[];
 // Round the polyline corners with a moving mean before applying the
 // cross-piste displacement. Map y points south, so left is (+dy, -dx).
 for(let i=0;i<=seconds*samplesPerSecond;i++){
  const t=i/samplesPerSecond,span=Math.min(2,t,seconds-t);
  const [a,b]=at(t-span),[c,d]=at(t+span);
  if(!span){fix.push([t,a,b,elevation(a,-b)]);continue}
  let x=0,y=0;
  for(let k=-4;k<=4;k++){
   const [u,v]=at(t+k*span/4);
   x+=u;y+=v;
  }
  const offset=lateral(t*tempo)*width*(.5-.5*cos(span*pi/2))/Math.hypot(c-a,d-b);
  const X=x/9+(d-b)*offset,Y=y/9-(c-a)*offset;
  fix.push([t,X,Y,elevation(X,-Y)]);
 }
 return {fix,ski:true};
}
// Everything below is driven by the simulated route, including edge choice.
// For forward regular riding a left bend lowers the heel (+j). deckFrame's
// positive roll lifts +j, so the deck roll has the opposite sign to lean.
function bearing(t,halfSpan,source=ride){
 const a=gps(t-halfSpan,source),b=gps(t+halfSpan,source);
 return Math.atan2(b[1]-a[1],b[0]-a[0]);
}
function descentSample(t,position,source=ride){
 position??=gps(t,source);
 const [x,y]=position;
 const change=bearing(t+.8,.9,source)-bearing(t-.8,.9,source);
 const bend=Math.atan2(sin(change),cos(change));
 const lean=30*Math.tanh(1.7*bend);
 const ski=source.ski===true;
 const edge=lean>7?(ski?'Left':'Heel'):lean< -7?(ski?'Right':'Toe'):'Transition';
 const color=lean>7?'#13ebc9':lean< -7?'#ff3898':'#f6fbff';
 return {ski,position,heading:bearing(t,.9,source)*180/pi,roll:-lean,edge,color,rate:Math.abs(bend)*180/(1.6*pi),
         dx:(elevation(x+4,y)-elevation(x-4,y))/8,dy:(elevation(x,y+4)-elevation(x,y-4))/8};
}
const enabled=id=>$(id).getAttribute('aria-pressed')==='true';
function pose(v){
 return {...v,instruments:enabled('plane')?v:null};
}
function descentFrame(v,size){
 return deckFrame(v.position,v.heading*pi/180,v.roll*pi/180,0,size,v.dx,v.dy);
}
// Each track runs below its own boot. Match the precise cross-section of
// the tilted plate at that boot, then drop the trail back onto the snow.
function section(v,size,side=0){
 const {P}=descentFrame(v,size);
 if(side){
  const pt=skiPlate(P,side,v.roll*pi/180);
  const [x,y]=pt(0,0);
  return {side,left:pt(0,halfPlate),right:pt(0,-halfPlate),
          origin:[x,y,elevation(x,y)],color:v.color,edge:v.edge};
 }
 return {left:P([0,.52,.015]),right:P([0,-.52,.015]),origin:v.position,color:v.color,edge:v.edge};
}
// Quarter-second knots are fixed to the descent clock. Rebuild only up to the
// exact playhead, so seeking backwards never leaves a future stripe behind.
function sweep(t,current,size,emit,historySize=size){
 if(t<=0)return;
 const last=Math.ceil(samplesPerSecond*t);
 const width=i=>mix(size,historySize,clamp((t-i/samplesPerSecond)/3,0,1));
 for(const side of current.ski?skiSides:[0]){
  let prev=section(ride.samples[0],width(0),side);
  for(let i=1;i<=last;i++){
   const next=section(i===last?current:ride.samples[i],width(i),side);
   emit(prev,next,i);
   prev=next;
  }
 }
}
function wake(current){
 const trail=enabled('trail'),ribbon=enabled('ribbon');
 if(!trail&&!ribbon)return;
 // The enlarged overview marker needs a short taper from the boots to
 // narrower tracks so the inside edges don't overlap around tight bends.
 const size=current.ski?markerSize(true):Math.min(14,markerSize());
 const historySize=current.ski?Math.min(size,Math.max(14,12/scale)):size;
 const w=current.ski?clamp(scale*historySize/65,.25,1):1;
 const margin=scale*size+8;
 g.save();g.lineJoin=g.lineCap='round';
 const strips=[];
 sweep(time,current,size,(a,b,i)=>{
  const x=proj(a.origin),y=proj(b.origin);
  const opacity=visibility(y);
  if(!opacity||behind(x)&&behind(y))return;
  if(Math.max(x[0],y[0])< -margin||Math.min(x[0],y[0])>W+margin||
     Math.max(x[1],y[1])< -margin||Math.min(x[1],y[1])>H+margin)return;
  const l=proj(a.left),r=proj(a.right),u=proj(b.left),v=proj(b.right);
  if(ribbon){
   g.globalAlpha=opacity;
   poly([l,r,v,u],b.color+'9e');
   poly([l,r,v,u,l],b.color+'88',.75);
   if(i%samplesPerSecond===0&&scale*historySize>12)poly([u,v],'#12274266',1);
  }
  strips.push({l,r,u,v,x,y,color:b.color,edge:b.edge,opacity});
 },historySize);
 if(ribbon){
  for(const {l,r,u,v,opacity} of strips){
   g.globalAlpha=opacity;
   poly([l,u],'#112849',3.6*w);poly([r,v],'#112849',3.6*w);
  }
  for(const {l,r,u,v,color,edge,opacity} of strips){
   g.globalAlpha=opacity;
   poly([l,u],current.ski?skiEdges.left:color,w*(edge==='Heel'||edge==='Left'?2.8:1.2));
   poly([r,v],current.ski?skiEdges.right:color,w*(edge==='Toe'||edge==='Right'?2.8:1.2));
  }
 }
 if(trail){
  const width=ribbon?2:4;
  for(const {x,y,opacity} of strips){g.globalAlpha=opacity;poly([x,y],'#102643',(width+2.5)*w)}
  for(const {x,y,color,opacity} of strips){g.globalAlpha=opacity;poly([x,y],color,width*w)}
 }
 g.restore();
}
function poly(pts,c,line=0,ctx=g){
 cameraPath(ctx,pts,c,line);
}
function dot(ctx,p,r,c){if(behind(p))return;ctx.beginPath();ctx.arc(p[0],p[1],r,0,pi*2);ctx.fillStyle=c;ctx.fill()}
function reset(m){
 mode=m;$('camera').value=m;orbitOffset=m==='offset'?-.83:0;angle=m==='above'?pi:m==='all'?pi-.1:pi-.45;
 pitch=m==='above'||m==='sky'?pi/2:m==='side'?.54:m==='face'?.6:m==='all'?.56:m==='offset'?.87:.69;zoom=1;
 tilt=.245;
 for(let id of ['whole','all','above','follow'])$(id).setAttribute('aria-pressed',id===m);
 dirty=true;draw()
}
function mount(){
 lensDistance=Infinity;
 center=trackingView(mode)?point:mode==='all'?[2000,-1500,1220]:[1610,-1780,1240];
 cy=H*.52;
 if(trackingView(mode)){
  // Follow shares the heading of the drawn board/skis. The three-quarter
  // shot retains its wider smoothing window for the side view.
  const heading=mode==='follow'?bearing(time,.9):mode==='offset'?bearing(time,3):ride.courseHeading;
  angle=sightline(mode,heading)+orbitOffset;
  cy=H*(W<=600?.60:.54);
  scale=zoom*Math.min(W/80,H/54);
  if(mode==='follow'){
   scale=zoom*Math.min(W/65,H/48);
   followLens(62,(x,y)=>elevation(center[0]+x,center[1]+y)-center[2]);
  }
 }
 else{
  let pts=mode==='all'?[[5,-5],[3995,-5],[5,-2995],[3995,-2995]].map(([x,y])=>[x,y,elevation(x,y)]):ride.fix.map(([,x,y,z])=>[x,-y,z]);
  scale=1;let p=pts.map(proj);
  scale=zoom*(mode==='all'?1.21:1)*Math.min(.405*W/Math.max(...p.map(v=>Math.abs(v[0]-W/2))),.335*H/Math.max(...p.map(v=>Math.abs(v[1]-cy))));
 }
}
// Smooth illumination at the original 10 m ground vertices. Interpolate
// lighting, not height, across a face before selecting a cel band. Every
// projection, GPS point and elevation still uses the original DEM.
let lighting;
function vertexLight(){
 const result=new Float32Array(dem.length);
 for(let j=0;j<300;j++)for(let i=0;i<400;i++){
  const k=400*j+i;
  const nx=(dem[i?k-1:k]-dem[i<399?k+1:k])/200;
  const ny=(dem[j?k-400:k]-dem[j<299?k+400:k])/200;
  const light=(.55-.68*nx-.5*ny)/Math.hypot(1,nx,ny);
  result[k]=clamp(light*146+83+(dem[k]-12000)*.006,0,255);
 }
 return result;
}
const rgb=(r,g,b)=>0xff000000|(b<<16)|(g<<8)|r;
const iceBands=Uint32Array.from({length:256},(_,i)=>{
 const [lo,r,g,b]=i<74?[0,52,71,128]:i<109?[74,78,107,167]:
    i<143?[109,128,160,206]:i<173?[143,172,205,235]:
    i<195?[173,204,229,249]:i<216?[195,229,244,255]:[216,255,249,245];
 const t=(i-lo)*.43;
 return rgb(Math.min(255,r+t),Math.min(255,g+.7*t),Math.min(255,b+.3*t));
});
function terrain(){
 const d=base.width/W,w=base.width,h=base.height,im=bg.createImageData(w,h),pixels=new Uint32Array(im.data.buffer);
 for(let i=0;i<h;i++)pixels.fill(rgb(71+172*i/h,129+94*i/h,206+15*i/h),i*w,(i+1)*w);
 if(!$('snowMesh').checked){bg.putImageData(im,0,0);return}
 lighting??=vertexLight();
 // Traverse the height field far to near and fill both faces of each cell.
 function face(a,b,c){
  if(a[1]>b[1])[a,b]=[b,a];if(b[1]>c[1])[b,c]=[c,b];if(a[1]>b[1])[a,b]=[b,a];
  let lo=Math.max(0,Math.ceil(a[1])),hi=Math.min(h,Math.ceil(c[1]));
  for(let j=lo;j<hi;j++){
   let f=(j-a[1])/(c[1]-a[1]),u=j<b[1]?a:b,v=j<b[1]?b:c;
   const t=(j-u[1])/(v[1]-u[1]);
   let l=mix(a[0],c[0],f),r=mix(u[0],v[0],t);
   if(Math.max(l,r)<0||Math.min(l,r)>=w||r===l)continue;
   let left=mix(a[2],c[2],f),right=mix(u[2],v[2],t);
   const from=Math.max(0,Math.ceil(Math.min(l,r))),to=Math.min(w,Math.ceil(Math.max(l,r)));
   const step=(right-left)/(r-l);
   let light=left+(from-l)*step;
   for(let x=from;x<to;x++,light+=step)pixels[j*w+x]=iceBands[light|0];
  }
 }
 const dx=sin(angle)>0?-1:1,dy=cos(angle)>0?1:-1;
 const step=10;
 const radius=mode==='follow'?470:trackingView(mode)?Math.max(150,Math.ceil(Math.hypot(W,H)/scale*1.1)):6000;
 const l=Math.max(0,Math.floor((center[0]-radius)/step)),r=Math.min(4000/step,Math.ceil((center[0]+radius)/step));
 const top=Math.max(0,Math.floor((-center[1]-radius)/step)),bot=Math.min(3000/step,Math.ceil((-center[1]+radius)/step));
 const u=scale*cos(angle),v=scale*sin(angle),sn=sin(pitch),cs=scale*cos(pitch);
 // Project the grid with the very same lens as the overlay geometry.
 // Clip cells straddling the eye *before* converting to device pixels.
 function perspectiveCell(vertices){
  const polygon=vertices.some(behind)?clipFace(vertices):vertices;
  if(polygon.length<3)return;
  const screen=polygon.map(p=>[p[0]*d,p[1]*d,p[2]]);
  for(let i=2;i<screen.length;i++)face(screen[0],screen[i-1],screen[i]);
 }
 let prev;
 for(let j=dy>0?top:bot-1;j>=top&&j<bot;j+=dy){
  let row=[],Y=-j*step-step/2;
  for(let i=dx>0?l:r-1;i>=l&&i<r;i+=dx){
   let X=i*step+step/2;
   let z=dem[j*400+i]/10;
   if(mode==='follow'){
    const p=projectLocal(X-center[0],Y-center[1],z-center[2]);
    p.push(lighting[j*400+i]);
    row[i]=p;
    if(!prev||!row[i-dx])continue;
    const A=prev[i-dx],B=prev[i],C=p,D=row[i-dx];
    if(Math.max(A.depth,B.depth,C.depth,D.depth)<nearPlane)continue;
    if(Math.min(A[0],B[0],C[0],D[0])>=W||Math.max(A[0],B[0],C[0],D[0])<0||
       Math.min(A[1],B[1],C[1],D[1])>=H||Math.max(A[1],B[1],C[1],D[1])<0)continue;
    perspectiveCell([A,B,C,D]);
    continue;
   }
   let px=W/2+u*(X-center[0])-v*(Y-center[1]);
   let py=cy-(v*(X-center[0])+u*(Y-center[1]))*sn-cs*(z-center[2]);
   row[i]=[px*d,py*d,lighting[j*400+i]];
   if(px< -step*scale*3||px>W+step*scale*3||py< -step*scale*4||py>H+step*scale*4)continue;
   if(!prev||!row[i-dx])continue;
   let A=prev[i-dx],B=prev[i],C=row[i],D=row[i-dx];
   if(Math.min(A[0],C[0],B[0],D[0])>=w||Math.max(A[0],C[0],B[0],D[0])<0||Math.min(A[1],C[1],B[1],D[1])>=h||Math.max(A[1],C[1],B[1],D[1])<0)continue;
   face(A,B,C);face(C,D,A);
  }
  prev=row;
 }
 bg.putImageData(im,0,0);
}
// In Follow the height field covers a patch around the rider. Fade distant
// overlays before the patch ends so they cannot continue across the sky.
function visibility(p){
 return clamp((5-(p.depth??1))/2.5,0,1);
}
function routeLine(pts,color,width,ctx){
 if(mode!=='follow')return poly(pts,color,width,ctx);
 ctx.save();
 let start=0,band=0;
 // Batch adjacent segments of similar depth, preserving dash continuity
 // near the rider without joining lines across a bend out of view.
 for(let i=0;i<=pts.length;i++){
  const next=i===pts.length||behind(pts[i])?0:Math.ceil(visibility(pts[i])*8);
  if(next===band)continue;
  if(band){
   ctx.globalAlpha=band/8;
   poly(pts.slice(start,i+1),color,width*(.3+.7*band/8),ctx);
  }
  start=i&&behind(pts[i-1])?i-1:i;
  band=next;
 }
 ctx.restore();
}
// Intersect the two triangles of each visible DEM cell at 50 m intervals.
function drawContours(){
 const radius=mode==='follow'?470:Math.hypot(W,H)/scale*1.5;
 const left=Math.max(0,Math.floor((center[0]-radius)/10)),right=Math.min(399,(center[0]+radius)/10);
 const top=Math.max(0,Math.floor((-center[1]-radius)/10)),bottom=Math.min(299,(-center[1]+radius)/10);
 bg.beginPath();
 function triangle(a,b,c){
  const high=Math.max(a[2],b[2],c[2]);
  for(let z=50*Math.ceil(Math.min(a[2],b[2],c[2])/50);z<high;z+=50){
   const pts=[];
   for(const [p,q] of [[a,b],[b,c],[c,a]]){
    if((p[2]>z)===(q[2]>z))continue;
    const f=(z-p[2])/(q[2]-p[2]);
    pts.push(proj([mix(p[0],q[0],f),mix(p[1],q[1],f),z]));
   }
   if(pts.length!==2||pts.some(behind))continue;
   bg.moveTo(pts[0][0],pts[0][1]);bg.lineTo(pts[1][0],pts[1][1]);
  }
 }
 for(let j=top;j<bottom;j++)for(let i=left;i<right;i++){
  const k=j*400+i,x=i*10+5,y=-j*10-5;
  const a=[x,y,dem[k]/10],b=[x+10,y,dem[k+1]/10],c=[x+10,y-10,dem[k+401]/10],d=[x,y-10,dem[k+400]/10];
  triangle(a,b,c);triangle(c,d,a);
 }
 bg.lineWidth=.8;bg.strokeStyle='#31476480';bg.stroke();
}
function tours(){
 if(dem&&$('contours').checked)drawContours();
 bg.lineJoin=bg.lineCap='round';
 let labels=[],used=[],seen=new Set();
 const labelTop=W<=600?109:W<=850?64:84,labelBottom=H-76;
 function text(x,y,str,fill='#1a3457',color='white',force=false){
  bg.font='bold '+(W<600?11:13)+'px Space, sans-serif';let w=bg.measureText(str).width+14;
  if(!force&&(x<w/2+3||x>W-w/2-3||y<labelTop||y>labelBottom||used.some(([a,b,c])=>Math.abs(x-a)<(w+c)/2+8&&Math.abs(y-b)<29)))return;
  x=clamp(x,w/2+3,W-w/2-3);y=clamp(y,labelTop,labelBottom);
  used.push([x,y,w]);bg.fillStyle=fill;bg.beginPath();bg.roundRect(x-w/2,y-11,w,22,5);bg.fill();bg.fillStyle=color;bg.textAlign='center';bg.fillText(str,x,y+4)
 }
 for(let [name,kind,line] of features){
  let lift=kind==='lift';if(!$(lift?'lifts':'layers').checked)continue;
  let pts=[];
  for(let i=1;i<line.length;i++){
   let [a,b]=line[i-1],[x,y]=line[i],n=Math.ceil(Math.hypot(x-a,y-b)/10);
   for(let j=0;j<=n;j++){
    let u=mix(a,x,j/n),v=-mix(b,y,j/n);
    if(u<5||u>3995||v> -5||v< -2995)continue;
    pts.push(proj([u,v,elevation(u,v)+(lift?8:1)]))
   }
  }
  if(pts.length<2)continue;
  if(lift){
   routeLine(pts,'#1d334c',1.8,bg);
   for(let i=0;i<pts.length;i+=12){
    const r=2.7*visibility(pts[i]);
    if(r>0)dot(bg,pts[i],r,'#192942');
   }
  }
  else{routeLine(pts,'#ffffffaa',6,bg);routeLine(pts,'#3476bb',2.4,bg)}
  if(mode==='follow')continue;
  const label=pts[Math.floor(pts.length*.47)];
  if(name&&!behind(label)&&!seen.has(name)){labels.push([name,lift,label]);seen.add(name)}
 }
 const pts=$('routeLineLayer').checked?ride.samples.map(v=>proj(v.position)):[];
 routeLine(pts,'#ffffffea',6,bg);routeLine(pts,'#536886aa',3,bg);
 for(let [t,desc] of [[0,'Start'],[duration,'Finish']]){
  const marker=proj(gps(t));
  const fade=visibility(marker);
  if(behind(marker)||!fade)continue;
  let [x,y]=marker;dot(bg,marker,7*fade,'#0c1932');dot(bg,marker,4*fade,'#16f3cb');
  if(!trackingView(mode)&&x>=0&&x<=W&&y>=0&&y<=H){
   const below=y-25<labelTop||(t&&y+24<=labelBottom);
   text(x,y+(below?24:-25),desc,'#10182d','#39ffe3',true);
  }
 }
 for(let [name,lift,[x,y]]of labels.sort((a,b)=>+b[0].startsWith('Sutten')- +a[0].startsWith('Sutten')))text(x,y-(lift?17:32),name,lift?'#172644de':'#205493de')
}
const local=()=>0;
function draw(){
 if(!ride||!mode||!W||!H||!base.width||!base.height)return;
 point=gps(time);
 if(dirty||trackingView(mode)){
  mount();terrain();tours();dirty=false
 }
 g.drawImage(base,0,0,W,H);
 const current=descentSample(time,point);
 wake(current);
 window.drawRival?.();
 if(mode!=='all'&&mode!=='above'){
  rider({...current,mountain:true,pos:()=>point,rate:()=>current.rate});
 }else{
  if(enabled('plane'))paintPlane(descentFrame(current,current.ski?markerSize(true):Math.min(26/scale,markerSize())).P,current);
  dot(g,proj(point),10,'#10182d');dot(g,proj(point),7,wardrobe[character.value].shell[0]);
 }
 indicateSlow(time,ride.windows);
 $('time').textContent=clock(time);$('seek').value=time;$('seek').setAttribute('aria-valuetext',clock(time));
 $('altitude').textContent=sport==='alpine_ski'&&!current.ski?'Skis unavailable · Snowboard':'Sutten · '+Math.round(point[2])+' m'+(current.ski?' · Skis':'');
 $('edge').textContent='Simulated · '+current.edge+' '+Math.round(Math.abs(current.roll))+'°';
 $('edge').style.color=current.color;
 window.refreshMeter?.();
}
function pause(){playing=false;cancelAnimationFrame(raf);$('play').textContent='▶';$('play').setAttribute('aria-label','Play')}
function tick(now){
 if(!playing)return;
 time=advanceReplay(time,clamp((now-stamp)/1000,0,.4),$('speed').value,ride.windows);
 stamp=now;
 time=Math.min(duration,time);draw();if(time>=duration)pause();else raf=requestAnimationFrame(tick)
}
function size(){
 W=canvas.clientWidth;H=canvas.clientHeight;let d=Math.min(2,devicePixelRatio);
 canvas.width=base.width=Math.round(W*d);canvas.height=base.height=Math.round(H*d);
 for(let c of [g,bg])c.setTransform(d,0,0,d,0,0);
 dirty=true;draw()
}
function rerender(){dirty=true;draw()}
let sport='snowboard';
const days={snowboard:[],alpine_ski:[]};
function lapFor(sport,i){
 return days[sport][i]??=(sport==='alpine_ski'?skiDemo:demo)(laps[i]);
}
function lapSamples(lap){
 const length=lap.fix.at(-1)[0]*samplesPerSecond+1;
 return lap.samples??=Array.from({length},(_,i)=>descentSample(i/samplesPerSecond,undefined,lap));
}
// Count simulated turns from the same quarter-second edges as the ribbon.
// Ignore brief wobbles and don't split one arc across a neutral patch.
function arcStats(samples){
 let previous,streak=0,last,turns=0,peakRoll=0;
 for(const [i,{edge,roll}] of samples.entries()){
  if(i)peakRoll=Math.max(peakRoll,Math.abs(roll-samples[i-1].roll)*samplesPerSecond);
  streak=edge===previous?streak+1:1;
  previous=edge;
  if(edge!=='Transition'&&edge!==last&&streak>=samplesPerSecond){
   turns++;
   last=edge;
  }
 }
 return {turns,peakRoll};
}
function dayRuns(value=sport){
 if(value!=='snowboard'&&value!=='alpine_ski')return [];
 return laps.map((_,i)=>{
  const lap=lapFor(value,i);
  if(!lap)throw Error('Missing ski rhythm');
  lap.stats??=arcStats(lapSamples(lap));
  return {fix:lap.fix,...lap.stats};
 });
}
function transitionWindows(samples){
 // Only slow genuine changes of turn side, not quiet or uncertain patches.
 const events=[];
 let lastSide=0,lastTime=0;
 for(const [i,v] of samples.entries()){
  if(v.edge==='Transition')continue;
  const t=i/samplesPerSecond,side=Math.sign(v.roll);
  if(lastSide&&side!==lastSide&&t-lastTime<=2)events.push((lastTime+t)/2);
  lastSide=side;lastTime=t;
 }
 return slowWindows(events,duration);
}
function chooseSport(value,run=1){
 if(value!=='snowboard'&&value!=='alpine_ski')return;
 sport=value;
 // The parent can send the selection before the height grid has loaded.
 if(!days.snowboard[0])return;
 const i=Number.isInteger(run)&&run>=1&&run<=laps.length?run-1:0;
 const next=lapFor(sport,i)||days.snowboard[0];
 $('equipment').value=next.ski?'alpine_ski':'snowboard';
 if(next===ride&&ride.samples)return draw();
 ride=next;
 duration=ride.fix.at(-1)[0];
 time=Math.min(time,duration);
 $('seek').max=duration;
 lapSamples(ride);
 ride.courseHeading??=bearing(duration/2,duration/2);
 ride.windows??=transitionWindows(ride.samples);
 let profile=ride.fix.map(([t,x,y,z])=>[t*1000/duration,47-(z-980)*.088].join(',')).join(' ');
 document.querySelector('.rail svg').innerHTML='<polyline points="'+profile+'" fill="none" stroke="#27e2c6" stroke-width="2.5" vector-effect="non-scaling-stroke"/>';
 rerender();
}
window.addEventListener('message',e=>{
 if(window.parent!==window&&e.source===window.parent&&location.origin!=='null'&&e.origin===location.origin&&e.data?.type==='slopetape-sport')
  chooseSport(e.data.sport);
});
function init(){
 days.snowboard[0]=ride;
 chooseSport(sport);
 $('equipment').hidden=window.parent!==window;
 $('equipment').onchange=()=>chooseSport($('equipment').value);
 for(let m of ['whole','all','above','follow','reset'])$(m).onclick=()=>reset(m==='reset'?'follow':m);
 for(const id of ['plane','trail','ribbon'])$(id).onclick=()=>{$(id).setAttribute('aria-pressed',!enabled(id));draw()};
 $('camera').onchange=()=>reset($('camera').value);
 $('speed').onchange=()=>indicateSlow(time,ride.windows);
 for(const key of ['layers','lifts','snowMesh','contours','routeLineLayer']) $(key).onchange=rerender;
 $('showRider').onchange=()=>{
  document.documentElement.toggleAttribute('data-hide-rider',!$('showRider').checked);
  rerender();
 };
 $('seek').oninput=e=>{pause();initial=false;time=+e.target.value;draw()};
 $('play').disabled=false;$('play').onclick=()=>{if(playing)return pause();if(initial||time>=duration)time=0;initial=false;stamp=performance.now();playing=true;$('play').textContent='Ⅱ';$('play').setAttribute('aria-label','Pause');raf=requestAnimationFrame(tick)};
 const magnify=k=>{zoom=clamp(zoom*k,.55,6);rerender()};
 $('plus').onclick=()=>magnify(1.3);$('minus').onclick=()=>magnify(1/1.3);
 canvas.onwheel=e=>{if(!e.ctrlKey)return;e.preventDefault();magnify(Math.exp(-e.deltaY*.001))};
 const touches=new Map(),length=()=>{let [a,b]=touches.values();return Math.hypot(a.x-b.x,a.y-b.y)};
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,e)};
 canvas.onpointermove=e=>{let old=touches.get(e.pointerId);if(!old)return;
  if(touches.size===2){let d=length();touches.set(e.pointerId,e);magnify(length()/Math.max(d,1));return}
  orbitDrag(e.x-old.x,e.y-old.y);rerender();touches.set(e.pointerId,e)
 };
 canvas.onlostpointercapture=e=>touches.delete(e.pointerId);
 canvas.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();orbit(e.key==='ArrowRight'?.12:e.key==='ArrowLeft'?-.12:0,e.key==='ArrowUp'?-.1:e.key==='ArrowDown'?.1:0);rerender()}};
 size();reset('follow');new ResizeObserver(size).observe(canvas)
}
window.suttenReady=Promise.all([fetch('height.bin').then(r=>r.arrayBuffer()),fetch('trails.json').then(r=>r.json())]).then(([d,f])=>{
 if(d.byteLength!==240000)throw Error('Missing height grid');
 dem=new Uint16Array(d);features=f;ride=demo();init();return dayRuns
}).catch(()=>{$('tele').textContent='Terrain unavailable. Try the turn comparison above.'});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
