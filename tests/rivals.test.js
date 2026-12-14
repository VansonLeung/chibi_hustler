const test = require('node:test');
const assert = require('node:assert/strict');
const { Battle, waves, chapters, chapterSize } = require('../combat.js');

function advance(b, seconds) {
  for (let n = 0; n < Math.round(seconds * 120); n++) b.tick(1 / 120);
}
function duel(kind) {
  const b = new Battle(undefined, null, () => 0.99);
  b.enemies = [];
  b.spawnTime = 100;
  b.spawnRegular(kind, 420, 10);
  b.enemies[0].wait = 0;
  return b;
}
test('four new rivals debut one per wave and preserve the chapter bosses', () => {
  for (const k of [4, 5, 6, 7]) {
    assert.equal(
      waves.findIndex((w) => w.includes(k)),
      k - 4,
    );
    assert.ok(waves.filter((w) => w.includes(k)).length > 4);
  }
  chapters.forEach((chapter, i) => assert.equal(waves[(i + 1) * chapterSize - 1].at(-1), chapter.kind));
});
test('Pippa leaps to a fixed spot and her landing can be jumped or sidestepped', () => {
  for (const dodge of ['none', 'jump', 'right']) {
    const b = duel(4),
      e = b.enemies[0];
    advance(b, 0.45);
    assert.equal(e.attack.special, 'hop');
    assert.ok(e.z > 155 && e.x > 420 && e.x < 720);
    const aim = e.attack.end;
    b.press(dodge);
    advance(b, 0.39);
    assert.equal(e.x, aim);
    assert.equal(e.z, 0);
    assert.equal(b.hero.hp, dodge === 'none' ? 89 : 100);
  }
});
test('Ripple fires two beats, resists between them and both can be jumped', () => {
  const b = duel(5),
    e = b.enemies[0];
  advance(b, 0.7);
  assert.equal(b.shots.length, 1);
  assert.equal(b.hit(e, 1, 1, true), false);
  assert.equal(e.attack.special, 'beat');
  advance(b, 0.31);
  assert.equal(b.shots.length, 2);
  b.press('jump');
  advance(b, 0.72);
  assert.equal(b.hero.hp, 100);
});
test('Honey never targets the boss, revives a KO or exceeds two casts', () => {
  const b = duel(6),
    e = b.enemies[0];
  for (let i = 0; i < 3; i++) {
    b.spawnRegular(1, 550, 20 + i);
    const ally = b.enemies.at(-1);
    ally.hp = 4;
    ally.stun = 30;
  }
  const [, boss, first, second] = b.enemies;
  boss.boss = true;
  boss.special = boss.nextBackup = 99;
  boss.hp = 1;
  advance(b, 0.1);
  assert.equal(e.attack.ally, first);
  b.hit(first, 99, 1, false);
  advance(b, 1);
  assert.equal(first.hp, 0);
  assert.equal(boss.hp, 1);
  advance(b, 3.1);
  assert.equal(second.hp, 20);
  assert.equal(e.heals, 0);
  advance(b, 3);
  assert.equal(second.hp, 20);
});
test('Wisp snapshots a column, catching vertical leaps but missing lateral movement', () => {
  for (const key of ['jump', 'left']) {
    const b = duel(7);
    advance(b, 0.61);
    assert.equal(b.enemies[0].attack.end, 720);
    b.press(key);
    advance(b, 0.45);
    assert.equal(b.hero.hp, key === 'jump' ? 88 : 100);
    assert.ok(b.effects.some((effect) => effect.type === 'beam' && effect.x === 720));
  }
});
test('all rival windups keep their attack, show resisted hits and still take damage', () => {
  for (const k of [4, 5, 6, 7]) {
    const b = duel(k),
      e = b.enemies[0];
    b.spawnRegular(1, 290, 11);
    b.enemies[1].hp = 10;
    advance(b, 0.08);
    const attack = e.attack;
    assert.ok(attack?.special);
    assert.equal(b.hit(e, 7, 1, true), false);
    assert.equal(e.hp, e.max - 7);
    assert.equal(e.attack, attack);
    assert.ok(b.effects.some((f) => f.type === 'resist'));
  }
});
test('dash trail shares a single pose, is bounded and expires after the dash', () => {
  const b = new Battle();
  b.hero.weapon = { kind: 4, uses: 2 };
  b.press('dash');
  advance(b, 0.15);
  const trail = b.effects.filter((e) => e.type === 'ghost');
  assert.ok(trail.length >= 3 && trail.length <= 5);
  assert.ok(trail.every((e) => e.trail === trail[0].trail && e.trail.kind === 4));
  advance(b, 0.17);
  assert.equal(
    b.effects.some((e) => e.type === 'ghost'),
    false,
  );
});
