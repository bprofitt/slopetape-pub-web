import {summarizeDay, sampleDate, clock} from './ride-day.js?v=1';

// Only the continuous, simulated Sutten laps enter this example. There are no
// watch or traffic readings for these laps. The extra channels are fictional.
const speedBands=['Under 10','10–20','20–30','30–40','40+'];
const riderBands=['3–4','5–9','10–19','20+','Unmatched'];
const heartBands=['Under 100','100–119','120–139','140–159','160+'];
const empty=bands=>bands.map(()=>0);
const sum=values=>values.reduce((a,b)=>a+b,0);
const median=values=>{
  if(!values.length)return null;
  const sorted=[...values].sort((a,b)=>a-b);
  return (sorted[Math.floor((values.length-1)/2)]+sorted[Math.floor(values.length/2)])/2;
};

export function riderBand(count){
  return !Number.isInteger(count)||count<3 ? 4 : count<5 ? 0 : count<10 ? 1 : count<20 ? 2 : 3;
}
export function heartBand(bpm){
  return !Number.isFinite(bpm)||bpm<=0 ? null : bpm<100 ? 0 : bpm<120 ? 1 : bpm<140 ? 2 : bpm<160 ? 3 : 4;
}
// Repeated visits to the same simulated 100 m cell see the same rider count.
// Sparse or missing cells stay unmatched, never in the quietest band.
function cellRiders(x,y){
  return [null,4,8,13,22,6,3,14,2][(Math.floor(x/100)*7+Math.floor(y/100)*5)%9];
}
function sampleSensors(track,index,sport){
  const {fix,turns}=track;
  const seconds=fix.at(-1)[0]-fix[0][0];
  const ski=sport==='skis';
  // The second run deliberately lacks both heart rate and a second boot.
  const bpm=index===1?[]:Array.from({length:seconds},(_,t)=>
    Math.round(92+7*index+(ski?5:0)+62*(1-Math.exp(-t/56))+9*Math.sin(t/14)));
  const lags=index===1?[]:Array.from({length:turns},(_,i)=>(ski?-1:1)*([40,0,80,40,120][i%5]+20*index));
  return {bpm,lags};
}

export function zones({fix,peakRoll},{bpm,lags},riders=cellRiders){
  const speed=empty(speedBands),traffic=empty(riderBands),heart=empty(heartBands);
  for(let i=1;i<fix.length;i++){
    const [t,x,y]=fix[i],[start,u,v]=fix[i-1],dt=t-start;
    if(dt<=0)continue;
    const kph=3.6*Math.hypot(x-u,y-v)/dt;
    speed[Math.min(4,Math.floor(kph/10))]+=dt;
    traffic[riderBand(riders((x+u)/2,(y+v)/2))]+=dt;
  }
  let beats=0;
  // Each synthetic pulse sample covers exactly one second.
  for(const value of bpm){
    const band=heartBand(value);
    if(band!==null){heart[band]++;beats+=value}
  }
  return {speed,traffic,heart,beats,lags,peakRoll};
}

export function sampleDay(tracks,sport){
  const {totals,runs}=summarizeDay(tracks);
  const parts=tracks.map((track,i)=>zones(track,sampleSensors(track,i,sport)));
  const combine=key=>parts[0][key].map((_,i)=>sum(parts.map(p=>p[key][i])));
  const all={speed:combine('speed'),traffic:combine('traffic'),heart:combine('heart'),
    beats:sum(parts.map(p=>p.beats)),peakRoll:Math.max(...parts.map(p=>p.peakRoll)),
    lags:parts.flatMap(p=>p.lags)};
  function withSensors(run,part){
    const coverage=sum(part.heart);
    return {...run,...part,coverage,hr:coverage?Math.round(part.beats/coverage):null,
      tempo:60*run.turns/run.seconds,rhythm:run.turns?run.seconds/run.turns:null,lag:median(part.lags)};
  }
  return {totals:withSensors(totals,all),runs:runs.map((run,i)=>withSensors(run,parts[i]))};
}

