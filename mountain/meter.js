// Both the guided preview and the standalone players use the rider's clock.
window.ReplayMeter = (() => {
  const distances = new WeakMap();

  // The recorded excerpt and the two local simulations have continuous
  // [time, x, y, ...] fixes in seconds and metres. Do not count altitude,
  // the illustrated spline, camera transforms or the ghost's offset.
  function sample(fixes, time, start=0) {
    let path=distances.get(fixes);
    if(!path) {
      path=[0];
      for(let i=1;i<fixes.length;i++) {
        const [,x,y]=fixes[i-1], [,u,v]=fixes[i];
        path.push(path[i-1]+Math.hypot(u-x,v-y));
      }
      distances.set(fixes,path);
    }
    function position(t) {
      let lo=1, hi=fixes.length-1;
      while(lo<hi) {
        const mid=(lo+hi)>>1;
        if(fixes[mid][0]<=t)lo=mid+1;
        else hi=mid;
      }
      const a=fixes[lo-1][0], span=fixes[lo][0]-a;
      const length=path[lo]-path[lo-1];
      const fraction=Math.min(1,Math.max(0,(t-a)/span));
      return {metres:path[lo-1]+length*fraction,kmh:3.6*length/span};
    }
    const here=position(time);
    return {kmh:here.kmh,metres:Math.max(0,here.metres-position(start).metres)};
  }

  const edges={Heel:'Heelside',Toe:'Toeside',Left:'Left edge',Right:'Right edge',
               Transition:'Transition',Uncertain:'Uncertain'};
  function mount(el) {
    el.classList.add('ride-meter');
    el.setAttribute('role','group');
    el.setAttribute('aria-label','Rider at replay position');
    el.setAttribute('aria-live','off');
    el.innerHTML=`
      <div class="meter-row">
        <div class="meter-source"><small></small><strong></strong></div>
        <div class="meter-value" data-metric="speed">
          <span>Speed</span><div><b></b> <small>km/h</small></div>
        </div>
        <div class="meter-value" data-metric="distance">
          <span>Distance</span><div><b></b> <small>m</small></div>
        </div>
        <div class="meter-value" data-metric="edge">
          <span></span><div><b></b></div>
          <svg width="40" height="28" viewBox="0 0 40 28" aria-hidden="true">
            <path d="M2 23h36" stroke="#7d94b3" stroke-width="1.5" stroke-dasharray="3 2"/>
            <g stroke="currentColor" stroke-linecap="round">
              <path d="M5 22h30" stroke-width="3"/><circle cx="5" cy="22" r="2" fill="currentColor"/>
            </g>
          </svg>
        </div>
      </div>
      <div class="meter-race" hidden></div>`;
    const get=selector=>el.querySelector(selector);
    const source=get('.meter-source small'), clip=get('.meter-source strong');
    const speed=get('[data-metric=speed] b'), distance=get('[data-metric=distance] b');
    const edge=get('[data-metric=edge]'), label=edge.querySelector('span'), angle=edge.querySelector('b');
    const tilt=edge.querySelector('g'), gauge=edge.querySelector('svg'), delta=get('.meter-race');
    function write(node,value){ if(node.textContent!==value)node.textContent=value }
    return (s,race='')=>{
      const recorded=!!s.turn, degrees=Number.isFinite(s.lean)?Math.round(s.lean):null;
      write(source,recorded?'GPS + boot':'Simulated');
      write(clip,recorded?'Turn '+s.turn:s.ski?'Skis':'Board');
      write(speed,Number.isFinite(s.kmh)?s.kmh.toFixed(1):'—');
      write(distance,Number.isFinite(s.metres)?String(Math.round(s.metres)):'—');
      write(label,edges[s.edge]||'Edge');
      write(angle,degrees===null?'—':(recorded?'≈':'')+degrees+'°');
      if(edge.dataset.side!==s.edge)edge.dataset.side=s.edge;
      // Changing clips can preserve the edge while changing its evidence.
      const description=recorded?'Estimated front-boot tilt relative to walking. The edge is inferred.':
        s.ski?'Simulated roll shared by both skis. Left and right refer to each ski’s edges.':
              'Simulated board tilt';
      if(edge.title!==description)edge.title=description;
      const left=s.edge==='Heel'||s.edge==='Left',right=s.edge==='Toe'||s.edge==='Right';
      gauge.style.visibility=degrees!==null&&(left||right)?'visible':'hidden';
      if(left||right)tilt.setAttribute('transform',(right?'translate(40 0) scale(-1 1) ':'')+'rotate(-'+degrees+' 5 22)');
      write(delta,race);
      delta.hidden=!race;
    };
  }
  return {sample,mount};
})();
