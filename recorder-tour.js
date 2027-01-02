// The same Wear OS screen tour appears beside both public demos. Keep a
// working link to the original capture when JavaScript or dialog is unavailable.
(() => {
  const section = document.getElementById('watches');
  const menu = section.querySelector('.watch-screens');
  const image = section.querySelector('.watch-case img');
  const title = section.querySelector('.watch-step h3');
  const copy = section.querySelector('.watch-step p');
  const related = section.querySelector('.watch-guide > a');
  const zoom = section.querySelectorAll('figure a');
  const examples = section.dataset.examples;
  const screens = [
    {
      file: 'ready', label: 'Start', alt: image.alt, title: title.textContent,
      copy: copy.textContent, link: related.hash, action: related.textContent
    },
    {
      file: 'position', label: 'Mount', alt: 'Settings with Position set to Board · Front and Screen facing forward',
      title: 'Which way does the screen face?',
      copy: 'In Settings, choose Position for your sport and boot. Under Screen, choose the direction the watch faces. A watch facing out on your left leg points the opposite way to one on your right. Try switching legs in the example.',
      link: '#walking-calibration', action: 'Switch legs in walking calibration'
    },
    {
      file: 'gps', label: 'GPS', alt: 'Record GPS switched off above Transfer recordings',
      title: 'Want to see your line?',
      copy: 'Turn on Record GPS to save your route on the watch. It uses extra battery. You can also add a timed GPX track later. In the example, pick a run to see where you spent the most time on the mountain.',
      link: '#run-breakdown', action: 'Explore time in heatmap zones'
    },
    {
      file: 'protected', label: 'Lock', alt: 'Protected mode with REC, the elapsed time and Hold 2s to unlock',
      title: 'Check the timer under your cuff',
      copy: 'Tap Record on each watch. Look for REC and a moving timer. Protected mode ignores accidental taps. To reach the controls, hold for two seconds until you see Release, lift your finger, then tap to unlock within ten seconds.',
      link: examples + '#protected', action: 'See how Protected mode works'
    },
    {
      file: 'sync', label: 'Sync', alt: 'Recording controls with Sync watches below Pause',
      title: 'Line up two clocks',
      copy: 'To see which boot moved first, the app needs a shared timeline. In the experimental Bluetooth build, choose Sync watches on both devices and confirm the pairing codes. Each watch starts and saves its own recording.',
      link: '#boot-setup', action: 'Try the clock check with two watches'
    },
    {
      file: 'recording', label: 'Save', alt: 'Unlocked recorder with the running timer, Protect now, Save and Pause',
      title: 'Keep the run for review',
      copy: 'Unlocking keeps the recorder running. Choose Pause for a break or Save to finish on each watch. Open the saved ZIP files in the web app. Check the boot labels and timing before comparing your turns.',
      link: examples + '#web-app', action: 'See the review on a phone'
    }
  ];
  const buttons = screens.map((screen, index) => {
    const button = document.createElement('button');
    const thumb = new Image(450, 450);
    thumb.loading = 'lazy';
    thumb.alt = '';
    thumb.src = 'screens/wear-' + screen.file + '.png';
    button.type = 'button';
    button.setAttribute('aria-label', screen.label + ' · ' + screen.title);
    button.setAttribute('aria-pressed', String(index === 0));
    button.append(thumb, screen.label);
    button.addEventListener('click', () => {
      buttons.forEach(other => other.setAttribute('aria-pressed', String(button === other)));
      image.src = thumb.src;
      image.alt = screen.alt;
      zoom.forEach(link => link.href = image.src);
      title.textContent = screen.title;
      copy.textContent = screen.copy;
      related.href = screen.link;
      related.textContent = screen.action;
    });
    button.addEventListener('keydown', event => {
      const offset = {ArrowLeft: -1, ArrowRight: 1}[event.key];
      if (!offset) return;
      event.preventDefault();
      const next = buttons[(index + offset + buttons.length) % buttons.length];
      next.focus();
      next.click();
    });
    menu.append(button);
    return button;
  });
  menu.hidden = false;

  if (typeof HTMLDialogElement === 'undefined') return;
  const full = document.createElement('dialog');
  full.className = 'watch-full';
  full.setAttribute('aria-label', 'Enlarged recorder screenshot');
  const bar = document.createElement('div');
  const label = document.createElement('strong');
  const close = document.createElement('button');
  const large = new Image();
  close.type = 'button';
  close.textContent = 'Close';
  close.addEventListener('click', () => full.close());
  bar.append(label, close);
  full.append(bar, large);
  section.append(full);
  zoom.forEach(link => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    label.textContent = title.textContent;
    large.alt = image.alt;
    large.src = image.src;
    full.showModal();
  }));
})();
