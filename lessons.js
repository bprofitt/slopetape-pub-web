(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const on = (id, fn) => get(id).addEventListener('click', fn);
  function toggle(first, second, change) {
    for (const id of [first, second]) on(id, () => {
      get(first).setAttribute('aria-pressed', String(id === first));
      get(second).setAttribute('aria-pressed', String(id === second));
      change(id === second);
    });
  }
  toggle('board-kit', 'ski-kit', ski => {
    const artwork = get('sport-art');
    artwork.setAttribute('alt', ski
      ? 'Flare carving on parallel skis with a watch on each boot. Tide follows on a snowboard.'
      : 'Tide carving a snowboard with a watch on each boot. Flare follows on skis.');
    artwork.setAttribute('src', ski ? 'assets/slopetape-ski.webp' : 'assets/slopetape-header-art.webp');
    const labels = ski ? ['Left', 'Right'] : ['Front', 'Rear'];
    document.querySelectorAll('.dial b').forEach((dial, i) => dial.textContent = labels[i].toUpperCase());
    get('placement').textContent = labels.join(' & ');
  });

  // One clock at a time. Stop on tab changes and on a manual seek.
  let active;
  function clock(button, label, seconds, draw) {
    let frame, elapsed = 0;
    function stop() {
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = undefined;
      if (active === stop) active = null;
      get(button).textContent = elapsed >= seconds ? 'Replay' : elapsed ? 'Resume' : label;
    }
    function seek(value) {
      elapsed = value;
      stop();
      draw(elapsed);
    }
    on(button, () => {
      if (frame !== undefined) return stop();
      if (active) active();
      active = stop;
      if (elapsed >= seconds) elapsed = 0;
      const start = performance.now() - elapsed * 1000;
      function tick(time) {
        elapsed = Math.min(seconds, Math.max(0, (time - start) / 1000));
        draw(elapsed);
        if (elapsed >= seconds) stop();
        else frame = requestAnimationFrame(tick);
      }
      get(button).textContent = 'Pause';
      tick(performance.now());
    });
    return seek;
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && active) active(); });

  // Both rhythms use the same total duration. Use integer milliseconds at
  // boundaries so the highlighted turns agree on exact seeks and replays.
  const turns = window.turnReview.turns;
  const total = turns.reduce((sum, t) => sum + Math.round(t.duration * 1000), 0);
  const equal = total / turns.length;
  const recorded = turns.map(t => Math.round(t.start * 1000));
  const evenly = turns.map((_, i) => Math.round(i * equal));
  const span = ms => (ms / 1000).toFixed(2) + ' s';
  const entry = span(recorded[1] - evenly[1]);
  const exit = span(evenly[2] - recorded[2]);
  const shorter = span(equal - (recorded[2] - recorded[1]));
  const tracks = get('beat-tracks');
  const readout = get('beat-readout');
  function row(id, starts) {
    const strip = get(id);
    return turns.map((turn, i) => {
      const duration = (starts[i + 1] ?? total) - starts[i];
      const bar = document.createElement('button');
      bar.type = 'button';
      bar.style.flex = duration / 1000 + ' 1 0%';
      bar.textContent = turn.side + ' ' + turn.n + '\n' + span(duration);
      bar.setAttribute('aria-label', 'Pause at ' + span(starts[i]) + ' · ' + turn.side +
        ' turn ' + turn.n + ' lasts ' + span(duration));
      bar.addEventListener('click', () => seekBeat(starts[i] / 1000));
      strip.append(bar);
      return bar;
    });
  }
  const actualBars = row('beat-strip', recorded);
  const evenBars = row('even-strip', evenly);
  function highlight(bars, current) {
    bars.forEach((bar, i) => bar.setAttribute('aria-current', String(i === current)));
  }
  function explain(ms) {
    if (ms === total) return 'The rider spent ' + shorter + ' less on the right than in the even example. Would you expect that on this bend?';
    if (ms < evenly[1]) return 'Both start left. Watch the lower row switch to the right ' + entry + ' before the recorded turn.';
    if (ms < recorded[1]) return 'The rider is still turning left. The even example has switched to the right. The gap lasts ' + entry + '.';
    if (ms < recorded[2]) return 'Both are turning right. The recorded turn started ' + entry + ' later and finishes ' + exit + ' earlier.';
    if (ms < evenly[2]) return 'The rider is back on the left. The even example stays on the right for another ' + exit + '.';
    return 'Both are turning left again. The rider started this turn ' + exit + ' earlier. How much time would you want for the exit?';
  }
  const seekBeat = clock('beat-play', 'Play both', total / 1000, time => {
    const ms = Math.round(time * 1000);
    const note = explain(ms);
    if (readout.textContent !== note) {
      highlight(actualBars, recorded.filter(start => start <= ms).length - 1);
      highlight(evenBars, evenly.filter(start => start <= ms).length - 1);
      readout.textContent = note;
    }
    tracks.style.setProperty('--cursor', 100 * ms / total + '%');
    get('beat-time').textContent = span(ms);
  });
  on('beat-restart', () => seekBeat(0));
  seekBeat(0);

  // The cutaways pivot on the lower corner. All geometry is illustrative.
  function boot(name, x, angle, bend) {
    const radians = angle * Math.PI / 180;
    const c = Math.cos(radians), s = Math.sin(radians);
    const y = 249 - 89 * Math.abs(s);
    const ankle = x - 33 * c + 81 * s;
    const cuff = y - 33 * s - 81 * c;
    const knee = x - 38 + 85 * bend;
    const height = 48 + bend * 18;
    get(name + '-foot').setAttribute('transform', 'translate(' + x + ' ' + y + ') rotate(' + angle + ')');
    get(name + '-shin').setAttribute('d', 'M' + (knee - 28) + ' ' + height + 'h56L' +
      (ankle + 22) + ' ' + cuff + 'h-44Z');
    get(name + '-watch').setAttribute('cx', ankle);
    get(name + '-watch').setAttribute('cy', cuff - 7);
    const edge = angle < -1 ? 'heel' : angle > 1 ? 'toe' : 'flat';
    get(name + '-label').textContent = (name === 'front' ? 'Front' : 'Rear') + ' · ' + edge;
    return edge;
  }
  const ramp = (t, start, end) => {
    const u = Math.max(0, Math.min(1, (t - start) / (end - start)));
    return u * u * (3 - 2 * u);
  };
  // Project the whole board from its heel side. Keep the low edge on the
  // snow through each cross-section, blending the two binding angles.
  function board(front, rear, risk) {
    const near = [], far = [];
    for (let x = 70; x <= 530; x += 10) {
      const tilt = front + (rear - front) * ramp(x, 150, 450);
      const lift = 52 * Math.sin(tilt * Math.PI / 180);
      near.push([x, 415 - Math.abs(lift) - lift]);
      far.push([x, 366 - Math.abs(lift) + lift]);
      if (x === 150 || x === 450) {
        const name = x === 150 ? 'front' : 'rear';
        get('stripe-' + name).setAttribute('d', 'M' + (x - 3) + ',' + (far.at(-1)[1] + 1) +
          'L' + (x + 3) + ',' + (near.at(-1)[1] - 1));
      }
    }
    const toe = 'M' + far.join('L');
    const heel = 'M' + near.join('L');
    const tail = 'C587,' + (far.at(-1)[1] - 10) + ' 587,' + near.at(-1)[1] + ' ';
    const nose = 'C13,' + near[0][1] + ' 13,' + (far[0][1] - 10) + ' ';
    get('deck').setAttribute('d', toe + tail + near.reverse().join('L') + nose + far[0] + 'Z');
    get('heel-rail').setAttribute('d', heel);
    get('toe-rail').setAttribute('d', 'M' + far.slice(23).join('L'));
    get('toe-rail').setAttribute('stroke', risk ? '#ffba58' : '#e1edff');
  }
  const slider = get('edge-progress');
  let together = false;
  function cutaway(t) {
    const front = ramp(t, 38, 90);
    const rear = together ? front : ramp(t, 10, 58);
    const rearAngle = -18 + rear * 34;
    const a = boot('front', 150, -18 + front * 34, front);
    const b = boot('rear', 450, rearAngle, rear);
    const slide = t < 63;
    const risk = slide && a === 'heel' && b === 'toe';
    board(-18 + front * 34, rearAngle, risk);
    get('contact').setAttribute('visibility', risk ? 'visible' : 'hidden');
    get('contact').setAttribute('cx', 450 + 89 * Math.cos(rearAngle * Math.PI / 180));
    get('travel').textContent = slide ? 'Slide towards toes →' : 'Across-board slide ends';
    const note = risk ? 'The tail has tipped onto the toe edge while the nose is still on the heel edge. The tail could snag here.'
      : a === 'toe' ? 'Both sections are on the toes. Pause earlier to see how they got there.'
      : !together && t > 10 ? 'The back leg rolls towards the toes first. Watch the space under the rear toe edge.'
      : together && t > 38 ? 'Both heels release together as the sideways slide ends. Watch the two toe edges descend in sync.'
      : 'Both feet hold the heel edge. There’s still daylight under both toe edges.';
    if (get('edge-readout').textContent !== note) get('edge-readout').textContent = note;
    const description = 'Front on ' + a + ', rear on ' + b + '. ' + get('travel').textContent;
    get('edge-desc').textContent = description;
    slider.setAttribute('aria-valuetext', Math.round(t) + '%, ' + description);
    slider.value = Math.round(t);
  }
  const seekEdge = clock('edge-play', 'Replay', 5, seconds => cutaway(seconds * 20));
  toggle('tail-early', 'move-together', value => {
    together = value;
    seekEdge(0);
    cutaway(52);
  });
  slider.addEventListener('input', () => seekEdge(Number(slider.value) / 20));
  cutaway(Number(slider.value));
  document.documentElement.classList.add('lessons-ready');
})();
