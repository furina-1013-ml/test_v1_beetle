/* ==========================================================================
   《甲虫冒险》战斗美术：八类甲虫墨妖
   ========================================================================== */
(function () {
  'use strict';
  var STG = (window.STG = window.STG || {});
  var A = STG.art;
  var H = A.helpers;
  var P = H.P, L = H.L, C = H.C, G = H.G, bone = H.bone, glowDot = H.glowDot, INK = H.INK, PAPER = H.PAPER;
  var TAU = Math.PI * 2;
  var clamp = H.clamp, lerp = H.lerp, easeOut = H.easeOut;

  function pal(e) {
    var cfg = e.cfg || STG.ENEMIES[e.kind];
    var acc = cfg.accent || '#ffd978', acc2 = cfg.accent2 || '#ffffff';
    var variant = e.variant && STG.VARIANTS[e.kind] && STG.VARIANTS[e.kind][e.variant];
    if (variant) { acc = variant.accent; acc2 = variant.accent2; }
    else if (e.elite) { acc = '#ffd978'; acc2 = '#fff3c8'; }
    return { cfg: cfg, acc: acc, acc2: acc2, elite: !!e.elite, variant: e.variant || null };
  }
  function crown(ctx, x, y, s, gold) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    P(ctx, 'M -15 0 L -18 -13 L -8 -7 L -3 -19 L 3 -8 L 10 -20 L 13 -6 L 20 -12 L 15 0 Z', G(ctx, 0, -20, 0, 0, [[0, '#fff6d0'], [0.45, gold || '#ffd978'], [1, '#a87120']]), INK, 2.8, { glow: gold || '#ffd978', blur: 10 });
    C(ctx, 3, -9, 2.6, '#ff3b57', INK, 1.4, { glow: '#ff3b57', blur: 6 });
    ctx.restore();
  }
  function eyeVisor(ctx, x, y, w, h, acc, acc2, look, round) {
    // 通用单眼/视窗
    ctx.save();
    ctx.translate(x, y);
    if (round) {
      C(ctx, 0, 0, w, '#0a1018', INK, 3, {});
      C(ctx, 0, 0, w - 2.4, null, acc2, 1.4, { alpha: 0.7, glow: acc2, blur: 6 });
      C(ctx, look || 0, 0, w * 0.62, G(ctx, -w, -w, w, w, [[0, '#ffffff'], [0.35, acc2], [0.75, acc], [1, '#3a1508']]), null, 0, { glow: acc, blur: 12 });
      C(ctx, (look || 0) - w * 0.2, -w * 0.25, w * 0.18, '#ffffff', null, 0, { alpha: 0.85 });
    } else {
      P(ctx, 'M ' + (-w) + ' ' + (-h) + ' L ' + w + ' ' + (-h * 0.7) + ' L ' + (w * 1.05) + ' ' + (h * 0.7) + ' L ' + (-w * 0.9) + ' ' + h + ' Z', '#05080e', INK, 2.6, {});
      P(ctx, 'M ' + (-w + 3) + ' ' + (-h + 3) + ' L ' + (w - 4) + ' ' + (-h * 0.7 + 2) + ' L ' + (w - 6) + ' ' + (h * 0.35) + ' L ' + (-w + 6) + ' ' + (h * 0.5) + ' Z', G(ctx, -w, -h, w, h, [[0, '#ffffff'], [0.35, acc2], [0.75, acc], [1, '#4a1708']]), null, 0, { glow: acc, blur: 12 });
    }
    ctx.restore();
  }

  /* ======================================================================
     墨滴怪
     ====================================================================== */
  function drawSlime(ctx, e, t, p) {
    var acc = p.acc, acc2 = p.acc2, cfg = p.cfg;
    var pulse = e.fuse > 0 ? Math.sin(t * 22 + (e.seed || 0)) * 0.09 + 0.12 : 0;
    var sq = 1 - Math.sin(t * 4 + (e.seed || 0) * 2) * 0.05;
    if (e.state === 'windup') sq = 0.86;
    if (e.state === 'attack') sq = 1 + 0.12;
    var sc = p.scale || 1;
    var gold = p.elite ? '#ffd978' : acc;
    ctx.save();
    ctx.translate(0, -20);
    ctx.scale(sc * (1 + pulse), sc * (1 / (1 + pulse)));
    // 顶部滴液
    P(ctx, 'M -8 -57 C -6 -72 2 -82 10 -88 C 8 -74 14 -64 16 -55 Z', G(ctx, 0, -88, 0, -50, [[0, gold === acc ? '#f2ffb8' : '#fff3c8'], [0.5, gold], [1, '#16300c']]), INK, 3.4, { glow: gold, blur: 12 });
    // 主身体
    P(ctx, 'M -44 -6 C -56 -30 -38 -54 -8 -58 C 16 -62 46 -48 48 -20 C 50 2 40 16 18 20 C -6 26 -34 20 -44 -6 Z', G(ctx, -30, -60, 30, 20, [[0, p.elite ? 'rgba(64, 48, 62, .96)' : 'rgba(112, 225, 90, .95)'], [0.42, p.elite ? '#32211f' : 'rgba(40, 135, 64, .95)'], [0.78, p.elite ? '#1a1012' : 'rgba(12, 62, 40, .96)'], [1, '#06120c']]), INK, 4.6, { glow: gold, blur: 16 });
    // 内部气泡
    for (var i = 0; i < 5; i++) {
      var bx = -28 + i * 14 + Math.sin(t * 2 + i * 1.7) * 3;
      var by = -40 + Math.cos(t * 1.5 + i) * 4 + (i % 2) * 12;
      C(ctx, bx, by, 2.8 + (i % 3), null, 'rgba(220, 255, 200, .35)', 1.4, {});
    }
    // 高光
    L(ctx, 'M -40 -42 C -32 -56 -16 -62 -4 -62', 'rgba(255,255,255,.42)', 2.6, { glow: '#ffffff', blur: 6 });
    C(ctx, 34, -36, 4.4, 'rgba(255,255,255,.35)', null, 0, {});
    // 顶部夹具
    P(ctx, 'M -18 -54 C -4 -62 12 -62 22 -54 L 19 -46 C 8 -52 -6 -52 -16 -46 Z', G(ctx, -16, -60, 20, -46, [[0, '#e6ecef'], [0.45, '#6d7f8c'], [1, '#1c2832']]), INK, 2.6, { glow: gold, blur: 8 });
    C(ctx, 0, -58, 3, acc, null, 0, { glow: acc, blur: 8 });
    // 面罩
    P(ctx, 'M -34 -34 C -24 -46 16 -47 32 -38 L 34 -24 C 20 -15 -18 -14 -32 -23 Z', G(ctx, -34, -40, 34, -16, [[0, '#6d7c8a'], [0.35, '#2a3642'], [0.75, '#111920'], [1, '#060a0e']]), INK, 4, { glow: gold, blur: 12 });
    P(ctx, 'M -28 -31 C -18 -40 12 -41 28 -34 L 28 -26 C 12 -22 -16 -21 -28 -28 Z', '#03090c', INK, 2.2, {});
    // LED 光柱
    var barH = [6, 10, 14, 8, 12, 16, 9, 11, 6];
    for (var b = 0; b < barH.length; b++) {
      var bx2 = -21 + b * 5.4, bh = barH[b];
      ctx.save();
      ctx.fillStyle = G(ctx, 0, -31 - bh / 2, 0, -31 + bh / 2, [[0, '#ffffff'], [0.4, acc2], [0.8, acc], [1, '#3a5a1a']]);
      ctx.fillRect(bx2, -31 - bh / 2, 3.2, bh);
      ctx.restore();
    }
    C(ctx, 24, -30, 2.2, acc2, null, 0, { glow: acc2, blur: 6 });
    // 进气格栅
    P(ctx, 'M -25 -14 C -10 -8 8 -8 22 -14 L 19 -1 C 6 5 -10 5 -21 -1 Z', G(ctx, -22, -14, 20, 4, [[0, '#c9d4dc'], [0.4, '#5a6b78'], [1, '#111a21']]), INK, 3, { glow: gold, blur: 8 });
    for (var k = 0; k < 3; k++) {
      L(ctx, 'M ' + (-13 + k * 10) + ' -9 L ' + (-11 + k * 10) + ' 1', k === 1 ? acc2 : acc, 2, { glow: acc, blur: 6, alpha: 0.85 });
    }
    C(ctx, -30, -20, 2.4, acc, INK, 1.6, { glow: acc, blur: 6 });
    C(ctx, 30, -19, 2.4, acc, INK, 1.6, { glow: acc, blur: 6 });
    // 警示标
    P(ctx, 'M 28 -8 L 36 -18 L 44 -6 L 36 4 Z', '#0c1116', gold, 2, { glow: gold, blur: 8 });
    L(ctx, 'M 36 -12 L 36 -2', gold, 2.2, { glow: gold, blur: 6 });
    ctx.restore();
    if (p.elite) crown(ctx, 0, -102 * (1 / (1 + pulse)), 0.72, '#ffd978');
  }

  /* ======================================================================
     尖牙鬼
     ====================================================================== */
  function drawImp(ctx, e, t, p) {
    var acc = p.acc, acc2 = p.acc2;
    var wind = e.state === 'windup' ? clamp(e.stateT / 0.35, 0, 1) : e.state === 'attack' ? 1 : 0;
    var bob = Math.sin(t * 3 + (e.seed || 0)) * 2;
    var lean = e.state === 'attack' ? 6 : e.state === 'windup' ? -4 : 0;
    var gold = p.elite ? '#ffd978' : acc;
    ctx.save();
    ctx.translate(lean, bob);
    // 尾巴/围巾
    P(ctx, 'M -14 -58 C -38 -58 -48 -42 -58 -34 C -44 -34 -30 -38 -16 -46 Z', G(ctx, -14, -58, -58, -34, [[0, acc], [0.6, '#a31c64'], [1, '#3a0d2a']]), INK, 3, { glow: acc, blur: 8 });
    // 后腿
    bone(ctx, -8, -40, -18, -22, 12, 10, '#4a3d5a', 2.6, null);
    bone(ctx, -18, -22, -14, 0, 9.5, 8, G(ctx, -18, -22, -14, 0, [[0, '#6a5c7a'], [1, '#20182e']]), 2.8, acc);
    P(ctx, 'M -24 0 L -8 0 L -2 5 L -22 6 Z', '#1a1422', INK, 2.6, {});
    // 前腿
    bone(ctx, 6, -40, 18, -20, 12, 10, '#4a3d5a', 2.6, null);
    bone(ctx, 18, -20, 16, 0, 9.5, 8, G(ctx, 18, -20, 16, 0, [[0, '#6a5c7a'], [1, '#20182e']]), 2.8, acc);
    P(ctx, 'M 8 0 L 26 0 L 32 5 L 10 6 Z', '#1a1422', INK, 2.6, {});
    // 躯干
    P(ctx, 'M -18 -68 C -6 -74 10 -72 20 -64 L 22 -44 C 14 -32 -8 -32 -20 -42 Z', G(ctx, -18, -72, 20, -32, [[0, '#8b7a9c'], [0.25, '#443752'], [0.65, '#1a1222'], [1, '#09060d']]), INK, 3.6, { glow: acc, blur: 10 });
    P(ctx, 'M -12 -68 C -2 -58 10 -58 18 -66 L 20 -58 C 10 -50 -4 -52 -14 -60 Z', G(ctx, 0, -68, 0, -54, [[0, '#b0a2c0'], [0.5, '#5c4c70'], [1, '#1c1428']]), INK, 2.4, {});
    L(ctx, 'M -1 -56 L 4 -48', acc, 1.8, { glow: acc, blur: 6 });
    C(ctx, 3, -49, 3, acc, INK, 1.6, { glow: acc, blur: 8 });
    // 举棒的手臂
    var cy = -62, cx = -6;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.85 + wind * 0.9);
    bone(ctx, 0, 0, -18, -22, 10, 8, '#443752', 2.4, null);
    bone(ctx, -18, -22, -28, -42, 8.5, 7, '#6a5c7a', 2.6, acc);
    // 骨棒
    ctx.save();
    ctx.translate(-28, -42);
    ctx.rotate(-0.55);
    bone(ctx, 0, 0, 0, -58, 9, 7, '#f1e3cc', 2.6, null);
    P(ctx, 'M -8 -58 C -8 -72 0 -80 10 -78 C 20 -76 22 -64 16 -56 C 10 -48 -2 -48 -8 -58 Z', G(ctx, 0, -80, 10, -50, [[0, '#fff8ea'], [0.6, '#d8cbb6'], [1, '#928574']]), INK, 3, {});
    P(ctx, 'M -7 -38 L 9 -38 L 9 -32 L -7 -32 Z', acc2, INK, 2, { glow: acc2, blur: 6 });
    if (p.elite) P(ctx, 'M -7 -50 L 9 -50 L 9 -44 L -7 -44 Z', '#ffd978', INK, 2, { glow: '#ffd978', blur: 6 });
    ctx.restore();
    ctx.restore();
    // 前臂/爪
    bone(ctx, 10, -62, 26, -46, 9, 7, '#443752', 2.4, null);
    P(ctx, 'M 22 -48 L 34 -34 L 30 -28 L 24 -36 Z', '#f1e3cc', INK, 2.4, {});
    // 大头
    ctx.save();
    ctx.translate(8, -88 + Math.sin(t * 2.2) * 1.2);
    ctx.rotate(-0.04 + wind * 0.05);
    // 角
    P(ctx, 'M -22 -22 C -28 -38 -24 -52 -14 -64 C -18 -48 -12 -36 -6 -26 Z', G(ctx, -24, -60, -8, -24, [[0, '#fffaf0'], [0.6, '#d4c6b0'], [1, '#8e7c68']]), INK, 3.2, { glow: gold, blur: 8 });
    if (p.elite) {
      P(ctx, 'M 16 -24 C 26 -38 34 -44 44 -50 C 36 -38 32 -28 30 -18 Z', G(ctx, 34, -48, 24, -20, [[0, '#fffaf0'], [0.6, '#d4c6b0'], [1, '#8e7c68']]), INK, 3.2, {});
      C(ctx, 28, -28, 3.2, '#ffd978', INK, 1.6, { glow: '#ffd978', blur: 8 });
    }
    // 耳
    P(ctx, 'M -26 -12 L -46 -24 L -36 0 Z', '#3c2e50', INK, 3, {});
    P(ctx, 'M -28 -18 L -40 -24 L -34 -10 Z', 'rgba(255,140,200,.28)', null, 0, {});
    // 头壳
    P(ctx, 'M -34 -8 C -38 -28 -22 -42 2 -44 C 28 -46 46 -32 46 -12 C 46 6 34 18 16 20 C -6 22 -28 14 -34 -8 Z', G(ctx, -34, -44, 38, 20, [[0, '#9b86b4'], [0.25, '#5c3c7a'], [0.58, '#2c1a45'], [0.84, '#140b22'], [1, '#07040d']]), INK, 4, { glow: acc, blur: 12 });
    // 机械眼罩
    P(ctx, 'M -32 -12 C -18 -18 24 -22 42 -12 L 40 6 C 24 0 -8 0 -30 8 Z', G(ctx, -30, -16, 40, 8, [[0, '#8f86a0'], [0.35, '#3e3552'], [0.75, '#171225'], [1, '#08060f']]), INK, 3.2, { glow: gold, blur: 10 });
    eyeVisor(ctx, -14, -6, 11, 9, acc, acc2, 2, true);
    // 右眼传感条
    P(ctx, 'M 2 -12 C 12 -14 24 -14 34 -10 L 32 -2 C 22 -6 12 -4 4 -2 Z', G(ctx, 4, -14, 32, 0, [[0, '#ffffff'], [0.4, acc2], [0.8, acc], [1, '#5d1037']]), INK, 2.4, { glow: acc2, blur: 10 });
    // 眉甲
    L(ctx, 'M -26 -18 C -8 -24 22 -26 42 -16', '#201828', 4.4, {});
    L(ctx, 'M -26 -20 C -8 -26 22 -28 42 -18', gold, 2, { glow: gold, blur: 8, alpha: 0.7 });
    // 下颚与大嘴
    P(ctx, 'M -26 8 C -12 30 28 32 44 8 L 38 16 C 24 28 -10 26 -24 14 Z', G(ctx, -26, 8, 44, 30, [[0, '#6a4d84'], [0.5, '#2c1a45'], [1, '#0c0716']]), INK, 2.8, {});
    P(ctx, 'M -20 12 C -4 26 26 28 40 12 C 36 24 20 30 4 28 C -8 26 -18 20 -20 12 Z', '#0a050f', INK, 2.4, {});
    // 牙
    [[-8, 17, 3], [4, 19, 3.4], [16, 20, 3], [27, 17, 2.8]].forEach(function (d) {
      P(ctx, 'M ' + (d[0] - 3) + ' ' + d[1] + ' L ' + d[0] + ' ' + (d[1] + d[2] * 2.4) + ' L ' + (d[0] + 3) + ' ' + d[1] + ' Z', '#fff4de', INK, 1.8, {});
    });
    if (p.elite) P(ctx, 'M 18 10 L 26 2 L 34 12 Z', '#fff4de', INK, 2.2, { glow: '#fff4de', blur: 6 });
    // 额头警示条
    P(ctx, 'M -16 -32 L 4 -36 L 6 -28 L -14 -24 Z', G(ctx, -16, -36, 6, -24, [[0, '#ffe6a6'], [0.5, gold], [1, '#8a5a1c']]), INK, 2, { glow: gold, blur: 6 });
    ctx.restore();
    C(ctx, 30, -48, 3, acc, INK, 1.6, { glow: acc, blur: 8 });
    ctx.restore();
    if (p.elite) crown(ctx, 8, -132, 0.72, '#ffd978');
  }

  /* ======================================================================
     影狼
     ====================================================================== */
  function drawWolf(ctx, e, t, p) {
    var acc = p.acc, acc2 = p.acc2;
    var gold = p.elite ? '#ffd978' : acc;
    var wind = e.state === 'windup' ? clamp(e.stateT / 0.4, 0, 1) : 0;
    var dash = e.state === 'attack' ? 1 : 0;
    var runSpeed = e.state === 'chase' ? 1 : 0;
    var ph = t * 14;
    var bob = Math.sin(t * 3 + (e.seed || 0)) * 1.6;
    ctx.save();
    ctx.translate(0, bob - 21 + wind * 3 - dash * 2);
    // 尾/推进舱
    P(ctx, 'M -54 -30 C -72 -46 -88 -48 -104 -42 L -94 -30 C -82 -36 -68 -30 -58 -16 Z', G(ctx, -54, -40, -100, -28, [[0, '#1b2f55'], [0.55, '#2c4b7c'], [1, acc]]), INK, 3.4, { glow: acc, blur: 12 });
    C(ctx, -90, -37, 4.4, acc, INK, 1.8, { glow: acc, blur: 10 });
    // 远侧腿
    var leg = function (x, y, ph2, far) {
      var sw = Math.sin(ph + ph2) * (runSpeed ? 9 : 0) + dash * (ph2 > 0 ? 8 : -8);
      bone(ctx, x, y, x + sw * 0.4, y + 18, 10, 8, far ? '#1a2c4a' : '#254068', 2.6, null);
      bone(ctx, x + sw * 0.4, y + 18, x + sw, y + 38, 8, 7, far ? '#13223b' : '#1b3357', 2.6, null);
      C(ctx, x + sw, y + 38, 6, far ? '#0c172b' : '#13233d', INK, 2.4, {});
    };
    leg(-30, -22, 1.8, true);
    leg(34, -20, 0.5, true);
    // 身体
    P(ctx, 'M -56 -36 C -50 -62 -16 -72 18 -70 C 50 -68 72 -52 80 -28 C 84 -8 70 6 48 10 C 16 16 -22 14 -46 4 C -60 -4 -62 -20 -56 -36 Z', G(ctx, -30, -72, 30, 12, [[0, p.variant === 'void' ? '#5a4a9e' : '#31507e'], [0.3, p.variant === 'void' ? '#2d2468' : '#1e3358'], [0.68, '#101e36'], [1, '#060d1c']]), INK, 4.2, { glow: acc, blur: 14 });
    // 背部推进舱与刃翼
    P(ctx, 'M -34 -54 C -20 -80 16 -88 44 -78 C 34 -66 20 -58 6 -54 Z', G(ctx, 0, -88, 10, -54, [[0, gold === acc ? '#eaf7ff' : '#fff7e4'], [0.4, p.elite ? '#d8c295' : '#7e9fbb'], [0.75, '#2a425f'], [1, '#0b1728']]), INK, 3.4, { glow: acc, blur: 10 });
    for (var i = 0; i < 4; i++) {
      var ang = -2.75 + i * 0.32;
      ctx.save();
      ctx.translate(-22 + i * 16, -66 - Math.sin(i) * 4);
      ctx.rotate(ang);
      P(ctx, 'M 0 -8 L 46 -6 L 66 0 L 44 7 L 0 8 Z', G(ctx, 0, -8, 60, 8, [[0, p.elite ? '#fff9e8' : '#e9f7ff'], [0.45, p.elite ? '#c9b17e' : '#7c9fbe'], [0.78, '#3a5572'], [1, '#0e1c2d']]), INK, 2.6, { glow: acc, blur: 8 });
      L(ctx, 'M 8 0 L 56 0', i % 2 ? acc2 : acc, 1.6, { alpha: 0.7, glow: acc, blur: 6 });
      ctx.restore();
    }
    // 近侧腿
    leg(-22, -18, 0.2, false);
    leg(44, -20, 1.4, false);
    // 头部
    ctx.save();
    ctx.translate(52, -48 - wind * 2);
    ctx.rotate(-0.1 - wind * 0.12 + dash * 0.12);
    // 耳甲
    P(ctx, 'M -18 -8 L -34 -34 L -8 -26 Z', G(ctx, -22, -30, -14, -8, [[0, p.elite ? '#fff9e8' : '#bcd8ec'], [0.6, '#456383'], [1, '#0f1d31']]), INK, 3.2, { glow: acc, blur: 8 });
    P(ctx, 'M -2 -12 L 0 -38 L 16 -16 Z', G(ctx, 0, -36, 8, -12, [[0, p.elite ? '#fff9e8' : '#bcd8ec'], [0.6, '#456383'], [1, '#0f1d31']]), INK, 3.2, { glow: acc, blur: 8 });
    // 头盔
    P(ctx, 'M -24 -12 C -32 -30 -16 -42 4 -42 C 24 -42 40 -30 48 -10 L 60 4 L 50 12 C 34 20 8 22 -10 16 C -22 12 -28 2 -24 -12 Z', G(ctx, -20, -42, 30, 18, [[0, p.variant === 'void' ? '#6d5ab0' : '#4c6f94'], [0.35, p.variant === 'void' ? '#352b75' : '#2b4668'], [0.7, '#14243a'], [1, '#070f1b']]), INK, 3.8, { glow: acc, blur: 12 });
    // 面罩 + 光带
    P(ctx, 'M -22 -10 C -8 -18 26 -18 46 -8 L 44 4 C 26 -2 4 0 -18 6 Z', '#050a12', INK, 2.6, {});
    P(ctx, 'M -16 -8 C -2 -14 24 -14 40 -7 L 38 0 C 22 -5 0 -4 -14 2 Z', G(ctx, -16, -14, 40, 2, [[0, '#ffffff'], [0.32, acc2], [0.7, acc], [1, '#0f4360']]), null, 0, { glow: acc, blur: 14 });
    C(ctx, 44, -6, 3, acc2, null, 0, { glow: acc2, blur: 8 });
    // 吻部与牙
    P(ctx, 'M 34 0 L 62 6 L 68 16 L 54 22 L 32 18 Z', G(ctx, 34, 0, 66, 22, [[0, p.elite ? '#fff9e8' : '#c9dcec'], [0.5, '#7a94ad'], [0.85, '#314a63'], [1, '#0f1e2f']]), INK, 3, { glow: acc, blur: 8 });
    P(ctx, 'M 40 18 L 66 16 L 60 25 L 44 26 Z', '#0a1420', INK, 2.4, {});
    [[48, 20, 4], [56, 20, 4], [63, 17, 3.4]].forEach(function (d) { P(ctx, 'M ' + (d[0] - 2.4) + ' ' + d[1] + ' L ' + d[0] + ' ' + (d[1] + 6) + ' L ' + (d[0] + 2.4) + ' ' + d[1] + ' Z', '#f6eedb', INK, 1.6, {}); });
    C(ctx, 61, 11, 3.4, '#07101a', INK, 1.6, { glow: acc2, blur: 6 });
    // 颈甲
    P(ctx, 'M -26 8 C -14 20 12 22 30 16 L 26 26 C 10 32 -16 28 -30 18 Z', G(ctx, -26, 8, 24, 28, [[0, p.elite ? '#fff9e8' : '#d3e3f0'], [0.45, '#6c8198'], [1, '#1b2a3c']]), INK, 2.8, {});
    ctx.restore();
    // 扑击拖影
    if (dash) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.25;
    ctx.strokeStyle = acc; ctx.lineWidth = 2;
      for (var k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-60 - k * 14, -60 + k * 14); ctx.lineTo(-150 - k * 14, -46 + k * 14); ctx.stroke(); }
      ctx.restore();
    }
    ctx.restore();
    if (p.elite) crown(ctx, 60, -92 - wind * 2, 0.6, '#ffd978');
  }

  /* ======================================================================
     盾卫
     ====================================================================== */
  function drawGuard(ctx, e, t, p) {
    var acc = p.acc, acc2 = p.acc2;
    var gold = p.elite ? '#ffd978' : acc2;
    var broken = (e.guardBroken || 0) > 0;
    var wind = e.state === 'windup' ? clamp(e.stateT / 0.45, 0, 1) : e.state === 'attack' ? 1 : 0;
    var bob = Math.sin(t * 2.2 + (e.seed || 0)) * 1.6;
    ctx.save();
    ctx.translate(0, bob);
    // 长矛（背后）
    ctx.save();
    ctx.translate(-36, -64);
    ctx.rotate(-0.18);
    bone(ctx, -30, 42, 34, -82, 5, 4.6, G(ctx, -30, 42, 34, -82, [[0, '#253243'], [0.4, '#60758a'], [1, '#273746']]), 2.4, null);
    P(ctx, 'M 34 -82 L 44 -114 L 52 -82 L 43 -72 Z', G(ctx, 34, -114, 52, -72, [[0, '#f6fbff'], [0.45, '#9fb6c9'], [0.8, '#334a60'], [1, '#0f1d2c']]), INK, 2.8, { glow: acc, blur: 10 });
    C(ctx, 43, -74, 3, gold, INK, 1.6, { glow: gold, blur: 6 });
    ctx.restore();
    // 后腿
    bone(ctx, -9, -64, -16, -34, 14, 12, '#4a5c6d', 2.8, null);
    bone(ctx, -16, -34, -14, -5, 12, 10, G(ctx, -16, -34, -14, -5, [[0, '#6a7e90'], [0.5, '#2c3c4c'], [1, '#0b141e']]), 3, acc);
    P(ctx, 'M -27 0 L -2 -2 L 8 6 L -25 7 Z', '#1c2835', INK, 2.8, {});
    // 前腿
    bone(ctx, 9, -62, 20, -32, 14, 12, '#5a6d7d', 2.8, null);
    bone(ctx, 20, -32, 17, -5, 12, 10, G(ctx, 20, -32, 17, -5, [[0, '#7d92a4'], [0.5, '#34475a'], [1, '#0d1823']]), 3, acc);
    P(ctx, 'M 6 0 L 30 -2 L 39 6 L 7 7 Z', '#1c2835', INK, 2.8, {});
    // 躯干重甲
    P(ctx, 'M -28 -110 C -12 -120 14 -118 28 -106 L 30 -70 C 20 -56 -16 -54 -30 -68 Z', G(ctx, -28, -120, 28, -54, [[0, '#c5d3dd'], [0.25, '#758a9b'], [0.52, '#344658'], [0.78, '#182431'], [1, '#080f17']]), INK, 4, { glow: acc, blur: 14 });
    P(ctx, 'M -16 -108 C -4 -100 10 -100 22 -108 L 22 -96 C 10 -90 -6 -92 -18 -100 Z', G(ctx, 0, -108, 0, -92, [[0, '#eaf3f8'], [0.45, '#93a8b8'], [1, '#2c3e50']]), INK, 2.4, {});
    // 胸口翡翠核心
    C(ctx, 0, -82, 10, '#0b1118', INK, 2.8, {});
    C(ctx, 0, -82, 7, G(ctx, -7, -89, 7, -75, [[0, '#ffffff'], [0.35, acc2], [0.75, acc], [1, '#0c4d44']]), null, 0, { glow: acc, blur: 14 });
    C(ctx, 0, -82, 2.6, '#ffffff', null, 0, {});
    // 腰带与罩袍
    P(ctx, 'M -28 -64 L 28 -66 L 32 -54 L 26 -28 L 14 -40 L 6 -18 L -4 -38 L -14 -14 L -22 -38 L -30 -26 Z', G(ctx, -28, -64, 28, -20, [[0, '#1e5d58'], [0.5, '#0f3838'], [1, '#061a1d']]), INK, 3.2, {});
    P(ctx, 'M -28 -66 L 28 -68 L 28 -58 L -28 -56 Z', G(ctx, 0, -68, 0, -56, [[0, '#9c7a3a'], [0.5, acc2], [1, '#3a2a12']]), INK, 2.4, { glow: gold, blur: 8 });
    // 肩甲
    P(ctx, 'M -34 -108 C -42 -118 -30 -132 -16 -130 L -2 -118 L -8 -102 L -26 -96 Z', G(ctx, -34, -130, -6, -98, [[0, '#dbe8f0'], [0.35, '#8098a9'], [0.7, '#2e4354'], [1, '#0b1620']]), INK, 3.2, { glow: acc, blur: 10 });
    P(ctx, 'M 8 -122 C 20 -134 38 -128 42 -114 L 34 -98 L 12 -102 Z', G(ctx, 8, -132, 40, -100, [[0, '#dfeaf1'], [0.35, '#8198a8'], [0.7, '#2d4252'], [1, '#0b1620']]), INK, 3.2, { glow: acc, blur: 10 });
    C(ctx, 22, -112, 3, gold, INK, 1.6, { glow: gold, blur: 6 });
    // 头盔
    ctx.save();
    ctx.translate(2, -138);
    // 角/冠
    if (p.elite) {
      P(ctx, 'M -15 -14 C -22 -26 -28 -32 -38 -36 C -28 -28 -24 -20 -22 -8 Z', '#fff4df', INK, 2.8, { glow: '#fff4df', blur: 8 });
      P(ctx, 'M 15 -14 C 22 -26 28 -32 38 -36 C 28 -28 24 -20 22 -8 Z', '#fff4df', INK, 2.8, { glow: '#fff4df', blur: 8 });
    }
    P(ctx, 'M -22 -10 C -26 -30 -12 -42 2 -42 C 18 -42 30 -28 28 -8 L 26 10 C 18 20 -12 22 -22 12 Z', G(ctx, -22, -42, 26, 20, [[0, '#d6e2ea'], [0.25, '#8da2b3'], [0.55, '#3d5163'], [0.8, '#1a2836'], [1, '#070d14']]), INK, 3.8, { glow: acc, blur: 12 });
    // 横向视窗
    P(ctx, 'M -20 -10 C -6 -18 12 -18 26 -10 L 24 2 C 10 -4 -8 -4 -18 2 Z', '#04090f', INK, 2.6, {});
    P(ctx, 'M -15 -8 C -2 -14 10 -14 22 -8 L 20 -1 C 8 -6 -6 -6 -14 0 Z', G(ctx, -15, -14, 22, 2, [[0, '#ffffff'], [0.35, acc2], [0.72, acc], [1, '#0c4a4a']]), null, 0, { glow: acc, blur: 16 });
    // 面甲格栅
    P(ctx, 'M -12 4 C -2 8 8 8 16 2 L 14 14 C 6 20 -6 20 -12 14 Z', G(ctx, -12, 2, 16, 20, [[0, '#a9bac7'], [0.5, '#556a7c'], [1, '#16242f']]), INK, 2.4, {});
    L(ctx, 'M -6 8 L -5 16 M 1 8 L 2 17 M 8 6 L 8 15', acc, 1.6, { glow: acc, blur: 5, alpha: 0.75 });
    if (p.elite) crown(ctx, 2, -42, 0.5, '#ffd978');
    ctx.restore();
    // 巨盾（最前层）
    var shieldTilt = broken ? 0.35 : -0.05 + wind * 0.12;
    ctx.save();
    ctx.translate(44, -78);
    ctx.rotate(shieldTilt);
    if (!broken) {
      P(ctx, 'M -10 -56 L 22 -66 L 50 -54 C 56 -14 48 30 30 58 L 12 76 L -8 58 C -28 30 -34 -14 -28 -48 Z', G(ctx, 0, -66, 20, 76, [[0, '#d8e4ed'], [0.22, '#8097a8'], [0.5, '#3a4f62'], [0.65, '#e0a650'], [0.82, '#8a5a22'], [1, '#2a160d']]), INK, 4, { glow: acc, blur: 16 });
      P(ctx, 'M -4 -48 L 22 -56 L 44 -46 C 48 -12 42 26 28 50 L 12 66 L -2 50 C -20 26 -24 -10 -20 -42 Z', G(ctx, 0, -56, 20, 66, [[0, '#c7d5df'], [0.3, '#6e8597'], [0.62, '#263b4d'], [1, '#0b1622']]), INK, 2.8, {});
      // 发生器徽记
      C(ctx, 12, -4, 24, '#0b1520', INK, 2.8, { glow: acc, blur: 12 });
      C(ctx, 12, -4, 24, null, gold, 2.6, { alpha: 0.7 });
      C(ctx, 12, -4, 17, null, 'rgba(230,245,255,.2)', 1.6, {});
      // 眼形徽记
      P(ctx, 'M -6 -4 C 4 -16 22 -16 30 -6 C 22 4 4 6 -6 -4 Z', G(ctx, 0, -12, 24, 6, [[0, '#2a3c50'], [0.5, '#0b1420'], [1, '#273a4e']]), INK, 2.4, {});
      P(ctx, 'M -1 -4 C 6 -11 20 -11 26 -5 C 19 2 7 2 -1 -4 Z', acc, null, 0, { glow: acc, blur: 14 });
      P(ctx, 'M 10 -10 C 15 -6 15 0 10 4 C 6 0 6 -6 10 -10 Z', '#0b1520', null, 0, {});
      C(ctx, 8, -7, 2, '#ffffff', null, 0, { glow: '#ffffff', blur: 4 });
      // 能量导管
      L(ctx, 'M 12 -32 L 12 -26 M 12 20 L 12 30 M -2 12 L 4 20 M 26 12 L 22 20', acc, 2, { glow: acc, blur: 6, alpha: 0.85 });
      P(ctx, 'M 32 -44 L 42 -40 L 40 -20 L 32 -22 Z', '#0b1218', gold, 2, { glow: gold, blur: 6 });
      P(ctx, 'M 32 28 L 42 22 L 44 36 L 34 44 Z', '#0b1218', gold, 2, { glow: gold, blur: 6 });
      // 铆钉
      [[-8, -44], [36, -44], [42, 12], [22, 58], [-10, 40], [-20, 0]].forEach(function (q) { C(ctx, q[0], q[1], 3, gold, INK, 1.6, { glow: gold, blur: 4 }); });
      // 底部警示条
      for (var k = 0; k < 4; k++) P(ctx, 'M ' + (6 + k * 8) + ' 64 L ' + (13 + k * 8) + ' 56 L ' + (17 + k * 8) + ' 58 L ' + (10 + k * 8) + ' 66 Z', acc2, null, 0, { alpha: 0.7 });
    } else {
      // 破防后盾牌下垂
      P(ctx, 'M -4 -48 L 28 -58 L 52 -42 L 40 20 L 10 62 L -20 24 Z', G(ctx, 0, -58, 20, 62, [[0, '#8197a8'], [0.45, '#3a4f62'], [1, '#0b1622']]), INK, 4, { glow: acc, blur: 10 });
      L(ctx, 'M 6 4 L 22 -12 L 28 6 L 16 24 Z', acc, 2, { glow: acc, blur: 10, alpha: 0.6 });
      C(ctx, 12, -4, 12, '#0b1520', INK, 2.4, {});
      C(ctx, 12, -4, 5, '#33485a', null, 0, {});
    }
    ctx.restore();
    // 前臂持盾
    bone(ctx, 22, -94, 40, -88, 9, 8, '#8ea3b2', 2.6, null);
    C(ctx, 42, -86, 7, '#c7d5df', INK, 2.8, {});
    ctx.restore();
  }

  /* ======================================================================
     骸弓手
     ====================================================================== */
  function drawArcher(ctx, e, t, p) {
    var acc = p.acc, acc2 = p.acc2;
    var gold = p.elite ? '#ffd978' : acc2;
    var wind = e.state === 'windup' ? clamp(e.stateT / 0.55, 0, 1) : e.state === 'attack' ? 1 : 0;
    var bob = Math.sin(t * 2.4 + (e.seed || 0)) * 1.8;
    ctx.save();
    ctx.translate(0, bob);
    // 披风
    P(ctx, 'M -16 -104 C -36 -94 -48 -66 -54 -30 C -44 -42 -30 -48 -22 -36 C -30 -62 -20 -84 -8 -96 Z', G(ctx, -16, -104, -52, -34, [[0, '#1f5360'], [0.55, '#113542'], [1, '#071721']]), INK, 3.4, { glow: acc, blur: 10 });
    // 腿骨
    bone(ctx, -10, -58, -16, -28, 7, 6, '#e8dcc7', 2.4, null);
    bone(ctx, -16, -28, -14, -2, 6, 5.2, G(ctx, -16, -28, -14, -2, [[0, '#f4ead8'], [0.5, '#c5b79f'], [1, '#8d7d68']]), 2.6, acc);
    bone(ctx, 8, -58, 18, -28, 7, 6, '#e8dcc7', 2.4, null);
    bone(ctx, 18, -28, 16, -2, 6, 5.2, G(ctx, 18, -28, 16, -2, [[0, '#f4ead8'], [0.5, '#c5b79f'], [1, '#8d7d68']]), 2.6, acc);
    P(ctx, 'M -26 0 L -4 -2 L 2 5 L -24 7 Z', '#c9bba5', INK, 2.4, {});
    P(ctx, 'M 6 0 L 28 -2 L 35 5 L 7 7 Z', '#c9bba5', INK, 2.4, {});
    // 脊柱与肋骨
    bone(ctx, 2, -58, 0, -108, 7, 8, G(ctx, 0, -108, 2, -58, [[0, '#f6ecda'], [0.6, '#d0c1a8'], [1, '#8f7f69']]), 2.4, null);
    for (var r = 0; r < 4; r++) {
      var yy = -76 - r * 10;
      P(ctx, 'M 0 ' + yy + ' C 14 ' + (yy - 4) + ' 24 ' + (yy + 2) + ' 28 ' + (yy + 9) + ' C 16 ' + (yy + 5) + ' 8 ' + (yy + 6) + ' 1 ' + (yy + 8) + ' Z', '#e8dcc7', INK, 2, {});
      P(ctx, 'M 0 ' + (yy + 2) + ' C -10 ' + (yy - 1) + ' -18 ' + (yy + 4) + ' -21 ' + (yy + 10) + ' C -12 ' + (yy + 7) + ' -5 ' + (yy + 8) + ' 0 ' + (yy + 9) + ' Z', '#cdbfa8', INK, 2, {});
    }
    // 骨盆
    P(ctx, 'M -14 -62 C -4 -68 10 -68 18 -60 L 14 -48 L -2 -44 L -14 -50 Z', G(ctx, -14, -68, 18, -44, [[0, '#f4ead8'], [0.6, '#cdbfa8'], [1, '#8b7b66']]), INK, 2.6, {});
    // 胸口动力核心
    P(ctx, 'M -6 -100 C 6 -106 20 -102 26 -92 L 26 -76 C 18 -66 4 -64 -6 -72 Z', G(ctx, -6, -104, 26, -66, [[0, '#c8ffd9'], [0.3, '#5fbf99'], [0.62, '#1e5149'], [1, '#081b18']]), INK, 2.8, { glow: acc, blur: 12 });
    C(ctx, 10, -86, 7.4, '#061210', INK, 2.2, {});
    C(ctx, 10, -86, 5.4, G(ctx, 4, -92, 16, -80, [[0, '#ffffff'], [0.35, acc2], [0.75, acc], [1, '#0d5a51']]), null, 0, { glow: acc, blur: 12 });
    C(ctx, 10, -86, 1.8, '#ffffff', null, 0, {});
    // 肩甲
    P(ctx, 'M -20 -108 C -12 -118 4 -118 10 -108 L 6 -96 L -16 -96 Z', G(ctx, -20, -116, 8, -96, [[0, '#e3eef7'], [0.4, '#6d8598'], [1, '#1a2a38']]), INK, 3, { glow: acc, blur: 8 });
    // 骷髅头 + 兜帽
    ctx.save();
    ctx.translate(6, -126);
    P(ctx, 'M -20 -8 C -28 -26 -18 -40 -2 -42 C 16 -44 32 -34 34 -16 C 36 -4 28 8 18 12 L 10 22 L -6 20 L -12 10 C -16 4 -18 -2 -20 -8 Z', G(ctx, -20, -42, 28, 22, [[0, '#f6ecda'], [0.45, '#e2d5c0'], [0.78, '#b5a48b'], [1, '#7c6c59']]), INK, 3.4, { glow: 'rgba(255,244,220,.2)', blur: 8 });
    P(ctx, 'M -18 -24 C -28 -42 -18 -50 2 -48 C 20 -46 34 -34 34 -22 C 22 -32 2 -32 -18 -24 Z', G(ctx, -18, -48, 30, -22, [[0, '#224f5c'], [0.5, '#11323f'], [1, '#07151e']]), INK, 3.2, { glow: acc, blur: 8 });
    // 机械眼罩
    P(ctx, 'M -16 -20 C -4 -26 16 -26 28 -20 L 26 -8 C 14 -12 -2 -12 -14 -8 Z', '#050b0b', INK, 2.6, {});
    C(ctx, 8, -16, 8.6, '#0b1512', INK, 2.4, {});
    C(ctx, 8, -16, 6.4, G(ctx, 2, -22, 14, -10, [[0, '#ffffff'], [0.35, acc2], [0.75, acc], [1, '#0d4d3f']]), null, 0, { glow: acc, blur: 14 });
    C(ctx, 8, -16, 2.2, '#ffffff', null, 0, {});
    C(ctx, -9, -15, 3.8, '#0b1512', INK, 2, {});
    C(ctx, -9, -15, 2, acc, null, 0, { glow: acc, blur: 8 });
    L(ctx, 'M -14 -21 C -2 -27 14 -27 26 -21', gold, 1.8, { glow: gold, blur: 6, alpha: 0.8 });
    // 下颌
    P(ctx, 'M -12 8 C -2 14 12 14 20 6 L 18 18 C 10 24 -4 24 -12 16 Z', G(ctx, -12, 8, 20, 24, [[0, '#fff6e8'], [0.6, '#d4c2a9'], [1, '#988670']]), INK, 2.4, {});
    L(ctx, 'M -5 12 L -5 19 M 2 13 L 2 21 M 9 12 L 9 19', 'rgba(64,48,36,.6)', 1.6, {});
    // 兜帽前檐
    P(ctx, 'M -22 -22 C -14 -38 4 -46 22 -42 C 34 -38 40 -28 40 -16 C 30 -28 10 -30 -8 -24 C -14 -22 -18 -20 -22 -16 Z', G(ctx, -22, -44, 38, -16, [[0, '#255b68'], [0.45, '#133744'], [1, '#07151e']]), INK, 2.8, { glow: acc, blur: 8 });
    // 天线
    bone(ctx, 22, -40, 38, -64, 3, 2.4, '#8ba7a0', 2, null);
    C(ctx, 39, -66, 3.4, acc, INK, 1.8, { glow: acc, blur: 8 });
    ctx.restore();
    if (p.elite) crown(ctx, 6, -170, 0.52, '#ffd978');
    // 持弓手臂 + 弓
    bone(ctx, 12, -100, 28, -86, 8, 7, '#e8dcc7', 2.4, null);
    C(ctx, 30, -84, 5.4, '#f4ead8', INK, 2.4, {});
    ctx.save();
    ctx.translate(34, -78);
    ctx.rotate(-0.06);
    // 骨弓
    P(ctx, 'M 0 -60 C 14 -40 18 -18 8 0 C 18 18 14 40 0 60', null, INK, 7, {});
    P(ctx, 'M 0 -60 C 14 -40 18 -18 8 0 C 18 18 14 40 0 60', null, G(ctx, 0, -60, 14, 60, [[0, '#f4ffe9'], [0.35, p.elite ? '#e8c679' : '#c5e8d5'], [0.7, p.elite ? '#9c6f2c' : '#6e9e91'], [1, '#d9f5e8']]), 4, { glow: acc, blur: 10 });
    // 凸轮
    [[8, -58], [8, 58]].forEach(function (q) {
      C(ctx, q[0], q[1], 8, '#0b1a17', INK, 2.4, {});
      C(ctx, q[0], q[1], 5, p.elite ? '#ffd978' : '#b8e8d8', INK, 1.6, {});
      C(ctx, q[0], q[1], 2, acc, null, 0, { glow: acc, blur: 8 });
    });
    // 弦与箭
    var nock = -8 - wind * 16;
    L(ctx, 'M 8 -58 L ' + nock + ' 0 L 8 58', 'rgba(4,12,12,.8)', 2.6, {});
    L(ctx, 'M 8 -58 L ' + nock + ' 0 L 8 58', acc, 1.4, { glow: acc, blur: 6, alpha: 0.85 });
    L(ctx, 'M ' + nock + ' 0 L 76 0', INK, 5, {});
    L(ctx, 'M ' + nock + ' 0 L 76 0', acc2, 2.2, { glow: acc, blur: 10 });
    P(ctx, 'M 72 -7 L 92 0 L 72 7 L 78 0 Z', acc, INK, 2.4, { glow: acc, blur: 12 });
    // 瞄准线
    if (wind > 0.25) {
      ctx.save();
      ctx.globalAlpha = 0.25 + 0.4 * wind;
    ctx.strokeStyle = acc; ctx.lineWidth = 1.4; ctx.setLineDash([7, 9]);
      ctx.beginPath(); ctx.moveTo(88, 0); ctx.lineTo(380, 0); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    // 拉弦手
    bone(ctx, 8, -102, 16, -96, 8, 7, '#cdbfa8', 2.4, null);
    C(ctx, nock + 35, -80, 4.6, '#f4ead8', INK, 2.4, {});
    ctx.restore();
  }

  /* ======================================================================
     重甲怪
     ====================================================================== */
  function drawBrute(ctx, e, t, p) {
    var acc = p.acc, acc2 = p.acc2;
    var gold = p.elite ? '#ffd978' : '#ffe6a6';
    var wind = e.state === 'windup' ? clamp(e.stateT / 0.75, 0, 1) : 0;
    var slam = e.state === 'attack' ? clamp(e.stateT / 0.35, 0, 1) : 0;
    var bob = Math.sin(t * 1.9 + (e.seed || 0)) * 2;
    ctx.save();
    ctx.translate(0, bob);
    // 后排气管
    [[-30, -128, -0.16], [26, -132, 0.16]].forEach(function (s) {
      ctx.save(); ctx.translate(s[0], s[1]); ctx.rotate(s[2]);
      P(ctx, 'M -9 -30 L 9 -30 L 11 4 L -11 4 Z', G(ctx, 0, -30, 0, 4, [[0, '#b9c2c8'], [0.35, '#5f6467'], [1, '#1a1716']]), INK, 3, {});
      P(ctx, 'M -12 -34 L 12 -34 L 12 -24 L -12 -24 Z', acc2, INK, 2.4, { glow: acc, blur: 8 });
      ctx.restore();
    });
    // 左臂+锤（后侧）
    ctx.save();
    ctx.translate(-44, -98);
    var armRot = -0.25 - wind * 1.5 + slam * 1.65;
    ctx.rotate(armRot);
    bone(ctx, 0, 0, -6, 34, 24, 20, G(ctx, 0, 0, -6, 34, [[0, '#6b6360'], [0.5, '#37302d'], [1, '#161211']]), 3.6, null);
    C(ctx, -6, 38, 16, G(ctx, -22, 22, 10, 54, [[0, '#a0968f'], [0.45, '#4b423e'], [1, '#151110']]), INK, 3.4, {});
    C(ctx, -6, 38, 5, acc, null, 0, { glow: acc, blur: 10 });
    ctx.restore();
    // 双腿
    bone(ctx, -20, -56, -30, -26, 26, 22, '#4a4643', 3.4, null);
    bone(ctx, -30, -26, -28, 0, 22, 18, G(ctx, -30, -26, -28, 0, [[0, '#7d7772'], [0.5, '#393531'], [1, '#100d0c']]), 3.6, acc);
    P(ctx, 'M -48 0 L -8 -2 L 2 8 L -50 9 Z', G(ctx, -48, 0, 0, 9, [[0, '#6a625e'], [1, '#141111']]), INK, 3.2, {});
    bone(ctx, 22, -56, 34, -26, 26, 22, '#4a4643', 3.4, null);
    bone(ctx, 34, -26, 32, 0, 22, 18, G(ctx, 34, -26, 32, 0, [[0, '#8a827d'], [0.5, '#403b37'], [1, '#100d0c']]), 3.6, acc);
    P(ctx, 'M 12 0 L 52 -2 L 62 8 L 12 9 Z', G(ctx, 12, 0, 62, 9, [[0, '#6a625e'], [1, '#141111']]), INK, 3.2, {});
    // 躯干大圆甲
    P(ctx, 'M -52 -94 C -56 -130 -32 -154 2 -154 C 38 -154 58 -128 54 -92 C 52 -56 34 -34 2 -32 C -30 -32 -50 -54 -52 -94 Z', G(ctx, -50, -154, 50, -32, [[0, '#b3a8a0'], [0.22, '#75655c'], [0.5, '#40332d'], [0.76, '#211a17'], [1, '#0c0908']]), INK, 4.6, { glow: acc, blur: 16 });
    // 腹甲弧线
    L(ctx, 'M -46 -80 C -24 -62 26 -62 50 -80', 'rgba(8,6,6,.6)', 4, {});
    L(ctx, 'M -44 -48 C -22 -30 26 -30 48 -50', 'rgba(8,6,6,.5)', 4, {});
    L(ctx, 'M -38 -136 C -22 -150 22 -150 40 -134', 'rgba(255,255,255,.26)', 3, {});
    // 胸口炉栅
    P(ctx, 'M -24 -112 C -10 -122 14 -122 28 -112 L 24 -64 C 12 -54 -10 -54 -22 -64 Z', G(ctx, -24, -120, 24, -54, [[0, '#1a1514'], [0.55, '#0b0908'], [1, '#050404']]), INK, 3.6, { glow: acc, blur: 12 });
    [-9, 2, 13].forEach(function (x, i) {
      P(ctx, 'M ' + (x - 4) + ' -106 L ' + (x + 4) + ' -106 L ' + (x + 4) + ' -70 L ' + (x - 4) + ' -70 Z', G(ctx, 0, -106, 0, -70, [[0, '#fff6cf'], [0.4, acc2], [0.75, acc], [1, '#8a2a0e']]), INK, 2, { glow: acc, blur: 10 });
    });
    // 警示条
    for (var k = 0; k < 4; k++) P(ctx, 'M ' + (-36 + k * 10) + ' -48 L ' + (-28 + k * 10) + ' -58 L ' + (-20 + k * 10) + ' -56 L ' + (-28 + k * 10) + ' -46 Z', '#ffd978', INK, 1.8, { alpha: 0.85 });
    // 右臂（前，握锤）
    ctx.save();
    ctx.translate(44, -108);
    var armRot2 = (0.25 + wind * 0.9 - slam * 1.25);
    ctx.rotate(armRot2);
    bone(ctx, 0, 0, 6, 32, 24, 20, G(ctx, 0, 0, 6, 32, [[0, '#8a827d'], [0.45, '#4b423e'], [1, '#171311']]), 3.6, null);
    C(ctx, 6, 36, 16, G(ctx, -10, 20, 22, 52, [[0, '#b0a69e'], [0.45, '#514843'], [1, '#161211']]), INK, 3.4, {});
    // 巨锤
    ctx.save();
    ctx.translate(8, 40);
    ctx.rotate(0.08 + wind * 0.5 - slam * 0.6);
    bone(ctx, -34, 26, 20, -44, 9, 7, G(ctx, -34, 26, 20, -44, [[0, '#221a16'], [0.45, '#5c4638'], [1, '#3a2b21']]), 3, null);
    P(ctx, 'M -2 -82 C 10 -94 38 -92 56 -80 L 66 -58 C 64 -42 48 -32 30 -32 L 4 -36 C -8 -48 -10 -68 -2 -82 Z', G(ctx, 20, -94, 24, -32, [[0, '#a39a92'], [0.28, '#625954'], [0.62, '#342c28'], [1, '#0f0c0b']]), INK, 4, { glow: acc, blur: 14 });
    L(ctx, 'M 12 -76 C 26 -86 42 -82 54 -72', 'rgba(255,255,255,.3)', 2.6, {});
    L(ctx, 'M 18 -56 L 40 -46 L 54 -58', acc, 2.6, { glow: acc, blur: 10, alpha: 0.8 });
    for (var h = 0; h < 3; h++) P(ctx, 'M ' + (10 + h * 14) + ' -76 L ' + (20 + h * 14) + ' -76 L ' + (17 + h * 14) + ' -66 L ' + (7 + h * 14) + ' -66 Z', '#ffd978', INK, 1.8, { alpha: 0.85 });
    C(ctx, 30, -60, 8, '#141010', INK, 2.2, {});
    C(ctx, 30, -60, 4.6, acc2, null, 0, { glow: acc2, blur: 10 });
    ctx.restore();
    ctx.restore();
    // 头
    ctx.save();
    ctx.translate(0, -162);
    // 双角
    P(ctx, 'M -18 -6 C -30 -18 -36 -34 -34 -48 C -26 -34 -14 -24 -6 -16 Z', G(ctx, -34, -46, -10, -8, [[0, '#524943'], [0.5, '#241d1a'], [1, '#0b0807']]), INK, 3, { glow: acc, blur: 8 });
    P(ctx, 'M 18 -6 C 30 -18 36 -34 34 -48 C 26 -34 14 -24 6 -16 Z', G(ctx, 34, -46, 10, -8, [[0, '#524943'], [0.5, '#241d1a'], [1, '#0b0807']]), INK, 3, { glow: acc, blur: 8 });
    P(ctx, 'M -22 -4 C -26 -24 -12 -34 2 -34 C 18 -34 28 -22 26 -2 L 22 16 L -18 16 Z', G(ctx, -22, -34, 26, 16, [[0, '#a8b0b8'], [0.25, '#5a6066'], [0.55, '#2d2a29'], [1, '#0d0b0a']]), INK, 3.8, { glow: acc, blur: 12 });
    // 视窗
    P(ctx, 'M -19 -12 C -8 -20 10 -20 23 -12 L 21 2 C 8 -4 -6 -4 -17 2 Z', '#050506', INK, 2.6, {});
    P(ctx, 'M -15 -8 C -4 -14 8 -14 19 -8 L 17 0 C 6 -6 -4 -6 -13 0 Z', G(ctx, -15, -14, 19, 2, [[0, '#ffffff'], [0.35, acc2], [0.72, acc], [1, '#651a08']]), null, 0, { glow: acc, blur: 14 });
    P(ctx, 'M -10 6 C 0 11 8 11 15 5 L 13 15 C 6 20 -4 20 -10 15 Z', G(ctx, -10, 4, 15, 20, [[0, '#8d959c'], [0.5, '#3c4044'], [1, '#0e0d0d']]), INK, 2.2, {});
    L(ctx, 'M -4 9 L -3 17 M 2 10 L 2 18 M 8 8 L 8 16', acc, 1.6, { glow: acc, blur: 5, alpha: 0.8 });
    if (p.elite) crown(ctx, 2, -34, 0.5, '#ffd978');
    ctx.restore();
    // 头盔顶脊
    P(ctx, 'M -6 -186 L 8 -204 L 16 -184 L 26 -198 L 30 -176 Z', G(ctx, 10, -204, 14, -178, [[0, '#b2babf'], [0.5, '#4a5054'], [1, '#151311']]), INK, 3, {});
    ctx.restore();
  }

  /* ======================================================================
     幽术师
     ====================================================================== */
  function drawMage(ctx, e, t, p) {
    var acc = p.acc, acc2 = p.acc2;
    var gold = p.elite ? '#ffd978' : '#ffc7f2';
    var bob = Math.sin(t * 2.1 + (e.seed || 0)) * 4;
    var wind = e.state === 'windup' ? clamp(e.stateT / 0.6, 0, 1) : e.state === 'attack' ? 1 : 0;
    ctx.save();
    ctx.translate(0, bob - 4);
    // 悬浮环
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var r = 0; r < 2; r++) {
      ctx.globalAlpha = 0.35 - r * 0.12;
    ctx.strokeStyle = r ? acc2 : acc; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, -8 + r * 9, 44 - r * 8, 10 - r * 2, 0, 0, TAU); ctx.stroke();
    }
    ctx.restore();
    // 法杖
    ctx.save();
    ctx.translate(46, -62);
    ctx.rotate(0.06);
    bone(ctx, 0, 66, 0, -76, 6, 5, G(ctx, 0, 64, 0, -76, [[0, '#1a0e2e'], [0.45, '#5a3289'], [0.75, '#2d174c'], [1, '#5a327f']]), 2.8, null);
    // 弯月杖头
    P(ctx, 'M 0 -82 C -22 -84 -36 -100 -32 -120 C -28 -138 -10 -150 8 -152 C -4 -136 -10 -118 -4 -102 C 0 -92 6 -86 14 -82 Z', G(ctx, -30, -148, 8, -82, [[0, '#fff6dc'], [0.35, gold], [0.75, '#6a4b2e'], [1, '#fff0c8']]), INK, 3.4, { glow: gold, blur: 12 });
    C(ctx, 2, -92, 16 + wind * 3, '#090615', INK, 3, { glow: acc2, blur: 18 });
    C(ctx, 2, -92, 11 + wind * 2, G(ctx, -8, -102, 12, -82, [[0, '#ffffff'], [0.35, acc2], [0.75, acc], [1, '#30185e']]), null, 0, { glow: acc2, blur: 18 });
    C(ctx, -1, -95, 3, '#ffffff', null, 0, { alpha: 0.9 });
    for (var k = 0; k < 3; k++) {
      var a = t * 1.4 + k * TAU / 3;
      C(ctx, 2 + Math.cos(a) * 26, -92 + Math.sin(a) * 14, 2.4, k % 2 ? acc : acc2, null, 0, { glow: k % 2 ? acc : acc2, blur: 8 });
    }
    // 杖箍
    [[-38, 0.02], [-4, 0.04], [28, 0.02]].forEach(function (q, i) {
      P(ctx, 'M -7 ' + q[0] + ' L 7 ' + q[0] + ' L 7 ' + (q[0] + 9) + ' L -7 ' + (q[0] + 9) + ' Z', i % 2 ? acc2 : acc, INK, 2, { glow: i % 2 ? acc2 : acc, blur: 6, alpha: 0.85 });
    });
    ctx.restore();
    // 长袍后摆
    P(ctx, 'M -30 -44 C -44 -18 -46 4 -54 22 C -38 18 -28 24 -24 38 C -14 26 -4 24 4 30 C 12 20 24 22 34 32 C 38 16 44 8 48 0 C 42 -22 34 -40 30 -56 Z', G(ctx, -40, -50, 36, 32, [[0, p.elite || p.variant ? '#3a2f66' : '#7a266f'], [0.45, p.elite || p.variant ? '#221a44' : '#451146'], [1, p.elite || p.variant ? '#0b0920' : '#170619']]), INK, 3.6, { glow: acc, blur: 14 });
    // 身体袍
    P(ctx, 'M -24 -110 C -20 -136 -4 -154 6 -154 C 20 -152 32 -136 34 -110 C 38 -82 42 -52 46 -18 L 34 -6 L 26 -20 L 16 -2 L 8 -20 L -2 -2 L -10 -20 L -20 -4 L -28 -22 L -38 -8 C -34 -44 -30 -80 -24 -110 Z', G(ctx, -30, -154, 34, -4, [[0, p.elite || p.variant ? '#5b4a8a' : '#a03c91'], [0.25, p.elite || p.variant ? '#362b63' : '#671d65'], [0.6, p.elite || p.variant ? '#1d1840' : '#3a0f3f'], [1, p.elite || p.variant ? '#09081b' : '#120516']]), INK, 4, { glow: acc, blur: 14 });
    // 中央衣襟
    P(ctx, 'M 8 -100 C 16 -72 18 -34 14 -6 L 4 -2 C 8 -34 4 -74 -4 -100 Z', G(ctx, 0, -100, 12, -2, [[0, '#f4f5ff'], [0.4, gold], [1, '#2a1240']]), INK, 2.4, { glow: gold, blur: 8 });
    // 肩甲
    P(ctx, 'M -30 -112 C -42 -116 -52 -106 -52 -94 L -38 -86 C -32 -98 -22 -104 -12 -106 Z', G(ctx, -50, -116, -16, -88, [[0, '#e0d5f0'], [0.4, '#6e5890'], [1, '#170d2c']]), INK, 3.2, { glow: acc, blur: 10 });
    P(ctx, 'M 28 -114 C 42 -120 54 -110 54 -96 L 40 -88 C 34 -100 24 -106 12 -108 Z', G(ctx, 54, -118, 12, -88, [[0, '#e0d5f0'], [0.4, '#6e5890'], [1, '#170d2c']]), INK, 3.2, { glow: acc2, blur: 10 });
    C(ctx, -36, -100, 4.6, acc, INK, 2, { glow: acc, blur: 8 });
    C(ctx, 38, -102, 4.6, acc2, INK, 2, { glow: acc2, blur: 8 });
    // 左袖与幽爪
    P(ctx, 'M -28 -106 C -48 -98 -62 -78 -72 -58 C -64 -46 -52 -44 -42 -52 C -36 -70 -28 -88 -18 -98 Z', G(ctx, -28, -100, -64, -52, [[0, '#7a266f'], [0.5, '#451146'], [1, '#170619']]), INK, 3.4, { glow: acc, blur: 10 });
    P(ctx, 'M -66 -62 L -84 -54 L -80 -44 L -66 -50 L -70 -38 L -58 -42 L -56 -52 Z', G(ctx, -82, -60, -58, -38, [[0, '#ffffff'], [0.5, acc2], [1, acc]]), INK, 2.4, { glow: acc2, blur: 12 });
    // 兜帽
    P(ctx, 'M 6 -158 C -22 -164 -46 -142 -46 -116 C -46 -102 -38 -90 -28 -82 C -22 -100 -10 -112 6 -118 C 22 -112 34 -100 40 -82 C 50 -90 58 -102 58 -116 C 58 -142 34 -164 6 -158 Z', G(ctx, -46, -164, 58, -82, [[0, p.elite || p.variant ? '#7565a6' : '#b549a4'], [0.3, p.elite || p.variant ? '#40346e' : '#74226b'], [0.62, p.elite || p.variant ? '#221c46' : '#3c0e3d'], [1, '#0b0616']]), INK, 4.2, { glow: acc, blur: 16 });
    L(ctx, 'M 4 -150 C -16 -144 -32 -128 -34 -110', 'rgba(255,255,255,.3)', 2.4, {});
    // 兜帽内虚空
    P(ctx, 'M 6 -144 C -10 -140 -22 -124 -24 -108 C -22 -94 -10 -82 6 -78 C 22 -82 34 -94 36 -108 C 34 -124 22 -140 6 -144 Z', '#05030c', INK, 3, {});
    // 三目面甲
    P(ctx, 'M 6 -138 C -8 -136 -18 -124 -18 -110 C -18 -96 -8 -84 6 -82 C 20 -84 30 -96 30 -110 C 30 -124 20 -136 6 -138 Z', G(ctx, -18, -138, 30, -82, [[0, '#eef9ff'], [0.25, '#9aa8c0'], [0.55, '#4b3c70'], [0.8, '#1b1233'], [1, '#07040f']]), INK, 2.8, { glow: acc, blur: 10 });
    C(ctx, 6, -112, 13, '#0d0518', INK, 2.4, {});
    C(ctx, 6, -112, 10, G(ctx, -4, -122, 16, -102, [[0, '#ffffff'], [0.3, '#ffe4fa'], [0.65, acc], [1, '#5a1154']]), null, 0, { glow: acc, blur: 18 });
    P(ctx, 'M 6 -118 L 8 -108 L 6 -104 L 4 -108 Z', '#16051b', null, 0, {});
    C(ctx, -8, -96, 5, '#0b0614', INK, 2, {});
    C(ctx, -8, -96, 3.2, G(ctx, -11, -99, -5, -93, [[0, '#ffffff'], [0.4, acc2], [1, '#1a5c56']]), null, 0, { glow: acc2, blur: 10 });
    C(ctx, 20, -96, 5, '#0b0614', INK, 2, {});
    C(ctx, 20, -96, 3.2, G(ctx, 17, -99, 23, -93, [[0, '#ffffff'], [0.4, acc2], [1, '#1a5c56']]), null, 0, { glow: acc2, blur: 10 });
    // 呼吸格栅
    P(ctx, 'M -4 -87 C 2 -82 12 -82 18 -88 L 16 -78 C 10 -74 2 -74 -3 -78 Z', '#241b3e', INK, 2.2, {});
    L(ctx, 'M 2 -85 L 2 -78 M 8 -84 L 8 -77 M 13 -87 L 13 -80', acc2, 1.4, { glow: acc2, blur: 5, alpha: 0.8 });
    // 额头符印
    P(ctx, 'M 6 -132 L 11 -124 L 6 -116 L 1 -124 Z', acc2, INK, 1.8, { glow: acc2, blur: 10 });
    if (p.elite) crown(ctx, 6, -160, 0.52, '#ffd978');
    // 掌心魔法/法阵在施法时
    if (wind > 0.2) {
      ctx.save();
      ctx.globalAlpha = 0.3 + 0.5 * wind;
    ctx.strokeStyle = acc2; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(-64, -50, 15 + wind * 8, 0, TAU); ctx.stroke();
      for (var b = 0; b < 6; b++) {
        var aa = b / 6 * TAU + t;
        ctx.beginPath(); ctx.moveTo(-64 + Math.cos(aa) * 15, -50 + Math.sin(aa) * 15); ctx.lineTo(-64 + Math.cos(aa) * 26, -50 + Math.sin(aa) * 26); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  /* ======================================================================
     爆裂墨灵
     ====================================================================== */
  function drawBomber(ctx, e, t, p) {
    var acc = p.acc, acc2 = p.acc2;
    var hot = p.elite ? '#ffffff' : '#fffce0';
    var fuse = e.fuse > 0 ? e.fuse : 0;
    var pulse = fuse > 0 ? 1 + Math.sin(t * (14 + (1 - Math.min(1, fuse / 0.75)) * 20)) * 0.05 : 1;
    var bob = Math.sin(t * 3.2 + (e.seed || 0)) * 2;
    ctx.save();
    ctx.translate(0, bob - fuse * 2);
    // 蝙蝠翼
    [[1, 140], [-1, -140]].forEach(function (w) {
      var s = w[0], tx = w[1];
      P(ctx, 'M ' + (s * 28) + ' -70 C ' + (s * 66) + ' -92 ' + (s * 98) + ' -96 ' + (s * 124) + ' -88 C ' + (s * 104) + ' -72 ' + (s * 96) + ' -54 ' + (s * 92) + ' -38 C ' + (s * 78) + ' -50 ' + (s * 62) + ' -56 ' + (s * 46) + ' -54 C ' + (s * 52) + ' -62 ' + (s * 50) + ' -70 ' + (s * 40) + ' -80 Z', G(ctx, s * 28, -80, s * 120, -40, [[0, '#3e2a66'], [0.45, '#2a1848'], [0.8, '#150b2b'], [1, '#0a0517']]), INK, 3.4, { glow: acc, blur: 10 });
      L(ctx, 'M ' + (s * 44) + ' -78 C ' + (s * 74) + ' -88 ' + (s * 98) + ' -84 ' + (s * 112) + ' -78', 'rgba(255, 190, 120, .35)', 2.2, {});
      C(ctx, s * 122, -88, 4, acc, INK, 1.8, { glow: acc, blur: 8 });
    });
    // 小脚
    [[-16, 4], [16, 4]].forEach(function (q) {
      C(ctx, q[0], q[1] - 6, 12, '#2b1a36', INK, 2.8, {});
      P(ctx, 'M ' + (q[0] - 8) + ' ' + (q[1] - 2) + ' L ' + (q[0] + 8) + ' ' + (q[1] - 4) + ' L ' + (q[0] + 13) + ' ' + q[1] + ' L ' + (q[0] - 10) + ' ' + (q[1] + 2) + ' Z', '#f3ead8', INK, 2.2, {});
    });
    ctx.scale(pulse, pulse);
    // 身体球壳
    C(ctx, 0, -52, 40, G(ctx, -28, -92, 26, -10, [[0, '#b9afa7'], [0.28, '#74635c'], [0.58, '#3a2d2c'], [0.82, '#1b1416'], [1, '#0a0709']]), INK, 4.2, { glow: goldOr(acc, p), blur: 16 });
    // 熔光裂纹
    L(ctx, 'M -32 -68 L -22 -56 L -28 -42 L -16 -32', acc, 2.6, { glow: acc, blur: 12, alpha: 0.85 });
    L(ctx, 'M 28 -72 L 20 -58 L 30 -44 L 22 -28', acc, 2.6, { glow: acc, blur: 12, alpha: 0.85 });
    C(ctx, 0, -10, 6, acc, null, 0, { glow: acc, blur: 12, alpha: 0.8 });
    // 面罩
    P(ctx, 'M -32 -78 C -16 -90 18 -88 32 -74 L 29 -42 C 16 -28 -16 -28 -30 -42 Z', G(ctx, -32, -88, 30, -28, [[0, '#8d7c74'], [0.25, '#463a3a'], [0.58, '#1d171a'], [1, '#070609']]), INK, 3.8, { glow: goldOr(acc, p), blur: 12 });
    // 扫描镜组
    C(ctx, -13, -60, 13.6, '#0a0c10', INK, 3, {});
    C(ctx, -13, -60, 10, G(ctx, -23, -70, -3, -50, [[0, '#ffffff'], [0.3, hot], [0.62, acc], [1, '#8a4214']]), null, 0, { glow: acc, blur: 16 });
    L(ctx, 'M -22 -60 L -4 -60 M -13 -69 L -13 -51', 'rgba(40,18,8,.55)', 1.8, {});
    C(ctx, -13, -60, 3, '#160a06', null, 0, {});
    C(ctx, 14, -63, 10.6, '#0a0c10', INK, 2.8, {});
    C(ctx, 14, -63, 7.6, G(ctx, 7, -71, 21, -55, [[0, '#ffffff'], [0.3, hot], [0.65, acc2], [1, '#6a1d08']]), null, 0, { glow: acc2, blur: 16 });
    C(ctx, 14, -63, 2.6, '#160a06', null, 0, {});
    // 信息屏/警示灯
    P(ctx, 'M -7 -85 L 17 -84 L 17 -79 L -7 -80 Z', '#0b0808', INK, 1.8, {});
    for (var d = 0; d < 5; d++) C(ctx, -3 + d * 4.2, -82.4, 1.4, d === 2 ? acc2 : acc, null, 0, { glow: d === 2 ? acc2 : acc, blur: 4 });
    // 锯齿牙与嘴
    P(ctx, 'M -25 -34 C -10 -26 12 -26 27 -36 L 22 -18 C 10 -8 -8 -8 -20 -18 Z', '#0a0506', INK, 2.8, {});
    [[-18, -28, 4], [-7, -25, 4.4], [4, -26, 4.2], [15, -30, 3.8]].forEach(function (q) {
      P(ctx, 'M ' + (q[0] - 3) + ' ' + q[1] + ' L ' + q[0] + ' ' + (q[1] + 8) + ' L ' + (q[0] + 3) + ' ' + q[1] + ' Z', '#fff5e2', INK, 1.8, {});
    });
    [[-12, -12, 3.2], [2, -10, 3.6], [14, -14, 3]].forEach(function (q) {
      P(ctx, 'M ' + (q[0] - 2.6) + ' ' + q[1] + ' L ' + q[0] + ' ' + (q[1] - 6) + ' L ' + (q[0] + 2.6) + ' ' + q[1] + ' Z', '#fff5e2', INK, 1.6, {});
    });
    // 头顶引信座
    P(ctx, 'M -16 -88 C -8 -96 8 -96 16 -88 L 14 -80 L -14 -80 Z', G(ctx, -16, -96, 16, -80, [[0, '#c9d0d4'], [0.4, '#5f666b'], [1, '#1a1b1e']]), INK, 2.8, { glow: goldOr(acc, p), blur: 8 });
    // 引信
    var fy = -94;
    P(ctx, 'M -2 -94 C -6 -108 8 -114 4 -128 C 10 -120 0 -108 6 -94 Z', '#8a6a48', INK, 2.4, {});
    // 火花
    var sparkR = 10 + fuse * 8;
    glowDot(ctx, 5, -129, sparkR + 8, acc, 0.5 + fuse * 0.3);
    C(ctx, 5, -129, 4 + fuse * 2.2, hot, null, 0, { glow: acc2, blur: 16 });
    for (var s = 0; s < 4; s++) {
      var sa = s / 4 * TAU + t * 3;
      L(ctx, 'M ' + (5 + Math.cos(sa) * 6) + ' ' + (-129 + Math.sin(sa) * 6) + ' L ' + (5 + Math.cos(sa) * (12 + fuse * 8)) + ' ' + (-129 + Math.sin(sa) * (12 + fuse * 8)), s % 2 ? acc : acc2, 1.8, { glow: acc, blur: 8 });
    }
    // 小手臂
    bone(ctx, -34, -58, -48, -44, 10, 8, '#3a2455', 2.6, null);
    C(ctx, -49, -42, 6.4, '#2e1b4a', INK, 2.6, {});
    [[-1.0, 0], [-0.65, 0], [-0.3, 0]].forEach(function (f) { P(ctx, 'M -53 -44 C -60 -48 -66 -46 -68 -42 C -62 -40 -57 -38 -52 -38 Z', '#f5ecda', INK, 1.8, {}); });
    bone(ctx, 34, -58, 48, -46, 10, 8, '#3a2455', 2.6, null);
    C(ctx, 49, -44, 6.4, '#2e1b4a', INK, 2.6, {});
    P(ctx, 'M 53 -46 C 60 -50 66 -48 68 -44 C 62 -42 57 -40 52 -40 Z', '#f5ecda', INK, 1.8, {});
    // 危险标
    P(ctx, 'M 25 -50 L 33 -60 L 41 -48 L 33 -38 Z', '#0c0a08', goldOr(acc2, p), 2, { glow: acc2, blur: 6 });
    L(ctx, 'M 33 -54 L 33 -46', goldOr(acc2, p), 2, { glow: acc2, blur: 4 });
    if (fuse > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.2 + 0.15 * Math.sin(t * 30);
    ctx.strokeStyle = '#ff5a2a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, -52, 48, 0, TAU); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    if (p.elite) crown(ctx, 0, -150, 0.55, '#ffd978');
  }
  function goldOr(c, p) { return p.elite ? '#ffd978' : c; }

  A.drawEnemy = function (ctx, e, time) {
    var p = pal(e);
    p.scale = 1;
    var t = e.animT || time || 0;
    if (e.kind === 'mini') {
      ctx.save(); ctx.scale(0.55, 0.55); drawSlime(ctx, e, t, p); ctx.restore();
      return;
    }
    switch (e.kind) {
      case 'slime': drawSlime(ctx, e, t, p); break;
      case 'imp': drawImp(ctx, e, t, p); break;
      case 'wolf': drawWolf(ctx, e, t, p); break;
      case 'guard': drawGuard(ctx, e, t, p); break;
      case 'archer': drawArcher(ctx, e, t, p); break;
      case 'brute': drawBrute(ctx, e, t, p); break;
      case 'mage': drawMage(ctx, e, t, p); break;
      case 'bomber': drawBomber(ctx, e, t, p); break;
      default: drawSlime(ctx, e, t, p);
    }
  };
})();
