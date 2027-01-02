// The landing page already supplies these links for embedded players.
if (window.frameElement?.id === 'player') document.querySelector('footer').hidden = true;

// A character belongs to this page view only. Loading a new scene never
// reads a browser identifier, writes storage, or modifies the recording.
const wardrobe = {
 // Midtone, ink shadow and rim light are separate inks for every material.
 tide:  {shell:['#08d1bb','#08728a','#99fff1'],pants:['#304969','#17243d','#6386a6'],lens:['#ff852a','#cf3144','#ffdd55']},
 flare: {shell:['#ff418e','#9d2767','#ffacca'],pants:['#6254ab','#362969','#a799ff'],lens:['#16dfff','#2449c1','#bcffff']},
 volt:  {shell:['#ffed3b','#ed8c22','#ffffbb'],pants:['#394277','#21224d','#7488c7'],lens:['#ff4297','#9e1d88','#ffc2c6']},
 ember: {shell:['#ff502f','#c52744','#ffb15e'],pants:['#116178','#17334f','#409c9e'],lens:['#20dfbb','#1668a9','#dbffbd']}
};
const character = document.getElementById('character');
function chooseCharacter(id,notify){
 if(typeof id!=='string'||!Object.hasOwn(wardrobe,id))return;
 character.value=id;
 character.style.setProperty('--swatch',wardrobe[id].shell[0]);
 if(typeof draw==='function')draw();
 if(notify && parent!==window && location.origin!=='null')
  parent.postMessage({type:'slopetape-rider',id},location.origin);
}
character.onchange=()=>chooseCharacter(character.value,true);
window.addEventListener('message',e=>{
 if(e.source===parent && e.origin===location.origin && e.data?.type==='slopetape-rider')
  chooseCharacter(e.data.id,false);
});

