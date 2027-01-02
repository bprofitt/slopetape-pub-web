// Memory-only exercises. Never read a real recording or open a network connection.
import {samples} from './review-data.js?v=1';

const tabs={run:'Run review',boots:'Boot setup',piste:'Piste edits',training:'Training',exchange:'Video & maps',library:'Backups'};
const sports={snowboard:'Snowboard',alpine_ski:'Skis'};
const roles=sport=>sport==='snowboard'?['Front','Rear']:['Left','Right'];
const unit=metric=>metric==='duration_s'?'s':'ms';
const clone=value=>JSON.parse(JSON.stringify(value));
const rigs={same:'Matching sources',track:'Different GPX',map:'Different map',stale:'Older revision'};

export function fresh(sport){
  return {sport,split:false,scope:'whole',source:'same',signal:'paired',cursor:5,
    role:'paired',mount:'measured',clock:'observed',accepted:false,
    revision:0,edits:[{name:'Training piste',reason:'Automatic match'}],feature:'West branch',reason:'Followed the other fork',match:'same',
    enabled:false,topic:'plan',metric:'onset_lag_ms',next:'return',plan:null,
    drill:'paired',target:'2',field:'sweep',fusion:'good',audit:'all',
    format:'video',film:'match',mark:'13',error:'20',members:'5',consent:false,packet:null,opened:null};
}

export function readiness(state){
  if(state.role!=='paired')return 'Assign a different role to each boot before pairing.';
  if(state.mount==='changed')return 'The mount moved. Check the straps and review the recording before pairing.';
  if(state.clock!=='observed')return 'There is no independent clock fit. You can inspect each boot separately.';
  if(state.mount==='inferred')return 'Walking helps infer axes. Measured frames are missing, so boot timing is withheld.';
  return '';
}

export function aligned(start,end,t){
  // Replay marks at 2 s and 12 s on one uninterrupted segment.
  const rate=10/(end-start);
  if(!Number.isFinite(rate)||rate<.9||rate>1.1||start<0||t<2||t>12)return null;
  return start+(t-2)/rate;
}

// One anonymous contribution per group and square. These are illustrated rows
// of a coarse grid, with fewer groups continuing past the junction.
export function grid(groups){
  return [groups,groups,groups-1,groups-2,groups-3].map(n=>[20,10,5,3].find(v=>v<=n)||0);
}

// In this example every group travels along the same route until it turns
// away. Each remaining group traversed the previous link as well.
function mapFile(groups){
  return grid(groups).flatMap((level,i,levels)=>level?[{square:i,level,link:!!levels[i+1]}]:[]);
}

