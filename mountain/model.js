// The landing page already supplies these links for embedded players.
if (window.frameElement?.id === 'player') document.querySelector('footer').hidden = true;
function rider(v){
 let f=local(v),[x,y,z]=v.pos(f),{roll,heading,instruments}=pose(v);
 const rad=pi/180,r=roll*rad;
 let a=ghost?0:Math.atan2(gps(.01)[1]-gps(0)[1],gps(.01)[0]-gps(0)[0]);
 const t=a+heading*rad, s=v.mountain?clamp((W<600?34:60)/scale,1,300):(mode==='rider'||mode==='chase')?1:clamp((ghost?86:65)/scale,1.15,ghost?4.7:8);
 const slope=v.mountain?0:ghost?-.13:(gps(Math.min(11.76,phase*11.76+.3))[2]-gps(Math.max(0,phase*11.76-.3))[2])/
 (gps(Math.min(11.76,phase*11.76+.3))[0]-gps(Math.max(0,phase*11.76-.3))[0]);
 const grade=Math.atan(clamp(slope,-.32,0));
 const surface=(i,j,h)=>[x+s*(i*cos(grade)-h*sin(grade)),y+s*j,z+s*(h*cos(grade)+i*sin(grade)+(v.mountain?i*v.dx+j*v.dy:0))];
 function P([i,j,l]){
  const b=j*cos(r)-l*sin(r),c=j*sin(r)+l*cos(r)+.15*Math.abs(sin(r))+.02;
  return surface(i*cos(t)-b*sin(t),i*sin(t)+b*cos(t),c)
 }
 const shade=(c,k)=>'#'+[1,3,5].map(i=>clamp(Math.round(parseInt(c.slice(i,i+2),16)*k),0,255).toString(16).padStart(2,'0')).join('');
 const faces=[];
 function face(points,c){
  const vertices=points.map(P);
  const depth=vertices.reduce((sum,[X,Y,Z])=>sum+((X-x)*sin(angle)+(Y-y)*cos(angle))*cos(pitch)-(Z-z)*sin(pitch),0)/points.length;
  faces.push({depth,points:vertices.map(proj),c})
 }
 function link(A,B,c){
  for(let i=0;i<A.length;i++){
   let j=(i+1)%A.length;
   face([A[i],A[j],B[j],B[i]],shade(c,.72+.28*cos(i*2*pi/A.length+1)));
  }
 }
 function solid(c,rows,n=8){
  let rings=rows.map(([x,y,z,w,d])=>Array.from({length:n},(_,i)=>[x+w*cos(2*pi*i/n),y+d*sin(2*pi*i/n),z]));
  face(rings[0],shade(c,.65));for(let i=1;i<rings.length;i++)link(rings[i-1],rings[i],c);face(rings.at(-1),c)
 }
 const navy='#233553',black='#121e39',ice='#f3fbff',accent=v.color;
 let shadow=Array.from({length:18},(_,i)=>proj(surface(.32+.84*cos(i*pi/9),.14+.24*sin(i*pi/9),.002)));
 poly(shadow,'#44699645');
 // Use the deck's own transform, including the snow grade and the camera.
 if(instruments){
  const pt=(i,j,h=.015)=>proj(P([i,j,h]));
  const {color,front,rear}=instruments;
  const corners=[pt(-1.14,-.52),pt(1.14,-.52),pt(1.14,.52),pt(-1.14,.52)];
  poly(corners,color+'77');
  poly([...corners,corners[0]],'#122742',3.6);
  poly([...corners,corners[0]],color,2);
  for(const x of [-.275,.275])poly([pt(x,-.52),pt(x,.52)],'#12274288',1);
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
 const deck=[[-.815,-.05],[-.76,-.132],[-.57,-.15],[0,-.132],[.59,-.15],[.77,-.132],[.825,-.056],[.825,.056],[.77,.132],[.59,.15],[0,.132],[-.57,.15],[-.76,.132],[-.815,.05]];
 const skin=h=>deck.map(([i,j])=>[i,j,h+Math.max(0,Math.abs(i)-.6)*.36]);
 link(skin(0),skin(.035),black);
 const upper=skin(.035);
 for(let i=0;i<6;i++)face([upper[i],upper[i+1],upper[12-i],upper[13-i]],i===1||i===4?navy:accent);
 face([upper[6],upper[7],[.71,0,.084]],ice);
 const bend=.045+.06*v.rate(f)/60;
 for(let d of [-1,1]){
  let X=d*.275;
  solid(black,[[X,-.015,.035,.086,.164],[X,-.015,.104,.081,.165],[X,.04,.16,.073,.085]]);
  solid(ice,[[X,0,.098,.086,.04],[X,0,.127,.084,.034]]);
  solid(navy,[[X,.04,.12,.099,.098],[X*1.04,-.11,.45-bend,.094,.1],[d*.12,.07,.78-bend,.126,.143]]);
 }
 solid(accent,[[0,.07,.69-bend,.235,.155],[.018,.045,.93-bend,.194,.145],[.05,-.055,1.165-bend,.237,.153],[.055,-.05,1.21-bend,.13,.115]]);
 solid(black,[[0,.07,.69-bend,.237,.158],[.003,.064,.75-bend,.232,.16]]);
 solid(ice,[[.036,-.02,1.08-bend,.228,.161],[.05,-.055,1.155-bend,.242,.16]]);
 for(let d of [-1,1]){
  let z=1.14-bend+d*.04, reach=.56+d*.07;
  const arm=(x,y,z,r)=>Array.from({length:8},(_,i)=>[x,y+r*cos(pi*i/4),z+r*sin(pi*i/4)]);
  const shoulder=arm(d*.17+.045,-.045,z,.102),elbow=arm(d*.405,-.07,z-.18,.084),cuff=arm(d*reach,-.2,z-.23,.068);
  link(shoulder,elbow,accent);link(elbow,cuff,accent);face(cuff,navy);
  solid(black,[[d*(reach+.035),-.222,z-.342,.05,.06],[d*(reach+.025),-.214,z-.27,.075,.09],[d*reach,-.20,z-.21,.07,.075]]);
 }
 let Z=1.335-bend;
 solid(black,[[.068,-.078,Z-.166,.088,.092],[.068,-.078,Z,.132,.138],[.068,-.078,Z+.089,.117,.12]]);
 solid(ice,[[.068,-.078,Z+.031,.154,.16],[.068,-.078,Z+.127,.129,.135],[.068,-.078,Z+.18,.066,.075]],10);
 solid('#ffae47',[[.139,-.161,Z-.064,.078,.081],[.139,-.161,Z+.015,.101,.099],[.139,-.161,Z+.043,.074,.075]]);
 faces.sort((a,b)=>b.depth-a.depth).forEach(o=>{poly(o.points,o.c);poly([...o.points,o.points[0]],o.c,.6)});
}
