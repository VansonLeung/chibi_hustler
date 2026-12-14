'use strict';

// Each bar holds a bass root, a keyboard voicing and an eighth-note phrase.
// The second pass adds a higher answer, arpeggio and drum fills.
const titleMusic = (() => {
  const songs = [
    {
      name: 'Sunset Shuffle',
      bpm: 118,
      bars: [
        [38, [57, 61, 64, 66], [78, 0, 81, 83, 0, 81, 78, 76]],
        [35, [57, 59, 62, 66], [74, 0, 78, 0, 81, 78, 0, 74]],
        [43, [55, 59, 62, 66], [71, 74, 78, 0, 79, 0, 78, 74]],
        [33, [55, 59, 61, 64], [76, 0, 0, 73, 76, 78, 0, 81]],
        [42, [57, 61, 64, 69], [85, 0, 81, 0, 78, 76, 0, 73]],
        [35, [57, 59, 62, 66], [74, 78, 81, 83, 0, 0, 81, 78]],
        [40, [55, 59, 62, 66], [79, 0, 78, 74, 0, 71, 74, 78]],
        [33, [55, 57, 61, 64], [76, 0, 73, 0, 69, 0, 73, 76]],
      ],
      answer: [
        [83, 0, 86, 85, 0, 81, 78, 0],
        [79, 0, 83, 81, 0, 78, 74, 76],
        [78, 0, 74, 0, 71, 74, 76, 79],
        [78, 76, 73, 0, 74, 0, 0, 0],
      ],
    },
    {
      name: 'Neon Drift',
      bpm: 94,
      bars: [
        [33, [55, 60, 64, 71], [76, 0, 0, 72, 71, 0, 69, 0]],
        [41, [57, 60, 64, 67], [67, 0, 69, 72, 0, 0, 76, 79]],
        [36, [55, 59, 62, 64], [81, 0, 79, 0, 0, 76, 74, 0]],
        [31, [53, 57, 59, 62], [71, 74, 0, 0, 67, 0, 0, 0]],
        [38, [53, 57, 60, 64], [69, 0, 72, 74, 76, 0, 0, 72]],
        [40, [55, 59, 62, 67], [71, 0, 67, 0, 64, 0, 67, 71]],
        [41, [57, 60, 64, 67], [72, 0, 76, 79, 0, 81, 0, 79]],
        [40, [56, 59, 62, 64], [76, 0, 74, 0, 71, 0, 68, 0]],
      ],
      answer: [
        [81, 0, 0, 79, 77, 0, 76, 0],
        [74, 0, 71, 67, 0, 0, 71, 0],
        [72, 76, 0, 79, 0, 76, 72, 0],
        [71, 0, 68, 0, 69, 0, 0, 0],
      ],
    },
  ];
  let active;
  const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

  function band(ctx, index) {
    const song = songs[index],
      tick = 60 / song.bpm / 4;
    const master = ctx.createGain(),
      echo = ctx.createDelay(),
      wet = ctx.createGain();
    master.gain.value = 0.73;
    master.connect(ctx.destination);
    echo.delayTime.value = tick * 3;
    wet.gain.value = index ? 0.24 : 0.16;
    echo.connect(wet).connect(master);
    // A short filtered noise sample for the hi-hats and snare.
    const noise = ctx.createBuffer(1, Math.ceil(0.16 * ctx.sampleRate), ctx.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = 2 * Math.random() - 1;
    const high = ctx.createBiquadFilter();
    high.type = 'highpass';
    high.frequency.value = 4400;
    high.connect(master);

    function play(node, out, time, length, level, attack = 0.006) {
      const env = ctx.createGain();
      env.gain.setValueAtTime(0, time);
      env.gain.linearRampToValueAtTime(level, time + attack);
      env.gain.exponentialRampToValueAtTime(0.0001, time + length);
      node.connect(env).connect(out);
      if (out === echo) env.connect(master);
      node.start(time);
      node.stop(time + length + 0.002);
    }
    function voice(time, freq, duration, level, type = 'sine', out = master, end = freq) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, time);
      if (end !== freq) osc.frequency.exponentialRampToValueAtTime(end, time + duration * 0.72);
      play(osc, out, time, duration, level);
    }
    function drum(time, snare) {
      const src = ctx.createBufferSource();
      src.buffer = noise;
      play(src, high, time, snare ? 0.15 : 0.054, snare ? 0.071 : 0.026, 0.002);
      if (snare) voice(time, 202, 0.14, 0.057, 'triangle', master, 105);
    }

    function step(n, time) {
      const bar = Math.floor(n / 16) % 16,
        i = n % 16;
      const [root, chord, phrase] = song.bars[bar % 8];
      const pitch = (bar >= 12 ? song.answer[bar - 12] : phrase)[i / 2];
      if (pitch) {
        voice(time, hz(pitch), tick * (index ? 6 : 4), 0.115, index ? 'sine' : 'triangle', echo);
        voice(time, hz(pitch + 12), tick * 1.8, 0.035, 'sine', echo);
      }
      if (i === 0 || i === 10 || (!index && i === 6)) {
        for (const [j, m] of chord.entries())
          voice(time + 0.009 * j, hz(m), tick * (index ? 12 : 6), 0.044, 'sine');
      }
      if (bar >= 8 && i % 4 === 3) voice(time, hz(chord[i >> 2] + 12), tick * 2.4, 0.039, 'sine', echo);
      if ((index ? [0, 7, 10] : [0, 3, 6, 8, 12, 14]).includes(i)) {
        const bass = root + (i === 3 || i === 10 ? 12 : i === 6 || i === 14 ? 7 : 0);
        voice(time, hz(bass), tick * (index ? 9 : 5), 0.14, 'triangle');
      }
      if (i === 0 || i === 8 || (index ? i === 11 : i === 6))
        voice(time, 151, 0.21, 0.19, 'sine', master, 40);
      if (i % 8 === 4 || (bar % 4 === 3 && i === 15)) drum(time, true);
      if (i % 4 === 2 || (bar >= 8 && i % 4 === 0)) drum(time, false);
    }
    let next = ctx.currentTime + 0.018,
      cursor = 0;
    return {
      index,
      schedule() {
        next = Math.max(next, ctx.currentTime);
        while (next < ctx.currentTime + 0.15) {
          // Subtle swing on the sixteenths, preserving the bar boundary.
          step(cursor, next + (cursor % 2 ? tick * 0.12 : 0));
          cursor = (cursor + 1) % 256;
          next += tick;
        }
      },
      fade() {
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.018);
        setTimeout(() => master.disconnect(), 150);
      },
    };
  }

  function update(ctx, index) {
    if (active && (!ctx || active.index !== index)) {
      active.fade();
      active = null;
    }
    if (!ctx) return;
    active ??= band(ctx, index);
    active.schedule();
  }
  return { names: songs.map((s) => s.name), update };
})();