const elapsed=seconds=>clock(Math.floor(seconds))+(seconds%1?(seconds%1).toFixed(2).slice(1):'');
const measurement=(value,unit)=>value==null?'—':`${value}<small> ${unit}</small>`;
function row(run,i){
  return `<tr data-row="${i}">
    <th scope="row"><button type="button" aria-label="${i?'Run '+i:'All runs'}" aria-controls="run-insights">${i||'All'}</button></th>
    <td>${clock(run.seconds)}</td>
    <td>${measurement((run.metres/1000).toFixed(2),'km')}</td>
    <td>${measurement(Math.round(run.drop).toLocaleString('en-GB'),'m')}</td>
    <td>${measurement(run.peak?.toFixed(1),'km/h')}</td>
    <td>${measurement(run.average.toFixed(1),'km/h')}</td>
    <td>${measurement(run.hr,'bpm')}</td>
    <td>${run.turns}</td></tr>`;
}
function chart(key,title,unit,bands,times){
  const total=sum(times);
  const bars=total&&bands.map((name,i)=>{
    const pct=100*times[i]/total;
    const percent=pct>0&&pct<1?'&lt;1':Math.round(pct);
    return `<li><span>${name}</span><span class="rs-track"><i style="width:${pct}%"></i></span>
      <b>${elapsed(times[i])}</b><span>${percent}%</span></li>`;
  });
  return `<div class="rs-zones" data-zones="${key}"><h5>${title} <span>${unit}</span></h5>
    ${total?`<ul>${bars.join('')}</ul>`:'<p>No heart rate samples for this run.</p>'}</div>`;
}
function insights(run,i){
  const sensor=(label,value)=>`<div><dt>${label}</dt><dd>${value}</dd></div>`;
  return `<div class="rs-subhead"><h4 aria-live="polite">${i?'Run '+i:'All runs'} · ${clock(run.seconds)}</h4>
    <p>${run.coverage?'Heart rate · '+clock(run.coverage):'Heart rate unavailable'}${run.lags.length?' · '+run.lags.length+' paired turns':' · No paired boots'}</p></div>
    <dl>
      ${sensor('Turn tempo',measurement(run.tempo.toFixed(1),'turns/min'))}
      ${sensor('Turn rhythm',measurement(run.rhythm?.toFixed(2),'s'))}
      ${sensor('Gyro peak',measurement(run.peakRoll.toFixed(1),'°/s'))}
      ${sensor('Boot lag',measurement(run.lag>0?'+'+run.lag:run.lag,'ms'))}
    </dl>
    <div class="rs-charts">
      ${chart('speed','Speed','km/h',speedBands,run.speed)}
      ${chart('riders','Heatmap','riders',riderBands,run.traffic)}
      ${chart('heart','Heart rate','bpm',heartBands,run.heart)}
    </div>`;
}