export function change(state,action){
  const s=state;
  if(action==='pair'){
    if(readiness(s))return readiness(s);
    s.accepted=true;
    return 'Alignment accepted for this example. The originals are unchanged.';
  }
  if(action==='split'){
    s.split=!s.split;
    s.scope=s.split?'second':'whole';
    return s.split?'Split at 20 s. One turn crosses the cut and stays out of both summaries.':'Restored the original 40 s descent.';
  }
  if(action==='apply'||action==='undo'){
    if(s.match!=='same')return 'Source or revision mismatch. Reopen the current ride. Nothing changed.';
    if(action==='undo'){
      if(!s.revision)return 'Already on the original match.';
      s.revision=s.edits[s.revision].parent;
    }else{
      if(s.feature===s.edits[s.revision].name)return 'Choose a different match.';
      s.edits.push({name:s.feature,reason:s.reason,parent:s.revision});
      s.revision=s.edits.length-1;
    }
    return 'Active ride updated. See Run review for the saved match.';
  }
  if(action==='enable'){
    s.enabled=!s.enabled;
    return s.enabled?'Research tools enabled for this example.':'Research hidden. The practice history stays in the sample library.';
  }
  if(action==='start'||action==='check'){
    if(!s.enabled)return 'Enable experimental training first.';
    if(action==='start'){
      if(s.plan)return 'Reopen your current plan.';
      s.plan={metric:s.metric,history:[]};
      return 'Plan saved. Check it against another visit on the same setup.';
    }
    if(!s.plan)return 'Save a reference first.';
    if(s.next!=='return')return 'Choose an independent, later visit on the same setup.';
    const reports=samples[s.sport].research[s.plan.metric];
    const n=s.plan.history.length;
    if(n===reports.length)return 'Both available returns are saved. A visit can only count once.';
    s.plan.history.push(reports[n]);
    return 'Check-in saved for visit '+(n+3)+'.';
  }
  if(action==='pack'||action==='receive'){
    if(!s.consent)return 'Review the contents and confirm before continuing.';
    if(action==='receive'){
      if(!s.packet||s.packet.type!==s.format)return 'Prepare a matching sample first.';
      if(s.format==='video'){
        const {sport,marks,uncertainty}=s.packet;
        if(s.film!=='match'||sport!==s.sport)return 'Check the sport, exact film and continuous GPX. Alignment refused.';
        const at=aligned(...marks,7);
        if(at==null||uncertainty>100)return 'Check the landmarks and their uncertainty. Alignment refused.';
        s.opened={type:'video',at};
      }else s.opened=clone(s.packet);
      return 'Opened in the sample receiving app. Nothing left this page.';
    }
    if(s.format==='video'){
      const marks=[3,Number(s.mark)],uncertainty=Number(s.error);
      if(aligned(...marks,7)==null)return 'Video and replay clocks disagree. Check the second landmark.';
      if(uncertainty>100)return 'Each landmark needs an uncertainty between 0 and 100 ms.';
      if(s.film!=='match')return 'Select the original uninterrupted section and matching film.';
      s.packet={type:s.format,sport:s.sport,marks,uncertainty};
    }else{
      const cells=mapFile(Number(s.members));
      if(!cells.length)return 'No square has three contributor groups. No map prepared.';
      s.packet={type:s.format,cells};
    }
    s.opened=null;
    return 'Sample prepared. Try opening it in a second app.';
  }
  throw Error('Unknown exercise');
}

export function restore(library,scenario){
  if(!library.archive)return 'Create a sample backup first.';
  if(scenario==='damage')return 'An original failed verification. No library was added.';
  if(scenario==='interrupt')return 'Restore interrupted. The temporary copy was discarded.';
  if(library.archived)return 'This snapshot already exists. Open the saved copy.';
  // A separate restored copy cannot change the active library or its evidence.
  library.archived=clone(library.archive);
  library.active='archived';
  return 'Restored and opened a separate copy. The original library remains available.';
}

const button=(key,title,active=false)=>'<button type="button" data-do="'+key+'"'+(active?' class="rt-action"':'')+'>'+title+'</button>';
const pick=(label,key,choices,value)=>'<label>'+label+'<select data-name="'+key+'">'+
  Object.entries(choices).map(([v,name])=>'<option value="'+v+'"'+(v===String(value)?' selected':'')+'>'+name+'</option>').join('')+'</select></label>';
const heading=(title,body)=>'<h3>'+title+'</h3><p>'+body+'</p>';
const metric=(value,caption)=>'<strong class="rt-number">'+value+'</strong><p>'+caption+'</p>';
const note=text=>'<p class="rt-note">'+text+'</p>';
const go=(tab,title)=>'<button type="button" class="rt-jump" data-tab-id="'+tab+'">'+title+' →</button>';

