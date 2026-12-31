(() => {
  const id = name => document.getElementById(name);
  const player = id('player');
  const buttons = [id('mount-view'), id('ghost-view')];
  buttons.forEach((button,index) => {
    button.onclick = () => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      buttons.forEach(b => b.setAttribute('aria-pressed', b === button));
      player.title = index ? '3D ghost comparison of real turns 53 and 55' : '3D Mountain Replay on the Sutten descent';
      player.src = index ? 'mountain/compare.html' : 'mountain/run.html';
      id('provenance').textContent = index ? 'Recorded turns · Illustrative slope' : 'Spitzingsee · Real terrain · Simulated ride';
      id('guide').textContent = index ? 'Select Peak 53 or Peak 55 to see where the front boot rotated fastest. The coloured traces show rotation speed.' : 'Press Play, then choose Follow to ride with the snowboarder. Drag to rotate or pinch to zoom.';
    };
  });
  document.querySelectorAll('a[href="#mountain"], [data-ski-target="mountain"]').forEach(link => {
    link.addEventListener('click', () => {
      if (link.hash !== '#mountain') return;
      id(link.dataset.replay === 'ghost-view' ? 'ghost-view' : 'mount-view').click();
    });
  });
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) player.contentDocument?.querySelector('#play[aria-label="Pause"]')?.click();
  }).observe(player);
})();
