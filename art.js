'use strict';
const canvas = document.getElementById('scene');
let c = canvas.getContext('2d');
const img = (name) => {
  const i = new Image();
  i.src = window.embeddedImages?.[name] || 'assets/' + name + '.webp';
  return i;
};
const heads = Array.from({ length: 8 }, (_, i) => img('head' + i));
const bossHeads = chapters.map((_, i) => img('boss' + i));
const arenas = ['arena', 'harbor', 'shrine', 'palace'].map(img);
const ink = '#231035',
  tau = 2 * Math.PI;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touchUI = matchMedia('(pointer: coarse), (max-width:760px)');
let arenaView = null;
function mobileView(w, h, controlsTop, tools, left, top) {
  // Frame the scenery and size fighters with headroom for a full leap.
  const ground = Math.min(h * 0.69, ((controlsTop - 4) * 460) / (460 + 65));
  const inset = Math.max(left, w - tools.right, w * 0.025);
  const sx = Math.min((w - 2 * inset) / WIDTH, ground / 420);
  const sy = Math.min(sx * 1.12, ground / 460);
  // Lower the combat lane without zooming the stage. On short screens pull
  // pickups closer to the feet so their labels still clear the buttons.
  const lane = Math.min(ground + h * 0.03, controlsTop - 4 - 44 * sy);
  const pickupOffset = Math.min(23, (controlsTop - 4 - lane) / sy - 42);
  const tall = w < h;
  const hudScale = tall
    ? Math.min((w - 2 * left) / 930, h / 1480)
    : Math.min((w - 2 * left) / WIDTH, h / 760, (tools.left - left) / 1140);
  return { w, h, ground, lane, pickupOffset, sx, sy, tall, hudScale, tools, left, top };
}
const costumes = [
  '#83738e',
  '#473154',
  '#342d50',
  '#392644',
  '#d53469',
  '#193564',
  '#392342',
  '#3b2861',
];
const accents = ['#fef2ec', '#ff9be7', '#e8b778', '#b583d5', '#fff1e6', '#4ffaff', '#ffcc39', '#80ffcf'];
const shine = ['#bea9bc', '#74578c', '#685982', '#67406a', '#ffacac', '#288ecd', '#ed912e', '#8674c5'];
const { sin, cos } = Math;
function at(x, y, angle = 0, sx = 1, sy = 1) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(sx, sy);
}
function done() {
  c.restore();
}
function grad(y, h, ...colors) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
function paint(p, fill, stroke, w) {
  if (fill) {
    c.fillStyle = fill;
    c.fill(p);
  }
  if (stroke) {
    c.lineWidth = w;
    c.strokeStyle = stroke;
    c.stroke(p);
  }
}
function path(d, fill, stroke = ink, w = 3) {
  paint(new Path2D(d), fill, stroke, w);
}
function line(x, y, X, Y, col, w) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(X, Y);
  c.strokeStyle = col;
  c.lineWidth = w;
  c.stroke();
}
function oval(x, y, w, h, fill, stroke = null, size = 3) {
  const p = new Path2D();
  p.ellipse(x, y, w, h, 0, 0, tau);
  paint(p, fill, stroke, size);
}
function box(x, y, w, h, r, fill, stroke = null, size = 3) {
  if (w <= 0) return;
  const p = new Path2D();
  p.roundRect(x, y, w, h, r);
  paint(p, fill, stroke, size);
}
function words(str, x, y, size, fill = '#fff', align = 'center', border = 0, edge = ink) {
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.font = size + 'px Lilita, sans-serif';
  if (border) {
    c.lineWidth = border;
    c.strokeStyle = edge;
    c.strokeText(str, x, y);
  }
  c.fillStyle = fill;
  c.fillText(str, x, y);
}
function sparkle(x, y, r, color) {
  at(x, y, 0, r, r);
  path('M0 -1 Q.09 -.08 .72 0 Q.09 .07 0 1 Q-.08 .08 -.72 0 Q-.09 -.08 0 -1', color, null);
  done();
}
function star(r, col) {
  const p = new Path2D();
  for (let j = 0; j < 10; j++) {
    const a = (j * Math.PI) / 5,
      d = j % 2 ? r * 0.56 : r;
    p.lineTo(sin(a) * d, -cos(a) * d);
  }
  p.closePath();
  paint(p, col, '#fff9c0', 2);
}
function gear(kind) {
  if (kind === 1) {
    path(
      'M10 -7 Q71 -5 121 -18 Q111 -4 76 1 L10 6Z',
      grad(-14, 20, '#94edff', '#729ac7', '#fafaff'),
      ink,
      3,
    );
    path('M17 2 Q99 0 118 -15', null, '#fff', 3);
    box(-23, -5, 40, 11, 3, '#4d346b', ink, 3);
    for (let i = -17; i < 10; i += 8) line(i, -3, i + 3, 3, '#fe9a88', 3);
    box(9, -14, 7, 28, 3, '#ffcd4d', ink, 2.7);
    box(-25, -6, 6, 13, 2, '#ffd870', ink, 2);
  } else if (kind === 2) {
    path('M-8 -11 L13 -9 3 23H-14Z', '#60356f');
    box(-16, -17, 81, 31, 9, grad(-16, 30, '#fff', '#bff6ff', '#7477b4'));
    box(25, -11, 47, 20, 4, '#53326d', ink, 3);
    box(58, -16, 12, 30, 4, '#60fcff', ink);
    box(-5, -20, 39, 37, 11, grad(-20, 37, '#ffbbfc', '#ed479b', '#96276a'), ink);
    at(14, -1);
    star(13, '#ffc439');
    done();
    for (let i = 0; i < 3; i++) line(39 + i * 6, -5, 39 + i * 6, 3, '#87f9fe', 2);
  } else if (kind === 3) {
    // A striped candy stick with a wrapped, star-stamped head.
    box(-19, -7, 109, 14, 7, '#fff3b3', ink, 3);
    for (let i = -12; i < 64; i += 15) line(i, -4, i + 6, 4, '#ff5788', 5);
    for (const s of [-1, 1]) {
      at(81, 0, 0, 1, s);
      path('M-17 27L-27 48L-9 45L0 51L10 45L27 48L16 27Z', '#ff739b');
      box(-30, 22, 60, 14, 5, '#ffda52', ink);
      done();
    }
    box(48, -27, 66, 54, 10, grad(-27, 54, '#ffcfff', '#ff5a99', '#b41d71'), ink, 4);
    box(54, -21, 54, 6, 3, '#fff5d6');
    at(81, 0, -0.17);
    star(21, '#ffcc38');
    done();
  } else if (kind === 4) {
    at(24, 0);
    oval(0, 0, 36, 36, grad(-36, 72, '#fff8a8', '#ffbc44', '#eb6d4c'), ink, 4);
    oval(0, 0, 29, 29, grad(-29, 58, '#9896ff', '#45218e', '#1d1555'), ink, 2);
    path('M7 -23 A24 24 0 1 0 20 14 Q-12 14 7 -23Z', '#fff9ae', '#ffc54f', 2);
    sparkle(11, -6, 13, '#fffde7');
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      path('M-6 -33L0 -43L6 -33L0 -28Z', '#9fffff', ink, 2);
    }
    done();
  } else if (kind === 5) {
    path(
      'M-7 0L43 -53Q85 -43 87 0Q85 43 43 53Z',
      grad(-50, 100, '#afffff', '#34ebc9', '#3591d4'),
      ink,
      4,
    );
    path('M41 -49Q76 -41 82 0Q78 40 41 49', null, '#fff3b5', 7);
    for (let i = -3; i <= 3; i++) {
      at(0, 0, i * 0.29);
      line(-6, 0, 78 - Math.abs(i) * 5, 0, ink, 5);
      line(-6, 0, 78 - Math.abs(i) * 5, 0, '#ffd067', 2.5);
      done();
    }
    path('M-6 1Q-27 9 -11 29L-21 30', null, '#ff5298', 5);
    oval(0, 0, 10, 10, '#fff1a6', ink);
    sparkle(45, -6, 15, 'white');
    sparkle(58, 11, 9, 'white');
  } else if (kind === 6) {
    box(-16, -7, 62, 14, 6, '#f9bd56', ink);
    path(
      'M21 0L35 -21L46 -16Q65 -18 82 -32V32Q65 18 46 16L35 21Z',
      grad(-26, 52, '#fff2fb', '#da9bff', '#9650dc', '#592298'),
      ink,
      4,
    );
    oval(81, 0, 12, 33, '#ffd256', ink, 3);
    oval(83, 0, 7, 25, '#643295', ink, 2);
    oval(93, 0, 10, 10, '#9ffffa', ink, 3);
    path('M37 0L49 -16L61 0L49 16Z', '#66fff2', '#fff5ac', 3);
    sparkle(49, -3, 8, 'white');
    path('M23 -2Q4 -33 28 -24L34 -3Q36 22 16 28Z', '#ff629c', ink, 2);
  }
}
function paw(size = 1) {
  at(0, 0, 0, size, size);
  oval(0, 0, 19, 18, grad(-17, 35, '#b8a1bb', '#6f597e'), ink);
  oval(0, 5, 8, 6, '#ff93bd', ink, 1.4);
  for (let i = -1; i <= 1; i++) oval(i * 9, -9 + Math.abs(i) * 3, 3.6, 4.8, '#ffabd3', ink, 1.2);
  done();
}
function lockHair(k, s, t, speed) {
  at(s * 51, -47, -s * 0.27 + speed * 0.65 + sin(t * 5 + s) * 0.14, s, 1);
  const light = k === 1;
  path(
    'M-3 -8 C46 -39 51 24 41 53 Q36 87 62 70 Q42 105 19 74 Q9 58 16 31 Q20 4 -3 10Z',
    grad(
      -13,
      102,
      ...(light ? ['#fbbfff', '#aa68d6', '#8c68e5', '#7bfaff'] : ['#633562', '#291c40', '#563158']),
    ),
  );
  path('M23 -5 Q36 2 35 24 M30 33 Q25 59 38 72', null, light ? '#f9c7ff' : '#814b87', 4);
  done();
}
// Pose offsets at impact. Both hands and the kicking leg use separate arcs.
function combatPose(a) {
  const m = a?.move;
  const u = a ? a.t / a.len : 0;
  const swing = a ? clamp((a.t - a.wind + 0.07) / 0.095, 0, 1) : 0;
  const extension = a ? sin(Math.PI * 0.5 * swing) * clamp((a.len - a.t) * 10, 0, 1) : 0;
  const angle = tau * u;
  const pose = {
    lean: 0.19,
    lift: 0,
    front: 1,
    back: 0,
    high: 6,
    kick: 0,
    foot: 0,
    blade: 1.18,
    turn: 0,
  };
  switch (m) {
    case 'kick':
      Object.assign(pose, { lean: -0.29, front: -0.12, kick: 1.8, foot: 32 });
      break;
    case 'cross':
      Object.assign(pose, { lean: 0.31, front: -0.25, back: 1, high: 25 });
      break;
    case 'spin':
      Object.assign(pose, {
        lean: -0.29,
        front: 0.1,
        back: -0.16,
        lift: 17,
        kick: 1.4,
        foot: 29,
        turn: angle,
      });
      break;
    case 'sweep':
      Object.assign(pose, { lean: -0.48, lift: -16, front: -0.28, kick: 1.05, foot: 43, turn: angle });
      break;
    case 'upper':
      Object.assign(pose, { lean: 0.06, high: 72, lift: 9, front: 0.7 });
      break;
    case 'rising':
      Object.assign(pose, { lean: -0.18, high: 112, front: 0.73, kick: 0.54, lift: 11 });
      break;
    case 'crush':
      Object.assign(pose, {
        lean: 0.31,
        high: 23,
        front: u < 0.42 ? 1 : 0.45,
        back: u > 0.34 ? 1 : 0.05,
      });
      break;
    case 'air':
      Object.assign(pose, { lean: -0.68, lift: 6, front: -0.22, kick: 1.07, foot: 48 });
      break;
    case 'dive':
      Object.assign(pose, { lean: 0.58, high: -45, back: 0.72, front: 0.73, lift: -18 });
      break;
    case 'blitz':
      Object.assign(pose, { lean: 0.75, front: 0.79, lift: -19, high: 62 });
      break;
    case 'vault':
      Object.assign(pose, { lean: -0.69, front: -0.28, lift: 8, kick: 2.23, foot: 46 });
      break;
    case 'pounce':
      Object.assign(pose, { lean: 0.46, front: 1, back: 0.88, high: 34, kick: 0.76 });
      break;
    case 'flare':
      Object.assign(pose, { lean: 0.54, high: 15, front: 1, back: -0.2, kick: 1.4, turn: angle });
      break;
    case 'meteor':
      Object.assign(pose, { lean: 0.58, lift: -10, front: 1.36, back: -0.18, high: 58 });
      break;
    case 'heel':
      Object.assign(pose, {
        lean: -0.42,
        front: -0.24,
        kick: 2.75 * (1 - swing) + 0.75,
        foot: 39,
        lift: -9,
      });
      break;
    case 'slide':
      Object.assign(pose, { lean: -0.88, front: -0.32, kick: 1.19, foot: 61, lift: -21 });
      break;
    case 'rocket':
      Object.assign(pose, {
        lean: -0.55,
        lift: 18,
        front: -0.23,
        kick: a.follow ? 2.42 : 1.42,
        foot: 53,
      });
      break;
    case 'tremor':
      Object.assign(pose, {
        lean: 0.21,
        lift: -10,
        front: 0.14,
        back: 0.21,
        high: -35 + 14 * sin(angle * 2),
      });
      break;
    case 'aftershock':
      Object.assign(pose, { lean: -0.1, lift: 11, front: 0.94, back: -0.39, high: 12 });
      break;
    case 'wheel':
      Object.assign(pose, { lean: -0.34, front: -0.26, kick: 1.82, foot: 44, lift: 5 });
      break;
    case 'starfall':
      Object.assign(pose, { lean: 0.28, high: -29, back: 0.31, front: 0.32, lift: -7, kick: 0.61 });
      break;
    case 'crescent':
      Object.assign(pose, { lean: 0.44, front: 1.2, blade: -1.56 + swing * 2.36, high: 40, lift: -7 });
      break;
    case 'relay':
      Object.assign(pose, { lean: -0.37, front: 0.96, back: 0.57, high: 14, lift: 5 });
      break;
    case 'pop':
      Object.assign(pose, { lean: -0.08, front: 0.84, high: 43, blade: 1.6 - 2.25 * swing, kick: 0.47 });
      break;
    case 'fullMoon':
      Object.assign(pose, { lean: 0.48, lift: -12, front: 1.3, high: 56, turn: angle });
      break;
    case 'crosswind':
      Object.assign(pose, {
        lean: -0.14,
        front: 0.77,
        back: -0.37,
        high: 52,
        blade: -1.58 + swing * 2.25,
      });
      break;
    case 'chorus':
      Object.assign(pose, {
        lean: -0.12,
        front: 0.8 - 0.76 * u,
        high: 53,
        blade: -0.6 * cos(angle),
        lift: 13,
      });
      break;
    case 'petals':
      Object.assign(pose, {
        lean: 0.22,
        blade: a.follow ? -0.12 : 1.35,
        high: a.follow ? 51 : 0,
        front: 1.12,
      });
      break;
    case 'bonk':
    case 'quake':
    case 'candy':
      Object.assign(pose, {
        lean: 0.38,
        front: 0.83,
        high: m === 'bonk' ? 8 : -14,
        blade: m === 'bonk' ? 0.76 : 1.1,
        lift: m === 'bonk' ? 0 : -15,
      });
      break;
    case 'disc':
    case 'twins':
    case 'halo':
      Object.assign(pose, {
        lean: 0.29,
        front: 0.92,
        high: 30,
        back: m === 'twins' ? -0.35 : 0,
        turn: m === 'halo' ? angle : 0,
      });
      break;
    case 'gust':
    case 'cyclone':
    case 'tempest':
      Object.assign(pose, {
        lean: 0.24,
        high: m === 'tempest' ? 42 : 8,
        blade: m === 'tempest' ? -0.85 : 0.54,
        turn: m === 'cyclone' ? angle : 0,
        lift: m === 'cyclone' ? 18 : 0,
      });
      break;
    case 'chime':
    case 'echo':
    case 'prism':
      Object.assign(pose, {
        lean: -0.19,
        high: m === 'prism' ? 76 : 24,
        front: 0.83,
        blade: m === 'prism' ? -0.63 : 0.56 * sin(angle * 2),
      });
      break;
    case 'reverse':
      Object.assign(pose, { lean: -0.05, blade: -1.8, lift: 14, high: 35 });
      break;
    case 'orbit':
      Object.assign(pose, { lean: 0.09, lift: 13, blade: 1.05, turn: angle });
      break;
    case 'shot':
    case 'nova':
    case 'laser':
      Object.assign(pose, { lean: m === 'shot' ? -0.08 : -0.28, high: 8, front: 0.49, back: 0.42 });
      break;
  }
  if (a?.special) {
    pose.lean = a.special === 'rush' ? 0.72 : -0.15;
    pose.high = a.special === 'rain' || a.special === 'eclipse' ? 90 : -10;
    pose.lift = a.special === 'rush' ? -17 : 12;
    if (a.special === 'hop') Object.assign(pose, { lean: 0.41, lift: -18, back: 0.68, high: -19 });
    if (a.special === 'beat') Object.assign(pose, { lean: 0.46, high: -18, front: 0.94 });
    if (a.special === 'mend' || a.special === 'hex')
      Object.assign(pose, { lean: -0.22, back: -0.44, high: 69 });
  }
  return { ...pose, extension };
}
// Tint a complete sprite in one pass. Canvas filters on individual paths
// otherwise create dozens of intermediate surfaces for every afterimage.
function spriteContext(w, h) {
  const layer = document.createElement('canvas');
  layer.width = w;
  layer.height = h;
  const ctx = layer.getContext('2d');
  ctx.lineJoin = ctx.lineCap = 'round';
  return ctx;
}
const trailSprite = spriteContext(320, 320);
const flashSprite = spriteContext(560, 440);
let cachedTrail;
function tintFighter(ctx, f, t, tint) {
  const main = c;
  const { width, height } = ctx.canvas;
  c = ctx;
  try {
    c.clearRect(0, 0, width, height);
    c.save();
    c.translate(width / 2, height - 80 - FLOOR + f.z);
    fighterArt({ ...f, x: 0, face: 1 }, t, true);
    c.restore();
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = tint;
    c.fillRect(0, 0, width, height);
    c.globalCompositeOperation = 'source-over';
  } finally {
    c = main;
  }
}
function aura(x, y, w, h, color) {
  at(x, y, 0, w, h);
  const glow = c.createRadialGradient(0, 0, 0.36, 0, 0, 1);
  glow.addColorStop(0, color + 'bf');
  glow.addColorStop(1, color + '00');
  c.fillStyle = glow;
  c.fillRect(-1, -1, 2, 2);
  done();
}
// Native 384px portrait coordinates. Each eye has a center, horizontal
// scale and a contour following the bangs and the outside of the cheek.
// Index order matches heads, then bossHeads.
const faceFits = [
  {
    left: [178, 262, 1, 'M135 231 Q171 210 215 251 L217 288 L166 289 Q143 278 135 231'],
    right: [284, 261, 0.63, 'M259 251 Q278 225 307 229 Q310 257 296 286 L264 289Z'],
    mouth: [235, 313],
  },
  {
    left: [180, 231, 1, 'M130 198 Q168 186 218 219 L217 257 L166 258 Q142 250 130 198'],
    right: [281, 230, 0.65, 'M260 222 Q281 194 302 200 Q303 233 290 256 L262 258Z'],
    mouth: [236, 276],
  },
  {
    left: [191, 259, 1, 'M143 232 Q174 212 224 248 L225 286 L177 286 Q153 279 143 232'],
    right: [284, 259, 0.57, 'M265 250 Q283 223 306 230 Q305 261 292 285 L266 287Z'],
    mouth: [241, 303],
  },
  {
    left: [196, 237, 1.06, 'M148 205 Q188 191 242 227 L237 264 L202 265 Q161 263 148 205'],
    right: [304, 237, 0.66, 'M282 229 Q304 199 331 205 L319 258 L287 266Z'],
    mouth: [265, 288],
  },
  {
    left: [196, 266, 1.04, 'M145 244 Q187 217 235 261 L231 293 L191 293 Q159 288 145 244'],
    right: [294, 268, 0.65, 'M275 260 Q296 230 318 239 Q320 269 302 296 L277 294Z'],
    mouth: [257, 310],
  },
  {
    left: [191, 235, 1.04, 'M142 216 Q182 189 229 231 L218 262 L173 261 Q153 252 142 216'],
    right: [285, 239, 0.66, 'M265 230 Q285 201 310 214 Q307 249 291 265 L266 264Z'],
    mouth: [248, 279],
  },
  {
    left: [200, 251, 1.07, 'M151 229 Q191 200 240 244 L233 278 L189 277 Q160 266 151 229'],
    right: [294, 252, 0.65, 'M275 243 Q295 213 318 223 Q320 249 306 278 L275 278Z'],
    mouth: [259, 294],
  },
  {
    left: [205, 267, 1.04, 'M155 244 Q195 220 244 261 L236 291 L186 291 Q161 276 155 244'],
    right: [298, 267, 0.61, 'M280 260 Q302 232 320 242 Q322 269 305 292 L281 292Z'],
    mouth: [264, 307],
  },
  {
    left: [214, 266, 1.13, 'M165 241 Q206 219 260 258 L250 293 L203 294 Q173 280 165 241'],
    right: [307, 264, 0.57, 'M290 253 Q307 226 324 232 Q324 264 313 287 L292 289Z'],
    mouth: [270, 309],
  },
  {
    left: [209, 228, 1.13, 'M154 202 Q195 182 245 220 L239 254 L192 255 Q166 249 154 202'],
    right: [301, 225, 0.59, 'M281 218 Q301 190 321 196 Q321 225 308 251 L284 251Z'],
    mouth: [262, 270],
  },
  {
    left: [216, 291, 1.12, 'M159 270 Q205 244 257 284 L246 320 L198 321 Q169 314 159 270'],
    right: [305, 289, 0.58, 'M288 284 Q303 253 323 257 Q324 290 312 316 L291 317Z'],
    mouth: [272, 335],
  },
  {
    left: [206, 247, 1.12, 'M152 222 Q196 204 242 240 L231 274 L186 274 Q161 263 152 222'],
    right: [290, 247, 0.6, 'M272 238 Q289 212 308 218 Q311 249 298 270 L275 270Z'],
    mouth: [259, 286],
  },
];

