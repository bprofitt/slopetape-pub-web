// Public, memory-only edition. All interactive views use bundled examples.
import {playIntro} from './intro.js?v=4';
import {mountGear} from './gear.js?v=1';
import {createMap} from './explore-map.js?v=recorded1';
import {mountBreakdown,sampleDay} from './run-breakdown.js?v=1';
import {readings,previewItem,sampleDate,clock} from './ride-day.js?v=1';

const $ = id => document.getElementById(id);
const showReadings = window.ReplayMeter.mount($('hud'));
const all = selector => [...document.querySelectorAll(selector)];
const ink = {
  play:'M7 4v16l13-8z', pause:'M6 4h4v16H6z M14 4h4v16h-4z',
  cursor:'M4 3l16 9-7 1-3 7z M13 13l7 7',
  location:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  expand:'M9 4H4v5M15 4h5v5M20 15v5h-5M4 15v5h5',
  shrink:'M4 9h5V4M15 4v5h5M4 15h5v5M15 20v-5h5',
  plus:'M4 12h16M12 4v16',minus:'M4 12h16',
  reset:'M4 4v6h6M4 10a8.3 8.3 0 1 1 .8 6',
  layers:'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5M2 17l10 5 10-5',
  prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
  arrow:'M3 12h17M14 5l7 7-7 7',
  camera:'M3 6h4l2-3h6l2 3h4v14H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  replay:'M2 19l9-15 5 9 2-3 5 9z M8 10l3 2 3-2',
  turns:'M2 12h5l3-9 4 18 3-9h5',
  heatmap:'M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3z M9 2v17M15 5v17',
  friends:'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M17 4a4 4 0 0 1 0 8M18 14a5 5 0 0 1 4 5v2',
  vs:'M4 22V3m0 1c6-5 11 4 17-1v11c-6 5-11-4-17 1M9 3v11m6-9v10m-11-5c6-5 11 4 17-1',
  gear:'M8 3h8v4H8z M5 7h14l2 3v10H3V10z M3 13h18 M9 12v3m6-3v3',
  sessions:'M3 6h7l2 3h9v12H3z M3 6V3h8l2 2h7',
  check:'M4 12l5 5L20 6',
};
function icon(k) {
  return `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="${['play','pause'].includes(k)?'currentColor':'none'}" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${ink[k]}"/></svg>`;
}
all('[data-icon]').forEach(node => node.innerHTML = icon(node.dataset.icon));
const pressed = (node,on) => node.setAttribute('aria-pressed',String(!!on));
const fmt = s => Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const turns = window.turnReview.turns.map(t => {
  const values = t.yaw.map(Math.abs), peak = Math.max(...values);
  return {...t,values,peak,at:values.indexOf(peak)/25};
});
const seconds = turns.at(-1).start+turns.at(-1).duration;
const sports={board:'Snowboard',skis:'Skis'};
const dayCache=new Map();
function exampleDay(player,clip){
  if(!dayCache.has(clip)){
    const tracks=player.dayRuns(clip==='skis'?'alpine_ski':'snowboard');
    const day=sampleDay(tracks,clip);
    // VS uses the first Sutten descent. Only the ghost preview draws this line.
    day.ghost=tracks[0].fix.map(([,x,y])=>[x,y]);
    dayCache.set(clip,day);
  }
  return dayCache.get(clip);
}
const views = {replay:'Replay',turns:'Turns',heatmap:'Heatmap',friends:'Friends',vs:'VS',sessions:'Sessions',gear:'Gear'};
const state = {
  tab:'replay', ride:'field', selected:'board', outfit:'tide',
  run:1, stats:'run', friendsView:'meet', item:'day', recipient:'',
  source:'group',layer:'traffic',focus:'resort',line:false,friends:true,pin:false,
  rival:'Mika',align:false,vsSport:'snowboard',
};
const gear=mountGear($('gearDemo'),{
  onSport(sport){
    state.selected=sport;
    state.vsSport=sport==='skis'?'alpine_ski':'snowboard';
  },
  onReplay(run,sport){
    state.run=run;
    selectRide(sport);
    bringIntoView();
    document.querySelector('[data-tab="replay"]').focus({preventScroll:true});
  }
});
const sheet=$('run-breakdown');
const renderSheet=mountBreakdown(sheet,(sport,index)=>{
  manual();
  state.selected=sport;
  state.vsSport=sport==='skis'?'alpine_ski':'snowboard';
  if(state.tab==='replay')state.ride=sport;
  if(index)state.run=index;
  state.stats=index?'run':'day';
  show(state.tab,{camera,rate});
});
sheet.querySelector('.rs-open').addEventListener('click',e=>{
  e.preventDefault();
  manual();
  state.selected=currentClip;
  if(state.stats==='day')show('sessions');
  else selectRide(currentClip);
  $('app').scrollIntoView({block:'start'});
  document.querySelector('[data-tab][aria-pressed=true]').focus({preventScroll:true});
});
const sheetLink='<button class="rs-jump" data-go="breakdown" disabled>Compare runs &amp; time in zones ↓</button>';
function focusSheet(){
  sheet.scrollIntoView({block:'start'});
  sheet.focus({preventScroll:true});
}
const fieldStart = 2.45 / seconds;
const rival = () => ({name:state.rival,finish:state.rival==='Mika'?236:233,align:state.align});
const maps = () => ['heatmap','friends'].includes(state.tab);
const field = () => state.tab==='turns'||currentClip==='field';
const frameKind = () => field()?'compare':'run';
const viewButtons = Object.entries(views).map(([id,name]) =>
  `<button data-tab="${id}" aria-pressed="false">${icon(id)}${name}</button>`).join('');