function trace(lines,names,position){
  const last=lines[0].length-1, max=Math.max(...lines.flat().map(Math.abs))||1;
  const x=i=>12+456*i/last;
  return '<svg class="rt-plot" viewBox="0 0 480 126" role="img" aria-label="Watch signals in radians per second">'+
    '<path d="M12 63h456M126 6v114M240 6v114M354 6v114" stroke="#394863"/>'+
    lines.map((row,i)=>'<polyline data-line="'+i+'" points="'+row.map((v,j)=>x(j).toFixed(1)+','+(63-55*v/max).toFixed(1)).join(' ')+'"/>').join('')+
    '<line data-cursor x1="'+x(position)+'" x2="'+x(position)+'" y1="4" y2="122" stroke="white" stroke-width="2"/></svg>'+
    '<label>Scrub movement<input type="range" min="0" max="'+last+'" value="'+position+'" data-max="'+last+'"></label>'+
    '<output class="rt-readings">'+names.map((name,i)=>'<span data-line="'+i+'">'+name+' <b>'+lines[i][position].toFixed(2)+'</b></span>').join('')+
    '<span>rad/s</span></output>';
}

function run(s,choose,three){
  const day=samples[s.sport].day, current=day[s.scope], [a,b]=roles(s.sport);
  const scopes=s.split?{first:'First 20 seconds',second:'Last 20 seconds'}:{whole:'40 s descent'};
  const controls=heading('Which turns belong to this run?','This new sample has one descent inside a longer recording. Split the GPX track, then compare the turns fully inside each part.')+
    choose('Review window','scope',{...scopes,all:'Full paired report'})+
    button('split',s.split?'Undo split':'Split at 20 s')+
    choose('Report link','source',{same:'Matching original',track:'Different GPX',stale:'Older day revision'})+
    choose('Watch traces','signal',{paired:'Suggested turn pair',three:'Three-watch exercise',missing:'Torso clock missing'});
  if(s.source!=='same'&&s.scope!=='all')return [controls,heading('Debrief withheld','Reopen the current day and match its GPX to the paired report. The full report remains available.')];
  if(s.signal!=='paired'){
    const both=s.signal==='three';
    const rows=both?three.rotation:[three.rotation[2]];
    const index=Math.min(s.cursor,rows[0].length-1);
    return [controls,heading(both?'Which watch moved first?':'Only the torso is visible',both?
      a+' boot first. '+b+' followed '+(three.starts[1]-three.starts[0])+' ms later and the torso followed after '+(three.starts[2]-three.starts[0])+' ms.':
      'Without a shared clock, the torso cannot be placed on the boots’ timeline.')+
      trace(rows,both?[a,b,'Torso']:['Torso'],index)+note('Separate 3.38 s simulated turn. The watches measure rotation. Exact posture remains unknown.')];
  }
  const [i,j]=current.pair;
  return [controls,metric(current.count+' complete turns',(s.scope==='all'?'Full recording':s.edits[s.revision].name+' · '+scopes[s.scope])+
    (s.split&&s.scope!=='all'?' · One turn crosses the split.':''))+
    '<h4>Suggested pair · <span>Turns '+i+' and '+j+'</span></h4>'+
    trace(current.roll,[i+' '+a,i+' '+b,j+' '+a,j+' '+b],Math.min(s.cursor,19))+
    note('Turn '+i+' lasted '+current.durations[0]+' s and turn '+j+' lasted '+current.durations[1]+' s. Compare how quickly each boot rolled.')];
}

function boots(s,choose){
  const [a,b]=roles(s.sport), day=samples[s.sport].day, issue=readiness(s);
  return [heading('Are these watches ready to compare?','Check the boot labels, then review the mount and clock evidence before accepting the pair.')+
    choose('Watch A / watch B','role',{paired:a+' / '+b,duplicate:a+' / '+a})+
    choose('Mount evidence','mount',{measured:'Measured frames',inferred:'Walking only',changed:'Strap moved'})+
    choose('Clock evidence','clock',{observed:'Three clock observations',missing:'Watch start times only'})+
    button('pair','Accept alignment',true),
    heading('Mount and clock check',day.walking.map((n,i)=>'Watch '+(i?'B':'A')+' · '+n+' s walking').join(' / '))+
    '<p>'+(s.mount==='measured'?'Both frames measured to ±0.1°.':'No stable measured frames.')+'</p>'+
    '<p>'+(s.clock==='observed'?'Shared observations at 0, 90 and 180 s. Watch B needs a 100 ppm clock correction, about 18 ms over three minutes.':'No drift estimate from a single start.')+'</p>'+
    (issue?note(issue):s.accepted?metric('+'+day.lead+' ms',b+' boot after the '+a.toLowerCase()+' boot. The order alone cannot tell you how well you steered.')+
      go('run','Inspect the matched turns'):note('Checks passed. Confirm the alignment to see the timing.'))];
}