function paintReaction(index, expression) {
  const { left, right, mouth } = faceFits[index];
  const skin = ['#fde2d2', '#fbdbce', '#fdded1'][index >> 2],
    outline = '#3b142a';
  const eye = ([x, y, scale, mask], side) => {
    if (expression === 'grit') return;
    path(mask, skin, null);
    at(x, y, 0, side * scale, 1);
    if (expression === 'dizzy') {
      oval(0, 1, 32, 27, '#fff8e3');
      path(
        'M-28 9 C-42 -33 32 -33 28 1 C26 30 -13 32 -15 8 C-17 -9 8 -12 9 1 Q9 9 1 7',
        null,
        outline,
        8,
      );
    } else if (expression === 'startled') {
      oval(0, 1, 31, 25, 'white', outline, 6);
      oval(5, 1, 9, 13, outline);
      oval(8, -4, 3, 4, 'white');
    } else {
      path('M-31 -17 Q-6 -11 27 4 Q-4 6 -28 18 Q-19 7 5 3 Q-19 -3 -31 -17Z', outline, outline, 5);
      path('M-17 10 Q-30 10 -36 5 Q-34 15 -25 17Z', outline, null);
      if (expression === 'ouch') {
        oval(-28, 19, 14, 8, '#a4efff', '#553554', 3);
        oval(-31, 17, 6, 3, 'white');
      }
    }
    done();
  };
  eye(left, 1);
  if (expression !== 'wince') eye(right, -1);
  at(...mouth);
  // Neutral smiles vary from a single line to an open mouth with a fang.
  oval(0, 0, index === 0 ? 31 : 25, index === 0 ? 25 : index === 8 ? 17 : 11, skin);
  if (expression === 'ouch') {
    path(
      'M-24 12 Q-21 -17 -3 -19 Q14 -20 24 10 Q24 19 11 17 L-13 18 Q-24 18 -24 12Z',
      '#7a2041',
      outline,
      5,
    );
    path('M-17 13 Q-2 -3 17 13Z', '#ff8290', null);
    path('M-12 -11 Q-4 -19 5 -15 L-7 -6Z', '#fff', null);
  } else if (expression === 'grit') {
    path('M-25 8 L-20 -7 Q-1 -14 21 -7 L24 7 Q0 3 -25 8Z', '#fff', outline, 5);
    path('M-20 -5 L-12 2 L-8 -7 M11 -8 L15 0 L19 -5', null, '#c79088', 3);
  } else if (expression === 'startled') {
    oval(0, 0, 13, 15, '#812344', outline, 4);
    oval(-1, 7, 8, 5, '#ff91a2');
  } else {
    path('M-23 5 Q-17 -11 -8 0 Q-3 6 2 -2 Q8 -11 13 -2 L21 4', null, outline, 6);
  }
  done();
  if (expression === 'grit') {
    at(left[0] - 40, left[1] - 70, -0.26);
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      path('M-4 -22 Q-3 -4 -22 -4', null, '#fff3dc', 13);
      path('M-4 -22 Q-3 -4 -22 -4', null, '#f3324d', 7);
    }
    done();
  }
}

