const test = require('node:test');
const assert = require('node:assert/strict');
const { Battle, waves, chapters, chapterSize } = require('../combat.js');

function advance(b, seconds) {
  for (let i = 0; i < Math.round(120 * seconds) && !b.result; i++) b.tick(1 / 120);
}
test('leap, midair dash, cooldown, landing', () => {
  const b = new Battle();
  b.press('jump');
  advance(b, 0.2);
  assert.ok(b.hero.z > 100);
  b.press('dash');
  advance(b, 0.18);
  assert.ok(b.hero.x > 990 && b.hero.z > 100);
  b.held.delete('dash');
  b.press('dash');
  advance(b, 0.38);
  assert.equal(b.hero.dash, 0);
  assert.equal(b.hero.z, 0);
});
test('a tap within 120 ms of recovery queues the next hit', () => {
  const b = new Battle();
  b.press('light');
  b.held.clear();
  advance(b, 0.18);
  b.press('heavy');
  b.held.clear();
  advance(b, 0.12);
  assert.ok(b.hero.attack.heavy);
});
test('pick up, fire and throw the star blaster', () => {
  const b = new Battle();
  b.hero.x = 1035;
  b.press('gear');
  advance(b, 0.03);
  assert.equal(b.hero.weapon.kind, 2);
  b.held.clear();
  b.press('light');
  advance(b, 0.1);
  assert.equal(b.hero.weapon.uses, 7);
  assert.equal(b.shots[0].type, 'star');
  b.held.clear();
  advance(b, 0.27);
  b.press('gear');
  advance(b, 0.02);
  assert.equal(b.hero.weapon, null);
  assert.ok(b.shots.some((s) => s.type === 'throw'));
});
test('an unresisted heavy hit disarms an armed rival and launches them', () => {
  const b = new Battle(undefined, null, () => 0.9);
  b.nextWave();
  const rival = b.enemies.find((e) => e.kind === 3);
  rival.x = b.hero.x + 105;
  b.press('heavy');
  advance(b, 0.28);
  assert.ok(rival.hp > 0 && rival.z > 0);
  assert.equal(rival.weapon, null);
  assert.equal(b.drops.length, 3);
});
test('boss shock only hits near the ground', () => {
  for (const jump of [true, false]) {
    const b = new Battle();
    b.wave = 4;
    b.nextWave();
    b.queue = [3];
    b.enemies = [];
    b.spawn();
    b.enemies[0].special = 0;
    advance(b, 0.65);
    if (jump) b.press('jump');
    advance(b, 0.4);
    assert.equal(b.hero.hp, jump ? 100 : 78);
  }
});
test('an idle run ends in defeat', () => {
  const b = new Battle();
  advance(b, 60);
  assert.equal(b.result, 'lost');
});
test('can finish all 20 waves through movement and combat inputs', () => {
  let seed = 1;
  const b = new Battle(undefined, null, () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  });
  const seen = new Set();
  const backup = new Set();
  let feverSeen = false;
  for (let i = 0; i < 4500 && !b.result; i++) {
    const p = b.hero;
    const foes = b.enemies
      .filter((e) => !e.dead)
      .sort((a, o) => Math.abs(a.x - p.x) - Math.abs(o.x - p.x));
    const e = foes[0];
    b.held.clear();
    if (e) {
      if (b.activeBoss) {
        seen.add(b.stage.boss);
        for (const rival of foes) if (!rival.boss) backup.add(rival);
      }
      feverSeen ||= b.fever > 0;
      const dx = e.x - p.x;
      const incoming =
        foes.some(
          (f) =>
            f.attack &&
            !f.attack.impact &&
            f.attack.wind - f.attack.t < 0.16 &&
            (Math.abs(f.x - p.x) < 195 || f.attack.special),
        ) || b.shots.some((s) => s.enemy && Math.abs(s.x - p.x) < 139 && (p.x - s.x) * s.vx > 0);
      if (incoming && !p.cool && !p.inv) {
        b.press(dx > 0 ? 'right' : 'left');
        b.press('dash');
      } else {
        if (Math.abs(dx) > (p.weapon?.kind === 2 ? 370 : 134)) b.press(dx > 0 ? 'right' : 'left');
        if (Math.abs(dx) < 176 || p.weapon?.kind === 2) b.press('heavy');
        if (!p.weapon && b.near()) b.press('gear');
      }
    }
    advance(b, 16 / 120);
  }
  assert.equal(b.result, 'won');
  assert.ok(backup.size >= chapters.length);
  assert.equal(b.kos, waves.flat().length + backup.size);
  assert.deepEqual(
    [...seen],
    chapters.map((c) => c.boss),
  );
  assert.ok(feverSeen && b.score > 0);
});
function tap(b, key) {
  b.press(key);
  b.held.delete(key);
  b.tick(1 / 120);
}
test('unarmed light chains have three heavy branches and a two-hit tailspin', () => {
  for (const [count, end] of ['upper', 'sweep', 'rising', 'crush', 'spin'].entries()) {
    const b = new Battle(undefined, null, () => 0.9);
    for (let i = 0; i < Math.min(count, 3); i++) {
      tap(b, 'light');
      assert.equal(b.hero.attack.move, ['jab', 'kick', 'cross'][i]);
      advance(b, 0.26);
    }
    tap(b, count === 4 ? 'light' : 'heavy');
    assert.equal(b.hero.attack.move, end);
    if (count >= 3) {
      const e = b.enemies[0];
      e.wait = 1;
      e.x = b.hero.x + 76 * b.hero.face;
      e.max = e.hp = 200;
      advance(b, 0.5);
      assert.equal(b.combo, 2);
      assert.ok(e.z > 0);
    }
  }
});
test('air attacks, ground impact and dash follow-up have distinct states', () => {
  for (const [first, key, move] of [
    ['jump', 'light', 'air'],
    ['jump', 'heavy', 'dive'],
    ['dash', 'light', 'blitz'],
  ]) {
    const b = new Battle();
    tap(b, first);
    advance(b, 0.21);
    tap(b, key);
    assert.equal(b.hero.attack.move, move);
    advance(b, 0.18);
    if (move === 'dive') assert.equal(b.hero.z, 0);
  }
});
test('gear changes the heavy attack and consumes two charges', () => {
  for (const [x, move, uses] of [
    [405, 'orbit', 10],
    [1035, 'nova', 6],
  ]) {
    const b = new Battle();
    b.hero.x = x;
    tap(b, 'gear');
    tap(b, 'heavy');
    advance(b, 0.16);
    assert.equal(b.hero.attack.move, move);
    assert.equal(b.hero.weapon.uses, uses);
    if (move === 'nova') assert.equal(b.shots.length, 3);
  }
});
function bossFight(chapter, pattern = 0) {
  const b = new Battle();
  b.wave = (chapter + 1) * chapterSize - 1;
  b.nextWave();
  b.enemies = [];
  b.queue = [waves[b.wave - 1].at(-1)];
  b.spawn();
  const boss = b.enemies[0];
  assert.equal(boss.kind, b.stage.kind);
  boss.x = 440;
  boss.pattern = pattern;
  b.charge(boss);
  return b;
}
test('Echo marks fixed lanes and alternates with a traveling pulse', () => {
  const b = bossFight(1);
  assert.equal(b.enemies[0].attack.special, 'rain');
  b.press('right');
  advance(b, 0.37);
  b.clear();
  advance(b, 0.85);
  assert.equal(b.hero.hp, 100);
  const pulse = bossFight(1, 1);
  advance(pulse, 0.88);
  assert.equal(pulse.shots.length, 2);
  advance(pulse, 0.4);
  assert.equal(pulse.hero.hp, 83);
});
test('Kohaku rush crosses the arena and can be leapt over', () => {
  for (const jump of [false, true]) {
    const b = bossFight(2);
    advance(b, 0.62);
    if (jump) tap(b, 'jump');
    advance(b, 0.65);
    assert.equal(b.hero.hp, jump ? 100 : 81);
    assert.ok(b.enemies[0].x > 1200);
  }
});
test('Selene leaves an open lane for the eclipse attack', () => {
  const b = bossFight(3);
  const a = b.enemies[0].attack;
  assert.equal(a.special, 'eclipse');
  b.hero.x = a.safe;
  advance(b, 1.25);
  assert.equal(b.hero.hp, 100);
  const unsafe = bossFight(3);
  advance(unsafe, 1.25);
  assert.equal(unsafe.hero.hp, 76);
});
test('chapter retry rolls back only the unfinished chapter', () => {
  const b = new Battle();
  b.wave = 10;
  b.kos = 82;
  b.score = 135000;
  b.maxCombo = 23;
  b.nextWave();
  b.score += 250;
  b.kos++;
  b.maxCombo++;
  const retry = new Battle(undefined, b.checkpoint);
  assert.equal(retry.wave, 11);
  assert.equal(retry.hero.hp, 100);
  assert.equal(retry.score, 135000);
  assert.equal(retry.kos, 82);
  assert.equal(retry.maxCombo, 23);
  assert.equal(retry.stage.name, 'Foxfire Shrine');
});