function piste(s,choose){
  const latest=s.edits[s.revision];
  return [heading('Did the app put me on the right piste?','At a fork, the match picked Training piste. Check the route and explain your correction. The track itself stays intact.')+
    choose('Saved evidence','match',rigs)+
    choose('Corrected label','feature',{'West branch':'West branch','Training piste':'Training piste','Unknown':'Unknown'})+
    choose('Reason','reason',{'Followed the other fork':'Followed the other fork','GPS unclear':'GPS unclear'})+
    '<div class="rt-row">'+button('apply','Save revision',true)+button('undo','Undo edit')+'</div>',
    heading('Active ride · '+latest.name,'Revision '+s.revision+' · '+latest.reason)+
    '<svg class="rt-map" viewBox="0 0 400 155" role="img" aria-label="Simulated fork. The measured trail follows the west branch.">'+
    '<path d="M200 12v45Q165 66 64 126M200 57Q248 78 327 126" fill="none" stroke="#536682" stroke-width="14" stroke-linecap="round"/>'+
    '<path d="M200 12v45Q165 66 64 126" stroke="#50f2dd" stroke-dasharray="6 4" fill="none" stroke-width="4"/>'+
    (latest.name==='Unknown'?'':'<circle cx="'+(latest.name==='West branch'?64:327)+'" cy="126" r="9" fill="#ff86c6"/>')+
    '<text x="64" y="150">West branch</text><text x="327" y="150">Training piste</text></svg>'+
    note('Teal shows the track. Pink marks the active match. '+s.edits.length+' saved '+(s.edits.length===1?'version':'versions')+' including the original.')+
    go('run','Check the saved run')];
}