// Cache the combined head so a hit, its white flash, and the HUD use
// identical artwork and the facial paths are only drawn once per variant.
const reactionHeads = new Map();
function drawHead(head, index, expression, x, y, w, h) {
  if (expression) {
    const key = index + expression;
    if (!reactionHeads.has(key)) {
      const layer = spriteContext(head.naturalWidth, head.naturalHeight),
        main = c;
      try {
        c = layer;
        c.drawImage(head, 0, 0);
        paintReaction(index, expression);
        reactionHeads.set(key, layer.canvas);
      } finally {
        c = main;
      }
    }
    head = reactionHeads.get(key);
  }
  c.drawImage(head, x, y, w, h);
}

function fighterArt(f, t, isolated = false) {
  if (!isolated && f.flash > 0.052) {
    tintFighter(flashSprite, f, t, '#fff6ef73');
    at(f.x, FLOOR - f.z, 0, f.face, 1);
    c.drawImage(flashSprite.canvas, -280, -360);
    done();
    return;
  }
  const k = f.kind,
    p = !k,
    air = f.z > 1,
    run = !!f.run,
    clock = f.stride;
  const a = f.attack;
  const pose = combatPose(a),
    attack = pose.extension;
  const wind = a && !a.impact ? Math.min(1, a.t / a.wind) : 0;
  const speed = f.dash ? 1 : run ? 0.53 : 0;
  const tilt = f.dead ? -1.7 * f.dead : f.stun ? -0.27 : 0.36 * speed + attack * pose.lean - wind * 0.19;
  const scale = p || f.elite ? 1.06 : f.boss ? 1.3 : k === 3 ? 1 : 0.94;
  const bounce =
    (run ? 4 * Math.abs(sin(clock)) : sin(t * 4 + f.id) * 2) - wind * 10 - (f.dash ? 17 : 0);
  const x = f.x,
    y = FLOOR - f.z;
  at(x, y, 0, f.face * scale, scale);
  c.translate(0, -pose.lift * attack);
  if (a?.move === 'wheel' && !reduceMotion) {
    c.translate(0, -99);
    c.rotate((tau * a.t) / a.len);
    c.translate(0, 99);
  }
  if (pose.turn && cos(pose.turn) < 0) c.scale(-1, 1);
  if (f.boss && !isolated) aura(0, -108, 112, 151, battle.stage.color);
  if (f.elite && !isolated && !f.dead) {
    const color = specials[f.elite].color;
    aura(0, -100, 114, 139, color);
    for (let i = 0; i < 6; i++) {
      const u = (t + i / 6) % 1;
      sparkle((i % 2 ? 1 : -1) * (76 + sin(u * tau) * 13), -u * 200, 11 * sin(u * Math.PI), color);
    }
  }
  if (f.dead) c.globalAlpha *= clamp((0.5 - f.dead) / 0.35, 0, 1);
  if (p && f.inv && !f.dash && Math.floor(t * 18) % 2) c.globalAlpha *= f.expression ? 0.82 : 0.57;
  if (p && !isolated && battle.fever) {
    aura(0, -110, 125, 164, '#ffbf12');
    for (let i = 0; i < 7; i++) {
      const u = (t * 1.6 + i * 0.347) % 1;
      sparkle(cos(i * 4) * 82, -u * 245, 11 * sin(u * Math.PI), '#fff8a5');
    }
  }
  const col = f.boss ? ['#382341', '#173969', '#b12530', '#ad72ad'][battle.chapter] : costumes[k],
    hi = f.boss ? battle.stage.color : shine[k],
    trim = f.boss ? battle.stage.color : f.elite ? specials[f.elite].color : accents[k];
  if (k === 6) {
    for (const s of [-1, 1]) {
      at(-12, -68, s * (0.49 + 0.23 * sin(28 * t)));
      oval(-39, 0, 39, 15, '#bbfff4dd', ink, 3);
      oval(-48, -4, 19, 4, '#ffffffbd');
      done();
    }
  } else if (k === 7) {
    at(-9, -84, sin(t * 4) * 0.085 + speed * 0.29);
    path(
      'M0 0 Q-12 45 -70 78 L-28 71 L-16 82 L21 66 L18 7Z',
      grad(0, 82, '#2f1a45', '#624499', '#45caa9'),
    );
    sparkle(-35, 57, 11, '#fff2ad');
    done();
  } else if (k === 4) {
    oval(-32, -35, 15, 15, '#fff1ef', ink);
  }
  if (f.boss && battle.chapter === 2) {
    for (let i = 0; i < 3; i++) {
      at(-15, -38, sin(t * 4 + i) * 0.12 + i * 0.46);
      path('M0 0Q-56 31 -83 -34Q-49 -18 -31 -22Z', grad(-26, 44, '#fff6da', '#ffac3d', '#ed5522'));
      done();
    }
  }
  if (f.boss && battle.chapter === 3) {
    for (const s of [-1, 1]) {
      at(0, -42, s * sin(4 * t) * 0.14, s, 1);
      path(
        'M0 0 Q36 -55 102 -70 Q91 -40 70 -35 L88 -36 Q70 -12 52 -10 L68 -10 Q48 10 0 0',
        grad(-70, 80, 'white', '#ffe7b6', '#ffadaf'),
      );
      done();
    }
  }
  const leg = (s) => {
    const kick = s === 1 ? attack * (p ? pose.kick : k === 1 ? 1.25 : 0) : 0;
    const phase = run && !kick ? sin(clock) * s : 0;
    at(s * 12, -35 - bounce * 0.5, -s * (air ? 0.61 : 0.34) + phase * 0.94 + speed * 0.43 - kick);
    const h = (air || phase > 0.45 ? 21 : 29) + (kick ? pose.foot * attack : 0);
    line(0, 0, 0, h, ink, p ? 29 : 20);
    line(0, 0, 0, h, p ? col : '#fff2f4', p ? 23 : 15);
    if (!p) line(0, 11, 0, h, trim, 14);
    oval(4, h, p ? 16 : 13, 10, p ? '#8e7e9d' : col, ink, 3);
    if (p) oval(10, h + 1, 9, 6, '#fff0ed');
    line(0, h + 7, 11, h + 7, trim, 2);
    done();
  };
  if (p) {
    at(-12, -41, 0);
    const tail = 'M0 0 C-48 32 -78 0 -77 ' + (-22 + sin(t * 4) * 14 + speed * 27) + ' q0 -14 10 -14';
    path(tail, null, ink, 20);
    path(tail, null, col, 14);
    done();
  }
  leg(-1);
  leg(1);
  at(0, -(p ? 39 : 47) - bounce, tilt);
  const arm = (s) => {
    const lead = s === 1,
      extended = attack * (lead ? pose.front : pose.back);
    // Keep the last swing visible even after its charge has been spent.
    const equipped = a?.move ? a.kind : f.weapon?.kind;
    const hasGear = lead && equipped && !(equipped === 4 && a?.impact);
    const back = lead ? 1 : -1;
    // Throw the arms outward on impact, leaving the eyes and mouth clear.
    const recoil = Math.min(1, f.stun * 8);
    const fistX =
      back * (39 + recoil * 17 - wind * 8) + extended * (hasGear ? 24 : lead ? 54 : 129) - speed * 30;
    const fistY =
      -28 +
      (s === 1 ? -10 : 2) +
      sin(clock) * speed * 23 +
      (lead ? 9 : -18) * recoil -
      (extended ? attack * pose.high : 0) -
      wind * 10;
    line(s * 16, -34, fistX, fistY, ink, 25);
    line(s * 16, -34, fistX, fistY, col, 19);
    line(s * 17, -38, fistX, fistY - 4, hi, 4);
    at(fistX, fistY);
    if (hasGear) {
      const ready =
        a?.move === 'reverse' ? 0.66 : [0, -0.88, -0.05, -0.94, -0.56, -0.56, -0.31][equipped];
      const angle = equipped === 2 ? -tilt : ready - wind * 0.77 + extended * pose.blade;
      at(0, 0, angle);
      gear(equipped);
      done();
    }
    if (k === 4) {
      oval(0, 0, 17, 16, '#fff3ec', ink);
      oval(5, 2, 8, 8, '#ff91ae');
    } else if (p) paw(0.9 + extended * 0.35);
    else oval(0, 0, 11, 11, '#ffd6cd', ink, 2.7);
    done();
  };
  if (!pose.back) arm(-1);
  path('M-21 -46 Q-34 -9 -21 3 Q-3 14 23 3 Q32 -15 20 -47Z', grad(-44, 52, hi, col, '#402847'));
  if (!p) {
    path('M-22 -15 Q-31 0 -40 6 Q-2 24 38 7 L22 -15Z', k === 1 ? trim : col);
    path('M-38 6 Q-4 22 37 7', null, k === 2 ? '#ffbd82' : '#fff5fe', 4);
    for (let i = -2; i <= 2; i++) line(i * 10, -8, i * 15, 7, hi, 2);
  } else oval(4, -20, 17, 24, '#fff4ee', '#504058', 2);
  if (k === 6) for (let i = 0; i < 2; i++) line(-19, -12 - 12 * i, 21, -12 - 12 * i, trim, 7);
  if (k === 5) for (let i = -2; i <= 2; i++) line(i * 7, -7, i * 7, -19 - 6 * sin(t * 12 + i), trim, 4);
  path('M4 -43 Q-22 -61 -14 -32 L4 -38 Q24 -26 20 -50 Z', k === 2 ? '#569bf7' : '#36203e', ink, 2.6);
  oval(4, -39, 6.5, 6.5, '#ffd657', ink, 2);
  at(1, -45, -tilt * 0.56 + sin(clock) * 0.04);
  if (!f.boss && (k === 1 || k === 3)) {
    lockHair(k, -1, t, speed);
    lockHair(k, 1, t, speed);
  }
  const head = f.boss ? bossHeads[battle.chapter] : heads[k],
    w = p ? 143 : 135;
  if (head.naturalWidth) {
    const h = (w * head.naturalHeight) / head.naturalWidth;
    drawHead(head, f.boss ? heads.length + battle.chapter : k, f.expression, -w / 2, -h + 8, w, h);
  }
  done();
  arm(1);
  if (pose.back) arm(-1);
  if (k === 7 && !f.dead) {
    at(f.stun ? 77 : 46, -41 - attack * 48 + sin(t * 5) * 5, -0.18);
    oval(0, -21, 13, 13, '#413773', ink, 3);
    sparkle(0, -21, 14, trim);
    oval(0, -21, 19 + wind * 7, 19 + wind * 7, null, trim, 2);
    done();
  }
  done();
  done();
}
function dropArt(d, t, near) {
  at(d.x, FLOOR + (arenaView?.pickupOffset ?? 39) - d.z);
  oval(0, 8 + d.z, 62, 9, '#260f424a');
  at(0, sin(t * 3 + d.x) * 4 - 8, -0.17);
  aura(0, -5, 82, 40, near ? '#54ffff' : '#ffbf1c');
  const compact = d.w.kind >= 3 ? 0.82 : 1;
  c.scale(compact, compact);
  c.translate(-[0, 44, 25, 46, 24, 34, 43][d.w.kind], d.w.kind >= 3 ? -7 : 0);
  gear(d.w.kind);
  done();
  sparkle(45, -17, 7 + sin(t * 6 + d.x) * 5, '#fffec0');
  if (d.z <= 0) {
    const label = gearNames[d.w.kind].toUpperCase();
    const w = label.length * 10 + (near ? 74 : 30);
    box(-w / 2, 11, w, 31, 9, near ? '#66ffff' : '#241139ed', near ? 'white' : '#e2bed8', 2);
    words(
      (near ? (touchUI.matches ? 'GEAR' : '[E]') + ' ' : '') + label,
      0,
      27,
      17,
      near ? ink : '#fff',
    );
  }
  done();
}
function effectArt(e) {
  const u = e.t / e.len;
  at(e.x, e.y);
  c.globalAlpha = 1 - u * u;
  switch (e.type) {
    case 'perfect': {
      const r = e.range * (1 - (1 - u) ** 4);
      oval(0, 0, r, r * 0.36, null, '#ffaf24', 12 * (1 - u) + 2);
      oval(0, 0, r, r * 0.36, null, '#fff7bf', 5);
      for (let i = 0; i < 16; i++) {
        const x = cos((tau * i) / 16) * r,
          y = sin((tau * i) / 16) * r * 0.36;
        line(x * 0.84, y * 0.84, x, y, '#fff9b6', 4);
        sparkle(x, y, i % 2 ? 11 : 22, '#fff384');
      }
      break;
    }
    case 'blaze':
      for (let x = 15; x < e.width; x += 32) {
        const h = (0.8 + 0.27 * sin(x)) * sin(Math.PI * (0.15 + 0.85 * u));
        at(x, 0, 0, 1, h);
        path(
          'M-17 0Q-25 -28 -10 -48L-8 -29Q8 -51 3 -86Q32 -39 15 0Z',
          grad(-86, 86, '#ff455c', '#ff9a30', '#fffa96'),
          '#fff4ae',
          3,
        );
        done();
      }
      break;
    case 'blink':
      for (const side of [-1, 1]) {
        at(0, 0, side * 0.42);
        oval(0, 0, e.radius * (1 + u * 0.2), 12 * (1 - u), specials.blink.color, '#fff', 4);
        done();
      }
      break;
    case 'landing':
      oval(0, -4, e.radius * (0.46 + u * 0.54), 27 * u, null, '#ff80ac', 8);
      for (let i = -3; i <= 3; i++)
        sparkle((i * e.radius * u) / 3, -u * 68 * (1 - Math.abs(i) / 5), 18, '#fff');
      break;
    case 'resist':
      c.translate(0, -25 * u);
      path('M0 -20 L18 -13 Q18 12 0 21 Q-18 12 -18 -13Z', grad(-20, 41, '#fff99c', '#ff9912'), ink, 4);
      path('M0 -13 L11 -9 Q11 5 0 13Z', '#fffbda', null);
      break;
    case 'beam': {
      const w = e.width * (1 - u * 0.65);
      c.fillStyle = grad(-680, 680, e.color + '44', e.color + 'cc', '#fff');
      c.fillRect(-w / 2, -680, w, 680);
      for (let i = 0; i < 9; i++)
        sparkle(((i - 4) * w) / 10, -u * (160 + i * 49), 24 * (1 - u), 'white');
      break;
    }
    case 'streak':
      for (let i = -2; i <= 2; i++)
        line(e.end * u * 0.67, i * 17, e.end * u, i * 17, e.color || '#ffbd56', 11 - Math.abs(i) * 3);
      line(0, 0, e.end * u, 0, 'white', 6);
      break;
    case 'shock':
      c.fillStyle = grad(-140, 140, '#ff1e8100', '#f92a97ad', '#fff');
      c.fillRect(0, -140, WIDTH, 145);
      for (let i = 0; i < 28; i++) sparkle(i * 54, -u * (90 + sin(i) * 55), 26 * (1 - u), '#fff');
      break;
    case 'label':
      c.translate(0, -55 * u);
      c.transform(1, 0, -0.14, 1, 0, 0);
      words(e.text, 0, 0, (e.text.length > 4 ? 28 : 39) * (1 + sin(u * 6) * 0.15), e.color, 'center', 7);
      break;
    case 'dust':
      for (let i = 0; i < 9; i++)
        oval((i - 4) * 17 * u, -Math.abs(sin(i * 8)) * 24 * u, 18 * (1 - u), 11 * (1 - u), '#ffdfb9b0');
      break;
    case 'ghost':
      if (cachedTrail !== e.trail) {
        const weapon = e.trail.kind ? { kind: e.trail.kind } : null;
        tintFighter(
          trailSprite,
          {
            ...battle.hero,
            weapon,
            z: e.trail.air ? 2 : 0,
            attack: null,
            dash: 1,
            dead: 0,
            stun: 0,
            run: 0,
          },
          battle.time,
          '#52ecffad',
        );
        cachedTrail = e.trail;
      }
      c.globalAlpha = 0.46 * (1 - u);
      c.scale(e.face, 1);
      c.drawImage(trailSprite.canvas, -160, -240);
      break;
    case 'slash':
      if (e.move === 'meteor' || e.move === 'aftershock') {
        const pair = e.move === 'aftershock';
        const color = pair ? '#a884ff' : '#ff873f';
        const reach = e.range * (0.48 + 0.48 * (1 - (1 - u) ** 3));
        for (const side of pair ? [-1, 1] : [e.face]) {
          at(0, 0, 0, side, 1);
          for (let i = -2; i <= 2; i++) {
            const end = reach - 8 * i * i;
            line(40 + u * 104, i * 12, end, i * 22, color, 19);
            line(40 + u * 104, i * 12, end, i * 22, '#fffac6', 6);
          }
          at(reach, 0, 0.32);
          oval(0, 0, 61, 61, color + '80', 'white', 5);
          paw(2.7);
          done();
          done();
        }
        break;
      }
      if (e.move === 'heel' || e.move === 'crescent') {
        const heel = e.move === 'heel';
        const color = heel ? '#ffb629' : '#ff65ce';
        at(0, heel ? 52 : 5, 0, (e.face * e.range) / 290, 1);
        c.rotate(-0.56 + 0.65 * u);
        path('M28 -147Q288 -158 277 90Q223 -93 28 -147', color, null);
        path('M78 -145Q245 -126 276 72Q234 -103 78 -145', '#fff', null);
        for (let i = 0; i < 6; i++) sparkle(104 + i * 34, -135 + i * i * 8, 21 * (1 - u), '#fff3ac');
        done();
        break;
      }
      if (e.move === 'slide') {
        c.scale(e.face, 1);
        for (let i = 0; i < 4; i++) {
          const x = e.range * (0.67 + 0.32 * u) - i * 18;
          line(-64 + u * 143, 82 - i * 9, x, 78 - i * 15, '#3ce0ff', 10);
          line(4 + u * 128, 82 - i * 9, x, 78 - i * 15, 'white', 4);
          sparkle(x, 78 - i * 15, 17, '#fff9aa');
        }
        break;
      }
      if (e.move === 'rocket' || e.move === 'pop') {
        const candy = e.move === 'pop';
        at(e.face * e.range * 0.57, 55, 0, e.face, 1);
        for (let i = -2; i <= 2; i++) {
          const h = (115 + u * 126) * (1 - i * i * 0.11);
          const x = i * (31 + u * 20);
          line(i * 12, 8, x, -h, candy ? '#ff6fc5' : '#ff9640', 18);
          line(i * 12, 8, x, -h, '#fffdc0', 6);
          at(x, -h, u * 4);
          if (candy) {
            path('M-27 -12L0 0L27 -12V12L0 0L-27 12Z', '#fff2b1', ink, 2);
            oval(0, 0, 14, 14, i % 2 ? '#8b67ef' : '#ff438e', 'white', 3);
            line(-6, -5, 6, 5, 'white', 4);
          } else star(19, '#ffbb34');
          done();
        }
        done();
        break;
      }
      if (e.move === 'tremor' || e.move === 'starfall') {
        const stars = e.move === 'starfall';
        const r = e.range * (1 - (1 - u) ** 3);
        oval(0, 75, r, 0.16 * r, null, stars ? '#ff7fcc' : e.follow ? '#ff8941' : '#ffd14e', 16);
        oval(0, 75, r, 0.16 * r, null, 'white', 5);
        for (let i = -3; i <= 3; i++) {
          const x = (r * i) / 3;
          if (stars) {
            const y = 56 - (1 - u) ** 3 * (315 - 43 * Math.abs(i));
            line(x + e.face * 65, y - 134, x, y, '#f367c99e', 23);
            line(x + e.face * 42, y - 87, x, y, '#fffee2', 7);
            at(x, y, u * 4);
            star(27, '#ffcd39');
            done();
          } else {
            const h = (i % 2 ? 93 : 52) * sin(Math.PI * u);
            line(x, 74, x + i * 9, 74 - h, '#ff9d35', 12);
            sparkle(x + i * 9, 74 - h, 17, 'white');
          }
        }
        break;
      }
      if (e.move === 'wheel' || e.move === 'chorus') {
        const bell = e.move === 'chorus';
        const r = e.range * (bell ? 1 - u * 0.84 : 0.56 + u * 0.44);
        at(0, 0, 0, 1, bell ? 0.32 : 0.71);
        oval(0, 0, r, r, null, bell ? '#bf67ff' : '#3ce5fe', 17);
        oval(0, 0, r, r, null, 'white', 4);
        for (let i = 0; i < 8; i++) {
          at(0, 0, (tau * i) / 8 + u * e.face * 2);
          c.translate(r, 0);
          if (bell) path('M12 -19L-9 0L12 19', null, '#affff1', 8);
          else sparkle(0, 0, 27, '#fff2bc');
          done();
        }
        done();
        break;
      }
      if (e.move === 'laser') {
        c.scale(e.face, 1);
        c.translate(70, 0);
        c.shadowColor = '#39efff';
        c.shadowBlur = 20;
        const w = 13 + 27 * sin(u * Math.PI);
        line(0, 0, WIDTH, 0, '#8871ff', w * 1.8);
        line(0, 0, WIDTH, 0, '#67fcff', w * 1.4);
        line(0, 0, WIDTH, 0, 'white', w);
        for (let i = 0; i < 7; i++) sparkle(185 * i + 155 * u, cos(i * 4) * w, 30, '#fff3a2');
        break;
      }
      if (e.move === 'mirage' || e.move === 'flare') {
        const color = e.move === 'mirage' ? '#8afaff' : '#ffe039';
        const radius = e.range * (1 - (1 - u) ** 3);
        for (const side of [-1, 1]) {
          at(0, 0, side * 0.23, side, 1);
          oval(0, 0, radius, radius * 0.39, null, color + '4d', 24 * (1 - u) + 3);
          oval(0, 0, radius, radius * 0.39, null, color, 13 * (1 - u) + 2);
          oval(0, 0, radius, radius * 0.39, null, 'white', 3);
          at(radius, 0, u * tau);
          if (e.move === 'mirage') paw(1.2);
          else star(26, color);
          done();
          done();
        }
        break;
      }
      if (['quake', 'candy'].includes(e.move)) {
        const color = e.move === 'quake' ? '#ff9c40' : '#ff65b3';
        const radius = e.range * (1 - (1 - u) ** 3);
        c.shadowBlur = 11;
        c.shadowColor = color;
        oval(0, 77, radius, 0.18 * radius, null, color, 13);
        oval(0, 77, radius, 0.18 * radius, null, 'white', 4);
        for (const side of [-1, 1]) {
          for (let i = 1; i <= 5; i++) {
            const h = (28 + 78 * Math.abs(sin(2.7 * i))) * sin(Math.PI * u);
            at((side * radius * i) / 5, 74, side * 0.29, 1, h / 80);
            path('M-18 0L-10 -53L1 -86L15 -53L18 0Z', color, '#fff8e0', 2);
            path('M-10 -53L1 -86L-2 -6Z', '#fff', null);
            done();
          }
        }
        break;
      }
      if (['chime', 'echo', 'prism', 'cyclone'].includes(e.move)) {
        c.shadowColor = e.move === 'cyclone' ? '#75ffdd' : '#c361ff';
        c.shadowBlur = 15;
        const radius = (e.move === 'prism' ? 210 : e.range) * (0.23 + 0.81 * u);
        for (let i = 0; i < 3; i++) {
          const r = radius * (1 - i * 0.14);
          oval(0, 24 - i * 33, r, r * 0.33, null, i === 1 ? 'white' : c.shadowColor, 8 * (1 - u) + 2);
          for (const side of [-1, 1])
            sparkle(
              r * side * cos(u * 4 + i),
              24 - i * 33 + r * 0.33 * side * sin(u * 4 + i),
              20,
              'white',
            );
        }
        break;
      }
      if (e.move === 'petals' || e.move === 'pounce') {
        c.scale(e.face, 1);
        c.translate(e.range * 0.55, 0);
        c.rotate(e.follow ? -0.5 : 0.5);
        c.translate(-e.range * 0.55, 0);
        c.shadowColor = '#ff6bd1';
        c.shadowBlur = 18;
        for (let i = -1; i <= 1; i++) {
          const end = e.range * (0.78 + u * 0.33) - Math.abs(i) * 24;
          line(42 + u * 110, i * 23, end, i * 19, '#ff70c7', 17);
          line(42 + u * 110, i * 23, end, i * 19, 'white', 6);
          sparkle(end, i * 19, 22, '#fffacc');
        }
        break;
      }
      if (['spin', 'sweep', 'orbit', 'dive'].includes(e.move)) {
        const color = e.move === 'orbit' ? '#ff83dc' : e.move === 'dive' ? '#ffb628' : '#48f7fa';
        c.translate(0, e.move === 'spin' ? 17 : 58);
        c.rotate(e.move === 'spin' ? (e.follow ? 0.2 : -0.2) : e.move === 'orbit' ? -0.15 : 0);
        c.scale(1, 0.24);
        c.shadowColor = color;
        c.shadowBlur = 15;
        for (const offset of [0, Math.PI]) {
          const start = offset + u * 3.5;
          c.beginPath();
          c.arc(0, 0, e.range * (0.56 + u * 0.5), start, start + 2.74);
          c.strokeStyle = color;
          c.lineWidth = 29 * (1 - u) + 2;
          c.stroke();
          c.strokeStyle = 'white';
          c.lineWidth = 8;
          c.stroke();
        }
        break;
      }
      if (['crush', 'jab', 'cross', 'blitz', 'air', 'kick'].includes(e.move)) {
        const color = e.move === 'crush' ? '#ffcf29' : e.move === 'blitz' ? '#ed82ff' : '#52faff';
        c.scale(e.face, 1);
        c.rotate(e.move === 'air' ? 0.44 : e.move === 'kick' ? -0.2 : e.follow ? -0.33 : 0.04);
        c.translate(0, e.move === 'kick' ? 38 : 0);
        c.shadowColor = color;
        c.shadowBlur = 12;
        for (let i = -1; i <= 1; i++) {
          const end = e.range * (0.64 + u * 0.45) - Math.abs(i) * 18;
          line(30 + u * 83, i * 23, end, i * 15, color, 13);
          line(30 + u * 83, i * 23, end, i * 15, '#fff', 5);
        }
        break;
      }
      if (['upper', 'rising', 'reverse', 'vault'].includes(e.move)) {
        c.translate(e.face * 18, 35);
        c.scale(e.face, -1);
        c.rotate(-0.17 + u * 0.83);
        c.scale(1, e.move === 'rising' ? 1.9 : 1.35);
        c.shadowColor = '#ff66bd';
        c.shadowBlur = 13;
        path('M0 -22 Q164 -12 88 133 Q216 -13 0 -22', '#ff84da', null);
        path('M14 -19 Q187 0 89 135 Q196 3 14 -19', '#fff', null);
        break;
      }
      c.scale((e.face * e.range) / 165, e.heavy ? 1.4 : 1);
      c.rotate(-0.54 + u * 1.18);
      c.shadowBlur = 15;
      c.shadowColor = e.enemy ? '#ff0c54' : e.move === 'bonk' ? '#ffe73e' : '#15fffc';
      path(
        'M12 -77 C184 -76 234 35 31 57 C155 13 162 -39 12 -77',
        e.enemy ? '#fe4696ad' : e.move === 'bonk' ? '#ffaf45d9' : '#5dfdffbf',
        null,
      );
      path('M8 -72 C158 -72 219 12 79 45 Q238 -4 8 -72', '#fff', null);
      break;
    case 'burst':
      for (let i = 0; i < 14; i++) {
        at(0, 0, i * 2.4);
        const r = (e.force ? 170 : 112) * (1 - (1 - u) ** 3) * (0.55 + 0.45 * Math.abs(sin(i * 14)));
        path(
          'M' + r * u + ' -5 L' + r + ' 0 L' + r * u * 0.7 + ' 6Z',
          i % 2 ? '#fffad5' : e.player ? '#ff486a' : '#ffb71b',
          null,
        );
        done();
      }
      sparkle(0, 0, 65 * (1 - u) ** 2, 'white');
      break;
  }
  done();
}
const formatScore = (n) =>
  String(n)
    .padStart(6, '0')
    .replace(/(\d)(?=(\d{3})+$)/g, '$1,');