function assertResists(b, enemy) {
  const { hp, attack, weapon, vx, vz, stun, cannon } = enemy;
  const effectStart = b.effects.length;
  const { combo, score } = b;
  assert.equal(b.hit(enemy, 3, 1, true), false);
  assert.equal(enemy.hp, hp - 3);
  assert.equal(b.combo, combo + 1);
  assert.ok(b.score > score);
  assert.equal(enemy.attack, attack);
  assert.equal(enemy.weapon, weapon);
  assert.deepEqual([enemy.vx, enemy.vz, enemy.stun, enemy.cannon], [vx, vz, stun, cannon]);
  assert.equal(b.freeze, 0);
  assert.ok(enemy.flash > 0);
  assert.deepEqual(
    b.effects.slice(effectStart).map((effect) => effect.type),
    ['burst', 'resist', 'label'],
  );
}

test('all bosses resist in neutral, normal attacks, special windups and recovery', () => {
  for (const [i, chapter] of chapters.entries()) {
    for (const pattern of chapter.moves.keys()) {
      const b = bossFight(i, pattern);
      b.random = () => assert.fail('Boss resistance must not need a random roll');
      const e = b.enemies[0];
      assertResists(b, e);
      e.attack.t = e.attack.wind + 0.05;
      e.attack.impact = true;
      assertResists(b, e);
      e.attack = null;
      assertResists(b, e);
      e.x = b.hero.x - 94;
      e.wait = 0;
      b.enemyStep(e, 1 / 120);
      assert.ok(e.attack && !e.attack.special);
      assertResists(b, e);
      e.attack.impact = true;
      assertResists(b, e);
    }
  }
});
test('all regular windups finish on schedule even when struck', () => {
  for (const kind of [1, 2, 3, 'rush']) {
    const b = new Battle(undefined, null, () => 0.99);
    b.enemies = [];
    b.queue = [kind === 'rush' ? 1 : kind];
    b.spawn();
    const e = b.enemies[0];
    e.wait = 0;
    e.sprinter = kind === 'rush';
    e.x = b.hero.x - (e.sprinter || kind === 2 ? 300 : 95);
    b.enemyStep(e, 1 / 120);
    const attack = e.attack;
    assert.ok(attack);
    attack.t = attack.wind - 0.004;
    assertResists(b, e);
    b.tick(1 / 120);
    assert.equal(e.attack, attack);
    assert.equal(attack.impact, true);
    if (kind === 'rush') advance(b, 0.22);
    if (kind === 2) assert.equal(b.shots.length, 1);
    else assert.ok(b.hero.hp < 100);
  }
});
test('regular enemies roll independently per hit outside windup, including recovery', () => {
  const rolls = [0.2499, 0.25];
  const b = new Battle(undefined, null, () => rolls.shift());
  const e = b.enemies[0];
  e.attack = { impact: true };
  assertResists(b, e);
  assert.equal(b.hit(e, 3, 1, true), true);
  assert.equal(e.attack, null);
  assert.ok(e.stun > 0 && e.vz > 0 && e.vx > 0);
  assert.equal(rolls.length, 0);
});
test('a resisted Sky Claw cannot relaunch a previously staggered rival', () => {
  const b = new Battle(undefined, null, () => 0);
  const e = b.enemies[0];
  e.stun = 0.1;
  e.x = b.hero.x + 80;
  e.hp = e.max = 100;
  b.strike(b.hero, { move: 'rising', heavy: true, kind: 0 });
  assert.equal(e.hp, 46);
  assert.equal(e.vz, 0);
  assert.equal(e.stun, 0.1);
});
test('resistance never protects the player or prevents a knockout', () => {
  const b = bossFight(0);
  b.random = () => 0;
  const e = b.enemies[0];
  b.hit(e, e.hp, 1, true);
  assert.ok(e.dead);
  assert.equal(e.attack, null);
  assert.equal(e.weapon, null);
  assert.equal(b.kos, 1);
  b.hit(b.hero, 5, -1, true);
  assert.ok(b.hero.stun > 0 && b.hero.vx < 0 && b.hero.vz > 0);
});