// Reusable drawn shapes for the articulated rig. Ink widths are in the
// local coordinate system of each panel, keeping close-ups crisp.
const inks=new Map(), outline='#111932', snow='#fffbe8';
function ink(d,fill,weight=0,stroke=outline){
 if(!inks.has(d))inks.set(d,new Path2D(d));
 const path=inks.get(d);
 if(fill){g.fillStyle=fill;g.fill(path)}
 if(weight){g.lineWidth=weight;g.strokeStyle=stroke;g.stroke(path)}
}
// The cassette and SlopeTape lettering share one die-cut backing. The paths
// follow the dark brand lockup, so even the offline first frame needs no font.
// Draw in helmet space. Keep the rear decal readable as the camera orbits.
function helmetSticker(turn,face,up){
 const ice='#f5fbff',mint='#00d6c1',pink='#ff339e',navy='#0f172c';
 g.save();
 g.translate(turn*face*7,-34.5+up*2);
 g.rotate(-.061+.027*turn);
 g.scale(.072*(.82+.18*face*face),.084*(1-.09*up));
 g.translate(-470,-89);
 const cut='M13 8H254L279 29L301 16H936L912 128L876 168H288L262 151L243 170H32L13 147Z';
 ink(cut,navy,36,navy);
 ink(cut,null,20,ice);
 ink(cut,navy);
 // Cassette shell, two spools and the split-colour tape leader.
 ink('M30 26H204L228 49H30ZM43 145H77L71 151H43Z',mint);
 ink('M204 26H247L270 49H227ZM77 145H113L107 151H71Z',pink);
 ink('M65 65H235Q245 65 245 75V123Q245 134 235 134H65Q55 134 55 123V75Q55 65 65 65Z',null,7,ice);
 ink('M71 99a26 26 0 1 0 52 0a26 26 0 1 0-52 0',mint);
 ink('M178 99a26 26 0 1 0 52 0a26 26 0 1 0-52 0',pink);
 ink('M85 99a12 12 0 1 0 24 0a12 12 0 1 0-24 0M192 99a12 12 0 1 0 24 0a12 12 0 1 0-24 0',navy);
 ink('M132 106L144 93H168V106Z',ice);
 // Repeat P and E in both halves of the italic wordmark.
 const pe='M500 35H534C575 35 564 103 526 103H514L508 148H486ZM573 35H630L627 55H592L589 82H610L607 102H586L583 128H617L615 148H559Z';
 ink('M347 71H325C329 49 308 49 309 65C310 79 343 88 342 117C341 157 270 167 281 113H303C299 138 323 132 320 116C318 103 287 94 287 67C287 27 357 17 347 71ZM362 35H385L373 128H408L405 148H348ZM423 63C428 25 491 22 487 64L480 119C476 158 411 162 416 119Z',ice);
 ink('M445 65C447 51 466 50 464 65L457 118C455 132 437 133 438 118Z',navy);
 ink('M632 55L635 35H699L696 55H676L664 148H641L653 55ZM687 148L728 35H752L762 148H739L738 130H716L710 148Z',pink);
 ink('M722 111L736 63L737 111Z',navy);
 for(const color of [ice,pink]){
  ink(pe,color);
  ink('M520 55H526C544 55 538 84 525 84H517Z',navy);
  g.translate(283,0);
 }
 g.restore();
}
function helmet(id,kit,turn,face,up){
 const light=id==='tide'||id==='ember';
 const shell=light?[snow,'#adb9d2','#ffffff']:id==='volt'?kit.pants:['#2e3458','#171d34','#595787'];
 const [gold,ruby,lemon]=kit.lens;
 // Earpiece, shell, helmet decal, strap and wrap-around mirror.
 ink('M-42 -10 Q-44 -41 -4 -43 Q44 -40 46 -1 L41 34 Q33 53 13 54 L-17 49 Q-43 39 -42 -10Z','#20243d',6);
 ink('M-25 13 L25 12 L39 27 L29 46 L18 51 L-10 33 L13 40Z','#434768');
 ink('M-49 4 C-56 -33 -30 -54 0 -54 Q40 -55 48 -20 L50 -5 L32 7 L-29 17 Q-49 14 -49 4Z',shell[0],6);
 ink('M-45 3 Q-45 -34 -19 -42 Q-34 -21 -25 -13 L-13 -21 L-21 -5 L43 -16 L39 2 L-34 13Z',shell[1]);
 ink('M-26 -34 Q-6 -55 25 -37 L9 -38 L16 -31 L1 -34Z',shell[2]);
 helmetSticker(turn,face,up);
 ink('M-48 -6 Q-25 -1 46 -13 L45 2 Q12 11 -46 9Z',kit.shell[1],5);
 ink('M-43 1 L29 -2',null,3,kit.shell[2]);
 // Move around the shell as the rider turns away. The lens disappears at the back.
 if(face<=-.48){
  ink('M-25 16 L14 16 L22 23 L-26 22Z M-34 25 L-9 27 L-14 32 L-36 29Z',shell[1]);
 }else{
  g.save();
  g.translate(turn*33,up*17);g.scale(.36+.64*clamp((face+.46)/1.46,0,1),1);
  ink('M-46 -14 Q-15 -25 44 -18 Q53 -10 44 14 Q40 23 19 24 L4 14 Q1 11 -9 23 Q-39 28 -43 15Z',ruby,8);
  ink('M-42 -12 Q-20 -21 44 -15 L42 5 L26 0 L19 7 L-4 -1 L-19 10 L-28 4 L-39 8Z',gold);
  ink('M-38 -9 Q-13 -18 40 -12 L15 -5 L19 -8 L-36 0Z',lemon);
  ink('M-21 -13 L-31 6 L-26 6 L-11 -15Z M-6 -14 L-15 -2 L-13 -2 L-1 -14Z','#ffffff');
  g.restore();
 }
 ink('M-47 -13 Q-4 -28 40 -20 L53 -15 L26 -15 Q-16 -15 -45 -8Z',shell[0],4);
 if(Math.abs(turn)>.54){
  g.save();g.scale(Math.sign(turn),1);
  ink('M-44 8 Q-38 0 -27 4 Q-14 8 -19 25 Q-25 38 -39 28Z',shell[1],5);
  ink('M-37 12 L-25 10 L-33 21 L-24 19',null,3,kit.shell[0]);g.restore();
 }
}
function coat(id,kit,back){
 const [cloth,dark,high]=kit.shell;
 const hem=id==='flare'?76:96;
 ink('M-39 15 L35 17 L44 103 Q0 113 -41 103Z','#242946',6);
 g.save();g.scale(1,hem/96);
 ink('M-52 15 Q-53 -5 -22 -12 Q7 -19 41 -6 Q54 0 52 20 L44 61 L50 73 L45 75 L49 91 Q42 104 -12 102 Q-52 100 -49 88 L-45 75 L-51 64 L-44 62Z',cloth,6);
 ink('M-47 15 L-22 31 L-37 29 L-20 72 L-36 63 L-19 81 L-38 79 L40 88 L44 92 Q11 104 -42 95 L-42 71 L-47 65 L-42 62Z',dark);
 ink('M20 -8 Q47 -4 48 10 L42 39 L37 12 L25 21 L32 8 L14 4Z',high);
 if(id==='tide'){
  ink('M-46 54 L45 11 L43 33 L-45 70Z',snow);
  ink('M-48 54 L46 10 M-43 74 L18 49',null,3);
  ink('M25 29 L36 23 L30 34 L38 32 L20 45 L27 36 L20 37Z',cloth);
 }else if(id==='volt'){
  ink('M-31 -6 L-17 -6 L-11 38 L15 38 L20 -6 L34 -1 L27 40 L43 49 L45 97 L-45 97 L-42 50 L-25 42Z',kit.pants[1],4);
  ink('M-20 52 L21 51 L20 73 L-20 75Z',kit.pants[0],2);
  ink('M-15 58 L12 57',null,3,high);
 }else if(id==='ember'){
  ink('M8 16 L36 15 L36 24 L23 24 L36 39 L25 54 L6 49 L7 40 L20 43 L7 29Z',snow,2);
  ink('M-44 82 Q-12 91 45 83 L46 92 Q8 101 -44 93Z',outline);
  ink('M-39 89 Q0 96 41 88',null,3,snow);
 }else{
  ink('M-46 23 L-26 38 L20 29 L45 15 L41 37 L21 56 L-17 61 L-44 50Z',outline);
  ink('M-36 33 L-17 41 L34 30 L-2 48Z',kit.lens[0]);
 }
 if(!back){
  ink('M1 0 L5 49 L1 95 M-35 65 L-23 81 M36 60 L22 79',null,3);
  ink('M7 17 L10 32',null,3,snow);
 }else if(id==='volt'){
  ink('M-31 21 Q-29 1 11 8 Q33 7 34 29 L36 75 Q26 88 -32 81Z','#36385f',6);
  ink('M-29 28 L29 25 L29 40 L17 48 L-14 51 L-29 38Z','#605698',3);
  ink('M-18 17 L-15 68 M15 15 L16 67',null,5,cloth);
  ink('M-19 53 L-16 60 M16 52 L17 59',null,6,outline);
 }
 g.restore();
 ink('M-39 -2 Q-34 -18 -9 -16 L38 -9 Q46 8 20 24 L-4 30 Q-33 18 -39 -2Z',id==='flare'?kit.lens[0]:dark,5);
 ink('M-34 -4 L-17 11 L20 17 L4 22 L-22 15Z',high);
}
function panel(type,colors,trim){
 const [cloth,dark,high]=colors;
 ink('M-47 4 Q-49 -14 -12 -15 Q39 -19 48 -4 L41 38 L49 54 L43 56 L46 92 L39 106 Q12 113 -37 106 L-41 91 L-47 76 L-39 70Z',cloth,8);
 ink('M-41 -1 L-14 19 L-27 21 L7 47 L-29 37 L-15 64 L-37 72 L35 92 L37 103 L-34 103 L-35 81 L-40 76 L-34 66Z',dark);
 ink('M-29 -9 Q0 -15 41 -2 L35 27 L25 5 L-3 5 L5 1Z M33 37 L43 52 L18 57Z',high);
 if(type==='arm'){
  ink('M-40 38 L41 29 L42 42 L-39 51Z',trim,2);
 }else if(type==='elbow'){
  ink('M-40 79 L41 80 L38 101 L-37 104Z',outline);
  ink('M-35 85 L37 85',null,4,trim);
 }else if(type==='cargo'){
  ink('M-24 36 L31 33 L30 69 L-19 72Z',dark,4);
  ink('M-24 36 L31 33 L28 42 L-20 48Z',high,3);
  ink('M-5 41 L11 40',null,4,trim);
 }else{
  ink('M-41 53 L39 42 M-32 58 L17 53',null,3,high);
  ink('M-38 78 L38 81 L36 94 L-35 91Z',outline);
 }
}
// The rig and its ribbons always share the camera transform.
function trackingView(m){
 return m==='follow'||m==='chase'||m==='offset'||m==='side'||m==='face'||m==='sky';
}
// Follow uses an off-centre perspective lens. Keep the rider fixed in frame
// and leave the bottom of the picture for the part of the track just ridden.
// The other views retain parallel projection for comparing lines and distances.
let tilt, lensDistance=Infinity;
const nearPlane=.1;
function followLens(distance,snowRise){
 lensDistance=distance;
 // Look down the grade plus the requested tilt. Sample the snow uphill
 // towards the eye as well as under the boots, so crests don't hide the trail.
 let grade=0;
 for(const fraction of [.18,.5,1]){
  const d=distance*fraction;
  grade=Math.max(grade,Math.atan2(snowRise(-d*Math.sin(angle),-d*Math.cos(angle)),d));
 }
 pitch=grade+tilt*(1-grade/(Math.PI/2));
}
function orbitDrag(dx,dy){
 // One horizontal sweep orbits once, on a phone as well as on a desktop.
 const yaw=dx*2*Math.PI/W, vertical=dy*Math.PI*.65/H;
 orbit(yaw,vertical);
}
function orbit(yaw,vertical){
 if(trackingView(mode))orbitOffset+=yaw;
 else angle+=yaw;
 if(mode==='follow'||mode==='chase')tilt=clamp(tilt+vertical,.075,Math.PI/2);
 else pitch=clamp(pitch+vertical,.09,Math.PI/2);
}
function projectLocal(x,y,z){
 const across=x*cos(angle)-y*sin(angle),forward=x*sin(angle)+y*cos(angle);
 const height=forward*sin(pitch)+z*cos(pitch);
 const depth=1+(forward*cos(pitch)-z*sin(pitch))/lensDistance;
 const k=scale/Math.max(nearPlane,depth);
 const p=[W/2+k*across,cy-k*height];
 if(lensDistance!==Infinity)p.depth=depth;
 return p;
}
// Store the signed depth even when a point is behind the eye. Interpolate
// in camera space before division, so a path cannot flip across the screen.
function behind(p){return p.depth<nearPlane}
function cutNear(a,b){
 const t=(nearPlane-a.depth)/(b.depth-a.depth);
 const u=(1-t)*Math.max(nearPlane,a.depth)/nearPlane,v=t*Math.max(nearPlane,b.depth)/nearPlane;
 const p=[W/2+u*(a[0]-W/2)+v*(b[0]-W/2),cy+u*(a[1]-cy)+v*(b[1]-cy)];
 if(a.length>2)p.push(a[2]+t*(b[2]-a[2]));
 return p;
}
function clipFace(points){
 const out=[];
 let a=points.at(-1);
 for(const b of points){
  if(behind(a)!==behind(b))out.push(cutNear(a,b));
  if(!behind(b))out.push(b);
  a=b;
 }
 return out;
}
function cameraPath(ctx,pts,c,line){
 ctx.beginPath();
 if(!line){
  const face=lensDistance===Infinity||!pts.some(behind)?pts:clipFace(pts);
  if(!face.length)return;
  ctx.moveTo(...face[0]);
  for(let i=1;i<face.length;i++)ctx.lineTo(...face[i]);
  ctx.closePath();ctx.fillStyle=c;ctx.fill();
  return;
 }
 let prev;
 for(const p of pts){
  if(!behind(p)){
   if(!prev)ctx.moveTo(...p);
   else{
    if(behind(prev))ctx.moveTo(...cutNear(prev,p));
    ctx.lineTo(...p);
   }
  }else if(prev&&!behind(prev))ctx.lineTo(...cutNear(prev,p));
  prev=p;
 }
 ctx.strokeStyle=c;ctx.lineWidth=line;ctx.stroke();
}
// Fixed sightlines relative to the selected traverse. A side-on view has
// travel along screen +x, a frontal view along screen +y, sky up the screen.
function sightline(m,heading){
 return (m==='side'?0:m==='face'?-Math.PI/2:Math.PI/2)-heading;
}
// Motion landmarks remain on their original clock. Merge windows before
// playback so nearby events never compound the quarter-speed effect.
function slowWindows(events,seconds){
 const windows=[];
 for(const at of events.filter(Number.isFinite).sort((a,b)=>a-b)){
  if(at<0||at>seconds)continue;
  const start=Math.max(0,at-.75),end=Math.min(seconds,at+.75),last=windows.at(-1);
  if(last&&start<=last[1])last[1]=Math.max(last[1],end);
  else windows.push([start,end]);
 }
 return windows;
}
function advanceReplay(cursor,elapsed,speed,windows){
 if(speed!=='auto')return cursor+elapsed*Number(speed);
 for(const [a,b] of windows){
  if(cursor>=b)continue;
  if(cursor<a){
   if(cursor+elapsed<=a)break;
   elapsed-=a-cursor;cursor=a;
  }
  if(elapsed<=4*(b-cursor))return cursor+elapsed/4;
  elapsed-=4*(b-cursor);cursor=b;
 }
 return cursor+elapsed;
}
function indicateSlow(cursor,windows){
 const speed=document.getElementById('speed');
 const slowed=speed.value==='auto'&&windows.some(([a,b])=>cursor>=a&&cursor<b);
 speed.setAttribute('data-slow',String(slowed));
}

