'use strict';

// Landmarks use the 1440 × 810 arena coordinates. Draw these before hazards
// and fighters, with the simulation clock so pausing also freezes the scenery.
const scenery = (() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const glows = new Map();
  function light(x, y, w, h, color, alpha) {
    // Share small soft sprites across the skyline, lamps and reflections.
    if (!glows.has(color)) {
      const ctx = spriteContext(96, 96);
      const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
      g.addColorStop(0, color);
      g.addColorStop(0.36, color + '85');
      g.addColorStop(1, color + '00');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 96, 96);
      glows.set(color, ctx.canvas);
    }
    const old = c.globalAlpha;
    c.globalAlpha *= clamp(alpha, 0, 1);
    c.drawImage(glows.get(color), x - w, y - h, 2 * w, 2 * h);
    c.globalAlpha = old;
  }

  function flock(t, x, y, size, color) {
    for (let i = 0; i < 7; i++) {
      const side = i % 2 ? 1 : -1;
      const phase = t * 5.9 + i * 1.7;
      const s = size * (1 - i * 0.054);
      at(x - i * 28, y + side * i * 7 + sin(t * 1.7 + i) * 9, 0.07 * sin(phase), s, s);
      c.globalAlpha = clamp(Math.min((x - i * 28 - 205) / 135, (1225 - x + i * 28) / 135), 0, 1);
      const wing = -3 + sin(phase) * 9;
      const tip = wing - 3 + sin(phase - 0.9) * 4;
      const p = new Path2D();
      p.moveTo(-16, tip);
      p.quadraticCurveTo(-5, wing - 3, 0, -1);
      p.quadraticCurveTo(6, wing - 3, 16, tip);
      p.quadraticCurveTo(6, wing, 1, 2);
      p.lineTo(-1, 2);
      p.quadraticCurveTo(-6, wing, -16, tip);
      paint(p, color, null, 0);
      done();
    }
  }
  function sunset(t, x, y) {
    const pulse = 0.5 + 0.5 * sin(t * 1.56);
    light(x, y, 164 + 38 * pulse, 108, '#ffbf54', 0.25 + 0.16 * pulse);
    light(x, y, 221, 5 + 4 * pulse, '#fff2ab', 0.45 + 0.25 * pulse);
    light(x, y, 44, 29, '#fffef0', 0.67);
  }

  function airship(t) {
    const x = 154 + ((t * 44 + 243) % 1230);
    at(x, 200 + sin(t * 0.84) * 11 + sin(t * 0.24) * 21, 0.035 * sin(t * 1.9), 0.83, 0.83);
    c.globalAlpha = 0.9 * clamp(Math.min((x - 210) / 190, (1270 - x) / 165), 0, 1);
    const edge = '#703d67';
    // Two fins, suspended cabin and a turning propeller.
    path('M-47 -2L-76 -31L-60 -31L-30 -15 M-43 6L-76 28L-58 31L-28 10', '#dd526d', edge, 2);
    box(-24, 18, 47, 18, 7, '#7c5074', edge, 2);
    for (let i = 0; i < 4; i++) box(-17 + i * 10, 26, 6, 5, 1, '#ffe395');
    line(-60, 0, -73, 0, edge, 4);
    oval(-74, 0, 2, 2 + 12 * Math.abs(cos(t * 16)), '#ffdda8', edge, 1);
    oval(0, 0, 63, 27, grad(-27, 54, '#fffade', '#ffc0ad', '#eb708a', '#8a527c'), edge, 2);
    path('M-62 0Q0 19 62 0Q5 35 -62 0', '#ab466e', null);
    path('M-41 -20L-31 -40L-11 -25 M13 -25L33 -40L41 -18', '#ec8194', edge, 2);
    path('M-35 -24L-31 -33L-20 -25 M20 -26L31 -33L35 -24', '#fff5c9', null);
    oval(3, -1, 24, 22, '#fff0c7', edge, 1.5);
    at(3, -1, 0, 0.9, 0.9);
    paw();
    done();
    light(59, 1, 11, 11, '#ffffae', 0.6 + 0.4 * cos(t * 5));
    done();
  }

  function rooftop(t) {
    sunset(t, 715, 355);
    airship(t);
    flock(t, 190 + ((t * 99 + 395) % 1470), 238 + 18 * sin(t * 0.43), 0.72, '#63355fcb');
    for (const [x, y] of [
      [971, 113],
      [1419, 150],
      [1186, 226],
    ]) {
      const blink = Math.max(0, cos(3 * t + x)) ** 4;
      light(x, y, 15, 15, '#ff2058', blink);
      if (blink > 0.55) oval(x, y, 2, 2, '#fff5bb');
    }
    for (const [x, y, color, phase] of [
      [111, 305, '#ff54bc', 0],
      [136, 352, '#5fffff', 2],
      [1315, 340, '#56efff', 1],
      [1399, 330, '#ff60c2', 3],
    ]) {
      const intensity = 0.5 + 0.5 * sin(t * 3.1 + phase);
      light(x, y, 66, 53, color, 0.42 * intensity);
      light(x, 529, 54, 76, color, 0.19 * intensity);
    }
    const beat = Math.max(0, cos(t * tau * 2.4)) ** 3;
    for (const [y, r] of [
      [425, 12],
      [468, 23],
    ])
      oval(74, y, r * 0.8, r, null, '#ff89d2', 1.4 + beat * 2);
    for (const y of [397, 466]) {
      at(1367, y, t * 3.4, 0.76, 1);
      for (let i = 0; i < 4; i++) {
        c.rotate(Math.PI / 2);
        path('M0 3 Q-11 23 3 23 Q12 18 3 3Z', '#291a3c80', null);
      }
      done();
    }
  }

  function firework(t, x, y, radius, color) {
    const age = t % 4.8;
    if (age > 2.66) return;
    if (age < 0.7) {
      const u = age / 0.7;
      const h = y + (325 - y) * (1 - u) ** 1.6;
      line(x, h, x, Math.min(325, h + 39), color + '9c', 1.6);
      sparkle(x, h, 6, '#fff5cc');
      return;
    }
    const u = (age - 0.7) / 1.96;
    const r = radius * (1 - (1 - u) ** 3);
    at(x, y);
    c.globalAlpha = (1 - u * u) * 0.9;
    light(0, 0, radius * 0.9, radius * 0.8, color, (1 - u) ** 4 * 0.6);
    // A short delay between adjacent sparks breaks up the circular edge.
    for (let i = 0; i < 37; i++) {
      const a = i * 2.4;
      const distance = 0.57 + 0.43 * Math.abs(sin(i * 14 + 1));
      const dx = cos(a) * distance,
        dy = sin(a) * distance;
      const gravity = u * u * 57;
      const tx = dx * r,
        ty = dy * r + gravity;
      const tail = Math.max(0, r - radius * 0.23 * (1 - u));
      line(dx * tail, dy * tail + gravity * 0.72, tx, ty, color + 'a6', 1.6);
      c.fillStyle = i % 3 ? '#fff7e6' : color;
      c.fillRect(tx - 1, ty - 1, 2.2, 2.2);
    }
    done();
    light(x, 404, radius, 15, color, 0.62 * (1 - u));
  }

  // Sample the painted track by distance once, so all five cars stay
  // coupled when the lead car starts its descent.
  const track = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  track.setAttribute('d', 'M365 254 C410 230 453 194 484 230 C510 257 517 347 552 353 Q570 358 590 344');
  const railPoints = Array.from({ length: Math.floor(track.getTotalLength()) + 1 }, (_, i) =>
    track.getPointAtLength(i),
  );
  function pier(t) {
    firework(t + 1.36, 695, 178, 104, '#ffc55c');
    firework(t + 3.95, 1008, 135, 86, '#ff7dea');
    firework(t + 2.74, 514, 139, 76, '#69fffb');
    for (const [x, y] of [
      [951, 171],
      [1008, 215],
      [1085, 125],
      [1218, 149],
    ]) {
      const strength = 0.5 + 0.5 * sin(t * 2.6 + x);
      light(x, y, 42, 42, '#fff5ff', strength * 0.54);
      sparkle(x, y, 7 + 8 * strength, '#fff');
    }
    // Cars climb the first hill slowly, then accelerate down the drop.
    const ride = (t + 1.4) % 7;
    const lead = ride * 46 + 47 * Math.max(0, ride - 2.05) ** 2;
    for (let i = 0; i < 5; i++) {
      const d = Math.floor(lead - i * 13);
      if (d < 1 || d >= railPoints.length - 1) continue;
      const pt = railPoints[d],
        next = railPoints[d + 1];
      at(pt.x, pt.y, Math.atan2(next.y - pt.y, next.x - pt.x));
      c.translate(0, -6);
      c.globalAlpha = clamp(Math.min(d / 16, (railPoints.length - d) / 23), 0, 1);
      box(-6, -5, 12, 8, 2, i % 2 ? '#ff7194' : '#fdce52', '#502858', 1.2);
      box(-4, -4, 8, 3, 1, '#fffde3');
      done();
    }
    // Chase the existing bulbs on the elliptical wheel.
    for (let i = 0; i < 34; i++) {
      const a = (tau * i) / 34;
      const on = 0.5 + 0.5 * sin(3 * a - t * 2.7);
      const x = 256 + 113 * cos(a),
        y = 184 + 130 * sin(a) + 18 * cos(a);
      if (y > 290 && x < 310) continue;
      light(x, y, 13, 13, i % 2 ? '#ff6add' : '#84ffff', on);
      oval(x, y, 2.4, 2.4, i % 2 ? '#fff8a6' : '#ccffff');
    }
    for (let i = 0; i < 5; i++) {
      const a = t * 0.9 + (i * tau) / 5;
      sparkle(265 + 73 * cos(a), 184 + 86 * sin(a) + 9 * cos(a), 8, '#fff');
    }
    for (let i = 0; i < 94; i++) {
      const x = 193 + ((i * 311) % 1072);
      const y = 390 + ((i * 29) % 35);
      const phase = t * (1.8 + (i % 3)) + i;
      const width = 2 + 10 * (0.5 + 0.5 * sin(phase));
      c.fillStyle = i % 4 === 0 ? '#ffbbe8a1' : i % 3 === 1 ? '#fff7ccab' : '#a3ffffac';
      c.fillRect(x + sin(phase) * 6, y, width, 1.4);
    }
    for (const x of [287, 504, 726, 966, 1201]) {
      const alpha = 0.47 + 0.33 * sin(x + t * 1.9);
      light(x, 419, 24, 26, '#ffc953', alpha);
      light(x, 509, 30, 68, '#ffcd80', alpha * 0.42);
    }
  }

  // Water streaks follow the fall and disperse into mist at the foot.
  function waterfall(t, x, y, w, h, bend) {
    for (let i = 0; i < 11; i++) {
      const u = (t * (0.89 + 0.11 * (i % 4)) + i * 0.38) % 1;
      const d = u * u;
      const left = x + (i * w) / 11 + bend * u;
      c.fillStyle = '#c8f5ff7d';
      c.fillRect(left, y + d * h, 1.2, Math.min(h * (1 - d), 3 + 9 * u));
    }
    light(x + bend + w * 0.5, y + h, 58 + 8 * sin(t * 3), 23, '#acebff', 0.31);
  }
  function lantern(t, i) {
    const u = (i * 0.618 + t * (0.052 + (i % 3) * 0.009)) % 1;
    const x = 292 + ((i * 227) % 648) + 19 * sin(0.83 * t + i);
    const s = 0.45 + (i % 4) * 0.11;
    at(x, 387 - u * 362, 0.13 * sin(i + t * 1.8), s, s);
    c.globalAlpha = Math.min(1, 5 * u, 4 * (1 - u)) * 0.92;
    light(0, 0, 51, 61, '#ff9f42', 0.8);
    path(
      'M-9 14Q-18 -10 -9 -17Q0 -21 9 -17Q18 -10 9 14Z',
      grad(-20, 32, '#ff734a', '#ffbb51', '#fff9ac'),
      '#c65730',
      1.2,
    );
    oval(0, 14, 9, 3, '#ffae46', '#ffe693', 1);
    sparkle(0, 5, 9, '#ffffe8');
    done();
  }
  function shrine(t) {
    waterfall(t, 407, 343, 19, 87, 10);
    waterfall(t, 502, 254, 9, 63, 4);
    for (let i = 0; i < 10; i++) lantern(t, i);
    for (const x of [231, 536, 916, 1220]) {
      const a = 0.5 + 0.2 * sin(t * 4 + x) + 0.12 * cos(t * 6 + x);
      light(x, 401, 51, 47, '#ffbc51', a);
      light(x, 519, 55, 81, '#ffc562', a * 0.43);
    }
    for (const [x, y] of [
      [33, 325],
      [167, 358],
      [1419, 327],
    ]) {
      const phase = t * 3 + x;
      at(x, y + sin(phase) * 6, 0.21 * sin(phase));
      light(0, -5, 40, 47, '#25ecff', 0.74);
      path(
        'M-8 4C-22 -13 8 -19 1 -42Q20 -22 8 -10Q15 -11 13 -19Q18 -2 6 5Z',
        grad(-40, 45, '#34eaff1a', '#14adff', '#88ffff'),
        null,
      );
      oval(0, 0, 5.5, 6.5, '#e6ffff');
      done();
      for (let i = 0; i < 4; i++) {
        const u = (t * 0.6 + i / 4) % 1;
        sparkle(x + sin(phase + u * 7) * 14, y - 70 * u, 6 * (1 - u), '#a2ffff');
      }
    }
  }

  // A pair of sky koi. The tail sweeps a little behind the body roll.
  function koi(t, x, y, s, red) {
    const phase = t * 3.4;
    const trim = red ? '#ed8268' : '#ab8beb';
    at(x, y + sin(t * 1.6) * 13, 0.18 * cos(t * 1.6), s, s);
    c.globalAlpha = clamp(Math.min((x - 214) / 110, (1216 - x) / 110), 0, 0.91);
    light(0, 0, 74, 32, '#fffac7', 0.44);
    at(-24, 0, 0.32 * sin(phase - 0.65));
    path(
      'M0 0Q-22 -18 -48 -11Q-28 -5 -20 1Q-31 11 -44 13Q-21 15 0 3Z',
      grad(-12, 25, '#fff9bf', trim, '#fffbdc'),
      '#fff3c3',
      1.5,
    );
    done();
    path('M-24 0Q-10 -22 20 -24L14 -10Z', trim, '#ffe8ae', 1.3);
    path(
      'M-31 0Q8 -22 31 -7Q44 3 28 9Q12 16 -31 2Z',
      grad(-12, 25, '#fff7bc', '#fffcf0', '#f6b392'),
      '#fff5d9',
      1.4,
    );
    path('M27 -8Q20 2 12 -1L6 -11Q15 -13 27 -8 M-6 -7Q4 -6 -2 3Q-8 9 -17 -3Z', trim, null);
    at(9, 5, 0.24 * sin(phase));
    path('M0 0Q-18 2 -22 18Q-14 17 0 0Z', trim, '#fff0c4', 1.2);
    done();
    oval(27, -2, 2.5, 2.5, '#66324d', '#ffe69c', 1);
    for (let i = 0; i < 5; i++)
      sparkle(-47 - i * 10, 8 * sin(phase - i), 3 + 2 * sin(i + phase), '#ffffd9');
    done();
  }
  function palace(t) {
    waterfall(t, 769, 293, 32, 79, 1);
    const x = 207 + ((t * 82 + 173) % 1148);
    koi(t, x, 242 + 55 * sin(t * 0.65), 1.06, true);
    koi(t + 1.7, x - 88, 282 + 49 * sin(t * 0.65 - 0.5), 0.76, false);
    for (let i = 0; i < 14; i++) {
      const a = (i * tau) / 14 + t * 0.43;
      const r = i % 2 ? 146 : 192;
      const x = 720 + cos(a) * r,
        y = 151 + sin(a) * r * 0.69;
      if (y > 209 && Math.abs(x - 720) < 120) continue;
      light(x, y, 22, 22, '#ffd451', 0.72);
      sparkle(x, y, 9 + 5 * sin(t * 3 + i), '#fffbe0');
    }
    for (let i = 0; i < 4; i++) {
      const a = t * 0.57 + (i * Math.PI) / 2;
      for (let j = 0; j < 8; j++) {
        const x = 720 + cos(a - j * 0.022) * 453,
          y = 596 + sin(a - j * 0.022) * 83;
        light(x, y, 25, 10, '#ffdb5b', 0.65 - j * 0.08);
        if (j === 0) sparkle(x, y, 12, '#fffeed');
      }
    }
    for (const [x, y] of [
      [242, 185],
      [332, 160],
      [414, 123],
      [1039, 134],
      [1133, 166],
      [1218, 185],
    ]) {
      const intensity = (0.5 + 0.5 * sin(x * 0.015 - t * 2.3)) ** 3;
      light(x, y + 10, 42, 32, '#ffcd4d', intensity * 0.8);
      if (intensity > 0.42) sparkle(x - 11, y + 9, 13 * intensity, '#fff7bc');
    }
  }
  const stages = [rooftop, pier, shrine, palace];
  function stage(chapter, t) {
    at(0, 0);
    stages[chapter](t * (reduced.matches ? 0.58 : 1));
    done();
  }
  function title(t, x, y, w, h) {
    at(x, y, 0, w / WIDTH, h / HEIGHT);
    const clock = t * (reduced.matches ? 0.5 : 1);
    sunset(clock, 455, 523);
    flock(clock, 170 + ((clock * 97 + 455) % 1480), 422 + sin(clock * 0.68) * 20, 0.6, '#813656cf');
    light(526, 340, 14, 14, '#ff5353', Math.max(0, cos(t * 2.8)));
    done();
  }
  return { stage, title };
})();