test('resisted light hits still show sparks, damage, and the shield without pausing the attack', () => {
  const b = bossFight(0);
  const boss = b.activeBoss;
  const t = boss.attack.t;
  b.hit(boss, 16, 1, false);
  assert.ok(b.effects.some((e) => e.type === 'burst' && !e.force));
  assert.ok(b.effects.some((e) => e.type === 'label' && e.text === '16'));
  assert.ok(b.effects.some((e) => e.type === 'resist'));
  b.tick(1 / 120);
  assert.ok(boss.flash > 0 && boss.attack.t > t);
  assert.equal(boss.stun, 0);
});

test('each boss brings a regular rival and replenishes a capped pair until KO', () => {
  for (const i of chapters.keys()) {
    const b = bossFight(i);
    b.hero.inv = 100;
    const boss = b.activeBoss;
    const regular = () => b.enemies.filter((e) => !e.boss && !e.dead);
    assert.equal(regular().length, 1);
    const first = regular()[0];
    assert.equal(first.kind, 1);
    const delay = boss.nextBackup - b.waveTime;
    assert.ok(delay >= 3 && delay <= 4.5);
    advance(b, delay - 0.1);
    assert.equal(regular().length, 1);
    advance(b, 0.2);
    assert.equal(regular().length, 2);
    advance(b, delay + 0.1);
    assert.equal(regular().length, 2);
    b.hit(first, 1000, 1, true);
    advance(b, 0.7);
    assert.equal(regular().length, 2);
    assert.ok(!regular().includes(first));
    const survivor = regular()[1];
    b.hit(boss, 1000, 1, true);
    b.hit(regular()[0], 1000, 1, true);
    advance(b, delay + 1);
    assert.equal(b.activeBoss, undefined);
    assert.deepEqual(regular(), [survivor]);
    assert.equal(b.breakTime, 0);
    b.hit(survivor, 1000, 1, true);
    advance(b, 3);
    if (i === chapters.length - 1) assert.equal(b.result, 'won');
    else assert.equal(b.wave, (i + 1) * chapterSize + 1);
  }
});
