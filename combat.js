'use strict';
const WIDTH = 1440,
  HEIGHT = 810,
  FLOOR = 622;
const clamp = (x, low, high) => Math.min(high, Math.max(low, x));
// The index is the pickup kind, shared by combat, artwork and the move list.
const loadouts = [
  { name: 'Paws' },
  { name: 'Katana', uses: 12, light: 'cut', heavy: 'orbit', quick: 'crescent', combo: 'petals' },
  { name: 'Star blaster', uses: 8, light: 'shot', heavy: 'nova', quick: 'relay', combo: 'laser' },
  { name: 'Candy Maul', uses: 10, light: 'bonk', heavy: 'quake', quick: 'pop', combo: 'candy' },
  { name: 'Moon Disc', uses: 10, light: 'disc', heavy: 'twins', quick: 'fullMoon', combo: 'halo' },
  { name: 'Storm Fan', uses: 12, light: 'gust', heavy: 'cyclone', quick: 'crosswind', combo: 'tempest' },
  { name: 'Prism Bell', uses: 8, light: 'chime', heavy: 'echo', quick: 'chorus', combo: 'prism' },
];
const gearNames = loadouts.map((gear) => gear.name);
const staggerResistChance = 0.25;
const dashDuration = 0.145,
  perfectWindow = 0.08,
  perfectDuration = 0.48;
const windingUp = (attack) =>
  attack && (!attack.impact || (attack.special === 'beat' && !attack.follow));
