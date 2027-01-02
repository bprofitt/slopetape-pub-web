// Memory-only sport libraries. The public examples never open a rider's files.
import {clock,km,dropText,sampleDate} from './ride-day.js?v=1';

// Sutten day data to the nearest centimetre, checked against the player in preview_browser.py.
// Keep Gear available even without a loaded 3D player.
export const sampleRuns={
  board:[[2375.80,240,500.55],[2365.02,260,500.20],[2328.28,225,500.02]],
  skis:[[2282.15,240,500.09],[2263.66,260,500.58],[2268.93,225,500.12]]
};
const equipment={
  board:{Board:['Ridge 159W','Vale 160W'],Bindings:['Latch L','Pivot L'],Boots:['Echo 44','Loop 44'],
    Stance:['Regular · 56 cm','Regular · 58 cm'],Rotation:['+15° / −9°','+18° / −9°']},
  skis:{Skis:['Peak 170','Arc 172'],Bindings:['Glide 12','Glide 14'],Boots:['Summit 27.5','Alpine 27.5']}
};
const letters='ABCDEF';
export function trial(sport){
  const swap=sport==='board'?'Bindings':'Skis';
  return {sport,profiles:['Original',swap],assigned:[0,1,0],compare:1,visits:false,snow:'Groomed'};
}
export function usage({sport,assigned},index){
  const runs=sampleRuns[sport].filter((_,i)=>assigned[i]===index);
  const sum=key=>Number(runs.reduce((total,row)=>total+row[key],0).toFixed(2));
  return {runs:runs.length,metres:sum(0),seconds:sum(1),drop:sum(2)};
}

// The equipment lesson has five matched heel (ski: left) turns per pass.
// Keep its label times separate from the GPS samples and independent of gear.
const medians=[2,1.8,1.8];
export function comparison({assigned,compare,visits,snow}){
  const original=assigned.indexOf(0), other=assigned.indexOf(compare);
  if(original===-1||other===-1)
    return {reason:'Assign at least one run to each selected setup.'};
  if(visits&&(original!==0||other!==1||assigned[2]!==0))
    return {reason:'For a repeat check, assign the original setup to runs 1 and 3 and the swap to run 2.'};
  const indices=visits?[0,1,2]:[original,other];
  if(indices.includes(1)&&snow!=='Groomed')
    return {reason:'Run 2 needs the same known snow conditions as the other pass. Usage still counts.'};
  return {indices,seconds:indices.map(i=>medians[i]),delta:medians[other]-medians[original]};
}

// Only the three stationary holds of the app's two-watch exercise are offered.
export function boardAngle(flat,heel,target){
  // Treating the heel as flat and the toe as heel still passes the app's
  // motion checks. Show why the resulting relative angle is misleading.
  if(flat===3&&heel===5&&target>=flat){
    const value=target===3?'0°':'+50°';
    return value+' with incorrect references. The 3 s hold is heelside. Choose 1 s for flat and 3 s for heel.';
  }
  if(flat!==1||heel!==3)return 'Estimate withheld. Pick the flat hold at 1 s and heel hold at 3 s.';
  return {1:'0° · Flat',3:'+30° · Heelside',5:'−20° · Toeside'}[target];
}

