"use strict";
(() => {
  const canvas = document.getElementById("motion-chart");
  const ctx=canvas?.getContext("2d");
  const field=window.SLOPETAPE_FIELD;
  if (!ctx || !field) return;
  const modes={
    gyro:{title:"Angular speed (rad/s)",unit:"rad/s",color:"#00D6BD",note:"Rotation from a single wearable. Look for repeated peaks and changes in rhythm across this 30-second excerpt."},
    accel:{title:"Acceleration magnitude (m/s²)",unit:"m/s²",color:"#FF36AC",note:"The same 30 seconds, viewed through acceleration magnitude, including gravity and dynamic movement."}
  };
  let mode="gyro";
  function draw(){
    const rect=canvas.getBoundingClientRect();
    const w=rect.width,h=rect.height,dpr=Math.min(3,window.devicePixelRatio||1);
    if(w<50||h<50)return;
    const series=field.series[mode],values=series.values;
    const max=Math.max(...values);
    const step=mode==="gyro"?Math.max(1,Math.ceil(max/5)):Math.max(5,Math.ceil(max/25)*5);
    const count=Math.ceil(max/step),top=step*count,l=36,r=w-6,t=10,b=h-30;
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    ctx.font="12px system-ui, sans-serif"; ctx.fillStyle="#B9C9DE";ctx.strokeStyle="#41516D";ctx.lineWidth=1;
    ctx.textAlign="right";ctx.textBaseline="middle";
    for(let i=0;i<=count;i++){
      const y=b-i*(b-t)/count;ctx.beginPath();ctx.moveTo(l,y);ctx.lineTo(r,y);ctx.stroke();ctx.fillText(String(i*step),l-8,y);
    }
    ctx.textAlign="center";ctx.textBaseline="top";
    for(let i=0;i<=3;i++){
      const x=l+i*(r-l)/3;ctx.beginPath();ctx.moveTo(x,t);ctx.lineTo(x,b);ctx.stroke();
      ctx.fillText(i===0?"0":i*10+" s",i===3?x-10:x,b+9);
    }
    ctx.strokeStyle=modes[mode].color;ctx.lineWidth=2;ctx.lineCap="round";ctx.lineJoin="round";
    ctx.beginPath();
    for(let i=0;i<values.length;i++){
      const x=l+(r-l)*(i+.5)/values.length,y=b-values[i]/top*(b-t);
      if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
    ctx.stroke();
  }
  function select(key){
    if(!Object.hasOwn(modes,key))return;
    mode=key;
    document.querySelectorAll(".sport-choice").forEach(button=>{
      const active=button.dataset.channel===key;
      button.classList.toggle("active",active);button.setAttribute("aria-pressed",String(active));
    });
    const m=modes[key];
    document.getElementById("chart-title").textContent=m.title;
    document.getElementById("chart-meta").textContent="30 s · "+field.series[key].mean_rate_hz+" Hz source";
    document.getElementById("sport-note").textContent=m.note;
    canvas.setAttribute("aria-label",m.title+" from a real single-watch snowboard field recording. Thirty seconds, averaged in 100 millisecond bins.");
    draw();
  }
  document.querySelectorAll(".sport-choice").forEach(button=>button.addEventListener("click",()=>select(button.dataset.channel)));
  if("ResizeObserver" in window)new ResizeObserver(draw).observe(canvas);else window.addEventListener("resize",draw);
  select(mode);
})();

// Keep the selected illustration while switching between the two local players.
// A newly loaded player receives the latest choice, even during a rapid scene change.
(() => {
  const panel = document.querySelector('.replay-crew');
  const player = document.getElementById('player');
  if (!player || !panel || location.origin === 'null') return;
  const picks = [...panel.querySelectorAll('button[data-rider]')];
  let selected = 'tide';
  function paint(id) {
    if (!picks.some(b => b.dataset.rider === id)) return;
    selected = id;
    for (const button of picks) {
      button.setAttribute('aria-pressed', String(button.dataset.rider === id));
    }
  }
  function show() {
    player.contentWindow?.postMessage({type:'slopetape-rider',id:selected}, location.origin);
  }
  for (const button of picks) {
    button.addEventListener('click', () => { paint(button.dataset.rider); show(); });
  }
  window.addEventListener('message', event => {
    if (event.origin === location.origin && event.source === player.contentWindow &&
        event.data?.type === 'slopetape-rider') paint(event.data.id);
  });
  player.addEventListener('load', show);
  panel.hidden = false;
  show();
})();