$('tabs').innerHTML=viewButtons;

function selectOptions(items,selected) {
  return Object.entries(items).map(([value,label]) =>
    `<option value="${value}" ${String(selected)===value?'selected':''}>${label}</option>`).join('');
}
function choices(items,selected,action) {
  return `<div class="switches">${Object.entries(items).map(([v,label]) =>
    `<button data-${action}="${v}" aria-pressed="${selected===v}">${label}</button>`).join('')}</div>`;
}
function action(text,tab) {
  return `<button class="jump" data-go="${tab}">${text}${icon('arrow')}</button>`;
}
function stat(label,id,value='—') {
  return `<div><dt>${label}</dt><dd id="${id}">${value}</dd></div>`;
}
function heading(kicker,title) {
  return `<p class="tag">${kicker}</p><h3>${title}</h3>`;
}
function colorLabel(name,colour) {
  return `<span class="key ${colour}">${name}</span>`;
}
function samples(values,x=0,span=1,max=60) {
  return values.map((v,i)=>[1000*(x+i/values.length*span),49-46*v/max]);
}
function graph(coords,color,dashed=false,fill=false) {
  const points=coords.map(([x,y])=>x.toFixed(2)+','+y.toFixed(2)).join(' ');
  return (fill?`<polygon points="${coords[0][0]},50 ${points} ${coords.at(-1)[0]},50" fill="${color}" opacity=".16"/>`:'')+
    `<polyline vector-effect="non-scaling-stroke" stroke-linejoin="round" fill="none" stroke="${color}" stroke-width="2" ${dashed?'stroke-dasharray="4 4"':''} points="${points}"/>`;
}
const teal='#47eddb',pink='#ff70b7',gold='#ffd074';
const overlayGraph = () => [turns[0],turns[2]].map((t,i) => graph(samples(t.values),i?pink:teal)).join('');
function trace(fold=false) {
  let front=[], rear='';
  for (const t of turns){
    front=front.concat(samples(t.values,t.start/seconds,t.duration/seconds));
    const lag = t.n===53 ? 8 : t.n===55 ? 1 : 0;
    if(lag){
      const offset=lag/25;
      rear+=graph(samples(t.values.slice(0,-lag),(t.start+offset)/seconds,(t.duration-offset)/seconds),pink,true);
    }
  }
  return fold?overlayGraph():graph(front,teal,false,true)+rear;
}
function plot(fold=false) {
  return `<div class="plot">
    <svg viewBox="0 0 1000 50" preserveAspectRatio="none" aria-hidden="true">${trace(fold)}</svg>
    <i id="cursor"></i>
    <input id="chartSeek" type="range" min="0" max="10000" aria-label="Scrub rotation chart">
  </div>`;
}
function switchRow(id,label,checked) {
  return `<label class="flip">${label}<input type="checkbox" role="switch" id="${id}" ${checked?'checked':''}></label>`;
}
function ridePicker(){
  return `<select id="clip" aria-label="Choose a ride">${selectOptions(
    {field:'Board · Recorded',board:'Board · Simulated',skis:'Skis · Simulated'},state.ride)}</select>`;
}
function runPicker(){
  return `<div class="switches run-picker" role="group" aria-label="Choose run">${[1,2,3].map(n=>
    `<button data-run="${n}" aria-pressed="${state.run===n}">Run ${n} <span></span></button>`).join('')}</div>`;
}
function statGrid(stats,label){
  return `<dl class="reading-grid" aria-label="${label}">${readings(stats).map(([name,value])=>
    `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
}
function displayStats(day){
  renderSheet(day,currentClip,state.stats==='day'?0:state.run);
  sheet.hidden=false;
  $('inspector').querySelector('[data-go=breakdown]').disabled=false;
  all('[data-run]').forEach(b=>b.querySelector('span').textContent=clock(day.runs[b.dataset.run-1].seconds));
  if($('dayGrid'))$('dayGrid').innerHTML=statGrid(day.totals,'Day statistics');
  if(!$('runGrid'))return;
  const run=day.runs[state.run-1], whole=state.stats==='day';
  $('runGrid').innerHTML=whole?statGrid(day.totals,'Day statistics')+
    `<p class="note">${sampleDate} · 3 simulated runs · ${sports[state.ride]}</p>`:
    statGrid(run,'Run statistics')+
    `<p class="note">Altitude ${Math.round(run.low)}–${Math.round(run.high)} m · ${clock(run.seconds)} elapsed · No GPS gaps</p>
    <button class="gear-link" data-go="gear">Gear · ${gear.assignment(state.ride,state.run)}</button>`;
}
function friendPanel(){
  const modes=choices({meet:'Meet up',sync:'Peer Sync'},state.friendsView,'friends-view');
  if(state.friendsView==='meet')return `${modes}
    ${heading('Simulated locations','On the mountain')}
    <div class="people">
      <div>${colorLabel('You','mint')}<span>Sutten</span></div>
      <div>${colorLabel('Mika','rose')}<span>Nordhang</span></div>
      <div>${colorLabel('Alex','lilac')}<span>Stümpfling</span></div>
    </div>
    ${switchRow('showFriends','Show friends',state.friends)}
    ${switchRow('showPin','Meet at Suttenbahn',state.pin)}
    <p class="note">Try a meeting pin at the top station. Nothing is sent and your location stays private.</p>
    ${action('Compare a run with a friend','vs')}`;
  return `${modes}
    ${heading('Simulation · Nothing is sent','Peer-to-peer sharing')}
    <label class="pick">Share with<select id="recipient">${selectOptions(
      {'':'Choose friends',Mika:'Mika',Alex:'Alex',group:'Mika &amp; Alex'},state.recipient)}</select></label>
    ${choices({day:'Day card',ghost:'Ghost',map:'Heatmap'},state.item,'item')}
    <div class="peer-card" id="payload" aria-live="polite"></div>
    <button class="solid" id="exchange" disabled>Simulate exchange</button>
    <div id="receipt" role="status" hidden></div>`;
}
function displayItem(){
  const day=dayCache.get(state.selected);
  if(!day||!$('payload'))return;
  const item=previewItem(state.item,day,sports[state.selected]);
  $('payload').innerHTML=`<strong>${item.title}</strong><p>${item.body}</p><p class="note">${item.note}</p>`;
  $('receipt').hidden=true;
  $('receipt').replaceChildren();
  $('exchange').disabled=!state.recipient;
}
function simulateExchange(focus=true){
  if(!state.recipient||!$('payload'))return;
  const names=state.recipient==='group'?'Mika and Alex':state.recipient;
  const result={day:['day card','See day stats','sessions'],ghost:['ghost','Compare ghosts','vs'],
    map:['group heatmap','Explore the heatmap','heatmap']}[state.item];
  $('receipt').innerHTML=`<p>${icon('check')} Simulated · ${names} received the ${result[0]}.</p>${action(result[1],result[2])}`;
  $('receipt').hidden=false;
  $('exchange').disabled=true;
  if(focus)$('receipt').querySelector('button').focus({preventScroll:true});
}
function detail() {
  if (state.tab==='turns') return `
    ${heading('Recorded · Front boot','Turn 53 vs 55')}
    <div class="caption">Peak rotation in two left turns</div>
    ${plot(true)}
    <div class="legend">${colorLabel('Turn 53','mint')}${colorLabel('Turn 55','rose')}</div>
    <div class="peak-picks">${[turns[0],turns[2]].map(t =>
      `<button data-peak="${t.n}" aria-label="Jump to peak of turn ${t.n}"><strong>${t.at.toFixed(2)} s</strong>
      <span>${Math.round(100*t.at/t.duration)}% into turn ${t.n}</span></button>`).join('')}</div>
    <p class="note">The turns took almost the same time. Your front boot rotated fastest near the start of 53 and near the end of 55. Tap a peak to jump there.</p>
    ${action('Replay all three turns','linked')}`;
  if(state.tab==='heatmap') return `
    ${heading('Simulated activity','Piste heatmap')}
    <label class="pick">Source<select id="mapSource">${selectOptions({group:'Group map',run:'My run',legacy:'Traffic only'},state.source)}</select></label>
    <label class="pick">Area<select id="focus">${selectOptions({resort:'Spitzingsee',sutten:'Sutten-Talabfahrt',stumpfling:'Stümpfling-Talabfahrt'},state.focus)}</select></label>
    ${choices({traffic:'Traffic',speed:'Speed',stops:'Stops'},state.layer,'layer')}
    ${switchRow('showLine','Overlay my run',state.line)}
    <p class="note" id="mapNote"></p>
    ${action('Find friends on this map','friends')}`;
  if(state.tab==='friends') return friendPanel();
  if(state.tab==='vs') return `
    ${heading('Simulated · Sutten · Run 1','Ghost replay')}
    ${choices({Mika:'You vs Mika',Alex:'You vs Alex'},state.rival,'rival')}
    <div class="scores"><div>${colorLabel('You','mint')}<strong>4:00</strong></div>
    <div>${colorLabel(state.rival,'rose')}<strong>${fmt(rival().finish)}</strong></div></div>
    <div class="caption">Line up both runs by</div>
    ${choices({time:'Elapsed time',route:'Route %'},state.align?'route':'time','align')}
    <p class="note" id="vsInfo"></p>
    ${action('Explore the piste','heatmap')}`;
  if(state.tab==='sessions') return `
    ${heading(sampleDate+' · Simulated','Day stats · 3 runs')}
    ${choices(sports,state.selected,'session')}
    <div id="dayGrid" aria-live="polite"></div>
    ${sheetLink}
    ${runPicker()}
    ${action('Open run '+state.run+' in Replay','selected')}
    <div class="day-links"><button data-go="sync">Preview day card</button>
    <button data-go="gear">Assign gear</button>
    <button data-go="tools">Ride review</button>
    <button data-go="linked">Turns 53–55</button></div>`;
  if(state.ride!=='field') return `
    ${ridePicker()}
    <h3>Sutten descent</h3>
    ${runPicker()}
    ${choices({run:'Run statistics',day:'Day stats'},state.stats,'stats')}
    <div id="runGrid" aria-live="polite"></div>
    ${sheetLink}
    <div class="caption">Terrain view · <span id="altitude"></span></div>
    ${choices({follow:'Follow',whole:'Run',all:'Resort'},'follow','cam')}
    ${action('Race a ghost on run 1','vs')}`;
  return `
    ${ridePicker()}
    <h3>Turns 53–55</h3>
    <dl class="stats">${stat('Front rotation','front')+stat('Turn peak','turnPeak')}</dl>
    <div class="legend">${colorLabel('Front boot','mint')}${colorLabel('Rear · simulated','rose')}</div>
    ${plot()}
    <div class="turns">${turns.map(t=>`<button data-turn="${t.n}" aria-label="Jump to turn ${t.n} peak">T${t.n}<span>${t.duration.toFixed(2)} s</span></button>`).join('')}</div>
    ${action('Compare 53 and 55','turns')}`;
}

