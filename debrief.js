// State is local to this page. Data comes entirely from generated app sessions.
(() => {
  'use strict';
  const id = key => document.getElementById(key);
  const data = window.SLOPETAPE_RIDE;
  if (!data) return;
  const section = id('debrief');
  const menu = section.querySelector('.debrief-nav');
  const links = [...menu.querySelectorAll('a')];
  const sport = section.querySelector('.sport-pair');
  const clip = id('ski-clip');
  const cue = id('cue-audio');
  let skiing = false;
  function show() {
    let target = location.hash === '#debrief' ? '#coach' : location.hash;
    if (!links.some(a => a.hash === target)) {
      if (menu.querySelector('[aria-current]')) return;
      target = '#coach';
    }
    for (const link of links) {
      const current = link.hash === target;
      id(link.getAttribute('aria-controls')).hidden = !current;
      if (current) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
    sport.hidden = target === '#studio';
    if (target !== '#studio') clip.pause();
  }
  // Fragment links support sharing a panel and returning to it with Back.
  menu.hidden = sport.hidden = false;
  show();
  window.addEventListener('hashchange', show);
  const roles = () => skiing ? ['Left','Right'] : ['Front','Rear'];
  function choose(buttons, selected) {
    buttons.forEach((b,i) => b.setAttribute('aria-pressed',String(i===selected)));
  }

  // Draw only the supplied samples. A turn uses centres of 20 bins, the
  // separate three-watch example uses a time grid including both endpoints.
  const svg = (tag,attrs) => {
    const element = document.createElementNS('http://www.w3.org/2000/svg',tag);
    for (const [k,v] of Object.entries(attrs)) element.setAttribute(k,v);
    return element;
  };
  function plot(root, series, min, max, binned, description) {
    const chart = svg('svg',{viewBox:'0 0 540 174',role:'img'});
    const y = value => 155 - (value-min)*142/(max-min);
    const x = t => 42 + 485*t;
    for (const level of [min,(min+max)/2,max]) {
      const label = svg('text',{x:0,y:y(level)+5});
      label.textContent = String(level);
      chart.append(label,svg('line',{x1:x(0),x2:x(1),y1:y(level),y2:y(level),class:'gridline'}));
    }
    for (let i=0;i<=4;i++) {
      chart.append(svg('line',{x1:x(i/4),x2:x(i/4),y1:y(min),y2:y(max),class:'gridline'}));
    }
    series.forEach((values,j) => {
      const points = values.map((value,i) => {
        const progress = binned ? (i+.5)/values.length : i/(values.length-1);
        return x(progress).toFixed(2)+','+y(value).toFixed(2);
      });
      chart.append(svg('polyline',{points:points.join(' '),class:'signal signal-'+j}));
    });
    const cursor = svg('line',{y1:4,y2:164,class:'plot-cursor'});
    chart.append(cursor);
    root.querySelector('.trace').replaceChildren(chart);
    const key = root.querySelector('.plot-key');
    const names = roles();
    if (!binned) names.push('Torso');
    chart.setAttribute('aria-label',description || (binned
      ? names[0]+' boot roll rises first. '+names[1]+' boot roll follows in the same direction. Units are radians per second.'
      : names[0]+' boot rotates first. '+names[1]+' follows and the torso rotates the other way. Units are radians per second.'));
    key.replaceChildren(...names.map(name => {
      const item = document.createElement('span');
      item.textContent = name;
      return item;
    }));
    key.append('rad/s');
    return progress => {
      cursor.setAttribute('x1',x(progress));
      cursor.setAttribute('x2',x(progress));
    };
  }
  const question = id('ask-choice');
  const turnPlot = id('turn-plot');
  const rotationPlot = id('torso-plot');
  const turnButtons = turnPlot.querySelectorAll('[data-turn-index]');
  const starts = rotationPlot.querySelectorAll('[data-onset]');
  const passes = id('visit-plot').querySelectorAll('button');
  const rollTime = id('roll-time');
  const rotationTime = id('rotation-time');
  const phases = ['Initiation','Engagement','Shaping','Release','Transition'];
  let turnIndex = 0, passIndex = 3, rollCursor, rotationCursor;

  function answer() {
    const [a,b] = roles().map(name => name.toLowerCase());
    const answers = {
      lead:'On both turns, the '+a+' boot started rolling about 180 ms before the '+b+'. That tells you the order. It can’t tell you if the timing was right for this turn.',
      difference:'Both boots rolled faster in turn 8. The delay between them was almost identical. Compare the height of the two peaks as you switch turns.',
      rhythm:'Turn 8 lasted 2.85 s, typical for the seven right turns in this stretch. Turn 6 was just 0.04 s shorter. Look at how quickly the boots rolled, too.',
      catch:'Through turns 6, 7 and 8 there’s no sustained sign of the boots rolling against each other. A jolt can also be a recovery. These traces can’t confirm a catch.',
      slide:'There isn’t enough reliable GPS detail here to compare boot rotation with travel. Even a close match can’t prove grip. Compare the GPS and boot pointers in the recorded replay.',
      edge:'These peaks show how fast each boot rolled. To estimate an edge angle you also need a reference for the slope and the equipment. The height of the peak alone can’t answer that.'
    };
    id('coach-answer').textContent = answers[question.value];
  }
  function scrubTurn() {
    const step = Number(rollTime.value), turn = data.turns[turnIndex];
    const label = step*5+'% · '+(phases[turn.phases[step]] || 'Before onset');
    rollCursor(step/20);
    id('roll-at').textContent = label;
    rollTime.setAttribute('aria-valuetext',label);
  }
  function selectTurn(i) {
    turnIndex = i;
    const turn = data.turns[i];
    choose(turnButtons,i);
    id('turn-source').textContent = 'Right turn · '+turn.start.toFixed(2)+'–'+turn.end.toFixed(2)+' s · '+(turn.end-turn.start).toFixed(2)+' s long';
    rollCursor = plot(turnPlot,turn.roll,0,4,true);
    scrubTurn();
  }
  function selectPass(i) {
    passIndex = i;
    choose(passes,i);
    const [a,b] = roles();
    const [first,swap,repeat,last] = data.visits;
    id('visit-key').textContent = b+' after '+a.toLowerCase()+' · Median of 7 matched right turns';
    id('visit-answer').textContent = [
      'The '+b.toLowerCase()+' boot started rolling '+first+' ms after the '+a.toLowerCase()+'. Use these seven right turns as the starting point. Now try the second pass.',
      'With setup B the gap grew to '+swap+' ms. On four of seven turns the delay was clearly longer than on both surrounding passes. Try B again in the same snow before crediting the gear.',
      'Back on setup A, the gap fell to '+repeat+' ms. That’s '+(first-repeat)+' ms less than the first pass on the same gear. The rider marked this one “smooth”.',
      'On the original setup, the gap fell from '+first+' ms to '+last+' ms. Compared with the first pass, four of seven right turns showed a clear drop. The other three were too close to call.'
    ][i];
  }
  function scrubTorso() {
    const time = Number(rotationTime.value);
    const label = (time/1000).toFixed(3)+' s';
    rotationCursor(time/data.window);
    id('rotation-at').textContent = label;
    rotationTime.setAttribute('aria-valuetext',label);
    choose(starts,data.starts.indexOf(time));
  }
  // Synthetic Technique lab explanation. The two 20-bin traces coincide in
  // this fixture. The app computes the decision, the page previews its outcomes.
  const roll = Array.from({length:20},(_,i) => Math.sin(i*Math.PI/20));
  const labSlider = id('lab-time');
  let labCursor;
  function scrubLab() {
    const bin = Number(labSlider.value);
    const value = (bin+1)+' / 20 · '+roll[bin].toFixed(2)+' rad/s';
    labCursor((bin+.5)/20);
    id('lab-rate').textContent = value;
    labSlider.setAttribute('aria-valuetext',value);
  }
  function labAnswer() {
    const [a,b] = roles().map(role => role.toLowerCase());
    const outcomes = {
      eligible:'Tentative match · Carved. This 4 s turn matched the carved average. Skidded turns averaged 5 s. The '+b+' boot’s roll rate also favoured carved, while the '+a+' boot’s rate favoured skidded.',
      known:'No prediction. Choose a rider outside both the training and test groups.',
      clock:'No prediction. Check that the watches agree on time and that both mounts are secure.',
      close:'No prediction. The two closest patterns are too similar to separate.',
      outside:'No prediction. This turn falls outside the range of the labelled examples.'
    };
    id('lab-answer').textContent = outcomes[id('lab-case').value];
  }
  labSlider.addEventListener('input',scrubLab);
  id('lab-case').addEventListener('change',labAnswer);

  function selectSport(ski) {
    skiing = ski;
    choose(sport.querySelectorAll('button'),Number(ski));
    const [a,b] = roles();
    id('third-finding').textContent = 'The '+a.toLowerCase()+' boot moved first in this example. The '+b.toLowerCase()+' followed 180 ms later. The torso started rotating 420 ms after the '+a.toLowerCase()+' boot, in the opposite direction.';
    starts.forEach((button,j) => {
      const offset = data.starts[j]-data.starts[0];
      button.textContent = [a,b,'Torso'][j]+' '+(offset ? '+' : '')+offset+' ms';
    });
    answer();
    selectTurn(turnIndex);
    selectPass(passIndex);
    id('visit-ghost').href = (ski?'./?sport=skis':'./')+'#ghost';
    labCursor = plot(id('lab-plot'),[roll,roll],0,1,true,
      'Both boots have identical roll traces, peaking at 1 radian per second near halfway.');
    scrubLab();
    labAnswer();
    rotationCursor = plot(rotationPlot,data.rotation,-1.5,1.5,false);
    scrubTorso();
  }
  rotationTime.max = data.window;
  question.addEventListener('change',answer);
  turnButtons.forEach((btn,i) => btn.addEventListener('click',() => selectTurn(i)));
  passes.forEach((btn,i) => btn.addEventListener('click',() => selectPass(i)));
  starts.forEach((btn,i) => btn.addEventListener('click',() => {
    rotationTime.value = data.starts[i];
    scrubTorso();
  }));
  rollTime.addEventListener('input',scrubTurn);
  rotationTime.addEventListener('input',scrubTorso);
  for (const key of ['board','ski']) {
    id(key+'-kit').addEventListener('click',() => selectSport(key==='ski'));
    id(key==='ski' ? 'review-skis':'review-board').addEventListener('click',() => id(key+'-kit').click());
  }
  turnPlot.hidden = rotationPlot.hidden = section.querySelector('.ask-pick').hidden = false;
  selectSport(id('ski-kit').getAttribute('aria-pressed')==='true');

  // Only an explicit press plays a bundled sample. No voice service or microphone.
  const cues = [...document.querySelectorAll('[data-cue]')];
  const feedback = id('cue-status');
  let ticket = 0;
  function stopCue() {
    ticket++;
    cue.pause();
    choose(cues,-1);
    feedback.textContent = '';
  }
  cues.forEach((button,i) => button.addEventListener('click',async () => {
    const stop = button.getAttribute('aria-pressed')==='true';
    stopCue();
    if (stop) return;
    const current = ticket;
    cue.src = button.dataset.cue;
    choose(cues,i);
    feedback.textContent = 'Playing “'+button.textContent+'”';
    try { await cue.play(); }
    catch {
      if (current===ticket) {
        stopCue();
        feedback.textContent = 'Audio unavailable. The button shows the spoken cue.';
      }
    }
  }));
  cue.addEventListener('ended',stopCue);
  // Keep the full reel playable without scripts. Standalone clips start at
  // frame zero, even on a static server without byte-range support.
  const reel = id('practice-reel');
  const shots = document.querySelector('.reel-shots');
  const buttons = [...shots.querySelectorAll('[data-clip]')];
  const label = reel.getAttribute('aria-label');
  const fallback = reel.querySelector('a');
  buttons.forEach((button,index) => button.addEventListener('click',() => {
    if (button.getAttribute('aria-pressed')==='true') {
      reel.currentTime = 0;
    } else {
      reel.poster = button.dataset.cover;
      reel.src = fallback.href = button.dataset.clip;
      reel.setAttribute('aria-label', index ? 'Desktop game · '+button.textContent : label);
      choose(buttons,index);
    }
    reel.play().catch(() => { /* Keep native controls for manual playback. */ });
  }));
  shots.hidden = false;
  document.addEventListener('visibilitychange',() => {
    if (document.hidden) {stopCue(); clip.pause(); reel.pause();}
  });
  const practice = id('practice');
  id('cues').addEventListener('toggle',event => {
    if (!event.currentTarget.open) stopCue();
  });
  if ('IntersectionObserver' in window) {
    const guard = new IntersectionObserver(entries => {
      for (const entry of entries) if (!entry.isIntersecting) {
        if (entry.target===practice) stopCue();
        else entry.target.pause();
      }
    });
    guard.observe(practice);
    guard.observe(clip);
    guard.observe(reel);
  }
})();
