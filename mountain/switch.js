(() => {
  const id = name => document.getElementById(name);
  const player = id('player');
  const buttons = [id('mount-view'), id('ghost-view')];
  buttons.forEach((button,index) => {
    button.onclick = () => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      buttons.forEach(b => b.setAttribute('aria-pressed', b === button));
      player.title = index ? 'Turns 53 and 55 with simulated rear foot' : '3D Mountain Replay on the Sutten descent';
      player.src = index ? 'mountain/compare.html?v=heading1' : 'mountain/run.html';
      id('provenance').textContent = index ? 'GPS + front watch · Simulated rear · Estimated lean' : 'Spitzingsee · Real terrain · Simulated ride';
      id('guide').textContent = index ? 'Choose a peak, then press Play. Drag to rotate in Follow or choose Overlay to see both turns. Teal suggests heel and pink suggests toe. Compare the white GPS line with the amber front boot line. Both start aligned. A widening gap can suggest a skid. A steady gap can also hide a slide.' : 'Press Play, then choose Follow to ride with the snowboarder. Drag to rotate or pinch to zoom.';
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
