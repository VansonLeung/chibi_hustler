'use strict';

// Each row is a power-chord root followed by eight lead guitar notes (MIDI).
// A dash ties a note across the next eighth. Zero leaves space in the phrase.
// In the rhythm parts X rings out, x is clipped and m is palm-muted.
const rockMusic = (() => {
  const title = {
    name: 'Power Paws',
    bpm: 158,
    rhythm: ['X--.m.m.X--.x.x.', 'X---..X--.m.X---'],
    kick: [0, 3, 6, 8, 10, 14],
    hook: [
      '45 69 - 73 76 - 78 76 73',
      '40 71 - - 68 71 - 73 71',
      '42 69 73 76 - 78 - 81 -',
      '50 78 - 76 74 - 73 71 0',
      '45 69 - 73 76 - 78 76 81',
      '47 83 - 81 78 - 76 74 73',
      '50 74 - 78 - 76 74 73 71',
      '40 76 - - - 0 71 73 76',
    ],
    bridge: [
      '42 78 - - 76 73 - 69 -',
      '50 74 - 73 71 69 - - 0',
      '45 73 74 76 - 81 - 76 -',
      '40 80 - 76 - 71 73 74 76',
    ],
  };
  const stages = [
    {
      name: 'Rooftop Riot',
      bpm: 172,
      rhythm: ['X---x.x.X---x.x.', 'X-m.m.X-.mX-x.x.'],
      kick: [0, 2, 6, 8, 9, 14],
      hook: [
        '43 71 71 0 74 - 71 69 67',
        '50 69 - 66 - 0 69 71 69',
        '40 67 - 71 74 76 - 74 71',
        '48 72 - 71 69 67 - - 0',
        '43 71 71 0 74 - 79 78 74',
        '50 78 - 74 - 0 74 76 78',
        '48 79 - 76 74 72 - 74 76',
        '50 74 - - 0 69 71 72 74',
      ],
      bridge: [
        '40 76 - 71 - 67 - 71 74',
        '47 78 - 74 - 71 - - -',
        '48 76 74 72 - 67 71 72 -',
        '50 69 - 74 - 78 - 74 0',
      ],
    },
    {
      name: 'Rip Current',
      bpm: 132,
      swing: 0.23,
      rhythm: ['X--x..X--.m.x.m.', 'x..X--m.X--x..x.'],
      kick: [0, 3, 7, 10, 11],
      hook: [
        '42 66 - 0 69 71 72 73 -',
        '45 76 - 73 0 69 - 66 64',
        '47 66 0 69 - 71 - 74 73',
        '49 68 - - 0 61 64 65 -',
        '42 66 - 0 69 71 72 73 -',
        '40 76 - 71 - 0 68 71 73',
        '50 74 - 73 69 66 - 62 64',
        '49 65 68 73 - - 0 68 65',
      ],
      bridge: [
        '47 71 - 0 74 73 - 71 69',
        '42 73 - - 69 66 - 0 64',
        '50 66 69 74 - 78 - 76 74',
        '49 73 - 68 - 65 - - 0',
      ],
    },
    {
      name: 'Ember Festival',
      bpm: 150,
      rhythm: ['X--m.mX--m.mX--.', 'm.m.X--m.mX--.x.'],
      kick: [0, 3, 6, 9, 12, 15],
      hook: [
        '40 64 65 69 - 71 - 69 65',
        '41 72 - 71 69 65 - - 0',
        '40 64 65 69 - 71 72 76 -',
        '47 75 - 71 - 66 - 63 0',
        '45 69 - 71 72 76 - 72 71',
        '41 69 65 64 65 72 - 69 -',
        '50 74 - 72 69 65 - 69 72',
        '40 71 - - 65 64 - 0 71',
      ],
      bridge: [
        '48 76 - 72 71 67 - 64 0',
        '50 74 76 77 - 74 - 69 -',
        '41 77 - 76 72 69 65 64 65',
        '40 64 - - - 0 64 65 71',
      ],
    },
    {
      name: 'Crown of Stars',
      bpm: 164,
      rhythm: ['X---mmX---mmX---', 'X---X--.mmX---mm'],
      kick: [0, 2, 5, 6, 8, 10, 13, 14],
      hook: [
        '50 74 - 69 72 74 - 76 77',
        '46 77 - - 74 70 - 69 65',
        '41 69 - 72 - 77 - 81 -',
        '48 79 77 76 74 72 - - 0',
        '43 70 - 74 79 - 77 74 70',
        '50 69 - 74 - 77 76 74 72',
        '46 70 74 77 - 82 - 81 77',
        '45 76 - 73 - 69 - 73 76',
      ],
      bridge: [
        '43 79 - 77 74 70 - 74 -',
        '46 77 - 74 - 70 - - 0',
        '48 72 76 79 84 - 82 79 76',
        '45 81 - 76 73 69 - 0 73',
      ],
    },
  ];
  const boss = {
    name: 'Nine Lives Left',
    bpm: 184,
    rhythm: ['X-mmm.X-mmX-m.m.', 'mmX-mmX-.mm.X-x.'],
    kick: [0, 2, 3, 6, 8, 9, 10, 14, 15],
    hook: [
      '40 64 0 64 67 70 - 67 64',
      '41 65 0 65 69 72 - 71 69',
      '40 64 0 64 67 70 71 76 -',
      '46 77 - 76 70 - 67 65 0',
      '40 76 0 76 79 82 - 79 76',
      '48 79 0 76 72 - 71 67 64',
      '41 65 69 72 77 - 76 72 69',
      '47 71 - 75 78 - 75 71 0',
    ],
    bridge: [
      '45 69 - 72 76 81 - 79 76',
      '48 79 - 76 72 67 - 72 -',
      '41 77 - 76 72 69 65 64 65',
      '47 66 - 63 - 59 0 63 66',
    ],
  };
  for (const song of [title, ...stages, boss]) {
    for (const part of ['hook', 'bridge']) {
      song[part] = song[part].map((row) => row.split(' ').map((n) => (n === '-' ? -1 : Number(n))));
    }
  }

  // Render a small, reusable instrument bank once. Combat only schedules
  // buffer sources, even during a double-kick fill or a two-guitar harmony.
  function instruments(ctx) {
    const rate = 32000,
      tau = 2 * Math.PI;
    let seed = 73;
    function noise() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 2147483648 - 1;
    }
    function sample(seconds, voice, channels = 1) {
      const length = Math.round(rate * seconds);
      const buffer = ctx.createBuffer(channels, length, rate);
      for (let channel = 0; channel < channels; channel++) {
        const data = buffer.getChannelData(channel),
          next = voice(channel);
        let peak = 0;
        for (let i = 0; i < length; i++) {
          data[i] = next(i / rate) * Math.min(1, (length - 1 - i) / 800);
          peak = Math.max(peak, Math.abs(data[i]));
        }
        for (let i = 0; i < length; i++) data[i] /= peak;
      }
      return buffer;
    }

    // A picked string has notches at the pick and pickup positions. Read a
    // table of those harmonics, then roll off the high end as the note decays.
    function string(midi, pick, offset, vibrato) {
      const wave = new Float32Array(1024);
      const hz = 440 * 2 ** ((midi - 69) / 12);
      for (let k = 1; k <= Math.min(36, 10000 / hz); k++) {
        const level = (Math.sin(Math.PI * k * pick) * Math.sin(Math.PI * k * 0.21)) / k;
        for (let j = 0; j < wave.length; j++) wave[j] += level * Math.sin((tau * k * j) / wave.length);
      }
      let phase = 0,
        tone = 0;
      return (time) => {
        const t = time - offset;
        if (t < 0) return 0;
        const bend = 0.013 * Math.exp(-t * 34) + vibrato * Math.min(1, t * 4) * Math.sin(34 * t);
        phase = (phase + ((hz * 1024) / rate) * (1 + bend)) % 1024;
        const i = phase | 0;
        const value = wave[i] + (wave[(i + 1) % 1024] - wave[i]) * (phase - i);
        tone += (value - tone) * (0.12 + 0.7 / (1 + t * 14));
        return tone * Math.min(1, t * 480);
      };
    }
    function guitar(kind) {
      const bass = kind === 'bass',
        lead = kind === 'lead',
        muted = kind === 'mute',
        chord = !bass && !lead;
      return sample(
        muted ? 0.32 : 2.35,
        (channel) => {
          const root = bass ? 33 : lead ? 72 : 45 + (channel ? 0.045 : -0.045);
          const pick = bass ? 0.24 : lead ? 0.19 : channel ? 0.145 : 0.1;
          const offset = channel ? 0.009 : 0;
          const low = string(root, pick, offset, lead ? 0.005 : 0);
          const fifth = chord && string(root + 7, pick, offset + 0.004, 0);
          const octave = chord && string(root + 12, pick, offset + 0.008, 0);
          let dc = 0,
            mid = 0,
            cone = 0,
            air = 0;
          return (t) => {
            let v = low(t);
            if (chord) v += 0.85 * fifth(t) + 0.58 * octave(t);
            v += noise() * 0.085 * Math.exp(-180 * t);
            v *= Math.exp(-t * (muted ? 24 : bass ? 2.4 : 1.45));
            // Amp drive, DC blocking and two stages of speaker roll-off.
            const drive = v * (bass ? 3 : lead ? 11 : 8);
            const amp = drive / (1 + Math.abs(drive));
            dc += (amp - dc) * (bass ? 0.005 : 0.022);
            mid += (amp - dc - mid) * 0.16;
            cone += (amp - dc + 0.55 * mid - cone) * (bass ? 0.21 : 0.52);
            air += (cone - air) * (muted ? 0.28 : 0.48);
            return air;
          };
        },
        chord ? 2 : 1,
      );
    }
    function drum(hz, fall, decay, snap) {
      return sample(0.55, () => (t) => {
        const phase = tau * (hz * t + (fall * (1 - Math.exp(-t * 54))) / 54);
        return (
          (Math.sin(phase) + 0.18 * Math.sin(1.52 * phase)) * Math.exp(-t * decay) +
          noise() * snap * Math.exp(-t * 290)
        );
      });
    }
    function cymbal(seconds, decay) {
      return sample(seconds, () => {
        let low = 0,
          mid = 0;
        return (t) => {
          const n = noise();
          low += 0.72 * (n - low);
          mid += 0.47 * (n - low - mid);
          return (n - low - mid) * Math.exp(-t * decay) * (1 + 0.14 * Math.sin(83 * t));
        };
      });
    }
    return {
      power: guitar('power'),
      mute: guitar('mute'),
      lead: guitar('lead'),
      bass: guitar('bass'),
      kick: drum(53, 163, 13, 0.36),
      tom: drum(119, 49, 10, 0.16),
      snare: sample(0.4, () => {
        let previous = 0;
        return (t) => {
          const n = noise(),
            wire = n - previous * 0.58;
          previous = n;
          const body =
            Math.sin(tau * (182 * t + 1 - Math.exp(-72 * t))) + 0.45 * Math.sin(tau * 331 * t);
          return wire * Math.exp(-18 * t) + body * Math.exp(-27 * t);
        };
      }),
      hat: cymbal(0.11, 44),
      open: cymbal(0.42, 10),
      crash: cymbal(1.65, 3.1),
    };
  }

  let bank, active;
  function band(ctx, song, startStep) {
    bank ??= instruments(ctx);
    const tick = 15 / song.bpm;
    const master = ctx.createGain(),
      delay = ctx.createDelay(),
      wet = ctx.createGain();
    master.gain.value = song === title ? 0.86 : 0.58;
    master.connect(ctx.destination);
    delay.delayTime.value = 3 * tick;
    wet.gain.value = song === stages[1] ? 0.26 : 0.16;
    delay.connect(wet).connect(master);

    function play(name, time, level, pitch = 0, length = 0) {
      const source = ctx.createBufferSource(),
        env = ctx.createGain();
      source.buffer = bank[name];
      const rate = 2 ** (pitch / 12);
      source.playbackRate.value = rate;
      env.gain.value = level;
      source.connect(env).connect(master);
      if (name === 'lead') env.connect(delay);
      source.start(time);
      if (length) {
        const end = time + Math.min(length, source.buffer.duration / rate);
        env.gain.setValueAtTime(level, end - Math.min(0.045, length / 3));
        env.gain.linearRampToValueAtTime(0, end);
        source.stop(end + 0.002);
      }
    }

    function step(n, time, fever) {
      const bar = (n >> 4) % 32,
        i = n % 16,
        beat = i >> 1;
      const verse = bar >= 8 && bar < 12,
        chorus = bar >= 16 && bar < 24,
        breakdown = bar >= 24 && bar < 28;
      const bridge = (bar >= 12 && bar < 16) || breakdown;
      const row = bridge ? song.bridge[bar % 4] : song.hook[bar % 8];
      const root = row[0];
      const rhythm = breakdown ? 'X-------..X-x...' : verse ? 'm.m.m.X-m.m.m.x.' : song.rhythm[bar % 2];
      const fill = bar % 8 === 7 && i >= 10;
      const accent = bar % 4 === 0 && i === 0;

      if (accent || (chorus && i === 8 && bar % 2 === 1)) play('crash', time, 0.115);
      if (fill) {
        if (i < 12) play('snare', time, 0.19);
        else play('tom', time, 0.132, 10 - (i - 12) * 5);
      } else {
        if (breakdown ? i === 8 : i % 8 === 4) play('snare', time + 0.004, 0.225);
        if (!accent && i % 2 === 0) {
          const open = i === 14 || (chorus && i % 4 === 2) || (song === stages[1] && i === 6);
          play(open ? 'open' : 'hat', time, open ? 0.079 : i % 4 ? 0.055 : 0.071, i % 4 ? -1 : 1);
        }
        if (bar % 4 === 3 && i === 15) play('snare', time, 0.125, 2);
      }
      if ((breakdown ? [0, 3, 6, 10, 12] : song.kick).includes(i) || (fever && i % 4 === 2))
        play('kick', time, 0.178);
      if (fever && i % 4 === 3) play('hat', time, 0.054, 3);

      const pick = rhythm[i];
      if (pick === 'm') play('mute', time, 0.105, root - 45, tick * 1.32);
      if (pick === 'X' || pick === 'x') {
        let hold = 1;
        while (rhythm[i + hold] === '-') hold++;
        play(
          'power',
          time,
          pick === 'X' ? 0.098 : 0.085,
          root - 45,
          tick * (hold + (pick === 'x' ? 0.14 : 0.72)),
        );
      }
      if (i % 2 === 0 && (!breakdown || i % 4 === 0)) {
        const offset =
          bar % 4 === 3 && i === 14 ? 7 : song === stages[1] && (i === 6 || i === 12) ? 12 : 0;
        play(
          'bass',
          time,
          i % 4 === 0 ? 0.119 : 0.097,
          root - 12 + offset - 33,
          tick * (breakdown ? 3.8 : 1.95),
        );
      }

      // Leave four bars to the rhythm section, then bring the hook back
      // with an octave double and a final run of picked arpeggios.
      if (verse || i % 2) return;
      const note = row[beat + 1];
      if (note > 0) {
        let hold = 1;
        while (row[beat + hold + 1] === -1) hold++;
        const length = tick * (2 * hold - 0.12);
        play('lead', time, 0.084, note - 72, length);
        if ((chorus || fever) && note >= 69) play('lead', time + 0.012, 0.038, note - 84, length);
      }
      if (bar >= 28 || (fever && i % 4 === 2)) {
        const arp = [12, 19, 24, 19, 12, 19, 24, 31][beat];
        play('lead', time + tick, 0.046, root + arp - 72, tick * 0.94);
      }
    }

    let next = ctx.currentTime + 0.018,
      cursor = startStep;
    return {
      song,
      schedule(fever) {
        next = Math.max(next, ctx.currentTime);
        while (next < ctx.currentTime + 0.16) {
          step(cursor, next + (cursor % 2 ? tick * (song.swing || 0) : 0), fever);
          cursor = (cursor + 1) % 512;
          next += tick;
        }
      },
      fade() {
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.018);
        setTimeout(() => master.disconnect(), 150);
        // Skip back over notes queued ahead of the pause.
        return (cursor + 512 - Math.round((next - ctx.currentTime) / tick)) % 512;
      },
    };
  }

  let pausedSong,
    position = 0;
  function update(ctx, song, fever = false) {
    if (active && (!ctx || song !== active.song)) {
      pausedSong = active.song;
      position = active.fade();
      active = null;
    }
    if (!song) pausedSong = null;
    if (!ctx || !song) return;
    active ??= band(ctx, song, pausedSong === song ? position : 0);
    active.schedule(fever);
  }
  function stage(battle) {
    // The boss is the last scheduled spawn. Keep its theme through the
    // remaining reinforcements instead of restarting the arena intro.
    return battle.bossWave && !battle.queue.length ? boss : stages[battle.chapter];
  }
  return { title, stage, update };
})();
if (typeof module !== 'undefined') module.exports = rockMusic;
