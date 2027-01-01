const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),g=canvas.getContext('2d'),base=document.createElement('canvas'),bg=base.getContext('2d');
const {sin,cos,PI:pi}=Math,clamp=(v,l,h)=>Math.max(l,Math.min(v,h)),mix=(a,b,t)=>a+(b-a)*t;
let W,H,scale,angle,pitch,zoom,center,mode,dem,features,ride,time=104,initial=true,playing=false,stamp,raf,point,dirty=true;
const clock=s=>Math.floor(s/60).toString().padStart(2,'0')+':'+Math.floor(s%60).toString().padStart(2,'0');
function proj([x,y,z]){
 x-=center[0];y-=center[1];z-=center[2];
 return [W/2+scale*(x*cos(angle)-y*sin(angle)),H*.52-scale*((x*sin(angle)+y*cos(angle))*sin(pitch)+z*cos(pitch))]
}
function elevation(x,y){
 let a=clamp(x/10-.5,0,398.9999),b=clamp(-y/10-.5,0,298.9999),k=Math.floor(a)+400*Math.floor(b);
 a%=1;b%=1;return mix(mix(dem[k],dem[k+1],a),mix(dem[k+400],dem[k+401],a),b)/10
}
function gps(t){
 let lo=1,hi=ride.fix.length-1;while(lo<hi){let mid=(lo+hi)>>1;if(ride.fix[mid][0]<t)lo=mid+1;else hi=mid}let i=lo;
 let a=ride.fix[i-1],b=ride.fix[i],u=clamp((t-a[0])/(b[0]-a[0]),0,1);
 let x=mix(a[1],b[1],u),y=-mix(a[2],b[2],u);
 return [x,y,elevation(x,y)]
}
// Only public map geometry is used for this illustrative descent.
function demo(){
 const path=features.filter(([name])=>name==='Sutten-Talabfahrt').sort((a,b)=>b[2].length-a[2].length)[0][2];
 let length=[0],fix=[];
 for(let i=1;i<path.length;i++)length.push(length[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
 for(let t=0;t<=240;t++){
  let d=t/240*length.at(-1),i=Math.max(1,length.findIndex(v=>v>=d)),[x,y]=path[i-1],[u,v]=path[i],a=Math.atan2(v-y,u-x);
  let f=(d-length[i-1])/(length[i]-length[i-1]),offset=7*sin(t*pi/4)*Math.sin(f*pi)**.5;
  let X=mix(x,u,f)-sin(a)*offset,Y=mix(y,v,f)+cos(a)*offset;
  fix.push([t,X,Y,elevation(X,-Y)]);
 }
 return {fix}
}
function pose(){
 let a=gps(Math.max(0,time-1)),b=gps(Math.min(240,time+1));
 return {roll:22*sin(time*pi/4),rate:40*cos(time*pi/4),heading:Math.atan2(b[1]-a[1],b[0]-a[0])*180/pi}
}
function poly(pts,c,line=0,ctx=g){
 ctx.beginPath();for(let [x,y] of pts)ctx.lineTo(x,y);
 if(line){ctx.lineWidth=line;ctx.strokeStyle=c;ctx.stroke()}else{ctx.fillStyle=c;ctx.fill()}
}
function dot(ctx,[x,y],r,c){ctx.beginPath();ctx.arc(x,y,r,0,pi*2);ctx.fillStyle=c;ctx.fill()}
function reset(m){
 mode=m;angle=m==='above'?pi:m==='all'?pi-.1:pi-.45;pitch=m==='above'?pi/2:m==='all'?.56:m==='follow'?.52:.69;zoom=1;
 for(let id of ['whole','all','above','follow'])$(id).setAttribute('aria-pressed',id===m);
 dirty=true;draw()
}
function mount(){
 center=mode==='follow'?point:mode==='all'?[2000,-1500,1220]:[1610,-1780,1240];
 scale=zoom*(mode==='follow'?Math.min(W/260,H/155):mode==='all'?Math.min(W/4450,H/3200):Math.min(W/2290,H/1420));
 if(mode!=='follow'){
  let pts=mode==='all'?[[5,-5],[3995,-5],[5,-2995],[3995,-2995]].map(([x,y])=>[x,y,elevation(x,y)]):ride.fix.map(([,x,y,z])=>[x,-y,z]);
  scale=1;let p=pts.map(proj);
  scale=zoom*(mode==='all'?1.21:1)*Math.min(.405*W/Math.max(...p.map(v=>Math.abs(v[0]-W/2))),.335*H/Math.max(...p.map(v=>Math.abs(v[1]-H*.52))));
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
 lighting??=vertexLight();
 // Orthographic height field. Traverse far to near and fill both faces of each cell.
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
 const radius=mode==='follow'?Math.max(150,Math.ceil(Math.hypot(W,H)/scale*1.1)):6000;
 const l=Math.max(0,Math.floor((center[0]-radius)/step)),r=Math.min(4000/step,Math.ceil((center[0]+radius)/step));
 const top=Math.max(0,Math.floor((-center[1]-radius)/step)),bot=Math.min(3000/step,Math.ceil((-center[1]+radius)/step));
 const u=scale*cos(angle),v=scale*sin(angle),sn=sin(pitch),cs=scale*cos(pitch);
 let prev;
 for(let j=dy>0?top:bot-1;j>=top&&j<bot;j+=dy){
  let row=[],Y=-j*step-step/2;
  for(let i=dx>0?l:r-1;i>=l&&i<r;i+=dx){
   let X=i*step+step/2;
   let z=dem[j*400+i]/10;
   let px=W/2+u*(X-center[0])-v*(Y-center[1]);
   let py=H*.52-(v*(X-center[0])+u*(Y-center[1]))*sn-cs*(z-center[2]);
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
function tours(){
 bg.lineJoin=bg.lineCap='round';
 let labels=[],used=[],seen=new Set();
 function text(x,y,str,fill='#1a3457',color='white',force=false){
  bg.font='bold '+(W<600?11:13)+'px Space, sans-serif';let w=bg.measureText(str).width+14;
  if(!force&&(x<w/2+3||x>W-w/2-3||y<75||y>H-46||used.some(([a,b,c])=>Math.abs(x-a)<(w+c)/2+8&&Math.abs(y-b)<29)))return;
  x=clamp(x,w/2+3,W-w/2-3);y=clamp(y,75,H-42);
  used.push([x,y,w]);bg.fillStyle=fill;bg.beginPath();bg.roundRect(x-w/2,y-11,w,22,5);bg.fill();bg.fillStyle=color;bg.textAlign='center';bg.fillText(str,x,y+4)
 }
 for(let [name,kind,line] of features){
  let lift=kind==='lift';if(!$('layers').checked)continue;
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
  if(lift){poly(pts,'#1d334c',1.8,bg);for(let i=0;i<pts.length;i+=12)dot(bg,pts[i],2.7,'#192942')}
  else{poly(pts,'#ffffffaa',6,bg);poly(pts,'#3476bb',2.4,bg)}
  if(name&&!seen.has(name)){labels.push([name,lift,pts[Math.floor(pts.length*.47)]]);seen.add(name)}
 }
 let pts=ride.fix.map(([t])=>proj(gps(t)));
 poly(pts,'#fff',9,bg);poly(pts,'#99134e',6,bg);poly(pts,'#ff3796',4,bg);
 for(let [t,desc] of [[0,'Start'],[240,'Finish']]){
  let [x,y]=proj(gps(t));dot(bg,[x,y],7,'#0c1932');dot(bg,[x,y],4,'#16f3cb');
  if(mode!=='follow'&&x>=0&&x<=W&&y>=0&&y<=H)text(x,y+(t?24:-25),desc,'#10182d','#39ffe3',true)
 }
 if($('layers').checked)for(let [name,lift,[x,y]]of labels.sort((a,b)=>+b[0].startsWith('Sutten')- +a[0].startsWith('Sutten')))text(x,y-(lift?17:32),name,lift?'#172644de':'#205493de')
}
const ghost=true,local=()=>0;
function draw(){
 if(!ride||!mode||!W||!H||!base.width||!base.height)return;
 point=gps(time);
 if(dirty||mode==='follow'){
  mount();terrain();tours();dirty=false
 }
 g.drawImage(base,0,0,W,H);
 if(mode!=='all'&&mode!=='above')rider({mountain:true,dx:(elevation(point[0]+4,point[1])-elevation(point[0]-4,point[1]))/8,dy:(elevation(point[0],point[1]+4)-elevation(point[0],point[1]-4))/8,pos:()=>point,color:'#04f8dc',rate:()=>Math.abs(pose().rate)})
 else {dot(g,proj(point),10,'#10182d');dot(g,proj(point),7,wardrobe[character.value].shell[0])}
 $('time').textContent=clock(time);$('seek').value=time;$('seek').setAttribute('aria-valuetext',clock(time));
 $('tele').textContent='Sutten · '+Math.round(point[2])+' m';
}
function pause(){playing=false;cancelAnimationFrame(raf);$('play').textContent='▶';$('play').setAttribute('aria-label','Play')}
function tick(now){
 if(!playing)return;time+=Math.min(.4,(now-stamp)/1000)*+$('speed').value;stamp=now;
 time=Math.min(240,time);draw();if(time>=240)pause();else raf=requestAnimationFrame(tick)
}
function size(){
 W=canvas.clientWidth;H=canvas.clientHeight;let d=Math.min(2,devicePixelRatio);
 canvas.width=base.width=Math.round(W*d);canvas.height=base.height=Math.round(H*d);
 for(let c of [g,bg])c.setTransform(d,0,0,d,0,0);
 dirty=true;draw()
}
function rerender(){dirty=true;draw()}
function init(){
 let profile=ride.fix.map(([t,x,y,z])=>[t*1000/240,47-(z-980)*.088].join(',')).join(' ');
 document.querySelector('svg').innerHTML='<polyline points="'+profile+'" fill="none" stroke="#27e2c6" stroke-width="2.5" vector-effect="non-scaling-stroke"/>';
 for(let m of ['whole','all','above','follow','reset'])$(m).onclick=()=>reset(m==='reset'?'whole':m);
 $('layers').onchange=rerender;
 $('seek').oninput=e=>{pause();initial=false;time=+e.target.value;draw()};
 $('play').disabled=false;$('play').onclick=()=>{if(playing)return pause();if(initial||time>=240)time=0;initial=false;stamp=performance.now();playing=true;$('play').textContent='Ⅱ';$('play').setAttribute('aria-label','Pause');raf=requestAnimationFrame(tick)};
 const magnify=k=>{zoom=clamp(zoom*k,.55,6);rerender()};
 $('plus').onclick=()=>magnify(1.3);$('minus').onclick=()=>magnify(1/1.3);
 canvas.onwheel=e=>{if(!e.ctrlKey)return;e.preventDefault();magnify(Math.exp(-e.deltaY*.001))};
 const touches=new Map(),length=()=>{let [a,b]=touches.values();return Math.hypot(a.x-b.x,a.y-b.y)};
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,e)};
 canvas.onpointermove=e=>{let old=touches.get(e.pointerId);if(!old)return;
  if(touches.size===2){let d=length();touches.set(e.pointerId,e);magnify(length()/Math.max(d,1));return}
  angle+=(e.x-old.x)*.007;pitch=clamp(pitch+(e.y-old.y)*.006,.4,pi/2);touches.set(e.pointerId,e);rerender()
 };
 canvas.onlostpointercapture=e=>touches.delete(e.pointerId);
 canvas.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();angle+=e.key==='ArrowRight'?.12:e.key==='ArrowLeft'?-.12:0;pitch=clamp(pitch+(e.key==='ArrowUp'?.12:e.key==='ArrowDown'?-.12:0),.4,pi/2);rerender()}};
 mode='whole';angle=pi-.45;pitch=.78;zoom=1;size();reset('whole');new ResizeObserver(size).observe(canvas)
}
Promise.all([fetch('height.bin').then(r=>r.arrayBuffer()),fetch('trails.json').then(r=>r.json())]).then(([d,f])=>{
 if(d.byteLength!==240000)throw Error('Missing height grid');
 dem=new Uint16Array(d);features=f;ride=demo();init()
}).catch(()=>{$('tele').textContent='Terrain unavailable. Try the turn comparison above.'});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