const chapters = [
  { name: 'Sunset Rooftop', boss: 'Kuro', kind: 3, hp: 330, color: '#ff479f', moves: ['shock'] },
  { name: 'Neon Pier', boss: 'Echo', kind: 2, hp: 420, color: '#50f3ff', moves: ['rain', 'pulse'] },
  {
    name: 'Foxfire Shrine',
    boss: 'Kohaku',
    kind: 1,
    hp: 515,
    color: '#ff9630',
    moves: ['rush', 'rain', 'rush'],
  },
  {
    name: 'Sky Palace',
    boss: 'Selene',
    kind: 3,
    hp: 660,
    color: '#ffdc65',
    moves: ['eclipse', 'pulse', 'shock', 'rush'],
  },
];
const chapterSize = 5;
const specials = {
  shock: { wind: 0.95, cue: 'LEAP!', color: '#ff336d' },
  rain: { wind: 1.08, cue: 'MOVE!', color: '#53e8ff' },
  pulse: { wind: 0.8, cue: 'LEAP!', color: '#ca74ff' },
  rush: { wind: 0.86, cue: 'DODGE!', color: '#ff8333' },
  eclipse: { wind: 1.18, cue: 'FIND THE GAP!', color: '#ffcc43' },
  hop: { wind: 0.79, color: '#ff6688' },
  beat: { wind: 0.68, color: '#39efff' },
  mend: { wind: 0.86, color: '#ffcf36' },
  hex: { wind: 1.02, color: '#74ffbc' },
  blaze: { wind: 0.82, color: '#ff8037' },
  blink: { wind: 0.78, color: '#dc88ff' },
  storm: { wind: 1.05, color: '#55ddff' },
};
const eliteTypes = ['blaze', 'blink', 'storm'];
const rivals = {
  4: { name: 'Pippa', hp: 44, speed: 190, range: 405, special: 'hop', wait: 2.5 },
  5: { name: 'Ripple', hp: 46, speed: 158, range: 545, special: 'beat', wait: 2.95 },
  6: { name: 'Honey', hp: 40, speed: 184, range: 630, special: 'mend', wait: 3.2 },
  7: { name: 'Wisp', hp: 47, speed: 141, range: 595, special: 'hex', wait: 2.72 },
};
const waves = [
  [1, 4, 1, 1],
  [3, 1, 5, 3, 1],
  [2, 1, 3, 6, 4, 2],
  [1, 7, 2, 3, 4, 5, 3, 1],
  [2, 3, 4, 3, 5, 1, 6, 3, 2, 1, 3],
  [4, 2, 1, 5, 1, 4, 2],
  [3, 6, 1, 1, 3, 7, 4, 3],
  [5, 2, 4, 3, 1, 1, 7, 3, 2],
  [1, 3, 6, 3, 5, 2, 3, 4, 7, 1],
  [5, 1, 3, 4, 2, 1, 7, 3, 2],
  [7, 1, 4, 3, 3, 6, 1, 4, 3],
  [2, 3, 5, 2, 1, 4, 3, 7, 3, 2],
  [3, 4, 2, 1, 6, 5, 1, 1, 2, 7, 3],
  [3, 6, 2, 1, 7, 3, 4, 2, 1, 4, 3, 1],
  [1, 5, 3, 4, 1, 3, 7, 1, 3, 1],
  [7, 3, 4, 2, 6, 3, 5, 1, 3, 1],
  [1, 4, 3, 3, 6, 1, 5, 2, 7, 3, 1, 4],
  [3, 5, 1, 2, 4, 1, 7, 1, 3, 6, 1, 3, 2],
  [3, 6, 3, 4, 2, 5, 3, 1, 7, 2, 3, 5, 4, 3],
  [1, 3, 5, 3, 4, 6, 3, 2, 7, 1, 3, 3],
];
// Active frames are relative to the start of the animation, before Fever speed-up.
const moves = {
  jab: { wind: 0.055, len: 0.22, damage: 16, range: 154 },
  kick: { wind: 0.075, len: 0.25, damage: 19, range: 172 },
  cross: { wind: 0.068, len: 0.235, damage: 21, range: 182 },
  spin: {
    wind: 0.105,
    len: 0.43,
    damage: 16,
    range: 196,
    second: 0.265,
    around: true,
    name: 'Tailspin',
  },
  upper: { wind: 0.145, len: 0.47, damage: 38, range: 178 },
  sweep: { wind: 0.12, len: 0.42, damage: 43, range: 195, around: true, name: 'Moon Sweep' },
  rising: { wind: 0.09, len: 0.48, damage: 54, range: 205, name: 'Sky Claw' },
  crush: { wind: 0.095, len: 0.51, damage: 33, range: 220, second: 0.245, name: 'Twin Impact' },
  air: { wind: 0.07, len: 0.27, damage: 25, range: 170, name: 'Flying Kick' },
  dive: { wind: 0.15, len: 0.46, damage: 47, range: 207, around: true, name: 'Comet Drop' },
  blitz: { wind: 0.055, len: 0.32, damage: 36, range: 233, around: true, name: 'Flash Step' },
  vault: { wind: 0.075, len: 0.39, damage: 39, range: 223, name: 'Flip Kick' },
  flare: { wind: 0.09, len: 0.43, damage: 50, range: 255, around: true, name: 'Dash Flare' },
  pounce: { wind: 0.05, len: 0.32, damage: 20, range: 217, second: 0.17, name: 'Sky Pounce' },
  meteor: { wind: 0.17, len: 0.54, damage: 52, range: 262, advance: 1430, name: 'Meteor Paw' },
  heel: { wind: 0.21, len: 0.49, damage: 51, range: 239, advance: 1170, land: true, name: 'Heel Drop' },
  slide: { wind: 0.1, len: 0.33, damage: 29, range: 240, advance: 1930, name: 'Slide Kick' },
  rocket: {
    wind: 0.07,
    len: 0.51,
    damage: 27,
    range: 215,
    second: 0.19,
    launch: true,
    name: 'Rocket Heel',
  },
  tremor: {
    wind: 0.15,
    len: 0.55,
    damage: 26,
    range: 365,
    around: true,
    second: 0.31,
    name: 'Paw Quake',
  },
  aftershock: { wind: 0.12, len: 0.48, damage: 48, range: 352, around: true, name: 'Aftershock' },
  wheel: {
    wind: 0.06,
    len: 0.39,
    damage: 19,
    range: 209,
    around: true,
    second: 0.21,
    advance: 760,
    name: 'Sky Wheel',
  },
  starfall: {
    wind: 0.21,
    len: 0.57,
    damage: 65,
    range: 322,
    advance: 1180,
    around: true,
    land: true,
    name: 'Starfall',
  },
  crescent: { wind: 0.11, len: 0.45, damage: 57, range: 330, advance: 910, name: 'Crescent Cut' },
  relay: { wind: 0.1, len: 0.43, name: 'Star Relay' },
  pop: { wind: 0.16, len: 0.52, damage: 63, range: 241, launch: true, name: 'Candy Pop' },
  fullMoon: { wind: 0.1, len: 0.46, name: 'Full Moon' },
  crosswind: { wind: 0.1, len: 0.44, name: 'Crosswind' },
  chorus: { wind: 0.13, len: 0.47, damage: 42, range: 393, around: true, name: 'Chorus' },
  cut: { wind: 0.055, len: 0.23, damage: 30, range: 222 },
  reverse: { wind: 0.075, len: 0.26, damage: 34, range: 226 },
  orbit: { wind: 0.115, len: 0.48, damage: 55, range: 242, around: true, name: 'Sakura Wheel' },
  shot: { wind: 0.055, len: 0.31 },
  nova: { wind: 0.14, len: 0.47, name: 'Starburst' },
  petals: { wind: 0.08, len: 0.46, damage: 38, range: 295, second: 0.23, name: 'Petal Cross' },
  laser: { wind: 0.18, len: 0.51, damage: 72, range: WIDTH, name: 'Comet Ray' },
  bonk: { wind: 0.12, len: 0.33, damage: 37, range: 198 },
  quake: { wind: 0.21, len: 0.55, damage: 62, range: 258, around: true, name: 'Sugar Quake' },
  candy: {
    wind: 0.15,
    len: 0.62,
    damage: 43,
    range: 328,
    around: true,
    second: 0.34,
    name: 'Rock Candy',
  },
  disc: { wind: 0.065, len: 0.32 },
  twins: { wind: 0.12, len: 0.49, name: 'Twin Moons' },
  halo: { wind: 0.09, len: 0.52, name: 'Lunar Halo' },
  gust: { wind: 0.065, len: 0.26 },
  cyclone: {
    wind: 0.09,
    len: 0.43,
    damage: 27,
    range: 243,
    second: 0.23,
    around: true,
    name: 'Cyclone',
  },
  tempest: { wind: 0.12, len: 0.48, name: 'Tempest' },
  chime: { wind: 0.095, len: 0.29, damage: 26, range: 187, around: true },
  echo: {
    wind: 0.09,
    len: 0.5,
    damage: 24,
    range: 325,
    second: 0.29,
    around: true,
    name: 'Double Echo',
  },
  prism: { wind: 0.22, len: 0.56, damage: 58, range: WIDTH, around: true, name: 'Prism Rain' },
};
// Follow-ups are keyed by the previous animation. The HUD reads this same
// table so it only offers a move while its input window is open.
const followUps = {
  upper: { J: 'vault', K: 'meteor' },
  vault: { K: 'heel' },
  sweep: { J: 'slide', K: 'tremor' },
  slide: { K: 'rocket' },
  rising: { J: 'pounce' },
  pounce: { K: 'starfall' },
  blitz: { K: 'aftershock' },
  air: { J: 'wheel' },
};
function chooseMove(p, kind, heavy) {
  if (kind) {
    const gear = loadouts[kind];
    if (heavy) return p.chain === 2 ? gear.combo : p.chain === 1 ? gear.quick : gear.heavy;
    return kind === 1 && p.chain % 2 ? 'reverse' : gear.light;
  }
  const next = followUps[p.followUp]?.[heavy ? 'K' : 'J'];
  if (next) return next;
  if (p.z > 1 || p.vz > 0) return heavy ? 'dive' : 'air';
  if (p.cool > 0.32) return heavy ? 'flare' : 'blitz';
  return (heavy ? ['upper', 'sweep', 'rising', 'crush'] : ['jab', 'kick', 'cross', 'spin'])[p.chain];
}
function weapon(kind) {
  return kind ? { kind, uses: loadouts[kind].uses } : null;
}
function fighter(kind, x, id) {
  const max = rivals[kind]?.hp ?? [100, 42, 50, 65][kind];
  return {
    kind,
    x,
    id,
    max,
    hp: max,
    z: 0,
    vz: 0,
    vx: 0,
    run: 0,
    face: x > WIDTH / 2 ? -1 : 1,
    inv: 0,
    stun: 0,
    dash: 0,
    cool: 0,
    attack: null,
    wait: 0,
    dead: 0,
    flash: 0,
    expression: '',
    expressionTime: 0,
    lastLightFace: '',
    weapon: weapon(kind === 3 ? 1 : kind === 2 ? 2 : 0),
    stride: 0,
    chain: 0,
    chainTime: 0,
    followUp: null,
  };
}

