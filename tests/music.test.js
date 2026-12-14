const test = require('node:test');
const assert = require('node:assert/strict');
const { Battle, chapters, chapterSize } = require('../combat.js');
const rock = require('../rock-music.js');

function bossWave(chapter) {
  return new Battle(undefined, { wave: (chapter + 1) * chapterSize, score: 0, kos: 0, maxCombo: 0 });
}

test('each stage keeps its own theme until the boss arrives and switches after reinforcements', () => {
  for (let chapter = 0; chapter < chapters.length; chapter++) {
    const b = bossWave(chapter);
    const theme = rock.stage(b);
    while (b.queue.length > 1) {
      b.spawn();
      assert.equal(rock.stage(b), theme);
    }
    b.enemies = [];
    b.spawn();
    const bossTheme = rock.stage(b);
    assert.equal(bossTheme.name, 'Nine Lives Left');
    assert.notEqual(theme, bossTheme);
    b.activeBoss.dead = 0.1;
    assert.equal(rock.stage(b), bossTheme);
    if (chapter + 1 < chapters.length) {
      b.nextWave();
      assert.notEqual(rock.stage(b), theme);
      assert.notEqual(rock.stage(b), bossTheme);
    }
  }
});

test('all six rock scores have complete measures and unique hooks and rhythms', () => {
  const b = bossWave(0);
  while (b.queue.length) b.spawn();
  const songs = [rock.title, ...chapters.map((_, i) => rock.stage(bossWave(i))), rock.stage(b)];
  assert.equal(new Set(songs.map((s) => JSON.stringify(s.hook))).size, 6);
  assert.equal(new Set(songs.map((s) => s.rhythm.join(''))).size, 6);
  for (const song of songs) {
    assert.ok(song.bpm > 0);
    assert.equal(song.hook.length, 8);
    assert.equal(song.bridge.length, 4);
    for (const row of [...song.hook, ...song.bridge]) {
      assert.equal(row.length, 9);
      assert.ok(row.every(Number.isFinite));
    }
    for (const part of song.rhythm) assert.match(part, /^[Xxm.-]{16}$/);
  }
});