function meterBar(x, y, w, h, fraction, colors) {
  box(x, y, w, h, h / 2, '#251539', ink, 5);
  if (fraction > 0)
    box(x + 2, y + 2, (w - 4) * Math.min(1, fraction), h - 4, (h - 4) / 2, grad(y, h, ...colors));
}
function hud(b) {
  const p = b.hero;
  const view = arenaView;
  const scale = view?.hudScale ?? 1;
  const tall = view?.tall;
  const span = view ? (view.w - 2 * view.left) / scale : WIDTH;
  at(view?.left ?? 0, view?.top ?? 0, 0, scale, scale);
  at(27, 23);
  path('M48 0H393L361 87H48Z', '#271646e8', '#fff0ff', 3);
  words('Mochi', 105, 19, 25, '#fff', 'left');
  words(p.hp + ' / 100', 348, 19, 18, '#ffe9f0', 'right');
  meterBar(85, 35, 272, 22, p.hp / 100, ['#ffe3eb', '#ff5497', '#f22166']);
  meterBar(85, 63, 186, 15, b.fever ? b.fever / 6 : b.meter / 100, [
    '#fff',
    b.fever ? '#ffd637' : '#52fcff',
    b.fever ? '#ff9d14' : '#2b9cff',
  ]);
  words('FEVER', 312, 71, 17, '#ffdf51');
  oval(49, 47, 52, 52, grad(0, 100, '#fff', '#ffabd4'), '#fff', 7);
  oval(49, 47, 51, 51, null, ink, 4);
  if (heads[0].naturalWidth) drawHead(heads[0], 0, p.expression, 2, 2, 94, 90);
  box(2, 109, 217, 42, 14, '#21123eea', '#dcbffc', 2);
  at(29, 130, 0, 0.66, 0.66);
  if (!p.weapon) paw(1.18);
  else {
    c.scale(0.6, 0.6);
    c.translate(-[0, 39, 25, 46, 24, 34, 43][p.weapon.kind], 0);
    gear(p.weapon.kind);
  }
  done();
  words(gearNames[p.weapon?.kind || 0].toUpperCase(), 61, 131, 20, 'white', 'left');
  if (p.weapon) words(String(p.weapon.uses), 204, 131, 21, '#ffd84a', 'right');
  box(231, 109, 129, 42, 14, '#21123eea', '#dcbffc', 2);
  words('DASH', 244, 131, 18, '#fff', 'left');
  meterBar(300, 124, 48, 12, 1 - p.cool / 0.68, ['#fff', '#82ffff', '#24bcff']);
  done();
  const scoreX = !view ? 1160 : tall ? span - 26 : (view.tools.left - view.left) / scale - 22;
  const scoreY = tall ? (view.tools.bottom - view.top) / scale + 20 : 24;
  at(tall ? 205 : span / 2, tall ? 204 : 0);
  path('M-160 -4H160L128 79Q125 88 115 88H-115Q-125 88 -128 79Z', '#251341ef', '#fff4ff', 3);
  const waveLabel = String(b.wave).padStart(2, '0');
  words('WAVE  ' + waveLabel + ' / ' + waves.length, 0, 32, 35, '#ffe367', 'center', 4);
  const boss = b.activeBoss;
  const count = b.queue.length + b.enemies.filter((e) => !e.dead).length;
  words(count + (boss ? ' IN PLAY' : ' REMAINING'), 0, 66, 18, 'white');
  done();
  // The gap between the thumbs stays clear of fighters and wave announcements.
  const comboY = !view ? 0 : tall ? scoreY + 78 : (view.h - view.top) / scale - 298;
  at(tall ? span - 240 : span / 2, comboY);
  if (b.combo > 1) {
    at(0, 136, -0.055);
    c.transform(1, 0, -0.17, 1, 0, 0);
    words(
      b.combo + ' HIT' + (b.combo > 1 ? 'S!' : ''),
      0,
      0,
      54,
      grad(-20, 43, '#fffec5', '#ffb320'),
      'center',
      10,
    );
    done();
  }
  if (b.fever) words('FEVER  ×2', 0, 188, 38, '#ffda42', 'center', 8);
  done();
  at(scoreX, scoreY);
  words(formatScore(b.score), 0, 22, 47, '#fff', 'right', 8);
  words('BEST  ' + formatScore(Math.max(b.score, best)), 0, 67, 22, '#ffe471', 'right', 6);
  done();
  if (boss) {
    at(span - 240, scoreY + 120);
    box(-194, -21, 388, 68, 18, '#251341ee', '#ffe9fd', 2);
    words(b.stage.boss.toUpperCase(), -166, 0, 25, b.stage.color, 'left');
    words(boss.hp + ' / ' + boss.max, 166, 0, 19, '#fff', 'right');
    meterBar(-168, 18, 336, 16, boss.hp / boss.max, ['white', b.stage.color, '#bf377e']);
    done();
  }
  at(0, tall ? 120 : 0);
  if (b.callout?.until > b.time) {
    const remaining = b.callout.until - b.time;
    at(211, 220, -0.045);
    c.globalAlpha = clamp(remaining * 4, 0, 1);
    c.transform(1, 0, -0.15, 1, 0, 0);
    if (b.callout.perfect) {
      words('PERFECT DODGE!', 0, 0, 42, grad(-18, 36, '#fffffb', '#ffe947', '#ffa625'), 'center', 9);
      words('MIRAGE COUNTER ×2', 0, 36, 23, '#91fff7', 'center', 6);
    } else words(b.callout.text.toUpperCase() + '!', 0, 0, 35, '#91fff7', 'center', 8);
    done();
  }
  const callout = b.callout?.until > b.time;
  if ((p.weapon || (p.chainTime && p.followUp)) && !(callout && b.callout.perfect)) {
    const keys = touchUI.matches ? { J: 'LIGHT', K: 'HEAVY' } : { J: 'J', K: 'K' };
    const gear = loadouts[p.weapon?.kind || 0];
    let options = followUps[p.followUp];
    if (p.weapon) {
      const count = p.chainTime ? p.chain + 1 : 0;
      if (count === 1) options = { K: gear.quick, JK: gear.combo };
      else if (count === 2) options = { K: gear.combo };
      else if (count === 3) options = { K: gear.heavy };
      else options = { JK: gear.quick, JJK: gear.combo };
    }
    let y = callout ? 264 : 209;
    const pendingCost = p.attack && !p.attack.impact ? (p.attack.heavy ? 2 : 1) : 0;
    for (const [sequence, next] of Object.entries(options)) {
      // Any final charge can power a heavy, but each setup hit needs its own charge.
      if (p.weapon && p.weapon.uses - pendingCost < sequence.length) continue;
      const hint =
        Array.from(sequence, (key) => keys[key]).join(' ') + '   •   ' + moves[next].name.toUpperCase();
      words(
        hint,
        207,
        y,
        touchUI.matches ? 18 : 22,
        sequence.length === 1 ? '#ffdf56' : '#9ffffb',
        'center',
        6,
      );
      y += 29;
    }
  }
  done();
  if (b.banner > 0 || b.breakTime) {
    const bannerY = view ? (view.ground * (tall ? 0.58 : 0.46) - view.top) / scale : 276;
    const size = view && boss ? 0.85 : 1;
    at(span / 2, bannerY, -0.055, size, size);
    c.globalAlpha = clamp((b.breakTime || b.banner) * 3, 0, 1);
    c.transform(1, 0, -0.13, 1, 0, 0);
    const title = b.breakTime
      ? 'WAVE CLEAR!'
      : boss
        ? 'BOSS  •  ' + b.stage.boss.toUpperCase()
        : b.wave === waves.length
          ? 'FINAL WAVE!'
          : 'WAVE ' + waveLabel;
    words(title, 0, 6, 80, '#e83a80', 'center', 18);
    words(title, 0, 0, 80, grad(-33, 65, 'white', '#ffe857', '#ffae12'), 'center', 9);
    if (b.breakTime)
      words(
        b.bossWave
          ? 'CHAPTER COMPLETE'
          : p.hp === 100
            ? 'FULL HEALTH'
            : '+' + Math.min(b.heal, 100 - p.hp) + ' HEALTH',
        0,
        67,
        29,
        '#94ffff',
        'center',
        6,
      );
    else if (!boss) words(b.stage.name.toUpperCase(), 0, -69, 30, '#92fbff', 'center', 6);
    done();
  }
  done();
}
function petals(t, w, h) {
  if (reduceMotion) return;
  const size = Math.min(w / WIDTH, h / HEIGHT);
  for (let i = 0; i < 36; i++) {
    const x = ((((i * 463 + 1600 - t * (34 + (i % 3) * 23)) % 1600) + 1600) % 1600) - 60;
    const y = ((i * 127 + t * (27 + (i % 4) * 8)) % 880) - 40 + sin(i + t) * 15;
    const s = (0.38 + (i % 6) * 0.15) * size;
    at((x * w) / WIDTH, (y * h) / HEIGHT, t + i, s, s * cos(t * 2 + i));
    c.globalAlpha = 0.68;
    if (battle.chapter % 2) sparkle(0, 0, 8, battle.chapter === 1 ? '#9fffff' : '#fff391');
    else path('M-10 0Q-5 -8 10 -2 Q4 8 -10 0', battle.chapter === 2 ? '#ff8a35' : '#ffbfdc', null);
    done();
  }
}
function danger(f) {
  const a = f.attack;
  if (!a?.special || !windingUp(a)) return;
  const { color, cue } = specials[a.special],
    u = a.t / a.wind;
  function zone(x, w, h) {
    c.fillStyle = grad(FLOOR - h, h, color + '00', color + '99');
    c.fillRect(x, FLOOR - h, w, h);
    line(x, FLOOR, x + w, FLOOR, ink, 12);
    line(x, FLOOR, x + w, FLOOR, color, 7);
    line(x, FLOOR, x + w * u, FLOOR, 'white', 6);
  }
  if (a.special === 'blaze') {
    zone(a.left, a.right - a.left, 105);
    for (let x = a.left + 25; x < a.right; x += 50) {
      at(x, FLOOR - 14 - u * 36);
      path('M-10 6L0 -9L10 6L0 0Z', color, ink, 2);
      done();
    }
  } else if (a.special === 'blink') {
    zone(a.end - a.radius, a.radius * 2, 176);
    at(a.end, FLOOR - 85);
    oval(0, 0, 26 + 29 * u, 88, '#30104b99', color, 5);
    for (const side of [-1, 1]) {
      at(side * (a.radius - 80 * u), 0, 0, side, 1);
      path('M9 -23L-8 0L9 23', null, '#fff', 5);
      done();
    }
    done();
  } else if (a.special === 'storm') {
    for (const x of a.targets) {
      zone(x - a.radius, a.radius * 2, 485);
      at(x, FLOOR - 398 + u * 105);
      path('M-2 -31H18L5 -8H22L-13 32L-4 5H-21Z', color, ink, 4);
      done();
    }
  } else if (a.special === 'hop' || a.special === 'hex') {
    const r = a.radius;
    const hex = a.special === 'hex';
    if (hex) {
      zone(a.end - r, 2 * r, 396);
      for (const x of [a.end - r, a.end + r]) line(x, FLOOR - 332, x, FLOOR, color + '9f', 3);
    }
    at(a.end, FLOOR);
    oval(0, 0, r, 21, color + '52', ink, 5);
    oval(0, 0, r, 21, null, color, 3);
    oval(0, 0, r * (1 - u), 20 * (1 - u), null, '#fff', 3);
    for (const side of [-1, 1]) {
      at(side * r, -34 - 16 * (1 - u), 0, side, 1);
      path('M-12 -10L0 3L12 -10L0 14Z', color, ink, 2);
      done();
    }
    if (hex) {
      at(0, -392 + 80 * u, tau * u);
      oval(0, 0, 26, 26, '#2b1649bd', color, 3);
      star(23, color);
      done();
    }
    done();
  } else if (a.special === 'beat') {
    for (let i = 0; i < 7; i++) {
      const x = f.x + f.face * (60 + i * 32);
      line(x, FLOOR - 6, x, FLOOR - 15 - 27 * Math.abs(sin(u * 10 - i)), color, 6);
    }
  } else if (a.special === 'mend') {
    if (!a.ally.dead) {
      const x = a.ally.x,
        y = FLOOR - a.ally.z - 256;
      line(f.x, FLOOR - 98, x, y, '#ffcf36cc', 7);
      for (let i = 0; i < 4; i++) {
        const v = (i / 4 + u) % 1;
        sparkle(f.x + (x - f.x) * v, FLOOR - 98 + (y - FLOOR + 98) * v, 12, '#fffaab');
      }
      at(x - 52, y);
      oval(0, 0, 18, 18, ink, '#ffcf36', 2);
      line(-13, 0, 13, 0, '#59ffa3', 10);
      line(0, -13, 0, 13, '#59ffa3', 10);
      done();
    }
  } else if (a.special === 'rain') {
    for (const x of a.targets) {
      zone(x - 89, 178, 470);
      at(x, FLOOR - 418 + u * 280, u * 3);
      star(30, color);
      done();
    }
  } else if (a.special === 'eclipse') {
    zone(0, a.safe - 130, 600);
    zone(a.safe + 130, WIDTH - a.safe - 130, 600);
    line(a.safe - 125, FLOOR, a.safe + 125, FLOOR, '#62ffd0', 10);
    words('SAFE', a.safe, FLOOR + 25, 23, '#73ffec', 'center', 6);
  } else if (a.special === 'rush') {
    zone(Math.min(a.start, a.end), Math.abs(a.end - a.start), 124);
    for (let i = 0; i < 5; i++) {
      at(a.start + ((a.end - a.start) * (i + u)) / 5, FLOOR - 33, 0, f.face, 1);
      path('M-13 -15L3 0L-13 15', null, '#ffedb9', 5);
      done();
    }
  } else zone(0, WIDTH, 95);
  if (f.boss && (a.wind - a.t <= 0.65 || ['rain', 'eclipse'].includes(a.special)))
    words(cue, 720, 265, 47, '#ffdf57', 'center', 9);
}
function backdrop(b, w, h, ground) {
  const arena = arenas[b.chapter];
  if (!arenaView) {
    if (arena.naturalWidth) c.drawImage(arena, 0, 0, WIDTH, HEIGHT);
    scenery.stage(b.chapter, b.time);
    return;
  }
  // All four paintings meet the floor at the base of the railing. Crop
  // the skyline there and extend the floor continuously under both thumbs.
  const rail = 510;
  const sx = Math.max(w / WIDTH, ground / FLOOR);
  const sy = Math.min(sx, ground / (FLOOR - 120));
  const x = (w - WIDTH * sx) / 2;
  const horizon = ground - (FLOOR - rail) * sy;
  if (arena.naturalWidth) {
    const split = (arena.naturalHeight * rail) / HEIGHT;
    c.drawImage(arena, x, horizon - rail * sy, WIDTH * sx, HEIGHT * sy);
    c.drawImage(
      arena,
      0,
      split,
      arena.naturalWidth,
      arena.naturalHeight - split,
      x,
      horizon,
      WIDTH * sx,
      h - horizon,
    );
  }
  at(x, horizon - rail * sy, 0, sx, sy);
  scenery.stage(b.chapter, b.time);
  done();
}
function draw(b, t) {
  const view = arenaView;
  const w = view?.w ?? WIDTH,
    h = view?.h ?? HEIGHT;
  const ground = view?.ground ?? FLOOR;
  // Keep the backing buffer near the desktop pixel budget in either orientation.
  const density = view ? Math.min(2.5, Math.sqrt((WIDTH * HEIGHT) / (w * h))) : 1;
  const pw = Math.round(w * density),
    ph = Math.round(h * density);
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
  }
  at(0, 0, 0, pw / w, ph / h);
  c.clearRect(0, 0, w, h);
  c.lineJoin = c.lineCap = 'round';
  backdrop(b, w, h, ground);
  if (b.perfectTime) {
    c.fillStyle = '#24185d52';
    c.fillRect(0, 0, w, h);
  }
  if (b.fever) {
    c.fillStyle = '#98349125';
    c.fillRect(0, 0, w, h);
  }
  petals(b.time, w, h);
  const sx = view?.sx ?? 1,
    sy = view?.sy ?? 1;
  at((w - WIDTH * sx) / 2, (view?.lane ?? FLOOR) - FLOOR * sy, 0, sx, sy);
  if (b.perfectTime) {
    const u = b.perfectTime / perfectDuration;
    at(b.hero.x, FLOOR - b.hero.z - 104, reduceMotion ? 0 : u * 0.36);
    oval(0, 0, 141, 141, '#80fbff1f', '#fff4a8', 3);
    for (let i = 0; i < 24; i++) {
      c.rotate(tau / 24);
      line(0, -141, 0, i % 3 ? -132 : -120, i % 3 ? '#fff' : '#ffe054', i % 3 ? 3 : 6);
    }
    done();
  }
  const shake = reduceMotion ? 0 : b.shake;
  at(sin(t * 174) * shake, cos(t * 147) * shake * 0.5);
  b.enemies.forEach(danger);
  for (const f of [...b.enemies, b.hero]) oval(f.x, FLOOR + 1, 69 - f.z * 0.11, 14, '#280f4280');
  const nearby = b.near();
  for (const d of b.drops) dropArt(d, b.time, nearby === d && !b.hero.weapon);
  for (const e of b.effects) if (e.type === 'ghost') effectArt(e);
  for (const f of [...b.enemies, b.hero]) {
    fighterArt(f, b.time);
    if (f.dead) continue;
    const y = FLOOR - f.z - (f.boss || f.elite ? 301 : f.kind ? 228 : 256);
    if (f.kind) {
      const half = 39;
      const badgeX = clamp(f.x, 74, WIDTH - 74);
      if (f.elite) {
        const color = specials[f.elite].color;
        at(badgeX, y);
        box(-68, -32, 136, 43, 12, ink, '#ffdf58', 3);
        path('M-58 -22L-51 -16L-45 -26L-39 -16L-32 -22L-36 -7H-55Z', '#ffdc37', null);
        words(f.elite.toUpperCase(), 13, -15, 23, color);
        meterBar(-65, 0, 130, 11, f.hp / f.max, ['#fffbd4', '#ffe33a', '#ff971f']);
        done();
      } else if (!f.boss)
        meterBar(clamp(f.x, half + 5, WIDTH - half - 5) - half, y, half * 2, 11, f.hp / f.max, [
          '#fff',
          '#ff755e',
          '#f71567',
        ]);
      if (windingUp(f.attack)) {
        const a = f.attack;
        const soon = a.special !== 'mend' && (a.impact ? a.second : a.wind) - a.t <= 0.16;
        const warnX = f.elite ? badgeX - 48 : f.x;
        at(warnX, y - (f.elite ? 16 : 29), 0, 1 + sin(t * 30) * 0.1, 1);
        oval(0, 0, 19, 19, soon ? '#ffe33a' : '#f32f62', '#fff', 3);
        words('!', 0, 1, 31, soon ? ink : 'white');
        done();
      }
    } else {
      at(f.x, y + sin(b.time * 5) * 4);
      path('M-11 -1H11L0 12Z', '#6dffff', ink);
      words('YOU', 0, -14, 19, '#78ffff', 'center', 5);
      done();
    }
  }
  for (const s of b.shots) {
    at(s.x, FLOOR - s.z);
    if (s.type === 'beat') {
      at(0, 0, 0, Math.sign(s.vx), 1);
      for (let i = 0; i < 5; i++) {
        const h = 9 + 17 * Math.abs(sin(s.age * 14 + i));
        line(-i * 9, -h, -i * 9, h, ink, 9);
        line(-i * 9, -h, -i * 9, h, i === 0 ? 'white' : '#38efff', 6);
      }
      done();
    } else if (s.type === 'pulse') {
      c.shadowColor = '#84fdff';
      c.shadowBlur = 14;
      for (let i = 0; i < 4; i++)
        oval(-Math.sign(s.vx) * i * 16, 0, 13, 40 - i * 7, null, i ? '#3ffcff' : '#fff', 6);
    } else if (s.type === 'relay') {
      const color = s.sign > 0 ? '#ff72b8' : '#66f7ff';
      const tail = -s.vx * 0.075;
      line(tail, 0, 0, 0, color, 16);
      line(tail * 0.72, 0, 0, 0, 'white', 6);
      c.rotate(s.age * 12 * s.sign);
      star(26, color);
    } else if (s.type === 'disc' || s.type === 'halo') {
      c.shadowColor = '#b48bff';
      c.shadowBlur = 15;
      if (s.vx) line(-s.vx * 0.073, 0, 0, 0, '#fbe7ff99', 17);
      c.rotate(s.age * 18);
      if (s.large) {
        oval(0, 0, 64, 64, '#9f70ff5c', '#fff59c', 4);
        c.scale(1.38, 1.38);
      } else c.scale(0.8, 0.8);
      c.translate(-24, 0);
      gear(4);
    } else if (s.type === 'gust' || s.type === 'tempest') {
      c.scale(Math.sign(s.vx), 1);
      c.shadowColor = '#7affd6';
      c.shadowBlur = 11;
      if (s.type === 'tempest') {
        for (let i = 0; i < 8; i++) {
          const x = 12 * sin(i + s.age * 14),
            y = 64 - i * 31;
          oval(x, y, 26 + i * 7, 19, '#55ffcc55', '#6dffdf', 6);
          sparkle(x + (26 + i * 7) * cos(i + s.age * 19), y, 19, 'white');
        }
      } else {
        if (s.heavy) {
          c.scale(1.18, 1.18);
          path('M-52 -65Q45 0 -52 65', null, '#fff6a1', 6);
        }
        path('M-39 -75Q78 0 -39 75Q5 0 -39 -75Z', '#72ffdb', 'white', 4);
        sparkle(11, -11, 15, 'white');
      }
    } else if (s.type === 'throw') {
      c.rotate(s.age * 22);
      c.translate(-35, 0);
      gear(s.kind);
    } else {
      const clr = s.enemy ? '#ff4599' : '#42feff';
      c.shadowColor = clr;
      c.shadowBlur = 14;
      line(-s.vx * 0.065, 0, 0, 0, clr, 13);
      c.rotate(s.age * 14);
      star(s.heavy ? 31 : 21, s.enemy ? '#f9388a' : '#ffd12c');
    }
    done();
  }
  for (const e of b.effects) if (e.type !== 'ghost') effectArt(e);
  done();
  done();
  hud(b);
  done();
}