const measures={onset_lag_ms:'Boot delay',duration_s:'Turn duration'};
function training(s,choose){
  const {research:r,day}=samples[s.sport];
  const intro=heading('What would you practise next?','Try the optional research tools with separate simulated visits and lab exercises.');
  if(!s.enabled)return [intro+button('enable','Enable research examples',true),
    heading('Research is off','Opt in to make a plan, check a return visit, inspect a model or test a sensor. Keep experiments separate from real rides.')];
  let controls=intro+choose('Research tool','topic',{plan:'Measured plan',audit:'Model audit',indoor:'Indoor trial',field:'Magnetic calibration',fusion:'Orientation fusion'});
  const view=(fields,result)=>[controls+fields+button('enable','Hide research tools'),result];
  if(s.topic==='plan'){
    const key=s.plan?.metric||s.metric, history=s.plan?.history||[];
    return view(s.plan?
      choose('Visit for check-in','next',{return:'Next matching visit',swap:'Different setup',reuse:'Reference visit again'})+button('check','Check in',true):
      choose('Measure','metric',measures)+button('start','Save a plan',true),
      heading(measures[key]+' · Visit 1','Repeat the rhythm on the same setup. Compare matched turns on the same piste.')+
      metric(r[key][0].median+' '+unit(key),'Reference median for the matching turns')+
      history.map((row,n)=>'<p><b>Visit '+(n+3)+' · '+(row.change>0?'+':'')+row.change+' '+unit(key)+'</b> median change across '+row.pairs+' pairs. '+
        (key==='onset_lag_ms'?row.resolved+' exceed the timing uncertainty.':'')+'</p>').join('')+
      note('Visit 2 used different gear. Only visits 3 and 4 qualify. These differences cannot tell us what caused a change.'));
  }
  if(s.topic==='indoor'){
    const {times,lags,reference,repeat}=r.indoor;
    const intervals=times.slice(1).map((t,i)=>t-times[i]);
    const errors=intervals.map(t=>Math.abs(t-Number(s.target))).sort((a,b)=>a-b);
    return view(choose('Trial','drill',{paired:'Two boots',solo:'One boot',clock:'No common clock',compare:'Repeat on one boot',reuse:'Reuse original'})+
      choose('Target interval','target',{'1.5':'1.5 s','2':'2 s','2.5':'2.5 s'}),
      heading('Indoor rhythm','Movement starts at '+times.join(', ')+' s on the first watch.')+
      metric(errors[Math.floor(errors.length/2)]+' s','Median absolute difference from the target')+
      note(s.drill==='compare'?'Median interval on the same setup · '+reference+' s on the first trial and '+repeat+' s on an independent repeat.':
        s.drill==='reuse'?'The original cannot serve as its own repeat. Choose an independent trial with matching evidence.':
        s.drill==='paired'?roles(s.sport)[1]+' boot follows by '+lags.join(', ')+' ms across four movements.':
        'Paired timing needs two aligned clocks. The single-watch rhythm stays available.')+
      '<p>This indoor recording stays separate from on-snow statistics and live desktop practice.</p>');
  }
  if(s.topic==='field'){
    const {bias,error}=r.magnetic;
    return view(choose('Calibration motion','field',{sweep:'Rotate through many angles',static:'Hold still'}),
      s.field==='sweep'?heading('Field strength · 40 µT','Estimated offsets along the three axes are '+bias.join(', ')+' µT.')+
        metric(error+' µT','95th percentile field error on held-out samples')+note('This checks field strength. Compass direction remains unverified.'):
        heading('Calibration refused','One direction cannot establish the offsets. Try the rotation sample.'));
  }
  if(s.topic==='fusion'){
    const cases={good:'Consistent motion',clock:'Missing clock fit',mount:'Changed mount',opposed:'Signals disagree'};
    return view(choose('Fusion evidence','fusion',cases),
      s.fusion==='good'?heading('Do the sensors agree?','Orientation supports the rotation timing in '+day.count+' turns.')+
        metric('+'+day.lead+' ms','Median delay at the '+roles(s.sport)[1].toLowerCase()+' boot')+
        note('Agreement cannot establish grip or absolute edge angle.'):
        heading('Timing withheld',cases[s.fusion]+'. Check both mount frames, independent clock evidence and agreement between signals.'));
  }
  const {predicted,correct,total}=r.audit, extra=s.audit==='all'?0:4;
  return view(choose('Held-out set','audit',{all:'Original test set',omitted:'Add 4 missing labels'}),
    heading('Turn style audit','The model predicted a style for '+predicted+' of '+(total+extra)+' held-out turns. '+correct+' predictions match the simulated labels.')+
    metric((predicted*100/(total+extra)).toFixed(1)+'%','Coverage · '+(total+extra-predicted)+' omitted')+
    note('This is a simulated model check. Missing labels lower coverage. Success here does not establish accuracy on snow.'));
}

