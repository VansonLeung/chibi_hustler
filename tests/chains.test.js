const test = require('node:test');
const assert = require('node:assert/strict');
const { Battle } = require('../combat.js');

const keys = { J: 'light', K: 'heavy', L: 'dash', W: 'jump' };
function arena(resist = false, kind = 0) {
  const b = new Battle(undefined, null, () => (resist ? 0 : 0.99));
  b.enemies = [];
  b.spawnTime = 100;
  if (kind) b.hero.weapon = { kind, uses: 3 };
  return b;
}
function target(b, x) {
  b.spawnRegular(1, x, b.enemies.length + 1);
  const e = b.enemies.at(-1);
  e.hp = e.max = 2000;
  e.wait = 30;
  return e;
}
function frames(b, n) {
  for (let i = 0; i < n; i++) b.tick(1 / 120);
}
function tap(b, key) {
  b.press(keys[key]);
  b.held.clear();
  frames(b, 1);
}
function chain(b, seq) {
  let last;
  for (const key of seq) {
    tap(b, key);
    const p = b.hero;
    if (key === 'J' || key === 'K') {
      assert.ok(p.attack, seq);
      last = p.attack.move;
    }
    for (let i = 0; i < 160 && (p.attack || p.dash || b.freeze > 0); i++) frames(b, 1);
    assert.ok(!p.attack && !p.dash);
  }
  return last;
}

test('each new paw chain connects against a launched or resisting rival, even in Fever', () => {
  for (const [sequence, move, hits] of [
    ['KK', 'meteor', 2],
    ['KJK', 'heel', 3],
    ['JKJ', 'slide', 3],
    ['JKJK', 'rocket', 5],
    ['JKK', 'tremor', 4],
    ['LJK', 'aftershock', 2],
    ['WJJ', 'wheel', 3],
    ['JJKJK', 'starfall', 6],
  ]) {
    for (const resist of [false, true])
      for (const fever of [0, 6]) {
        const b = arena(resist);
        const e = target(b, sequence[0] === 'L' ? 1050 : 829);
        b.fever = fever;
        assert.equal(chain(b, sequence), move);
        assert.equal(b.combo, hits, sequence);
        if (resist) assert.equal(e.stun, 0);
        if (move === 'starfall' || move === 'heel') assert.equal(b.hero.z, 0);
        assert.ok(b.effects.every((e) => Number.isFinite(e.x) && Number.isFinite(e.y)));
      }
  }
});

test('all six gear follow-ups work on the last charge and leave no stale chain', () => {
  const names = ['crescent', 'relay', 'pop', 'fullMoon', 'crosswind', 'chorus'];
  for (const [index, move] of names.entries()) {
    const b = arena(true, index + 1);
    const e = target(b, 835);
    b.hero.weapon.uses = 2;
    assert.equal(chain(b, 'JK'), move);
    assert.equal(b.hero.weapon, null);
    assert.equal(b.combo, move === 'relay' || move === 'fullMoon' ? 3 : 2, move);
    assert.equal(e.stun, 0);
    assert.equal(chain(b, 'J'), 'jab');
  }
});
test('Crosswind hits both sides and Star Relay pierces the front row', () => {
  for (const kind of [2, 5]) {
    const b = arena(true, kind);
    const close = target(b, 880),
      far = target(b, kind === 2 ? 1050 : 460);
    chain(b, 'JK');
    frames(b, 30);
    assert.equal(close.max - close.hp, kind === 2 ? 77 : 67);
    assert.equal(far.max - far.hp, kind === 2 ? 50 : 43);
  }
});
test('Chorus pulls staggered rivals and leaves a winding-up rival in place', () => {
  const b = arena(false, 6);
  const a = target(b, 1020),
    e = target(b, 415);
  e.attack = { t: 0, wind: 2, len: 2.3, kind: 0, impact: false };
  chain(b, 'JK');
  assert.ok(a.x < 900);
  assert.equal(e.x, 415);
  assert.equal(e.hp, e.max - 42);
  assert.ok(e.attack && !e.stun);
});
test('late input is buffered, while a hit or timeout closes the follow-up window', () => {
  const b = arena();
  tap(b, 'K');
  frames(b, 38);
  tap(b, 'K');
  assert.equal(b.hero.attack.move, 'upper');
  frames(b, 20);
  assert.equal(b.hero.attack.move, 'meteor');
  for (const interrupted of [false, true]) {
    const b = arena();
    chain(b, 'JKJ');
    if (interrupted) b.hit(b.hero, 5, 1, false);
    frames(b, interrupted ? 35 : 50);
    tap(b, 'K');
    assert.equal(b.hero.attack.move, 'upper');
  }
});
