(() => {
  const id = name => document.getElementById(name);
  const player = id('player');
  const board = {
    title: player.title,
    label: id('provenance').textContent,
    guide: id('guide').textContent
  };
  const skis = {
    title: '3D Mountain Replay · Simulated ski descent on Sutten',
    label: 'Simulated skis · One snowboard boot',
    guide: 'Press Play to follow two simulated skis based on turns 53–55 from one snowboard boot. Each ski has its own plane, trail and ribbon. Both left edges stay teal and both right edges stay pink. The fill shows the turn and turns white in transition.'
  };
  const compare = {
    title: 'Snowboard turns 53 and 55 with simulated rear foot',
    label: 'Snowboard · GPS + front watch · Simulated rear · Estimated lean',
    guide: 'Choose a peak, then press Play. Drag to rotate in Follow or choose Overlay to see both turns. Teal suggests heel and pink suggests toe. Compare the white GPS line with the amber front boot line. Both start aligned. A widening gap can suggest a skid. A steady gap can also hide a slide.'
  };
  let comparing = false, skiing = false;
  const tabs = [id('mount-view'), id('ghost-view')];
  const picks = [id('descent-board'), id('descent-skis')];
  const overview = [id('board-kit'), id('ski-kit')];
  const local = location.origin !== 'null';
  function sendSport() {
    if (comparing || !local) return;
    player.contentWindow?.postMessage({type:'slopetape-sport', sport:skiing ? 'alpine_ski' : 'snowboard'}, location.origin);
  }
  function display() {
    const info = comparing ? compare : skiing ? skis : board;
    player.title = info.title;
    id('provenance').textContent = info.label;
    id('guide').textContent = info.guide;
    id('descent-sport').hidden = comparing || !local;
    picks.forEach((b, i) => b.setAttribute('aria-pressed', String(skiing === Boolean(i))));
    tabs.forEach((b, i) => b.setAttribute('aria-pressed', String(comparing === Boolean(i))));
  }
  function open(ghost) {
    if (comparing === ghost) return;
    comparing = ghost;
    display();
    player.src = ghost ? 'mountain/compare.html?v=downhill1' : 'mountain/run.html?v=downhill1';
  }
  tabs.forEach((b, i) => b.addEventListener('click', () => open(Boolean(i))));
  // Reuse the overview’s sport selection and boot labels. A change
  // inside the descent does not navigate the iframe or reset its clock.
  picks.forEach((b, i) => b.addEventListener('click', () => overview[i].click()));
  if (local) overview.forEach((b, i) => b.addEventListener('click', () => {
    skiing = Boolean(i);
    if (comparing) return open(false);
    display();
    sendSport();
  }));
  player.addEventListener('load', sendSport);
  display();
  if (new URLSearchParams(location.search).get('sport') === 'skis') overview[1].click();
  document.querySelectorAll('a[href="#mountain"], [data-ski-target="mountain"]').forEach(link => {
    link.addEventListener('click', () => {
      if (link.hash === '#mountain') open(link.dataset.replay === 'ghost-view');
    });
  });
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) player.contentDocument?.querySelector('#play[aria-label="Pause"]')?.click();
  }).observe(player);
})();