class Battle {
  constructor(sound = () => {}, checkpoint = null, random = Math.random) {
    this.sound = sound;
    this.random = random;
    this.hero = fighter(0, 720, 0);
    this.enemies = [];
    this.drops = [];
    this.shots = [];
    this.effects = [];
    this.held = new Set();
    this.buffer = [];
    this.time = this.score = this.combo = this.chainTimer = this.maxCombo = this.kos = 0;
    this.fever = this.meter = this.freeze = this.shake = this.wave = this.breakTime = 0;
    this.result = '';
    this.finish = 0;
    this.perfectTime = 0;
    this.echo = null;
    if (checkpoint) {
      this.wave = checkpoint.wave - 1;
      this.score = checkpoint.score;
      this.kos = checkpoint.kos;
      this.maxCombo = checkpoint.maxCombo;
    }
    this.nextWave();
  }
  get chapter() {
    return Math.floor((this.wave - 1) / chapterSize);
  }
  get stage() {
    return chapters[this.chapter];
  }
  get bossWave() {
    return this.wave % chapterSize === 0;
  }
  get activeBoss() {
    return this.enemies.find((e) => e.boss && !e.dead);
  }
  get heal() {
    return 22 + this.chapter * 2;
  }
  nextWave() {
    this.wave++;
    if (this.wave % chapterSize === 1) {
      const { wave, score, kos, maxCombo } = this;
      this.checkpoint = { wave, score, kos, maxCombo };
      this.hero = fighter(0, 720, 0);
      this.combo = this.fever = this.meter = 0;
    }
    this.queue = waves[this.wave - 1].slice();
    this.waveTime = 0;
    this.spawnTime = 0;
    this.banner = 1.65;
    this.hero.hp = Math.min(100, this.hero.hp + this.heal);
    this.drops = [];
    // Rotate the pairs so every arena offers all six within two waves.
    const pairs = [
      [1, 2],
      [3, 4],
      [5, 6],
    ];
    const [left, right] = pairs[(this.wave - 1) % pairs.length];
    this.drop(weapon(left), 405);
    this.drop(weapon(right), 1035);
    if (this.wave % chapterSize === 1) {
      const [west, east] = pairs[(this.wave + 1) % pairs.length];
      this.drop(weapon(west), 180);
      this.drop(weapon(east), 1260);
    }
    this.spawn();
    this.spawn();
    this.sound('wave');
  }
  spawn() {
    const index = waves[this.wave - 1].length - this.queue.length;
    const side = (index % 2 === 0 ? 1 : -1) * (this.wave % 2 === 0 ? -1 : 1);
    const kind = this.queue.shift();
    if (this.bossWave && !this.queue.length) {
      const e = fighter(kind, this.hero.x < 720 ? 1320 : 120, index + 1);
      e.boss = true;
      e.hp = e.max = this.stage.hp;
      e.pattern = 0;
      e.special = 1.5;
      e.wait = 0.65;
      e.backupCount = 0;
      this.enemies.push(e);
      this.spawnBackup(e);
      this.banner = 1.45;
      this.shots = [];
      const recovery = Math.min(100 - this.hero.hp, 20);
      if (recovery) {
        this.hero.hp += recovery;
        this.label(this.hero.x, FLOOR - 155, '+' + recovery + ' HP', '#91ffd4');
      }
      this.sound('wave');
    } else {
      const eliteSlot = (this.wave >= 3 && index === 1) || (this.wave >= 11 && index === 6);
      const elite = eliteSlot
        ? eliteTypes[(this.wave + (index === 6 ? 1 : 0)) % eliteTypes.length]
        : null;
      this.spawnRegular(kind, 720 - side * (index < 2 ? 615 : 760), index + 1, elite);
    }
    const interval = this.chapter
      ? 1.95 - this.chapter * 0.15 - (this.wave % chapterSize) * 0.08
      : 2.8 - this.wave * 0.27;
    this.spawnTime = this.waveTime + (this.chapter && index % 4 === 2 ? 0.42 : interval);
  }
  spawnRegular(kind, x, id, elite = null) {
    const e = fighter(kind, x, id);
    if (kind === 6) e.heals = 2;
    if (this.wave >= 4) {
      e.max += 10 + this.chapter * 6;
      e.hp = e.max;
      e.sprinter = this.chapter > 0 && e.kind === 1 && id % 3 !== 2;
    }
    if (elite) {
      e.elite = elite;
      e.hp = e.max = Math.ceil(e.max * 1.3);
      e.eliteWait = 1.1;
    }
    e.wait = 0.65;
    this.enemies.push(e);
  }
  spawnBackup(boss) {
    const n = boss.backupCount++;
    // Start across from the boss, then alternate entrances while the fight lasts.
    if (!n) boss.backupSide = boss.x < WIDTH / 2 ? 1 : -1;
    const x = WIDTH / 2 + boss.backupSide * (n ? 760 : 615);
    const kind = [1, 4 + this.chapter, 3, 2][n % 4];
    this.spawnRegular(kind, x, boss.id + n + 1);
    boss.backupSide *= -1;
    boss.nextBackup = this.waveTime + 4.5 - this.chapter * 0.5;
  }
  drop(w, x, z = 0, vx = 0) {
    if (!w) return;
    // Reserve floor space for the label before animating a dropped item.
    const preferred = clamp(x + vx * 0.61, 107, 1333);
    const slots = [preferred, 115, 305, 495, 685, 875, 1065, 1255, 1333];
    const target = slots
      .sort((a, b) => Math.abs(a - preferred) - Math.abs(b - preferred))
      .find((pos) => this.drops.every((d) => Math.abs(d.target - pos) > 175));
    if (target === undefined) return;
    this.drops.push({ w, x: z ? x : target, z, target, vx: (target - x) / 0.61, vz: z ? 175 : 0 });
  }
  near() {
    const p = this.hero;
    return this.drops
      .filter((d) => d.z < 40 && Math.abs(d.x - p.x) < 110 && p.z < 65)
      .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
  }
  press(key) {
    if (!this.held.has(key) && !['left', 'right'].includes(key))
      this.buffer.push({
        key,
        until:
          this.time +
          (this.hero.dash || this.held.has('dash')
            ? 0.18
            : this.hero.followUp && this.hero.chainTime
              ? 0.2
              : 0.12),
      });
    this.held.add(key);
  }
  clear() {
    this.held.clear();
    this.buffer = [];
  }
  effect(type, x, y, len, props = {}) {
    this.effects.push({ type, x, y, len, t: 0, ...props });
  }
  label(x, y, text, color = '#fff') {
    this.effect('label', clamp(x, 80, 1360), y, 0.73, { text, color });
  }
  aim(direction) {
    const p = this.hero;
    const closest = this.enemies
      .filter((e) => !e.dead)
      .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
    if (direction) p.face = direction;
    else if (closest) p.face = Math.sign(closest.x - p.x) || p.face;
  }
  action(key, dir) {
    const p = this.hero;
    if (p.stun > 0 || p.dash > 0) return false;
    if (key === 'dash' && p.cool <= 0) {
      if (dir) p.face = dir;
      p.dash = dashDuration;
      // Share the launch pose across a handful of evenly spaced afterimages.
      p.trail = { kind: p.weapon?.kind || 0, air: p.z > 1, next: 0 };
      p.cool = 0.68;
      p.inv = 0.24;
      p.attack = null;
      p.chainTime = 0;
      p.followUp = null;
      p.countered = false;
      p.vz = 0;
      p.vx = 0;
      this.sound('dash');
      return true;
    }
    if (key === 'jump' && !p.z && p.vz === 0) {
      p.followUp = null;
      p.chainTime = 0;
      p.vz = 900;
      this.sound('jump');
      this.effect('dust', p.x, FLOOR, 0.27);
      return true;
    }
    if (p.attack) return false;
    if (key === 'gear') {
      p.chainTime = 0;
      p.followUp = null;
      if (p.weapon) {
        this.aim(dir);
        this.shoot(p, 'throw', true);
        p.weapon = null;
        this.sound('dash');
      } else {
        const d = this.near();
        if (!d) return false;
        this.drops.splice(this.drops.indexOf(d), 1);
        p.weapon = d.w;
        this.label(p.x, FLOOR - 212, gearNames[p.weapon.kind].toUpperCase(), '#ffe558');
        this.sound('pickup');
      }
      return true;
    }
    if (key === 'light' || key === 'heavy') {
      this.aim(dir);
      const heavy = key === 'heavy';
      const kind = p.weapon?.kind || 0;
      if (!p.chainTime) p.followUp = null;
      p.chain = p.chainTime > 0 && !p.followUp ? (p.chain + 1) % 4 : 0;
      const move = chooseMove(p, kind, heavy),
        data = moves[move];
      const speed = this.fever > 0 ? 0.8 : 1;
      p.followUp = followUps[move] ? move : null;
      const ender = heavy || move === 'wheel';
      p.chainTime = p.followUp ? data.len * speed + 0.32 : ender ? 0 : data.len * speed + 0.36;
      if (data.advance) {
        // Chase launched targets, but stop in front of a rival who stood firm.
        let speedLimit = data.advance;
        for (const e of this.enemies) {
          const gap = (e.x - p.x) * p.face;
          if (!e.dead && gap >= 0) speedLimit = Math.min(speedLimit, Math.max(0, gap - 48) * 10);
        }
        p.vx = p.face * speedLimit;
      }
      if (data.land) p.vz = 0;
      if (move === 'wheel') p.vz = Math.min(0, p.vz);
      if (move === 'slide') this.effect('dust', p.x, FLOOR, 0.28);
      if (move === 'dive') {
        p.vz = -p.z / (data.wind * speed) + 110;
      }
      if (move === 'blitz') p.inv = 0.12;
      if (move === 'vault' || move === 'pounce') {
        p.vx = p.face * (move === 'vault' ? 1570 : 830);
        p.vz = move === 'vault' ? 435 : 285;
      }
      p.attack = {
        t: 0,
        kind,
        move,
        startZ: p.z,
        heavy,
        wind: data.wind * speed,
        len: data.len * speed,
        second: data.second ? data.second * speed : 0,
        impact: false,
      };
      return true;
    }
    return false;
  }
  playerStep(dt) {
    const p = this.hero;
    const dir = Number(this.held.has('right')) - Number(this.held.has('left'));
    this.buffer = this.buffer.filter((b) => b.until >= this.time && !this.action(b.key, dir));
    for (const key of ['heavy', 'light']) if (this.held.has(key) && this.action(key, dir)) break;
    p.run = 0;
    if (p.stun > 0) return;
    if (p.dash > 0) {
      if (this.time >= p.trail.next) {
        this.effect('ghost', p.x, FLOOR - p.z, 0.16, { face: p.face, trail: p.trail });
        p.trail.next = this.time + 0.03;
      }
      p.x += p.face * 2010 * dt;
    } else {
      if (!p.attack && dir) p.face = dir;
      p.run = dir * 445 * (p.attack ? 0.48 : 1);
      p.x += p.run * dt;
    }
  }
  charge(e) {
    const moveset = this.stage.moves;
    const special = moveset[e.pattern++ % moveset.length];
    const { wind } = specials[special];
    e.stun = e.vx = e.z = e.vz = 0;
    e.face = Math.sign(this.hero.x - e.x) || e.face;
    const a = (e.attack = {
      special,
      kind: 0,
      wind,
      heavy: true,
      t: 0,
      len: wind + 0.58,
      impact: false,
    });
    if (special === 'rain') {
      a.targets = [this.hero.x - 360, this.hero.x, this.hero.x + 360].filter(
        (x) => x > -80 && x < WIDTH + 80,
      );
    } else if (special === 'eclipse') {
      a.safe = clamp(this.hero.x + (this.hero.x < 720 ? 275 : -275), 150, 1290);
    } else if (special === 'rush') {
      a.start = e.x;
      a.end = e.face > 0 ? WIDTH - 100 : 100;
    }
    e.special = e.hp < e.max * 0.5 ? 2.65 : 3.5;
    this.sound('warn');
  }
  rivalAction(e, dist) {
    const role = rivals[e.kind];
    if (!role || e.wait || e.z || dist > role.range) return false;
    const special = role.special;
    const wind = specials[special].wind;
    const attack = { special, wind, t: 0, len: wind + 0.38, impact: false };
    if (special === 'mend') {
      if (!e.heals) return false;
      attack.ally = this.enemies
        .filter((o) => o !== e && !o.dead && !o.boss && o.hp < o.max && Math.abs(o.x - e.x) < 550)
        .sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
      if (!attack.ally) return false;
      e.heals--;
    }
    if (special === 'hop' || special === 'hex') {
      e.vx = 0;
      attack.start = e.x;
      attack.end = this.hero.x;
      attack.radius = special === 'hop' ? 126 : 96;
    }
    if (special === 'beat') {
      attack.second = wind + 0.32;
      attack.len += 0.32;
    }
    e.attack = attack;
    e.wait = role.wait;
    return true;
  }
  eliteAction(e) {
    const special = e.elite,
      { wind } = specials[special],
      x = this.hero.x;
    const a = (e.attack = { special, wind, t: 0, len: wind + 0.46, impact: false });
    // Lock every marker at wind-up so a sidestep always works.
    if (special === 'blaze') {
      a.left = Math.min(x, e.x) - 90;
      a.right = Math.max(x, e.x) + 90;
    } else if (special === 'blink') {
      a.end = clamp(x + e.face * 85, 55, WIDTH - 55);
      a.radius = 155;
    } else {
      a.targets = [x, x + (x < WIDTH / 2 ? 300 : -300)];
      a.radius = 74;
    }
    e.vx = 0;
    e.eliteWait = 4.5;
    e.wait = Math.max(e.wait, wind + 0.8);
    this.sound('warn');
  }
  enemyStep(e, dt) {
    e.run = 0;
    if (e.elite) e.eliteWait -= dt;
    if (e.boss) {
      e.special -= dt;
      if (e.special <= 0 && !e.attack && !this.finish) {
        this.charge(e);
        return;
      }
    }
    if (e.stun > 0 || e.attack || this.finish) return;
    const dx = this.hero.x - e.x,
      dist = Math.abs(dx);
    if (!e.entered && (e.x < 38 || e.x > WIDTH - 38)) {
      e.run = e.face * 330;
      e.x += e.run * dt;
      return;
    }
    const kind = e.weapon?.kind || 0;
    const range = kind === 2 ? 550 : kind === 1 ? 152 : 106;
    e.face = Math.sign(dx) || e.face;
    const level = Math.min(7, this.wave);
    if (e.elite && e.eliteWait <= 0 && !e.z && dist < 620) {
      this.eliteAction(e);
      return;
    }
    if (this.rivalAction(e, dist)) return;
    if (e.sprinter && dist > 175 && dist < 470 && !e.wait) {
      e.sprinter = false;
      e.attack = {
        special: 'rush',
        wind: 0.55,
        t: 0,
        len: 0.98,
        impact: false,
        start: e.x,
        end: clamp(this.hero.x + e.face * 95, 55, 1385),
      };
      return;
    }
    const keepAway = e.kind === 5 || e.kind === 7;
    if (keepAway && dist < 250 && e.x - e.face * 90 > 38 && e.x - e.face * 90 < WIDTH - 38) {
      e.run = -e.face * 125;
      e.x += e.run * dt;
    } else if (dist > (keepAway ? rivals[e.kind].range - 35 : range - 5)) {
      e.run =
        e.face * ((rivals[e.kind]?.speed ?? [0, 205, 145, 168][e.kind]) + level * 11 + 12 * (e.id % 3));
      e.x += e.run * dt;
    } else if (e.wait <= 0) {
      const wind = (kind === 2 ? 0.74 : kind === 1 ? 0.62 : 0.52) - level * 0.035;
      e.attack = { kind, wind, heavy: kind === 1, t: 0, len: wind + 0.32, impact: false };
      e.wait = (kind === 2 ? 2.45 : 1.85) - level * 0.11;
    }
    for (const o of this.enemies) {
      if (o === e || o.dead || o.stun > 0) continue;
      const gap = e.x - o.x;
      if (Math.abs(gap) < 100) e.x += (Math.sign(gap) || 1) * dt * (100 - Math.abs(gap)) * 3;
    }
    if (dist < 65) e.x -= e.face * dt * 220;
  }
  shoot(f, type, heavy, options = {}) {
    const enemy = !!f.kind;
    this.shots.push({
      type,
      enemy,
      heavy,
      x: f.x + f.face * 49,
      z: f.z + 89,
      vx: f.face * (type === 'throw' ? 940 : enemy ? 485 : 1150),
      kind: f.weapon.kind,
      age: 0,
      hits: new Set(),
      ...options,
    });
  }

