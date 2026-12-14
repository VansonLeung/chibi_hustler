const test = require('node:test');
const assert = require('node:assert/strict');
const { Battle, chapterSize, chapters } = require('../combat.js');

function step(b, seconds) {
  for (let i = 0; i < Math.round(seconds * 120); i++) b.tick(1 / 120);
}
function tap(b, key) {
  b.press(key);
  b.held.delete(key);
  step(b, 1 / 120);
}
function ready(b) {
  for (let i = 0; i < 150 && b.hero.attack; i++) b.tick(1 / 120);
  assert.equal(b.hero.attack, null);
}
function equip(kind) {
  const b = new Battle(undefined, null, () => 0);
  if (!b.drops.some((d) => d.w.kind === kind)) b.nextWave();
  const pickup = b.drops.find((d) => d.w.kind === kind);
  b.hero.x = pickup.x;
  tap(b, 'gear');
  assert.equal(b.hero.weapon.kind, kind);
  b.hero.x = 720;
  b.enemies = [];
  b.spawnTime = 100;
  return b;
}
test('all weapons appear within the first two waves of each arena', () => {
  for (let chapter = 0; chapter < chapters.length; chapter++) {
    const b = new Battle(undefined, { wave: chapter * chapterSize + 1, score: 0, maxCombo: 0, kos: 0 });
    const types = b.drops.map((d) => d.w.kind);
    b.nextWave();
    assert.deepEqual([...types, ...b.drops.map((d) => d.w.kind)].sort(), [1, 2, 3, 4, 5, 6]);
  }
});
test('every weapon has its own heavy and two-light finisher, including on the last charge', () => {
  for (const [kind, heavy, combo] of [
    [1, 'orbit', 'petals'],
    [2, 'nova', 'laser'],
    [3, 'quake', 'candy'],
    [4, 'twins', 'halo'],
    [5, 'cyclone', 'tempest'],
    [6, 'echo', 'prism'],
  ]) {
    const b = equip(kind);
    const charges = b.hero.weapon.uses;
    tap(b, 'heavy');
    assert.equal(b.hero.attack.move, heavy);
    ready(b);
    assert.equal(b.hero.weapon.uses, charges - 2);
    for (const fever of [0, 6]) {
      b.fever = fever;
      b.hero.weapon.uses = fever ? 4 : 6;
      for (const key of ['light', 'light', 'heavy']) {
        tap(b, key);
        if (key === 'heavy') assert.equal(b.hero.attack.move, combo);
        ready(b);
      }
      if (fever) assert.equal(b.hero.weapon, null);
      else assert.equal(b.hero.weapon.uses, 2);
    }
  }
});
test('a disc hits once going out and once on its way back, then disappears', () => {
  const b = equip(4);
  b.spawnRegular(1, 880, 12);
  const target = b.enemies[0];
  target.wait = 10;
  tap(b, 'light');
  step(b, 0.44);
  assert.equal(target.hp, target.max - 16);
  step(b, 0.6);
  assert.equal(target.hp, target.max - 32);
  assert.equal(b.combo, 2);
  assert.equal(b.shots.length, 0);
});
test('Prism Rain strikes both sides at range without cancelling windups', () => {
  const b = equip(6);
  tap(b, 'light');
  ready(b);
  tap(b, 'light');
  ready(b);
  for (const x of [70, 1360]) {
    b.spawnRegular(1, x, x);
    const e = b.enemies.at(-1);
    e.hp = e.max = 150;
    e.attack = { kind: 0, wind: 1, len: 1.5, t: 0 };
  }
  b.random = () => 0.99;
  tap(b, 'heavy');
  step(b, 0.3);
  for (const e of b.enemies) {
    assert.equal(e.hp, 92);
    assert.ok(e.attack && !e.stun);
  }
  assert.equal(b.effects.filter((e) => e.type === 'beam').length, 2);
});
test('heavy into light, Sky Claw into light, and a buffered dash heavy branch correctly', () => {
  for (const [sequence, move] of [
    [['heavy', 'light'], 'vault'],
    [['light', 'light', 'heavy', 'light'], 'pounce'],
    [['dash', 'heavy'], 'flare'],
  ]) {
    const b = new Battle();
    for (const key of sequence) {
      ready(b);
      tap(b, key);
    }
    if (b.hero.dash) step(b, 0.16);
    assert.equal(b.hero.attack.move, move);
  }
});
test('expired or interrupted follow-ups revert to a fresh light chain', () => {
  for (const interrupt of [false, true]) {
    const b = new Battle();
    tap(b, 'heavy');
    if (interrupt) b.hit(b.hero, 5, -1, false);
    step(b, interrupt ? 0.32 : 0.95);
    tap(b, 'light');
    assert.equal(b.hero.attack.move, 'jab');
  }
});
test('only dashing through a hit triggers a counter, once per dash, with gear or paws', () => {
  for (const armed of [false, true]) {
    const b = armed ? equip(5) : new Battle(undefined, null, () => 0);
    b.enemies = [];
    b.spawnRegular(1, 850, 7);
    const e = b.enemies[0];
    e.wait = 10;
    tap(b, 'dash');
    assert.equal(b.combo, 0);
    for (let i = 0; i < 2; i++) {
      b.hit(b.hero, 20, 1, true);
      step(b, 1 / 120);
    }
    assert.equal(b.hero.hp, 100);
    assert.equal(e.hp, e.max - 30);
    assert.equal(b.combo, 1);
    assert.equal(b.callout.text, 'Mirage Counter');
    if (armed) assert.equal(b.hero.weapon.uses, 12);
  }
});