function exchange(s,choose){
  const video=s.format==='video';
  const controls=heading('What travels between apps?','Preview a private file, then try it on the receiving side. Everything stays on this page.')+
    choose('File','format',{video:'Video alignment',map:'Heatmap'})+
    (video?choose('Second video landmark','mark',{'13':'13 s','13.4':'13.4 s','18':'18 s'})+
      choose('Mark uncertainty','error',{20:'20 ms',100:'100 ms',150:'150 ms'})+
      choose('Local evidence','film',{match:'Same timed GPX and film',other:'Different film or GPX',gap:'Gap between marks'}):
      choose('Contributing groups','members',{2:'Two',3:'Three',5:'Five',10:'Ten'}))+
    '<label class="rt-consent"><input type="checkbox" data-name="consent"'+(s.consent?' checked':'')+'>I approve this sample transfer</label>'+
    '<div class="rt-row">'+button('pack','Prepare file',true)+button('receive','Open in second app')+'</div>';
  const badge=note(s.opened?'Opened in the second app':s.packet?'Prepared · Ready for the second app':'Preview · No file prepared');
  if(video){
    const at=aligned(3,Number(s.mark),7);
    return [controls,heading('Two matching landmarks','Replay at 2 s and 12 s matches the video at 3 s and '+s.mark+' s. Each mark has ±'+s.error+' ms uncertainty.')+
      (s.film!=='match'||at==null||Number(s.error)>100?note('Check the local sources, continuous coverage, uncertainty and clock rate before aligning.'):
        metric((s.opened?.at??at).toFixed(2)+' s','Video time at 7 s of replay'))+
      badge+note('Private alignment JSON carries marks and fingerprints of the originals. Choose the same sport, timed GPX and local film on both devices. Media stays separate.')];
  }
  const cells=s.opened?.cells||mapFile(Number(s.members));
  const squares=Array(5).fill(0);
  for(const cell of cells)squares[cell.square]=cell.level;
  return [controls,heading('Group activity · .heat.json','Each square needs at least three groups. Counts round down to a published level. A dash hides sparse traffic.')+
    '<div class="rt-cells">'+squares.map(n=>'<b data-level="'+n+'">'+(n?n+'+':'–')+'</b>').join('')+'</div>'+
    '<p>'+cells.length+' squares · '+cells.filter(c=>c.link).length+' links meet the threshold.</p>'+
    badge+note('A real heatmap includes coarse cells and links, without personal tracks or a rider overlay. It still reveals an area. In the apps use Heatmap or Community → Pistes with approved recordings.')];
}

function createLibrary(sport){
  return {original:fresh(sport),active:'original',archive:null,archived:null,scenario:'complete'};
}

function backups(library){
  const snapshot=s=>'Piste revision '+s.revision+' · '+(s.split?'2 runs':'1 run')+' · '+(s.plan?s.plan.history.length+' check-ins':'No plan');
  return [heading('Can I recover an earlier ride?','Back up this sample library. Edit a piste or split a run, then restore the backup and switch between copies.')+
    (library.archive?'':button('save','Back up library',true))+
    pick('Restore attempt','scenario',{complete:'All files intact',damage:'Damaged watch file',interrupt:'Interrupted restore'},library.scenario)+
    button('restore','Verify and restore',true)+
    (library.archived?pick('Open library','active',{original:'Original',archived:'Restored copy'},library.active):''),
    heading('Two watch files and a GPX','Private library backups contain sensitive originals. Keep them private and verify them before restoring.')+
    '<p><b>Original</b> · '+snapshot(library.original)+'</p>'+
    (library.archive?'<p><b>Backup</b> · '+snapshot(library.archive)+'</p>':note('No backup yet.'))+
    (library.archived?'<p><b>Restored</b> · '+snapshot(library.archived)+'</p>':'')+
    go('piste','Edit the active ride')];
}