  cast(f, a) {
    const side = f.face;
    const spawn = (type, power, vx, options) =>
      this.shoot(f, type, false, { power, vx, pierce: true, ...options });
    switch (a.move) {
      case 'relay':
        for (const sign of [-1, 1])
          spawn('relay', 25, side * (1120 + 180 * sign), { originZ: f.z, sign });
        break;
      case 'fullMoon':
        spawn('disc', 31, side * 1140, { large: true });
        break;
      case 'crosswind':
        for (const dir of [-1, 1]) spawn('gust', 43, dir * 1060, { x: f.x + 54 * dir, heavy: true });
        break;
      case 'disc':
      case 'twins':
        for (const dir of a.heavy ? [side, -side] : [side]) {
          spawn('disc', a.heavy ? 28 : 16, dir * 920, { x: f.x + dir * 42 });
        }
        break;
      case 'halo':
        for (let i = 0; i < 3; i++) spawn('halo', 26, 0, { offset: (i * Math.PI * 2) / 3 });
        break;
      case 'gust':
        spawn('gust', 24, side * 980);
        break;
      case 'tempest':
        spawn('tempest', 69, side * 610, { heavy: true });
        break;
    }
    this.sound(a.kind === 4 ? 'disc' : a.kind === 2 ? 'star' : 'wind');
  }