let atlas, mapPromise, generation=0, api=null, animation=0, camera, rate, currentClip;
const frames=new Map();
function makeFrame(kind) {
  if(frames.has(kind)) return frames.get(kind);
  const el=document.createElement('iframe');
  el.dataset.studio=kind;
  el.title=kind==='compare'?'Spitzingsee snowboard replay':'Simulated Sutten descent';
  const ready=new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('Loading timed out')),15000);
    el.addEventListener('studioready',()=>{
      clearTimeout(timer);
      resolve(el.contentWindow.studio);
    },{once:true});
    el.addEventListener('studioerror',()=>{
      clearTimeout(timer);
      reject(Error('Terrain unavailable'));
    },{once:true});
    el.addEventListener('studiograb',()=>{
      if(tour.running)hold();
      showMenu(false);
    });
    el.addEventListener('studiotouch',()=>{manual();showMenu(false)});
    el.addEventListener('studioescape',escapeView);
    el.addEventListener('studioorbit',()=>{camera='orbit';$('camera').value=camera});
  });
  const result={el,ready};
  frames.set(kind,result);
  el.src='mountain/'+kind+'.html?v=decal1';
  $('scene').prepend(el);
  return result;
}
function showMenu(open) {
  $('layerMenu').hidden=!open;
  $('options').setAttribute('aria-expanded',String(open));
}
function updateMap() {
  const people=state.tab==='friends';
  const preview=people&&state.friendsView==='sync';
  if(preview&&state.item!=='day'){
    const ghost=state.item==='ghost';
    $('mapKey').innerHTML=ghost?colorLabel('Simulated ghost · Run 1','mint'):
      '<span>Fewer riders</span><span class="scale traffic"></span><span>More riders</span>';
    atlas?.set({mode:ghost?'ghost':'heatmap',focus:ghost?'sutten':'resort',layer:'traffic',
      line:false,source:'group',ghost:ghost?dayCache.get(state.selected)?.ghost:null});
    return;
  }
  const legend={
    traffic:['Fewer riders','More riders','Gold lines show where more riders passed. Popularity tells you nothing about snow conditions.'],
    speed:['Slower','Faster','Compare relative speeds along the piste. Colour reflects the simulated rides, not a recommended speed.'],
    stops:['Fewer stops','More stops','Pink clusters show where the simulated riders stopped. Zoom in to separate nearby pistes.']
  }[state.layer];
  if(state.source==='run'&&state.layer==='traffic')
    legend.splice(0,3,'One pass','More passes','Gold traces your simulated passes. Choose another area to inspect a different descent.');
  if(state.source==='legacy')legend[2]='Traffic only. This older group map has no shared speeds or stops.';
  for(const b of all('[data-layer]')){
    b.disabled=state.source==='legacy'&&b.dataset.layer!=='traffic';
    pressed(b,b.dataset.layer===state.layer);
  }
  $('mapKey').innerHTML=preview?'Sample locations stay off the day card':people ?
    '<span>Spitzingsee</span><span>Sample positions only</span>':
    `<span>${legend[0]}</span><span class="scale ${state.layer}"></span><span>${legend[1]}</span>`;
  if(state.line&&!people){
    $('mapKey').insertAdjacentHTML('beforeend',colorLabel('My run','mint'));
  }
  if($('mapNote')) $('mapNote').textContent=legend[2];
  atlas?.set({
    mode:state.tab,source:state.source,focus:people?'resort':state.focus,layer:state.layer,
    line:!people&&state.line,friends:people&&state.friends,pin:people&&!preview&&state.pin,
  });
}
function cameraChanged(name) {
  camera=name;
  $('camera').value=name;
  api?.camera(name);
  all('[data-cam]').forEach(b=>pressed(b,b.dataset.cam===name));
}
function updatePlayer(){
  if(!api)return;
  const s=api.status(), f=field();
  const reading=f?state.tab==='turns'?(s.phase*100).toFixed(0)+'%':s.elapsed.toFixed(2)+'s':fmt(s.elapsed);
  $('time').textContent=reading;
  const percent=(s.phase*100).toFixed(2)+'%';
  for(const name of ['seek','chartSeek']){
    const el=$(name);
    if(el){el.value=Math.round(s.phase*10000);el.setAttribute('aria-valuetext',reading)}
  }
  $('rail').style.setProperty('--pos',percent);
  if($('cursor'))$('cursor').style.left=percent;
  if(s.playing!==($('play').getAttribute('aria-label')==='Pause replay')){
    $('play').innerHTML=icon(s.playing?'pause':'play');
    $('play').setAttribute('aria-label',s.playing?'Pause replay':'Play replay');
  }
  if($('front')){
    $('front').textContent=Math.round(s.front)+'°/s';
    $('turnPeak').textContent=Math.round(turns.find(t=>t.n===s.turn).peak)+'°/s';
  }
  if($('altitude'))$('altitude').textContent=Math.round(s.altitude)+' m';
  let race='';
  if(state.tab==='turns'){
    all('[data-peak]').forEach(b=>pressed(b,Number(b.dataset.peak)===s.turn));
  } else if(state.tab==='vs'){
    race=state.align ? Math.round(100*s.phase)+'% · '+(s.mine-s.theirs).toFixed(1)+' s apart' :
      s.phase===1 ? state.rival+' finishes '+(240-s.theirs)+' s earlier' :
        'You '+Math.round(100*s.phase)+'% · '+state.rival+' '+Math.round(s.peer/2.4)+'%';
    $('vsInfo').textContent=state.align?
      'Match the same point on the run and compare the time each rider needed to get there.':
      'Start together and see where a gap opens up. The pink trace follows '+state.rival+'.';
  } else if(f){
    all('[data-turn]').forEach(b=>pressed(b,Number(b.dataset.turn)===s.turn));
  }
  showReadings(s,race);
  cancelAnimationFrame(animation);
  if(s.playing)animation=requestAnimationFrame(updatePlayer);
}
function play(){
  api?.play();
  updatePlayer();
}
function pause(){
  api?.pause();
  updatePlayer();
}
function jump(value){
  api?.seek(value);
  updatePlayer();
}
function setupPlayer(opts) {
  const f=field(), compare=state.tab==='turns', vs=state.tab==='vs', sessions=state.tab==='sessions';
  const clip=currentClip;
  const cams=f ?
    {chase:'Follow',offset:'Three-quarter',orbit:'Overview',top:'2D map',rider:'Close',side:'Trackside',face:'Front',sky:'Sky follow'}:
    {follow:'Follow',offset:'Three-quarter',whole:'Full run',above:'2D map',all:'Resort',side:'Trackside',face:'Front',sky:'Sky follow'};
  const speeds=f ? [0.25,0.5,1,2]:[1,2,4,8,16];
  camera=opts.camera||(compare?'orbit':f?'chase':sessions?'whole':'follow');
  rate=opts.rate??(compare?0.5:f?1:vs?4:2);
  const position=opts.position??(compare?.47:f?fieldStart:vs?.48:106.5/240);
  $('camera').innerHTML=selectOptions(cams,camera);
  $('rate').innerHTML=speeds.map(v=>selectOptions({[v]:v+'×'},rate)).join('')+selectOptions({auto:'Auto'},rate);
  $('guides').checked=false;
  $('headingOption').hidden=!f;
  for(const item of $('layerMenu').querySelectorAll('.relief')) item.hidden=f;
  $('contours').checked=false;
  for(const key of ['ribbon','plane','trail','showRider','pistes','lifts','snowMesh','routeLineLayer']) $(key).checked=true;
  api.load({compare,sport:clip==='skis'?'alpine_ski':'snowboard',camera,position,speed:rate,
    run:vs?1:state.run,opponent:vs?rival():null});
  $('total').textContent=compare?'100%':f?seconds.toFixed(2)+'s':clock(api.status().seconds);
  api.outfit(state.outfit);
  let profile;
  if(f)profile=compare?overlayGraph():turns.map((t,i)=>
    graph(samples(t.values,t.start/seconds,t.duration/seconds),[teal,gold,pink][i],false,true)).join('');
  else {
    const heights=api.profile(),min=Math.min(...heights);
    if(!vs)displayStats(exampleDay(api,clip));
    profile=graph(samples(heights.map(z=>z-min),0,1,Math.max(...heights)-min),teal,false,true);
  }
  $('rail').querySelector('svg').innerHTML=profile;
  updatePlayer();
}
async function show(tab,opts={}) {
  const serial=++generation;
  const active=document.activeElement;
  const restoreFocus=$('inspector').contains(active);
  pause();
  api=null;
  if(tab!=='friends')state.recipient='';
  if(tab==='sessions'&&state.tab!=='sessions')state.stats='day';
  if(tab!=='sessions'&&(tab!=='replay'||state.ride==='field'))sheet.hidden=true;
  state.tab=tab;
  currentClip=tab==='turns'?'field':tab==='sessions'?state.selected:tab==='vs'?
    (state.vsSport==='alpine_ski'?'skis':'board'):state.ride;
  const isMap=maps();
  const reset=$('reset');
  reset.title=isMap?'Reset map':'Reset camera behind rider';
  reset.setAttribute('aria-label',reset.title);
  showMenu(false);
  $('app').dataset.panel=tab;
  all('[data-tab]').forEach(b=>pressed(b,b.dataset.tab===tab));
  $('workspace').hidden=tab==='gear';
  $('gearDemo').hidden=tab!=='gear';
  if(tab==='gear'){
    $('wait').hidden=$('hud').hidden=true;
    gear.show(state.selected);
    if(restoreFocus)document.querySelector('[data-tab="gear"]').focus({preventScroll:true});
    updateStory();
    return;
  }
  $('inspector').innerHTML=detail();
  if(restoreFocus){
    const control=active.id==='clip'?$('clip'):
      active.dataset.session?document.querySelector('[data-session][aria-pressed=true]'):
      active.dataset.run?document.querySelector('[data-run][aria-pressed=true]'):
      active.dataset.friendsView?document.querySelector('[data-friends-view][aria-pressed=true]'):null;
    (control||document.querySelector('[data-tab][aria-pressed=true]')).focus({preventScroll:true});
  }
  $('wait').hidden=false;
  $('wait').textContent=isMap?'Drawing the piste map…':'Opening the mountain…';
  $('atlas').hidden=!isMap;
  $('hud').hidden=$('overlays').hidden=$('transport').hidden=document.querySelector('.zoom').hidden=true;
  $('mapKey').hidden=!isMap;
  for(const [kind,{el}] of frames) el.hidden=isMap||kind!==frameKind();
  updateStory();
  try{
    if(isMap){
      mapPromise??=createMap($('atlas'));
      atlas=await mapPromise;
      if(serial!==generation)return;
      atlas.resize();
      updateMap();
      if($('payload')){
        // A direct link to Friends can arrive before either player has opened.
        if(!dayCache.has(state.selected)){
          const target=makeFrame('run');
          target.el.hidden=true;
          const player=await target.ready;
          if(serial!==generation)return;
          exampleDay(player,state.selected);
        }
        displayItem();
        updateMap();
      }
    }else{
      const target=makeFrame(frameKind());
      const player=await target.ready;
      if(serial!==generation)return;
      api=player;
      setupPlayer(opts);
      $('hud').hidden=$('overlays').hidden=$('transport').hidden=false;
    }
    $('wait').hidden=true;
    document.querySelector('.zoom').hidden=false;
    if(opts.autoplay&&api&&tour.running&&!document.hidden)play();
  } catch(error) {
    if(serial!==generation)return;
    if(isMap&&!atlas) mapPromise=null;
    else {
      const kind=isMap?'run':frameKind();
      frames.get(kind)?.el.remove();
      frames.delete(kind);
    }
    api=null;
    sheet.hidden=true;
    $('wait').innerHTML='Couldn’t open this view. <button data-go="retry">Try again</button>';
    stopTour(false);
    console.warn('Preview unavailable',error);
  }
}
function selectRide(key){
  state.ride=key;
  if(key!=='field')state.selected=key;
  state.vsSport=key==='skis'?'alpine_ski':'snowboard';
  state.stats='run';
  show('replay');
}

