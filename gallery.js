(() => {
  const section = document.querySelector('#apps');
  const views = {
    timing: ['Did my front foot move first?', 'Imagine the turn felt effortless. Here the front boot reached its fastest roll 0.06 seconds before the rear. Either foot could have started first. Check how both movements began, then look for the same sequence in another smooth turn.', 'Two boot peaks on one turn timeline, 60 milliseconds apart'],
    edge: ['Why did my heel edge slip?', 'Find a heel turn that held and one where the tail washed out. Here the fastest roll came at almost the same point in both. Timing alone can’t explain a slip. Were you going faster, or did the slope get steeper? Try Board angle to see how to practise the tilt at a standstill.', 'Selected heel turn between two toe turns with an action to estimate board angle'],
    angle: ['What does 20° of tilt feel like?', 'With the board stationary, calibrate it flat. Tip it onto an edge, come back to flat and try to find the same angle again by feel. This example estimates 20° towards the toes. Full-run angles are still in development.', 'A stationary exercise showing the estimated board at 20 degrees toward the toes relative to flat'],
    grip: ['Was I carving or skidding?', 'In 3D replay, compare the front boot with the direction of travel. Turn 53 shows a larger change in the gap than 55. Did you intend to steer across the line there? A changing gap can suggest a slide. A small gap alone cannot prove a carve.', 'Start and end GPS fixes with a prompt to note how the exit felt'],
    catch: ['Did my boots roll in opposite directions?', 'In this example both boots rolled the same way. On your run, look just before the jolt and compare it with a clean pass. A sudden movement afterwards could be your recovery.', 'Front and rear boot roll in three parts of a turn, with the previous turn and a 0.20 second gap below'],
    rhythm: ['Why did that turn feel rushed?', 'All seven turns in this example lasted 1.80 seconds. If one still felt rushed, switch to Timing. Did you leave most of the movement until the end?', 'Seven equal turn lengths with heel turn two selected and a line showing the median of the other six']
  };
  const chooser = [...section.querySelectorAll('[data-view]')];
  const modal = section.querySelector('dialog');
  const stage = section.querySelector('.captures');
  function select(key) {
    const [title, caption, context] = views[key];
    section.querySelector('h3').textContent = title;
    section.querySelector('#caption').textContent = caption;
    const related = {
      timing: ['#demo','Compare two recorded turns'], edge: ['#gear','Check your binding setup'],
      angle: ['#gear','Check your binding setup'], grip: ['#mountain','Compare boot and GPS in 3D'],
      catch: ['#catch','See what could happen at the tail'], rhythm: ['#rhythm','Compare the timing']
    };
    const link = section.querySelector('#compareLink');
    [link.hash, link.textContent] = related[key];
    link.dataset.replay = key === 'grip' ? 'ghost-view' : 'mount-view';
    chooser.forEach(b => b.setAttribute('aria-pressed',String(b.dataset.view===key)));
    const image = new Image();
    image.alt = context + '. Simulated example in SlopeTape for Linux.';
    image.src = 'screens/review-' + key + '.png';
    image.loading = 'lazy';
    const button = document.createElement('button');
    button.setAttribute('aria-label', 'Enlarge ' + image.alt);
    button.append(image, 'Linux · Simulated example · Enlarge');
    button.onclick = () => {
      const full = modal.querySelector('img');
      full.src = image.src;
      full.alt = image.alt;
      modal.querySelector('a').href = image.src;
      modal.showModal();
      modal.scrollTop = 0;
    };
    stage.replaceChildren(button);
  }
  chooser.forEach(button => button.onclick = () => select(button.dataset.view));
  document.querySelectorAll('[data-topic]').forEach(link => link.addEventListener('click', () => {
    if (link.hash === '#' + link.dataset.topic || link.hash === '#apps') select(link.dataset.topic);
  }));
  modal.querySelector('button').onclick = () => modal.close();
  function linkedQuestion() {
    const key = location.hash.slice(1);
    if (['timing','angle','grip','edge'].includes(key)) select(key);
    if (['ski-timing','how','protected','cues'].includes(key)) document.getElementById(key).open = true;
  }
  section.hidden = false;
  select('timing');
  linkedQuestion();
  window.addEventListener('hashchange', linkedQuestion);

  // Show a few real questions immediately while keeping the replay within reach on phones.
  const small = window.matchMedia('(max-width: 850px)');
  function layout() {
    document.querySelectorAll('.topics details').forEach((group, i) => { group.open = !small.matches || i === 1; });
  }
  layout();
  small.addEventListener('change', layout);

  const title = document.getElementById('gear-title');
  const lead = title.nextElementSibling;
  const gear = {
    'swap-bindings': [title.textContent, lead.textContent],
    'swap-board': ['Would I turn sooner on a different board?', 'You’ve borrowed a board for the morning. On the steep section you seem to have more room to finish each turn. Do you still have that space when you get back on yours?'],
    'swap-boots': ['Did my new boots change my turns?', 'Your heels feel snug in the new boots. Do your heel turns still feel rushed by the end of the run?'],
    'swap-skis': ['What if I tried different skis?', 'On the demo pair, your left turns finally feel as easy as your rights. Would you still feel that difference on your usual skis?']
  };
  function showGear(input) {
    [title.textContent, lead.textContent] = gear[input.id];
    document.querySelector('.stance-plan').hidden = input.id === 'swap-skis';
  }
  document.querySelectorAll('input[name="swap"]').forEach(input => {
    input.addEventListener('change', () => showGear(input));
    if (input.checked) showGear(input);
  });

  // Keep the recorded snowboard examples labelled as such in either sport.
  let skiing = false;
  const questions = [...document.querySelectorAll('[data-ski-target]')].map(link =>
    ({link, boardTarget: link.hash, boardLabel: link.textContent}));
  function chooseGear() {
    const input = document.getElementById(skiing ? 'swap-skis' : 'swap-bindings');
    input.checked = true;
    showGear(input);
  }
  function sport(ski) {
    skiing = ski;
    for (const {link, boardTarget, boardLabel} of questions) {
      link.hash = ski ? '#' + link.dataset.skiTarget : boardTarget;
      link.textContent = ski ? link.dataset.skiLabel : boardLabel;
    }
    chooseGear();
  }
  document.getElementById('ski-kit').addEventListener('click', () => sport(true));
  document.getElementById('board-kit').addEventListener('click', () => sport(false));
  document.querySelector('.topics a[href="#gear"]').addEventListener('click', chooseGear);
  document.querySelector('[data-ski-target="ski-timing"]').addEventListener('click', () => {
    if (skiing) document.getElementById('ski-timing').open = true;
  });
  document.addEventListener('DOMContentLoaded', () => {
    if (location.hash === '#ski-timing') document.getElementById('ski-kit').click();
  });
})();