  // A disc can hit once per leg. Returning discs follow Mochi even if
  // she changes direction. Orbiting discs track her through jumps.
  stepShot(s, dt) {
    const p = this.hero;
    s.age += dt;
    if (s.type === 'relay') s.z = 90 + 36 * s.sign * Math.cos(s.age * 17) + s.originZ;
    if (s.type === 'halo') {
      const angle = s.age * 10 + s.offset;
      const radius = 54 + 155 * Math.sin(Math.PI * Math.min(1, s.age / 1.15));
      s.x = p.x + Math.cos(angle) * radius;
      s.z = p.z + 90 + Math.sin(angle) * 64;
      s.spent = s.age > 1.15;
      return;
    }
    if (s.type === 'disc') {
      if (!s.returning && (s.age >= 0.45 || s.x < 15 || s.x > WIDTH - 15)) {
        s.returning = true;
        s.hits.clear();
      }
      if (s.returning) {
        s.vx = Math.sign(p.x - s.x) * 1220;
        s.z += (p.z + 89 - s.z) * Math.min(1, dt * 12);
        if (Math.abs(p.x - s.x) < 24 || s.age > 1.75) s.spent = true;
      }
    }
    if (s.type === 'gust' && s.age > 0.54) s.spent = true;
    s.x += s.vx * dt;
  }