function mount(host){
  const libraries={snowboard:createLibrary('snowboard'),alpine_ski:createLibrary('alpine_ski')};
  let sport=new URLSearchParams(location.search).get('sport')==='skis'?'alpine_ski':'snowboard';
  let tab=location.hash==='#boot-setup'?'boots':'run';
  const three=window.SLOPETAPE_RIDE;
  function describePosition(){
    const slider=host.querySelector('[data-max]');
    if(!slider)return;
    const values=[...host.querySelectorAll('.rt-readings span')].map(el=>el.textContent).join(', ');
    slider.setAttribute('aria-valuetext',Math.round(100*slider.valueAsNumber/Number(slider.max))+'% · '+values);
  }
  const state=()=>libraries[sport][libraries[sport].active];
  function draw(message='',focus=''){
    const lib=libraries[sport],s=state();
    const choose=(label,key,choices)=>pick(label,key,choices,s[key]);
    const [controls,result]=tab==='library'?backups(lib):({run,boots,piste,training,exchange})[tab](s,choose,three);
    host.innerHTML='<div class="rt-row rt-top">'+pick('Sport','sport',sports,sport)+
      '<span>'+(lib.active==='original'?'Original library':'Restored library')+'</span>'+button('reset','Reset example')+'</div>'+
      '<div class="rt-tabs" role="group" aria-label="Ride review">'+Object.entries(tabs).map(([id,title])=>
        '<button type="button" data-tab-id="'+id+'" aria-pressed="'+(tab===id)+'">'+title+'</button>').join('')+'</div>'+
      '<div class="rt-content"><div class="rt-fields">'+controls+'<p class="rt-status" role="status"></p></div>'+
      '<div class="rt-result">'+result+'</div></div>';
    describePosition();
    host.querySelector('.rt-status').textContent=message;
    if(focus)(host.querySelector(focus)||host.querySelector('[aria-pressed=true]')).focus({preventScroll:true});
  }
  host.addEventListener('change',e=>{
    const key=e.target.dataset.name, s=state(), lib=libraries[sport];
    if(!key)return;
    const value=e.target.type==='checkbox'?e.target.checked:e.target.value;
    if(key==='sport')sport=value;
    else if(key==='scenario'||key==='active')lib[key]=value;
    else{
      s[key]=value;
      if(['role','clock','mount'].includes(key))s.accepted=false;
      if(['scope','signal'].includes(key))s.cursor=5;
      if(['format','members','mark','error'].includes(key))s.consent=false;
      if(!s.consent)s.packet=null;
      if(key==='film'||!s.consent)s.opened=null;
    }
    draw('','[data-name="'+key+'"]');
  });
  host.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.dataset.tabId){
      tab=b.dataset.tabId;
      return draw('','.rt-tabs [aria-pressed=true]');
    }
    const action=b.dataset.do,lib=libraries[sport];
    let message;
    if(action==='reset'){
      libraries[sport]=createLibrary(sport);
      message='This sport’s examples have been reset.';
    }else if(action==='save'){
      // Retain the saved evidence, history and plan. A transfer or a research
      // toggle belongs to this visit and needs a fresh choice on restore.
      const {split,edits,revision,plan,role,mount,clock,accepted}=state();
      lib.archive={...fresh(sport),...clone({split,edits,revision,plan,role,mount,clock,accepted}),scope:split?'first':'whole'};
      message='Backup saved for this page visit.';
    }else if(action==='restore')message=restore(lib,lib.scenario);
    else message=change(state(),action);
    draw(message,'[data-do="'+action+'"]');
  });
  host.addEventListener('input',e=>{
    if(!e.target.matches('[data-max]'))return;
    const s=state(),pos=s.cursor=Number(e.target.value);
    const rows=s.signal==='paired'?samples[sport].day[s.scope].roll:s.signal==='three'?three.rotation:[three.rotation[2]];
    const line=host.querySelector('[data-cursor]');
    for(const attr of ['x1','x2'])line.setAttribute(attr,12+456*pos/(rows[0].length-1));
    host.querySelectorAll('.rt-readings b').forEach((el,i)=>el.textContent=rows[i][pos].toFixed(2));
    describePosition();
  });
  function select(skis){
    sport=skis?'alpine_ski':'snowboard';
    draw();
  }
  function openBootSetup(){
    if(location.hash==='#boot-setup'&&tab!=='boots'){
      tab='boots';
      draw();
    }
  }
  window.addEventListener('hashchange',openBootSetup);
  // A repeated link need not change the URL after switching tabs by hand.
  document.addEventListener('click',e=>{
    if(e.target.closest('a[href="#boot-setup"]'))openBootSetup();
  });
  window.addEventListener('review-sport',e=>select(e.detail==='skis'));
  for(const key of ['ski','board'])document.getElementById(key+'-kit')?.addEventListener('click',()=>select(key==='ski'));
  draw();
}

if(typeof document!=='undefined')mount(document.getElementById('reviewDemo'));
