// Only continuous, simulated runs from the public Sutten player enter a day.
// The two sports are alternative examples. The short recorded clip stays separate.
export function summarizeDay(tracks) {
  const runs=tracks.map(({fix,turns})=>{
    const distance=[0];
    let start=0, drop=0, peak=null;
    for(let i=1;i<fix.length;i++) {
      const [t,x,y,z]=fix[i], [,u,v,h]=fix[i-1];
      distance.push(distance[i-1]+Math.hypot(x-u,y-v));
      drop+=Math.max(0,h-z);
      // Match the app's sustained peak. Keep at least two intervals and 3 s.
      while(i-start>2 && t-fix[start+1][0]>=3) start++;
      const span=t-fix[start][0];
      if(i-start>=2 && span>=3) peak=Math.max(peak??0,3.6*(distance[i]-distance[start])/span);
    }
    const heights=fix.map(p=>p[3]);
    const seconds=fix.at(-1)[0]-fix[0][0], metres=distance.at(-1);
    return {metres,seconds,drop,peak,turns,average:3.6*metres/seconds,
      low:Math.min(...heights),high:Math.max(...heights)};
  });
  const sum=key=>runs.reduce((total,run)=>total+run[key],0);
  const metres=sum('metres'),seconds=sum('seconds');
  const peaks=runs.map(r=>r.peak).filter(Number.isFinite);
  return {runs,totals:{metres,seconds,average:3.6*metres/seconds,drop:sum('drop'),
    turns:sum('turns'),peak:peaks.length?Math.max(...peaks):null}};
}

export const clock=seconds=>Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
export const km=metres=>(metres/1000).toFixed(2)+' km';
export const dropText=metres=>Math.round(metres)+' m';
export const sampleDate='2 Jan 2027';

export function readings(stats) {
  const speed=n=>n==null?'—':n.toFixed(1)+' km/h';
  return [['Distance',km(stats.metres)],['Track time',clock(stats.seconds)],['Descent',dropText(stats.drop)],
    ['Avg speed',speed(stats.average)],['Top · 3s+',speed(stats.peak)],['Turns',stats.turns]];
}

// A recipient preview contains only the fields appropriate to that choice.
// A simulated edge count alone cannot supply an eligible turn timing summary.
export function previewItem(kind,day,sport) {
  const {runs,totals}=day;
  if(kind==='day') return {
    title:sampleDate+' · '+sport+' · '+runs.length+' runs',
    body:km(totals.metres)+' · '+clock(totals.seconds)+' tracked · '+dropText(totals.drop)+' descent',
    note:'The day card leaves out your route, speed readings and notes.'
  };
  if(kind==='ghost') return {
    title:'Sutten · '+sport+' · Run 1',
    body:clock(runs[0].seconds)+' · Relative route and timing',
    note:'A friend can line up a matching run in VS. The shape can give away the piste.'
  };
  if(kind==='map') return {
    title:'Spitzingsee · Group heatmap',
    body:'Activity in shared piste sections',
    note:'The map shows where the group rode. It can reveal routes even without individual GPS tracks.'
  };
  throw new Error('Unknown example');
}