  specialHit(f, a) {
    const p = this.hero,
      dir = Math.sign(p.x - f.x) || 1;
    if (a.special === 'blaze') {
      this.effect('blaze', a.left, FLOOR, 0.32, { width: a.right - a.left });
      this.sound('slam');
      if (p.x > a.left && p.x < a.right && p.z < 80) this.hit(p, 12, dir, true);
      return;
    }
    if (a.special === 'blink') {
      this.effect('streak', f.x, FLOOR - 78, 0.23, { end: a.end - f.x, color: specials.blink.color });
      f.x = a.end;
      f.face = Math.sign(p.x - f.x) || -f.face;
      this.effect('blink', f.x, FLOOR - 86, 0.29, { radius: a.radius });
      this.sound('dash');
      if (Math.abs(p.x - f.x) < a.radius && p.z < 135) this.hit(p, 13, f.face, true);
      return;
    }
    if (a.special === 'storm') {
      for (const x of a.targets)
        this.effect('beam', x, FLOOR, 0.3, { width: 2 * a.radius, color: specials.storm.color });
      this.sound('star');
      if (a.targets.some((x) => Math.abs(p.x - x) < a.radius)) this.hit(p, 13, dir, true);
      return;
    }
    if (a.special === 'hop') {
      this.effect('dust', a.end, FLOOR, 0.28);
      this.effect('landing', a.end, FLOOR, 0.27, { radius: a.radius });
      this.sound('slam');
      if (Math.abs(p.x - a.end) < a.radius && p.z < 72) this.hit(p, 11, dir, true);
      return;
    }
    if (a.special === 'beat') {
      this.shots.push({
        type: 'beat',
        enemy: true,
        x: f.x,
        z: 30,
        vx: f.face * 540,
        power: 9,
        heavy: false,
        age: 0,
        hits: new Set(),
      });
      this.sound('beat');
      return;
    }
    if (a.special === 'mend') {
      const ally = a.ally;
      if (ally.dead || ally.hp >= ally.max) return;
      const heal = Math.min(16, ally.max - ally.hp);
      ally.hp += heal;
      this.label(ally.x, FLOOR - ally.z - 209, '+' + heal + ' HP', '#92ffbb');
      this.sound('bell');
      return;
    }
    if (a.special === 'hex') {
      this.effect('beam', a.end, FLOOR, 0.26, { width: a.radius * 2, color: specials.hex.color });
      this.sound('wind');
      if (Math.abs(p.x - a.end) < a.radius) this.hit(p, 12, dir, false);
      return;
    }
    this.shake = 9;
    this.sound('slam');
    switch (a.special) {
      case 'shock':
        this.effect('shock', 0, FLOOR, 0.36);
        if (p.z < 60) this.hit(p, 22, dir, true);
        break;
      case 'rain':
        for (const x of a.targets)
          this.effect('beam', x, FLOOR, 0.34, { color: f.boss ? this.stage.color : '#fff', width: 178 });
        if (a.targets.some((x) => Math.abs(p.x - x) < 89)) this.hit(p, 17, dir, true);
        break;
      case 'pulse':
        for (const side of [-1, 1]) {
          this.shots.push({
            type: 'pulse',
            enemy: true,
            heavy: true,
            x: f.x,
            z: 31,
            vx: side * 725,
            age: 0,
            hits: new Set(),
          });
        }
        break;
      case 'rush':
        this.sound('dash');
        this.effect('streak', a.start, FLOOR - 70, 0.29, { end: a.end - a.start });
        break;
      case 'eclipse':
        for (const [x, width] of [
          [0, a.safe - 130],
          [a.safe + 130, WIDTH - a.safe - 130],
        ])
          this.effect('beam', x + width / 2, FLOOR, 0.36, { width, color: '#ffde60' });
        if (Math.abs(p.x - a.safe) > 130) this.hit(p, 24, dir, true);
    }
  }
  strike(f, a, follow = false) {
    if (a.special) {
      this.specialHit(f, a);
      return;
    }
    const player = !f.kind,
      data = moves[a.move];
    if (player && data?.name && !follow) this.callout = { text: data.name, until: this.time + 0.78 };
    if (
      player &&
      ['disc', 'twins', 'halo', 'gust', 'tempest', 'relay', 'fullMoon', 'crosswind'].includes(a.move)
    ) {
      this.cast(f, a);
    } else if (a.kind === 2 && a.move !== 'laser') {
      this.shoot(f, 'star', a.heavy);
      if (a.move === 'nova') {
        this.shots.at(-1).power = 35;
        for (const dz of [-60, 60]) {
          this.shoot(f, 'star', false);
          Object.assign(this.shots.at(-1), { z: f.z + 89 + dz, power: 12, vx: f.face * 965 });
        }
      }
      this.sound('star');
    } else {
      const force =
        (a.heavy || ['spin', 'blitz', 'vault', 'pounce', 'wheel'].includes(a.move)) &&
        (!a.second || follow);
      const range = data?.range ?? (a.kind ? 192 : 124);
      const damage = data?.damage ?? (a.kind ? 13 : 8);
      if (a.move === 'rising') f.vz = 585;
      if (a.move === 'rocket' && !follow) f.vz = 540;
      if (a.move === 'dive' || data?.land) {
        f.z = f.vz = 0;
        this.effect('dust', f.x, FLOOR, 0.3);
      }
      this.sound(
        { 3: 'mallet', 5: 'wind', 6: 'bell' }[a.kind] || (a.move === 'laser' ? 'ray' : 'swish'),
      );
      this.effect('slash', f.x, FLOOR - f.z - 90, 0.225, {
        face: f.face,
        heavy: force,
        enemy: !player,
        range,
        move: a.move,
        follow,
      });
      for (const target of player ? this.enemies : [this.hero]) {
        if (target.dead) continue;
        const dx = (target.x - f.x) * f.face;
        if (
          dx > (data?.around ? -range : -44) &&
          dx < range &&
          (a.move === 'prism' ||
            Math.abs(target.z - f.z) <
              (['air', 'pounce', 'wheel'].includes(a.move) ? 205 : force ? 155 : 124))
        ) {
          if (a.move === 'prism')
            this.effect('beam', target.x, FLOOR, 0.33, { color: '#87ffdf', width: 88 });
          const staggered = this.hit(target, damage, data?.around && dx < 0 ? -f.face : f.face, force);
          if (staggered && (a.move === 'rising' || (data?.launch && force))) {
            target.vz = 795;
            target.vx *= 0.35;
          }
          if (a.move === 'chorus' && staggered) {
            target.vx = clamp((f.x - target.x) * 3, -900, 900);
            target.vz = 195;
            target.cannon = false;
          }
        }
      }
    }
    if (f.weapon && !follow) {
      f.weapon.uses -= a.heavy ? 2 : 1;
      if (f.weapon.uses <= 0) {
        f.weapon = null;
        if (player) {
          f.chainTime = 0;
          this.label(f.x, FLOOR - f.z - 205, 'PAWS!', '#74fffa');
        }
      }
    }
  }
  hit(f, dmg, dir, force, collision = false) {
    if (f === this.hero && f.dash && f.inv && !f.countered && !this.finish) {
      f.countered = true;
      this.counter = { x: f.x, z: f.z, perfect: f.dash >= dashDuration - perfectWindow };
    }
    if (f.dead || f.inv > 0 || this.finish) return false;
    const player = f === this.hero;
    if (!player && this.fever > 0) dmg = Math.ceil(dmg * 1.5);
    f.hp = Math.max(0, f.hp - dmg);
    // Resistance only suppresses the reaction to this hit. Lethal hits always resolve.
    const resisted =
      !player && f.hp > 0 && (f.boss || windingUp(f.attack) || this.random() < staggerResistChance);
    if (!resisted) {
      f.vx = dir * (force ? 840 : 225) * (player ? 0.63 : 1);
      if (force || !f.hp) f.vz = f.hp ? 445 : 530;
      f.attack = null;
      f.stun = force ? 0.46 : 0.23;
      f.cannon = force && !player && !collision;
      this.shake = force ? 10 : 5;
      if (!this.perfectTime) this.freeze = force ? 0.073 : 0.036;
    }
    f.flash = 0.115;
    // Reactions are cosmetic. In particular, a grimace never cancels a windup.
    if (!f.hp) {
      f.expression = 'dizzy';
      f.expressionTime = 0.6;
    } else if (resisted) {
      f.expression = 'grit';
      f.expressionTime = 0.29;
    } else if (force) {
      f.expression = 'ouch';
      f.expressionTime = 0.46;
    } else {
      f.expression = f.lastLightFace === 'wince' ? 'startled' : 'wince';
      f.lastLightFace = f.expression;
      f.expressionTime = 0.29;
    }
    if (player) {
      f.inv = 1;
      f.chainTime = 0;
      f.followUp = null;
      this.combo = 0;
      this.meter = Math.max(0, this.meter - 10);
    } else {
      this.combo++;
      this.chainTimer = 2.45;
      this.maxCombo = Math.max(this.combo, this.maxCombo);
      this.score += Math.round(
        (dmg * 5 + (f.hp ? 0 : 400)) * (1 + Math.min(10, this.combo - 1) * 0.1) * (this.fever ? 2 : 1),
      );
      if (!this.fever && (this.meter += force ? 17 : 11) >= 100) {
        this.fever = 6;
        this.meter = 0;
        this.sound('fever');
      }
    }
    const x = f.x,
      y = FLOOR - f.z - 112;
    if (!player && !resisted && (force || !f.hp) && f.weapon) {
      this.drop(f.weapon, f.x, 90, -dir * 210);
      f.weapon = null;
      if (f.hp) this.label(x, y - 135, 'DISARM!', '#8cfaff');
    }
    this.sound(player ? 'hurt' : force ? 'slam' : 'hit');
    this.effect('burst', x - dir * 20, y + 41, 0.26, { force, dir, player });
    if (resisted) this.effect('resist', x - dir * 61, y + 12, 0.28);
    this.label(
      x + dir * (f.boss ? 84 : 28),
      y - (f.boss ? 118 : 72),
      f.hp ? String(dmg) : 'KO!',
      player ? '#ff6b91' : force ? '#ffde4c' : '#fff',
    );
    if (!f.hp) {
      f.dead = 0.001;
      if (player) this.end('lost');
      else {
        this.kos++;
        if (f.elite) {
          this.score += 500;
          this.label(x, y - 138, 'ELITE +500', '#ffe35b');
        }
      }
    }
    return f.hp > 0 && !resisted;
  }
  physics(f, dt) {
    for (const prop of ['wait', 'stun', 'inv', 'dash', 'cool', 'chainTime', 'flash', 'expressionTime'])
      f[prop] = Math.max(0, f[prop] - dt);
    if (!f.expressionTime) f.expression = '';
    if (f.dead) f.dead += dt;
    if (f.attack) {
      const a = f.attack;
      a.t += dt;
      if (moves[a.move]?.land && !a.impact) {
        const u = Math.min(1, a.t / a.wind);
        const height = a.move === 'heel' ? 43 : 78;
        f.z = (1 - u) * (a.startZ + 4 * height * u);
        f.vz = 0;
      }
      if (a.special === 'hop' && !a.impact) {
        const u = clamp((a.t - 0.16) / (a.wind - 0.16), 0, 1);
        f.x = a.start + (a.end - a.start) * u;
        f.z = 4 * 172 * u * (1 - u);
        f.vz = 0;
      }
      if (a.t >= a.wind && !a.impact) {
        a.impact = true;
        this.strike(f, a);
      }

      if (a.second && !a.follow && a.t >= a.second) {
        a.follow = true;
        this.strike(f, a, true);
      }
      if (a.special === 'rush' && a.impact && a.t < a.wind + 0.3) {
        const u = clamp((a.t - a.wind) / 0.26, 0, 1);
        f.x = a.start + (a.end - a.start) * u;
        if (!a.connected && Math.abs(this.hero.x - f.x) < 85 && this.hero.z < 90) {
          a.connected = true;
          this.hit(this.hero, f.boss ? 19 : 9, f.face, !!f.boss);
        }
      }
      if (a.t >= a.len) f.attack = null;
    }
    f.stride += dt * (f.run ? 15 : 4);
    f.x += f.vx * dt;
    f.vx *= Math.exp(-dt * (f.stun ? 3.2 : 10));
    if (!f.dash) {
      f.z += f.vz * dt;
      f.vz -= dt * 2350;
      if (f.z <= 0) {
        if (f.vz < -260) this.effect('dust', f.x, FLOOR, 0.25);
        f.z = f.vz = 0;
      }
    }
    if (!f.dead) {
      const margin = f.kind ? 38 : 52;
      if (!f.kind || f.entered || (f.x >= margin && f.x <= WIDTH - margin)) {
        f.entered = true;
        f.x = clamp(f.x, margin, WIDTH - margin);
      }
    }
    if (f.cannon && Math.abs(f.vx) > 255) {
      for (const o of this.enemies) {
        if (
          f !== o &&
          !o.dead &&
          Math.abs(f.x - o.x) < 78 &&
          (o.x - f.x) * f.vx > 0 &&
          Math.abs(f.z - o.z) < 115
        ) {
          f.cannon = false;
          this.hit(o, 19, Math.sign(f.vx), true, true);
          break;
        }
      }
    }
  }
  end(result) {
    this.perfectTime = 0;
    this.echo = this.counter = null;
    this.finish = 0.85;
    this.outcome = result;
    this.shots = [];
    this.clear();
  }
  counterPulse({ x, z }, echo) {
    const range = echo ? 360 : 260;
    this.effect(echo ? 'perfect' : 'slash', x, FLOOR - z - 90, 0.36, { move: 'mirage', range });
    for (const e of this.enemies)
      if (!e.dead && Math.abs(e.x - x) < range && Math.abs(e.z - z) < 155)
        this.hit(e, 30, Math.sign(e.x - x) || this.hero.face, true);
  }
  tick(dt) {
    if (this.perfectTime > 0) {
      // Measure the pause and echo in real play time, independent of the slowed simulation.
      this.perfectTime = Math.max(0, this.perfectTime - dt);
      dt *= 0.4;
    } else if (this.freeze > 0) {
      this.freeze -= dt;
      return;
    }
    this.time += dt;
    this.shake = Math.max(0, this.shake - 60 * dt);
    for (const e of this.effects) e.t += dt;
    this.effects = this.effects.filter((e) => e.t < e.len);
    if (this.finish) {
      this.finish -= dt;
      for (const f of [this.hero, ...this.enemies]) if (f.dead) this.physics(f, dt);
      if (this.finish <= 0) this.result = this.outcome;
      return;
    }
    this.waveTime += dt;
    this.banner -= dt;
    this.fever = Math.max(0, this.fever - dt);
    if ((this.chainTimer -= dt) <= 0) this.combo = 0;
    this.playerStep(dt);
    this.physics(this.hero, dt);
    for (const e of this.enemies) {
      if (!e.dead) this.enemyStep(e, dt);
      this.physics(e, dt);
    }
    this.enemies = this.enemies.filter((e) => e.dead < 0.52);
    for (const s of this.shots) {
      this.stepShot(s, dt);
      if (s.spent) continue;
      for (const t of s.enemy ? [this.hero] : this.enemies) {
        if (
          t.dead ||
          (t.inv && !t.dash) ||
          s.hits.has(t) ||
          Math.abs(t.x - s.x) > (s.large ? 92 : 65) ||
          Math.abs(t.z + 95 - s.z) > (s.type === 'tempest' ? 220 : s.large ? 130 : 94)
        )
          continue;
        this.hit(
          t,
          s.power ??
            (s.type === 'pulse' ? 17 : s.enemy ? 9 : s.type === 'throw' ? 48 : s.heavy ? 53 : 27),
          Math.sign(s.vx || t.x - this.hero.x) || this.hero.face,
          s.heavy,
        );
        s.hits.add(t);
        if (!s.heavy && !s.pierce) {
          s.spent = true;
          break;
        }
      }
    }
    this.shots = this.shots.filter((s) => !s.spent && s.x > -65 && s.x < 1505);
    // Resolve after enemy attacks, once per dash, so the dodge can never
    // invalidate the enemy's current attack midway through its own strike.
    if (this.counter) {
      const counter = this.counter;
      this.counter = null;
      this.callout = { text: 'Mirage Counter', perfect: counter.perfect, until: this.time + 0.94 };
      if (counter.perfect) {
        this.perfectTime = perfectDuration;
        this.freeze = 0;
        this.echo = counter;
      }
      this.sound(counter.perfect ? 'perfect' : 'bell');
      this.counterPulse(counter, false);
    } else if (this.echo && this.perfectTime <= perfectDuration / 2) {
      this.counterPulse(this.echo, true);
      this.echo = null;
    }
    for (const d of this.drops)
      if (d.z > 0) {
        d.x = clamp(d.x + d.vx * dt, 50, 1390);
        d.z = Math.max(0, d.z + d.vz * dt);
        d.vz -= dt * 1050;
        if (!d.z) d.x = d.target;
      }
    if (this.finish) return;
    const boss = this.activeBoss;
    if (
      boss &&
      this.waveTime >= boss.nextBackup &&
      this.enemies.filter((e) => !e.boss && !e.dead).length < 2
    ) {
      this.spawnBackup(boss);
    }
    const bossNext = this.bossWave && this.queue.length === 1;
    if (
      this.queue.length &&
      this.waveTime >= this.spawnTime &&
      this.enemies.length < (bossNext ? 1 : Math.min(4, this.wave + 1))
    )
      this.spawn();
    if (!this.queue.length && !this.enemies.length) {
      if (this.wave === waves.length) {
        this.end('won');
        return;
      }
      if (!this.breakTime) {
        this.breakTime = 2;
        this.sound('clear');
        this.shots = [];
      }
      if ((this.breakTime -= dt) <= 0) {
        this.breakTime = 0;
        this.nextWave();
      }
    }
  }
}
if (typeof module !== 'undefined') module.exports = { Battle, waves, chapters, chapterSize, moves };
