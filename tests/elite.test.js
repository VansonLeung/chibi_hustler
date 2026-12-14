const test = require('node:test');
const assert = require('node:assert/strict');
const { Battle, waves } = require('../combat.js');

function step(b, frames) {
  for (let i = 0; i < frames; i++) b.tick(1 / 120);
}
function arena() {
  const b = new Battle(undefined, null, () => 0.99);
  b.enemies = [];
  b.spawnTime = 100;
  return b;
}
test('a last-moment melee dodge slows the simulation and triggers one wider echo', () => {
  const b = arena();
  b.spawnRegular(1, 820, 1);
  b.spawnRegular(1, 1110, 2);
  const [attacker, distant] = b.enemies;
  attacker.hp = 100;
  attacker.attack = { kind: 0, t: 0, wind: 0.04, len: 0.5, impact: false };
  distant.attack = { kind: 0, t: 0, wind: 1, len: 1.4, impact: false };
  b.press('dash');
  step(b, 5);
  assert.equal(b.hero.hp, 100);
  assert.equal(attacker.hp, 70);
  assert.equal(distant.hp, distant.max);
  assert.equal(b.perfectTime, 0.48);
  const start = b.time;
  step(b, 28);
  assert.equal(attacker.hp, 70);
  step(b, 1);
  assert.equal(attacker.hp, 40);
  assert.equal(distant.hp, distant.max - 30);
  assert.ok(distant.attack && !distant.stun);
  assert.equal(b.combo, 3);
  assert.ok(b.effects.some((e) => e.type === 'resist'));
  assert.equal(b.effects.filter((e) => e.type === 'perfect').length, 1);
  step(b, 29);
  assert.equal(b.perfectTime, 0);
  assert.ok(Math.abs(b.time - start - (0.4 * 58) / 120) < 1e-8);
  step(b, 1);
  assert.ok(Math.abs(b.time - start - (0.4 * 58 + 1) / 120) < 1e-8);
});
test('two simultaneous shots produce one counter, upgraded only in the first 80 ms', () => {
  for (const frames of [9, 10, 19]) {
    const b = arena();
    b.press('dash');
    step(b, frames - 1);
    for (let i = 0; i < 2; i++)
      b.shots.push({
        type: 'star',
        enemy: true,
        x: b.hero.x + 35,
        z: 90,
        vx: -485,
        age: 0,
        hits: new Set(),
      });
    step(b, 1);
    assert.equal(b.hero.hp, 100);
    assert.equal(!!b.perfectTime, frames === 9);
    assert.equal(b.effects.filter((e) => e.move === 'mirage').length, frames === 19 ? 0 : 1);
    step(b, 32);
    assert.equal(b.effects.filter((e) => e.type === 'perfect').length, frames === 9 ? 1 : 0);
  }
});
test('both pulses damage a boss without interrupting its attack', () => {
  const b = arena();
  b.spawnRegular(1, 800, 1);
  const boss = b.enemies[0];
  const attack = { kind: 0, wind: 1, len: 1.3, t: 0 };
  Object.assign(boss, { boss: true, special: 10, nextBackup: 10, hp: 200, attack });
  b.press('dash');
  step(b, 1);
  b.hit(b.hero, 10, -1, true);
  step(b, 31);
  assert.equal(boss.hp, 140);
  assert.equal(boss.attack, attack);
  assert.equal(boss.x, 800);
  assert.equal(boss.stun, 0);
});
test('elites rotate across scheduled waves without replacing bosses or reinforcements', () => {
  const seen = new Set();
  for (let wave = 1; wave <= waves.length; wave++) {
    const b = new Battle(undefined, { wave, score: 0, kos: 0, maxCombo: 0 });
    while (b.queue.length) b.spawn();
    const types = b.enemies.filter((e) => e.elite).map((e) => e.elite);
    assert.equal(types.length, wave < 3 ? 0 : wave < 11 ? 1 : 2);
    assert.equal(new Set(types).size, types.length);
    types.forEach((t) => seen.add(t));
    if (b.bossWave) {
      assert.ok(b.activeBoss && !b.activeBoss.elite);
      assert.ok(!b.enemies.at(-1).elite);
    }
  }
  assert.deepEqual(seen, new Set(['blaze', 'blink', 'storm']));
});
test('elites have extra HP and award exactly one flat knockout bonus', () => {
  const b = arena();
  b.spawnRegular(1, 420, 1, 'blaze');
  const e = b.enemies[0];
  assert.equal(e.hp, Math.ceil(42 * 1.3));
  b.hit(e, 100, 1, true);
  b.hit(e, 100, 1, true);
  assert.equal(b.score, 1400);
  assert.equal(b.kos, 1);
  assert.ok(b.effects.some((e) => e.text === 'ELITE +500'));
});
test('elite attacks resist stagger, lock their targets and have distinct escape routes', () => {
  for (const type of ['blaze', 'blink', 'storm']) {
    for (const dodge of ['stand', 'jump', 'move']) {
      const b = arena();
      b.spawnRegular(1, 420, 1, type);
      const e = b.enemies[0];
      e.eliteWait = 0;
      step(b, 1);
      const a = e.attack;
      assert.equal(a.special, type);
      assert.equal(b.hit(e, 1, 1, true), false);
      assert.equal(e.attack, a);
      assert.equal(e.hp, e.max - 1);
      step(b, Math.round((a.wind - 0.32) * 120));
      if (dodge === 'jump') b.press('jump');
      if (dodge === 'move') b.press(type === 'blink' ? 'left' : 'right');
      step(b, 41);
      const hit = dodge === 'stand' || (dodge === 'jump' && type === 'storm');
      assert.equal(b.hero.hp < 100, hit, type + ' ' + dodge);
      if (type === 'blink') assert.equal(e.x, 805);
      assert.ok(a.impact);
    }
  }
});