const instructions={
  replay:'Drag sideways to orbit, up or down to tilt. '+(matchMedia('(any-pointer: coarse)').matches?'Pinch to zoom.':'Arrow keys work too.')+' ↺ resets behind the rider.',
  turns:'Compare the peaks, then rotate the two tracks together.',
  heatmap:'Zoom into a piste, change the layer or add your own line.',
  friends:'Drop a meeting pin or try Peer Sync with a friend.',
  vs:'Race a friend by time or line up the same stretch of piste.',
  gear:'Assign each run a setup. Compare visits to see what happened when you switched back.',
  sessions:'Compare runs below the replay. Choose All or a numbered run to see turn rhythm and time in heatmap zones.'
};
const steps=[
  {name:'Three linked turns',text:'Watch the edge ribbon change colour as the rider rolls from heel to toe.',tab:'replay',
    state:{ride:'field',selected:'board',run:1,stats:'run',vsSport:'snowboard'},position:.08,rate:1,auto:true},
  {name:'Early or late?',text:'Turn 53 peaks at 15%. Turn 55 waits until 83%. Watch where the lines separate.',tab:'turns',
    position:0,rate:.5,auto:true},
  {name:'Three runs, one day',text:'Compare three ski runs. Select a row below the replay to see turn rhythm and time in heatmap zones.',tab:'sessions',
    state:{selected:'skis',run:1,vsSport:'alpine_ski'},camera:'whole',position:.18,rate:8,auto:true,
    midway(){cameraChanged('follow');rate='2';$('rate').value=rate;api.speed(rate)}},
  {name:'A run with a friend',text:'Race Mika by time, then match the same point on the piste to see the gap.',tab:'vs',
    state:{vsSport:'alpine_ski',rival:'Mika',align:false},position:.38,rate:2,auto:true,
    midway(){setOpponent('Mika',true)}},
  {name:'The popular line',text:'Brighter paths have more riders. See how your line in teal compares on Sutten.',tab:'heatmap',
    state:{focus:'resort',line:false,layer:'traffic',source:'group'},
    midway(){state.focus=$('focus').value='sutten';state.line=$('showLine').checked=true;updateMap()}},
  {name:'Meet at the lift',text:'Find Mika and Alex and choose a place to meet. Everyone on this map is simulated.',tab:'friends',
    state:{friendsView:'meet',friends:true,pin:false},
    midway(){state.pin=$('showPin').checked=true;updateMap()}},
  {name:'Peer Sync',text:'Mika can compare your day totals. Sharing the shape of your run takes a separate choice.',tab:'friends',
    state:{friendsView:'sync',item:'day',recipient:'Mika',selected:'skis'},
    midway(){simulateExchange(false)}},
  {name:'Compare gear',text:'Check how often you used each setup. Compare the same turns before and after a swap.',tab:'gear',
    state:{selected:'skis'}}
];
const tour={running:false,active:false,index:0,last:0,ms:0,raf:0,finished:false};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const duration=9500;
$('steps').innerHTML=steps.map((s,i)=>`<button aria-label="Demo step ${i+1}, ${s.name}" data-step="${i}"><i></i></button>`).join('');
function updateStory(){
  const s=steps[tour.index];
  $('sequence').hidden=!tour.active;
  $('tour').classList.toggle('guided',tour.active);
  $('story').innerHTML=tour.active?
    `<b>${tour.index+1}/${steps.length} · ${s.name}</b> ${s.text}`:
    `<b>${tour.finished?'Tour complete':tour.handsOn?'You’re in control':'Interactive preview'}</b> ${instructions[state.tab]}`;
  $('demoLabel').textContent=tour.running?'Pause demo':tour.active?'Resume demo':tour.finished?'Replay demo':'Play demo';
  $('demo').firstElementChild.innerHTML=icon(tour.running?'pause':'play');
  pressed($('demo'),tour.active);
  pressed($('manual'),!tour.active);
  all('[data-step]').forEach((b,i)=>{
    if(i===tour.index)b.setAttribute('aria-current','step');
    else b.removeAttribute('aria-current');
    b.style.setProperty('--fill',i<tour.index?'100%':i===tour.index?100*tour.ms/duration+'%':'0%');
  });
  $('previous').disabled=tour.index===0;
  $('next').setAttribute('aria-label',tour.index===steps.length-1?'Finish demo':'Next demo step');
}
function stopTour(keep) {
  tour.running=false;
  tour.active=keep;
  cancelAnimationFrame(tour.raf);
  updateStory();
}
function manual(keepPlaying=false){
  if(tour.active||tour.finished){
    tour.finished=false;
    tour.handsOn=true;
    stopTour(false);
    if(!keepPlaying)pause();
  }
}
function tick(now){
  if(!tour.running)return;
  const previous=tour.ms;
  tour.ms+=Math.max(0,Math.min(350,now-tour.last));
  tour.last=now;
  if(previous<duration/2&&tour.ms>=duration/2)steps[tour.index].midway?.();
  $('steps').children[tour.index].style.setProperty('--fill',100*tour.ms/duration+'%');
  if(tour.ms>=duration) return goStep(tour.index+1);
  tour.raf=requestAnimationFrame(tick);
}
function resume(){
  tour.running=true;
  updateStory();
  tour.last=performance.now();
  cancelAnimationFrame(tour.raf);
  tour.raf=requestAnimationFrame(tick);
}
async function goStep(index) {
  if(index<0)return;
  cancelAnimationFrame(tour.raf);
  if(index===steps.length){
    tour.finished=true;
    stopTour(false);
    pause();
    return;
  }
  const s=steps[index];
  Object.assign(tour,{active:true,index,ms:0,finished:false});
  Object.assign(state,s.state);
  await show(s.tab,{...s,autoplay:s.auto&&!reduced.matches});
  if(tour.running&&tour.index===index){
    if(maps())atlas.reset();
    resume();
  }
}
function hold(){
  if(tour.running)stopTour(true);
  pause();
}
function bringIntoView() {
  if(!$('workbench').classList.contains('large'))$('explore').scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
}
let seenIntro=false;
function beginTour(){
  if(!$('workbench').classList.contains('large'))
    $('explore').scrollIntoView({block:'start',behavior:'instant'});
  tour.running=true;
  goStep(0);
}
function introduce(){
  seenIntro=true;
  manual();
  pause();
  playIntro({id:state.outfit,start:beginTour});
}
for(const button of all('[data-play-intro]'))button.onclick=introduce;
$('demo').onclick=()=>{
  if(tour.running)return hold();
  if(!tour.active){
    if(!seenIntro&&!reduced.matches)return introduce();
    beginTour();
  } else {
    bringIntoView();
    if(!reduced.matches&&steps[tour.index].auto&&api?.status().phase<1)play();
    resume();
  }
};
$('previous').onclick=()=>goStep(tour.index-1);
$('next').onclick=()=>goStep(tour.index+1);
$('steps').onclick=e=>{
  const b=e.target.closest('button');
  if(b)goStep(Number(b.dataset.step));
};
$('manual').onclick=()=>{
  manual();
  tour.handsOn=true;
  updateStory();
  bringIntoView();
  $('tabs').querySelector('[aria-pressed=true]').focus({preventScroll:true});
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)hold()});
new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)hold()}).observe($('workbench'));

