const test = require('node:test');
const assert = require('node:assert/strict');
const { Battle } = require('../combat.js');

function duel() {
  const b = new Battle(undefined, null, () => 0.99);
  b.enemies = [];
  b.spawnTime = 100;
  b.spawnRegular(1, 350, 1);
  return b;
}

function advance(b, seconds) {
  for (let i = 0; i < Math.round(seconds * 120); i++) b.tick(1 / 120);
}

test('light hits alternate expressions separately per fighter and outlast the flash', () => {
  const b = duel(),
    e = b.enemies[0];
  b.hit(e, 4, 1, false);
  assert.equal(e.expression, 'wince');
  advance(b, 0.2);
  assert.equal(e.flash, 0);
  assert.equal(e.expression, 'wince');
  b.hit(e, 4, 1, false);
  assert.equal(e.expression, 'startled');
  b.hit(b.hero, 5, -1, false);
  assert.equal(b.hero.expression, 'wince');
  advance(b, 0.4);
  assert.equal(e.expression, '');
  assert.equal(b.hero.expression, '');
});

test('an avoided hit never triggers or replaces a reaction', () => {
  const b = duel(),
    p = b.hero;
  b.action('dash', 1);
  b.hit(p, 20, -1, true);
  assert.equal(p.expression, '');
  advance(b, 0.7);
  b.hit(p, 12, -1, true);
  assert.equal(p.expression, 'ouch');
  advance(b, 0.15);
  const remaining = p.expressionTime;
  b.hit(p, 50, 1, false);
  assert.equal(p.expression, 'ouch');
  assert.equal(p.expressionTime, remaining);
  advance(b, 0.5);
  assert.equal(p.expression, '');
});

test('elites, bosses and regular rivals grit their teeth without losing their attack', () => {
  const b = duel();
  b.spawnRegular(3, 1000, 2, 'blink');
  b.spawnRegular(1, 1200, 3);
  b.enemies[2].boss = true;
  for (const e of b.enemies) {
    const attack = (e.attack = { wind: 1, t: 0, impact: !!e.boss });
    b.hit(e, 8, -1, true);
    assert.equal(e.expression, 'grit');
    assert.equal(e.attack, attack);
    assert.equal(e.stun, 0);
    b.hit(e, e.hp, -1, false);
    assert.equal(e.expression, 'dizzy');
    assert.ok(e.dead);
  }
});

test('a lethal hit overrides all other reactions and persists during the knockout', () => {
  const b = duel();
  b.hit(b.hero, 100, 1, true);
  advance(b, 0.47);
  assert.equal(b.hero.expression, 'dizzy');
  assert.equal(b.outcome, 'lost');
});
