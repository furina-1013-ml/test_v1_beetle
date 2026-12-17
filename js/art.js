/* ==========================================================================
   《甲虫冒险》战斗美术：英雄甲虫骨架动画
   ========================================================================== */
(function () {
  'use strict';
  var STG = (window.STG = window.STG || {});
  var A = (STG.art = STG.art || {});
  var TAU = Math.PI * 2;
  var INK = '#0a0c13';
  var PAPER = '#f4ead8';
  var PAPER2 = '#d3c4ad';

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOut(t) { return 1 - Math.pow(1 - clamp(t, 0, 1), 3); }
  function easeIn(t) { return Math.pow(clamp(t, 0, 1), 2.2); }
  function G(ctx, x0, y0, x1, y1, stops) {
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
    return g;
  }
  var pathCache = new Map();
  function pd(d) {
    var p = pathCache.get(d);
    if (!p) { p = new Path2D(d); pathCache.set(d, p); }
    return p;
  }
  function P(ctx, d, fill, stroke, lw, opt) {
    opt = opt || {};
    ctx.save();
    if (opt.alpha != null) ctx.globalAlpha = opt.alpha;
    var path = typeof d === 'string' ? pd(d) : d;
    if (fill) { ctx.fillStyle = fill; ctx.fill(path); }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw || 4;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke(path);
    }
    ctx.restore();
  }
  function L(ctx, d, color, lw, opt) { P(ctx, d, null, color, lw, opt); }
  function C(ctx, x, y, r, fill, stroke, lw, opt) {
    ctx.save();
    opt = opt || {};
    if (opt.alpha != null) ctx.globalAlpha = opt.alpha;
    // 性能优先：用廉价的半透明外圈代替昂贵的 shadowBlur 光晕
    if (opt.glow && r > 0.5) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = (opt.alpha != null ? opt.alpha : 1) * 0.16;
      ctx.fillStyle = opt.glow;
      ctx.beginPath();
      ctx.arc(x, y, r + (opt.blur == null ? 12 : opt.blur) * 0.8, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 3; ctx.stroke(); }
    ctx.restore();
  }
  function glowDot(ctx, x, y, r, color, a) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = a == null ? 0.5 : a;
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(0.4, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function bone(ctx, x1, y1, x2, y2, w1, w2, fill, inkW, glow) {
    ctx.save();
    ctx.lineCap = 'round';
    var w = (w1 + w2) / 2;
    ctx.strokeStyle = INK;
    ctx.lineWidth = w + inkW * 2;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = fill;
    ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    if (glow) {
      ctx.strokeStyle = glow;
      ctx.lineWidth = Math.max(1.2, w * 0.24);
      ctx.globalAlpha = 0.55;
      ctx.beginPath(); ctx.moveTo(x1 - 1, y1); ctx.lineTo(x2 - 1, y2); ctx.stroke();
    }
    ctx.restore();
  }
  function ik(ax, ay, bx, by, l1, l2, bend) {
    var dx = bx - ax, dy = by - ay;
    var d = Math.hypot(dx, dy) || 0.001;
    var maxD = l1 + l2 - 0.5;
    var ux = dx / d, uy = dy / d;
    var cd = Math.min(d, maxD);
    var a = (l1 * l1 - l2 * l2 + cd * cd) / (2 * cd);
    var h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    var ex = ax + ux * a + (-uy) * h * bend;
    var ey = ay + uy * a + (ux) * h * bend;
    var hx = ax + ux * cd, hy = ay + uy * cd;
    return { ex: ex, ey: ey, hx: hx, hy: hy };
  }

  A.helpers = { P: P, L: L, C: C, G: G, bone: bone, ik: ik, easeOut: easeOut, easeIn: easeIn, lerp: lerp, clamp: clamp, glowDot: glowDot, INK: INK, PAPER: PAPER, PAPER2: PAPER2 };

  /* ======================================================================
     英雄机甲骨架
     ====================================================================== */
  function drawCape(ctx, h, pose, cfg) {
    var t = h.animT || 0;
    var spd = Math.abs(h.vx || 0);
    var speedF = clamp(spd / 320, 0, 1);
    var drive = h._driveX || 0;
    var ax = pose.neck.x - 8, ay = pose.neck.y + 6;
    var sway = Math.sin(t * (4 + speedF * 5) + 0.7) * (4 + speedF * 8) - clamp(drive * 0.95, -18, 18);
    var lift = -20 - speedF * 26 - Math.abs(drive) * 0.22;
    if (h.state === 'jump' || h.state === 'air') lift -= 20;
    if (h.state === 'attack' || h.state === 'skill' || h.state === 'ult') lift -= 10;
    var A = cfg.accent, A2 = cfg.accent2, dark = cfg.dark, light = cfg.armorLight;
    ctx.save();
    if (cfg.id === 'qinglan') {
      var g1 = G(ctx, ax, ay, ax - 82, ay + 34, [[0, '#1fa79e'], [0.6, '#12626a'], [1, '#0a434e']]);
      P(ctx, 'M ' + (ax + 4) + ' ' + (ay - 3) + ' C ' + (ax - 30) + ' ' + (ay - 10 + sway * 0.4) + ', ' + (ax - 60) + ' ' + (ay + 14 + sway * 0.7) + ', ' + (ax - 88) + ' ' + (ay + 28 + lift * 0.4 + sway) + ' C ' + (ax - 70) + ' ' + (ay + 30 + lift * 0.3) + ', ' + (ax - 42) + ' ' + (ay + 34 + sway * 0.4) + ', ' + (ax + 2) + ' ' + (ay + 14) + ' Z', g1, INK, 4, {});
      L(ctx, 'M ' + (ax - 6) + ' ' + (ay + 14) + ' C ' + (ax - 34) + ' ' + (ay + 18 + sway * 0.5) + ', ' + (ax - 58) + ' ' + (ay + 26 + sway * 0.6) + ', ' + (ax - 80) + ' ' + (ay + 28 + lift * 0.4 + sway * 0.8), A, 2.2, { alpha: 0.7 });
      var g2 = G(ctx, ax, ay + 10, ax - 56, ay + 58, [[0, '#177d7c'], [1, '#0a444f']]);
      P(ctx, 'M ' + (ax - 2) + ' ' + (ay + 12) + ' C ' + (ax - 24) + ' ' + (ay + 26) + ', ' + (ax - 42) + ' ' + (ay + 40) + ', ' + (ax - 62) + ' ' + (ay + 30 + lift * 0.2 - sway * 0.5) + ' C ' + (ax - 46) + ' ' + (ay + 48 + lift * 0.2) + ', ' + (ax - 20) + ' ' + (ay + 46) + ', ' + (ax + 2) + ' ' + (ay + 28) + ' Z', g2, INK, 3.5, {});
    } else if (cfg.id === 'panyan') {
      // 背后动力包
      P(ctx, 'M ' + (ax - 4) + ' ' + (ay + 4) + ' L ' + (ax - 28) + ' ' + (ay + 6) + ' L ' + (ax - 32) + ' ' + (ay + 28) + ' L ' + (ax - 10) + ' ' + (ay + 32) + ' Z', G(ctx, ax - 30, ay, ax, ay + 32, [[0, '#5f696f'], [0.5, '#3b444a'], [1, '#1b2227']]), INK, 4, {});
      C(ctx, ax - 23, ay + 12, 5, '#ffb22e', INK, 2.2, { glow: A, blur: 8 });
      C(ctx, ax - 21, ay + 26, 4, '#20282e', INK, 2, {});
      // 腰带布条
      P(ctx, 'M ' + (pose.hip.x - 6) + ' ' + (pose.hip.y + 6) + ' C ' + (pose.hip.x - 28) + ' ' + (pose.hip.y + 14) + ' C ' + (pose.hip.x - 40) + ' ' + (pose.hip.y + 36 + sway * 0.5) + ' C ' + (pose.hip.x - 18) + ' ' + (pose.hip.y + 28) + ' C ' + (pose.hip.x - 6) + ' ' + (pose.hip.y + 22) + ' Z', G(ctx, pose.hip.x - 6, pose.hip.y, pose.hip.x - 42, pose.hip.y + 40, [[0, '#a85a22'], [1, '#3a1d14']]), INK, 3.5, {});
    } else if (cfg.id === 'chiyu') {
      for (var k = 2; k >= 0; k--) {
        var ang = -0.35 + k * 0.28;
        var len = 80 - k * 14;
        var ex = ax - 16 - len * 0.86, ey = ay + 4 + len * 0.42 + k * 8 + sway * 0.5 + lift * 0.25;
        var d = 'M ' + (ax - 6) + ' ' + (ay - 4 + k * 6) + ' C ' + (ax - 30) + ' ' + (ay + 2 + k * 7) + ', ' + (ax - 54) + ' ' + (ay + 18 + k * 6) + ', ' + ex + ' ' + ey + ' C ' + (ax - 52) + ' ' + (ay + 38 + k * 5) + ', ' + (ax - 26) + ' ' + (ay + 24 + k * 5) + ', ' + (ax - 4) + ' ' + (ay + 12 + k * 4) + ' Z';
        P(ctx, d, G(ctx, ax, ay, ex, ey, k === 1 ? [[0, '#ffe5b0'], [0.4, '#c13b48'], [1, '#501425']] : [[0, '#8e2739'], [0.55, '#5a1727'], [1, '#220a15']]), INK, 3.6, {});
        L(ctx, 'M ' + (ax - 8) + ' ' + (ay + 6 + k * 5) + ' C ' + (ax - 34) + ' ' + (ay + 24 + k * 6) + ', ' + (ax - 58) + ' ' + (ay + 30 + k * 5) + ', ' + (ex + 8) + ' ' + (ey - 8), k === 1 ? cfg.accent2 : cfg.accent, 2, { alpha: 0.55, glow: k === 1 ? cfg.accent2 : cfg.accent, blur: 6 });
      }
      // 肩部小推进翼
      P(ctx, 'M ' + (ax - 12) + ' ' + (ay + 2) + ' L ' + (ax - 40) + ' ' + (ay - 24 + sway * 0.4) + ' L ' + (ax - 28) + ' ' + (ay + 8) + ' Z', '#611a2a', INK, 3.2, {});
      C(ctx, ax - 38, ay - 22 + sway * 0.4, 3.2, cfg.accent2, null, 0, { glow: cfg.accent2, blur: 8 });
    } else if (cfg.id === 'bailu') {
      // 青羽披肩
      for (var f = 2; f >= 0; f--) {
        var fx = ax - 20 - f * 12, fy = ay - 2 - f * 10;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(-2.62 + f * 0.26 + sway * 0.004);
        var flen = 74 - f * 10;
        P(ctx, 'M 0 0 C ' + (-flen * 0.2) + ' ' + (-14) + ', ' + (-flen * 0.72) + ' ' + (-12) + ', ' + (-flen) + ' 0 C ' + (-flen * 0.62) + ' 12, ' + (-flen * 0.2) + ' 12, 0 0 Z', G(ctx, 0, 0, -flen, 0, f === 1 ? [[0, '#2c6d95'], [0.6, '#9fd9ff'], [1, '#f2fbff']] : [[0, '#1c496b'], [0.6, '#68b1d8'], [1, '#e8f7ff']]), INK, 3.4, {});
        L(ctx, 'M -12 0 C ' + (-flen * 0.42) + ' -4, ' + (-flen * 0.66) + ' -2, ' + (-flen + 6) + ' 0', '#dff4ff', 1.6, { alpha: 0.6 });
        ctx.restore();
      }
      // 小披风
      P(ctx, 'M ' + (ax + 2) + ' ' + (ay + 6) + ' C ' + (ax - 28) + ' ' + (ay + 20) + ', ' + (ax - 40) + ' ' + (ay + 44 + sway * 0.5) + ', ' + (ax - 22) + ' ' + (ay + 54 + sway * 0.7) + ' C ' + (ax - 22) + ' ' + (ay + 38) + ', ' + (ax - 10) + ' ' + (ay + 26) + ', ' + (ax + 8) + ' ' + (ay + 26) + ' Z', G(ctx, ax, ay + 6, ax - 32, ay + 54, [[0, '#2f5f86'], [1, '#0c1f33']]), INK, 3.4, {});
    } else if (cfg.id === 'yeya') {
      // 鸦羽披风内衬
      P(ctx, 'M ' + (ax + 4) + ' ' + (ay - 2) + ' C ' + (ax - 24) + ' ' + (ay + 4) + ', ' + (ax - 52) + ' ' + (ay + 28) + ', ' + (ax - 78) + ' ' + (ay + 44 + lift * 0.3 + sway) + ' L ' + (ax - 64) + ' ' + (ay + 46 + lift * 0.3 + sway) + ' L ' + (ax - 68) + ' ' + (ay + 60 + lift * 0.3 + sway * 0.4) + ' C ' + (ax - 42) + ' ' + (ay + 44) + ', ' + (ax - 20) + ' ' + (ay + 34) + ', ' + (ax + 4) + ' ' + (ay + 20) + ' Z', G(ctx, ax, ay, ax - 80, ay + 50, [[0, '#3a1b61'], [0.55, '#221039'], [1, '#0d061a']]), INK, 3.6, {});
      P(ctx, 'M ' + (ax - 2) + ' ' + (ay + 14) + ' C ' + (ax - 26) + ' ' + (ay + 34) + ', ' + (ax - 42) + ' ' + (ay + 62 + sway * 0.5) + ', ' + (ax - 56) + ' ' + (ay + 64 - sway * 0.6) + ' C ' + (ax - 38) + ' ' + (ay + 50 + lift * 0.2) + ', ' + (ax - 16) + ' ' + (ay + 34) + ', ' + (ax + 4) + ' ' + (ay + 28) + ' Z', G(ctx, ax, ay + 14, ax - 50, ay + 64, [[0, '#ff6b9e'], [0.4, '#5a2a8b'], [1, '#1a0d2e']]), INK, 3.2, {});
      // 背后小翼
      P(ctx, 'M ' + (ax - 10) + ' ' + (ay + 6) + ' L ' + (ax - 46) + ' ' + (ay - 34 + sway * 0.3) + ' L ' + (ax - 32) + ' ' + (ay + 8) + ' Z', G(ctx, ax - 10, ay + 6, ax - 46, ay - 34, [[0, '#8a58c8'], [1, '#1f0f36']]), INK, 3.2, {});
    }
    ctx.restore();
  }

  function drawBoot(ctx, x, y, cfg, front) {
    ctx.save();
    ctx.translate(x, y);
    var flip = front ? 1 : 1;
    P(ctx, 'M -9 8 L -10 1 C -6 -2 2 -2 8 0 L 21 3 C 26 4 26 8 20 9 L -9 9 Z', G(ctx, 0, -2, 0, 9, [[0, '#3b4858'], [0.5, cfg.armor], [1, '#0a1017']]), INK, 3.4, {});
    L(ctx, 'M -8 8 L 19 8', cfg.accent, 1.8, { alpha: 0.82, glow: cfg.accent, blur: 6 });
    L(ctx, 'M 2 -1 L 6 2', cfg.accent2 || '#ffffff', 1.4, { alpha: 0.5 });
    ctx.restore();
  }

  function drawLeg(ctx, hip, foot, cfg, front, t) {
    var r = ik(hip.x, hip.y, foot.x, foot.y, 42, 40, -1);
    var knee = { x: r.ex, y: r.ey };
    var ankle = { x: r.hx, y: r.hy };
    var col = front ? PAPER : '#cdbfab';
    // 大腿
    bone(ctx, hip.x, hip.y, knee.x, knee.y, 13, 11, col, 2.6, null);
    // 小腿（机甲胫甲）
    bone(ctx, knee.x, knee.y, ankle.x, ankle.y, 11, 9, G(ctx, knee.x, knee.y, ankle.x, ankle.y, [[0, '#556575'], [0.55, cfg.armor], [1, '#0a1118']]), 3.2, cfg.accent);
    // 膝关节
    C(ctx, knee.x, knee.y, 6.4, G(ctx, knee.x - 6, knee.y - 6, knee.x + 6, knee.y + 6, [[0, '#b7c3cd'], [0.45, '#556374'], [1, '#1a232d']]), INK, 3, {});
    C(ctx, knee.x, knee.y, 2.2, cfg.accent, null, 0, { glow: cfg.accent, blur: 6 });
    drawBoot(ctx, ankle.x, ankle.y, cfg, front);
    // 大腿外侧小甲片
    var mx = lerp(hip.x, knee.x, 0.45), my = lerp(hip.y, knee.y, 0.45);
    P(ctx, 'M ' + (mx - 8) + ' ' + (my - 2) + ' L ' + (mx + 3) + ' ' + (my - 8) + ' L ' + (mx + 9) + ' ' + (my + 4) + ' L ' + (mx - 2) + ' ' + (my + 10) + ' Z', front ? cfg.armor : '#2d3743', INK, 2.4, {});
  }

  function drawArm(ctx, shoulder, handTarget, cfg, front, t, heroId) {
    var armL1 = 26, armL2 = 26;
    if (heroId === 'panyan' && front) { armL1 = 27; armL2 = 30; }
    var r = ik(shoulder.x, shoulder.y, handTarget.x, handTarget.y, armL1, armL2, 1);
    var elbow = { x: r.ex, y: r.ey };
    var hand = { x: r.hx, y: r.hy };
    var col = front ? PAPER : '#cdbfab';
    bone(ctx, shoulder.x, shoulder.y, elbow.x, elbow.y, 11, 9, col, 2.6, null);
    var big = heroId === 'panyan' && front;
    bone(ctx, elbow.x, elbow.y, hand.x, hand.y, big ? 15 : 10, big ? 13 : 8.4, G(ctx, elbow.x, elbow.y, hand.x, hand.y, [[0, '#71818f'], [0.5, cfg.armor], [1, '#0a1118']]), 3.2, cfg.accent);
    C(ctx, elbow.x, elbow.y, 5.6, '#f2e6d4', INK, 2.8, {});
    C(ctx, elbow.x, elbow.y, 2.4, '#1b252f', null, 0, {});
    // 手
    C(ctx, hand.x, hand.y, big ? 9.5 : 6.6, big ? G(ctx, hand.x - 9, hand.y - 9, hand.x + 9, hand.y + 9, [[0, '#9daab6'], [0.5, '#4e5d6c'], [1, '#16212b']]) : col, INK, big ? 3.6 : 2.8, { glow: big ? cfg.accent : null, blur: 10 });
    if (big) C(ctx, hand.x, hand.y, 3.2, cfg.accent, null, 0, { glow: cfg.accent, blur: 8 });
    return { elbow: elbow, hand: hand };
  }

  /* ---------------- 武器 ---------------- */
  function katana(ctx, cfg, x, y, angle, glow) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(angle);
    // 柄
    bone(ctx, -18, 0, 12, 0, 7.5, 7.5, '#243540', 2.6, null);
    for (var i = -14; i < 8; i += 7) L(ctx, 'M ' + i + ' -4 L ' + (i + 3) + ' 4', cfg.accent, 1.6, { alpha: 0.7 });
    // 刀镡
    P(ctx, 'M 6 -14 L 15 -14 L 16 14 L 7 14 Z', G(ctx, 6, -14, 16, 14, [[0, '#bcc9d4'], [0.45, '#546575'], [1, '#18232d']]), INK, 3.2, {});
    C(ctx, 11, 0, 3.2, cfg.accent, null, 0, { glow: cfg.accent, blur: 8 });
    // 刀身
    var g = G(ctx, 14, 0, 108, -10, [[0, '#1a3c48'], [0.42, '#4f9ba1'], [0.8, '#c8fff8'], [1, '#ffffff']]);
    P(ctx, 'M 15 -5 C 42 -9 74 -14 108 -25 C 118 -28 126 -24 130 -16 C 112 -8 90 0 66 6 L 15 6 Z', g, INK, 3.6, { glow: glow, blur: 16 });
    L(ctx, 'M 22 -3 C 48 -7 78 -12 112 -22', '#ffffff', 1.7, { alpha: 0.8, glow: glow, blur: 8 });
    L(ctx, 'M 22 5 C 54 1 88 -6 120 -16', cfg.accent, 2.2, { alpha: 0.92, glow: glow, blur: 12 });
    // 刀背卡扣
    [[54, -7], [84, -13]].forEach(function (p) {
      P(ctx, 'M ' + p[0] + ' ' + (p[1] - 4) + ' L ' + (p[0] + 10) + ' ' + (p[1] - 6) + ' L ' + (p[0] + 9) + ' ' + (p[1] + 3) + ' L ' + (p[0] - 1) + ' ' + (p[1] + 4) + ' Z', '#5c6f7f', INK, 2.2, { glow: cfg.accent, blur: 6 });
    });
    ctx.restore();
  }

  function lance(ctx, cfg, x, y, angle, glow, thrust) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(angle);
    var A = cfg.accent, A2 = cfg.accent2;
    // 枪杆
    bone(ctx, -72, 0, 138, 0, 8, 7, G(ctx, -72, 0, 138, 0, [[0, '#26101c'], [0.35, '#55243b'], [0.7, '#301321'], [1, '#5a2237']]), 3.2, null);
    L(ctx, 'M -66 -2 L 132 -2', 'rgba(255,238,210,.25)', 1.4, {});
    // 线圈与金箍
    [72, 94, 116].forEach(function (cx, i) {
      P(ctx, 'M ' + (cx - 7) + ' -11 L ' + (cx + 7) + -11 + ' L ' + (cx + 9) + ' 11 L ' + (cx - 5) + ' 11 Z', G(ctx, cx - 8, -11, cx + 8, 11, [[0, '#ffe6a6'], [0.4, '#b23a44'], [0.7, '#451424'], [1, '#190811']]), INK, 2.8, { glow: glow, blur: 10 });
      L(ctx, 'M ' + cx + ' -8 L ' + cx + ' 8', A, 1.8, { alpha: 0.9, glow: A, blur: 6 });
    });
    [26, 54, -8].forEach(function (cx) {
      P(ctx, 'M ' + (cx - 4) + ' -7 L ' + (cx + 4) + ' -7 L ' + (cx + 4) + ' 7 L ' + (cx - 4) + ' 7 Z', A2, INK, 2.4, { alpha: 0.9 });
    });
    // 枪缨
    for (var k = 0; k < 2; k++) {
      P(ctx, 'M 58 3 C 44 ' + (18 + k * 5) + ' 24 ' + (30 + k * 4) + ' 6 ' + (40 + k * 5) + ' C 28 ' + (28 + k * 4) + ' 46 14 62 7 Z', k ? '#ffd978' : '#ff5c5f', INK, 2.6, { glow: A, blur: 8 });
    }
    // 枪头基座
    P(ctx, 'M 132 -13 L 150 -13 L 154 13 L 134 13 Z', G(ctx, 132, -13, 154, 13, [[0, '#fff2c4'], [0.35, '#c13b48'], [0.7, '#52192a'], [1, '#1c0912']]), INK, 3.2, { glow: glow, blur: 12 });
    C(ctx, 143, 0, 4.2, A2, INK, 2, { glow: A2, blur: 8 });
    // 枪头
    P(ctx, 'M 146 -9 L 184 -12 L 214 0 L 184 11 L 146 9 Z', G(ctx, 146, -12, 214, 11, [[0, '#ffd98a'], [0.35, '#e04a50'], [0.7, '#ffedbd'], [1, '#ffffff']]), INK, 3.6, { glow: glow, blur: 18 });
    L(ctx, 'M 152 -3 L 194 -5 L 210 0', '#ffffff', 1.8, { alpha: 0.85, glow: glow, blur: 8 });
    L(ctx, 'M 152 5 L 194 6', A, 2, { alpha: 0.9, glow: A, blur: 8 });
    // 尾端
    P(ctx, 'M -72 0 L -86 -7 L -92 0 L -84 8 Z', A2, INK, 2.8, {});
    // 腕部发射器
    P(ctx, 'M -18 -12 L 8 -12 L 12 12 L -16 12 Z', G(ctx, -18, -12, 12, 12, [[0, '#ffd978'], [0.35, '#9c2f3b'], [0.75, '#3b1423'], [1, '#150810']]), INK, 3, { glow: A, blur: 8 });
    C(ctx, -4, 0, 3.6, A2, INK, 2, { glow: A2, blur: 6 });
    ctx.restore();
  }

  function bowWeapon(ctx, cfg, x, y, angle, pull, glow, showArrow, t) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(angle);
    var A = cfg.accent, A2 = cfg.accent2;
    // 弓臂（反曲）
    var up = 'M 0 0 C 10 -20 14 -42 6 -58 C 2 -68 -4 -76 -2 -88';
    var dn = 'M 0 0 C 10 20 14 42 6 58 C 2 68 -4 76 -2 88';
    L(ctx, up, INK, 11, {}); L(ctx, dn, INK, 11, {});
    L(ctx, up, '#c9e8ff', 6, { glow: A, blur: 12 }); L(ctx, dn, '#c9e8ff', 6, { glow: A, blur: 12 });
    L(ctx, 'M 1 -4 C 8 -22 11 -42 4 -58', '#ffffff', 1.6, { alpha: 0.7 });
    L(ctx, 'M 1 4 C 8 22 11 42 4 58', '#ffffff', 1.6, { alpha: 0.7 });
    // 滑轮组
    [[2, -72], [2, 72]].forEach(function (p, i) {
      C(ctx, p[0], p[1], 11, '#0c1a26', INK, 3.2, { glow: A, blur: 8 });
      C(ctx, p[0], p[1], 8, G(ctx, p[0] - 8, p[1] - 8, p[0] + 8, p[1] + 8, [[0, '#e6f4ff'], [0.5, '#557088'], [1, '#10202e']]), INK, 2, {});
      for (var k = 0; k < 4; k++) {
        var a = k * Math.PI / 4 + (t || 0) * 0.3;
        L(ctx, 'M ' + (p[0] - Math.cos(a) * 6) + ' ' + (p[1] - Math.sin(a) * 6) + ' L ' + (p[0] + Math.cos(a) * 6) + ' ' + (p[1] + Math.sin(a) * 6), '#c5e8ff', 1.4, { alpha: 0.8 });
      }
      C(ctx, p[0], p[1], 2.6, A, null, 0, { glow: A, blur: 8 });
    });
    // 握把与瞄准镜
    bone(ctx, 0, -18, 0, 18, 8, 8, G(ctx, 0, -18, 0, 18, [[0, '#2b5c7e'], [0.5, '#163345'], [1, '#08141f']]), 2.8, A);
    P(ctx, 'M -8 -24 L 12 -28 L 14 -18 L -6 -14 Z', G(ctx, -8, -28, 14, -14, [[0, '#f0fbff'], [0.5, '#6886a0'], [1, '#152738']]), INK, 2.4, {});
    C(ctx, 13, -22, 4.4, '#0a1722', INK, 2, { glow: A, blur: 8 });
    C(ctx, 13, -22, 2.2, A2, null, 0, { glow: A2, blur: 10 });
    // 弓缆
    var nockX = -20 - (pull || 0) * 20;
    L(ctx, 'M 4 -82 L ' + nockX + ' 0 L 4 82', 'rgba(3, 10, 16, .85)', 3.6, {});
    L(ctx, 'M 4 -82 L ' + nockX + ' 0 L 4 82', A, 1.8, { glow: A, blur: 8, alpha: 0.9 });
    // 箭
    if (showArrow) {
      var g = G(ctx, nockX, 0, 86, 0, [[0, '#c2eeff'], [0.55, '#ffffff'], [1, A]]);
      L(ctx, 'M ' + nockX + ' 0 L 82 0', INK, 6, {});
      L(ctx, 'M ' + nockX + ' 0 L 82 0', g, 2.8, { glow: A, blur: 12 });
      P(ctx, 'M 76 -8 L 96 0 L 76 8 L 82 0 Z', A2, INK, 2.8, { glow: A, blur: 16 });
      C(ctx, 96, 0, 10, null, A, 1.8, { alpha: 0.65, glow: A, blur: 10 });
      // 轨道线圈
      [50, 62, 74].forEach(function (cx) {
        ctx.save(); ctx.translate(cx, 0);
        P(ctx, 'M -2 -8 L 2 -8 L 2 8 L -2 8 Z', '#cfeaff', INK, 1.8, { glow: A, blur: 6 });
        ctx.restore();
      });
      // 箭羽
      L(ctx, 'M ' + (nockX + 10) + ' 0 L ' + (nockX + 24) + ' -7', A, 2.4, { glow: A, blur: 6 });
      L(ctx, 'M ' + (nockX + 10) + ' 0 L ' + (nockX + 24) + ' 7', A, 2.4, { glow: A, blur: 6 });
    }
    ctx.restore();
  }

  function dagger(ctx, cfg, x, y, angle, glow) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(angle);
    bone(ctx, -16, 0, 12, 0, 7, 7, G(ctx, -16, 0, 12, 0, [[0, '#130a24'], [0.5, '#42206b'], [1, '#1a0d2c']]), 2.8, null);
    for (var i = -12; i < 8; i += 6) L(ctx, 'M ' + i + ' -4 L ' + (i + 3) + ' 4', cfg.accent2, 1.4, { alpha: 0.7 });
    C(ctx, -18, 0, 5.2, '#120a20', INK, 2.6, {});
    C(ctx, -18, 0, 2.4, cfg.accent, null, 0, { glow: cfg.accent, blur: 8 });
    // 供能舱
    P(ctx, 'M 12 -13 L 30 -13 L 34 13 L 14 13 Z', G(ctx, 12, -13, 34, 13, [[0, '#f0e2ff'], [0.35, '#7b57a8'], [0.75, '#2c1650'], [1, '#0e0620']]), INK, 2.8, { glow: cfg.accent, blur: 10 });
    C(ctx, 23, 0, 4.2, cfg.accent2, INK, 2, { glow: cfg.accent2, blur: 8 });
    // 刀刃
    P(ctx, 'M 32 -3 C 48 -12 66 -12 82 -4 C 66 8 48 10 32 5 Z', G(ctx, 32, -10, 82, 8, [[0, '#2e1a4a'], [0.45, '#7b50b6'], [0.8, '#d9bbff'], [1, '#ffffff']]), INK, 3.2, { glow: glow, blur: 16 });
    L(ctx, 'M 36 0 C 50 -7 64 -7 76 -3', '#ffffff', 1.5, { alpha: 0.8, glow: glow, blur: 8 });
    P(ctx, 'M 42 -13 L 49 -19 L 52 -10 L 45 -5 Z', '#4a2a6b', INK, 2.2, {});
    ctx.restore();
  }

  function gauntlet(ctx, cfg, x, y, angle, glow, scale) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(angle); ctx.scale(scale || 1, scale || 1);
    var g = G(ctx, -18, -20, 18, 20, [[0, '#b9c5cf'], [0.28, '#6a7682'], [0.62, '#2f3b47'], [1, '#0c1219']]);
    P(ctx, 'M -14 -20 C 2 -27 21 -22 28 -8 C 34 4 28 18 14 23 C 0 27 -14 21 -18 8 Z', g, INK, 4.4, { glow: glow, blur: 14 });
    // 指节
    P(ctx, 'M 8 -22 L 27 -17 L 30 -5 L 13 -9 Z', '#4b5866', INK, 3, {});
    P(ctx, 'M 16 6 L 31 5 L 29 16 L 12 19 Z', '#3c4956', INK, 3, {});
    for (var k = 0; k < 3; k++) L(ctx, 'M ' + (16 + k * 6) + ' -17 L ' + (14 + k * 6) + ' -8', INK, 2.6, {});
    // 炉心
    C(ctx, 2, 3, 11, '#16100c', INK, 3.4, {});
    C(ctx, 2, 3, 7.6, G(ctx, -5, -4, 9, 10, [[0, '#fff3c4'], [0.45, '#ffb22e'], [1, '#a24a10']]), null, 0, { glow: cfg.accent, blur: 16 });
    C(ctx, 0, 1, 2.4, '#ffffff', null, 0, {});
    L(ctx, 'M -12 -10 C -2 -19 12 -19 22 -12', 'rgba(255,255,255,.4)', 2, {});
    ctx.restore();
  }

  function drawWeapon(ctx, cfg, hand, angle, h, which, t) {
    var w = cfg.weapon;
    if (w === 'katana') katana(ctx, cfg, hand.x, hand.y, angle, cfg.accent);
    else if (w === 'lance') lance(ctx, cfg, hand.x, hand.y, angle, cfg.accent, 0);
    else if (w === 'twin') dagger(ctx, cfg, hand.x, hand.y, angle, which === 'back' ? cfg.accent2 : cfg.accent);
    else if (w === 'bow') bowWeapon(ctx, cfg, hand.x, hand.y, angle, h._pull || 0, cfg.accent, h._showArrow, t);
    else if (w === 'gauntlet') gauntlet(ctx, cfg, hand.x, hand.y, angle, cfg.accent, which === 'back' ? 0.68 : 1);
  }

  /* ---------------- 头部 ---------------- */
  function headFox(ctx, cfg, h) {
    var A = cfg.accent, A2 = cfg.accent2;
    // 斗笠
    P(ctx, 'M -68 -4 L 0 -50 L 68 -4 Q 0 12 -68 -4 Z', G(ctx, 0, -50, 0, 12, [[0, '#1f5a60'], [0.45, '#0f3741'], [1, '#06171f']]), INK, 5, { glow: A, blur: 14 });
    L(ctx, 'M -64 -3 Q 0 10 64 -3', A, 2, { alpha: 0.85, glow: A, blur: 10 });
    L(ctx, 'M -44 -21 Q 0 -10 44 -21', 'rgba(255,248,234,.22)', 1.8, {});
    L(ctx, 'M -24 -36 Q 0 -28 24 -36', 'rgba(255,248,234,.18)', 1.6, {});
    C(ctx, 0, -50, 3, A, null, 0, { glow: A, blur: 8 });
    // 狐耳天线翼
    P(ctx, 'M -16 -20 L -38 -42 L -27 -13 Z', G(ctx, -16, -20, -38, -42, [[0, '#607383'], [1, '#172530']]), INK, 3.4, { glow: A, blur: 10 });
    P(ctx, 'M 16 -20 L 38 -42 L 27 -13 Z', G(ctx, 16, -20, 38, -42, [[0, '#607383'], [1, '#172530']]), INK, 3.4, { glow: A, blur: 10 });
    C(ctx, -38, -42, 4, A, INK, 2, { glow: A, blur: 10 });
    C(ctx, 38, -42, 4, A, INK, 2, { glow: A, blur: 10 });
    // 盔壳
    P(ctx, 'M -21 -28 C -8 -38 10 -38 22 -28 L 25 -4 L 22 20 C 14 32 -12 32 -22 20 L -26 -4 Z', G(ctx, -22, -32, 24, 30, [[0, '#a8b8c6'], [0.24, '#607384'], [0.55, '#2c3d4c'], [0.8, '#121c26'], [1, '#070c12']]), INK, 4.8, { glow: A, blur: 12 });
    L(ctx, 'M -15 -24 C -6 -32 8 -32 17 -25', 'rgba(255,255,255,.45)', 2.2, {});
    // 视窗凹槽
    P(ctx, 'M -22 -9 L 3 -12 L 14 -7 L 24 -10 L 24 4 L 12 9 L 2 5 L 2 14 L -7 17 L -19 9 Z', '#04090d', INK, 2.8, {});
    var vis = G(ctx, -18, -8, 20, 8, [[0, '#ffffff'], [0.35, A2], [0.7, A], [1, '#0b5b5f']]);
    P(ctx, 'M -19 -7 L -3 -10 L -2 3 L -17 5 Z', vis, null, 0, { glow: A, blur: 16 });
    P(ctx, 'M 5 -9 L 21 -11 L 21 1 L 7 3 Z', vis, null, 0, { glow: A, blur: 16 });
    L(ctx, 'M -14 -5 L -4 -7', '#ffffff', 1.5, { alpha: 0.9, glow: '#ffffff', blur: 6 });
    L(ctx, 'M 9 -7 L 18 -8', '#ffffff', 1.5, { alpha: 0.9, glow: '#ffffff', blur: 6 });
    // 鼻梁与下颌呼吸甲
    P(ctx, 'M -1 -9 L 5 -9 L 5 11 L 1 15 L -3 10 Z', G(ctx, 0, -9, 4, 14, [[0, '#e2ebf1'], [0.5, '#7c8c9a'], [1, '#1e2a35']]), INK, 2.6, {});
    P(ctx, 'M -12 15 C -4 21 4 21 12 14 L 10 25 C 4 31 -6 31 -12 24 Z', G(ctx, -12, 15, 12, 30, [[0, '#a9b8c5'], [0.45, '#546676'], [1, '#17232d']]), INK, 3, {});
    L(ctx, 'M -6 19 L -5 26 M 2 20 L 2 27 M 8 18 L 7 25', A, 1.5, { alpha: 0.7, glow: A, blur: 5 });
    // 额心传感器
    P(ctx, 'M 2 -26 L 8 -20 L 2 -14 L -4 -20 Z', A, null, 0, { glow: A, blur: 12 });
    C(ctx, -22, 14, 3.4, A, INK, 1.8, { glow: A, blur: 6 });
    C(ctx, 23, 14, 3.4, A, INK, 1.8, { glow: A, blur: 6 });
  }

  function headCyclops(ctx, cfg, h) {
    var A = cfg.accent, A2 = cfg.accent2;
    // 顶部天线
    bone(ctx, -8, -32, -22, -56, 4, 3, '#7f8f9b', 2.4, null);
    C(ctx, -22, -56, 4.6, A, INK, 2.2, { glow: A, blur: 12 });
    bone(ctx, 10, -32, 22, -50, 3.4, 2.6, '#7f8f9b', 2.2, null);
    C(ctx, 22, -50, 3.2, A2, INK, 2, { glow: A2, blur: 8 });
    // 盔壳
    P(ctx, 'M -25 -22 C -14 -37 14 -37 26 -22 L 29 4 L 24 25 C 14 37 -14 37 -24 25 L -29 4 Z', G(ctx, -25, -32, 25, 32, [[0, '#c3ccd4'], [0.22, '#798790'], [0.52, '#3c4a54'], [0.78, '#171f26'], [1, '#080b0f']]), INK, 5, { glow: A, blur: 14 });
    L(ctx, 'M -18 -22 C -8 -32 8 -32 19 -23', 'rgba(255,255,255,.42)', 2.4, {});
    // 眉甲
    P(ctx, 'M -24 -22 C -8 -32 10 -32 25 -21 L 23 -7 C 10 -14 -6 -13 -21 -5 Z', G(ctx, -24, -26, 25, -6, [[0, '#c3ccd4'], [0.4, '#697783'], [1, '#1e2730']]), INK, 3.2, {});
    // 单眼熔炉
    C(ctx, 0, -1, 15.5, '#0d1015', INK, 4, {});
    C(ctx, 0, -1, 12.4, G(ctx, -10, -12, 11, 12, [[0, '#ffffff'], [0.3, A2], [0.62, A], [1, '#8f3c0a']]), null, 0, { glow: A, blur: 22 });
    ctx.save();
    ctx.fillStyle = '#1c0d05';
    ctx.beginPath(); ctx.ellipse(0, -1, 3.6, 9, 0, 0, TAU); ctx.fill();
    ctx.restore();
    C(ctx, -4, -6, 2.6, '#ffffff', null, 0, { alpha: 0.9 });
    for (var t = 0; t < 8; t++) {
      var a = t / 8 * TAU;
      L(ctx, 'M ' + (Math.cos(a) * 16.4) + ' ' + (-1 + Math.sin(a) * 16.4) + ' L ' + (Math.cos(a) * 19.4) + ' ' + (-1 + Math.sin(a) * 19.4), 'rgba(255,220,160,.6)', 1.8, {});
    }
    // 侧灯
    P(ctx, 'M -27 2 L -23 2 L -23 13 L -27 13 Z', A, null, 0, { glow: A, blur: 8, alpha: 0.9 });
    P(ctx, 'M 23 1 L 27 1 L 27 12 L 23 12 Z', A, null, 0, { glow: A, blur: 8, alpha: 0.9 });
    // 下颌格栅
    P(ctx, 'M -14 15 C -4 21 6 21 15 14 L 12 27 C 4 33 -6 33 -13 26 Z', G(ctx, -14, 14, 14, 32, [[0, '#b4c0c9'], [0.45, '#586671'], [1, '#131a21']]), INK, 3.2, {});
    L(ctx, 'M -7 19 L -6 28 M 0 20 L 0 29 M 7 18 L 6 27', A, 1.6, { alpha: 0.75, glow: A, blur: 5 });
    // 警示条
    for (var k = 0; k < 3; k++) P(ctx, 'M ' + (-18 + k * 8) + ' -27 L ' + (-11 + k * 8) + ' -29 L ' + (-9 + k * 8) + ' -23 L ' + (-16 + k * 8) + ' -21 Z', A2, INK, 1.8, { alpha: 0.9 });
    C(ctx, -25, 20, 3.2, A, INK, 1.8, { glow: A, blur: 6 });
    C(ctx, 25, 18, 3.2, A, INK, 1.8, { glow: A, blur: 6 });
  }

  function headBeak(ctx, cfg, h) {
    var A = cfg.accent, A2 = cfg.accent2;
    // 金色冠羽刃
    P(ctx, 'M -10 -34 L -26 -58 L -4 -42 Z', G(ctx, -20, -56, -2, -34, [[0, '#ffe7a8'], [0.5, A], [1, '#350e17']]), INK, 3, { glow: A2, blur: 10 });
    P(ctx, 'M 8 -34 L 24 -56 L 4 -40 Z', G(ctx, 22, -54, 2, -34, [[0, '#ffe7a8'], [0.5, A], [1, '#350e17']]), INK, 3, { glow: A2, blur: 10 });
    // 盔壳
    P(ctx, 'M -21 -28 C -8 -40 10 -40 22 -27 L 26 2 L 20 22 L 6 34 L -12 28 L -22 18 L -26 0 Z', G(ctx, -22, -36, 22, 32, [[0, '#d35c6a'], [0.25, '#8e2b3b'], [0.55, '#561b2c'], [0.8, '#2b0d1c'], [1, '#100510']]), INK, 5, { glow: A, blur: 14 });
    L(ctx, 'M -15 -24 C -6 -34 8 -34 17 -24', 'rgba(255,238,210,.42)', 2.2, {});
    // 金冠箍
    L(ctx, 'M -19 -22 C -8 -30 8 -31 20 -21', A2, 2.8, { glow: A2, blur: 10 });
    P(ctx, 'M 0 -32 L 6 -25 L 0 -18 L -6 -25 Z', A, INK, 2.2, { glow: A, blur: 10 });
    // 红色视带
    P(ctx, 'M -22 -8 L 0 -13 L 22 -8 L 21 2 L 0 -2 L -21 3 Z', '#08040a', INK, 2.8, {});
    P(ctx, 'M -19 -6 L -3 -10 L -3 -1 L -18 1 Z', G(ctx, -19, -10, -3, 2, [[0, '#ffffff'], [0.35, '#ffe7cf'], [0.7, A], [1, '#75101d']]), null, 0, { glow: A, blur: 16 });
    P(ctx, 'M 4 -10 L 19 -6 L 18 1 L 4 -1 Z', G(ctx, 4, -10, 19, 2, [[0, '#ffffff'], [0.35, '#ffe7cf'], [0.7, A], [1, '#75101d']]), null, 0, { glow: A, blur: 16 });
    L(ctx, 'M -15 -6 L -5 -8', '#ffffff', 1.5, { alpha: 0.9, glow: '#ffffff', blur: 6 });
    L(ctx, 'M 8 -8 L 16 -6', '#ffffff', 1.5, { alpha: 0.9, glow: '#ffffff', blur: 6 });
    // 眉檐
    L(ctx, 'M -22 -13 C -8 -20 10 -20 23 -12', '#1b0a12', 4.4, {});
    L(ctx, 'M -21 -14 C -7 -21 9 -21 22 -13', A2, 2, { glow: A2, blur: 8, alpha: 0.7 });
    // 黄金尖喙面甲
    P(ctx, 'M -11 4 L 12 0 L 20 12 L 8 30 L 2 38 L -6 20 Z', G(ctx, -8, 4, 16, 34, [[0, '#fff5dc'], [0.3, '#e9cc9c'], [0.62, '#a4723c'], [0.85, '#4b241a'], [1, '#200d10']]), INK, 3.6, { glow: A2, blur: 12 });
    L(ctx, 'M 2 5 L 4 30 L 0 35', '#3a1a12', 2.6, {});
    L(ctx, 'M 2 8 L 4 30', A2, 2, { glow: A2, blur: 8, alpha: 0.85 });
    L(ctx, 'M -7 14 L -3 23 M 10 12 L 8 21', A, 1.8, { glow: A, blur: 6, alpha: 0.8 });
    // 侧颊甲
    P(ctx, 'M -24 2 L -18 4 L -8 17 L -13 22 Z', '#4a1626', INK, 2.6, {});
    P(ctx, 'M 24 0 L 18 3 L 12 14 L 18 20 Z', '#4a1626', INK, 2.6, {});
    C(ctx, -23, 14, 3, A2, INK, 1.8, { glow: A2, blur: 6 });
    C(ctx, 23, 12, 3, A2, INK, 1.8, { glow: A2, blur: 6 });
  }

  function headScope(ctx, cfg, h) {
    var A = cfg.accent, A2 = cfg.accent2;
    // 双感应鳍
    P(ctx, 'M -16 -24 L -38 -46 L -27 -18 Z', G(ctx, -16, -24, -38, -46, [[0, '#e3eef7'], [0.4, '#657b90'], [1, '#162230']]), INK, 3.2, { glow: A, blur: 10 });
    P(ctx, 'M 14 -26 L 38 -44 L 27 -20 Z', G(ctx, 14, -26, 38, -44, [[0, '#e3eef7'], [0.4, '#657b90'], [1, '#162230']]), INK, 3.2, { glow: A, blur: 10 });
    C(ctx, -38, -46, 3.4, A, INK, 1.8, { glow: A, blur: 8 });
    C(ctx, 38, -44, 3.4, A, INK, 1.8, { glow: A, blur: 8 });
    // 耳机舱
    P(ctx, 'M -27 -6 C -36 -2 -37 12 -30 19 L -20 12 Z', '#24384c', INK, 3, {});
    C(ctx, -28, 4, 4, '#09131c', A, 2, { glow: A, blur: 8 });
    // 珠光盔壳
    P(ctx, 'M -21 -26 C -10 -38 10 -38 22 -26 L 26 -2 L 22 22 C 10 34 -10 34 -22 22 L -26 -2 Z', G(ctx, -22, -35, 22, 33, [[0, '#ffffff'], [0.22, '#d7e4ee'], [0.5, '#8ea2b4'], [0.76, '#3d5062'], [1, '#0d1721']]), INK, 4.8, { glow: A, blur: 14 });
    L(ctx, 'M -16 -24 C -8 -33 6 -34 17 -26', 'rgba(255,255,255,.6)', 2.4, {});
    // 顶部蓝色装甲基
    P(ctx, 'M -17 -25 C -6 -35 8 -35 19 -25 L 18 -17 C 6 -25 -6 -25 -17 -19 Z', G(ctx, -17, -32, 19, -18, [[0, '#8ad5ff'], [0.5, '#246b9c'], [1, '#0b2238']]), INK, 2.8, { glow: A, blur: 10 });
    // 面部凹槽
    P(ctx, 'M -22 -9 L 22 -12 L 23 6 L 8 12 L -8 10 L -22 14 Z', '#040a11', INK, 2.8, {});
    // 左窄传感条
    P(ctx, 'M -20 -6 L -4 -9 L -3 0 L -19 2 Z', G(ctx, -20, -9, -3, 2, [[0, '#ffffff'], [0.35, A2], [0.72, A], [1, '#155a7c']]), null, 0, { glow: A, blur: 14 });
    // 右大狙击镜
    C(ctx, 10, -3, 16, '#0b151e', INK, 4, {});
    C(ctx, 10, -3, 16, null, A2, 2.2, { alpha: 0.8, glow: A, blur: 8 });
    C(ctx, 10, -3, 12, G(ctx, 1, -14, 20, 8, [[0, '#ffffff'], [0.28, A2], [0.62, A], [1, '#0e4a77']]), INK, 2.6, { glow: A, blur: 20 });
    C(ctx, 10, -3, 6.2, null, 'rgba(4, 22, 36, .7)', 1.6, {});
    L(ctx, 'M 10 -12 L 10 6 M 0 -3 L 20 -3', 'rgba(4, 22, 36, .62)', 1.8, {});
    C(ctx, 10, -3, 1.8, '#ffffff', null, 0, {});
    C(ctx, 5, -8, 2.4, 'rgba(255,255,255,.75)', null, 0, {});
    for (var t = 0; t < 8; t++) {
      var a = t / 8 * TAU;
      L(ctx, 'M ' + (10 + Math.cos(a) * 13.6) + ' ' + (-3 + Math.sin(a) * 13.6) + ' L ' + (10 + Math.cos(a) * 16.4) + ' ' + (-3 + Math.sin(a) * 16.4), 'rgba(180,235,255,.65)', 1.4, {});
    }
    // 下颌护甲
    P(ctx, 'M -13 16 C -3 22 6 21 14 13 L 12 25 C 4 32 -6 32 -13 26 Z', G(ctx, -13, 14, 14, 31, [[0, '#f3f9fd'], [0.45, '#7d92a4'], [0.82, '#2a3d4d'], [1, '#0b1620']]), INK, 3, {});
    L(ctx, 'M -6 19 L -5 27 M 1 20 L 2 28 M 7 18 L 7 25', A, 1.5, { alpha: 0.72, glow: A, blur: 5 });
    // 天线
    bone(ctx, 16, -28, 28, -52, 3.4, 2.6, '#8fa6b8', 2.2, null);
    C(ctx, 29, -53, 4, A, INK, 2, { glow: A, blur: 10 });
    // 小型全息准星
    ctx.save();
    ctx.globalAlpha = 0.6;
    ctx.strokeStyle = A2; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(34, 8, 9, 0.2, 2.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(42, 8); ctx.lineTo(50, 8); ctx.moveTo(34, 0); ctx.lineTo(34, -5); ctx.stroke();
    ctx.restore();
  }

  function headCrow(ctx, cfg, h) {
    var A = cfg.accent, A2 = cfg.accent2;
    // 后掠感应翼
    P(ctx, 'M -15 -24 L -42 -44 L -30 -15 Z', G(ctx, -15, -24, -42, -44, [[0, '#a469e6'], [0.4, '#51298a'], [1, '#140a26']]), INK, 3.2, { glow: A, blur: 10 });
    P(ctx, 'M 15 -24 L 42 -44 L 30 -15 Z', G(ctx, 15, -24, 42, -44, [[0, '#a469e6'], [0.4, '#51298a'], [1, '#140a26']]), INK, 3.2, { glow: A, blur: 10 });
    C(ctx, -42, -44, 3.4, A2, INK, 1.8, { glow: A2, blur: 8 });
    C(ctx, 42, -44, 3.4, A2, INK, 1.8, { glow: A2, blur: 8 });
    // 盔壳
    P(ctx, 'M -23 -20 L -10 -35 L 10 -35 L 23 -20 L 26 2 L 17 22 L 6 29 L 0 40 L -7 28 L -18 21 L -26 2 Z', G(ctx, -23, -33, 22, 36, [[0, '#a370e0'], [0.22, '#6a3b9b'], [0.5, '#381b5d'], [0.78, '#190d2e'], [1, '#07030f']]), INK, 4.8, { glow: A, blur: 14 });
    L(ctx, 'M -15 -25 L -6 -32', 'rgba(245,230,255,.45)', 2.2, {});
    // 四目凹槽
    P(ctx, 'M -23 -11 L 0 -15 L 23 -11 L 22 10 L 8 16 L -8 14 L -23 16 Z', '#05030b', INK, 2.8, {});
    // 主眼
    P(ctx, 'M -20 -7 L -3 -11 L -2 2 L -17 5 Z', G(ctx, -20, -10, -2, 5, [[0, '#ffffff'], [0.35, '#f4e8ff'], [0.7, A], [1, '#3d1a66']]), null, 0, { glow: A, blur: 16 });
    P(ctx, 'M 4 -11 L 20 -8 L 19 3 L 4 2 Z', G(ctx, 4, -11, 20, 4, [[0, '#ffffff'], [0.35, '#f4e8ff'], [0.7, A], [1, '#3d1a66']]), null, 0, { glow: A, blur: 16 });
    L(ctx, 'M -16 -3 L -5 -6', '#ffffff', 1.5, { alpha: 0.9, glow: '#ffffff', blur: 6 });
    L(ctx, 'M 8 -6 L 17 -4', '#ffffff', 1.5, { alpha: 0.9, glow: '#ffffff', blur: 6 });
    // 辅助小眼
    C(ctx, -13, 10, 4.4, '#0b0614', INK, 2.2, {});
    C(ctx, -13, 10, 2.8, G(ctx, -16, 7, -10, 13, [[0, '#ffffff'], [0.5, A2], [1, '#51164a']]), null, 0, { glow: A2, blur: 12 });
    C(ctx, 14, 9, 4.8, '#0b0614', INK, 2.2, {});
    C(ctx, 14, 9, 3, G(ctx, 11, 6, 17, 12, [[0, '#ffffff'], [0.5, A2], [1, '#51164a']]), null, 0, { glow: A2, blur: 12 });
    // 额部传感菱晶
    P(ctx, 'M 0 -27 L 6 -20 L 0 -13 L -6 -20 Z', A2, INK, 2, { glow: A2, blur: 12 });
    // 喙形下颌
    P(ctx, 'M -6 16 L 17 14 L 24 24 L 4 36 L -8 28 Z', G(ctx, -8, 14, 22, 36, [[0, '#c1cde0'], [0.3, '#776694'], [0.62, '#311d50'], [1, '#0b0616']]), INK, 3.4, { glow: A, blur: 12 });
    L(ctx, 'M -2 19 L 16 17 L 21 24', 'rgba(255,255,255,.38)', 1.8, {});
    L(ctx, 'M 2 23 L 10 32 M 10 20 L 18 28', A2, 1.7, { glow: A2, blur: 6, alpha: 0.75 });
    C(ctx, -22, 12, 3.2, A2, INK, 1.8, { glow: A2, blur: 6 });
    C(ctx, 22, 6, 3.2, A, INK, 1.8, { glow: A, blur: 6 });
  }

  function drawHead(ctx, h, cfg, pose) {
    ctx.save();
    ctx.translate(pose.head.x, pose.head.y + pose.headBob);
    ctx.rotate(pose.headTilt);
    if (cfg.head === 'fox') headFox(ctx, cfg, h);
    else if (cfg.head === 'cyclops') headCyclops(ctx, cfg, h);
    else if (cfg.head === 'beak') headBeak(ctx, cfg, h);
    else if (cfg.head === 'scope') headScope(ctx, cfg, h);
    else if (cfg.head === 'crow') headCrow(ctx, cfg, h);
    ctx.restore();
  }

  /* ---------------- 关键帧姿态采样（新战斗动作库） ---------------- */
  var POSE_BASE = {
    ff: [18, -8], fb: [-18, -8], hip: [0, -81], hf: [26, -104], hb: [-12, -104],
    wf: -0.6, wb: -2.2, lean: 2, ht: 0.02, rx: 0, ry: 0, pull: 0.2, arrow: 0
  };
  function poseBase(cfg) {
    var b = {};
    for (var k in POSE_BASE) b[k] = Array.isArray(POSE_BASE[k]) ? POSE_BASE[k].slice() : POSE_BASE[k];
    if (cfg.weapon === 'bow') { b.hf = [26, -111]; b.hb = [3, -121]; b.wf = -0.06; b.pull = 0.25; }
    else if (cfg.weapon === 'lance') { b.wf = -0.32; b.hb = [-2, -100]; }
    else if (cfg.weapon === 'twin') { b.wf = -0.8; b.wb = -2.2; }
    else if (cfg.weapon === 'gauntlet') { b.hf = [25, -104]; b.hb = [-13, -104]; b.wf = -0.55; }
    else { b.wf = -0.55; }
    return b;
  }
  function interpVal(a, b, u) {
    if (Array.isArray(a) && Array.isArray(b)) {
      var out = [];
      for (var i = 0; i < a.length; i++) out.push(a[i] + ((b[i] == null ? a[i] : b[i]) - a[i]) * u);
      return out;
    }
    if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * u;
    return u < 0.5 ? a : b;
  }
  function cloneVals(o) {
    var out = {};
    for (var k in o) out[k] = Array.isArray(o[k]) ? o[k].slice() : o[k];
    return out;
  }
  function sampleTrack(track, t, base) {
    if (!track || !track.length) return null;
    var n = track.length;
    if (t <= track[0].t) return cloneVals(Object.assign({}, base, track[0]));
    if (t >= track[n - 1].t) return cloneVals(Object.assign({}, base, track[n - 1]));
    var lo = 0, hi = n - 1;
    for (var i = 0; i < n - 1; i++) {
      if (t >= track[i].t && t <= track[i + 1].t) { lo = i; hi = i + 1; break; }
    }
    var a = track[lo], b = track[hi];
    var span = b.t - a.t;
    var u = span > 0 ? (t - a.t) / span : 1;
    u = u * u * (3 - 2 * u);
    var out = {};
    for (var key in base) {
      var va = a[key] != null ? a[key] : base[key];
      var vb = b[key] != null ? b[key] : base[key];
      out[key] = interpVal(va, vb, u);
    }
    return out;
  }
  // 动势增强：把关键帧的幅度按角色重量放大，让抬髋、拧腰、探步、挥械更有张力
  function exaggeratePose(p, base, ex) {
    var out = {};
    var keys = ['hip', 'hf', 'hb', 'ff', 'fb'];
    for (var key in p) out[key] = Array.isArray(p[key]) ? p[key].slice() : p[key];
    for (var ki = 0; ki < keys.length; ki++) {
      var kn = keys[ki];
      if (!out[kn] || !base[kn]) continue;
      for (var i = 0; i < out[kn].length; i++) {
        var b = base[kn][i] == null ? 0 : base[kn][i];
        out[kn][i] = b + (out[kn][i] - b) * ex;
      }
    }
    out.lean = base.lean + (out.lean - base.lean) * ex;
    out.ht = base.ht + (out.ht - base.ht) * Math.min(1.35, ex);
    out.wf = base.wf + (out.wf - base.wf) * (0.9 + (ex - 1) * 0.8);
    out.wb = base.wb + (out.wb - base.wb) * (0.9 + (ex - 1) * 0.8);
    out.rx = (out.rx || 0) * Math.min(1.4, ex);
    out.ry = (out.ry || 0) * Math.min(1.45, ex);
    return out;
  }

  /* ---------------- 主绘制 ---------------- */
  A.drawHero = function (ctx, h, time) {
    var cfg = h.cfg;
    if (!cfg) {
      for (var i = 0; i < STG.HEROES.length; i++) if (STG.HEROES[i].id === h.id) cfg = STG.HEROES[i];
    }
    if (!cfg) return;
    var state = h.state || 'idle';
    var k = h.stateT || 0;
    var dur = h.stateDur || 0.3;
    var progress = clamp(k / dur, 0, 1);
    var anim = h.animT || time || 0;
    var weapon = cfg.weapon;
    var A = cfg.accent, A2 = cfg.accent2;

    var feetF = { x: 17, y: -8 };
    var feetB = { x: -17, y: -8 };
    var hip = { x: 0, y: -82 };
    var lean = 1.5;
    var hipX = 0;
    var hands = { f: { x: 27, y: -104 }, b: { x: -13, y: -104 } };
    var wF = -0.55, wB = -2.2;
    var pull = 0, showArrow = false;
    var headTilt = 0;
    var phase = 0;
    var special = false;
    var stance = 0;

    // 武器初始角度
    if (weapon === 'katana') wF = -0.55;
    else if (weapon === 'lance') wF = -0.32;
    else if (weapon === 'bow') { wF = -0.06; hands.f = { x: 26, y: -111 }; hands.b = { x: 3, y: -121 }; }
    else if (weapon === 'twin') { wF = -0.8; wB = -2.2; }
    else if (weapon === 'gauntlet') { hands.f = { x: 25, y: -104 }; }

    if (state === 'idle') {
      var bob = Math.sin(anim * 2.2) * 1.6;
      hip.y = -82 + bob;
      lean = 1.5 + Math.sin(anim * 1.4) * 0.5;
      hands.f.y = -104 + bob;
      hands.b.y = -104 + bob;
      if (weapon === 'bow') { pull = 0.25; }
    } else if (state === 'run') {
      phase = anim * 11;
      var sp = Math.sin(phase), cp = Math.cos(phase);
      hip.y = -80 + Math.abs(cp) * 2;
      hip.x = 4;
      feetF = { x: 8 + sp * 24, y: -8 - Math.max(0, cp) * 15 };
      feetB = { x: -2 - sp * 24, y: -8 - Math.max(0, -cp) * 15 };
      lean = 8;
      hands.f = { x: 26 - sp * 8, y: -104 + Math.abs(sp) * 2 };
      hands.b = { x: -12 + sp * 10, y: -106 - sp * 3 };
      headTilt = 0.04;
      if (weapon === 'bow') { hands.f = { x: 25 - sp * 3, y: -110 }; hands.b = { x: 4 + sp * 4, y: -121 }; pull = 0.15; }
      if (weapon === 'twin') { wF = -0.8 + sp * 0.1; wB = -2.2 + sp * 0.12; }
      if (weapon === 'katana') wF = -0.55 + sp * 0.08;
    } else if (state === 'jump' || state === 'air') {
      var rising = (h.vy || 0) > 0;
      hip.y = -84;
      hip.x = 2;
      feetF = { x: 14, y: rising ? -26 : -18 };
      feetB = { x: -18, y: rising ? -12 : -20 };
      lean = rising ? 5 : 1;
      hands.f = { x: 28, y: rising ? -112 : -102 };
      hands.b = { x: -16, y: -108 };
      headTilt = rising ? 0.03 : 0.06;
      if (weapon === 'bow') { hands.f = { x: 26, y: -112 }; hands.b = { x: 4, y: -122 }; pull = 0.2; }
      if (weapon === 'twin') { wF = -0.9; wB = -2.3; }
    } else if (state === 'dodge') {
      hip.y = -73;
      hip.x = 8;
      feetF = { x: 24, y: -14 };
      feetB = { x: -24, y: -22 };
      lean = 15;
      hands.f = { x: 30, y: -94 };
      hands.b = { x: -20, y: -100 };
      headTilt = 0.08;
      if (weapon === 'bow') { hands.f = { x: 22, y: -105 }; hands.b = { x: -4, y: -106 }; pull = 0.1; }
      if (weapon === 'twin') { wF = -1.3; wB = -1.8; }
      else wF = -1.1;
    } else if (state === 'hurt') {
      hip.y = -78;
      hip.x = -3;
      feetF = { x: 20, y: -8 }; feetB = { x: -22, y: -8 };
      lean = -9;
      hands.f = { x: 18, y: -94 }; hands.b = { x: -18, y: -98 };
      headTilt = -0.08;
      if (weapon === 'bow') { hands.f = { x: 20, y: -104 }; hands.b = { x: 0, y: -112 }; }
    } else if (state === 'dead') {
      hip.y = -52;
      hip.x = -4;
      feetF = { x: 26, y: -8 }; feetB = { x: -28, y: -8 };
      lean = 16;
      hands.f = { x: 22, y: -54 }; hands.b = { x: -18, y: -58 };
      headTilt = 0.22;
      if (weapon === 'twin') { wB = 0.4; }
      wF += 1.1;
    } else if (state === 'attack' || state === 'skill' || state === 'ult') {
      var isAtk = state === 'attack';
      var idx = isAtk ? Math.min(h.attackIndex || 0, 3) : 3;
      var atk = isAtk ? cfg.attacks[idx] : null;
      var hitAt = atk ? atk.hitAt : dur * 0.42;
      var windup = clamp(k / Math.max(0.04, hitAt), 0, 1);
      var follow = clamp((k - hitAt) / Math.max(0.04, dur - hitAt), 0, 1);
      var sw = easeOut(windup);
      special = !isAtk;
      // 基础站姿
      hip.y = -78; hip.x = 4; lean = 8; stance = 1;
      feetF = { x: 25, y: -8 }; feetB = { x: -25, y: -8 };
      hands.f = { x: 25, y: -106 }; hands.b = { x: -2, y: -104 };
      if (weapon === 'katana') {
        var angs = [[-1.15, 0.55], [0.62, -1.05], [1.0, -1.36], [-1.95, 0.9]];
        var a = angs[isAtk ? idx : 3];
        wF = lerp(a[0], a[1], sw);
        if (follow > 0) wF = lerp(wF, a[1] + (idx === 3 ? 0.18 : 0.12), easeOut(follow));
        hands.f = { x: 20 + sw * 18, y: -107 - (idx === 3 ? (1 - sw) * 10 : 0) };
        hands.b = { x: -4, y: -104 };
        lean = 7 + sw * 5;
      } else if (weapon === 'lance') {
        if (isAtk) {
          if (idx === 0) { wF = -0.08; hands.f = { x: 16 + sw * 32, y: -104 }; }
          else if (idx === 1) { wF = lerp(-0.8, 0.46, sw); hands.f = { x: 18 + sw * 18, y: -104 }; }
          else if (idx === 2) { wF = lerp(0.55, -0.82, sw); hands.f = { x: 18 + sw * 15, y: -104 }; }
          else { wF = -0.06; hands.f = { x: 16 + sw * 44, y: -103 }; }
        } else {
          wF = -0.06; hands.f = { x: 16 + sw * 46, y: -103 }; lean = 10 + sw * 4;
        }
        hands.b = { x: -4 + sw * 4, y: -98 };
      } else if (weapon === 'gauntlet') {
        var ext = isAtk ? [0.72, 0.76, 0.84, 1.0][idx] : 1.0;
        if (!isAtk) ext = 1.05;
        hands.f = { x: 18 + sw * (28 + ext * 28), y: -106 - (idx === 3 ? (1 - sw) * 16 : 0) };
        hands.b = { x: -12, y: -104 + sw * 6 };
        lean = 9 + sw * 6;
        hip.x = 4 + sw * 4;
        if (!isAtk) { hands.f.y = -104 + sw * 10; }
      } else if (weapon === 'twin') {
        var angF = [[-1.2, 0.4], [-1.4, 0.35], [-1.25, 0.95], [-1.75, 0.85]][isAtk ? idx : 3];
        var angB = [[-1.5, 0.2], [0.5, -1.05], [0.55, -1.15], [-1.5, 0.2]][isAtk ? idx : 3];
        wF = lerp(angF[0], angF[1], sw);
        wB = lerp(angB[0], angB[1], sw);
        hands.f = { x: 18 + sw * 22, y: -106 };
        hands.b = { x: -4 + sw * 8, y: -106 };
        lean = 9 + sw * 5;
      } else if (weapon === 'bow') {
        hands.f = { x: 26 + sw * 4, y: -111 };
        hands.b = { x: 4 - sw * 15, y: -121 };
        pull = 0.25 + sw * 0.85;
        showArrow = k < (hitAt + 0.03);
        wF = -0.05 - (isAtk ? 0 : 0.05) + (follow > 0 ? 0.08 * follow : 0);
        lean = 3 + sw * 2;
        if (follow > 0 && k > hitAt + 0.04) { pull = 0.15; }
        if (!isAtk) { hip.y = -79 - sw * 3; lean = 5; }
      }
      headTilt = state === 'attack' ? 0.05 : 0.02;
      if (state === 'ult') { hip.y = -77 - sw * 4; }
    }
    // 新战斗动作库：攻击 / 技能 / 奥义关键帧覆盖旧版程序姿态
    var sampled = null;
    var visualRX = 0, visualRY = 0;
    if (state === 'attack' && h.attackIndex != null && cfg.attacks && cfg.attacks[h.attackIndex] && cfg.attacks[h.attackIndex].pose) {
      sampled = sampleTrack(cfg.attacks[h.attackIndex].pose, k, poseBase(cfg));
    } else if (state === 'skill' && cfg.skill && cfg.skill.pose) {
      sampled = sampleTrack(cfg.skill.pose, k, poseBase(cfg));
    } else if (state === 'ult' && h.ultTrack) {
      sampled = sampleTrack(h.ultTrack, h.ultT != null ? h.ultT : k, poseBase(cfg));
    }
    if (sampled) {
      // 新动作库统一做动势放大；奥义 / 技能也按角色重量增强
      var ex = 1.26;
      if (state === 'attack') ex = cfg.id === 'panyan' ? 1.48 : cfg.id === 'chiyu' ? 1.42 : cfg.id === 'yeya' ? 1.38 : cfg.id === 'qinglan' ? 1.32 : 1.28;
      else if (state === 'ult') ex = cfg.id === 'panyan' ? 1.36 : 1.26;
      else if (state === 'skill') ex = 1.28;
      sampled = exaggeratePose(sampled, poseBase(cfg), ex);
      feetF = { x: sampled.ff[0], y: sampled.ff[1] };
      feetB = { x: sampled.fb[0], y: sampled.fb[1] };
      hip = { x: sampled.hip[0], y: sampled.hip[1] };
      hands = { f: { x: sampled.hf[0], y: sampled.hf[1] }, b: { x: sampled.hb[0], y: sampled.hb[1] } };
      wF = sampled.wf;
      wB = sampled.wb;
      lean = sampled.lean;
      headTilt = sampled.ht;
      pull = sampled.pull;
      showArrow = sampled.arrow > 0.5;
      visualRX = sampled.rx || 0;
      visualRY = sampled.ry || 0;
      special = true;
    }
    // 攻击整体重心驱动：蓄力后坐 → 命中瞬间前冲 / 后坐 → 跟随回正；配合脚、髋、躯干与披风做全身体感
    var driveX = 0, driveY = 0, squash = 0;
    if (state === 'attack') {
      var atkNow = cfg.attacks && h.attackIndex != null ? cfg.attacks[h.attackIndex] : null;
      if (atkNow) {
        var firstHit = (atkNow.hits && atkNow.hits.length) ? atkNow.hits[0].at : (atkNow.hitAt != null ? atkNow.hitAt : dur * 0.42);
        var preT = k < firstHit;
        var preU = clamp(k / Math.max(0.04, firstHit), 0, 1);
        var folU = clamp((k - firstHit) / Math.max(0.08, dur - firstHit), 0, 1);
        var heavyF = atkNow.heavy ? 1.25 : 1;
        var back = (cfg.weight >= 1.2 ? 13 : 8.5) * heavyF;
        if (atkNow.ranged) {
          if (preT) { driveX = -back * 0.55 * Math.pow(preU, 1.25); driveY = 2.4 * Math.sin(preU * Math.PI * 0.5); }
          else { driveX = -back * 0.95 * (1 - Math.pow(folU, 1.35)); driveY = 0; }
        } else if (preT) {
          driveX = -back * Math.pow(preU, 1.35);
          driveY = 3.6 * Math.sin(preU * Math.PI * 0.5);
        } else {
          var lunge = (cfg.id === 'panyan' ? 20 : cfg.id === 'chiyu' ? 18 : cfg.id === 'yeya' ? 15 : 12) * heavyF;
          driveX = lunge * (1 - Math.pow(folU, 1.5));
          driveY = -lunge * 0.075 * (1 - folU);
        }
        squash = preT ? 0.022 * Math.sin(preU * Math.PI * 0.5) : 0.014 * (1 - folU);
      }
    }
    h._driveX = driveX;
    ctx.save();
    ctx.translate(visualRX + driveX, visualRY + driveY);
    if (squash > 0.0005) ctx.scale(1 + squash, 1 - squash * 1.35);
    if (h.state === 'ult' || h.ultGlow) {
      // 终极蓄能轮廓光
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.18 + 0.1 * Math.sin(anim * 18);
      var lg = ctx.createRadialGradient(0, -90, 10, 0, -90, 150);
      lg.addColorStop(0, A);
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.ellipse(0, -90, 120, 150, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }

    var neck = { x: hip.x + 4 + lean, y: hip.y - 52 };
    var head = { x: neck.x + 4, y: neck.y - 18 };
    var shoulderF = { x: neck.x + 12, y: neck.y + 8 };
    var shoulderB = { x: neck.x - 12, y: neck.y + 8 };
    var hipF = { x: hip.x + 6, y: hip.y };
    var hipB = { x: hip.x - 6, y: hip.y };
    var pose = {
      hip: hip, neck: neck, head: head, headBob: 0, headTilt: headTilt,
      shoulderF: shoulderF, shoulderB: shoulderB,
    };

    drawCape(ctx, h, pose, cfg);
    h._pull = pull;
    h._showArrow = showArrow;

    // 后臂（先解算，用于后置武器）
    var armB = drawArm(ctx, shoulderB, hands.b, cfg, false, time, cfg.id);
    if (weapon === 'twin') {
      drawWeapon(ctx, cfg, armB.hand, wB, h, 'back', time);
    }

    // 后腿、前腿
    drawLeg(ctx, hipB, feetB, cfg, false, anim);
    drawLeg(ctx, hipF, feetF, cfg, true, anim);

    // 躯干
    var tGrad = G(ctx, neck.x, neck.y, hip.x, hip.y, [[0, cfg.armorLight], [0.18, cfg.armor], [0.55, cfg.dark], [1, '#05090f']]);
    P(ctx, 'M ' + (hip.x - 11) + ' ' + (hip.y + 2) + ' C ' + (hip.x - 16) + ' ' + (hip.y - 20) + ' ' + (neck.x - 20) + ' ' + (neck.y + 22) + ' ' + (neck.x - 13) + ' ' + (neck.y - 2) + ' C ' + (neck.x - 5) + ' ' + (neck.y - 10) + ' ' + (neck.x + 8) + ' ' + (neck.y - 9) + ' ' + (neck.x + 15) + ' ' + (neck.y) + ' C ' + (neck.x + 21) + ' ' + (neck.y + 22) + ' ' + (hip.x + 16) + ' ' + (hip.y - 22) + ' ' + (hip.x + 12) + ' ' + (hip.y + 2) + ' Z', tGrad, INK, 4.6, { glow: A, blur: 10 });
    // 白色核心线
    bone(ctx, neck.x + 1, neck.y + 4, hip.x + 1, hip.y - 8, 9, 10, PAPER, 2.6, null);
    L(ctx, 'M ' + (neck.x + 1) + ' ' + (neck.y + 10) + ' L ' + (hip.x + 2) + ' ' + (hip.y - 14), 'rgba(110,96,78,.36)', 1.6, {});
    // 胸甲与肩
    P(ctx, 'M ' + (neck.x - 8) + ' ' + (neck.y + 2) + ' C ' + (neck.x - 2) + ' ' + (neck.y + 8) + ' ' + (neck.x + 11) + ' ' + (neck.y + 9) + ' ' + (neck.x + 17) + ' ' + (neck.y + 2) + ' L ' + (neck.x + 16) + ' ' + (neck.y + 21) + ' C ' + (neck.x + 4) + ' ' + (neck.y + 28) + ' ' + (neck.x - 8) + ' ' + (neck.y + 24) + ' ' + (neck.x - 11) + ' ' + (neck.y + 16) + ' Z', G(ctx, neck.x, neck.y, neck.x, neck.y + 28, [[0, '#a9bac7'], [0.35, '#586c7c'], [0.75, '#233442'], [1, '#0a1219']]), INK, 3.6, { glow: A, blur: 10 });
    // 胸口能量核
    var coreX = neck.x + 5, coreY = neck.y + 16;
    C(ctx, coreX, coreY, 6.6, '#0b151d', INK, 2.6, {});
    C(ctx, coreX, coreY, 4.2, A, null, 0, { glow: A, blur: 12 });
    C(ctx, coreX - 1.2, coreY - 1.4, 1.4, '#ffffff', null, 0, { alpha: 0.9 });
    // 肩甲
    P(ctx, 'M ' + (shoulderB.x - 14) + ' ' + (shoulderB.y - 8) + ' L ' + (shoulderB.x - 2) + ' ' + (shoulderB.y - 12) + ' L ' + (shoulderB.x + 4) + ' ' + (shoulderB.y - 2) + ' L ' + (shoulderB.x - 5) + ' ' + (shoulderB.y + 8) + ' L ' + (shoulderB.x - 15) + ' ' + (shoulderB.y + 3) + ' Z', G(ctx, shoulderB.x - 14, shoulderB.y - 10, shoulderB.x + 2, shoulderB.y + 8, [[0, '#b7c3ce'], [0.45, cfg.armor], [1, '#111a23']]), INK, 3, {});
    P(ctx, 'M ' + (shoulderF.x - 4) + ' ' + (shoulderF.y - 12) + ' L ' + (shoulderF.x + 12) + ' ' + (shoulderF.y - 8) + ' L ' + (shoulderF.x + 17) + ' ' + (shoulderF.y + 2) + ' L ' + (shoulderF.x + 4) + ' ' + (shoulderF.y + 8) + ' L ' + (shoulderF.x - 8) + ' ' + (shoulderF.y + 2) + ' Z', G(ctx, shoulderF.x - 6, shoulderF.y - 12, shoulderF.x + 18, shoulderF.y + 8, [[0, '#d3dde5'], [0.35, cfg.armorLight], [0.62, cfg.armor], [1, '#101922']]), INK, 3.2, { glow: A, blur: 10 });
    L(ctx, 'M ' + (shoulderF.x - 2) + ' ' + (shoulderF.y - 8) + ' L ' + (shoulderF.x + 11) + ' ' + (shoulderF.y - 5), 'rgba(255,255,255,.4)', 1.8, {});
    C(ctx, shoulderF.x + 4, shoulderF.y, 2.2, A, null, 0, { glow: A, blur: 8 });
    // 腰带
    var beltX = hip.x + 1, beltY = hip.y - 8;
    P(ctx, 'M ' + (beltX - 15) + ' ' + (beltY - 5) + ' L ' + (beltX + 14) + ' ' + (beltY - 3) + ' L ' + (beltX + 15) + ' ' + (beltY + 7) + ' L ' + (beltX - 14) + ' ' + (beltY + 7) + ' Z', G(ctx, beltX - 15, beltY - 5, beltX + 15, beltY + 7, [[0, '#455565'], [0.45, cfg.armor], [1, '#0a1017']]), INK, 3, {});
    C(ctx, beltX - 1, beltY + 1, 4.2, A, INK, 2.2, { glow: A, blur: 10 });
    C(ctx, beltX - 2, beltY - 0.4, 1.4, '#ffffff', null, 0, { alpha: 0.85 });
    // 侧面挂件
    P(ctx, 'M ' + (beltX - 16) + ' ' + (beltY + 2) + ' L ' + (beltX - 24) + ' ' + (beltY + 12) + ' L ' + (beltX - 22) + ' ' + (beltY + 28) + ' L ' + (beltX - 15) + ' ' + (beltY + 22) + ' Z', cfg.armor, INK, 2.6, {});

    // 头
    drawHead(ctx, h, cfg, pose);

    // 前臂
    var armF = drawArm(ctx, shoulderF, hands.f, cfg, true, time, cfg.id);
    // 武器
    if (weapon === 'katana') {
      drawWeapon(ctx, cfg, armF.hand, wF, h, 'front', time);
    } else if (weapon === 'lance') {
      drawWeapon(ctx, cfg, armF.hand, wF, h, 'front', time);
    } else if (weapon === 'bow') {
      drawWeapon(ctx, cfg, armF.hand, wF, h, 'front', time);
    } else if (weapon === 'twin') {
      drawWeapon(ctx, cfg, armF.hand, wF, h, 'front', time);
      // 交叉弧光不在这里画，由战斗特效负责
    } else if (weapon === 'gauntlet') {
      var angFab = Math.atan2(armF.hand.y - armF.elbow.y, armF.hand.x - armF.elbow.x);
      gauntlet(ctx, cfg, armF.hand.x, armF.hand.y, angFab, A, 1.16);
      // 前臂液压杆
      L(ctx, 'M ' + armF.elbow.x + ' ' + (armF.elbow.y - 5) + ' L ' + (armF.hand.x - 9) + ' ' + (armF.hand.y - 14), '#d7e0e7', 2.2, { alpha: 0.8 });
      L(ctx, 'M ' + armF.elbow.x + ' ' + (armF.elbow.y + 5) + ' L ' + (armF.hand.x - 9) + ' ' + (armF.hand.y + 12), '#d7e0e7', 2.2, { alpha: 0.6 });
    }
    if (weapon === 'gauntlet') {
      // 后手的小型拳套
      var angB = Math.atan2(armB.hand.y - armB.elbow.y, armB.hand.x - armB.elbow.x);
      gauntlet(ctx, cfg, armB.hand.x, armB.hand.y, angB, A, 0.74);
    }
    if (weapon === 'lance') {
      // 枪杆从手中延伸，后手附近加一个握持点
      C(ctx, armB.hand.x, armB.hand.y, 5.6, PAPER, INK, 2.6, {});
    }
    // 状态附加光效
    if (state === 'hurt') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = '#ff5c5f';
      ctx.beginPath(); ctx.ellipse(0, -90, 50, 80, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
    if (state === 'dodge' || state === 'skill') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.16;
      var tg = ctx.createLinearGradient(-30, 0, -120, 0);
      tg.addColorStop(0, A);
      tg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = tg;
      ctx.beginPath(); ctx.moveTo(-10, -140); ctx.lineTo(-130, -100); ctx.lineTo(-140, -20); ctx.lineTo(-10, 4); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  };

  /* ======================================================================
     轻量残影：只画姿态剪影与武器光痕。
     残影原本每帧都要重画一整只完整英雄（含大量渐变与描边），
     是战斗掉帧的主因之一；这里用十余笔粗描边保留动作拖影。
     ====================================================================== */
  A.drawGhost = function (ctx, h, time) {
    var cfg = h.cfg;
    if (!cfg) return;
    var state = h.state || 'idle';
    var k = h.stateT || 0, dur = h.stateDur || 0.3;
    var A = cfg.accent || '#ffffff', A2 = cfg.accent2 || '#ffffff';
    var sampled = null;
    var base = poseBase(cfg);
    if (state === 'attack' && h.attackIndex != null && cfg.attacks && cfg.attacks[h.attackIndex] && cfg.attacks[h.attackIndex].pose) {
      sampled = sampleTrack(cfg.attacks[h.attackIndex].pose, k, base);
    } else if (state === 'skill' && cfg.skill && cfg.skill.pose) {
      sampled = sampleTrack(cfg.skill.pose, k, base);
    } else if (state === 'ult' && h.ultTrack) {
      sampled = sampleTrack(h.ultTrack, h.ultT != null ? h.ultT : k, base);
    }
    var hip = { x: 0, y: -82 }, ff = { x: 17, y: -8 }, fb = { x: -17, y: -8 };
    var handsF = { x: 27, y: -104 }, handsB = { x: -13, y: -104 };
    var wf = -0.55, wb = -2.2, lean = 1.5, vrX = 0, vrY = 0;
    if (sampled) {
      var ex = 1.26;
      if (state === 'attack') ex = cfg.id === 'panyan' ? 1.48 : cfg.id === 'chiyu' ? 1.42 : cfg.id === 'yeya' ? 1.38 : cfg.id === 'qinglan' ? 1.32 : 1.28;
      else if (state === 'ult') ex = cfg.id === 'panyan' ? 1.36 : 1.26;
      sampled = exaggeratePose(sampled, base, ex);
      hip = { x: sampled.hip[0], y: sampled.hip[1] };
      ff = { x: sampled.ff[0], y: sampled.ff[1] };
      fb = { x: sampled.fb[0], y: sampled.fb[1] };
      handsF = { x: sampled.hf[0], y: sampled.hf[1] };
      handsB = { x: sampled.hb[0], y: sampled.hb[1] };
      wf = sampled.wf; wb = sampled.wb; lean = sampled.lean;
      vrX = sampled.rx || 0; vrY = sampled.ry || 0;
    }
    var neck = { x: hip.x + 4 + lean, y: hip.y - 52 };
    var head = { x: neck.x + 4, y: neck.y - 18 };
    var shF = { x: neck.x + 12, y: neck.y + 8 };
    var shB = { x: neck.x - 12, y: neck.y + 8 };
    ctx.save();
    ctx.translate(vrX, vrY);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // 宽幅能量剪影
    ctx.strokeStyle = A;
    ctx.lineWidth = 21;
    ctx.beginPath(); ctx.moveTo(hip.x, hip.y); ctx.lineTo(ff.x, ff.y); ctx.moveTo(hip.x, hip.y); ctx.lineTo(fb.x, fb.y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hip.x, hip.y); ctx.lineTo(neck.x, neck.y); ctx.stroke();
    ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(shF.x, shF.y); ctx.lineTo(handsF.x, handsF.y); ctx.moveTo(shB.x, shB.y); ctx.lineTo(handsB.x, handsB.y); ctx.stroke();
    // 明亮内核线
    ctx.strokeStyle = A2;
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(hip.x, hip.y); ctx.lineTo(ff.x, ff.y); ctx.moveTo(hip.x, hip.y); ctx.lineTo(fb.x, fb.y); ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(hip.x, hip.y); ctx.lineTo(neck.x, neck.y); ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(shF.x, shF.y); ctx.lineTo(handsF.x, handsF.y); ctx.moveTo(shB.x, shB.y); ctx.lineTo(handsB.x, handsB.y); ctx.stroke();
    // 头部与胸口核心
    ctx.fillStyle = A2;
    ctx.beginPath(); ctx.arc(head.x, head.y, 8.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(neck.x + 4, neck.y + 17, 3.2, 0, TAU); ctx.fill();
    // 武器光痕
    ctx.strokeStyle = A2;
    if (cfg.weapon === 'gauntlet') {
      ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(handsF.x, handsF.y, 10, 0, TAU); ctx.stroke();
    } else {
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(handsF.x, handsF.y); ctx.lineTo(handsF.x + Math.cos(wf) * 68, handsF.y + Math.sin(wf) * 68); ctx.stroke();
      if (cfg.weapon === 'twin') {
        ctx.beginPath(); ctx.moveTo(handsB.x, handsB.y); ctx.lineTo(handsB.x + Math.cos(wb) * 58, handsB.y + Math.sin(wb) * 58); ctx.stroke();
      }
    }
    ctx.restore();
  };
})();
