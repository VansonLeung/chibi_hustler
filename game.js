'use strict';
const $ = (id) => document.getElementById(id);
const read = (key) => {
  try {
    return localStorage.getItem('chibi-' + key);
  } catch {
    return null;
  }
};
const save = (key, value) => {
  try {
    localStorage.setItem('chibi-' + key, value);
  } catch {}
};
const trackNames = [rockMusic.title.name, ...titleMusic.names];
let best = Number(read('best')) || 0,
  muted = read('mute') === 'true',
  trackIndex = trackNames.indexOf(read('track'));
if (trackIndex < 0) trackIndex = 0;
let audio,
  battle = null,
  mode = 'home',
  previousTime = 0,
  accumulator = 0;
const buttons = new Map();
const notes = {
  warn: [260, 880, 0.9, 'sawtooth'],
  jump: [380, 700, 0.13, 'sine'],
  dash: [850, 58, 0.17, 'triangle'],
  hit: [145, 42, 0.11, 'square'],
  hurt: [221, 55, 0.23, 'sawtooth'],
  slam: [99, 21, 0.22, 'square'],
  pickup: [620, 1290, 0.14, 'triangle'],
  star: [1050, 120, 0.19, 'sine'],
  swish: [280, 74, 0.12, 'triangle'],
  disc: [710, 1620, 0.16, 'sine'],
  wind: [510, 162, 0.28, 'triangle'],
  bell: [1620, 1300, 0.45, 'sine'],
  beat: [360, 72, 0.17, 'triangle'],
  mallet: [182, 34, 0.23, 'square'],
  ray: [1800, 150, 0.27, 'sawtooth'],
  click: [566, 856, 0.09, 'sine'],
};
function unlock(gesture = true) {
  if (muted) return;
  try {
    if (!audio) {
      audio = new AudioContext();
      audio.onstatechange = syncMusic;
    }
    if (gesture && audio.state !== 'running') audio.resume().catch(() => {});
  } catch {}
}
function music() {
  const ctx = !document.hidden && !muted && audio?.state === 'running' ? audio : null;
  const menu = !battle && trackIndex > 0;
  titleMusic.update(menu ? ctx : null, trackIndex - 1);
  const song = battle ? (battle.finish ? null : rockMusic.stage(battle)) : menu ? null : rockMusic.title;
  rockMusic.update(!battle || mode === 'playing' ? ctx : null, song, battle?.fever);
  return !!ctx && !battle;
}
function syncMusic() {
  const enabled = music();
  const button = $('track');
  button.classList.toggle('audible', enabled);
  button.querySelector('span').textContent = enabled ? trackNames[trackIndex] : 'Play music';
  button.title = enabled
    ? 'Next track · ' + trackNames[(trackIndex + 1) % trackNames.length]
    : 'Play title music';
  button.setAttribute('aria-label', button.title);
}
// A browser may suspend a new audio context until a real user gesture.
// Let the track button handle its own activation so the first tap can't skip.
function wakeMusic(e) {
  if (!battle && !e.target.closest?.('#track, #sound') && audio?.state !== 'running') unlock();
}
window.addEventListener('click', wakeMusic, true);
window.addEventListener('keydown', wakeMusic, true);
$('track').onclick = () => {
  if ($('track').classList.contains('audible')) {
    trackIndex = (trackIndex + 1) % trackNames.length;
    save('track', trackNames[trackIndex]);
  } else if (muted) {
    muted = false;
    save('mute', false);
    soundIcon();
  }
  unlock();
  syncMusic();
  $('track').blur();
};
function tone(
  start,
  end,
  len,
  type = 'triangle',
  delay = 0,
  volume = type === 'square' ? 0.063 : 0.135,
) {
  if (!audio || muted) return;
  const osc = audio.createOscillator(),
    g = audio.createGain(),
    time = audio.currentTime + delay;
  osc.type = type;
  osc.frequency.setValueAtTime(start, time);
  osc.frequency.exponentialRampToValueAtTime(end, time + len);
  g.gain.setValueAtTime(0.001, time);
  g.gain.linearRampToValueAtTime(volume, time + 0.008);
  g.gain.exponentialRampToValueAtTime(0.001, time + len);
  osc.connect(g).connect(audio.destination);
  osc.start(time);
  osc.stop(time + len);
}
function sound(name) {
  if (notes[name]) tone(...notes[name]);
  else
    (
      ({
        wave: [392, 523, 659, 784],
        perfect: [880, 1318, 1760],
        fever: [660, 784, 880, 1046, 1318],
        clear: [523, 659, 784, 1046],
        won: [523, 659, 784, 1046, 784, 1046, 1318],
        lost: [440, 392, 330, 262, 196],
      })[name] || []
    ).forEach((hz, i) => tone(hz, hz, 0.29, 'triangle', i * 0.11));
}
function icon(btn, id, label) {
  $(btn)
    .querySelector('use')
    .setAttribute('href', '#' + id);
  $(btn).setAttribute('aria-label', label);
  $(btn).title = label;
}
function soundIcon() {
  icon('sound', muted ? 'silent' : 'speaker', muted ? 'Enable sound' : 'Mute sound');
}
soundIcon();
let titlePaused = read('titlePaused') === 'true';
function titleMotionIcon() {
  titleScene.setPaused(titlePaused);
  icon(
    'titleMotion',
    titlePaused ? 'play' : 'pauseIcon',
    titlePaused ? 'Play title animation' : 'Pause title animation',
  );
}
titleMotionIcon();
$('titleMotion').onclick = () => {
  titlePaused = !titlePaused;
  save('titlePaused', titlePaused);
  titleMotionIcon();
  $('titleMotion').blur();
};
$('sound').onclick = () => {
  muted = !muted;
  save('mute', muted);
  soundIcon();
  unlock();
  syncMusic();
  sound('click');
  $('sound').blur();
};
if (!document.fullscreenEnabled) $('fullscreen').hidden = true;
$('fullscreen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $('fullscreen').hidden = true;
  }
  $('fullscreen').blur();
};
document.addEventListener('fullscreenchange', () => {
  if (document.fullscreenElement) icon('fullscreen', 'shrink', 'Exit fullscreen');
  else icon('fullscreen', 'expand', 'Enter fullscreen');
});
// Some mobile browsers can magnify the page even with a locked viewport.
// Keep the entire fight and its controls inside the visible portion.
function fitZoomedGame() {
  const view = window.visualViewport;
  const game = $('game');
  if (battle && touchUI.matches && view?.scale > 1.01) {
    const x = view.width / game.clientWidth;
    const y = view.height / game.clientHeight;
    game.style.transform = `translate(${view.pageLeft}px, ${view.pageTop}px) scale(${x}, ${y})`;
  } else {
    game.style.transform = '';
  }
}
window.visualViewport?.addEventListener('resize', fitZoomedGame);
window.visualViewport?.addEventListener('scroll', fitZoomedGame);
function resize() {
  // Measure the HUD and the controls in the same unscaled space as the canvas.
  $('game').style.transform = '';
  if (!battle || touchUI.matches) {
    canvas.style.width = canvas.style.height = '';
    if (mode === 'playing') {
      const style = getComputedStyle($('game'));
      arenaView = mobileView(
        canvas.clientWidth,
        canvas.clientHeight,
        $('moves').getBoundingClientRect().top,
        $('tools').getBoundingClientRect(),
        parseFloat(style.getPropertyValue('--safe-left')) || 0,
        parseFloat(style.getPropertyValue('--safe-top')) || 0,
      );
    }
    fitZoomedGame();
    return;
  }
  arenaView = null;
  const w = innerWidth,
    h = innerHeight;
  canvas.style.width = Math.min(w, h * 2.15) + 'px';
  canvas.style.height = Math.min(h, w * 0.75) + 'px';
}
addEventListener('resize', resize);
touchUI.addEventListener('change', resize);
function change(next) {
  mode = next;
  battle?.clear();
  buttons.clear();
  for (const button of touchButtons) button.classList.remove('pressed');
  accumulator = 0;
  $('game').className = battle ? (mode === 'playing' ? 'playing' : 'stopped') : 'home';
  $('shade').hidden = ['playing', 'home'].includes(mode);
  $('menu').inert = mode !== 'home';
  $('track').inert = mode !== 'home';
  $('tools').hidden = !$('shade').hidden;
  $('pause').hidden = mode !== 'playing';
  $('best').textContent = formatScore(best);
  syncMusic();
  document.activeElement?.blur();
  resize();
}
function start(checkpoint = null) {
  unlock();
  if (!battle) titleScene.enterArena();
  rockMusic.update(null, null);
  battle = new Battle(sound, checkpoint);
  change('playing');
}
function home() {
  if (battle) titleScene.reset();
  battle = null;
  unlock(false);
  change('home');
}
function modal(next, title, body, choices, close) {
  change(next);
  $('heading').textContent = title;
  $('details').innerHTML = body;
  $('close').hidden = !close;
  $('close').onclick = close;
  $('actions').replaceChildren();
  choices.forEach(([text, action], i) => {
    const btn = document.createElement('button');
    btn.className = ['big primary', 'big', 'plain'][i];
    const span = document.createElement('span');
    span.textContent = text;
    btn.append(span);
    btn.onclick = () => {
      sound('click');
      action();
    };
    $('actions').append(btn);
  });
  $('actions').firstChild.focus({ preventScroll: true });
}
function guide() {
  unlock();
  sound('click');
  const back = battle ? pause : home;
  const keys = touchUI.matches
    ? ['◀ ▶', 'Leap', 'Light', 'Heavy', 'Dash', 'Gear']
    : ['A D', 'Space', 'J', 'K', 'L', 'E'];
  const actions = [
    touchUI.matches ? 'Hold and slide to turn' : 'Move left or right',
    'Jump over danger',
    'Chain quick hits',
    'Heavy attack',
    'Dodge through attacks',
    'Pick up or throw',
  ];
  const controls = keys
    .map((key, i) => '<dt><kbd>' + key + '</kbd></dt><dd>' + actions[i] + '</dd>')
    .join('');
  modal(
    'guide',
    'How to play',
    '<p>Beat <strong>' +
      waves.length +
      ' waves</strong> across ' +
      chapters.length +
      ' arenas. A gold <strong>!</strong> means an attack is about to launch.</p><dl>' +
      controls +
      '</dl>' +
      '<p>Bosses and rivals showing <strong>!</strong> always resist stagger. A gold shield means the hit still dealt damage.</p>',
    [
      [battle ? 'Back' : 'Start game', battle ? back : start],
      ['Combo list', comboGuide],
      ['Meet the rivals', rivalGuide],
    ],
    back,
  );
}
function rivalGuide() {
  const advice = {
    hop: 'Move out of the pink ring or jump as she lands.',
    beat: 'Leap over both blue beats. A single dash can leave you in the path of the second.',
    mend: 'Follow the gold link. She has two heals for wounded allies. Bosses can’t receive them.',
    hex: 'Leave the green column before the star falls. Jumping alone won’t save you.',
  };
  const cards = Object.entries(rivals).map(
    ([kind, role]) =>
      '<div><img alt="" src="' +
      heads[kind].src +
      '"><p><strong>' +
      role.name +
      '</strong>' +
      advice[role.special] +
      '</p></div>',
  );
  modal(
    'guide',
    'New rivals',
    '<div class="rivals">' + cards.join('') + '</div>',
    [
      ['Elites', eliteGuide],
      ['Back', guide],
    ],
    guide,
  );
}
function eliteGuide() {
  const advice = {
    blaze: 'Jump over the orange trail as it ignites.',
    blink: 'A rival warps to the purple portal and strikes on both sides. Leave the marked zone.',
    storm: 'Step between the two blue columns. They can hit you in midair.',
  };
  const cards = eliteTypes.map((type) => {
    const color = specials[type].color;
    return (
      '<div><span aria-hidden="true" style="color:' +
      color +
      '">♛</span><p><strong style="color:' +
      color +
      '">' +
      type.toUpperCase() +
      '</strong>' +
      advice[type] +
      '</p></div>'
    );
  });
  modal(
    'guide',
    'Elites',
    '<p>From wave 3, crowned rivals have <strong>30% more HP</strong> and an extra move. Each is worth <strong>+500 points</strong>.</p><div class="rivals">' +
      cards.join('') +
      '</div>',
    [
      ['Rivals', rivalGuide],
      ['Back', guide],
    ],
    guide,
  );
}
function comboGuide() {
  const inputs = touchUI.matches
    ? { J: 'Light', K: 'Heavy', L: 'Dash', W: 'Leap' }
    : { J: 'J', K: 'K', L: 'L', W: 'Space' };
  const rows = [
    ['JJJJ', 'spin'],
    ['JK', 'sweep'],
    ['JJK', 'rising'],
    ['JJKJ', 'pounce'],
    ['JJJK', 'crush'],
    ['KJ', 'vault'],
    ['WJ', 'air'],
    ['WK', 'dive'],
    ['LJ', 'blitz'],
    ['LK', 'flare'],
  ];
  const chains = [
    ['KK', 'meteor'],
    ['KJK', 'heel'],
    ['JKJ', 'slide'],
    ['JKJK', 'rocket'],
    ['JKK', 'tremor'],
    ['LJK', 'aftershock'],
    ['WJJ', 'wheel'],
    ['JJKJK', 'starfall'],
  ];
  const keys = (sequence) => Array.from(sequence, (key) => '<kbd>' + inputs[key] + '</kbd>').join(' ');
  const list = (entries) =>
    entries
      .map(([sequence, move]) => '<dt>' + keys(sequence) + '</dt><dd>' + moves[move].name + '</dd>')
      .join('');
  const gearRows = loadouts
    .slice(1)
    .map(
      ({ name, heavy, quick, combo }) =>
        '<tr><th scope="row">' +
        name +
        '</th><td>' +
        moves[heavy].name +
        '</td><td>' +
        moves[quick].name +
        '</td><td>' +
        moves[combo].name +
        '</td></tr>',
    )
    .join('');
  modal(
    'guide',
    'Combo list',
    '<div class="move-tabs"><button id="pawsTab">Paws</button><button id="chainsTab">Chains</button><button id="gearTab">Gear</button></div>' +
      '<div id="pawList"><dl class="moves">' +
      list(rows) +
      '</dl></div>' +
      '<div id="chainList"><dl class="moves">' +
      list(chains) +
      '</dl><p>Use empty paws. Tap the next input as the previous move finishes.</p></div>' +
      '<div id="gearList"><table><thead><tr><th>Gear</th><th>' +
      keys('K') +
      '</th><th>' +
      (touchUI.matches ? 'Light + Heavy' : keys('JK')) +
      '</th><th>' +
      (touchUI.matches ? '2 Lights + Heavy' : keys('JJK')) +
      '</th></tr></thead><tbody>' +
      gearRows +
      '</tbody></table><p>Light costs one charge and heavy costs two.</p></div>' +
      '<p>Dash through a hit for <strong>Mirage Counter</strong>. Dash just before impact for a <strong>Perfect Dodge</strong> that slows time and strikes twice.</p>',
    [['Back', guide]],
    guide,
  );
  const tabs = { paws: 'pawList', chains: 'chainList', gear: 'gearList' };
  function show(active) {
    for (const [key, id] of Object.entries(tabs)) {
      $(id).hidden = key !== active;
      $(key + 'Tab').setAttribute('aria-pressed', key === active);
    }
  }
  for (const key of Object.keys(tabs)) $(key + 'Tab').onclick = () => show(key);
  show(battle?.hero.weapon ? 'gear' : 'paws');
}
function resume() {
  change('playing');
  unlock();
}
function pause() {
  modal(
    'paused',
    'Paused',
    '<p>' +
      battle.stage.name +
      ' &nbsp; • &nbsp; Wave ' +
      battle.wave +
      '/' +
      waves.length +
      '<br>' +
      formatScore(battle.score) +
      ' points<br><strong>♫ ' +
      rockMusic.stage(battle).name +
      '</strong></p>',
    [
      ['Resume', resume],
      ['How to play', guide],
      ['Main menu', home],
    ],
    resume,
  );
}
function results() {
  const b = battle,
    record = b.score > best;
  if (record) {
    best = b.score;
    save('best', best);
  }
  sound(b.result);
  modal(
    'results',
    b.result === 'won' ? 'Victory!' : 'Game over',
    '<p>' +
      (record ? 'NEW BEST!' : 'SCORE') +
      '<br><strong style="font:2.5em Lilita">' +
      formatScore(b.score) +
      '</strong></p>' +
      '<p>Wave ' +
      b.wave +
      '/' +
      waves.length +
      ' &nbsp; • &nbsp; ' +
      b.kos +
      ' KOs &nbsp; • &nbsp; ' +
      b.maxCombo +
      ' top combo</p>',
    [
      ...(b.result === 'lost' && b.chapter > 0
        ? [['Retry wave ' + b.checkpoint.wave, () => start(b.checkpoint)]]
        : []),
      [b.result === 'lost' && b.chapter > 0 ? 'Restart run' : 'Play again', start],
      ['Main menu', home],
    ],
  );
}
$('start').onclick = () => start();
$('guide').onclick = guide;
$('pause').onclick = pause;
const bindings = {
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  Space: 'jump',
  KeyW: 'jump',
  ArrowUp: 'jump',
  KeyJ: 'light',
  KeyK: 'heavy',
  KeyL: 'dash',
  ShiftLeft: 'dash',
  ShiftRight: 'dash',
  KeyE: 'gear',
};
const touchButtons = document.querySelectorAll('#touch [data-key]');
const steer = $('steer');
// Pointer events already handle each combat input. Cancel the browser's
// native taps separately while leaving click-based toolbar buttons alone.
function preventGameZoom(e) {
  if (mode === 'playing' && e.cancelable && !$('tools').contains(e.target)) e.preventDefault();
}
for (const event of ['touchstart', 'touchend', 'gesturestart', 'dblclick']) {
  $('game').addEventListener(event, preventGameZoom, { passive: false });
}
function isDirection(key) {
  return key === 'left' || key === 'right';
}
function updateControls(key) {
  if (isDirection(key)) {
    // The most recent steering finger wins until lifted. Keep keyboard-only inputs independent.
    let steering;
    for (const [id, held] of buttons) {
      if (typeof id === 'number' && isDirection(held)) steering = held;
    }
    for (const dir of ['left', 'right']) {
      if (steering ? steering === dir : [...buttons.values()].includes(dir)) battle.press(dir);
      else battle.held.delete(dir);
    }
  }
  for (const button of touchButtons)
    button.classList.toggle('pressed', battle.held.has(button.dataset.key));
}
function press(id, key) {
  if (mode !== 'playing' || battle.finish || buttons.get(id) === key) return;
  buttons.delete(id);
  buttons.set(id, key);
  if (!isDirection(key)) battle.press(key);
  updateControls(key);
}
function release(id) {
  const key = buttons.get(id);
  if (!key) return;
  buttons.delete(id);
  if (![...buttons.values()].includes(key)) battle.held.delete(key);
  updateControls(key);
}
addEventListener('keydown', (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey || e.repeat) return;
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (mode === 'playing') pause();
    else if (mode === 'paused') resume();
    else if (mode === 'guide') $('close').click();
  } else if (
    mode === 'home' &&
    ['Enter', 'Space'].includes(e.code) &&
    document.activeElement === document.body
  ) {
    e.preventDefault();
    start();
  } else if (mode === 'playing' && bindings[e.code]) {
    e.preventDefault();
    press(e.code, bindings[e.code]);
  }
});
addEventListener('keyup', (e) => release(e.code));
for (const button of touchButtons) {
  button.onpointerdown = (e) => {
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    press(e.pointerId, button.dataset.key);
  };
  button.onlostpointercapture =
    button.onpointercancel =
    button.onpointerup =
      (e) => release(e.pointerId);
}
steer.onpointermove = (e) => {
  const key = buttons.get(e.pointerId);
  if (!isDirection(key)) return;
  const pad = steer.getBoundingClientRect();
  // A little hysteresis prevents jitter when resting near the seam.
  const offset = e.clientX - (pad.left + pad.width / 2);
  if (Math.abs(offset) > 3) press(e.pointerId, offset < 0 ? 'left' : 'right');
};
$('touch').oncontextmenu = (e) => e.preventDefault();
function autoPause() {
  if (mode === 'playing') pause();
}
window.addEventListener('blur', autoPause);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) autoPause();
  syncMusic();
});
const step = 1 / 120;
function loop(ms) {
  const dt = Math.min(0.075, (ms - previousTime) / 1000);
  previousTime = ms;
  if (mode === 'playing') {
    accumulator += dt;
    while (accumulator >= step && !battle.result) {
      battle.tick(step);
      accumulator -= step;
    }
    if (battle.result) results();
  }
  if (!battle || mode === 'playing') music();
  if (!battle) titleScene.frame(ms / 1000);
  else if (mode === 'playing') draw(battle, ms / 1000);
  requestAnimationFrame(loop);
}
home();
requestAnimationFrame(loop);
