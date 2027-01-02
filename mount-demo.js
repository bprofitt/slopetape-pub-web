// The idealised sample changes with the mount. Sensor +Z points through the
// screen. A side-facing screen needs the physical leg to resolve its sign.
export function inferMount(screen,leg,walk){
  const direction=screen==='recorded'?'outside':screen;
  if(walk==='short')return 'Too little walking · At least three usable walking windows are needed.';
  if(direction==='unknown')return 'Direction unresolved · Walking alone cannot tell which way the screen faced.';
  const front=direction==='forward'||direction==='tongue';
  if(!front&&leg==='unknown')return 'Direction unresolved · A side mount needs the physical leg. For a snowboard, a confirmed stance and boot role can establish it.';
  if(walk==='conflict')return 'Direction unresolved · The gait axes disagree with the chosen mount. Check where the watch sat.';
  if(walk==='shift')return 'Possible mount change · The walking axis changed by 18°. The app withholds direction above 15°.';
  const sign=front?(direction==='forward'?1:-1):(leg==='left'?1:-1)*(direction==='outside'?1:-1);
  const label=front?(sign>0?'forwards':'back towards the heel'):(sign>0?'to the left':'to the right');
  return 'Direction inferred · The screen faces '+label+'. The sensor’s +Z axis points '+(sign>0?'along':'opposite to')+
    (front?' the boot’s forward axis.':' the rider’s leftward axis.');
}

function mount(demo){
  const screen=demo.querySelector('.mount-screen'),leg=demo.querySelector('.mount-leg'),walk=demo.querySelector('.mount-walk');
  const result=demo.querySelector('output');
  function review(){
    const source=screen.value==='recorded'?'Recorded screen':'Review override';
    result.textContent=source+' · '+inferMount(screen.value,leg.value,walk.value);
  }
  demo.addEventListener('change',review);
  function openLink(){
    if(location.hash==='#'+demo.id)demo.open=true;
  }
  window.addEventListener('hashchange',openLink);
  openLink();
  review();
}

if(typeof document!=='undefined')mount(document.getElementById('walking-calibration'));
