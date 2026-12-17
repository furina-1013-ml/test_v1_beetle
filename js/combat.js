/* ==========================================================================
   《甲虫冒险》战斗动作库
   每位英雄的攻击模组：连段招式、命中时间、位移、关键帧姿态与特效事件。
   pose 关键帧通道：
     ff/fb 前后脚落点  hip 髋部  hf/hb 前后手目标  wf/wb 武器角度
     lean 躯干前倾  ht 头部倾角  rx/ry 整体视觉位移  pull/arrow 弓弦与箭
   fx 事件由 js/game.js 的定时特效解释器执行；时间单位为秒。
   ========================================================================== */
(function () {
  'use strict';
  var STG = (window.STG = window.STG || {});
  var heroes = {};
  STG.HEROES.forEach(function (h) { heroes[h.id] = h; });

  function mk(base, frames) {
    return frames.map(function (f) {
      var o = { t: f.t };
      for (var k in base) o[k] = Array.isArray(base[k]) ? base[k].slice() : base[k];
      for (var k2 in f) {
        if (k2 === 't') continue;
        o[k2] = Array.isArray(f[k2]) ? f[k2].slice() : f[k2];
      }
      return o;
    });
  }
  function A(at, list) { return { at: at, type: 'arcs', list: list }; }
  function L(at, list) { return { at: at, type: 'lines', list: list }; }
  function S(at, name, opt) { return { at: at, type: 'sfx', name: name, opt: opt || {} }; }
  function Z(at, value) { return { at: at, type: 'shake', value: value }; }
  function FL(at, color, alpha, dur) { return { at: at, type: 'flash', color: color, alpha: alpha, dur: dur }; }
  function GH(at) { return { at: at, type: 'ghost' }; }
  function IM(at, o) { o = o || {}; o.at = at; o.type = 'impact'; return o; }
  function BU(at, o) { o = o || {}; o.at = at; o.type = 'burst'; return o; }
  function SP(at, o) { o = o || {}; o.at = at; o.type = 'sparkFan'; return o; }
  function PE(at, o) { o = o || {}; o.at = at; o.type = 'petal'; return o; }
  function R(at, o) { o = o || {}; o.at = at; o.type = 'ring'; return o; }
  function DU(at, o) { o = o || {}; o.at = at; o.type = 'dust'; return o; }
  function INK(at, o) { o = o || {}; o.at = at; o.type = 'ink'; return o; }
  function CU(at, name, o) { o = o || {}; o.at = at; o.type = 'custom'; o.name = name; return o; }

  var KIT = (STG.COMBAT = STG.COMBAT || {});
  KIT.helpers = { mk: mk };

  /* ======================================================================
     青岚 · 狐耳感应剑机
     刀法：拔刀横切 → 逆袈裟 → 落樱二连 → 燕返挑月 → 风绝居合
     ====================================================================== */
  var Q_BASE = { ff: [18, -8], fb: [-18, -8], hip: [0, -81], hf: [26, -104], hb: [-12, -104], wf: -0.6, wb: -2.2, lean: 2, ht: 0.02, pull: 0.2, arrow: 0, rx: 0, ry: 0 };
  var Q = [
    {
      name: '起风·横切', dur: 0.33, reach: 158, reachBack: 22, heavy: false, knock: 240,
      hits: [{ at: 0.10, dmg: 8, knock: 240, hitstop: 0.030 }],
      chainAt: 0.205, advance: 34, advStart: 0.0, advEnd: 0.13,
      pose: mk(Q_BASE, [
        { t: 0, hf: [18, -110], hb: [-8, -102], wf: -1.15, lean: -2, ht: 0, rx: -4, hip: [0, -80] },
        { t: 0.06, hf: [10, -122], wf: -1.55, lean: -6, ht: -0.02, rx: -8, hip: [-4, -80] },
        { t: 0.10, hf: [52, -106], hb: [-4, -102], wf: 0.74, lean: 10, ht: 0.06, rx: 6, hip: [10, -77], ff: [32, -8], fb: [-24, -8] },
        { t: 0.20, hf: [48, -100], wf: 0.96, lean: 8, ht: 0.03, rx: 4, hip: [8, -78] },
        { t: 0.33, hf: [34, -102], wf: 0.2, lean: 5, rx: 2, hip: [4, -80], ff: [26, -8], fb: [-22, -8], ht: 0.02 }
      ]),
      fx: [
        S(0.01, 'whoosh', { f0: 560, f1: 1500, dur: 0.16, vol: 0.26 }),
        GH(0.055),
        A(0.07, [
          { ox: 12, oy: 102, r: 98, a0: -2.1, a1: -1.0, w: 7, life: 0.12, color: 'A2', sy: 0.8 }
        ]),
        A(0.095, [
          { ox: 16, oy: 101, r: 118, a0: -1.55, a1: 0.55, w: 18, life: 0.22, vr: 210, color: 'A', sy: 0.78 },
          { ox: 16, oy: 98, r: 88, a0: -1.15, a1: 0.25, w: 6, life: 0.19, vr: 160, color: 'W', sy: 0.78 },
          { ox: 10, oy: 102, r: 138, a0: -1.5, a1: 0.45, w: 5, life: 0.25, vr: 240, color: 'A2', sy: 0.74 }
        ]),
        SP(0.10, { ox: 74, oy: 98, color: 'A2', count: 5, spread: 0.9 }),
        PE(0.10, { ox: 42, oy: 86, color: 'A', count: 3, power: 160 }),
        Z(0.10, 3.2)
      ]
    },
    {
      name: '回风·逆袈裟', dur: 0.31, reach: 158, reachBack: 24, heavy: false, knock: 240,
      hits: [{ at: 0.095, dmg: 8, knock: 240, hitstop: 0.030 }],
      chainAt: 0.20, advance: 18, advStart: 0.0, advEnd: 0.12,
      pose: mk(Q_BASE, [
        { t: 0, hf: [44, -96], hb: [-6, -102], wf: 0.86, lean: 6, ht: 0.03, hip: [6, -79], rx: 2, ff: [26, -8], fb: [-22, -8] },
        { t: 0.045, hf: [36, -84], wf: 1.12, lean: 2, ht: 0.05, hip: [2, -76], rx: -2 },
        { t: 0.095, hf: [50, -126], hb: [-4, -100], wf: -1.32, lean: 10, ht: -0.04, hip: [10, -80], rx: 6, ff: [30, -8], fb: [-24, -8] },
        { t: 0.20, hf: [38, -134], wf: -1.7, lean: 8, ht: -0.02, hip: [8, -81], rx: 4 },
        { t: 0.31, hf: [32, -112], wf: -0.9, lean: 4, hip: [4, -81], rx: 2, ff: [24, -8], fb: [-20, -8], ht: 0.02 }
      ]),
      fx: [
        S(0.005, 'whoosh', { f0: 620, f1: 1650, dur: 0.15, vol: 0.24 }),
        GH(0.075),
        A(0.088, [
          { ox: 14, oy: 103, r: 120, a0: 0.98, a1: -1.52, w: 16, life: 0.22, vr: 210, color: 'A', sy: 0.82 },
          { ox: 14, oy: 100, r: 90, a0: 0.78, a1: -1.2, w: 6, life: 0.19, vr: 160, color: 'W', sy: 0.82 },
          { ox: 10, oy: 104, r: 142, a0: 1.05, a1: -1.65, w: 5, life: 0.25, vr: 240, color: 'A2', sy: 0.76 }
        ]),
        SP(0.095, { ox: 64, oy: 118, color: 'A2', count: 4, spread: 0.8 }),
        PE(0.095, { ox: 40, oy: 108, color: 'A2', count: 3, power: 180 }),
        Z(0.095, 3.2)
      ]
    },
    {
      name: '落樱·二连', dur: 0.39, reach: 160, reachBack: 20, heavy: false, knock: 190,
      hits: [{ at: 0.10, dmg: 5, knock: 150, hitstop: 0.022 }, { at: 0.205, dmg: 5, knock: 210, hitstop: 0.026 }],
      chainAt: 0.285, advance: 24, advStart: 0.0, advEnd: 0.17,
      pose: mk(Q_BASE, [
        { t: 0, hf: [28, -112], hb: [-12, -104], wf: -1.1, lean: 0, ht: 0.02, hip: [0, -80], rx: 0 },
        { t: 0.05, hf: [12, -122], wf: -1.65, lean: -5, ht: -0.02, hip: [-4, -80], rx: -6 },
        { t: 0.10, hf: [52, -100], hb: [-4, -102], wf: 0.45, lean: 9, ht: 0.05, hip: [8, -77], rx: 4, ff: [30, -8], fb: [-24, -8] },
        { t: 0.16, hf: [26, -120], wf: -1.25, lean: 2, ht: -0.02, hip: [4, -80], rx: 2 },
        { t: 0.205, hf: [48, -92], hb: [-4, -100], wf: 0.92, lean: 10, ht: 0.06, hip: [10, -76], rx: 6, ff: [32, -8], fb: [-26, -8] },
        { t: 0.30, hf: [40, -100], wf: 0.5, lean: 6, ht: 0.03, hip: [8, -79], rx: 3 },
        { t: 0.39, hf: [32, -106], wf: -0.2, lean: 4, hip: [4, -80], rx: 1, ht: 0.02 }
      ]),
      fx: [
        S(0.005, 'whoosh', { f0: 500, f1: 1450, dur: 0.2, vol: 0.24 }),
        GH(0.085), GH(0.19),
        A(0.095, [
          { ox: 16, oy: 100, r: 104, a0: -1.5, a1: 0.55, w: 14, life: 0.2, vr: 180, color: 'A', sy: 0.8 },
          { ox: 16, oy: 98, r: 79, a0: -1.15, a1: 0.3, w: 5, life: 0.17, vr: 140, color: 'W', sy: 0.8 }
        ]),
        SP(0.10, { ox: 68, oy: 98, color: 'A2', count: 4, spread: 0.8 }),
        PE(0.10, { ox: 40, oy: 90, color: 'A', count: 2, power: 150 }),
        Z(0.10, 2.6),
        A(0.20, [
          { ox: 14, oy: 97, r: 114, a0: 0.9, a1: -1.3, w: 14, life: 0.2, vr: 190, color: 'A2', sy: 0.8 },
          { ox: 14, oy: 95, r: 86, a0: 0.65, a1: -1.0, w: 5, life: 0.17, vr: 150, color: 'W', sy: 0.8 },
          { ox: 8, oy: 100, r: 138, a0: 0.85, a1: -1.45, w: 4, life: 0.23, vr: 220, color: 'A', sy: 0.74 }
        ]),
        SP(0.205, { ox: 66, oy: 94, color: 'A', count: 5, spread: 0.9 }),
        PE(0.205, { ox: 38, oy: 82, color: 'A2', count: 4, power: 200 }),
        Z(0.205, 3.4)
      ]
    },
    {
      name: '燕返·挑月', dur: 0.47, reach: 166, reachBack: 38, heavy: false, knock: 320,
      hits: [{ at: 0.155, dmg: 9, knock: 320, hitstop: 0.038 }],
      chainAt: 0.36, advance: 28, advStart: 0.03, advEnd: 0.18,
      pose: mk(Q_BASE, [
        { t: 0, hip: [0, -74], hf: [20, -88], hb: [-14, -98], wf: 0.6, lean: 4, ht: 0.04, ff: [22, -8], fb: [-22, -8], rx: 0 },
        { t: 0.075, hip: [-4, -66], hf: [10, -76], wf: 1.0, lean: 0, ht: 0.08, rx: -4 },
        { t: 0.155, hip: [8, -86], hf: [46, -126], hb: [-4, -100], wf: -1.42, lean: 12, ht: -0.05, rx: 8, ry: -8, ff: [28, -16], fb: [-22, -8] },
        { t: 0.25, hip: [10, -88], hf: [36, -142], wf: -1.9, lean: 8, ht: -0.02, rx: 10, ry: -14, ff: [26, -22], fb: [-24, -12] },
        { t: 0.36, hip: [6, -78], hf: [40, -112], wf: -0.7, lean: 5, ht: 0.03, rx: 4, ry: 0, ff: [26, -8], fb: [-22, -8] },
        { t: 0.47, hf: [32, -104], wf: -0.35, lean: 3, hip: [4, -81], rx: 1, ht: 0.02 }
      ]),
      fx: [
        S(0.005, 'whoosh', { f0: 420, f1: 1200, dur: 0.18, vol: 0.2 }),
        GH(0.13), GH(0.235),
        A(0.14, [
          { ox: 14, oy: 111, r: 128, a0: 1.02, a1: -1.55, w: 18, life: 0.28, vr: 250, color: 'A', sy: 0.86 },
          { ox: 14, oy: 109, r: 96, a0: 0.78, a1: -1.25, w: 6, life: 0.23, vr: 180, color: 'W', sy: 0.86 },
          { ox: 8, oy: 114, r: 152, a0: 1.15, a1: -1.7, w: 6, life: 0.31, vr: 280, color: 'A2', sy: 0.76 }
        ]),
        L(0.15, [
          { ox: 20, oy: 108, len: 140, angle: -1.05, w: 5, life: 0.2, color: 'A2' }
        ]),
        SP(0.16, { ox: 74, oy: 122, color: 'A2', count: 7, spread: 1.0 }),
        IM(0.16, { ox: 68, oy: 126, size: 62, color: 'A2' }),
        PE(0.16, { ox: 42, oy: 108, color: 'A2', count: 7, power: 240 }),
        PE(0.24, { ox: 14, oy: 60, color: 'A', count: 4, power: 160 }),
        Z(0.155, 5.5),
        S(0.37, 'land', {})
      ]
    },
    {
      name: '风绝·居合', dur: 0.82, reach: 214, reachBack: 60, heavy: true, knock: 420,
      hits: [{ at: 0.315, dmg: 8, knock: 220, hitstop: 0.045 }, { at: 0.36, dmg: 6, knock: 300, hitstop: 0.036 }, { at: 0.395, dmg: 8, knock: 560, hitstop: 0.065 }],
      chainAt: 0.82, advance: 74, advStart: 0.235, advEnd: 0.385,
      pose: mk(Q_BASE, [
        { t: 0, hip: [-6, -72], hf: [4, -92], hb: [-18, -100], wf: 1.2, lean: -4, ht: 0.05, rx: -8, ff: [20, -8], fb: [-26, -8] },
        { t: 0.14, hip: [-10, -64], hf: [-2, -86], wf: 1.78, lean: -8, ht: 0.08, rx: -14, ff: [22, -8], fb: [-28, -8] },
        { t: 0.24, hip: [6, -70], hf: [18, -98], wf: 0.95, lean: 0, ht: 0.02, rx: -4 },
        { t: 0.32, hip: [24, -76], hf: [64, -108], hb: [-8, -98], wf: -1.25, lean: 16, ht: -0.06, rx: 14, ry: -4, ff: [38, -8], fb: [-26, -8] },
        { t: 0.40, hip: [22, -78], hf: [58, -128], wf: -1.82, lean: 12, ht: -0.02, rx: 12, ry: -2 },
        { t: 0.55, hip: [16, -80], hf: [46, -120], wf: -1.1, lean: 8, ht: 0.02, rx: 8, ry: 0 },
        { t: 0.82, hip: [6, -81], hf: [32, -106], wf: -0.45, lean: 4, ht: 0.02, rx: 2, ff: [24, -8], fb: [-20, -8] }
      ]),
      fx: [
        S(0.02, 'whoosh', { f0: 180, f1: 520, dur: 0.5, vol: 0.16 }),
        A(0.16, [
          { ox: -8, oy: 86, r: 62, a0: -2.8, a1: -1.35, w: 5, life: 0.28, vr: 120, color: 'A2', sy: 0.8 }
        ]),
        GH(0.265), GH(0.31), GH(0.35), GH(0.385),
        A(0.315, [
          { ox: 12, oy: 100, r: 190, a0: 1.5, a1: -1.22, w: 26, life: 0.34, vr: 430, color: 'A', sy: 0.8 },
          { ox: 12, oy: 100, r: 146, a0: 1.15, a1: -1.0, w: 8, life: 0.28, vr: 340, color: 'W', sy: 0.8 },
          { ox: 4, oy: 104, r: 224, a0: 1.62, a1: -1.35, w: 9, life: 0.42, vr: 500, color: 'A2', sy: 0.74 }
        ]),
        L(0.318, [
          { ox: 22, oy: 100, len: 330, angle: -0.14, w: 10, life: 0.26, color: 'A2' },
          { ox: 30, oy: 100, len: 290, angle: -0.14, w: 4, life: 0.24, color: 'W' }
        ]),
        SP(0.325, { ox: 130, oy: 102, color: 'A2', count: 14, spread: 1.25 }),
        SP(0.36, { ox: 100, oy: 62, color: 'A', count: 8, spread: 1.4 }),
        PE(0.32, { ox: 40, oy: 100, color: 'A', count: 12, power: 480 }),
        PE(0.36, { ox: 86, oy: 88, color: 'A2', count: 8, power: 360 }),
        R(0.32, { ox: 60, radius: 180, color: 'A', life: 0.46, width: 6 }),
        DU(0.32, { ox: 60, count: 10 }),
        IM(0.36, { ox: 120, oy: 100, size: 110, color: 'A2' }),
        FL(0.31, '#ffffff', 0.16, 0.24),
        Z(0.315, 10.5),
        Z(0.36, 7),
        S(0.315, 'slash', { vol: 0.55 })
      ]
    }
  ];
  /* ======================================================================
     磐岩 · 镇岳重装机甲
     拳法：崩拳直刺 → 摆拳横锤 → 靠山铁肘 → 炮拳连环 → 崩山陨星
     ====================================================================== */
  var P_BASE = { ff: [20, -8], fb: [-20, -8], hip: [0, -80], hf: [26, -104], hb: [-12, -104], wf: -0.55, wb: -2.2, lean: 3, ht: 0.03, pull: 0.2, arrow: 0, rx: 0, ry: 0 };
  var P = [
    {
      name: '崩拳·直刺', dur: 0.33, reach: 130, reachBack: 24, heavy: false, knock: 250,
      hits: [{ at: 0.10, dmg: 8, knock: 250, hitstop: 0.032 }],
      chainAt: 0.20, advance: 28, advStart: 0.01, advEnd: 0.11,
      pose: mk(P_BASE, [
        { t: 0, hip: [0, -79], hf: [18, -108], hb: [-16, -102], lean: -2, rx: -3, ff: [20, -8], fb: [-20, -8], ht: 0.02 },
        { t: 0.055, hip: [-4, -77], hf: [6, -108], hb: [-18, -100], lean: -7, rx: -6, ht: 0.03 },
        { t: 0.10, hip: [12, -79], hf: [86, -108], hb: [-6, -106], lean: 14, rx: 8, ff: [34, -8], fb: [-26, -8], ht: 0.05 },
        { t: 0.19, hip: [12, -79], hf: [82, -110], hb: [-4, -104], lean: 12, rx: 7 },
        { t: 0.33, hip: [4, -81], hf: [40, -104], hb: [-12, -104], lean: 4, rx: 2, ff: [24, -8], fb: [-20, -8], ht: 0.03 }
      ]),
      fx: [
        S(0.01, 'whoosh', { f0: 190, f1: 100, dur: 0.16, vol: 0.3 }),
        GH(0.06),
        L(0.095, [
          { ox: 30, oy: 108, len: 76, angle: 0, w: 7, life: 0.14, color: 'A2' },
          { ox: 24, oy: 98, len: 58, angle: 0, w: 5, life: 0.12, color: 'A' }
        ]),
        IM(0.10, { ox: 74, oy: 107, size: 52, color: 'A2' }),
        SP(0.10, { ox: 76, oy: 107, color: 'A', count: 5, spread: 0.55 }),
        BU(0.10, { ox: 70, oy: 104, color: 'A2', count: 5, power: 0.7 }),
        R(0.10, { ox: 40, radius: 50, color: 'A', life: 0.3, width: 4 }),
        Z(0.10, 3.2)
      ]
    },
    {
      name: '摆拳·横锤', dur: 0.35, reach: 134, reachBack: 32, heavy: false, knock: 260,
      hits: [{ at: 0.105, dmg: 8, knock: 260, hitstop: 0.032 }],
      chainAt: 0.215, advance: 16, advStart: 0.02, advEnd: 0.13,
      pose: mk(P_BASE, [
        { t: 0, hip: [2, -80], hf: [30, -104], hb: [-12, -104], lean: 2, rx: 0, ht: 0.02 },
        { t: 0.05, hip: [-4, -78], hf: [2, -96], hb: [-16, -104], lean: -6, rx: -5, ht: 0.04 },
        { t: 0.105, hip: [14, -78], hf: [70, -94], hb: [-10, -112], lean: 14, rx: 8, ff: [32, -8], fb: [-26, -8], ht: 0.05 },
        { t: 0.19, hip: [14, -78], hf: [38, -84], hb: [-6, -112], lean: 16, rx: 7, ht: 0.04 },
        { t: 0.35, hip: [4, -81], hf: [36, -104], hb: [-12, -104], lean: 4, rx: 2, ff: [24, -8], fb: [-20, -8], ht: 0.03 }
      ]),
      fx: [
        S(0.005, 'whoosh', { f0: 210, f1: 95, dur: 0.18, vol: 0.3 }),
        GH(0.08),
        A(0.095, [
          { ox: 10, oy: 98, r: 98, a0: -0.5, a1: 0.75, w: 15, life: 0.2, vr: 230, color: 'A', sy: 0.85 },
          { ox: 10, oy: 96, r: 72, a0: -0.35, a1: 0.55, w: 5, life: 0.17, vr: 170, color: 'W', sy: 0.85 }
        ]),
        SP(0.105, { ox: 68, oy: 96, color: 'A2', count: 6, spread: 0.75 }),
        IM(0.105, { ox: 68, oy: 96, size: 50, color: 'A' }),
        BU(0.105, { ox: 66, oy: 96, color: 'A2', count: 5, power: 0.75 }),
        Z(0.105, 4)
      ]
    },
    {
      name: '靠山·铁肘', dur: 0.44, reach: 140, reachBack: 26, heavy: false, knock: 280,
      hits: [{ at: 0.09, dmg: 4, knock: 100, hitstop: 0.022 }, { at: 0.19, dmg: 6, knock: 290, hitstop: 0.036 }],
      chainAt: 0.31, advance: 22, advStart: 0.01, advEnd: 0.17,
      pose: mk(P_BASE, [
        { t: 0, hip: [0, -76], hf: [26, -100], hb: [-12, -100], lean: 0, rx: 0, ht: 0.03 },
        { t: 0.055, hip: [-2, -74], hf: [6, -102], hb: [-18, -98], lean: -4, rx: -4, ht: 0.04 },
        { t: 0.09, hip: [12, -75], hf: [52, -104], hb: [-4, -108], lean: 14, rx: 8, ff: [30, -8], fb: [-24, -8], ht: 0.06 },
        { t: 0.15, hip: [8, -74], hf: [38, -108], hb: [-2, -112], lean: 8, rx: 4 },
        { t: 0.19, hip: [16, -76], hf: [74, -112], hb: [-8, -110], lean: 18, rx: 10, ff: [34, -8], fb: [-28, -8], ht: 0.05 },
        { t: 0.30, hip: [14, -77], hf: [64, -108], lean: 12, rx: 8, ht: 0.04 },
        { t: 0.44, hip: [4, -81], hf: [36, -104], hb: [-12, -104], lean: 4, rx: 2, ff: [24, -8], fb: [-20, -8], ht: 0.03 }
      ]),
      fx: [
        S(0.005, 'whoosh', { f0: 180, f1: 110, dur: 0.16, vol: 0.28 }),
        GH(0.07), GH(0.17),
        IM(0.085, { ox: 50, oy: 103, size: 42, color: 'A2' }),
        SP(0.09, { ox: 52, oy: 102, color: 'A', count: 4, spread: 0.6 }),
        L(0.185, [
          { ox: 34, oy: 108, len: 94, angle: -0.03, w: 9, life: 0.16, color: 'A' },
          { ox: 34, oy: 108, len: 74, angle: -0.03, w: 4, life: 0.14, color: 'W' }
        ]),
        IM(0.19, { ox: 78, oy: 110, size: 68, color: 'A2' }),
        SP(0.19, { ox: 80, oy: 110, color: 'A2', count: 8, spread: 0.8 }),
        BU(0.19, { ox: 74, oy: 108, color: 'A', count: 8, power: 0.95 }),
        R(0.19, { ox: 44, radius: 86, color: 'A2', life: 0.36, width: 5 }),
        Z(0.09, 3.2), Z(0.19, 5.6), S(0.18, 'slash', { vol: 0.34 })
      ]
    },
    {
      name: '炮拳·连环', dur: 0.54, reach: 142, reachBack: 26, heavy: false, knock: 240,
      hits: [{ at: 0.07, dmg: 5, knock: 70, hitstop: 0.018 }, { at: 0.14, dmg: 5, knock: 70, hitstop: 0.018 }, { at: 0.22, dmg: 6, knock: 240, hitstop: 0.030 }],
      chainAt: 0.43, advance: 18, advStart: 0.01, advEnd: 0.23,
      pose: mk(P_BASE, [
        { t: 0, hip: [0, -80], hf: [24, -106], hb: [-14, -104], lean: 0, rx: 0, ht: 0.03 },
        { t: 0.04, hip: [-4, -79], hf: [8, -106], hb: [-18, -102], lean: -4, rx: -4 },
        { t: 0.07, hip: [10, -80], hf: [82, -108], hb: [-12, -100], lean: 12, rx: 6, ff: [30, -8], fb: [-24, -8], ht: 0.05 },
        { t: 0.105, hip: [4, -80], hf: [36, -104], hb: [-4, -108], lean: 4, rx: 2 },
        { t: 0.14, hip: [14, -80], hf: [40, -110], hb: [74, -102], lean: 14, rx: 8, ff: [32, -8], fb: [-26, -8], ht: 0.06 },
        { t: 0.18, hip: [6, -80], hf: [26, -106], hb: [-2, -104], lean: 4, rx: 2, ht: 0.03 },
        { t: 0.22, hip: [18, -81], hf: [84, -110], hb: [72, -108], lean: 16, rx: 10, ff: [34, -8], fb: [-28, -8], ht: 0.05 },
        { t: 0.36, hip: [16, -81], hf: [72, -108], hb: [60, -106], lean: 12, rx: 8 },
        { t: 0.54, hip: [4, -81], hf: [38, -104], hb: [-12, -104], lean: 4, rx: 2, ff: [24, -8], fb: [-20, -8], ht: 0.03 }
      ]),
      fx: [
        S(0.005, 'whoosh', { f0: 200, f1: 120, dur: 0.14, vol: 0.25 }),
        S(0.105, 'whoosh', { f0: 220, f1: 130, dur: 0.13, vol: 0.22 }),
        S(0.185, 'whoosh', { f0: 180, f1: 90, dur: 0.16, vol: 0.3 }),
        GH(0.06), GH(0.13), GH(0.21),
        IM(0.065, { ox: 72, oy: 106, size: 34, color: 'A2' }),
        IM(0.135, { ox: 66, oy: 100, size: 34, color: 'A' }),
        SP(0.07, { ox: 74, oy: 106, color: 'A', count: 3, spread: 0.4 }),
        SP(0.14, { ox: 68, oy: 100, color: 'A2', count: 3, spread: 0.4 }),
        IM(0.22, { ox: 78, oy: 108, size: 56, color: 'A2' }),
        SP(0.22, { ox: 82, oy: 108, color: 'A2', count: 7, spread: 0.7 }),
        BU(0.22, { ox: 74, oy: 106, color: 'A', count: 7, power: 0.85 }),
        A(0.22, [{ ox: 16, oy: 104, r: 88, a0: -0.6, a1: 0.6, w: 12, life: 0.2, vr: 200, color: 'A', sy: 0.85 }]),
        R(0.22, { ox: 40, radius: 78, color: 'A', life: 0.34, width: 5 }),
        Z(0.07, 2.4), Z(0.14, 2.4), Z(0.22, 5.2)
      ]
    },
    {
      name: '崩山·陨星', dur: 0.88, reach: 190, reachBack: 170, heavy: true, knock: 600, allSides: true,
      hits: [{ at: 0.31, dmg: 8, knock: 180, hitstop: 0.038, shake: 9 }, { at: 0.38, dmg: 9, knock: 260, hitstop: 0.036, shake: 8 }, { at: 0.45, dmg: 10, knock: 620, hitstop: 0.072, shake: 12 }],
      chainAt: 0.88, advance: 48, advStart: 0.27, advEnd: 0.44,
      pose: mk(P_BASE, [
        { t: 0, hip: [-4, -70], hf: [10, -88], hb: [-18, -96], lean: -2, rx: -4, ff: [22, -8], fb: [-26, -8], ht: 0.05 },
        { t: 0.16, hip: [-8, -62], hf: [-2, -78], hb: [-22, -88], lean: -6, rx: -8, ht: 0.08 },
        { t: 0.28, hip: [2, -88], hf: [28, -140], hb: [-8, -134], lean: 6, rx: 4, ry: -42, ff: [24, -30], fb: [-22, -26], ht: -0.02 },
        { t: 0.34, hip: [14, -68], hf: [40, -62], hb: [14, -58], lean: 14, rx: 10, ry: 0, ff: [34, -8], fb: [-28, -8], ht: 0.1 },
        { t: 0.42, hip: [10, -70], hf: [44, -70], hb: [12, -68], lean: 12, rx: 8, ht: 0.06 },
        { t: 0.60, hip: [8, -74], hf: [40, -84], hb: [4, -82], lean: 8, rx: 5, ht: 0.04 },
        { t: 0.88, hip: [4, -81], hf: [34, -102], hb: [-12, -104], lean: 4, rx: 2, ff: [24, -8], fb: [-20, -8], ht: 0.03 }
      ]),
      fx: [
        S(0.02, 'whoosh', { f0: 150, f1: 70, dur: 0.45, vol: 0.18 }),
        GH(0.26), GH(0.32), GH(0.38),
        A(0.30, [
          { ox: 0, oy: 70, r: 72, a0: -2.7, a1: -1.2, w: 6, life: 0.2, color: 'A2', sy: 0.9 }
        ]),
        R(0.335, { ox: 42, radius: 200, color: 'A', life: 0.52, width: 8 }),
        R(0.36, { ox: 42, radius: 122, color: 'A2', life: 0.42, width: 5 }),
        { at: 0.335, type: 'crack', ox: 36, count: 9, width: 5, color: 'A2', life: 0.72 },
        { at: 0.35, type: 'crack', ox: 90, count: 5, width: 3.5, color: 'A', life: 0.6 },
        DU(0.34, { ox: 40, count: 18 }),
        IM(0.34, { ox: 52, oy: 24, size: 132, color: 'A2' }),
        BU(0.34, { ox: 52, oy: 16, color: 'A', count: 16, power: 1.25, up: true }),
        L(0.335, [
          { ox: 20, oy: 26, len: 250, angle: 0, w: 11, life: 0.24, color: 'A2' },
          { ox: 10, oy: 18, len: 190, angle: 0, w: 5, life: 0.2, color: 'W' },
          { ox: 10, oy: 26, len: 160, angle: Math.PI, w: 8, life: 0.2, color: 'A' }
        ]),
        SP(0.34, { ox: 60, oy: 26, color: 'A2', count: 14, spread: 2.6 }),
        R(0.40, { ox: 112, radius: 152, color: 'A', life: 0.44, width: 6 }),
        { at: 0.40, type: 'crack', ox: 112, count: 6, width: 4, color: 'A', life: 0.6 },
        DU(0.40, { ox: 112, count: 12 }),
        IM(0.40, { ox: 134, oy: 22, size: 82, color: 'A' }),
        BU(0.40, { ox: 118, oy: 18, color: 'A2', count: 10, power: 1.0, up: true }),
        R(0.465, { ox: 170, radius: 128, color: 'A2', life: 0.4, width: 5 }),
        { at: 0.46, type: 'crack', ox: 170, count: 6, width: 4, color: 'A2', life: 0.6 },
        DU(0.46, { ox: 170, count: 10 }),
        IM(0.46, { ox: 182, oy: 22, size: 70, color: 'A2' }),
        FL(0.335, '#ffcf8a', 0.2, 0.26),
        FL(0.46, '#ffcf8a', 0.12, 0.2),
        Z(0.335, 12.5), Z(0.40, 8), Z(0.46, 9.5),
        S(0.335, 'explosion', { vol: 0.62 })
      ]
    }
  ];
  if (heroes.panyan) heroes.panyan.attacks = P;

  /* ======================================================================
     赤羽 · 隼羽长枪机甲
     枪法：穿云刺 → 盘龙扫 → 挑星 → 梨花三叠 → 龙牙破军
     ====================================================================== */
  var C_BASE = { ff: [20, -8], fb: [-20, -8], hip: [0, -81], hf: [26, -104], hb: [-2, -100], wf: -0.32, wb: -2.2, lean: 2, ht: 0.03, pull: 0.2, arrow: 0, rx: 0, ry: 0 };
  var C = [
    {
      name: '穿云刺', dur: 0.34, reach: 212, reachBack: 20, heavy: false, knock: 260,
      hits: [{ at: 0.10, dmg: 8, knock: 260, hitstop: 0.032 }],
      chainAt: 0.21, advance: 52, advStart: 0.01, advEnd: 0.13,
      pose: mk(C_BASE, [
        { t: 0, hip: [-2, -80], hf: [22, -106], hb: [-4, -100], wf: -0.38, lean: 0, rx: -4, ht: 0.03, ff: [20, -8], fb: [-22, -8] },
        { t: 0.05, hip: [-6, -78], hf: [8, -106], hb: [-8, -100], wf: -0.5, lean: -4, rx: -8, ht: 0.04 },
        { t: 0.10, hip: [14, -78], hf: [56, -105], hb: [6, -102], wf: -0.04, lean: 14, rx: 10, ff: [34, -8], fb: [-26, -8], ht: 0.05 },
        { t: 0.19, hip: [14, -79], hf: [60, -105], hb: [8, -102], wf: -0.02, lean: 12, rx: 9, ht: 0.04 },
        { t: 0.34, hip: [4, -81], hf: [34, -104], hb: [-2, -100], wf: -0.3, lean: 4, rx: 2, ff: [24, -8], fb: [-20, -8], ht: 0.03 }
      ]),
      fx: [
        S(0.005, 'whoosh', { f0: 300, f1: 1900, dur: 0.16, vol: 0.3 }),
        GH(0.06), GH(0.09),
        L(0.095, [
          { ox: 44, oy: 104, len: 210, angle: 0, w: 8, life: 0.17, color: 'A' },
          { ox: 50, oy: 104, len: 178, angle: 0, w: 3, life: 0.15, color: 'W' }
        ]),
        A(0.095, [
          { ox: 20, oy: 104, r: 116, a0: -0.32, a1: 0.32, w: 13, life: 0.19, vr: 150, color: 'A', sy: 0.7 },
          { ox: 20, oy: 104, r: 86, a0: -0.22, a1: 0.22, w: 5, life: 0.16, vr: 130, color: 'W', sy: 0.7 }
        ]),
        IM(0.10, { ox: 168, oy: 104, size: 56, color: 'A2' }),
        SP(0.10, { ox: 130, oy: 104, color: 'A2', count: 6, spread: 0.45 }),
        PE(0.10, { ox: 110, oy: 104, color: 'A', count: 4, power: 220 }),
        Z(0.10, 3.6), S(0.095, 'slash', { vol: 0.3 })
      ]
    },
    {
      name: '盘龙扫', dur: 0.38, reach: 196, reachBack: 74, heavy: false, knock: 290,
      hits: [{ at: 0.115, dmg: 9, knock: 290, hitstop: 0.034 }],
      chainAt: 0.25, advance: 22, advStart: 0.02, advEnd: 0.15,
      pose: mk(C_BASE, [
        { t: 0, hip: [0, -81], hf: [26, -104], hb: [-2, -100], wf: 0.25, lean: 0, rx: 0, ht: 0.03 },
        { t: 0.05, hip: [-6, -80], hf: [10, -104], hb: [-8, -98], wf: 0.85, lean: -5, rx: -5, ht: 0.04 },
        { t: 0.115, hip: [10, -80], hf: [46, -106], hb: [4, -102], wf: -0.62, lean: 12, rx: 8, ff: [32, -8], fb: [-24, -8], ht: 0.05 },
        { t: 0.22, hip: [12, -81], hf: [52, -108], hb: [6, -102], wf: -0.95, lean: 10, rx: 8, ht: 0.04 },
        { t: 0.38, hip: [4, -81], hf: [34, -104], hb: [-2, -100], wf: -0.34, lean: 4, rx: 2, ff: [24, -8], fb: [-20, -8], ht: 0.03 }
      ]),
      fx: [
        S(0.005, 'whoosh', { f0: 230, f1: 1500, dur: 0.22, vol: 0.3 }),
        GH(0.075), GH(0.12),
        A(0.11, [
          { ox: 8, oy: 99, r: 158, a0: 0.58, a1: -1.06, w: 22, life: 0.3, vr: 300, color: 'A', sy: 0.78 },
          { ox: 8, oy: 99, r: 122, a0: 0.4, a1: -0.86, w: 6, life: 0.25, vr: 230, color: 'W', sy: 0.78 },
          { ox: 2, oy: 103, r: 190, a0: 0.66, a1: -1.16, w: 7, life: 0.34, vr: 340, color: 'A2', sy: 0.72 },
          { ox: 0, oy: 94, r: 142, a0: 0.52, a1: -0.7, w: 12, life: 0.26, vr: 260, color: 'A2', dir: -1, sy: 0.74 }
        ]),
        L(0.112, [
          { ox: 56, oy: 104, len: 234, angle: 0, w: 7, life: 0.2, color: 'A2' },
          { ox: 40, oy: 98, len: 184, angle: 0.03, w: 3, life: 0.18, color: 'W' }
        ]),
        IM(0.115, { ox: 122, oy: 98, size: 68, color: 'A' }),
        SP(0.115, { ox: 122, oy: 98, color: 'A2', count: 6, spread: 1.0 }),
        PE(0.115, { ox: 80, oy: 96, color: 'A2', count: 6, power: 260 }),
        R(0.115, { ox: 60, radius: 110, color: 'A', life: 0.36, width: 5 }),
        Z(0.115, 4.8), S(0.11, 'slash', { vol: 0.34 })
      ]
    },
    {
      name: '挑星', dur: 0.40, reach: 204, reachBack: 30, heavy: false, knock: 330,
      hits: [{ at: 0.12, dmg: 9, knock: 330, hitstop: 0.038 }],
      chainAt: 0.27, advance: 24, advStart: 0.01, advEnd: 0.15,
      pose: mk(C_BASE, [
        { t: 0, hip: [0, -74], hf: [20, -92], hb: [-4, -96], wf: 0.7, lean: 4, rx: 0, ht: 0.04, ff: [22, -8], fb: [-22, -8] },
        { t: 0.06, hip: [-4, -68], hf: [10, -82], hb: [-8, -92], wf: 1.05, lean: 0, rx: -3, ht: 0.06 },
        { t: 0.12, hip: [8, -86], hf: [46, -128], hb: [4, -106], wf: -1.25, lean: 12, rx: 8, ry: -6, ff: [28, -12], fb: [-22, -8], ht: -0.04 },
        { t: 0.23, hip: [10, -88], hf: [36, -142], hb: [2, -108], wf: -1.65, lean: 8, rx: 9, ry: -10, ff: [26, -18], fb: [-24, -10], ht: -0.02 },
        { t: 0.32, hip: [6, -78], hf: [40, -112], hb: [0, -102], wf: -0.65, lean: 5, rx: 4, ry: 0, ff: [26, -8], fb: [-22, -8], ht: 0.03 },
        { t: 0.40, hip: [4, -81], hf: [34, -104], hb: [-2, -100], wf: -0.34, lean: 3, rx: 1, ht: 0.03 }
      ]),
      fx: [
        S(0.005, 'whoosh', { f0: 240, f1: 1300, dur: 0.2, vol: 0.28 }),
        GH(0.10), GH(0.20),
        A(0.105, [
          { ox: 10, oy: 110, r: 168, a0: 1.05, a1: -1.45, w: 22, life: 0.32, vr: 300, color: 'A', sy: 0.8 },
          { ox: 10, oy: 108, r: 128, a0: 0.82, a1: -1.18, w: 6, life: 0.27, vr: 240, color: 'W', sy: 0.8 },
          { ox: 2, oy: 114, r: 202, a0: 1.18, a1: -1.58, w: 7, life: 0.36, vr: 340, color: 'A2', sy: 0.72 }
        ]),
        L(0.112, [
          { ox: 30, oy: 108, len: 170, angle: -0.95, w: 6, life: 0.2, color: 'A2' },
          { ox: 24, oy: 108, len: 130, angle: -0.95, w: 3, life: 0.18, color: 'W' }
        ]),
        IM(0.12, { ox: 112, oy: 132, size: 72, color: 'A2' }),
        SP(0.12, { ox: 92, oy: 128, color: 'A2', count: 8, spread: 0.95 }),
        PE(0.12, { ox: 72, oy: 112, color: 'A', count: 7, power: 280 }),
        PE(0.22, { ox: 20, oy: 70, color: 'A2', count: 4, power: 180 }),
        DU(0.31, { ox: 20, count: 7 }),
        R(0.31, { ox: 24, radius: 76, color: 'A', life: 0.3, width: 4 }),
        Z(0.12, 5.8), S(0.31, 'land', {})
      ]
    },
    {
      name: '梨花·三叠', dur: 0.58, reach: 220, reachBack: 20, heavy: false, knock: 280,
      hits: [{ at: 0.08, dmg: 4, knock: 70, hitstop: 0.018 }, { at: 0.15, dmg: 4, knock: 80, hitstop: 0.018 }, { at: 0.255, dmg: 6, knock: 280, hitstop: 0.034 }],
      chainAt: 0.45, advance: 36, advStart: 0.02, advEnd: 0.28,
      pose: mk(C_BASE, [
        { t: 0, hip: [-4, -79], hf: [16, -106], hb: [-4, -100], wf: -0.46, lean: 0, rx: -4, ht: 0.03 },
        { t: 0.045, hip: [-8, -78], hf: [6, -106], hb: [-10, -100], wf: -0.52, lean: -4, rx: -8 },
        { t: 0.08, hip: [10, -78], hf: [56, -106], hb: [4, -102], wf: -0.04, lean: 12, rx: 8, ff: [32, -8], fb: [-24, -8], ht: 0.05 },
        { t: 0.12, hip: [2, -79], hf: [26, -106], hb: [-2, -100], wf: -0.35, lean: 2, rx: 0 },
        { t: 0.15, hip: [12, -78], hf: [58, -104], hb: [4, -102], wf: -0.02, lean: 13, rx: 9, ff: [34, -8], fb: [-26, -8], ht: 0.05 },
        { t: 0.21, hip: [-2, -78], hf: [30, -106], hb: [-4, -100], wf: -0.4, lean: 0, rx: -2 },
        { t: 0.255, hip: [18, -78], hf: [62, -105], hb: [8, -102], wf: -0.02, lean: 16, rx: 12, ff: [38, -8], fb: [-28, -8], ht: 0.06 },
        { t: 0.38, hip: [16, -79], hf: [56, -106], hb: [6, -102], wf: -0.08, lean: 12, rx: 10 },
        { t: 0.58, hip: [4, -81], hf: [34, -104], hb: [-2, -100], wf: -0.32, lean: 4, rx: 2, ff: [24, -8], fb: [-20, -8], ht: 0.03 }
      ]),
      fx: [
        S(0.005, 'whoosh', { f0: 320, f1: 1800, dur: 0.12, vol: 0.24 }),
        S(0.11, 'whoosh', { f0: 320, f1: 1800, dur: 0.12, vol: 0.22 }),
        S(0.195, 'whoosh', { f0: 280, f1: 1700, dur: 0.16, vol: 0.3 }),
        GH(0.06), GH(0.13), GH(0.235),
        A(0.075, [{ ox: 20, oy: 104, r: 84, a0: -0.26, a1: 0.26, w: 11, life: 0.16, vr: 130, color: 'A', sy: 0.7 }]),
        A(0.145, [{ ox: 24, oy: 104, r: 94, a0: -0.24, a1: 0.24, w: 12, life: 0.16, vr: 130, color: 'A', sy: 0.7 }]),
        A(0.25, [
          { ox: 30, oy: 105, r: 126, a0: -0.3, a1: 0.3, w: 18, life: 0.22, vr: 170, color: 'A', sy: 0.7 },
          { ox: 30, oy: 105, r: 94, a0: -0.22, a1: 0.22, w: 6, life: 0.19, vr: 140, color: 'W', sy: 0.7 }
        ]),
        L(0.072, [{ ox: 44, oy: 104, len: 150, angle: 0, w: 5, life: 0.13, color: 'A2' }]),
        L(0.142, [{ ox: 48, oy: 104, len: 164, angle: 0, w: 5, life: 0.13, color: 'A2' }]),
        L(0.248, [
          { ox: 62, oy: 104, len: 226, angle: 0, w: 9, life: 0.2, color: 'A' },
          { ox: 66, oy: 104, len: 194, angle: 0, w: 4, life: 0.18, color: 'W' }
        ]),
        IM(0.08, { ox: 140, oy: 104, size: 38, color: 'A2' }),
        IM(0.15, { ox: 150, oy: 104, size: 40, color: 'A2' }),
        IM(0.255, { ox: 190, oy: 104, size: 70, color: 'A2' }),
        SP(0.08, { ox: 110, oy: 104, color: 'A', count: 3, spread: 0.3 }),
        SP(0.15, { ox: 120, oy: 104, color: 'A', count: 3, spread: 0.3 }),
        SP(0.255, { ox: 160, oy: 104, color: 'A2', count: 9, spread: 0.55 }),
        PE(0.255, { ox: 120, oy: 104, color: 'A', count: 7, power: 320 }),
        Z(0.08, 2.4), Z(0.15, 2.4), Z(0.255, 5.6)
      ]
    },
    {
      name: '龙牙·破军', dur: 0.90, reach: 252, reachBack: 74, heavy: true, knock: 720,
      hits: [{ at: 0.35, dmg: 9, knock: 160, hitstop: 0.042 }, { at: 0.42, dmg: 9, knock: 240, hitstop: 0.042 }, { at: 0.50, dmg: 12, knock: 720, hitstop: 0.076 }],
      chainAt: 0.90, advance: 118, advStart: 0.30, advEnd: 0.50,
      pose: mk(C_BASE, [
        { t: 0, hip: [-6, -74], hf: [8, -96], hb: [-10, -98], wf: -0.8, lean: -2, rx: -6, ht: 0.04, ff: [22, -8], fb: [-26, -8] },
        { t: 0.17, hip: [-10, -68], hf: [0, -86], hb: [-14, -92], wf: -1.15, lean: -6, rx: -12, ht: 0.07 },
        { t: 0.29, hip: [0, -72], hf: [24, -100], hb: [2, -98], wf: -0.5, lean: 2, rx: -4, ht: 0.03 },
        { t: 0.35, hip: [24, -76], hf: [64, -106], hb: [8, -102], wf: 0.0, lean: 18, rx: 16, ry: -3, ff: [38, -8], fb: [-28, -8], ht: 0.06 },
        { t: 0.44, hip: [24, -78], hf: [66, -108], hb: [10, -102], wf: -0.02, lean: 16, rx: 16, ry: 0, ht: 0.04 },
        { t: 0.58, hip: [20, -80], hf: [58, -108], hb: [6, -102], wf: -0.12, lean: 12, rx: 12 },
        { t: 0.74, hip: [12, -80], hf: [46, -106], hb: [0, -100], wf: -0.28, lean: 8, rx: 6 },
        { t: 0.90, hip: [4, -81], hf: [34, -104], hb: [-2, -100], wf: -0.34, lean: 4, rx: 2, ff: [24, -8], fb: [-20, -8], ht: 0.03 }
      ]),
      fx: [
        S(0.02, 'whoosh', { f0: 170, f1: 560, dur: 0.5, vol: 0.16 }),
        A(0.16, [{ ox: -6, oy: 86, r: 68, a0: -2.8, a1: -1.3, w: 5, life: 0.3, vr: 130, color: 'A2', sy: 0.8 }]),
        GH(0.22), GH(0.30), GH(0.34), GH(0.39), GH(0.445),
        A(0.34, [
          { ox: 10, oy: 101, r: 214, a0: 0.34, a1: -0.34, w: 20, life: 0.3, vr: 260, color: 'A', sy: 0.72 },
          { ox: 10, oy: 101, r: 170, a0: 0.24, a1: -0.24, w: 6, life: 0.26, vr: 220, color: 'W', sy: 0.72 },
          { ox: 2, oy: 106, r: 246, a0: 0.44, a1: -0.44, w: 8, life: 0.36, vr: 320, color: 'A2', sy: 0.68 },
          { ox: 0, oy: 94, r: 150, a0: -2.4, a1: -0.8, w: 9, life: 0.3, vr: 320, color: 'A2', sy: 0.8 }
        ]),
        L(0.345, [
          { ox: 20, oy: 100, len: 420, angle: -0.02, w: 14, life: 0.3, color: 'A' },
          { ox: 30, oy: 100, len: 380, angle: -0.02, w: 5, life: 0.28, color: 'W' },
          { ox: 40, oy: 96, len: 340, angle: 0.04, w: 8, life: 0.25, color: 'A2' }
        ]),
        IM(0.35, { ox: 190, oy: 102, size: 110, color: 'A2' }),
        SP(0.35, { ox: 158, oy: 102, color: 'G', count: 12, spread: 0.8 }),
        PE(0.345, { ox: 84, oy: 100, color: 'A', count: 10, power: 380 }),
        PE(0.42, { ox: 128, oy: 92, color: 'A2', count: 8, power: 320 }),
        R(0.35, { ox: 80, radius: 196, color: 'A', life: 0.5, width: 7 }),
        R(0.50, { ox: 180, radius: 152, color: 'A2', life: 0.42, width: 6 }),
        IM(0.50, { ox: 220, oy: 102, size: 132, color: 'A' }),
        SP(0.50, { ox: 190, oy: 100, color: 'G', count: 14, spread: 1.0 }),
        FL(0.34, '#fff2c8', 0.15, 0.24),
        Z(0.35, 8.5), Z(0.42, 6), Z(0.50, 12.5),
        S(0.34, 'slash', { vol: 0.56 }), S(0.48, 'explosion', { vol: 0.45 })
      ]
    }
  ];
  if (heroes.chiyu) heroes.chiyu.attacks = C;

  /* ======================================================================
     白露 · 单镜狙击弓机
     弓术：瞬步速射 → 旋身双星 → 弦月连珠 → 回风燕射 → 贯星天穹
     ====================================================================== */
  var B_BASE = { ff: [18, -8], fb: [-18, -8], hip: [0, -81], hf: [26, -111], hb: [3, -121], wf: -0.06, wb: -2.2, lean: 2, ht: 0.02, pull: 0.25, arrow: 0, rx: 0, ry: 0 };
  var B = [
    {
      name: '瞬步·速射', dur: 0.32, reach: 0, ranged: true, range: 520, heavy: false, knock: 200,
      hits: [{ at: 0.10, dmg: 6, shots: 1, knock: 200, hitstop: 0.026, range: 520, speed: 1350 }],
      chainAt: 0.215, advance: -28, advStart: 0.02, advEnd: 0.14,
      pose: mk(B_BASE, [
        { t: 0, hf: [26, -112], hb: [2, -121], pull: 0.45, lean: 2, hip: [0, -81], rx: 0, arrow: 1, ht: 0.02, ff: [18, -8], fb: [-18, -8] },
        { t: 0.04, hip: [-2, -82], hf: [26, -112], hb: [-4, -122], pull: 0.95, lean: 0, rx: -2, arrow: 1, ht: 0.02 },
        { t: 0.09, hip: [-6, -80], hf: [28, -111], hb: [8, -119], pull: 0.15, lean: 4, rx: -6, ry: -2, ff: [22, -8], fb: [-22, -8], arrow: 0, ht: 0.01 },
        { t: 0.18, hip: [-4, -78], hf: [24, -110], hb: [0, -120], pull: 0.3, lean: 2, rx: -4, ry: 0, arrow: 0 },
        { t: 0.32, hf: [26, -111], hb: [3, -121], pull: 0.3, lean: 2, rx: 0, hip: [0, -81], arrow: 0, ht: 0.02 }
      ]),
      fx: [
        GH(0.06), GH(0.075),
        L(0.092, [{ ox: 34, oy: 112, len: 86, angle: 0, w: 5, life: 0.13, color: 'A2' }]),
        SP(0.10, { ox: 40, oy: 112, color: 'A2', count: 4, spread: 0.35 }),
        PE(0.10, { ox: 50, oy: 100, color: 'A', count: 2, power: 150 }),
        Z(0.10, 1.5)
      ]
    },
    {
      name: '旋身·双星', dur: 0.38, reach: 0, ranged: true, range: 540, heavy: false, knock: 220,
      hits: [{ at: 0.105, dmg: 5, shots: 2, lane: 28, knock: 230, hitstop: 0.028, range: 540, speed: 1380 }],
      chainAt: 0.255, advance: -16, advStart: 0.02, advEnd: 0.16,
      pose: mk(B_BASE, [
        { t: 0, hf: [24, -111], hb: [0, -121], wf: -0.1, pull: 0.4, lean: 0, hip: [-2, -80], arrow: 0, rx: -2, ht: 0.02, ff: [18, -8], fb: [-18, -8] },
        { t: 0.05, hf: [18, -114], hb: [-6, -122], pull: 0.95, wf: -0.2, lean: -4, hip: [-6, -79], rx: -5, ff: [18, -8], fb: [-24, -8], arrow: 1, ht: 0.03 },
        { t: 0.10, hf: [32, -112], hb: [10, -118], pull: 0.1, wf: 0.02, lean: 6, hip: [4, -80], rx: 2, ff: [26, -8], fb: [-20, -8], arrow: 0, ht: 0.01 },
        { t: 0.17, hf: [24, -118], hb: [-4, -126], pull: 0.2, wf: -0.25, lean: -2, hip: [-2, -82], rx: -3, ry: -2, arrow: 0, ht: 0.02 },
        { t: 0.27, hf: [28, -112], hb: [4, -120], pull: 0.35, wf: -0.05, lean: 2, hip: [0, -81], rx: 0, ry: 0, arrow: 0, ht: 0.02 },
        { t: 0.38, hf: [26, -111], hb: [3, -121], pull: 0.3, wf: -0.06, lean: 2, hip: [0, -81], rx: 0, arrow: 0, ht: 0.02 }
      ]),
      fx: [
        GH(0.07), GH(0.16), GH(0.19),
        SP(0.105, { ox: 42, oy: 110, color: 'A2', count: 6, spread: 0.5 }),
        L(0.098, [
          { ox: 34, oy: 121, len: 96, angle: 0.05, w: 6, life: 0.15, color: 'A' },
          { ox: 34, oy: 99, len: 96, angle: -0.05, w: 6, life: 0.15, color: 'A2' }
        ]),
        PE(0.105, { ox: 48, oy: 104, color: 'A', count: 3, power: 180 }),
        Z(0.105, 2.1)
      ]
    },
    {
      name: '弦月·连珠', dur: 0.50, reach: 0, ranged: true, range: 560, heavy: false, knock: 210,
      hits: [{ at: 0.08, dmg: 3, shots: 1, knock: 60, hitstop: 0.018, range: 560, speed: 1450 }, { at: 0.16, dmg: 3, shots: 1, knock: 70, hitstop: 0.018, range: 560, speed: 1450 }, { at: 0.25, dmg: 5, shots: 1, knock: 220, hitstop: 0.028, range: 560, speed: 1450 }],
      chainAt: 0.39, advance: 12, advStart: 0.01, advEnd: 0.28,
      pose: mk(B_BASE, [
        { t: 0, hf: [26, -111], hb: [0, -120], pull: 0.5, lean: 2, hip: [-2, -80], rx: -2, arrow: 1, ht: 0.02, ff: [18, -8], fb: [-18, -8] },
        { t: 0.04, hf: [26, -112], hb: [-4, -122], pull: 1, lean: 0, hip: [-4, -80], rx: -4, arrow: 1 },
        { t: 0.08, hf: [29, -111], hb: [9, -118], pull: 0.2, lean: 4, hip: [2, -80], rx: 2, arrow: 0, ht: 0.01, ff: [22, -8], fb: [-20, -8] },
        { t: 0.12, hf: [26, -112], hb: [2, -121], pull: 0.75, lean: 0, hip: [-2, -80], rx: 0, arrow: 1 },
        { t: 0.16, hf: [30, -111], hb: [9, -119], pull: 0.15, lean: 5, hip: [4, -80], rx: 3, arrow: 0, ht: 0.01, ff: [24, -8], fb: [-20, -8] },
        { t: 0.21, hf: [26, -112], hb: [0, -122], pull: 1, lean: 0, hip: [-2, -80], rx: 0, arrow: 1 },
        { t: 0.25, hf: [31, -111], hb: [10, -118], pull: 0.1, lean: 6, hip: [6, -80], rx: 4, arrow: 0, ht: 0.01, ff: [26, -8], fb: [-22, -8] },
        { t: 0.36, pull: 0.35, hf: [28, -112], hb: [4, -120], lean: 3, rx: 1, hip: [2, -81], arrow: 0 },
        { t: 0.50, hf: [26, -111], hb: [3, -121], pull: 0.3, lean: 2, rx: 0, hip: [0, -81], arrow: 0, ht: 0.02 }
      ]),
      fx: [
        GH(0.055), GH(0.13), GH(0.225),
        SP(0.08, { ox: 38, oy: 110, color: 'A2', count: 3, spread: 0.35 }),
        SP(0.16, { ox: 40, oy: 110, color: 'A2', count: 3, spread: 0.35 }),
        SP(0.25, { ox: 44, oy: 110, color: 'A2', count: 5, spread: 0.45 }),
        L(0.075, [{ ox: 34, oy: 111, len: 78, angle: 0, w: 4, life: 0.12, color: 'A2' }]),
        L(0.155, [{ ox: 36, oy: 110, len: 82, angle: 0, w: 4, life: 0.12, color: 'A2' }]),
        L(0.245, [{ ox: 40, oy: 110, len: 108, angle: 0, w: 6, life: 0.15, color: 'A' }]),
        PE(0.25, { ox: 52, oy: 104, color: 'A', count: 3, power: 200 }),
        Z(0.08, 1.5), Z(0.16, 1.5), Z(0.25, 2.8)
      ]
    },
    {
      name: '回风·燕射', dur: 0.44, reach: 0, ranged: true, range: 580, heavy: false, knock: 230,
      hits: [{ at: 0.135, dmg: 5, shots: 3, spread: 0.26, knock: 230, hitstop: 0.034, range: 580, speed: 1430 }],
      chainAt: 0.34, advance: -44, advStart: 0.01, advEnd: 0.20,
      pose: mk(B_BASE, [
        { t: 0, hip: [0, -72], hf: [22, -104], hb: [-6, -114], pull: 0.5, wf: -0.12, lean: 5, rx: 0, ry: 0, ff: [22, -8], fb: [-22, -8], arrow: 1, ht: 0.06 },
        { t: 0.045, hip: [-2, -86], hf: [20, -120], hb: [-8, -128], pull: 1, wf: -0.2, lean: -2, rx: -2, ry: -22, ff: [26, -26], fb: [-16, -18], arrow: 1, ht: 0.02 },
        { t: 0.10, hip: [2, -88], hf: [22, -122], hb: [-4, -130], pull: 1, wf: -0.18, lean: 2, rx: 2, ry: -34, ff: [24, -32], fb: [-18, -24], arrow: 1, ht: 0 },
        { t: 0.135, hip: [2, -88], hf: [30, -122], hb: [8, -126], pull: 0.1, wf: 0, lean: 8, rx: 4, ry: -36, ff: [22, -34], fb: [-20, -26], arrow: 0, ht: 0.02 },
        { t: 0.20, hip: [0, -86], hf: [26, -118], hb: [4, -124], pull: 0.25, wf: -0.1, lean: 2, rx: 0, ry: -26, ff: [24, -24], fb: [-18, -18], arrow: 0, ht: 0.02 },
        { t: 0.28, hip: [-2, -76], hf: [24, -110], hb: [0, -120], pull: 0.3, wf: -0.06, lean: 4, rx: -2, ry: 0, ff: [22, -8], fb: [-22, -8], arrow: 0, ht: 0.03 },
        { t: 0.44, hf: [26, -111], hb: [3, -121], pull: 0.3, lean: 2, rx: 0, hip: [0, -81], arrow: 0, ht: 0.02 }
      ]),
      fx: [
        GH(0.07), GH(0.10), GH(0.18),
        A(0.13, [{ ox: 16, oy: 112, r: 110, a0: -0.55, a1: 0.55, w: 12, life: 0.22, vr: 150, color: 'A', sy: 0.62 }]),
        L(0.13, [
          { ox: 34, oy: 122, len: 120, angle: 0.1, w: 5, life: 0.16, color: 'A2' },
          { ox: 34, oy: 112, len: 136, angle: 0, w: 5, life: 0.16, color: 'A' },
          { ox: 34, oy: 102, len: 120, angle: -0.1, w: 5, life: 0.16, color: 'A2' }
        ]),
        SP(0.135, { ox: 46, oy: 112, color: 'A2', count: 8, spread: 0.7 }),
        PE(0.135, { ox: 56, oy: 112, color: 'A2', count: 9, power: 240 }),
        DU(0.28, { ox: 10, count: 6 }),
        Z(0.135, 3.4), S(0.28, 'land', {})
      ]
    },
    {
      name: '贯星·天穹', dur: 0.82, reach: 0, ranged: true, range: 780, heavy: true, knock: 460,
      hits: [{ at: 0.30, dmg: 12, shots: 1, pierce: 3, big: true, knock: 460, hitstop: 0.055, range: 780, speed: 1650 }, { at: 0.46, dmg: 6, shots: 3, spread: 0.24, knock: 180, hitstop: 0.028, range: 760, speed: 1550 }],
      chainAt: 0.82, advance: -30, advStart: 0.02, advEnd: 0.22,
      pose: mk(B_BASE, [
        { t: 0, hip: [-4, -74], hf: [20, -100], hb: [-8, -114], pull: 0.4, wf: -0.12, lean: 3, rx: 0, ff: [22, -8], fb: [-24, -8], arrow: 1, ht: 0.04 },
        { t: 0.10, hip: [-8, -72], hf: [18, -100], hb: [-12, -116], pull: 1.0, wf: -0.15, lean: -2, rx: -4, arrow: 1, ht: 0.03 },
        { t: 0.20, hip: [-10, -70], hf: [16, -102], hb: [-16, -118], pull: 1.1, wf: -0.18, lean: -4, rx: -6, arrow: 1, ht: 0 },
        { t: 0.29, hip: [6, -76], hf: [34, -108], hb: [14, -116], pull: 0.05, wf: 0.03, lean: 10, rx: 8, ff: [30, -8], fb: [-26, -8], arrow: 0, ht: 0.02 },
        { t: 0.38, hip: [10, -78], hf: [36, -112], hb: [18, -112], pull: 0.05, wf: 0.08, lean: 12, rx: 10, arrow: 0 },
        { t: 0.46, hip: [4, -80], hf: [32, -112], hb: [12, -116], pull: 0.1, wf: 0, lean: 8, rx: 6, arrow: 0 },
        { t: 0.60, hip: [0, -81], hf: [28, -111], hb: [6, -120], pull: 0.3, wf: -0.04, lean: 4, rx: 2, arrow: 0, ht: 0.02 },
        { t: 0.82, hf: [26, -111], hb: [3, -121], pull: 0.3, wf: -0.06, lean: 2, rx: 0, hip: [0, -81], arrow: 0, ht: 0.02 }
      ]),
      fx: [
        S(0.02, 'whoosh', { f0: 220, f1: 760, dur: 0.55, vol: 0.16 }),
        A(0.18, [{ ox: -6, oy: 106, r: 48, a0: -2.6, a1: -1.3, w: 5, life: 0.32, vr: 160, color: 'A2', sy: 0.9 }]),
        GH(0.24), GH(0.29), GH(0.40),
        A(0.29, [
          { ox: 10, oy: 108, r: 152, a0: -0.35, a1: 0.35, w: 18, life: 0.28, vr: 200, color: 'A', sy: 0.7 },
          { ox: 10, oy: 108, r: 112, a0: -0.24, a1: 0.24, w: 6, life: 0.24, vr: 160, color: 'W', sy: 0.7 }
        ]),
        L(0.292, [
          { ox: 24, oy: 108, len: 360, angle: 0, w: 14, life: 0.3, color: 'A' },
          { ox: 30, oy: 108, len: 320, angle: 0, w: 5, life: 0.28, color: 'W' },
          { ox: 10, oy: 100, len: 250, angle: 0.06, w: 8, life: 0.24, color: 'A2' }
        ]),
        IM(0.30, { ox: 166, oy: 108, size: 100, color: 'A2' }),
        SP(0.30, { ox: 72, oy: 108, color: 'A2', count: 10, spread: 0.7 }),
        PE(0.30, { ox: 52, oy: 108, color: 'A', count: 12, power: 380 }),
        R(0.30, { ox: 20, radius: 154, color: 'A', life: 0.42, width: 6 }),
        FL(0.285, '#ffffff', 0.09, 0.2),
        Z(0.30, 8),
        L(0.455, [
          { ox: 30, oy: 120, len: 170, angle: 0.12, w: 6, life: 0.18, color: 'A2' },
          { ox: 30, oy: 108, len: 190, angle: 0, w: 6, life: 0.18, color: 'A' },
          { ox: 30, oy: 96, len: 170, angle: -0.12, w: 6, life: 0.18, color: 'A2' }
        ]),
        SP(0.46, { ox: 54, oy: 108, color: 'A2', count: 8, spread: 0.6 }),
        PE(0.46, { ox: 56, oy: 104, color: 'A2', count: 7, power: 280 }),
        Z(0.46, 4.2)
      ]
    }
  ];
  if (heroes.bailu) heroes.bailu.attacks = B;

  /* ======================================================================
     夜鸦 · 渡鸦双刃机甲
     刃术：掠影左刃 → 追魂右刃 → 影舞乱切 → 鸦羽回旋 → 月蚀影袭
     ====================================================================== */
  var Y_BASE = { ff: [18, -8], fb: [-18, -8], hip: [0, -81], hf: [26, -104], hb: [-12, -104], wf: -0.8, wb: -2.2, lean: 2, ht: 0.02, pull: 0.2, arrow: 0, rx: 0, ry: 0 };
  var Y = [
    {
      name: '掠影·左刃', dur: 0.28, reach: 130, reachBack: 30, heavy: false, knock: 190,
      hits: [{ at: 0.07, dmg: 6, knock: 190, hitstop: 0.022 }],
      chainAt: 0.16, advance: 40, advStart: 0, advEnd: 0.10,
      pose: mk(Y_BASE, [
        { t: 0, hf: [22, -106], hb: [-14, -100], wf: -1.1, wb: -1.8, lean: 0, hip: [-2, -80], rx: -4, ht: 0.02, ff: [18, -8], fb: [-20, -8] },
        { t: 0.03, hf: [10, -98], hb: [-18, -98], wf: -1.45, wb: -1.6, lean: -4, hip: [-6, -78], rx: -8, ht: 0.04 },
        { t: 0.07, hf: [52, -96], hb: [-4, -104], wf: 0.45, wb: -2.4, lean: 12, hip: [10, -77], rx: 8, ff: [32, -8], fb: [-24, -8], ht: 0.05 },
        { t: 0.15, hf: [46, -92], hb: [0, -108], wf: 0.75, wb: -2.6, lean: 10, hip: [8, -78], rx: 6 },
        { t: 0.28, hf: [34, -104], hb: [-12, -104], wf: -0.3, wb: -2.0, lean: 4, hip: [4, -80], rx: 2, ff: [24, -8], fb: [-20, -8], ht: 0.02 }
      ]),
      fx: [
        S(0.005, 'whoosh', { f0: 780, f1: 2300, dur: 0.11, vol: 0.22 }),
        GH(0.045), GH(0.055),
        A(0.065, [
          { ox: 12, oy: 99, r: 104, a0: -1.3, a1: 0.5, w: 14, life: 0.19, vr: 260, color: 'A', sy: 0.8 },
          { ox: 12, oy: 97, r: 78, a0: -1.0, a1: 0.28, w: 5, life: 0.16, vr: 190, color: 'W', sy: 0.8 },
          { ox: 6, oy: 101, r: 128, a0: -1.45, a1: 0.6, w: 4, life: 0.22, vr: 290, color: 'A2', sy: 0.74 }
        ]),
        SP(0.07, { ox: 60, oy: 98, color: 'A2', count: 3, spread: 0.5 }),
        PE(0.07, { ox: 40, oy: 88, color: 'A2', count: 2, power: 160 }),
        Z(0.07, 2.2)
      ]
    },
    {
      name: '追魂·右刃', dur: 0.29, reach: 132, reachBack: 28, heavy: false, knock: 200,
      hits: [{ at: 0.075, dmg: 6, knock: 200, hitstop: 0.024 }],
      chainAt: 0.17, advance: 30, advStart: 0, advEnd: 0.10,
      pose: mk(Y_BASE, [
        { t: 0, hf: [38, -100], hb: [-4, -104], wf: 0.35, wb: -2.6, lean: 4, hip: [2, -80], rx: 2, ht: 0.02, ff: [22, -8], fb: [-20, -8] },
        { t: 0.03, hf: [30, -112], hb: [-16, -100], wf: 0.9, wb: -1.8, lean: -2, hip: [-2, -80], rx: -2, ht: 0.03 },
        { t: 0.075, hf: [50, -118], hb: [10, -96], wf: -1.1, wb: 0.9, lean: 12, hip: [10, -79], rx: 8, ff: [32, -8], fb: [-24, -8], ht: 0.05 },
        { t: 0.16, hf: [42, -124], hb: [4, -94], wf: -1.4, wb: 1.2, lean: 10, rx: 6 },
        { t: 0.29, hf: [34, -104], hb: [-12, -104], wf: -0.4, wb: -2.0, lean: 4, rx: 2, hip: [4, -81], ff: [24, -8], fb: [-20, -8], ht: 0.02 }
      ]),
      fx: [
        S(0.005, 'whoosh', { f0: 760, f1: 2400, dur: 0.12, vol: 0.22 }),
        GH(0.045), GH(0.06),
        A(0.07, [
          { ox: 12, oy: 104, r: 112, a0: 0.95, a1: -1.35, w: 14, life: 0.2, vr: 270, color: 'A', sy: 0.8 },
          { ox: 14, oy: 100, r: 92, a0: -1.25, a1: 0.8, w: 9, life: 0.18, vr: 230, color: 'A2', sy: 0.8 },
          { ox: 12, oy: 102, r: 80, a0: 0.7, a1: -1.05, w: 5, life: 0.17, vr: 200, color: 'W', sy: 0.8 }
        ]),
        SP(0.075, { ox: 58, oy: 106, color: 'A2', count: 4, spread: 0.55 }),
        PE(0.075, { ox: 38, oy: 100, color: 'A', count: 3, power: 180 }),
        Z(0.075, 2.4)
      ]
    },
    {
      name: '影舞·乱切', dur: 0.38, reach: 138, reachBack: 40, heavy: false, knock: 230,
      hits: [{ at: 0.065, dmg: 4, knock: 80, hitstop: 0.018 }, { at: 0.15, dmg: 5, knock: 240, hitstop: 0.026 }],
      chainAt: 0.29, advance: 26, advStart: 0.01, advEnd: 0.18,
      pose: mk(Y_BASE, [
        { t: 0, hf: [24, -108], hb: [-10, -104], wf: -1.0, wb: -2.0, lean: 0, hip: [0, -80], rx: 0, ht: 0.03 },
        { t: 0.03, hf: [12, -100], hb: [-18, -100], wf: -1.5, wb: -1.7, lean: -4, hip: [-4, -79], rx: -4 },
        { t: 0.065, hf: [52, -100], hb: [-6, -108], wf: 0.4, wb: -2.7, lean: 12, hip: [10, -78], rx: 8, ff: [30, -8], fb: [-24, -8], ht: 0.05 },
        { t: 0.11, hf: [30, -118], hb: [-16, -96], wf: -1.2, wb: -2.0, lean: -2, hip: [2, -80], rx: 2 },
        { t: 0.15, hf: [50, -122], hb: [8, -96], wf: -1.25, wb: 0.85, lean: 13, hip: [12, -79], rx: 9, ff: [34, -8], fb: [-26, -8], ht: 0.05 },
        { t: 0.24, hf: [46, -112], hb: [2, -100], wf: -0.7, wb: 0.3, lean: 8, hip: [8, -80], rx: 5 },
        { t: 0.38, hf: [34, -104], hb: [-12, -104], wf: -0.5, wb: -2.0, lean: 4, hip: [4, -81], rx: 2, ff: [24, -8], fb: [-20, -8], ht: 0.02 }
      ]),
      fx: [
        S(0.005, 'whoosh', { f0: 720, f1: 2200, dur: 0.12, vol: 0.22 }),
        S(0.10, 'whoosh', { f0: 820, f1: 2500, dur: 0.11, vol: 0.2 }),
        GH(0.05), GH(0.10), GH(0.135),
        A(0.06, [
          { ox: 12, oy: 100, r: 100, a0: -1.35, a1: 0.55, w: 12, life: 0.17, vr: 240, color: 'A', sy: 0.8 },
          { ox: 12, oy: 98, r: 76, a0: -1.05, a1: 0.32, w: 4, life: 0.14, vr: 180, color: 'W', sy: 0.8 }
        ]),
        A(0.145, [
          { ox: 14, oy: 104, r: 112, a0: 0.95, a1: -1.3, w: 12, life: 0.19, vr: 260, color: 'A', sy: 0.8 },
          { ox: 14, oy: 102, r: 92, a0: 0.72, a1: -1.02, w: 5, life: 0.16, vr: 200, color: 'W', sy: 0.8 },
          { ox: 8, oy: 106, r: 136, a0: 1.1, a1: -1.42, w: 4, life: 0.22, vr: 280, color: 'A2', sy: 0.74 }
        ]),
        SP(0.065, { ox: 58, oy: 100, color: 'A2', count: 3, spread: 0.45 }),
        SP(0.15, { ox: 62, oy: 104, color: 'A2', count: 5, spread: 0.6 }),
        PE(0.15, { ox: 42, oy: 96, color: 'A2', count: 4, power: 210 }),
        Z(0.065, 2.1), Z(0.15, 3.4)
      ]
    },
    {
      name: '鸦羽·回旋', dur: 0.44, reach: 144, reachBack: 150, heavy: false, knock: 310, allSides: true,
      hits: [{ at: 0.13, dmg: 8, knock: 310, hitstop: 0.034 }],
      chainAt: 0.33, advance: 22, advStart: 0.02, advEnd: 0.18,
      pose: mk(Y_BASE, [
        { t: 0, hf: [26, -104], hb: [-10, -104], wf: -0.8, wb: -2.0, lean: 0, hip: [0, -80], rx: 0, ry: 0, ht: 0.03 },
        { t: 0.05, hf: [16, -110], hb: [-18, -102], wf: -1.5, wb: -2.4, lean: -4, hip: [-4, -79], rx: -4, ry: -2 },
        { t: 0.13, hf: [54, -108], hb: [24, -96], wf: -0.4, wb: 0.9, lean: 14, hip: [12, -78], rx: 10, ry: -4, ff: [32, -8], fb: [-26, -8], ht: 0.05 },
        { t: 0.22, hf: [20, -124], hb: [-14, -114], wf: -2.1, wb: -2.8, lean: 4, hip: [4, -80], rx: 4, ry: -2, ht: -0.02 },
        { t: 0.32, hf: [38, -110], hb: [2, -100], wf: -0.2, wb: -1.8, lean: 8, hip: [6, -80], rx: 3, ry: 0 },
        { t: 0.44, hf: [34, -104], hb: [-12, -104], wf: -0.5, wb: -2.0, lean: 4, hip: [4, -81], rx: 2, ht: 0.02 }
      ]),
      fx: [
        S(0.005, 'whoosh', { f0: 760, f1: 2400, dur: 0.17, vol: 0.26 }),
        GH(0.07), GH(0.11), GH(0.15), GH(0.20),
        A(0.12, [
          { ox: 8, oy: 100, r: 148, a0: 1.1, a1: -1.24, w: 16, life: 0.25, vr: 300, color: 'A', sy: 0.8 },
          { ox: 8, oy: 100, r: 148, a0: 1.1, a1: -1.24, w: 13, life: 0.25, vr: 280, color: 'A2', dir: -1, sy: 0.8 },
          { ox: 8, oy: 98, r: 110, a0: 0.88, a1: -1.0, w: 5, life: 0.21, vr: 220, color: 'W', sy: 0.8 },
          { ox: 0, oy: 108, r: 116, a0: -2.3, a1: -0.9, w: 8, life: 0.24, vr: 260, color: 'A2', sy: 0.86 }
        ]),
        L(0.125, [
          { ox: 20, oy: 100, len: 140, angle: 0, w: 6, life: 0.17, color: 'A2' },
          { ox: 20, oy: 100, len: 120, angle: Math.PI, w: 5, life: 0.15, color: 'A' }
        ]),
        SP(0.13, { ox: 34, oy: 100, color: 'A2', count: 9, spread: 2.3 }),
        PE(0.13, { ox: 18, oy: 94, color: 'A', count: 8, power: 260 }),
        INK(0.13, { ox: 24, oy: 82, color: 'rgba(86,42,138,.42)', count: 7, size: 9, power: 150 }),
        R(0.13, { ox: 24, radius: 112, color: 'A2', life: 0.36, width: 5 }),
        Z(0.13, 5.6), S(0.12, 'slash', { vol: 0.33 })
      ]
    },
    {
      name: '月蚀·影袭', dur: 0.80, reach: 168, reachBack: 62, heavy: true, knock: 660,
      hits: [{ at: 0.25, dmg: 7, knock: 120, hitstop: 0.026 }, { at: 0.32, dmg: 7, knock: 120, hitstop: 0.026 }, { at: 0.40, dmg: 9, knock: 200, hitstop: 0.036 }, { at: 0.48, dmg: 10, knock: 660, hitstop: 0.065, forceCrit: true }],
      chainAt: 0.80, advance: 92, advStart: 0.20, advEnd: 0.34,
      pose: mk(Y_BASE, [
        { t: 0, hf: [12, -96], hb: [-18, -96], wf: -1.6, wb: -1.9, lean: -2, hip: [-4, -74], rx: -4, ry: 0, ff: [22, -8], fb: [-26, -8], ht: 0.04 },
        { t: 0.12, hip: [-8, -66], hf: [2, -84], hb: [-24, -88], wf: 2.0, wb: -2.6, lean: -6, rx: -10, ht: 0.07 },
        { t: 0.20, hip: [4, -78], hf: [20, -102], hb: [-10, -104], wf: -0.6, wb: -2.4, lean: 4, rx: 0, ry: -4 },
        { t: 0.25, hip: [18, -78], hf: [54, -104], hb: [0, -104], wf: 0.5, wb: -2.6, lean: 14, rx: 12, ry: -2, ff: [36, -8], fb: [-28, -8], ht: 0.05 },
        { t: 0.32, hip: [20, -78], hf: [30, -122], hb: [14, -98], wf: -1.2, wb: 0.8, lean: 16, rx: 14, ht: 0.04 },
        { t: 0.40, hip: [22, -78], hf: [56, -116], hb: [6, -100], wf: -1.5, wb: 0.5, lean: 16, rx: 16, ht: 0.03 },
        { t: 0.48, hip: [24, -76], hf: [60, -106], hb: [18, -108], wf: 0.6, wb: 0.95, lean: 18, rx: 18, ry: 0, ff: [38, -8], fb: [-30, -8], ht: 0.05 },
        { t: 0.60, hip: [20, -79], hf: [48, -110], hb: [6, -100], wf: -0.4, wb: -0.2, lean: 12, rx: 12, ht: 0.02 },
        { t: 0.80, hip: [6, -81], hf: [34, -104], hb: [-12, -104], wf: -0.5, wb: -2.0, lean: 4, rx: 2, ff: [24, -8], fb: [-20, -8], ht: 0.02 }
      ]),
      fx: [
        S(0.02, 'whoosh', { f0: 160, f1: 520, dur: 0.4, vol: 0.18 }),
        FL(0.17, '#160a28', 0.2, 0.26),
        GH(0.15), GH(0.22), GH(0.28), GH(0.37), GH(0.45), GH(0.52),
        A(0.245, [
          { ox: 12, oy: 99, r: 106, a0: -1.3, a1: 0.55, w: 12, life: 0.18, vr: 240, color: 'A', sy: 0.8 },
          { ox: 12, oy: 97, r: 80, a0: -1.0, a1: 0.3, w: 4, life: 0.15, vr: 180, color: 'W', sy: 0.8 }
        ]),
        A(0.315, [
          { ox: 14, oy: 104, r: 112, a0: 0.95, a1: -1.3, w: 12, life: 0.19, vr: 250, color: 'A', sy: 0.8 },
          { ox: 10, oy: 100, r: 86, a0: -1.2, a1: 0.8, w: 9, life: 0.18, vr: 230, color: 'A2', sy: 0.8 }
        ]),
        A(0.395, [
          { ox: 12, oy: 108, r: 120, a0: -1.4, a1: 0.65, w: 13, life: 0.2, vr: 260, color: 'A2', sy: 0.8 },
          { ox: 12, oy: 104, r: 92, a0: -1.1, a1: 0.45, w: 5, life: 0.16, vr: 200, color: 'W', sy: 0.8 }
        ]),
        A(0.475, [
          { ox: 10, oy: 104, r: 158, a0: 1.05, a1: -1.3, w: 19, life: 0.3, vr: 360, color: 'A', sy: 0.8 },
          { ox: 10, oy: 102, r: 104, a0: 1.0, a1: -1.25, w: 15, life: 0.3, vr: 300, color: 'A2', sy: 0.8 },
          { ox: 10, oy: 100, r: 78, a0: 0.78, a1: -1.0, w: 6, life: 0.24, vr: 240, color: 'W', sy: 0.8 },
          { ox: 0, oy: 112, r: 128, a0: -2.4, a1: -0.9, w: 9, life: 0.28, vr: 300, color: 'A2', sy: 0.8 }
        ]),
        L(0.475, [
          { ox: 30, oy: 104, len: 220, angle: 0, w: 8, life: 0.2, color: 'A2' },
          { ox: 30, oy: 104, len: 184, angle: 0, w: 3, life: 0.18, color: 'W' }
        ]),
        SP(0.25, { ox: 60, oy: 100, color: 'A2', count: 4, spread: 0.6 }),
        SP(0.32, { ox: 58, oy: 104, color: 'A', count: 4, spread: 0.6 }),
        SP(0.40, { ox: 64, oy: 108, color: 'A2', count: 5, spread: 0.6 }),
        SP(0.48, { ox: 78, oy: 104, color: 'A2', count: 14, spread: 1.15 }),
        IM(0.48, { ox: 80, oy: 104, size: 96, color: 'A2' }),
        PE(0.48, { ox: 44, oy: 100, color: 'A', count: 12, power: 380 }),
        INK(0.48, { ox: 30, oy: 86, color: 'rgba(70,36,120,.45)', count: 10, size: 11, power: 190 }),
        R(0.48, { ox: 20, radius: 162, color: 'A2', life: 0.46, width: 6 }),
        FL(0.47, '#b88cff', 0.13, 0.22),
        Z(0.25, 3.2), Z(0.32, 3.4), Z(0.40, 4.8), Z(0.48, 10.5),
        S(0.47, 'slash', { vol: 0.55 })
      ]
    }
  ];
  if (heroes.yeya) heroes.yeya.attacks = Y;

  var q = heroes.qinglan;
  if (q) {
    q.attacks = Q;
    q.skill.pose = mk(Q_BASE, [
      { t: 0, hf: [18, -112], hb: [-10, -102], wf: -1.1, lean: -2, hip: [0, -79], rx: -2 },
      { t: 0.06, hf: [8, -118], wf: -1.55, lean: -6, hip: [-4, -78], rx: -6 },
      { t: 0.14, hf: [54, -104], hb: [-4, -102], wf: 0.7, lean: 12, hip: [12, -76], rx: 8, ff: [32, -8], fb: [-26, -8], ht: 0.06 },
      { t: 0.28, hf: [46, -112], wf: -0.9, lean: 8, hip: [8, -79], rx: 5 },
      { t: 0.55, hf: [32, -104], wf: -0.45, lean: 4, hip: [4, -81], rx: 1, ht: 0.02 }
    ]);
  }

  /* ======================================================================
     小技能姿态（与既有技能特效配合）
     ====================================================================== */
  if (heroes.panyan) {
    heroes.panyan.skill.pose = mk(P_BASE, [
      { t: 0, hip: [-4, -72], hf: [10, -90], hb: [-18, -96], lean: -2, rx: -4, ff: [22, -8], fb: [-26, -8], ht: 0.05 },
      { t: 0.10, hip: [-8, -62], hf: [-2, -78], hb: [-22, -88], lean: -6, rx: -8, ht: 0.08 },
      { t: 0.20, hip: [6, -86], hf: [30, -140], hb: [-8, -134], lean: 6, rx: 5, ry: -34, ff: [24, -28], fb: [-22, -24], ht: -0.02 },
      { t: 0.28, hip: [14, -66], hf: [42, -60], hb: [16, -56], lean: 15, rx: 10, ry: 0, ff: [36, -8], fb: [-28, -8], ht: 0.1 },
      { t: 0.46, hip: [8, -74], hf: [40, -82], hb: [4, -80], lean: 8, rx: 5, ht: 0.04 },
      { t: 0.72, hip: [0, -80], hf: [26, -104], hb: [-12, -104], lean: 3, rx: 0, ff: [20, -8], fb: [-20, -8], ht: 0.03 }
    ]);
  }
  if (heroes.chiyu) {
    heroes.chiyu.skill.pose = mk(C_BASE, [
      { t: 0, hip: [-2, -80], hf: [22, -106], hb: [-4, -100], wf: -0.4, lean: 0, rx: -4, ht: 0.03 },
      { t: 0.05, hip: [-6, -78], hf: [8, -106], hb: [-8, -100], wf: -0.52, lean: -4, rx: -8, ht: 0.04 },
      { t: 0.12, hip: [14, -78], hf: [56, -105], hb: [6, -102], wf: -0.04, lean: 14, rx: 10, ff: [34, -8], fb: [-26, -8], ht: 0.05 },
      { t: 0.24, hip: [16, -79], hf: [60, -105], hb: [8, -102], wf: -0.02, lean: 12, rx: 9, ht: 0.04 },
      { t: 0.55, hip: [4, -81], hf: [34, -104], hb: [-2, -100], wf: -0.32, lean: 4, rx: 2, ff: [24, -8], fb: [-20, -8], ht: 0.03 }
    ]);
  }
  if (heroes.bailu) {
    heroes.bailu.skill.pose = mk(B_BASE, [
      { t: 0, hip: [-4, -76], hf: [20, -102], hb: [-8, -114], pull: 0.5, wf: -0.12, lean: 3, rx: 0, ff: [22, -8], fb: [-24, -8], arrow: 1, ht: 0.04 },
      { t: 0.14, hip: [-8, -72], hf: [18, -100], hb: [-12, -116], pull: 1.0, wf: -0.15, lean: -2, rx: -4, arrow: 1, ht: 0.03 },
      { t: 0.26, hip: [-10, -70], hf: [16, -102], hb: [-16, -118], pull: 1.1, wf: -0.18, lean: -4, rx: -6, arrow: 1, ht: 0.0 },
      { t: 0.34, hip: [6, -76], hf: [34, -108], hb: [14, -116], pull: 0.05, wf: 0.03, lean: 10, rx: 8, ff: [30, -8], fb: [-26, -8], arrow: 0, ht: 0.02 },
      { t: 0.48, hip: [2, -80], hf: [30, -112], hb: [8, -118], pull: 0.25, wf: -0.02, lean: 5, rx: 3, arrow: 0, ht: 0.02 },
      { t: 0.62, hip: [0, -81], hf: [26, -111], hb: [3, -121], pull: 0.3, wf: -0.06, lean: 2, rx: 0, arrow: 0, ht: 0.02 }
    ]);
  }
  if (heroes.yeya) {
    heroes.yeya.skill.pose = mk(Y_BASE, [
      { t: 0, hf: [14, -98], hb: [-16, -98], wf: -1.5, wb: -1.8, lean: 2, hip: [0, -78], rx: 0, ht: 0.04 },
      { t: 0.04, hf: [42, -100], hb: [-4, -104], wf: 0.55, wb: -2.5, lean: 12, hip: [10, -77], rx: 8, ff: [32, -8], fb: [-24, -8], ht: 0.05 },
      { t: 0.12, hf: [36, -110], hb: [2, -104], wf: -0.6, wb: 0.4, lean: 9, hip: [8, -79], rx: 5, ht: 0.03 },
      { t: 0.24, hf: [34, -104], hb: [-10, -104], wf: -0.5, wb: -1.8, lean: 4, hip: [4, -80], rx: 2, ht: 0.02 },
      { t: 0.46, hf: [26, -104], hb: [-12, -104], wf: -0.8, wb: -2.2, lean: 2, hip: [0, -81], rx: 0, ht: 0.02 }
    ]);
  }

  /* ======================================================================
     奥义演出姿态（与 game.js 的分阶段时间轴对齐）
     ====================================================================== */
  if (heroes.qinglan) {
    heroes.qinglan.ult.pose = mk(Q_BASE, [
      { t: 0, hip: [-8, -68], ff: [24, -8], fb: [-28, -8], hf: [4, -88], hb: [-18, -98], wf: 1.55, lean: -4, rx: -6, ry: 0, ht: 0.05 },
      { t: 0.35, hip: [-12, -62], hf: [-4, -82], wf: 1.92, lean: -8, rx: -12, ht: 0.08 },
      { t: 0.62, hip: [8, -76], hf: [32, -104], wf: 0.4, lean: 8, rx: 6, ry: -3, ht: 0.02, ff: [30, -8], fb: [-24, -8] },
      { t: 0.80, hip: [16, -77], hf: [56, -100], wf: 0.82, lean: 15, rx: 12, ry: -2, ht: 0.05 },
      { t: 0.97, hip: [8, -80], hf: [40, -124], wf: -1.5, lean: 8, rx: 6, ry: -6, ht: -0.03 },
      { t: 1.14, hip: [16, -76], hf: [56, -94], wf: 0.95, lean: 15, rx: 12, ry: 0, ht: 0.05 },
      { t: 1.31, hip: [12, -80], hf: [46, -128], wf: -1.4, lean: 10, rx: 8, ry: -4, ht: -0.02 },
      { t: 1.43, hip: [0, -68], hf: [10, -88], wf: 1.85, lean: -5, rx: -6, ry: 0, ht: 0.06, ff: [24, -8], fb: [-26, -8] },
      { t: 1.57, hip: [24, -76], hf: [62, -108], hb: [-8, -98], wf: -1.25, lean: 18, rx: 16, ry: -5, ht: -0.05, ff: [38, -8], fb: [-28, -8] },
      { t: 1.76, hip: [22, -78], hf: [56, -128], wf: -1.8, lean: 12, rx: 12, ry: -2, ht: -0.02 },
      { t: 2.02, hip: [12, -80], hf: [44, -120], wf: -1.0, lean: 8, rx: 8, ry: 0, ht: 0.02 },
      { t: 2.35, hip: [0, -81], hf: [26, -104], hb: [-12, -104], wf: -0.55, lean: 2, rx: 0, ry: 0, ht: 0.02, ff: [18, -8], fb: [-18, -8] }
    ]);
  }
  if (heroes.panyan) {
    heroes.panyan.ult.pose = mk(P_BASE, [
      { t: 0, hip: [-4, -70], hf: [10, -88], hb: [-18, -96], lean: -2, rx: -4, ff: [22, -8], fb: [-26, -8], ht: 0.05 },
      { t: 0.28, hip: [-10, -52], hf: [0, -70], hb: [-24, -82], lean: -10, rx: -10, ff: [26, -8], fb: [-30, -8], ht: 0.12 },
      { t: 0.52, hip: [2, -86], hf: [26, -148], hb: [-12, -142], lean: 4, rx: 4, ry: -84, ff: [22, -46], fb: [-24, -40], ht: -0.04 },
      { t: 0.68, hip: [4, -94], hf: [34, -164], hb: [-8, -156], lean: 7, rx: 6, ry: -158, ff: [20, -62], fb: [-26, -54], ht: -0.08 },
      { t: 0.80, hip: [18, -60], hf: [44, -52], hb: [18, -48], lean: 20, rx: 12, ry: 0, ff: [40, -8], fb: [-30, -8], ht: 0.14 },
      { t: 0.95, hip: [12, -68], hf: [46, -68], hb: [14, -64], lean: 13, rx: 8, ht: 0.07 },
      { t: 1.25, hip: [8, -72], hf: [40, -82], hb: [4, -80], lean: 8, rx: 5, ht: 0.04 },
      { t: 1.65, hip: [4, -78], hf: [36, -98], hb: [-8, -100], lean: 5, rx: 2, ht: 0.03, ff: [24, -8], fb: [-22, -8] },
      { t: 2.30, hip: [0, -80], hf: [26, -104], hb: [-12, -104], lean: 3, rx: 0, ry: 0, ff: [20, -8], fb: [-20, -8], ht: 0.03 }
    ]);
  }
  if (heroes.chiyu) {
    heroes.chiyu.ult.pose = mk(C_BASE, [
      { t: 0, hip: [-6, -74], hf: [8, -96], hb: [-10, -98], wf: -0.8, lean: -2, rx: -6, ry: 0, ht: 0.04, ff: [22, -8], fb: [-26, -8] },
      { t: 0.28, hip: [-10, -66], hf: [0, -84], hb: [-14, -90], wf: -1.2, lean: -6, rx: -12, ht: 0.07 },
      { t: 0.50, hip: [0, -72], hf: [22, -100], hb: [2, -98], wf: -0.5, lean: 4, rx: -2, ry: -2, ht: 0.02 },
      { t: 0.64, hip: [22, -76], hf: [64, -106], hb: [8, -102], wf: 0.0, lean: 18, rx: 14, ry: -2, ff: [38, -8], fb: [-28, -8], ht: 0.05 },
      { t: 0.78, hip: [16, -78], hf: [52, -103], hb: [6, -100], wf: -0.08, lean: 14, rx: 10, ry: 0, ht: 0.04 },
      { t: 0.92, hip: [24, -76], hf: [66, -105], hb: [10, -102], wf: 0.01, lean: 19, rx: 15, ry: -2, ht: 0.05 },
      { t: 1.08, hip: [14, -80], hf: [42, -104], hb: [2, -100], wf: -0.3, lean: 8, rx: 6, ry: 0, ht: 0.03 },
      { t: 1.24, hip: [28, -75], hf: [68, -108], hb: [12, -102], wf: 0.0, lean: 20, rx: 18, ry: -4, ff: [42, -8], fb: [-30, -8], ht: 0.05 },
      { t: 1.45, hip: [24, -78], hf: [60, -108], hb: [8, -102], wf: -0.12, lean: 15, rx: 14, ry: 0, ht: 0.03 },
      { t: 1.75, hip: [12, -80], hf: [46, -106], hb: [0, -100], wf: -0.28, lean: 8, rx: 6, ht: 0.02 },
      { t: 2.45, hip: [0, -81], hf: [26, -104], hb: [-2, -100], wf: -0.32, lean: 2, rx: 0, ry: 0, ff: [20, -8], fb: [-20, -8], ht: 0.03 }
    ]);
  }
  if (heroes.bailu) {
    heroes.bailu.ult.pose = mk(B_BASE, [
      { t: 0, hip: [-4, -76], hf: [20, -102], hb: [-8, -114], pull: 0.5, wf: -0.12, lean: 3, rx: 0, ry: 0, ff: [22, -8], fb: [-24, -8], arrow: 1, ht: 0.04 },
      { t: 0.22, hip: [-6, -70], hf: [16, -98], hb: [-10, -112], pull: 0.8, wf: -0.16, lean: -2, rx: -2, ry: 0, arrow: 1, ht: 0.05 },
      { t: 0.40, hip: [2, -88], hf: [22, -122], hb: [-4, -130], pull: 1, wf: -0.2, lean: 2, rx: 2, ry: -32, ff: [26, -30], fb: [-16, -22], arrow: 1, ht: 0.0 },
      { t: 0.62, hip: [2, -90], hf: [24, -124], hb: [-6, -132], pull: 1.05, wf: -0.16, lean: 2, rx: 2, ry: -36, ff: [24, -32], fb: [-18, -24], arrow: 1, ht: 0.0 },
      { t: 0.86, hip: [2, -88], hf: [32, -120], hb: [10, -126], pull: 0.15, wf: 0.02, lean: 8, rx: 4, ry: -30, ff: [22, -30], fb: [-20, -24], arrow: 0, ht: 0.02 },
      { t: 1.02, hip: [-2, -86], hf: [28, -122], hb: [4, -128], pull: 0.2, wf: -0.02, lean: 5, rx: 2, ry: -26, arrow: 0, ht: 0.02 },
      { t: 1.18, hip: [2, -88], hf: [32, -120], hb: [10, -126], pull: 0.15, wf: 0.04, lean: 8, rx: 4, ry: -28, arrow: 0, ht: 0.02 },
      { t: 1.34, hip: [-2, -86], hf: [28, -122], hb: [4, -128], pull: 0.2, wf: -0.02, lean: 5, rx: 2, ry: -24, arrow: 0 },
      { t: 1.50, hip: [0, -82], hf: [30, -116], hb: [8, -124], pull: 0.2, wf: 0.02, lean: 8, rx: 2, ry: -8, ff: [22, -8], fb: [-20, -8], arrow: 0, ht: 0.02 },
      { t: 1.66, hip: [-2, -74], hf: [24, -108], hb: [0, -118], pull: 0.4, wf: -0.06, lean: 5, rx: 0, ry: 0, ff: [22, -8], fb: [-22, -8], arrow: 1, ht: 0.04 },
      { t: 1.74, hip: [-6, -72], hf: [18, -98], hb: [-12, -116], pull: 1.15, wf: -0.18, lean: -3, rx: -3, ry: 0, arrow: 1, ht: 0.02 },
      { t: 1.84, hip: [6, -78], hf: [36, -112], hb: [16, -118], pull: 0.05, wf: 0.06, lean: 12, rx: 8, arrow: 0, ht: 0.02 },
      { t: 2.10, hip: [2, -81], hf: [28, -111], hb: [6, -120], pull: 0.3, wf: -0.02, lean: 4, rx: 2, arrow: 0 },
      { t: 2.45, hip: [0, -81], hf: [26, -111], hb: [3, -121], pull: 0.3, wf: -0.06, lean: 2, rx: 0, arrow: 0, ht: 0.02 }
    ]);
  }
  if (heroes.yeya) {
    heroes.yeya.ult.pose = mk(Y_BASE, [
      { t: 0, hip: [-6, -72], hf: [10, -94], hb: [-18, -94], wf: -1.6, wb: -1.9, lean: -3, rx: -5, ff: [22, -8], fb: [-26, -8], ht: 0.04 },
      { t: 0.25, hip: [-10, -62], hf: [0, -82], hb: [-24, -86], wf: 1.9, wb: -2.6, lean: -7, rx: -10, ht: 0.08 },
      { t: 0.50, hip: [6, -78], hf: [26, -104], hb: [-8, -104], wf: -0.7, wb: -2.4, lean: 4, rx: 2, ry: -4, ht: 0.02 },
      { t: 0.78, hip: [18, -78], hf: [54, -104], hb: [0, -104], wf: 0.5, wb: -2.6, lean: 14, rx: 12, ry: -2, ff: [36, -8], fb: [-28, -8], ht: 0.05 },
      { t: 0.93, hip: [20, -78], hf: [30, -122], hb: [14, -98], wf: -1.2, wb: 0.8, lean: 16, rx: 14, ht: 0.04 },
      { t: 1.08, hip: [22, -78], hf: [56, -116], hb: [6, -100], wf: -1.5, wb: 0.5, lean: 16, rx: 16, ht: 0.03 },
      { t: 1.23, hip: [18, -78], hf: [48, -100], hb: [0, -108], wf: 0.7, wb: -2.7, lean: 15, rx: 13, ht: 0.05 },
      { t: 1.38, hip: [20, -78], hf: [40, -122], hb: [12, -98], wf: -1.3, wb: 0.9, lean: 16, rx: 14, ht: 0.04 },
      { t: 1.52, hip: [8, -72], hf: [22, -102], hb: [-8, -102], wf: -0.9, wb: -2.3, lean: 4, rx: 4, ry: -2, ht: 0.02 },
      { t: 1.68, hip: [24, -76], hf: [60, -106], hb: [18, -108], wf: 0.6, wb: 0.95, lean: 18, rx: 18, ry: 0, ff: [38, -8], fb: [-30, -8], ht: 0.05 },
      { t: 1.88, hip: [20, -79], hf: [50, -112], hb: [8, -100], wf: -0.4, wb: -0.3, lean: 12, rx: 12, ht: 0.02 },
      { t: 2.05, hip: [12, -80], hf: [40, -108], hb: [-2, -102], wf: -0.5, wb: -1.6, lean: 7, rx: 6, ht: 0.02 },
      { t: 2.35, hip: [0, -81], hf: [26, -104], hb: [-12, -104], wf: -0.8, wb: -2.2, lean: 2, rx: 0, ry: 0, ff: [18, -8], fb: [-18, -8], ht: 0.02 }
    ]);
  }

  /* 供 game.js / art.js 使用的快捷读取 */
  STG.COMBAT.getMove = function (heroId, idx) {
    var kit = STG.COMBAT[heroId];
    if (!kit || !heroes[heroId]) return null;
    return heroes[heroId].attacks[idx] || null;
  };
})();
