/* ==========================================================================
   《甲虫冒险》战斗美术：两位 Boss
   ========================================================================== */
(function () {
  'use strict';
  var STG = (window.STG = window.STG || {});
  var A = STG.art;
  var H = A.helpers;
  var P = H.P, L = H.L, C = H.C, G = H.G, bone = H.bone, glowDot = H.glowDot, INK = H.INK;
  var TAU = Math.PI * 2;
  var clamp = H.clamp, lerp = H.lerp, easeOut = H.easeOut;

  function mixP(a, b, k) { return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) }; }

  /* ======================================================================
     BOSS 01 · 熔核巨像
     ====================================================================== */
  A.drawColossus = function (ctx, e, t) {
    var acc = '#ff8a2a', acc2 = '#ffd27a';
    var wind = 0, slamP = 0, charge = 0;
    if (e.state === 'windup') wind = easeOut(clamp(e.stateT / (e.windDur || 0.8), 0, 1));
    else if (e.state === 'attack') { wind = 1; slamP = easeOut(clamp(e.stateT / 0.22, 0, 1)); }
    else if (e.state === 'recover') { wind = 1 - easeOut(clamp(e.stateT / 0.55, 0, 1)); slamP = 1 - easeOut(clamp(e.stateT / 0.4, 0, 1)); }
    else if (e.state === 'stun') { wind = 0; slamP = 0.16; }
    else if (e.state === 'charge') charge = 1;
    var bob = Math.sin(t * 1.5) * 3;
    var raise = wind * (1 - slamP);
    var low = slamP;
    ctx.save();
    // 地面小火星与震动
    if (low > 0.5) {
      L(ctx, 'M -150 2 L -190 -6 M -90 4 L -60 12 M 120 4 L 170 14 M 60 0 L 100 -8', acc, 2.4, { alpha: 0.55 * low, glow: acc, blur: 10 });
    }
    ctx.translate(0, bob);
    // 后侧巨拳（左）
    // 左腿
    bone(ctx, -46, -150, -62, -84, 54, 46, G(ctx, -60, -150, -50, -80, [[0, '#788a9e'], [0.35, '#3d4f63'], [0.72, '#1e2c3c'], [1, '#0b131d']]), 5, null);
    bone(ctx, -62, -84, -58, -18, 46, 38, G(ctx, -64, -84, -54, -18, [[0, '#8a9cb0'], [0.35, '#465a70'], [0.72, '#1c2b3a'], [1, '#080f18']]), 5, acc);
    P(ctx, 'M -104 -22 L -22 -24 L 2 -6 L -100 2 Z', G(ctx, -100, -22, 0, 0, [[0, '#8899ad'], [0.4, '#3f5268'], [0.8, '#131f2c'], [1, '#050a11']]), INK, 4.4, { glow: acc, blur: 10 });
    C(ctx, -62, -84, 22, G(ctx, -82, -104, -42, -64, [[0, '#c4d1df'], [0.4, '#607386'], [1, '#131e2a']]), INK, 4.2, {});
    C(ctx, -62, -84, 8, acc, null, 0, { glow: acc, blur: 12 });
    // 右腿
    bone(ctx, 46, -150, 62, -84, 54, 46, G(ctx, 46, -150, 62, -80, [[0, '#788a9e'], [0.35, '#3d4f63'], [0.72, '#1e2c3c'], [1, '#0b131d']]), 5, null);
    bone(ctx, 62, -84, 58, -18, 46, 38, G(ctx, 58, -84, 62, -18, [[0, '#8a9cb0'], [0.35, '#465a70'], [0.72, '#1c2b3a'], [1, '#080f18']]), 5, acc);
    P(ctx, 'M 22 -22 L 104 -24 L 130 -6 L 24 2 Z', G(ctx, 20, -22, 120, 0, [[0, '#8899ad'], [0.4, '#3f5268'], [0.8, '#131f2c'], [1, '#050a11']]), INK, 4.4, { glow: acc, blur: 10 });
    C(ctx, 62, -84, 22, G(ctx, 42, -104, 82, -64, [[0, '#c4d1df'], [0.4, '#607386'], [1, '#131e2a']]), INK, 4.2, {});
    C(ctx, 62, -84, 8, acc, null, 0, { glow: acc, blur: 12 });
    // 左臂与外露巨拳（支撑）
    bone(ctx, -90, -254, -134, -184, 48, 42, G(ctx, -90, -254, -134, -184, [[0, '#788a9e'], [0.35, '#405266'], [0.75, '#1d2b3a'], [1, '#0a121b']]), 5, null);
    bone(ctx, -134, -184, -140, -92, 44, 38, G(ctx, -134, -184, -140, -92, [[0, '#8496aa'], [0.35, '#42566b'], [0.72, '#1b2a39'], [1, '#080f18']]), 5, acc);
    P(ctx, 'M -186 -76 C -190 -112 -160 -128 -122 -120 C -88 -112 -70 -86 -76 -56 C -84 -30 -112 -22 -140 -24 C -170 -28 -186 -48 -186 -76 Z', G(ctx, -186, -128, -76, -24, [[0, '#bdcad8'], [0.28, '#6c7f92'], [0.58, '#334557'], [0.82, '#151f2b'], [1, '#070c13']]), INK, 5, { glow: acc, blur: 16 });
    C(ctx, -130, -72, 18, '#13121a', INK, 4, {});
    C(ctx, -130, -72, 11, G(ctx, -140, -82, -120, -62, [[0, '#fff3c4'], [0.45, acc], [1, '#8a2e0e']]), null, 0, { glow: acc, blur: 16 });
    for (var k = 0; k < 4; k++) {
      P(ctx, 'M ' + (-162 + k * 21) + ' -38 L ' + (-152 + k * 21) + ' -34 L ' + (-150 + k * 21) + ' -8 L ' + (-164 + k * 21) + ' -12 Z', G(ctx, 0, -38, 0, -8, [[0, '#8799ac'], [0.5, '#3c4e61'], [1, '#0d1721']]), INK, 2.8, { glow: acc, blur: 6 });
    }
    // 躯干巨甲
    P(ctx, 'M -104 -172 C -110 -238 -64 -288 0 -290 C 64 -292 110 -242 106 -176 C 102 -112 76 -78 30 -68 C 10 -64 -18 -64 -42 -70 C -82 -82 -102 -118 -104 -172 Z', G(ctx, -96, -292, 96, -62, [[0, '#b9c7d5'], [0.2, '#708397'], [0.42, '#3a4c60'], [0.66, '#1d2b3c'], [0.86, '#0d1622'], [1, '#060a10']]), INK, 5.6, { glow: acc, blur: 18 });
    // 腹部甲片
    P(ctx, 'M -78 -136 C -42 -114 42 -114 80 -140 C 82 -108 66 -82 36 -70 C 6 -60 -40 -64 -66 -84 C -78 -96 -82 -114 -78 -136 Z', G(ctx, -80, -136, 80, -64, [[0, '#6b7e92'], [0.4, '#35475a'], [0.75, '#182433'], [1, '#080e16']]), INK, 4, {});
    L(ctx, 'M -68 -116 C -34 -96 34 -96 68 -118', 'rgba(5,10,16,.55)', 4, {});
    for (var rv = 0; rv < 6; rv++) C(ctx, -54 + rv * 22, -84 - Math.abs(rv - 2.5) * 1.4, 3.2, '#c7d5e2', INK, 1.6, {});
    // 胸口熔炉核心
    glowDot(ctx, 0, -196, 150, acc, 0.35 + (e.phase === 2 ? 0.12 : 0));
    C(ctx, 0, -196, 84, '#0b0908', INK, 6, { glow: acc, blur: 18 });
    C(ctx, 0, -196, 84, null, G(ctx, -80, -276, 80, -116, [[0, '#e2eaf2'], [0.35, '#708397'], [0.7, '#2a3b4e'], [1, '#0c141e']]), 12, {});
    for (var c = 0; c < 12; c++) C(ctx, Math.cos(c / 12 * TAU) * 80, -196 + Math.sin(c / 12 * TAU) * 80, 4.4, acc2, INK, 1.8, { glow: acc2, blur: 6 });
    C(ctx, 0, -196, 68, '#1a0e08', INK, 4, {});
    for (var f = 0; f < 8; f++) {
      var fa = f / 8 * TAU + 0.2;
      P(ctx, 'M ' + (Math.cos(fa) * 48) + ' ' + (-196 + Math.sin(fa) * 48) + ' C ' + (Math.cos(fa + 0.3) * 62) + ' ' + (-196 + Math.sin(fa + 0.3) * 62) + ' ' + (Math.cos(fa - 0.3) * 62) + ' ' + (-196 + Math.sin(fa - 0.3) * 62) + ' ' + (Math.cos(fa) * 48) + ' ' + (-196 + Math.sin(fa) * 48) + ' Z', G(ctx, 0, -250, 0, -140, [[0, '#fff1c2'], [0.45, acc], [1, '#a43d12']]), null, 0, { glow: acc, blur: 10 });
    }
    var core = ctx.createRadialGradient(-14, -210, 4, 0, -196, 44);
    core.addColorStop(0, '#ffffff'); core.addColorStop(0.3, '#fff1c2'); core.addColorStop(0.62, acc); core.addColorStop(1, 'rgba(160, 44, 10, 0)');
    ctx.save(); ctx.fillStyle = core; ctx.beginPath(); ctx.arc(0, -196, 40, 0, TAU); ctx.fill(); ctx.restore();
    // 腹部/肩部警示条
    for (var hz = 0; hz < 5; hz++) P(ctx, 'M ' + (-66 + hz * 15) + ' -132 L ' + (-54 + hz * 15) + ' -142 L ' + (-44 + hz * 15) + ' -136 L ' + (-56 + hz * 15) + ' -126 Z', '#ffd978', INK, 2, { alpha: 0.9 });
    // 肩甲
    P(ctx, 'M -76 -276 C -104 -302 -140 -284 -150 -252 L -136 -216 L -100 -206 L -66 -232 Z', G(ctx, -148, -294, -66, -206, [[0, '#dbe7f1'], [0.25, '#8499ac'], [0.55, '#3d5165'], [0.78, '#1a2837'], [1, '#080f18']]), INK, 4.8, { glow: acc, blur: 14 });
    P(ctx, 'M 76 -276 C 104 -302 140 -284 150 -252 L 136 -216 L 100 -206 L 66 -232 Z', G(ctx, 148, -294, 66, -206, [[0, '#dbe7f1'], [0.25, '#8499ac'], [0.55, '#3d5165'], [0.78, '#1a2837'], [1, '#080f18']]), INK, 4.8, { glow: acc, blur: 14 });
    P(ctx, 'M -96 -268 L -86 -308 L -70 -278 Z', G(ctx, -96, -268, -72, -304, [[0, '#b7c5d3'], [0.5, '#56697c'], [1, '#101a25']]), INK, 3, {});
    P(ctx, 'M 96 -268 L 86 -308 L 70 -278 Z', G(ctx, 96, -268, 72, -304, [[0, '#b7c5d3'], [0.5, '#56697c'], [1, '#101a25']]), INK, 3, {});
    // 排气管
    [[-44, -284, -0.12], [38, -288, 0.12]].forEach(function (s) {
      ctx.save(); ctx.translate(s[0], s[1]); ctx.rotate(s[2]);
      P(ctx, 'M -12 -34 L 12 -34 L 14 6 L -14 6 Z', G(ctx, 0, -34, 0, 6, [[0, '#d7e1ea'], [0.35, '#6a7d90'], [1, '#1b2733']]), INK, 3.6, {});
      P(ctx, 'M -15 -38 L 15 -38 L 15 -27 L -15 -27 Z', acc2, INK, 2.8, { glow: acc, blur: 10 });
      ctx.restore();
    });
    // 头部
    ctx.save();
    ctx.translate(0, -322);
    // 双角
    P(ctx, 'M -24 -6 C -42 -20 -56 -42 -60 -64 C -44 -48 -26 -34 -10 -22 Z', G(ctx, -58, -62, -12, -8, [[0, '#dee9f2'], [0.4, '#7d91a4'], [1, '#182432']]), INK, 4, { glow: acc, blur: 10 });
    P(ctx, 'M 24 -6 C 42 -20 56 -42 60 -64 C 44 -48 26 -34 10 -22 Z', G(ctx, 58, -62, 12, -8, [[0, '#dee9f2'], [0.4, '#7d91a4'], [1, '#182432']]), INK, 4, { glow: acc, blur: 10 });
    // 机械王冠
    P(ctx, 'M -28 -32 L -18 -58 L -6 -42 L 4 -66 L 16 -42 L 28 -56 L 30 -30 Z', G(ctx, 0, -66, 0, -30, [[0, '#fff1c2'], [0.5, '#c6923c'], [1, '#4a2f12']]), INK, 3.4, { glow: acc2, blur: 12 });
    C(ctx, 4, -66, 5, acc, INK, 2.4, { glow: acc, blur: 12 });
    P(ctx, 'M -34 -4 C -42 -30 -26 -50 0 -52 C 26 -52 42 -30 36 -4 L 32 28 C 20 46 -20 46 -32 28 Z', G(ctx, -34, -52, 34, 42, [[0, '#eef4fa'], [0.22, '#a7b8c8'], [0.48, '#5a6e82'], [0.74, '#29394b'], [1, '#0c141e']]), INK, 4.6, { glow: acc, blur: 16 });
    // 面甲 + 三道炉火竖瞳
    P(ctx, 'M -36 -14 C -24 -30 24 -30 36 -14 L 36 20 C 24 30 -24 30 -36 20 Z', '#050607', INK, 4, {});
    [-22, 0, 22].forEach(function (x, i) {
      P(ctx, 'M ' + (x - 5.4) + ' -16 L ' + (x + 5.4) + ' -16 L ' + (x + 5.4) + ' ' + (i === 1 ? 34 : 24) + ' L ' + (x - 5.4) + ' ' + (i === 1 ? 34 : 24) + ' Z', G(ctx, 0, -16, 0, 20, [[0, '#ffffff'], [0.28, '#fff2cf'], [0.62, acc2], [0.86, acc], [1, '#7a2a0c']]), INK, 2.6, { glow: acc, blur: 16 });
      C(ctx, x, 6, 2, '#ffffff', null, 0, { alpha: 0.85 });
    });
    // 下颌格栅
    P(ctx, 'M -26 26 C -12 34 12 34 26 26 L 20 44 C 10 52 -10 52 -20 44 Z', G(ctx, -26, 26, 26, 48, [[0, '#c7d5e2'], [0.4, '#64798d'], [1, '#14202c']]), INK, 3.2, {});
    L(ctx, 'M -12 34 L -10 46 M 0 36 L 0 48 M 12 34 L 10 46', acc2, 2, { glow: acc2, blur: 6, alpha: 0.8 });
    for (var b = 0; b < 4; b++) C(ctx, b % 2 ? 30 : -30, b < 2 ? -4 : 22, 3.2, acc2, INK, 1.8, { glow: acc2, blur: 4 });
    ctx.restore();
    // 右臂与巨锤
    var idleH = { x: 108, y: -166 }, raisedH = { x: 78, y: -282 }, slamH = { x: 136, y: -86 };
    var hand = mixP(idleH, raisedH, wind);
    hand = mixP(hand, slamH, slamP);
    var hammerAngle = lerp(-0.62, -2.05, wind);
    hammerAngle = lerp(hammerAngle, 1.02, slamP);
    // 肩上臂
    var ikR = H.ik(84, -254, hand.x, hand.y, 70, 66, 1);
    bone(ctx, 84, -254, ikR.ex, ikR.ey, 34, 30, G(ctx, 84, -254, ikR.ex, ikR.ey, [[0, '#aebdcc'], [0.35, '#55697d'], [0.75, '#22303f'], [1, '#0a111a']]), 4.6, null);
    bone(ctx, ikR.ex, ikR.ey, ikR.hx, ikR.hy, 30, 26, G(ctx, ikR.ex, ikR.ey, ikR.hx, ikR.hy, [[0, '#bccad8'], [0.35, '#5b6f83'], [0.75, '#233241'], [1, '#0b131c']]), 4.6, acc);
    C(ctx, ikR.ex, ikR.ey, 18, G(ctx, ikR.ex - 18, ikR.ey - 18, ikR.ex + 18, ikR.ey + 18, [[0, '#e6eef5'], [0.4, '#7e91a3'], [1, '#1a2634']]), INK, 4, {});
    C(ctx, ikR.ex, ikR.ey, 6, acc, null, 0, { glow: acc, blur: 10 });
    ctx.save();
    ctx.translate(ikR.hx, ikR.hy);
    ctx.rotate(hammerAngle);
    // 锤柄
    bone(ctx, -86, 0, 120, 0, 18, 16, G(ctx, -86, 0, 120, 0, [[0, '#604c3e'], [0.4, '#a78254'], [0.75, '#4e3828'], [1, '#8c6845']]), 4.4, null);
    P(ctx, 'M -100 0 L -128 -12 L -136 0 L -124 14 Z', G(ctx, -128, -12, -104, 14, [[0, '#ffd27a'], [0.5, '#c16a2c'], [1, '#5a2412']]), INK, 3.4, { glow: acc, blur: 12 });
    for (var bd = 0; bd < 3; bd++) P(ctx, 'M ' + (28 + bd * 34) + ' -24 L ' + (50 + bd * 34) + ' -24 L ' + (50 + bd * 34) + ' 24 L ' + (28 + bd * 34) + ' 24 Z', G(ctx, 0, -24, 0, 24, [[0, '#d1dde8'], [0.4, '#5f7387'], [1, '#172432']]), INK, 3.2, { glow: acc, blur: 8 });
    // 锤头
    P(ctx, 'M 112 -86 C 158 -100 204 -98 232 -82 C 250 -66 252 -26 236 0 C 206 18 158 22 114 6 C 98 -24 98 -60 112 -86 Z', G(ctx, 100, -100, 240, 20, [[0, '#cbd8e4'], [0.22, '#7f93a6'], [0.5, '#3e5165'], [0.76, '#1c2a3a'], [1, '#070d15']]), INK, 5.4, { glow: acc, blur: 18 });
    P(ctx, 'M 126 -74 C 162 -86 198 -84 220 -72 C 234 -58 234 -30 222 -12 C 196 0 160 2 128 -6 C 116 -28 116 -54 126 -74 Z', G(ctx, 130, -84, 220, 0, [[0, '#27384a'], [0.5, '#14202e'], [1, '#070d14']]), INK, 3.4, {});
    for (var hx = 0; hx < 4; hx++) P(ctx, 'M ' + (132 + hx * 22) + ' -70 L ' + (144 + hx * 22) + ' -70 L ' + (151 + hx * 22) + ' -16 L ' + (138 + hx * 22) + ' -10 Z', G(ctx, 0, -70, 0, -10, [[0, '#fff2c4'], [0.4, acc], [0.8, '#8a2e0e'], [1, '#3a1307']]), INK, 2.2, { glow: acc, blur: 14 });
    C(ctx, 178, -42, 12, '#0a0706', INK, 3, {});
    C(ctx, 178, -42, 7, acc2, null, 0, { glow: acc2, blur: 12 });
    for (var rz = 0; rz < 5; rz++) C(ctx, 128 + rz * 22, -84 + (rz % 2) * 6, 3.2, '#d8e3ed', INK, 1.8, {});
    for (var hz2 = 0; hz2 < 3; hz2++) P(ctx, 'M ' + (152 + hz2 * 22) + ' 6 L ' + (164 + hz2 * 22) + ' 6 L ' + (168 + hz2 * 22) + ' 16 L ' + (156 + hz2 * 22) + ' 14 Z', '#ffd978', INK, 2, { alpha: 0.9 });
    ctx.restore();
    // 右手
    C(ctx, ikR.hx, ikR.hy, 17, G(ctx, ikR.hx - 17, ikR.hy - 17, ikR.hx + 17, ikR.hy + 17, [[0, '#e6eef5'], [0.4, '#7e91a3'], [1, '#1a2634']]), INK, 4, {});
    C(ctx, ikR.hx, ikR.hy, 5, acc, null, 0, { glow: acc, blur: 8 });
    // 击中状态火花
    if (low > 0.6) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.5 * (1 - (slamP - 0.6) * 1.2);
    ctx.strokeStyle = acc; ctx.lineWidth = 3;
      for (var sp = 0; sp < 8; sp++) {
        var sa = sp / 8 * TAU;
        ctx.beginPath(); ctx.moveTo(180 + Math.cos(sa) * 50, -30 + Math.sin(sa) * 30); ctx.lineTo(180 + Math.cos(sa) * (90 + 30 * slamP), -30 + Math.sin(sa) * (55 + 20 * slamP)); ctx.stroke();
      }
      ctx.restore();
    }
    // 熔炉核心溢光
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.16 + (e.phase === 2 ? 0.1 : 0) + Math.max(0, Math.sin(t * 4)) * 0.03;
    var lg = ctx.createRadialGradient(0, -196, 20, 0, -196, 210);
    lg.addColorStop(0, '#ffb44a'); lg.addColorStop(0.5, 'rgba(255, 122, 42, .3)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(0, -196, 210, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.restore();
  };

  /* ======================================================================
     BOSS 02 · 墨魇 · 无面之王
     ====================================================================== */
  A.drawNightmare = function (ctx, e, t) {
    var acc = '#ff3b57', violet = '#b273ff', gold = '#ffd978';
    var bob = Math.sin(t * 1.8) * 5;
    var scytheAngle = -0.34;
    var wind = 0, swing = 0;
    if (e.state === 'windup') wind = easeOut(clamp(e.stateT / (e.windDur || 0.7), 0, 1));
    else if (e.state === 'attack') { wind = 1; swing = easeOut(clamp(e.stateT / 0.26, 0, 1)); }
    else if (e.state === 'recover') { wind = 1 - easeOut(clamp(e.stateT / 0.5, 0, 1)); swing = 1 - easeOut(clamp(e.stateT / 0.45, 0, 1)); }
    if (wind > 0) scytheAngle = lerp(-0.34, -1.55, wind);
    scytheAngle = lerp(scytheAngle, 1.05, swing);
    // 瞬移残影消失：由引擎在绘制前处理透明度
    ctx.save();
    // 披风大轮廓
    P(ctx, 'M 18 -12 C 50 -42 76 -88 82 -150 C 66 -146 54 -136 46 -120 C 46 -140 44 -160 40 -178 C 22 -150 12 -120 6 -94 C 0 -72 -4 -50 -8 -26 C -6 -10 0 2 18 -12 Z', G(ctx, 30, -180, 30, -10, [[0, e.phase === 2 ? '#3a1a56' : '#2b1644'], [0.45, '#190d2c'], [1, '#06030d']]), INK, 4.2, { glow: violet, blur: 14 });
    P(ctx, 'M 0 -96 C -40 -140 -86 -164 -136 -176 C -100 -142 -76 -104 -64 -60 C -50 -70 -36 -72 -24 -66 C -34 -48 -46 -26 -58 -4 C -26 -16 0 -32 14 -56 Z', G(ctx, 0, -90, -90, -40, [[0, '#3a1c5a'], [0.4, '#201133'], [1, '#090411']]), INK, 4.2, { glow: violet, blur: 14 });
    ctx.translate(0, bob);
    // 漂浮墨须与底部回路
    for (var k = 0; k < 4; k++) {
      var sx = -40 + k * 26;
      var sw = Math.sin(t * 2.2 + k) * 10;
      L(ctx, 'M ' + sx + ' -8 C ' + (sx - 10 + sw) + ' 10 ' + (sx + 8 - sw) + ' 18 ' + (sx + sw) + ' 30', 'rgba(178, 115, 255, .35)', 3.2, { glow: violet, blur: 8 });
    }
    // 披风外骨骼
    L(ctx, 'M 50 -90 C 74 -130 80 -162 78 -180', 'rgba(190, 210, 235, .55)', 5, { glow: violet, blur: 10 });
    L(ctx, 'M -52 -104 C -88 -132 -120 -156 -132 -168', 'rgba(190, 210, 235, .45)', 4, { glow: violet, blur: 10 });
    for (var f = 0; f < 4; f++) C(ctx, 58 + f * 8, -112 - f * 20, 3.2, violet, INK, 1.6, { glow: violet, blur: 6 });
    // 衣袍
    P(ctx, 'M -22 -178 C -36 -150 -38 -108 -32 -72 C -38 -44 -34 -16 -26 2 L -12 -12 L -2 6 L 12 -10 L 24 4 L 34 -16 C 32 -52 34 -94 26 -128 C 30 -156 22 -186 6 -202 C -4 -206 -14 -198 -22 -178 Z', G(ctx, -30, -200, 30, 0, [[0, '#6b3b8e'], [0.22, '#3c1f5a'], [0.55, '#211038'], [0.8, '#0e071c'], [1, '#05030b']]), INK, 4.6, { glow: violet, blur: 18 });
    // 中央衣襟
    P(ctx, 'M 2 -190 C 14 -140 16 -60 6 0 L -8 4 C -2 -56 -2 -134 -12 -190 Z', G(ctx, 0, -190, 8, 0, [[0, '#f2e5ff'], [0.3, violet], [0.62, '#5f2c7c'], [1, '#1a0d2e']]), INK, 2.6, { glow: violet, blur: 10 });
    // 胸口熔核
    C(ctx, 8, -128, 30, '#0d0716', INK, 4, { glow: acc, blur: 16 });
    C(ctx, 8, -128, 22, G(ctx, -12, -148, 28, -108, [[0, '#ffffff'], [0.28, '#ffe4ea'], [0.62, acc], [1, '#5a0a22']]), null, 0, { glow: acc, blur: 22 });
    ctx.save(); ctx.fillStyle = '#1c0410'; ctx.beginPath(); ctx.ellipse(8, -128, 4.6, 14, 0, 0, TAU); ctx.fill(); ctx.restore();
    C(ctx, 2, -136, 3.4, 'rgba(255,255,255,.9)', null, 0, {});
    for (var b = 0; b < 8; b++) C(ctx, 8 + Math.cos(b / 8 * TAU) * 30, -128 + Math.sin(b / 8 * TAU) * 30, 3.4, b % 2 ? violet : gold, INK, 1.6, { glow: b % 2 ? violet : gold, blur: 6 });
    // 中脊节段
    for (var seg = 0; seg < 4; seg++) {
      var sy = -88 + seg * 22;
      P(ctx, 'M -14 ' + sy + ' C -4 ' + (sy - 6) + ' 10 ' + (sy - 6) + ' 18 ' + sy + ' L 14 ' + (sy + 10) + ' C 6 ' + (sy + 14) + ' -6 ' + (sy + 14) + ' -16 ' + (sy + 8) + ' Z', G(ctx, 0, sy - 6, 0, sy + 14, [[0, '#e6ecf5'], [0.4, '#6e7c95'], [1, '#1f2438']]), INK, 2.6, { glow: seg % 2 ? violet : acc, blur: 8 });
      C(ctx, 2, sy + 4, 3.4, seg % 2 ? violet : acc, null, 0, { glow: seg % 2 ? violet : acc, blur: 8 });
    }
    // 肩甲
    P(ctx, 'M -34 -186 C -48 -212 -28 -228 -10 -220 L 8 -202 L -2 -178 L -22 -166 Z', G(ctx, -46, -228, 2, -172, [[0, '#e1eaf5'], [0.25, '#7c8ca7'], [0.58, '#3a3f60'], [0.82, '#191a2e'], [1, '#070711']]), INK, 4, { glow: acc, blur: 14 });
    P(ctx, 'M 36 -190 C 54 -214 78 -204 82 -180 L 66 -160 L 40 -160 Z', G(ctx, 80, -210, 40, -160, [[0, '#e1eaf5'], [0.25, '#7c8ca7'], [0.58, '#3a3f60'], [0.82, '#191a2e'], [1, '#070711']]), INK, 4, { glow: violet, blur: 14 });
    C(ctx, -18, -192, 6, acc, INK, 2.4, { glow: acc, blur: 10 });
    C(ctx, 58, -184, 6, violet, INK, 2.4, { glow: violet, blur: 10 });
    // 金属刃翼
    P(ctx, 'M -34 -206 L -98 -250 L -56 -208 L -70 -176 Z', G(ctx, -34, -206, -92, -224, [[0, '#e3ebf5'], [0.4, '#3f4566'], [1, '#0b0c18']]), INK, 3.4, { glow: violet, blur: 10 });
    P(ctx, 'M 84 -204 L 136 -244 L 102 -202 L 112 -172 Z', G(ctx, 84, -204, 128, -222, [[0, '#e3ebf5'], [0.4, '#3f4566'], [1, '#0b0c18']]), INK, 3.4, { glow: violet, blur: 10 });
    // 无面黑铬首
    ctx.save();
    ctx.translate(8, -252);
    // 颈部护环
    P(ctx, 'M -26 24 C -12 40 18 40 32 24 L 34 42 C 18 56 -12 54 -26 42 Z', G(ctx, -26, 24, 32, 54, [[0, '#dfe7f1'], [0.35, '#77839e'], [1, '#181c30']]), INK, 3.4, { glow: violet, blur: 8 });
    // 机械角冠
    P(ctx, 'M -44 -18 L -38 -56 L -20 -32 L -10 -70 L 4 -34 L 18 -76 L 28 -34 L 46 -58 L 46 -18 L 26 -4 L 8 -12 L -8 -2 L -26 -12 Z', G(ctx, 0, -76, 0, -4, [[0, '#f2f6ff'], [0.25, '#8a95b3'], [0.55, '#3d4366'], [0.8, '#1b1c32'], [1, '#08080f']]), INK, 3.8, { glow: violet, blur: 14 });
    [[-38, -56], [-10, -70], [18, -76], [46, -58]].forEach(function (q) { C(ctx, q[0], q[1], 4, gold, INK, 2, { glow: gold, blur: 8 }); });
    // 头壳
    P(ctx, 'M 0 -40 C 28 -40 50 -20 54 10 C 56 34 44 56 28 72 L 14 94 L 2 104 L -12 92 L -28 72 C -44 56 -56 34 -54 10 C -50 -20 -28 -40 0 -40 Z', G(ctx, -50, -40, 50, 104, [[0, '#f3f6ff'], [0.16, '#a0a9c8'], [0.38, '#4c5376'], [0.62, '#22243e'], [0.84, '#0c0c1b'], [1, '#04040b']]), INK, 4.4, { glow: acc, blur: 18 });
    L(ctx, 'M -44 -4 C -38 -28 -20 -40 2 -44', 'rgba(255,255,255,.55)', 3.4, {});
    L(ctx, 'M 46 10 C 50 28 44 46 34 60', 'rgba(178,115,255,.4)', 2.2, { glow: violet, blur: 8 });
    // 中轴透光裂缝
    var fis = 'M 10 -30 L 16 -6 L 2 16 L 15 40 L -2 64 L 9 88';
    L(ctx, fis, '#050308', 8, {});
    L(ctx, fis, acc, 3.2, { glow: acc, blur: 18, alpha: 0.95 });
    L(ctx, fis, 'rgba(255,230,236,.8)', 1.2, { glow: '#ffffff', blur: 6 });
    L(ctx, 'M 4 14 L -14 30 L -8 48 M 14 40 L 34 54 M 4 -10 L -16 -22 L -20 -36', '#1a0710', 3.4, {});
    L(ctx, 'M 4 14 L -14 30 L -8 48 M 14 40 L 34 54', 'rgba(255,86,116,.7)', 1.6, { glow: acc, blur: 8 });
    // 金冠箍
    L(ctx, 'M -42 2 C -22 -12 28 -16 50 2', INK, 10, {});
    L(ctx, 'M -42 2 C -22 -12 28 -16 50 2', gold, 5, { glow: gold, blur: 12 });
    C(ctx, 6, -5, 7, acc, INK, 3, { glow: acc, blur: 12 });
    C(ctx, 6, -5, 2.4, '#ffe6ec', null, 0, {});
    C(ctx, -44, 10, 3.4, gold, INK, 1.8, { glow: gold, blur: 6 });
    C(ctx, 52, 8, 3.4, violet, INK, 1.8, { glow: violet, blur: 6 });
    ctx.restore();
    // 左臂（张开，幽灵爪）
    var idleL = { x: -96, y: -84 }, castL = { x: -122, y: -136 };
    var handL = mixP(idleL, castL, wind * 0.7);
    var ikL = H.ik(-28, -180, handL.x, handL.y, 66, 62, 1);
    bone(ctx, -28, -180, ikL.ex, ikL.ey, 26, 22, G(ctx, -28, -180, ikL.ex, ikL.ey, [[0, '#7040a0'], [0.5, '#331d52'], [1, '#0e0720']]), 4, null);
    bone(ctx, ikL.ex, ikL.ey, ikL.hx, ikL.hy, 22, 18, G(ctx, ikL.ex, ikL.ey, ikL.hx, ikL.hy, [[0, '#e6edf6'], [0.35, '#7c88a5'], [0.7, '#3c2d5d'], [1, '#12091f']]), 4, violet);
    // 手掌与指爪
    C(ctx, ikL.hx, ikL.hy, 14, '#eae0d6', INK, 3.2, {});
    for (var fg = 0; fg < 4; fg++) {
      var fa = -2.1 + fg * 0.36;
      P(ctx, 'M ' + ikL.hx + ' ' + ikL.hy + ' L ' + (ikL.hx + Math.cos(fa) * 38) + ' ' + (ikL.hy + Math.sin(fa) * 38) + ' L ' + (ikL.hx + Math.cos(fa + 0.26) * 16) + ' ' + (ikL.hy + Math.sin(fa + 0.26) * 16 + 8) + ' Z', G(ctx, ikL.hx, ikL.hy, ikL.hx + Math.cos(fa) * 38, ikL.hy + Math.sin(fa) * 38, [[0, '#ffffff'], [0.5, '#e2d5c2'], [1, '#8e7d6c']]), INK, 2.8, {});
    }
    // 右臂与巨镰
    var idleR = { x: 104, y: -146 }, raisedR = { x: 70, y: -214 }, slashR = { x: 140, y: -120 };
    var handR = mixP(idleR, raisedR, wind);
    handR = mixP(handR, slashR, swing);
    var ikR = H.ik(56, -186, handR.x, handR.y, 62, 58, 1);
    bone(ctx, 56, -186, ikR.ex, ikR.ey, 24, 21, G(ctx, 56, -186, ikR.ex, ikR.ey, [[0, '#7040a0'], [0.5, '#331d52'], [1, '#0e0720']]), 4, null);
    bone(ctx, ikR.ex, ikR.ey, ikR.hx, ikR.hy, 21, 18, G(ctx, ikR.ex, ikR.ey, ikR.hx, ikR.hy, [[0, '#e6edf6'], [0.35, '#7c88a5'], [0.7, '#3c2d5d'], [1, '#12091f']]), 4, violet);
    // 镰
    ctx.save();
    ctx.translate(ikR.hx, ikR.hy);
    ctx.rotate(scytheAngle);
    bone(ctx, -128, 128, 70, -170, 14, 11, G(ctx, -120, 120, 70, -170, [[0, '#1a102c'], [0.32, '#4b2c67'], [0.62, '#201233'], [1, '#5a3579']]), 4.6, violet);
    for (var g = 0; g < 3; g++) {
      var gy = 90 - g * 70;
      P(ctx, 'M -9 ' + gy + ' L 9 ' + gy + ' L 9 ' + (gy - 12) + ' L -9 ' + (gy - 12) + ' Z', g % 2 ? gold : '#ff6b8a', INK, 2.2, { glow: g % 2 ? gold : acc, blur: 8 });
    }
    // 巨镰刃
    P(ctx, 'M 66 -168 C 96 -252 36 -320 -82 -326 C -52 -300 -18 -262 0 -216 C -14 -190 -18 -164 -12 -136 C 18 -146 44 -158 66 -168 Z', G(ctx, 70, -168, -80, -322, [[0, '#dbe3f6'], [0.28, '#6a7398'], [0.56, '#2a2848'], [0.8, '#20122f'], [1, '#120c22']]), INK, 5, { glow: violet, blur: 20 });
    L(ctx, 'M 62 -170 C 86 -242 32 -304 -72 -318', acc, 3.4, { glow: acc, blur: 16, alpha: 0.9 });
    L(ctx, 'M 58 -176 C 78 -240 26 -292 -58 -304', 'rgba(255,255,255,.32)', 2, {});
    // 镰刃机械肋
    [[30, -206, -0.9], [-10, -276, -0.2], [-52, -308, 0.4]].forEach(function (q, i) {
      ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate(q[2]);
      P(ctx, 'M -6 -22 L 6 -22 L 6 22 L -6 22 Z', G(ctx, 0, -22, 0, 22, [[0, '#eef3fa'], [0.35, '#7c88a5'], [0.75, '#2c2c48'], [1, '#0a0a16']]), INK, 2.6, {});
      C(ctx, 0, 0, 3, i === 1 ? acc : violet, null, 0, { glow: i === 1 ? acc : violet, blur: 8 });
      ctx.restore();
    });
    // 镰头轴承
    C(ctx, 62, -166, 20, '#161229', INK, 4, { glow: violet, blur: 12 });
    C(ctx, 62, -166, 12, '#4b3d6b', INK, 2.6, {});
    C(ctx, 62, -166, 6, acc, null, 0, { glow: acc, blur: 12 });
    C(ctx, 62, -166, 2.4, '#ffffff', null, 0, {});
    // 镰柄底部
    P(ctx, 'M -128 124 L -146 152 L -122 150 L -106 124 Z', G(ctx, -146, 122, -110, 152, [[0, '#e8d7ff'], [0.5, violet], [1, '#452565']]), INK, 3.2, { glow: violet, blur: 10 });
    ctx.restore();
    C(ctx, ikR.hx, ikR.hy, 12, '#eae0d6', INK, 3.2, {});
    // 王冠暗影与眼眶红光在二阶段更亮
    if (e.phase === 2) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.15 + 0.05 * Math.sin(t * 6);
      var g2 = ctx.createRadialGradient(8, -124, 10, 8, -160, 220);
      g2.addColorStop(0, 'rgba(255, 59, 87, .6)');
      g2.addColorStop(0.5, 'rgba(178, 115, 255, .18)');
      g2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g2; ctx.beginPath(); ctx.ellipse(8, -150, 180, 230, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  };

  A.drawBoss = function (ctx, e, time) {
    var t = e.animT || time || 0;
    if (e.kind === 'colossus') A.drawColossus(ctx, e, t);
    else if (e.kind === 'nightmare') A.drawNightmare(ctx, e, t);
  };
})();
