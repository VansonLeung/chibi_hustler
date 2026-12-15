'use strict';

// The title uses the same canvas as the fight. The two illustrations supply
// textures for independently pivoted parts, all measured in native art pixels.
const titleScene = (() => {
  const sky = img('rooftop'),
    hero = img('portrait'),
    lettering = img('title');
  const portrait = matchMedia('(max-aspect-ratio: 4/5)');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let parts,
    startTime,
    previous = 0,
    pointer = null,
    lookX = 0,
    lookY = 0,
    tapped = -10;
  let elapsed = 0,
    tall = false,
    paused = false,
    sleeping = false;
  const unit = (v) => clamp(v, 0, 1);
  const smooth = (v) => unit(v) ** 2 * (3 - 2 * unit(v));
  const pulse = (v, width) => Math.exp(-((v / width) ** 2));
  const pop = (v) => 1 + (unit(v) - 1) ** 2 * (2.45 * (unit(v) - 1) + 1.45);
  function pivot(x, y, angle, scale = 1, dx = 0, dy = 0) {
    at(x + dx, y + dy, angle, scale, scale);
    c.translate(-x, -y);
  }

  // Clip only once. The transparent margins let the joints rotate without
  // pulling scenery, letters or unrelated parts of the costume along.
  function layer(source, x, y, w, h, outline) {
    const texture = document.createElement('canvas');
    texture.width = w;
    texture.height = h;
    const ctx = texture.getContext('2d');
    ctx.translate(-x, -y);
    const shape = new Path2D(outline);
    ctx.clip(shape);
    ctx.drawImage(source, 0, 0);
    return (overlay) => {
      c.drawImage(texture, x, y);
      if (overlay) overlay(shape);
    };
  }
  function makeParts() {
    const cut = (...args) => layer(hero, ...args);
    return {
      // Split the words along the dark keyline. The emblem covers the
      // painted bridge between the ears when it rocks on its own pivot.
      chibi: layer(
        lettering,
        25,
        24,
        825,
        290,
        `M68 237 L209 206 L212 199 Q216 193 214 179 Q225 126 260 83 Q269 71 286 74
        Q325 80 372 129 L405 124 L528 111 L599 100 Q646 48 705 32 Q729 25 741 51
        Q755 95 732 165 L835 148 Q849 148 837 161 L772 203 L695 220 L602 238
        L507 252 L454 269 L430 267 L399 273 L382 268 L324 282 L312 287 L273 294
        L268 290 L220 296 Q198 293 192 283 L120 290 L91 295 Q68 297 82 285 L95 274 L43 279
        Q26 281 35 268 L105 247 L70 247 Q62 246 68 237Z`,
      ),
      hustler: layer(
        lettering,
        40,
        194,
        800,
        336,
        `M118 291 L193 284 L201 299 L269 290 L273 294 L315 288 L319 297 L325 284 L382 270 L379 285
        Q405 262 454 269 L457 276 L460 270 L506 255 L602 239 L600 250 L625 244 L695 224
        L772 203 Q824 201 832 252
        Q836 290 806 316 L818 327 Q822 335 814 342 L780 380 L739 401 L728 400
        L720 393 L713 399 L514 434 Q503 436 498 431 L447 450 Q428 455 425 442
        L385 483 Q319 492 223 523 Q210 525 214 514 L235 501 L152 519 L194 496
        L172 497 L159 489 L154 495 L94 519 Q88 521 80 516 L51 493 Q45 489 50 476Z`,
      ),
      emblem: layer(
        lettering,
        393,
        42,
        154,
        116,
        `M405 124 Q391 92 423 77 Q433 55 455 61 Q469 38 499 57
        Q518 57 526 73 Q545 89 528 111 L511 119 Q497 155 470 145
        Q435 164 425 135Z`,
      ),
      tail: cut(
        669,
        850,
        215,
        240,
        `M679 1041 Q794 1030 813 948 Q819 919 792 925
        C737 930 755 848 818 869 C913 893 871 1052 729 1075 L674 1071Z`,
      ),
      // The feet stay planted. Both shoulders pivot independently above the hips.
      legs: cut(
        120,
        940,
        627,
        330,
        `M128 1217 Q130 1190 154 1170 Q173 1143 202 1137 L212 1111
        Q185 1062 266 1033 L290 1029 Q319 991 365 996 Q418 956 455 981 L546 993 L587 1035
        Q627 997 674 1011 Q752 1028 720 1095 L699 1125 Q749 1142 732 1188 Q694 1203 572 1183
        Q555 1178 574 1139 L558 1122 Q520 1116 483 1103 L461 1116 Q429 1137 404 1144 Q399 1164 383 1175
        C396 1254 358 1263 300 1260 Q112 1268 128 1217Z`,
      ),
      body: cut(
        351,
        805,
        337,
        332,
        `M424 956 Q458 943 463 865 L509 841 Q570 881 658 851 Q690 855 665 894
        L658 943 L678 954 L648 989 L638 978 Q639 1076 494 1100 L477 1106
        Q486 1033 433 989 L424 956Z`,
      ),
      // Reuse the underside of the near mitten, without its sleeve, for
      // the open palm. This gives the far wrist its full range of motion.
      palm: cut(
        125,
        715,
        300,
        298,
        `M137 902 Q133 870 145 846 Q148 806 198 770 Q229 728 287 731
         C359 731 409 814 414 872 C411 947 350 992 283 989 Q225 1004 202 968 Q141 947 137 902Z`,
      ),
      bell: cut(
        562,
        888,
        80,
        83,
        'M574 929 Q573 905 591 903 L592 895 L606 895 L610 904 Q637 914 624 939 Q616 958 589 951 Q574 946 574 929Z',
      ),
      earL: cut(319, 422, 229, 222, `M344 618 Q321 536 375 438 L416 430 Q475 446 537 501 L425 599Z`),
      earR: cut(626, 446, 214, 231, `M636 514 Q728 453 801 457 C826 464 835 593 798 661 L707 597Z`),
      lockL: cut(
        182,
        577,
        310,
        180,
        `M465 696 Q366 674 343 681 Q272 678 258 722 Q259 696 309 667 Q240 674 234 713 Q227 695 255 677 Q222 691 220 715 Q208 653 293 651 Q238 646 258 610 Q268 590 291 590 Q250 605 300 637 Q327 653 389 652 L450 634Z`,
      ),
      lockR: cut(
        640,
        647,
        259,
        235,
        `M721 680 Q806 778 849 724
        C884 672 834 677 824 675 C859 662 913 711 832 741
        Q882 749 884 777 Q884 784 877 787 Q880 810 855 818
        Q879 811 869 791 Q863 778 827 766 C858 808 846 842 824 846
        Q837 841 840 824 Q820 848 797 838 Q837 845 805 797
        Q805 821 788 828 Q788 852 764 860 Q780 857 777 839
        Q773 846 762 848 Q745 877 723 869 Q739 874 749 856
        Q714 865 685 856 Q699 862 713 840 L657 841Z
        M789 794 Q788 800 783 809 L788 824 Q796 809 789 794Z`,
      ),
      head: cut(
        295,
        473,
        540,
        401,
        `M306 655 C342 549 466 493 571 487 Q660 486 732 553 Q813 630 820 731
        Q766 739 740 699 Q764 745 764 795 Q749 848 708 853 L714 838 Q696 851 668 851 Q625 860 570 861 Q486 846 419 786
        L398 768 Q363 730 359 694 Q337 699 327 716 Q332 687 352 668Z`,
      ),
      fringe: cut(
        364,
        584,
        230,
        110,
        `M402 595 C393 663 463 683 556 598 Q491 663 431 656 Q390 647 402 595Z`,
      ),
      fist: cut(
        125,
        715,
        427,
        298,
        `M137 902 Q133 870 145 846 Q148 806 198 770 Q229 728 287 731 Q324 728 374 758
        C431 757 514 816 532 876 Q516 913 529 935 L493 951 Q454 956 397 977 L358 988 L330 986 Q304 992 283 989 Q225 1004 202 968 Q141 947 137 902Z`,
      ),
    };
  }

  // Each eye has its own aperture and pupil. The lids occlude the iris as
  // they close, keeping the original highlight and pupil proportions.
  function eye(right, blink, gx, gy, t) {
    const opening = new Path2D(
      right
        ? 'M619 775 Q617 796 624 795 L653 802 Q681 800 693 760 Q678 736 619 775'
        : 'M466 734 Q489 711 542 757 Q541 778 525 783 L496 782 Q466 778 466 734',
    );
    c.save();
    c.clip(opening);
    c.fillStyle = grad(right ? 746 : 727, 38, '#ba748c', '#ffeef2', '#fffefc');
    c.fillRect(450, 720, 260, 86);
    const dx = gx * 6,
      dy = gy * 4;
    // The iris edge sits behind the upper lash, even when looking down.
    const iris = new Path2D(
      right
        ? 'M666 746 Q677 782 647 803 L623 798 Q608 776 629 756Z'
        : 'M487 726 Q472 756 495 785 L524 786 Q546 770 534 736Z',
    );
    c.translate(dx, dy);
    c.clip(iris);
    c.drawImage(hero, 451, 719, 249, 90, 451, 719, 249, 90);
    sparkle(right ? 652 : 523, right ? 765 : 747, 6 + 2 * sin(t * 3), '#fff');
    c.restore();
    if (blink <= 0) return;
    // The moving rim follows the curve of the cheek at full closure.
    const top = right
      ? 'M614 772 Q639 744 682 735 Q694 739 711 756 L692 779'
      : 'M461 760 Q452 749 449 723 Q477 690 527 742 L547 762';
    const base = right ? 'Q676 809 645 804 Q610 799 614 772Z' : 'Q533 792 496 785 Q474 781 461 760Z';
    const cover = new Path2D(top + ' ' + base);
    const sx = right ? 618 : 463,
      ex = right ? 694 : 544;
    const sy = right ? 773 + 12 * blink : 733 + 31 * blink;
    const ey = right ? 760 + 23 * blink : 759 + 11 * blink;
    const my = right ? 723 + 31 * blink : 705 + 36 * blink;
    const q = right ? 660 : 500;
    c.save();
    c.clip(cover);
    const lid = new Path2D();
    lid.rect(427, 700, 293, 113);
    lid.moveTo(sx, sy);
    lid.quadraticCurveTo(q, my, ex, ey);
    lid.quadraticCurveTo(q, my + (right ? 120 : 126) * (1 - blink), sx, sy);
    c.clip(lid, 'evenodd');
    c.fillStyle = grad(715, 84, '#ffab95', '#ffceb2', '#ffb4a8');
    c.fillRect(435, 700, 285, 112);
    c.restore();
    const rim = new Path2D();
    rim.moveTo(sx, sy);
    rim.quadraticCurveTo(q, my, ex, ey);
    paint(rim, null, '#290c19', 5.5);
    at(right ? ex : sx, right ? ey : sy, 0, right ? -1 : 1, 1);
    path('M-14 -8 Q-4 -3 3 -9 L1 -15 Q13 -8 23 -8 Q2 -1 -2 4Z', '#290c19', null);
    done();
  }

  function face(t, blink, wink, smile, guard) {
    const gx = lookX * 0.74 + 0.09 * sin(t * 2.1) - guard * 0.45 + smile * 0.28,
      gy = lookY * 0.94 + 0.06 * sin(t * 1.7);
    eye(false, Math.max(wink, blink), gx, gy, t);
    eye(true, blink, gx, gy, t);
    if (smile > 0.01) {
      c.save();
      c.globalAlpha = smile * 0.35;
      oval(495, 796, 18, 8, '#ff5e90');
      oval(651, 810, 18, 8, '#ff5e90');
      c.restore();
    }
    // Close the jaw to a cat smile during the windup.
    if (guard > 0.001) {
      at(574, 821, 0.15);
      c.globalAlpha = smooth(guard * 4);
      const cheek = c.createRadialGradient(0, 0, 37, 0, 0, 48);
      cheek.addColorStop(0, '#ffdabf');
      cheek.addColorStop(1, '#ffceac00');
      path('M-47 -24 Q-8 -33 47 -24 Q36 37 -3 36 Q-49 32 -47 -24Z', cheek, null);
      c.globalAlpha *= 1 - smooth((guard - 0.7) / 0.3);
      at(0, -9, 0, 1, 1 - guard * 0.93);
      path('M-31 -8 Q0 -3 31 -8 C28 53 -34 54 -31 -8Z', '#862235', '#430e1b', 2);
      path('M-27 14 Q0 0 23 18 Q1 52 -22 22Z', '#ff8994', null);
      path('M-26 -6 L-20 2 L-15 -5 M14 -5 L20 2 L25 -6', '#fff', null);
      done();
      c.globalAlpha = smooth((guard - 0.65) / 0.35);
      path('M-32 -15 Q-23 -2 0 -14 Q20 -2 32 -15', null, '#461321', 4);
      done();
    }
  }

  // Taper the arcs to narrow points to make the electricity read at speed.
  function energy(t, power, front) {
    at(277, 862, -0.31);
    c.scale(1, 0.77);
    c.shadowColor = '#03cfff';
    c.shadowBlur = 11;
    for (let j = 0; j < 4; j++) {
      const angle = t * (j === 1 ? -1.85 : 1.58) + j * 1.67 + power * 0.53;
      const radius = 181 + j * 13 + sin(t * 3 + j) * 6 + power * 17;
      const arc = 1.23 + 0.34 * cos(t + j);
      const ribbon = new Path2D();
      const point = (a, r) => ribbon.lineTo(cos(a) * r, sin(a) * r);
      for (let i = 0; i <= 36; i++) {
        const u = i / 36,
          a = angle + u * arc;
        const d = sin(u * Math.PI) ** 0.72;
        point(a, radius - d * (j % 2 ? 4 : 11));
      }
      for (let i = 36; i >= 0; i--) {
        const u = i / 36,
          a = angle + u * arc;
        point(a, radius + sin(Math.PI * u) * (j % 2 ? 3 : 7) * (i === 23 ? 2.45 : 1));
      }
      ribbon.closePath();
      c.save();
      c.beginPath();
      c.rect(-300, front ? 0 : -300, 600, 300);
      c.clip();
      paint(ribbon, '#fff', '#32efff', 1.7);
      const end = angle + arc * 0.73;
      sparkle(cos(end) * radius, sin(end) * radius, 25 + sin(t * 4 + j) * 9, 'white');
      c.restore();
    }
    done();
  }
  function impact(x, y, age, heart) {
    const u = unit(age / 0.64);
    if (u <= 0 || u >= 1) return;
    at(x, y);
    c.globalAlpha = (1 - u) ** 1.4;
    if (!heart) oval(0, 0, 160 + u * 300, 118 + u * 210, null, '#abffff', 10 * (1 - u));
    for (let i = 0; i < 16; i++) {
      const rad = i * 2.4,
        r = (1 - (1 - u) ** 3) * (240 + 70 * sin(i * 7));
      const sz = (0.5 + sin(i + u) * 0.18) * (1 - u * 0.3);
      at(cos(rad) * r, sin(rad) * r - 100 * u, rad * 0.2, sz, sz);
      if (heart && i % 3 === 0)
        path('M0 24 C-73 -22 -13 -42 0 -15 C15 -42 64 -18 0 24', '#ff5197', 'white', 3);
      else sparkle(0, 0, 32, i % 2 ? '#fff645' : '#ebffff');
      done();
    }
    done();
  }
  // Pose weights share a timeline with the wordmark. Each joint can lead
  // or follow the motion without accumulating transforms between frames.
  function choreography(t, tapAge) {
    const beat = t % 7.6;
    const hold = (a, b, d, e) => smooth((beat - a) / (b - a)) * smooth((e - beat) / (e - d));
    const wave = hold(0.88, 1.48, 2.61, 3.27);
    const guard = hold(3.72, 4.48, 4.73, 4.99);
    const strike = pulse(beat - 5.03, 0.155);
    const punch = Math.max(pulse(t - 0.54, 0.1), strike, pulse(tapAge - 0.16, 0.12));
    return {
      wave,
      guard,
      punch,
      swing: wave * sin((beat - 1.4) * 10.3),
      windup: (0.21 * wave + 0.39 * guard + 0.11 * pulse(beat - 5.41, 0.22)) * (1 - punch),
      smile: Math.max(wave, pulse(tapAge - 0.31, 0.38)),
      wink: Math.max(hold(1.52, 1.63, 1.91, 2.08), smooth(1.6 - Math.abs(tapAge - 0.24) / 0.16)),
      sway: sin(t * 2.05) * 0.03 - wave * 0.075 + guard * 0.067 - punch * 0.043,
      hitAge: beat - 4.96,
    };
  }
  function farArm(t, pose, inFront) {
    const { wave, swing, guard, punch } = pose;
    const x = 708 + 58 * wave + 29 * swing + 13 * guard + 15 * punch;
    const y = 930 - 168 * wave + 10 * swing - 36 * guard + 7 * sin(t * 2.05);
    const elbowX = 680 + 38 * wave;
    const elbowY = 945 - 42 * wave - 12 * guard;
    if (!inFront) {
      const sleeve = new Path2D();
      sleeve.moveTo(621, 913);
      sleeve.lineTo(elbowX, elbowY);
      sleeve.lineTo(x, y);
      paint(sleeve, null, '#2c122c', 90);
      paint(sleeve, null, grad(y, Math.max(60, 970 - y), '#936289', '#53354f', '#311d39'), 84);
    }
    // The forearm moves in front of the hair while the shoulder stays
    // tucked under the bow. Local y follows the wrist-to-elbow axis.
    if (inFront !== wave > 0.24) return;
    at(x, y, Math.atan2(elbowY - y, elbowX - x) - Math.PI / 2);
    const length = Math.hypot(elbowY - y, elbowX - x);
    c.scale(1, length / 148);
    path(
      'M-39 17 Q-55 66 -41 92 Q-55 125 -41 155 C-30 209 50 194 44 139 Q52 100 41 86 Q53 30 39 16Z',
      grad(31, 147, '#2e192e', '#603c53', '#462947', '#271737'),
      '#240e29',
      2,
    );
    path(
      'M-41 90 Q5 111 25 82 Q0 124 -41 90 M-42 141 Q-16 130 24 139 Q-5 135 -42 169Z',
      '#311b36',
      null,
    );
    path(
      'M-43 98 Q-51 151 -20 156 Q-42 140 -43 98 M35 117 Q46 99 41 92 Q48 125 24 137Z',
      '#96617a',
      null,
    );
    path('M35 49 Q45 65 39 86 Q47 118 37 160 Q57 139 44 88 Q53 60 35 49Z', '#ac9af8', null);
    path('M-42 96 Q-55 114 -44 149 Q-48 115 -34 103Z', '#ffcd9f', null);
    oval(0, 35, 46, 34, '#442944', '#311831', 2);
    done();
    const size = 0.395 + wave * 0.19 + guard * 0.06;
    at(x, y, -1.54 + wave * 0.99 + swing * 0.44 + 0.07 * sin(t * 3), -size, size);
    c.translate(-277, -862);
    parts.palm();
    done();
    if (wave > 0.6) {
      at(x, y, swing * 0.22);
      c.globalAlpha = smooth((wave - 0.6) / 0.4);
      sparkle(78, -59, 19 + swing * 10, '#fffaad');
      sparkle(-44, -96, 18 - swing * 13, '#fff');
      done();
    }
  }
  function mochi(t, arrival, tapAge, pose) {
    const bob = sin(t * 2.05),
      breath = sin(t * 2.05 - 0.4);
    const { wave, swing, guard, punch, windup, smile, wink, sway } = pose;
    const lean = lookX * 8 + 6 * bob - 14 * wave;
    const lag = (1 - arrival) * 0.15;
    const blinkPhase = t % 7.6;
    const blink = Math.max(
      ...[0.81, 3.53, 5.69, 5.99].map((n) => smooth(1.3 - Math.abs(blinkPhase - n) / 0.09)),
    );
    // Anchor the pose to the back foot. The head and sleeves lag behind
    // the torso on landing and the striking arm advances in perspective.
    oval(442, 1186, 355, 18, '#250c3247');
    oval(253, 1247, 157, 20, '#230e36a3');
    oval(659, 1181, 107, 15, '#24093693');
    pivot(697, 1056, sin(3 * t) * 0.19 + sin(4.3 * t) * 0.027 + swing * 0.08 - guard * 0.19);
    parts.tail();
    done();
    parts.legs();
    pivot(560, 1060, sway + lag, 1, lean * 0.4, -breath * 8 + guard * 12);
    // Underpainting at the neck and shoulder joints, normally hidden.
    path(
      'M421 957 Q418 812 555 831 L651 843 L618 954 L462 969Z',
      grad(845, 140, '#32192e', '#604055', '#301932'),
      '#321427',
      2,
    );
    farArm(t, pose, false);
    parts.body();
    // Hood and face
    pivot(
      566,
      844,
      lookX * 0.048 + sin(t * 1.58) * 0.042 + lag - smile * 0.113 + swing * 0.028 + guard * 0.099,
      1,
      lean,
      lookY * 6 - bob * 7 + smile * 6 + guard * 8,
    );
    const twitch = (delay) => {
      const a = (t + delay) % 5.72;
      return 0.13 * pulse(a - 1.34, 0.092) - 0.055 * pulse(a - 1.49, 0.1) + 0.11 * pulse(a - 1.68, 0.07);
    };
    pivot(438, 560, -twitch(0) - 0.025 * bob - smile * 0.12);
    parts.earL();
    path(
      'M372 444 Q386 414 421 433 L410 450 L369 454Z',
      grad(423, 28, '#e58b78', '#6e414a', '#58354500'),
      null,
    );
    path('M372 444 Q386 414 421 433', null, '#ffe698', 3);
    done();
    pivot(731, 567, twitch(2.5) + 0.035 * bob + smile * 0.11);
    parts.earR();
    done();
    // Back locks visible when the paw draws away from the cheek.
    pivot(382, 690, 0.08 * sin(t * 3.2));
    path(
      'M395 677 C362 647 298 707 318 751 Q324 721 344 712 Q329 738 355 776 Q348 740 388 736Z',
      grad(680, 90, '#481529', '#772239', '#ef539a'),
      '#441329',
      2,
    );
    path('M373 687 Q337 706 340 721 Q349 703 373 687', '#ff96b4', null);
    path('M353 754 Q333 713 376 684 Q346 726 373 745Z', '#ce4765', null);
    done();
    pivot(388, 672, 0.075 * sin(3.5 * t) + 0.024 * sin(6 * t) + lag + swing * 0.085 - punch * 0.1);
    parts.lockL();
    done();
    pivot(731, 729, 0.072 * sin(2.86 * t - 0.9) + 0.017 * sin(5.7 * t) - lag - guard * 0.09);
    parts.lockR();
    done();
    parts.head();
    face(t, blink, wink, smile, guard);
    pivot(499, 628, 0.024 * sin(t * 3 - 0.57));
    parts.fringe();
    done();
    done();
    farArm(t, pose, true);
    oval(600, 928, 28, 27, '#271427');
    pivot(598, 895, 0.15 * sin(t * 2.05 - 0.8) + 0.16 * smile - punch * 0.31);
    parts.bell();
    sparkle(605, 917, 5 + 4 * sin(t * 3), '#ffffe0');
    done();
    // The punch is a separate joint with a foreshortened near paw.
    pivot(
      485,
      911,
      0.055 * sin(2 * t - 0.72) + lag * 0.4 - wave * 0.2 + guard * 0.26 + punch * 0.07,
      1 + 0.026 * bob + 0.19 * punch - windup,
      -lookX * 4 + windup * 94,
      -10 * sin(2 * t - 0.55) + wave * 15 - guard * 14,
    );
    energy(t, punch, false);
    parts.fist();
    energy(t, punch, true);
    impact(265, 856, t - 0.45, false);
    impact(265, 856, pose.hitAge, false);
    done();
    done();
    impact(585, 697, tapAge, true);
  }

  function logo(t, pose) {
    const { punch, swing, guard } = pose;
    if (tall) {
      c.translate(26, 5);
      c.scale(1.015, 0.85);
    }
    const beat = (t - 1.21) % 3.8;
    const hop = (delay) => pulse(beat - delay, 0.17) - 0.32 * pulse(beat - delay - 0.26, 0.115);
    const drift = sin(t * 2.52);
    const shine = (t - 0.84) % 3.8;
    function gloss(mask) {
      if (shine < 0 || shine > 0.72) return;
      c.save();
      c.clip(mask);
      c.translate(-40 + shine * 1570, 0);
      c.transform(1, 0, -0.4, 1, 0, 0);
      c.fillStyle = '#fff8df8f';
      c.fillRect(0, 0, 51, 506);
      c.fillRect(69, 0, 11, 506);
      c.restore();
    }
    // A common rocking motion keeps both words together through their
    // offset landings. The dark edges overlap as they settle.
    pivot(
      437,
      276,
      0.017 * drift - 0.026 * punch,
      0.988 + 0.013 * cos(t * 2.52) + 0.035 * punch - 0.025 * guard,
      5 * sin(t * 2) - lookX * 4,
      6 * drift + lookY * 3 + 8 * guard,
    );
    const top = pop((t - 0.08) / 0.46);
    const lift = hop(0.46);
    pivot(
      454,
      241,
      -0.21 * (1 - top) + 0.019 * lift,
      0.84 + 0.16 * top + 0.035 * lift,
      -870 * (1 - top) + 6 * drift,
      -16 * lift + 3 * sin(t * 4.1),
    );
    const lowerEdge = 'M194 267 Q200 299 250 294 L364 269 L397 268 L577 238 L696 213';
    path(lowerEdge, null, '#fff9ff', 31);
    path(lowerEdge, null, '#17032c', 17);
    parts.chibi(gloss);
    // Restore the thin sticker rim behind the free-moving stars.
    line(170, 217, 193, 212, '#fff9ff', 7);
    line(171, 223, 192, 218, '#18052c', 5);
    line(217, 173, 215, 182, '#fff9ff', 6);
    line(742, 116, 741, 126, '#fff9ff', 6);
    line(754, 165, 774, 162, '#fff9ff', 7);
    const paw = hop(0.64) + 0.5 * punch;
    pivot(466, 126, 0.13 * sin(t * 4.4) + 0.22 * swing, 1.06 + 0.13 * paw, 0, -4 * paw);
    parts.emblem();
    done();
    done();

    const bottom = pop((t - 0.23) / 0.47);
    const bounce = hop(0.68);
    pivot(
      427,
      305,
      0.13 * (1 - bottom) - 0.02 * bounce,
      0.8 + 0.2 * bottom + 0.031 * bounce,
      -860 * (1 - bottom) - drift * 4,
      9 + 110 * (1 - bottom) - bounce * 11,
    );
    const upperEdge =
      'M123 300 L189 288 L194 307 L311 292 L326 291 L378 276 L381 292 Q416 264 454 279 L506 264 L601 244 L612 253 L773 214';
    path(upperEdge, null, '#fff9ff', 26);
    path(upperEdge, null, '#17032c', 20);
    parts.hustler(gloss);
    line(102, 341, 98, 351, '#fff9ff', 6);
    done();

    for (const [x, y] of [
      [184, 181],
      [777, 116],
      [77, 346],
    ]) {
      const spin = t * 3.9 + x;
      const size = (0.87 + 0.21 * sin(spin) + 0.28 * punch) * pop((t - 0.41) / 0.36);
      if (size <= 0) continue;
      at(x + cos(spin) * 6, y + 10 * sin(spin), 0.13 + 0.24 * cos(spin), size, size);
      path('M0 -44 Q4 -7 29 0 Q5 7 0 44 Q-5 7 -29 0 Q-5 -7 0 -44Z', '#fff523', '#150523', 5);
      sparkle(0, 0, 24, '#fff8b3');
      done();
    }
    done();
  }

  function atmosphere(t, w, h, front) {
    const travel = t * 1.3 + smooth(t / 0.88) * 4;
    for (let i = front ? 0 : 7; i < (front ? 7 : 35); i++) {
      const s = 0.28 + (i % 5) * 0.15 + (front ? 0.68 : 0);
      const x = ((((i * 413 - travel * 54 * s) % (w + 160)) + w + 160) % (w + 160)) - 80;
      const y = ((i * 127 + travel * 38 * s) % (h + 120)) - 60 + sin(t + i) * 22;
      at(x, y, sin(t * 0.84 + i) * 0.91 + t * 0.65, s, s * cos(t * 1.8 + i));
      c.globalAlpha = front ? 0.77 : 0.6;
      path(
        'M-21 2 Q-8 -9 1 -6 L4 -4 L6 -7 Q14 -8 23 -2 Q-4 13 -21 2',
        grad(-7, 14, '#fffef9', '#ff9fcf', '#ff6ab7'),
        null,
      );
      done();
    }
  }
  function frame(now) {
    tall = portrait.matches;
    const w = tall ? 941 : 1672,
      h = tall ? 1672 : 941;
    if (canvas.width !== w) {
      canvas.width = w;
      canvas.height = h;
      sleeping = false;
    }
    if (!parts) {
      // WebP dimensions can arrive before the pixels. Clipping a partial
      // download would permanently cache blank animation layers.
      if (![hero, sky, lettering].every((i) => i.complete && i.naturalWidth > 0)) return;
      parts = makeParts();
    }
    // Reduced motion skips camera travel and the screen wipe. Only the
    // title's own pause control stops the character and wordmark clock.
    if (paused && sleeping) return;
    const reduced = motion.matches;
    if (startTime === undefined) {
      startTime = now - (paused ? 3.41 : reduced ? 0.9 : 0);
      document.getElementById('game').classList.add('arriving');
    } else if (paused) startTime = now - elapsed;
    const dt = clamp(now - previous, 0, 0.07);
    previous = now;
    sleeping = paused;
    const t = (elapsed = now - startTime);
    const tapAge = t - tapped;
    const focus = pointer && performance.now() - pointer.time < 3600;
    const follow = 1 - Math.exp(-dt * 7);
    lookX += ((focus ? pointer.x : sin(0.89 * t) * 0.28) - lookX) * follow;
    lookY += ((focus ? pointer.y : sin(0.69 * t) * 0.16) - lookY) * follow;
    if (paused) lookX = lookY = 0;
    const arrival = pop((t - 0.045) / 0.55);
    c.lineCap = c.lineJoin = 'round';
    if (reduced) at(0, 0);
    else pivot(w * 0.5, h * 0.6, 0, 1.035 + 0.1 * (1 - smooth(t / 0.89)), lookX * -13, lookY * -10);
    const skyX = tall ? -615 : 0,
      skyW = tall ? 2971 : w;
    c.drawImage(sky, skyX, 0, skyW, h);
    scenery.title(t, skyX, 0, skyW, h);
    if (tall) {
      c.fillStyle = grad(1120, 550, '#22083900', '#301345', '#150c32');
      c.fillRect(0, 1120, w, 552);
    }
    done();
    if (!reduced) atmosphere(t, w, h, false);
    // A short fan of speed lines around the landing point.
    if (!reduced && t > 0.21 && t < 0.83) {
      const phase = (t - 0.21) / 0.62;
      at(w * 0.54, h * 0.53);
      c.globalAlpha = 0.54 * sin(phase * Math.PI) ** 2;
      for (let n = 0; n < 36; n++) {
        at(0, 0, (n * tau) / 36);
        const len = Math.hypot(w, h);
        const tip = len * (0.14 + 0.13 * sin(n * 21) ** 2 + 0.4 * phase);
        path('M' + tip + ' 0 L' + len + ' -12 L' + len + ' 12 Z', '#fff5e1', null);
        done();
      }
      done();
    }
    at(0, 0);
    if (!tall) {
      c.translate(643, -430);
      c.scale(1.1, 1.1);
    }
    pivot(
      585,
      1120,
      0.19 * (1 - arrival),
      0.76 + arrival * 0.24,
      (1 - arrival) * 1010,
      50 * (1 - arrival),
    );
    const pose = choreography(t, tapAge);
    mochi(t, arrival, tapAge, pose);
    done();
    done();
    at(0, 0);
    logo(t, pose);
    done();
    if (!reduced) atmosphere(t, w, h, true);
  }
  function setPaused(value) {
    paused = value;
    if (paused) sleeping = startTime !== undefined && elapsed > 0.9;
    else if (startTime !== undefined) startTime = performance.now() / 1000 - elapsed;
    if (paused && !sleeping) startTime = undefined;
    document.body.classList.toggle('still-title', paused);
  }
  function reset() {
    startTime = undefined;
    tapped = -10;
    pointer = null;
    lookX = lookY = 0;
    sleeping = false;
    document.getElementById('game').classList.remove('arriving');
  }
  function point(e) {
    if (mode !== 'home' || paused) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width,
      y = (e.clientY - rect.top) / rect.height;
    const dx = x - (tall ? 0.61 : 0.78),
      dy = y - (tall ? 0.46 : 0.39);
    pointer = { x: clamp(dx * 3, -1, 1), y: clamp(dy * 3, -1, 1), time: performance.now() };
    if (
      e.type === 'pointerdown' &&
      e.button === 0 &&
      !e.target.closest('button') &&
      x > (tall ? 0.07 : 0.44) &&
      x < 1 &&
      y > (tall ? 0.28 : 0) &&
      y < (tall ? 0.74 : 0.94)
    ) {
      tapped = elapsed;
      unlock();
      sound('pickup');
    }
  }
  window.addEventListener('pointermove', point);
  window.addEventListener('pointerdown', point);
  motion.addEventListener('change', () => {
    sleeping = false;
  });
  function enterArena() {
    if (!parts || paused || motion.matches || !canvas.animate) return;
    // Hold a single snapshot for the wipe. The fight starts immediately below it.
    const rect = canvas.getBoundingClientRect();
    const curtain = document.createElement('div');
    curtain.className = 'wipe';
    const still = document.createElement('canvas');
    still.width = canvas.width;
    still.height = canvas.height;
    still.getContext('2d').drawImage(canvas, 0, 0);
    Object.assign(still.style, {
      width: rect.width + 'px',
      height: rect.height + 'px',
      top: rect.y + 'px',
      left: rect.x + 'px',
      margin: 0,
    });
    curtain.append(still);
    document.getElementById('game').append(curtain);
    const duration = 340;
    curtain.animate(
      [
        { clipPath: 'polygon(-36% 0,100% 0,100% 100%,-1% 100%)' },
        { clipPath: 'polygon(101% 0,138% 0,138% 100%,136% 100%)' },
      ],
      { duration, easing: 'ease-in' },
    ).onfinish = () => curtain.remove();
  }
  return { frame, reset, enterArena, setPaused };
})();