function expand(wide) {
  $('workbench').classList.toggle('large',wide);
  document.body.classList.toggle('expanded',wide);
  for(const node of all('header,.hero,.highlights,#watches,#ride-tools,.paper,footer,.skip'))node.inert=wide;
  $('expand').innerHTML=icon(wide?'shrink':'expand');
  $('expand').setAttribute('aria-label',wide?'Exit expanded preview':'Expand preview');
  pressed($('expand'),wide);
  if(!wide)bringIntoView();
}
$('expand').onclick=()=>expand(!$('workbench').classList.contains('large'));
function escapeView(){
  if(!$('layerMenu').hidden){ showMenu(false);$('options').focus() }
  else if($('workbench').classList.contains('large')){expand(false);$('expand').focus()}
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')escapeView()});
document.addEventListener('click',e=>{
  if(!e.target.closest('.view-options'))showMenu(false);
});
$('options').onclick=()=>showMenu($('layerMenu').hidden);
// Collapsing the tour on button press would move the target before touch release.
for(const event of ['pointerdown','keydown'])$('atlas').addEventListener(event,()=>manual());
function setOpponent(name,align){
  Object.assign(state,{rival:name,align});
  all('[data-rival]').forEach(x=>pressed(x,x.dataset.rival===name));
  all('[data-align]').forEach(x=>pressed(x,(x.dataset.align==='route')===align));
  const score=document.querySelector('.scores>div:last-child');
  score.innerHTML=colorLabel(name,'rose')+`<strong>${fmt(rival().finish)}</strong>`;
  api?.opponent(rival());
  updatePlayer();
}
$('app').addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b||b.id==='expand')return;
  manual(b.id==='play');
  const a=b.dataset;
  if(a.tab){
    if(a.tab==='replay'&&state.tab==='sessions')selectRide(state.selected);
    else show(a.tab);
  }
  if(a.go) {
    if(b.closest('#receipt')){
      if(a.go==='vs'){
        state.rival=state.recipient==='Alex'?'Alex':'Mika';
        state.vsSport=state.selected==='skis'?'alpine_ski':'snowboard';
      }
      if(a.go==='heatmap')Object.assign(state,{focus:'resort',line:false,layer:'traffic',source:'group'});
    }
    if(a.go==='breakdown'){if(!sheet.hidden)focusSheet();return}
    if(a.go==='tools'){
      if($('workbench').classList.contains('large'))expand(false);
      window.dispatchEvent(new CustomEvent('review-sport',{detail:state.selected}));
      location.hash='ride-tools';
      $('ride-tools').scrollIntoView();
      $('reviewDemo').querySelector('[aria-pressed=true]').focus({preventScroll:true});
      return;
    }
    if(a.go==='linked')selectRide('field');
    else if(a.go==='selected')selectRide(state.selected);
    else if(a.go==='sync')openSharing();
    else if(a.go==='friends'){state.friendsView='meet';show('friends')}
    else if(a.go==='retry') show(state.tab);
    else show(a.go);
    if($('app').getBoundingClientRect().top<0)$('app').scrollIntoView({block:'start'});
  }
  if(a.session) {
    state.selected=a.session;
    state.vsSport=a.session==='skis'?'alpine_ski':'snowboard';
    show('sessions');
  }
  if(a.run){
    state.run=Number(a.run);
    state.stats='run';
    show(state.tab,{camera,rate});
  }
  if(a.stats){
    state.stats=a.stats;
    all('[data-stats]').forEach(x=>pressed(x,x===b));
    if(api)displayStats(exampleDay(api,state.ride));
  }
  if(a.friendsView){
    state.friendsView=a.friendsView;
    state.recipient='';
    show('friends');
  }
  if(a.item){
    state.item=a.item;
    state.recipient=$('recipient').value='';
    all('[data-item]').forEach(x=>pressed(x,x===b));
    displayItem();
    updateMap();
  }
  if(b.id==='exchange')simulateExchange();
  if(a.layer){
    state.layer=a.layer;
    all('[data-layer]').forEach(x=>pressed(x,x===b));
    updateMap();
  }
  if(a.rival||a.align)setOpponent(a.rival||state.rival,a.align?a.align==='route':state.align);
  if(a.cam)cameraChanged(a.cam);
  if(a.peak&&api) {
    if(!['orbit','top'].includes(camera))cameraChanged('orbit');
    api.peak(a.peak);
    updatePlayer();
  }
  if(a.turn&&api){
    const t=turns.find(t=>t.n===Number(a.turn));
    jump((t.start+t.at)/seconds);
  }
  if(b.id==='play')api?.status().playing?pause():play();
  if(['closer','further'].includes(b.id)){
    const factor=b.id==='closer'?1.3:1/1.3;
    if(maps())atlas?.zoom(factor);
    else api?.zoomBy(factor);
  }
  if(b.id==='reset')maps()?atlas?.reset():cameraChanged(field()?'chase':'follow');
});
$('app').addEventListener('input',e=>{
  if(['seek','chartSeek'].includes(e.target.id)){
    manual();
    jump(Number(e.target.value)/10000);
  }
});
$('app').addEventListener('change',e=>{
  const {id,value,checked}=e.target;
  manual();
  if(id==='camera')cameraChanged(value);
  if(id==='rate'){rate=value;api?.speed(value)}
  if(id==='clip')selectRide(value);
  if(['ribbon','plane','guides','trail','showRider','pistes','lifts','snowMesh','routeLineLayer','contours'].includes(id))api?.layer(id,checked);
  if(id==='outfit'){state.outfit=value;api?.outfit(value)}
  if(id==='mapSource'){
    state.source=value;
    if(value==='legacy')state.layer='traffic';
  }
  if(id==='focus')state.focus=value;
  if(id==='showLine')state.line=checked;
  if(id==='showFriends')state.friends=checked;
  if(id==='showPin')state.pin=checked;
  if(id==='recipient'){state.recipient=value;displayItem()}
  if(maps())updateMap();
});
function openSharing(){
  Object.assign(state,{friendsView:'sync',item:'day',recipient:''});
  show('friends');
}
function openExample(hash){
  manual();
  if(hash==='#run-breakdown'){
    state.stats='day';
    show('sessions').then(()=>{if(!sheet.hidden)focusSheet();else bringIntoView()});
    return;
  }
  if(hash==='#heatmap')show('heatmap');
  else if(hash==='#peer-sync')openSharing();
  else if(hash==='#ghost')show('vs');
  else show(hash==='#gear'?'gear':'sessions');
  document.querySelector('[data-tab][aria-pressed=true]').focus({preventScroll:true});
  bringIntoView();
}
const examples=['#heatmap','#day-stats','#run-breakdown','#peer-sync','#gear','#ghost'];
function reveal(hash){
  const node=$(hash.slice(1));
  if(node?.tagName==='DETAILS')node.open=true;
  if(examples.includes(hash))openExample(hash);
}
window.addEventListener('hashchange',()=>reveal(location.hash));
all('a[href^="#"]').forEach(a=>a.addEventListener('click',()=>{
  if(a.hash==='#explore')manual();
  if(location.hash===a.hash||!examples.includes(a.hash))reveal(a.hash);
}));
// Keep older ride bookmarks useful after moving detailed examples off the homepage.
const legacy=new Set('mountain questions demo raw practice catch rhythm debrief coach technique visits torso studio runs apps web-app heatmap protected how cues timing grip angle edge ski-timing open progress'.split(' '));
const old=location.hash.slice(1);
const skis=new URLSearchParams(location.search).get('sport')==='skis';
if(legacy.has(old)&&!['mountain','web-app','heatmap','demo'].includes(old)){
  location.replace('examples.html'+(skis?'?sport=skis':'')+'#'+old);
} else {
  const run=Number(new URLSearchParams(location.search).get('run'));
  if(old==='explore'&&[1,2,3].includes(run)){
    state.run=run;
    state.ride=skis?'skis':'board';
  }
  if(skis||old==='mountain'){
    state.ride=state.selected=skis?'skis':'board';
    state.vsSport=skis?'alpine_ski':'snowboard';
  }
  reveal(location.hash);
  if(!examples.includes(location.hash))show(old==='demo'?'turns':'replay');
  if(legacy.has(old)&&old!=='heatmap'){
    history.replaceState(null,'','#explore');
    $('explore').scrollIntoView();
  }
}
