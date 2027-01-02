// The same-origin preview drives the same position, projection and rig as the
// standalone players. No URLs, commands or data are accepted from other frames.
(() => {
  const root = document.documentElement;
  const field = document.body.classList.contains('compare');
  let rival = null;
  let profile = [];
  if (!window.frameElement?.hasAttribute('data-studio')) {
    const render=window.ReplayMeter.mount($('hud'));
    window.refreshMeter=()=>{
      render(field?fieldStatus():descentStatus());
      $('hud').hidden=false;
      if(!field)$('tele').hidden=true;
    };
    if(field || !$('play').disabled)window.refreshMeter();
    return;
  }
  root.setAttribute('data-preview', '');

  // Two simulated runs on the same descent. At equal route percentage the
  // clocks differ. At equal elapsed time the earlier finisher waits at the end.
  function race() {
    const elapsed = rival.align ? time : time * Math.max(240, rival.finish) / 240;
    const peer = rival.align ? time : Math.min(240, elapsed / rival.finish * 240);
    return {peer, elapsed, theirs: peer * rival.finish / 240, mine: Math.min(elapsed, 240)};
  }

  if (!field) {
    window.drawRival = () => {
      if (!rival) return;
      const {peer} = race();
      // Offset the line across the public piste so both markers remain visible.
      const offset = (t) => {
        const [x,y] = gps(t), a = bearing(t,.9);
        const shift = 7 + Math.sin(t * .55) * 2;
        const u=x-Math.sin(a)*shift, v=y+Math.cos(a)*shift;
        return [u,v,elevation(u,v)];
      };
      const path = [];
      for(let t=0;t<peer;t+=.5) path.push(proj(offset(t)));
      const position = offset(peer), p=proj(position);
      path.push(p);
      g.save();
      g.setLineDash([6,5]);
      if(enabled('trail'))routeLine(path,'#731553',4,g);
      if(enabled('trail'))routeLine(path,'#ff69b8',2,g);
      g.restore();
      // The trail can still cross the view when an orbit puts its rider
      // behind the camera. Fade the ghost and its name before it fills the lens.
      const opacity=clamp(((p.depth??1)-.35)/.3,0,1)*visibility(p);
      if(!opacity)return;
      if (mode==='above'||mode==='all') {
        dot(g,p,9,'#17192e'); dot(g,p,6,'#ff5aac');
      } else {
        const other=descentSample(peer,position);
        const previous=character.value;
        character.value=previous==='flare'?'volt':'flare';
        g.save();
        try {
          g.globalAlpha=.78*opacity;
          rider({...other,mountain:true,pos:()=>position,rate:()=>other.rate});
        } finally { g.restore(); character.value=previous; }
      }
      g.save();
      g.globalAlpha=opacity;
      g.font='bold 12px "Space Grotesk",sans-serif';
      g.textAlign='center';
      // Place the name outboard of the ghost, clear of the main ski tracks.
      const shift=mode==='follow'?(p[0]<W/2?-1:1)*Math.max(46,W*.14):0;
      const x=clamp(p[0]+shift,28,W-28),y=clamp(p[1]+(shift?-8:24),42,H-20);
      g.fillStyle='#341833';
      g.beginPath();g.roundRect(x-24,y-12,48,23,6);g.fill();
      g.fillStyle='#ff9dd2';g.fillText(rival.name,x,y+4);
      g.restore();
    };
  }
  function fieldStatus(){
    const t=ghost?focus:active(), f=local(t);
    const r=signals(t,f), d=headingChange(t,f);
    // The aligned comparison uses each selected turn's original duration.
    const progress=window.ReplayMeter.sample(track,t.start+f*t.duration,ghost?t.start:0);
    return {...progress,turn:t.n,front:r.front,rear:r.rear,lean:Math.abs(r.lean),edge:r.edge,
      gap:Math.abs(d.gap)*180/pi,phase,seconds,elapsed:phase*seconds,playing};
  }
  function descentStatus(){
    const s=descentSample(time);
    return {...window.ReplayMeter.sample(ride.fix,time),ski:s.ski,
      altitude:s.position[2],edge:s.edge,lean:Math.abs(s.roll),phase:time/duration,playing,
      seconds:duration,elapsed:time,...(rival?race():{})};
  }
  function seek(f){
    pause();
    initial=false;
    const pos=clamp(f,0,1);
    if(field) phase=pos;
    else time=pos*duration;
    draw();
  }
  function setCameraView(value) {
    if(!Array.from($('camera').options).some(o=>o.value===value)) return;
    if(field) setCamera(value);
    else reset(value);
  }
  function load({compare=false, sport='snowboard',camera,position,speed,opponent,run=1}) {
    pause();
    if (field) {
      root.removeAttribute('data-guides');
      setup(compare);
    } else {
      rival=opponent;
      chooseSport(sport,opponent?1:run);
      if(sport==='alpine_ski'&&!ride.ski)throw Error('Missing ski rhythm');
      profile=ride.fix.map(([,x,y,z])=>z);
    }
    $('speed').value=String(speed);
    root.removeAttribute('data-hide-rider');
    $('trail').setAttribute('aria-pressed','true');
    if(!field){
      for(const key of ['layers','lifts','snowMesh','routeLineLayer','showRider']) $(key).checked=true;
      $('contours').checked=false;
      dirty=true
    }
    $('plane').setAttribute('aria-pressed','true');
    $('ribbon').setAttribute('aria-pressed','true');
    setCameraView(camera);
    seek(position);
  }
  function stage() {
    size();
    window.studio = {
      load, seek, pause, camera:setCameraView,
      status:field?fieldStatus:descentStatus,
      profile:()=>profile,
      dayRuns:field?undefined:dayRuns,
      totalMetres:()=>window.ReplayMeter.sample(ride.fix,duration).metres,
      play(){if(!playing) $('play').click()},
      peak(n){$('rows')?.querySelector('[data-turn="'+n+'"]')?.click()},
      zoomBy(k){$(k>1?'plus':'minus').click()},
      outfit(id){chooseCharacter(id,false)},
      speed(rate){$('speed').value=String(rate)},
      layer(id,value){
        if(id==='guides') root.toggleAttribute('data-guides',value);
        else if(id==='showRider') root.toggleAttribute('data-hide-rider',!value);
        else if(!field&&['pistes','lifts','contours','snowMesh','routeLineLayer'].includes(id)){
          $(id==='pistes'?'layers':id).checked=value;dirty=true
        }
        else if(['ribbon','plane','trail'].includes(id)) $(id).setAttribute('aria-pressed',String(value));
        draw();
      },
      opponent(value){rival=value;draw()}
    };
    window.frameElement.dispatchEvent(new Event('studioready'));
  }
  // The descent loads a grid asynchronously. The comparison is ready inline.
  if(field || !$('play').disabled) stage();
  else {
    const observer=new MutationObserver(()=>{
      if (!$('play').disabled) {observer.disconnect();stage()}
      else if ($('tele').textContent.includes('unavailable')) {
        observer.disconnect();
        window.frameElement.dispatchEvent(new Event('studioerror'));
      }
    });
    observer.observe(document.body,{attributes:true,childList:true,subtree:true,attributeFilter:['disabled']});
  }
  const notify=name=>window.frameElement.dispatchEvent(new Event(name));
  // Keep the guided controls in place during a drag or pinch. Moving this
  // frame under a held pointer would turn the layout shift into camera tilt.
  const held=new Set();
  canvas.addEventListener('pointerdown',e=>{
    held.add(e.pointerId);
    if(held.size===1)notify('studiograb');
  });
  canvas.addEventListener('lostpointercapture',e=>{
    if(held.delete(e.pointerId)&&!held.size)notify('studiotouch');
  });
  canvas.addEventListener('keydown',e=>{
    if(e.key==='Escape')notify('studioescape');
    else if(e.key.startsWith('Arrow'))notify('studiotouch');
    if(field&&mode==='orbit')notify('studioorbit');
  });
  canvas.addEventListener('pointerup',()=>{if(field&&mode==='orbit')notify('studioorbit')});
  canvas.addEventListener('wheel',e=>{if(e.ctrlKey)notify('studiotouch')});
})();