// Keep the table in place when a row changes. This preserves keyboard focus
// and keeps the selected metrics visible when switching runs on a phone.
export function mountBreakdown(root,choose){
  root.innerHTML=`<div class="rs-heading">
      <div><p>Sutten · ${sampleDate} · Simulation</p><h3>Runs</h3></div>
      <div class="rs-switch" role="group" aria-label="Sport for run comparison">
        <button data-example="board">Snowboard</button><button data-example="skis">Skis</button>
      </div>
    </div>
    <p>Choose a row to compare turn timing and time in zones. All sensor and heatmap data are simulated.</p>
    <div class="rs-switch rs-pages" role="group" aria-label="Columns">
      <button data-page="route" aria-pressed="true">Route</button>
      <button data-page="effort" aria-pressed="false">Speed &amp; effort</button>
    </div>
    <table aria-label="Sutten run statistics" data-view="route">
      <thead><tr><th scope="col">Run</th><th scope="col">Time</th>
        <th scope="col">Distance<small>km</small></th><th scope="col">Vertical<small>m</small></th>
        <th scope="col">Max speed<small>km/h</small></th><th scope="col">Avg speed<small>km/h</small></th>
        <th scope="col">Heart rate<small>bpm</small></th><th scope="col">Turns</th>
      </tr></thead><tbody></tbody>
    </table>
    <p class="rs-key">Max speed uses a rolling average over at least 3 seconds. Heart rate excludes missing time. A dash means no data.</p>
    <div id="run-insights"></div>
    <div class="rs-actions">
      <details><summary>How to read the zones and sensors</summary>
        <p>Speed uses the distance between successive positions. Heatmap zones count example riders in each cell. Time in cells with fewer than three riders or no match stays unmatched. These counts can’t tell you current traffic.</p>
        <p>Heart rate ranges use fixed beats per minute. Percentages cover only the seconds with a reading. Run 2 has no heart rate or second boot signal.</p>
        <p>Tempo counts turns per minute. Rhythm is the mean time per turn. Gyro peak is the fastest simulated roll rate. Boot lag is the median timing difference across paired turns. A positive value means the rear boot on a board or the right boot on skis moved later.</p>
      </details><a class="rs-open"></a>
    </div>`;
  const table=root.querySelector('table');
  let current,selection;
  root.addEventListener('click',e=>{
    const row=e.target.closest('tr[data-row]');
    if(row)choose(current,Number(row.dataset.row));
    const {example,page}=e.target.dataset;
    if(example)choose(example,selection);
    if(page){
      table.dataset.view=page;
      for(const b of root.querySelectorAll('[data-page]'))b.setAttribute('aria-pressed',b.dataset.page===page);
    }
  });
  return (day,sport,index)=>{
    if(sport!==current){
      current=sport;
      table.tBodies[0].innerHTML=[day.totals,...day.runs].map(row).join('');
      for(const b of root.querySelectorAll('[data-example]'))b.setAttribute('aria-pressed',b.dataset.example===sport);
    }
    selection=index;
    for(const tr of table.tBodies[0].rows){
      tr.querySelector('button').setAttribute('aria-pressed',Number(tr.dataset.row)===index);
    }
    root.querySelector('#run-insights').innerHTML=insights(index?day.runs[index-1]:day.totals,index);
    const link=root.querySelector('.rs-open');
    link.textContent=index?`Replay run ${index} →`:'Open day in Sessions →';
    link.href='./?sport='+sport+(index?'&run='+index+'#explore':'#day-stats');
  };
}

// The examples page reuses its own same-origin player. Compute both examples
// before swapping the frame for the recorded clip. Never mix the two sources.
function standalone(player,root){
  let loaded=false;
  async function load(){
    if(loaded)return;
    const ready=player.contentWindow?.suttenReady;
    if(!ready)return;
    const tracks=await ready;
    if(!tracks){
      root.textContent='The simulated day needs the terrain. Reload the page to try again.';
      return;
    }
    if(loaded)return;
    loaded=true;
    const days={board:sampleDay(tracks('snowboard'),'board'),skis:sampleDay(tracks('alpine_ski'),'skis')};
    const picks={board:document.getElementById('board-kit'),skis:document.getElementById('ski-kit')};
    let selected=0;
    const render=mountBreakdown(root,(sport,i)=>{
      selected=i;
      if(picks[sport].getAttribute('aria-pressed')!=='true')picks[sport].click();
      else render(days[sport],sport,selected);
    });
    for(const [sport,button] of Object.entries(picks)){
      button.addEventListener('click',()=>render(days[sport],sport,selected));
      if(button.getAttribute('aria-pressed')==='true')render(days[sport],sport,selected);
    }
  }
  player.addEventListener('load',load);
  load();
}
if(typeof document!=='undefined'&&document.getElementById('player')){
  standalone(document.getElementById('player'),document.getElementById('run-breakdown'));
}