function select(id,label,options,selected){
  return `<label>${label}<select id="${id}">${options.map(([key,text])=>
    `<option value="${key}"${key===selected?' selected':''}>${text}</option>`).join('')}</select></label>`;
}
function toggle(id,label,active){
  return `<button id="${id}" aria-pressed="${active}">${label}</button>`;
}
const name=(profile,i)=>letters[i]+' · '+profile;
function setups(model){
  const {profiles,sport}=model;
  const kit=equipment[sport];
  const options=Object.keys(kit).filter(part=>!profiles.includes(part)).map(part=>[part,kit[part][1]+' · '+part]);
  return `<div class="gt-line"><h4>My setups</h4>
    ${options.length?`<div class="gt-pick">${select('gtNew','Swap one item',options,options[0][0])}
      <button id="gtAdd">Add setup</button></div>`:'All sample setups added'}</div>
    <div class="gt-profiles">${profiles.map((profile,i)=>{
      const {runs,metres,seconds,drop}=usage(model,i);
      return `<section class="gt-profile" data-profile="${letters[i]}">
        <h5>${name(profile,i)}</h5>
        <div>${Object.keys(kit).map(key=>key===profile?`<strong>${kit[key][1]}</strong>`:kit[key][0]).join(' · ')}</div>
        <b>${runs?('1 day · '+runs+(runs===1?' run':' runs')+' · '+km(metres)):'No runs assigned'}</b>
        ${runs?`<div>${clock(seconds)} tracked · ${dropText(drop)} descent</div>`:''}</section>`;
    }).join('')}</div>`;
}
function assignments({profiles,sport,assigned},replay){
  const options=[[-1,'Unassigned'],...profiles.map((profile,i)=>[i,name(profile,i)])];
  return `<h4>Assign gear</h4><div class="gt-assign">${assigned.map((setup,i)=>
    `<div>${select('gtRun'+i,'Run '+(i+1),options,setup)}
    ${replay?`<button data-ride="${i+1}" aria-label="Replay run ${i+1}">${clock(sampleRuns[sport][i][1])}</button>`:''}</div>`).join('')}</div>`;
}
function result(model){
  const {reason,indices,seconds,delta}=comparison(model);
  if(reason)return `<b>Comparison unavailable</b><div>${reason}</div>`;
  const edge=model.sport==='board'?'heel':'left';
  const difference=delta===0?'Same duration':Math.abs(delta).toFixed(2)+' s '+(delta<0?'shorter':'longer');
  return `Median duration · 5 matched ${edge} turns per pass
    ${indices.map((i,n)=>`<div class="gt-bar" data-profile="${letters[model.assigned[i]]}">
      <b>${letters[model.assigned[i]]} · Run ${i+1}</b><span><i style="width:${seconds[n]*50}%"></i></span>
      <b>${seconds[n].toFixed(2)} s</b></div>`).join('')}
    <strong>${difference} with ${letters[model.compare]}.</strong>
    ${model.visits?'The repeat on A matches the swap. ':''}
    Runs 2 and 3 have turn ends marked 0.20 s earlier. These labels alone can’t tell you if the gear helped.`;
}
function comparePanel(model){
  const {profiles,compare,visits,snow}=model;
  return `<div class="gt-switch" role="group" aria-label="Comparison">
      ${toggle('gtCompare','Compare setups',!visits)}${toggle('gtVisits','Compare visits',visits)}</div>
    <div class="gt-line">
      ${select('gtOther','A vs',profiles.map((p,i)=>[i,name(p,i)]).slice(1),compare)}
      ${select('gtSnow','Run 2 snow',['Groomed','Soft','Unknown'].map(k=>[k,k]),snow)}
    </div>
    <div class="gt-note">Changed ${profiles[compare].toLowerCase()} · ${equipment[model.sport][profiles[compare]].join(' → ')}<br>
    ${visits?'Original → swap → original on the same line.':'First assigned run for each setup.'}
    Runs 1 and 3 use groomed snow.</div>
    <div id="gtResult">${result(model)}</div>`;
}
function exercise(){
  const holds=[[1,'1 s · Flat'],[3,'3 s · Heel'],[5,'5 s · Toe']];
  return `<details id="gtExercise"><summary>Estimate board angle</summary>
    Stationary exercise · Two simulated boot watches on a 12° slope. Pick two reference holds, then a target time.
    <div class="gt-assign">${select('gtFlat','Flat hold',holds,1)}${select('gtHeel','Heel hold',holds,3)}${select('gtTarget','Target',holds,5)}</div>
    <output id="gtAngle" for="gtFlat gtHeel gtTarget">${boardAngle(1,3,5)}</output>
    Tilt is relative to the flat hold. This exercise can’t measure edge angle during a run.</details>`;
}