// Board local axes: nose +i, rider's left +j, up +l. Positive roll lifts +j.
function deckFrame(position,t,r,grade,s,dx=0,dy=0){
 const [x,y,z]=position;
 const surface=(i,j,h)=>[x+s*(i*cos(grade)-h*sin(grade)),y+s*j,z+s*(h*cos(grade)+i*sin(grade)+i*dx+j*dy)];
 function P([i,j,l]){
  const b=j*cos(r)-l*sin(r),c=j*sin(r)+l*cos(r)+deckLift(r);
  return surface(i*cos(t)-b*sin(t),i*sin(t)+b*cos(t),c)
 }
 return {P,surface};
}
function deckLift(r){return .15*Math.abs(sin(r))+.02}
// Local +j is the skier's left on BOTH skis, even after an orbit. A left
// turn loads the same pair of edges rather than the two inside edges.
const skiEdges={left:'#13ebc9',right:'#ff3898'};
const skiSides=[1,-1],skiOffset=.20,halfPlate=.13;
function skiFoot(d,r){
 // Tilt about each boot, not the midpoint of the stance. Undo the parent
 // frame's roll on the boot spacing so neither ski lifts off the slope.
 return [-d*.19*.60*sin(r),d*skiOffset*cos(r),-d*skiOffset*sin(r)];
}
function skiPlate(P,d,r){
 const [lead,side,lift]=skiFoot(d,r);
 return (i,j,h=.015)=>P([lead+i,side+j,lift+h]);
}
function paintSkiPlanes(P,{roll,color,edge}){
 for(const d of skiSides){
  const pt=skiPlate(P,d,roll*pi/180);
  const a=proj(pt(-1.06,halfPlate)),b=proj(pt(1.13,halfPlate));
  const c=proj(pt(1.13,-halfPlate)),e=proj(pt(-1.06,-halfPlate));
  poly([a,b,c,e],color+'77');
  poly([a,b,c,e,a],'#122742',3.6);
  poly([a,b,c,e,a],color,1.3);
  poly([a,b],skiEdges.left,edge==='Left'?2.9:1.75);
  poly([e,c],skiEdges.right,edge==='Right'?2.9:1.75);
 }
}
function paintPlane(P,v){
  if(v.ski)return paintSkiPlanes(P,v);
  const {color,front,rear}=v;
  const pt=(i,j,h=.015)=>proj(P([i,j,h]));
  const corners=[pt(-1.14,-.52),pt(1.14,-.52),pt(1.14,.52),pt(-1.14,.52)];
  poly(corners,color+'77');
  poly([...corners,corners[0]],'#122742',3.6);
  poly([...corners,corners[0]],color,2);
  for(const x of [-.275,.275])poly([pt(x,-.52),pt(x,.52)],'#12274288',1);
  // The simulated full descent has no watch samples or binding gauges.
  if(front===undefined)return;
  // One gauge per binding. Empty means the delayed trace hasn't begun.
  for(const [side,value,ink] of [[1,front,'#f6fbff'],[-1,rear,'#ffbc52']]){
   const at=f=>pt(side*(.275+.75*f),.39,.03);
   poly([at(0),at(1)],'#10182d',6);
   if(value!==null){
    const end=at(clamp(value/60,0,1));
    poly([at(0),end],ink,3);dot(end,4,'#10182d');dot(end,2.6,ink);
   }
  }
}
// Quadratic tip and tail flex outside the binding area. The plate, boot
// anchors and trail geometry stay independent of this illustrative bend.
function flexHeight(i,binding,roll){
 const t=Math.max(0,Math.abs(i)-binding)/(.91-binding);
 return (.045+.09*Math.abs(sin(roll)))*t*t;
}
function snowboard(screen,unit,color,roll){
 const point=(i,j)=>screen([i,j,.04+flexHeight(i,.32,roll)+Math.max(0,Math.abs(i)-.65)**2]);
 const rail=[];
 for(const d of [1,-1]){
  for(let i=0;i<=6;i++){
   const a=pi*(i/6-.5);
   rail.push(point(d*(.66+.17*cos(a)),d*.151*sin(a)));
  }
  rail.push(point(d*.52,d*.14),point(d*.32,d*.134),point(0,d*.13),point(-d*.32,d*.134),point(-d*.52,d*.14));
 }
 poly(rail,outline);poly([...rail,rail[0]],outline,Math.max(2,unit*.044));
 poly(rail,color);poly([...rail,rail[0]],snow,Math.max(.7,unit*.009));
 for(const d of [-1,1]){
  poly([point(d*.52,-.14),point(d*.7,-.14),point(d*.58,.14),point(d*.4,.14)],outline);
  poly([point(d*.62,-.13),point(d*.54,.12),point(d*.58,-.02)],snow);
 }
}
// Both skis use the same rolled frame as the ribbon. The stagger is a
// stylised lead of the inside foot, never a second measured boot trace.
function alpineSki(screen,unit,foot,kit,color,roll){
 const [lead,side,lift]=foot;
 const p=(i,j,h=0)=>screen([lead+i,side+j,lift+.056+h+flexHeight(i,.21,roll)+Math.max(0,i-.77)**2*1.6]);
 const edge=[[-.84,0],[-.83,-.056],[-.76,-.075],[-.43,-.063],[0,-.055],
  [.44,-.066],[.76,-.084],[.84,-.081],[.92,-.06],[.957,-.03],[.968,0]];
 const rail=[...edge,...edge.slice(0,-1).reverse().map(([i,j])=>[i,-j])].map(([i,j])=>p(i,j));
 poly(rail,outline,Math.max(1.8,unit*.043));poly(rail,kit.pants[1]);
 // Bright shovels, contrasting chevrons, a pair of steel binding plates.
 for(const d of [-1,1]){
  poly([p(d*.23,-.05),p(d*.68,-.065),p(d*.74,.067),p(d*.3,.05)],kit.shell[0]);
  poly([p(d*.54,-.061),p(d*.62,-.064),p(d*.54,.065),p(d*.46,.06)],outline);
  poly([p(d*.60,-.045),p(d*.55,.022),p(d*.65,.05)],snow);
  poly([p(d*.32,-.05),p(d*.44,-.052),p(d*.33,.055)],color);
  poly([p(d*.13,0,.03),p(d*.21,0,.03)],outline,unit*.14);
  poly([p(d*.16,0,.053),p(d*.21,0,.053)],kit.lens[2],unit*.075);
 }
 poly([p(.77,-.063),p(.9,-.04),p(.938,0),p(.9,.04),p(.77,.063),p(.824,0)],kit.lens[0]);
 // Follow the sidecut up to the shovel, with identical edge colours on both skis.
 const steel=Math.max(.85,unit*.014);
 poly(rail.slice(0,edge.length),skiEdges.right,steel);
 poly(rail.slice(edge.length-1),skiEdges.left,steel);
}
// Find the pole tip on the snow, independent of edge angle. Work in the
// unrolled terrain frame, then rotate back into the skier's coordinates.
function poleTip([i,j,h],side,r){
 const c=cos(r),s=sin(r),lift=deckLift(r);
 const reach=.26*side,across=j*c-h*s+reach,height=j*s+h*c+lift;
 const trail=Math.sqrt(Math.max(0,1.31**2-height**2-reach**2));
 return [i-trail,across*c-lift*s,-across*s-lift*c];
}
function skiPole(screen,unit,hand,tip,kit){
 const a=screen(hand),b=screen(tip);
 const at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 poly([a,b],outline,Math.max(1.6,unit*.029));
 poly([at(.09),at(.91)],snow,Math.max(.55,unit*.011));
 poly([at(.07),at(.4)],kit.shell[0],unit*.014);
 poly([at(-.05),at(.064)],outline,unit*.059);
 const [x,y]=at(.94);
 g.save();g.translate(x,y);g.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));
 g.scale(unit*.001,unit*.001);
 ink('M-16 -57 Q18 -56 21 0 Q18 57 -16 57 L-3 0Z',kit.lens[0],12);
 g.restore();
}
// Shoulders face down the piste. Bring the inside ski and hand forward
// together, bend at both knees and counterbalance through the upper body.
function alpineRig(flex,r){
 const balance=.60*sin(r);
 const hip=[-.086-.3*flex,.16*balance,.77-flex];
 const neck=[.167+.62*flex,.83*balance,1.204-flex*1.62];
 const head=[neck[0]+.106,neck[1]+balance*.19,neck[2]+.179];
 function limbs(d){
  const foot=skiFoot(d,r),[lead,side,lift]=foot;
  const heel=[lead-.13,side,.135+lift],toe=[lead+.164,side,.119+lift];
  const ankle=[lead,side,.19+lift];
  const knee=[lead+.158+flex*.45,side-.10*balance,.479-flex*.53+lift*.5];
  const joint=[hip[0],hip[1]+d*.119,hip[2]];
  const shoulder=[neck[0],neck[1]+d*.19,neck[2]-.025];
  const elbow=[neck[0]-.047,neck[1]+d*.4,neck[2]-.26];
  const wrist=[neck[0]+.236-d*balance*.13,neck[1]+d*.49,neck[2]-.32];
  const hand=[wrist[0]+.09,wrist[1]+d*.023,wrist[2]-.088];
  return {foot,heel,toe,ankle,knee,joint,shoulder,elbow,wrist,hand};
 }
 return {hip,neck,head,limbs};
}
function snowboardRig(flex,balance,bend,mountain){
 const hip=[.02,.08+.35*balance,.78-flex];
 const neck=[.115,(mountain ? .01 : -.095)+balance*.99,1.265-flex*1.35];
 const head=[neck[0]+.055,neck[1]-.039+balance*.19,neck[2]+.179];
 function limbs(d){
  const heel=[d*.265,.12,.105],toe=[d*.311,-.159,.088];
  const ankle=[d*.275,.04,.16];
  const knee=[d*(.29+flex*.2)+.04,-.125-.47*flex+balance*.1,.455-flex*.53];
  const joint=[hip[0]+d*.114,hip[1],hip[2]];
  const shoulder=[neck[0]+d*.19,neck[1]+d*.077,neck[2]-.026+d*.019];
  const elbow=[neck[0]+d*.427,neck[1]+d*.16-.045,neck[2]-.144-.025*d];
  const wrist=[neck[0]+d*(.54+.05*bend),neck[1]+d*.175-.245,neck[2]-.25+d*.085+.068*bend];
  const hand=[wrist[0]+d*.065,wrist[1]-.054,wrist[2]-.105];
  return {heel,toe,ankle,knee,joint,shoulder,elbow,wrist,hand};
 }
 return {hip,neck,head,limbs};
}
function rider(v){
 const f=local(v),position=v.pos(f),[x,y,z]=position;
 const {roll,heading,instruments,grade}=pose(v);
 const rad=pi/180;
 const size=v.mountain?markerSize(v.ski):displaySize();
 const {P,surface}=v.mountain
  ?deckFrame(position,heading*rad,roll*rad,0,size,v.dx,v.dy)
  :deckFrame(position,heading*rad,roll*rad,grade,size);
 let shadow=Array.from({length:18},(_,i)=>proj(surface(.32+.84*cos(i*pi/9),.14+.24*sin(i*pi/9),.002)));
 poly(shadow,'#44699645');
 // Use the deck's own transform, including the snow grade and the camera.
 if(instruments)paintPlane(P,instruments);
 if(document.documentElement?.hasAttribute('data-hide-rider'))return;
 // The deck and illustrated rails share one exact 3D frame. The body is a
 // stylised pose only. Project its joints, then ink the foreshortened panels
 // in their own local frames. This avoids mesh seams at close zoom.
 g.save();
 g.lineCap='round';g.lineJoin='round';
 const id=character.value,kit=wardrobe[id];
 const screen=point=>proj(P(point));
 const layers=[];
 const far=([X,Y,Z])=>((X-x)*sin(angle)+(Y-y)*cos(angle))*cos(pitch)-(Z-z)*sin(pitch);
 const depth=p=>far(P(p));
 const unit=scale*size/(proj(position).depth||1);
 const ski=v.ski===true;
 if(!ski)snowboard(screen,unit,v.color,roll*rad);
 const bend=clamp(v.rate(f)/60,0,1);
 const flex=.065*bend+.09*Math.abs(sin(roll*rad));
 // Flexion and counterbalance keep the helmet above the hips through the roll.
 const balance=sin(roll*rad)*.60;
 const {hip,neck,head,limbs}=ski?alpineRig(flex,roll*rad):snowboardRig(flex,balance,bend,v.mountain);
 const up=clamp(sin(pitch),0,1);
 const view=heading*rad+angle;
 const bodyBack=sin(view-(ski?0:1.11))>0;
 const look=view-(ski?0:.72),turn=cos(look),face=-sin(look);
 function panelAt(A,B,breadth,paint){
  const [u,v]=screen(A),[m,n]=screen(B),w=breadth*unit;
  // Limit foreshortening at end-on joints to represent the round cross-section.
  const length=Math.max(Math.hypot(m-u,n-v),w*.54);
  layers.push({z:.5*(depth(A)+depth(B)),paint(){
   g.save();g.translate((u+m)/2,(v+n)/2);g.rotate(Math.atan2(u-m,n-v));
   g.scale(w/100,length/100);g.translate(0,-50);paint();g.restore();
  }});
 }
 function at(A,width,paint,twist=0){
  const [u,v]=screen(A);
  g.save();g.translate(u,v);g.rotate(twist);g.scale(unit*width/100,unit*width/100);paint();g.restore();
 }
 const cuff=kit.lens[2];
 for(const d of [-1,1]){
  const {foot,heel,toe,ankle,knee,joint,shoulder,elbow,wrist,hand}=limbs(d);
  if(ski){
   alpineSki(screen,unit,foot,kit,v.color,roll*rad);
   const tip=poleTip(hand,d,roll*rad);
   layers.push({z:.5*(depth(hand)+depth(tip)),paint:()=>skiPole(screen,unit,hand,tip,kit)});
  }
  const tint=id==='ember'?[snow,'#a5bacd','#ffffff']:kit.shell;
  // Retain a visible ink edge between the boots, deck and instrument plane.
  panelAt(heel,toe,.177,()=>{
   ink('M-48 0 Q0 -22 48 0 L47 86 C42 116 -41 115 -48 88Z',outline,7);
   if(ski){
    ink('M-39 4 L-24 0 L-27 44 L-12 98 L-32 89Z M30 4 L40 8 L36 48 L19 41Z',kit.pants[2]);
    ink('M-34 34 L32 28 L33 40 L-31 45Z',kit.lens[2]);
    ink('M14 23 L35 21 L36 44 L15 46Z',kit.shell[0],4);
   }
   ink('M-39 62 Q0 43 40 62 L37 73 Q0 59 -39 72Z',snow);
   ink('M-35 77 L35 77 L34 84 L-34 84Z',kit.shell[0]);
  });
  panelAt(knee,ankle,.213,()=>panel('shin',kit.pants,cuff));
  panelAt(joint,knee,.247,()=>panel('cargo',kit.pants,kit.shell[0]));
  panelAt(shoulder,elbow,.215,()=>panel('arm',tint,id==='ember'?kit.shell[0]:snow));
  panelAt(elbow,wrist,.18,()=>panel('elbow',tint,cuff));
  panelAt(wrist,hand,.148,()=>{
   ink('M-42 -9 L29 -7 L55 28 Q59 44 43 55 L40 84 Q13 118 -36 98 Q-53 53 -42 -9Z','#222940',8);
   ink('M-34 29 L19 26 L32 53 L-36 59Z',kit.pants[2]);
   ink('M-26 3 L29 6',null,8,kit.shell[0]);
  });
 }
 // A rear scarf has a fixed root at the neck and follows the jacket's motion.
 if(id==='flare'){
  const [x0,y0]=screen(neck);
  const [x1,y1]=screen([-.7,neck[1]+.17,neck[2]+.08+.085*bend]);
  const s=Math.hypot(x1-x0,y1-y0)/100;
  g.save();g.translate(x0,y0);g.rotate(Math.atan2(y1-y0,x1-x0));g.scale(s,unit*.008);
  ink('M3 4 Q34 -14 59 -4 T101 -7 L85 8 L99 14 Q80 19 54 9 T0 20Z',kit.lens[0],3);
  ink('M0 13 Q40 -6 58 3 T95 1 Q72 14 60 8 T0 19Z',kit.lens[2]);g.restore();
 }
 panelAt(neck,hip,id==='tide'?.5:.456,()=>coat(id,kit,bodyBack));
 layers.sort((a,b)=>b.z-a.z).forEach(layer=>layer.paint());
 const [hx,hy]=screen(head),[cx,cy]=screen(hip);
 at(head,.342,()=>helmet(id,kit,turn,face,up),clamp(Math.atan2(hx-cx,cy-hy)*.39,-.4,.4));
 g.restore();
}
function markerSize(ski=false){
 // The Follow view shares a bounded display scale with the swept ribbon.
 if(mode==='follow'&&lensDistance!==Infinity)return clamp(Math.min(W*.15,H*.194)*zoom/scale,1,14);
 if(trackingView(mode))return clamp(Math.min(W*.185,H*.245)/scale,1,14);
 if(ski)return clamp((mode==='whole'?36:25)/scale,1,300);
 return clamp(Math.min(W<600?42:66,H*.22)/scale,1,300);
}