export function mountGear(root,{onSport,onReplay}={}){
  const libraries={board:trial('board'),skis:trial('skis')};
  let model=libraries.board;
  const get=id=>root.querySelector('#'+id);
  const panel=document.createElement('div'), status=document.createElement('div');
  status.className='gt-status';
  status.setAttribute('role','status');
  root.append(panel,status);
  function update(focus){
    const exercisePanel=get('gtExercise');
    const pendingSwap=get('gtNew')?.value;
    const board=model.sport==='board';
    panel.innerHTML=`<div class="gt-line"><div><h3>Gear tracker</h3>Sutten · ${sampleDate} · Simulated</div>
      <div class="gt-switch" role="group" aria-label="Gear sport">
      ${toggle('gtBoard','Snowboard',board)}${toggle('gtSkis','Skis',!board)}</div></div>
      <div class="gt-grid"><div>${setups(model)}${assignments(model,onReplay)}</div>
      <div>${comparePanel(model)}${board?exercise():''}</div></div>
      <div class="gt-line gt-foot">Usage comes from Sessions. Turn labels come from a separate simulation. Changes reset on reload.
        <button id="gtReset">Reset ${board?'snowboard':'ski'} example</button></div>`;
    if(!focus)return;
    if(focus!=='gtReset'&&focus!=='gtBoard'&&focus!=='gtSkis'){
      if(exercisePanel&&get('gtExercise'))get('gtExercise').replaceWith(exercisePanel);
      if(get('gtNew')&&focus!=='gtAdd')get('gtNew').value=pendingSwap;
    }
    const change=focus==='gtAdd'?name(model.profiles[model.compare],model.compare)+' added. ':'';
    status.textContent=change+get('gtResult').textContent;
    (get(focus)||get('gtOther')).focus({preventScroll:true});
  }
  function show(sport,focus){
    if(model!==libraries[sport]||!panel.firstChild){
      model=libraries[sport];
      update(focus);
    }
  }
  root.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button)return;
    const {id,dataset}=button;
    if(dataset.ride)return onReplay(Number(dataset.ride),model.sport);
    if(id==='gtBoard'||id==='gtSkis'){
      const sport=id==='gtBoard'?'board':'skis';
      show(sport,id);
      onSport?.(sport);
      return;
    }
    if(id==='gtAdd'){
      model.compare=model.profiles.push(get('gtNew').value)-1;
      model.visits=false;
    }
    if(id==='gtReset')model=libraries[model.sport]=trial(model.sport);
    if(id==='gtCompare'||id==='gtVisits')model.visits=id==='gtVisits';
    update(id);
  });
  root.addEventListener('change',({target})=>{
    const {id,value}=target;
    if(target.closest('#gtExercise')){
      get('gtAngle').value=boardAngle(...['gtFlat','gtHeel','gtTarget'].map(key=>Number(get(key).value)));
      return;
    }
    if(id.startsWith('gtRun'))model.assigned[Number(id.at(-1))]=Number(value);
    else if(id==='gtOther')model.compare=Number(value);
    else if(id==='gtSnow')model.snow=value;
    else return;
    update(id);
  });
  function assignment(sport,run){
    const library=libraries[sport];
    const index=library.assigned[run-1];
    return index===-1?'Unassigned':name(library.profiles[index],index);
  }
  return {show,assignment};
}

if(typeof document!=='undefined'&&document.getElementById('sampleGear')){
  const board=document.getElementById('board-kit'), skis=document.getElementById('ski-kit');
  const tracker=mountGear(document.getElementById('sampleGear'),{
    onSport(sport){(sport==='skis'?skis:board).click()}
  });
  board.addEventListener('click',()=>tracker.show('board'));
  skis.addEventListener('click',()=>tracker.show('skis'));
  tracker.show(new URLSearchParams(location.search).get('sport')==='skis'?'skis':'board');
}
