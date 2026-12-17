/* ==========================================================================
   《甲虫冒险》声音 v2
   - 首次真实手势解锁（含 iOS 静音 buffer 兼容）
   - 分层 WebAudio 打击音效：瞬态 / 主体冲击 / 材质纹理 / 点缀尾音
   - 每关生成式音乐：鼓组、低音、旋律、琶音与和声铺底（更清晰、更饱满）
   - 分析器 debug 接口：STG.audio.debug()
   ========================================================================== */
(function () {
  'use strict';
  var STG = (window.STG = window.STG || {});
  var au = (STG.audio = {});
  var ctx = null, master, comp, analyser, sfxGain, musicGain, noiseBuf;
  var musicTimer = null, musicCfg = null, musicStep = 0, nextNote = 0, intensity = 0;
  var sfxVol = 0.95, musVol = 0.8;
  var unlockPromise = null;

  function init() {
    if (ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 8;
      comp.ratio.value = 4;
      comp.attack.value = 0.003;
      comp.release.value = 0.17;
      analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      master = ctx.createGain();
      master.gain.value = 0.94;
      master.connect(comp);
      comp.connect(analyser);
      analyser.connect(ctx.destination);
      sfxGain = ctx.createGain();
      sfxGain.gain.value = sfxVol;
      sfxGain.connect(master);
      musicGain = ctx.createGain();
      musicGain.gain.value = musVol;
      musicGain.connect(master);
      // 1s 白噪声，供冲击、爆炸与镲片使用
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return true;
    } catch (err) {
      ctx = null;
      return false;
    }
  }
  function ready() { return !!ctx && ctx.state === 'running'; }
  au.init = init;
  au.isRunning = function () { return ready(); };
  au.unlock = function () {
    if (!init()) return Promise.resolve(false);
    if (ctx.state === 'running') return Promise.resolve(true);
    try {
      // iOS / 部分 Android：在恢复上下文时播放一个极短静音 buffer，确保音频线程真正启动
      var b = ctx.createBuffer(1, 1, ctx.sampleRate);
      var s = ctx.createBufferSource();
      s.buffer = b;
      s.connect(ctx.destination);
      s.start(0);
      var p = ctx.resume();
      // 注意：每次用户手势都重新尝试 resume；上一次 resume 可能因浏览器策略停在 pending
      unlockPromise = Promise.resolve(p).then(function () {
        return ctx.state === 'running';
      }, function () {
        return false;
      });
      return unlockPromise;
    } catch (err) {
      unlockPromise = null;
      return Promise.resolve(false);
    }
  };
  au.setSfxVolume = function (v) { sfxVol = v; if (sfxGain) sfxGain.gain.value = v; };
  au.setMusicVolume = function (v) { musVol = v; if (musicGain) musicGain.gain.value = v; };
  au.isMusicPlaying = function () { return !!musicTimer; };
  au.debug = function () {
    if (!ctx) return { supported: !!(window.AudioContext || window.webkitAudioContext), state: 'uninitialized', music: null, sfxVol: sfxVol, musicVol: musVol };
    var peak = 0, rms = 0;
    try {
      var arr = new Float32Array(analyser.fftSize);
      analyser.getFloatTimeDomainData(arr);
      var sum = 0;
      for (var i = 0; i < arr.length; i++) { var v = arr[i]; sum += v * v; if (Math.abs(v) > peak) peak = Math.abs(v); }
      rms = Math.sqrt(sum / arr.length);
    } catch (e) {}
    return {
      state: ctx.state, sampleRate: ctx.sampleRate, currentTime: ctx.currentTime,
      sfxVol: sfxGain ? sfxGain.gain.value : 0, musicVol: musicGain ? musicGain.gain.value : 0,
      master: master ? master.gain.value : 0, music: musicCfg, musicStep: musicStep, intensity: intensity,
      peak: peak, rms: rms
    };
  };

  function noiseNode(t, dur, f0, f1, q, vol, type, dest, delay) {
    if (!ctx) return;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    var f = ctx.createBiquadFilter();
    f.type = type || 'bandpass';
    f.frequency.setValueAtTime(f0, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    f.Q.value = q || 1;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(dest || sfxGain);
    src.start(t);
    src.stop(t + dur + 0.03);
  }
  function toneNode(t, type, f0, f1, dur, vol, dest, attack) {
    if (!ctx) return;
    var o = ctx.createOscillator();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(Math.max(20, f0), t);
    if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    var g = ctx.createGain();
    var a = attack == null ? 0.005 : attack;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || sfxGain);
    o.start(t);
    o.stop(t + dur + 0.04);
  }

  /* ---------------- 战斗音效 ---------------- */
  var sfx = {
    hit: function (o) {
      if (!ready()) return;
      o = o || {};
      var t = ctx.currentTime;
      var p = o.power || 1;
      var v = Math.min(1.25, 0.42 + p * 0.32) * (o.crit ? 1.12 : 1);
      if (o.block) {
        noiseNode(t, 0.09, 2400, 1600, 3, v * 0.7, 'bandpass');
        toneNode(t, 'triangle', 260, 140, 0.12, v * 0.45);
        toneNode(t, 'square', 880, 660, 0.07, v * 0.15);
        return;
      }
      // 瞬态：刀锋进入的脆响
      noiseNode(t, 0.032, 3400, 2200, 0.7, v, 'highpass');
      // 主体冲击
      noiseNode(t, 0.11, 1000, 280, 1.2, v * 0.8, 'bandpass');
      toneNode(t, o.crit ? 'triangle' : 'sine', o.crit ? 560 : 330 + p * 70, 78, 0.17, v * 0.75);
      // 材质纹理
      if (o.material === 'metal') {
        toneNode(t, 'square', 1280, 760, 0.18, v * 0.12);
        toneNode(t + 0.012, 'triangle', 2100, 1400, 0.13, v * 0.06);
        noiseNode(t, 0.24, 4800, 2400, 2, v * 0.22, 'bandpass');
      } else if (o.material === 'bone') {
        noiseNode(t + 0.01, 0.07, 3400, 2200, 4, v * 0.45, 'bandpass');
        toneNode(t + 0.005, 'triangle', 760, 520, 0.08, v * 0.1);
      } else if (o.material === 'goo') {
        noiseNode(t, 0.17, 460, 160, 2.6, v * 0.55, 'lowpass');
        toneNode(t, 'sine', 240, 90, 0.14, v * 0.25);
      } else {
        noiseNode(t, 0.08, 1700, 600, 1.5, v * 0.32, 'bandpass');
      }
      // 武器材质：让拳、刀、枪、弓、双刃在命中时各有自己的尾音
      if (o.weapon === 'gauntlet') {
        toneNode(t, 'sine', 96, 44, 0.2, v * 0.3);
        noiseNode(t, 0.08, 520, 220, 1.2, v * 0.24, 'lowpass');
      } else if (o.weapon === 'katana') {
        toneNode(t + 0.01, 'triangle', 2100, 1450, 0.15, v * 0.07);
        noiseNode(t, 0.18, 5200, 3000, 1.4, v * 0.12, 'highpass');
      } else if (o.weapon === 'lance') {
        toneNode(t, 'square', 1450, 880, 0.17, v * 0.07);
        noiseNode(t, 0.17, 3600, 1500, 1.8, v * 0.18, 'bandpass');
      } else if (o.weapon === 'twin') {
        noiseNode(t, 0.04, 5200, 4200, 2, v * 0.22, 'highpass');
        noiseNode(t + 0.035, 0.05, 4600, 3600, 2, v * 0.16, 'highpass');
      } else if (o.weapon === 'bow') {
        noiseNode(t, 0.07, 3600, 2200, 1.5, v * 0.22, 'bandpass');
        toneNode(t + 0.01, 'triangle', 1900, 880, 0.09, v * 0.06);
      }
      // 暴击 / 终结的尾音
      if (o.crit) {
        noiseNode(t, 0.28, 5600, 3000, 0.5, v * 0.5, 'highpass');
        toneNode(t + 0.008, 'sawtooth', 900, 1900, 0.2, v * 0.16);
        toneNode(t + 0.01, 'triangle', 2300, 3000, 0.16, v * 0.08);
      }
      if (o.finish) {
        noiseNode(t + 0.02, 0.42, 1800, 220, 0.9, v * 0.55, 'bandpass');
        toneNode(t + 0.02, 'sine', 128, 42, 0.46, v * 0.6);
        noiseNode(t + 0.02, 0.3, 5200, 1800, 0.6, v * 0.18, 'highpass');
      }
    },
    whoosh: function (o) {
      if (!ready()) return;
      o = o || {};
      var t = ctx.currentTime + (o.delay || 0);
      noiseNode(t, o.dur || 0.18, o.f0 || 520, o.f1 || 1700, 1.4, (o.vol || 0.3), 'bandpass');
      if (o.vol && o.vol > 0.2) toneNode(t, 'sine', 260, 90, 0.12, o.vol * 0.25);
    },
    slash: function (o) {
      if (!ready()) return;
      o = o || {};
      var t = ctx.currentTime + (o.delay || 0);
      var v = o.vol || 0.36;
      noiseNode(t, 0.13, 1600, 5600, 1.2, v, 'bandpass');
      noiseNode(t + 0.015, 0.3, 600, 140, 1.4, v * 0.4, 'lowpass');
      toneNode(t, 'triangle', 520, 1700, 0.12, v * 0.32);
    },
    shoot: function (o) {
      if (!ready()) return;
      o = o || {};
      var t = ctx.currentTime + (o.delay || 0);
      var v = o.vol || 1;
      toneNode(t, 'triangle', 820, 270, 0.16, 0.3 * v);
      noiseNode(t, 0.16, 3200, 1600, 2, 0.28 * v, 'bandpass');
      noiseNode(t + 0.01, 0.38, 5400, 2400, 0.6, 0.14 * v, 'highpass');
      toneNode(t + 0.02, 'sine', 120, 60, 0.12, 0.16 * v);
    },
    explosion: function (o) {
      if (!ready()) return;
      o = o || {};
      var t = ctx.currentTime + (o.delay || 0);
      var v = o.vol || 0.9;
      noiseNode(t, 0.52, 900, 80, 0.8, v, 'lowpass');
      noiseNode(t, 0.24, 2600, 700, 1, v * 0.65, 'bandpass');
      toneNode(t, 'sine', 135, 34, 0.62, v * 0.95);
      toneNode(t + 0.02, 'sawtooth', 205, 58, 0.38, v * 0.28);
      noiseNode(t + 0.04, 0.2, 5200, 1600, 0.7, v * 0.16, 'highpass');
    },
    dash: function () {
      if (!ready()) return;
      var t = ctx.currentTime;
      noiseNode(t, 0.22, 1800, 560, 1.6, 0.32, 'bandpass');
      toneNode(t, 'triangle', 460, 950, 0.16, 0.18);
    },
    jump: function () {
      if (!ready()) return;
      var t = ctx.currentTime;
      toneNode(t, 'triangle', 280, 600, 0.15, 0.24);
      noiseNode(t, 0.09, 900, 1800, 2, 0.12, 'bandpass');
    },
    land: function () {
      if (!ready()) return;
      var t = ctx.currentTime;
      toneNode(t, 'sine', 170, 62, 0.13, 0.28);
      noiseNode(t, 0.1, 700, 240, 1.2, 0.16, 'lowpass');
    },
    hurt: function () {
      if (!ready()) return;
      var t = ctx.currentTime;
      toneNode(t, 'sawtooth', 440, 130, 0.2, 0.3);
      noiseNode(t, 0.16, 1300, 380, 1.3, 0.32, 'bandpass');
      toneNode(t, 'sine', 170, 70, 0.18, 0.3);
    },
    death: function () {
      if (!ready()) return;
      var t = ctx.currentTime;
      noiseNode(t, 0.75, 1400, 110, 0.8, 0.48, 'lowpass');
      toneNode(t, 'sawtooth', 270, 44, 0.7, 0.28);
      toneNode(t + 0.05, 'sine', 110, 34, 0.64, 0.46);
    },
    heal: function () {
      if (!ready()) return;
      var t = ctx.currentTime;
      [523, 659, 880, 1046].forEach(function (f, i) { toneNode(t + i * 0.075, 'sine', f, f, 0.26, 0.17); });
    },
    pickup: function () {
      if (!ready()) return;
      var t = ctx.currentTime;
      toneNode(t, 'sine', 700, 1250, 0.12, 0.2);
      toneNode(t + 0.05, 'sine', 1200, 1750, 0.14, 0.16);
    },
    checkpoint: function () {
      if (!ready()) return;
      var t = ctx.currentTime;
      [392, 523, 659, 784].forEach(function (f, i) {
        toneNode(t + i * 0.09, 'sine', f, f, 0.52, 0.15);
        toneNode(t + i * 0.09, 'triangle', f * 2, f * 2, 0.22, 0.04);
      });
    },
    clear: function () {
      if (!ready()) return;
      var t = ctx.currentTime;
      [392, 523, 659, 784, 1046, 1318].forEach(function (f, i) {
        toneNode(t + i * 0.11, 'triangle', f, f, 0.75, 0.17);
        toneNode(t + i * 0.11, 'sine', f * 0.5, f * 0.5, 0.65, 0.13);
      });
      noiseNode(t, 1.2, 3600, 1200, 0.7, 0.12, 'highpass');
    },
    bossRoar: function () {
      if (!ready()) return;
      var t = ctx.currentTime;
      toneNode(t, 'sawtooth', 72, 42, 1.15, 0.4, null, 0.08);
      toneNode(t + 0.04, 'square', 108, 64, 0.95, 0.2, null, 0.1);
      noiseNode(t, 1.25, 640, 110, 1.2, 0.48, 'lowpass');
      noiseNode(t + 0.1, 0.8, 1800, 380, 1.4, 0.25, 'bandpass');
      toneNode(t + 0.25, 'sine', 52, 34, 0.9, 0.4);
    },
    phase: function () {
      if (!ready()) return;
      var t = ctx.currentTime;
      toneNode(t, 'sawtooth', 160, 46, 0.95, 0.28, null, 0.05);
      noiseNode(t, 1.15, 2400, 160, 0.8, 0.44, 'bandpass');
      [140, 196, 294, 392].forEach(function (f, i) { toneNode(t + 0.1 + i * 0.11, 'triangle', f, f * 1.5, 0.42, 0.16); });
    },
    bossDie: function () {
      if (!ready()) return;
      var t = ctx.currentTime;
      for (var i = 0; i < 5; i++) {
        var d = i * 0.16;
        noiseNode(t + d, 0.75, 1000 - i * 110, 60, 0.8, 0.42, 'lowpass');
        toneNode(t + d, 'sine', 150 - i * 18, 30, 0.74, 0.42);
      }
      toneNode(t + 0.2, 'sawtooth', 300, 40, 1.2, 0.22);
    },
    ultCharge: function () {
      if (!ready()) return;
      var t = ctx.currentTime;
      toneNode(t, 'sawtooth', 100, 520, 0.55, 0.18, null, 0.28);
      toneNode(t, 'sine', 220, 880, 0.55, 0.12, null, 0.3);
      noiseNode(t, 0.55, 600, 4200, 1.4, 0.3, 'bandpass');
      noiseNode(t + 0.35, 0.22, 5200, 2400, 0.8, 0.26, 'highpass');
    },
    ultBurst: function () {
      if (!ready()) return;
      var t = ctx.currentTime;
      noiseNode(t, 0.75, 4200, 520, 0.8, 0.62, 'bandpass');
      noiseNode(t, 0.32, 220, 62, 0.9, 0.68, 'lowpass');
      toneNode(t, 'sine', 170, 36, 0.65, 0.62);
      toneNode(t, 'triangle', 880, 1320, 0.42, 0.2);
      toneNode(t + 0.04, 'triangle', 1320, 660, 0.48, 0.15);
      noiseNode(t + 0.06, 0.5, 6200, 3000, 0.6, 0.2, 'highpass');
    },
    shield: function () {
      if (!ready()) return;
      var t = ctx.currentTime;
      noiseNode(t, 0.46, 700, 170, 1.4, 0.42, 'lowpass');
      toneNode(t, 'sine', 124, 48, 0.38, 0.42);
      toneNode(t, 'triangle', 360, 190, 0.16, 0.14);
    },
    ink: function () {
      if (!ready()) return;
      var t = ctx.currentTime;
      noiseNode(t, 0.38, 340, 86, 2.2, 0.36, 'lowpass');
      toneNode(t, 'sine', 180, 68, 0.3, 0.22, null, 0.02);
      toneNode(t, 'triangle', 520, 180, 0.26, 0.08, null, 0.12);
    },
    ui: function () {
      if (!ready()) return;
      var t = ctx.currentTime;
      toneNode(t, 'triangle', 660, 920, 0.09, 0.16);
      toneNode(t + 0.02, 'sine', 1320, 1320, 0.08, 0.06);
    },
    warn: function () {
      if (!ready()) return;
      var t = ctx.currentTime;
      toneNode(t, 'square', 880, 880, 0.08, 0.09);
      toneNode(t + 0.12, 'square', 880, 880, 0.08, 0.07);
    },
  };
  var lastSfxAt = {};
  function dedupeSfx(name) {
    // 同一帧打中多个目标或连段多段命中时，避免叠出十几层相同的合成节点；
    // 18~22ms 内同名音效只保留一层，听感几乎不变，但能明显减轻主线程负担。
    var gap = name === 'hit' ? 0.018 : (name === 'slash' || name === 'whoosh' ? 0.022 : 0);
    if (!gap) return true;
    var t = ctx.currentTime;
    if (lastSfxAt[name] != null && t - lastSfxAt[name] < gap) return false;
    lastSfxAt[name] = t;
    return true;
  }
  au.sfx = function (name, opt) {
    var fn = sfx[name];
    if (!fn || !ctx) return;
    if (ctx.state !== 'running') {
      // 若上下文被浏览器/系统挂起，先尝试恢复；恢复后补播这一次音效，避免“没声音”
      try {
        var p = ctx.resume();
        if (p && p.then) {
          p.then(function () {
            if (ctx.state !== 'running' || !dedupeSfx(name)) return;
            try { fn(opt || {}); } catch (err) {}
          }, function () {});
        }
      } catch (err) {}
      return;
    }
    if (!dedupeSfx(name)) return;
    try { fn(opt || {}); } catch (err) { /* 音频节点偶发异常不阻断战斗 */ }
  };

  /* ---------------- 生成式关卡音乐 ---------------- */
  var SCALES = {
    minorPent: [0, 3, 5, 7, 10],
    dorian: [0, 2, 3, 5, 7, 9, 10],
    phrygian: [0, 1, 3, 5, 7, 8, 10],
  };
  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  var PATTERNS = {
    minorPent: {
      bass: [0, null, 0, null, 0, 5, null, 0, 0, null, 0, 7, 0, null, 5, 3],
      lead: [0, 2, 4, 2, 3, 1, 4, 2, 0, 2, 4, 3, 2, 1, 0, 2]
    },
    dorian: {
      bass: [0, null, 0, 7, 0, null, 5, null, 0, null, 0, 7, 3, null, 5, 2],
      lead: [0, 1, 2, 3, 2, 1, 4, 3, 0, 1, 2, 4, 3, 2, 1, 0]
    },
    phrygian: {
      bass: [0, null, 0, 1, 0, null, 4, null, 0, null, 0, 1, 0, 3, 1, null],
      lead: [0, 1, 3, 1, 2, 1, 4, 2, 0, 1, 3, 2, 1, 0, 4, 1]
    },
  };
  function scheduleStep(step, t) {
    if (!musicCfg) return;
    var bpm = musicCfg.bpm || 100;
    var sc = SCALES[musicCfg.scale] || SCALES.minorPent;
    var pat = PATTERNS[musicCfg.scale] || PATTERNS.minorPent;
    var s = step % 16;
    var bar = Math.floor(step / 16) % 4;
    var root = musicCfg.root + (bar === 3 ? -2 : 0);
    var boss = intensity > 0;
    var swell = 1 + (bar === 3 ? 0.06 : 0);
    // 鼓组：底鼓 / 军鼓 / 踩镲 / 开镲
    if (s === 0 || s === 8 || (s === 6 && bar % 2 === 1) || (boss && s === 10)) {
      toneNode(t, 'sine', 105, 38, 0.26, 0.52 * swell, musicGain, 0.004);
      toneNode(t, 'triangle', 60, 40, 0.2, 0.22, musicGain, 0.004);
      noiseNode(t, 0.055, 2600, 900, 1.6, 0.11, 'lowpass', musicGain);
    }
    if (s === 4 || s === 12) {
      noiseNode(t, 0.14, 2000, 900, 1.1, 0.24, 'bandpass', musicGain);
      toneNode(t, 'triangle', 158, 92, 0.11, 0.16, musicGain);
    }
    if (s % 2 === 0) noiseNode(t, 0.036, 6800, 4400, 2, boss ? 0.09 : 0.065, 'highpass', musicGain);
    if (s === 14) noiseNode(t, 0.14, 6000, 3600, 1.2, boss ? 0.1 : 0.075, 'highpass', musicGain);
    // 低音
    var b = pat.bass[s];
    if (b != null) {
      var bn = root + b - 12;
      toneNode(t, 'triangle', midi(bn), midi(bn), 0.34, 0.31, musicGain, 0.008);
      toneNode(t, 'sine', midi(bn - 12), midi(bn - 12), 0.38, 0.19, musicGain, 0.02);
      toneNode(t, 'sawtooth', midi(bn), midi(bn), 0.16, 0.06, musicGain, 0.01);
    }
    // 主旋律（每小节按固定节奏型出现，带八度跳进）
    var l = pat.lead[s];
    var leap = (s === 3 || s === 10) ? 12 : 0;
    var ln = root + 24 + sc[l % sc.length] + leap;
    if (s % 2 === 0 || (bar % 2 === 1 && s % 4 === 1)) {
      toneNode(t, 'triangle', midi(ln), midi(ln), 0.26, 0.13, musicGain, 0.008);
      toneNode(t, 'sine', midi(ln + 12), midi(ln + 12), 0.22, 0.045, musicGain, 0.008);
    }
    // 高音琶音（连贯的晶亮层，让合成器旋律更“满”）
    if (s % 2 === 1 || (s === 2 || s === 6 || s === 10)) {
      var an = root + 36 + sc[(s * 2 + bar) % sc.length];
      toneNode(t, 'sine', midi(an), midi(an), 0.14, 0.034, musicGain, 0.005);
    }
    // 和声铺底
    if (s === 0) {
      var chordRoot = root + 12;
      [0, 3, 7, 12].forEach(function (iv, idx) {
        var f = midi(chordRoot + iv);
        var o = ctx.createOscillator();
        o.type = idx === 0 ? 'sawtooth' : 'sine';
        o.frequency.value = f;
        o.detune.value = idx % 2 ? 5 : -5;
        var g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(idx === 0 ? 0.026 : 0.042, t + 0.5);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 2.45);
        o.connect(g); g.connect(musicGain);
        o.start(t); o.stop(t + 2.6);
      });
    }
    // 段落过渡：上升噪声扫频
    if (bar === 2 && s === 8 && step > 15) {
      noiseNode(t, 0.5, 700, 3200, 1.2, 0.09, 'bandpass', musicGain);
    }
    // Boss 战加层
    if (boss) {
      if (s === 14) toneNode(t, 'sawtooth', midi(root + 36), midi(root + 36), 0.42, 0.035, musicGain, 0.04);
      if (s === 0) noiseNode(t, 0.45, 320, 80, 1.4, 0.16, 'lowpass', musicGain);
    }
  }
  function musicTick() {
    if (!ctx || !musicCfg) return;
    if (ctx.state !== 'running') {
      nextNote = ctx.currentTime + 0.06;
      return;
    }
    var stepDur = 60 / (musicCfg.bpm || 100) / 4;
    if (nextNote < ctx.currentTime - 0.2) nextNote = ctx.currentTime + 0.04;
    // 预排 0.45s：即便战斗特效造成主线程卡顿，背景音乐也不会断拍
    while (nextNote < ctx.currentTime + 0.45) {
      try { scheduleStep(musicStep, nextNote); } catch (err) {}
      nextNote += stepDur;
      musicStep++;
    }
  }
  au.startMusic = function (cfg) {
    if (!init()) return;
    au.stopMusic();
    musicCfg = cfg || { root: 45, scale: 'minorPent', bpm: 96 };
    musicStep = 0;
    nextNote = ctx.currentTime + 0.08;
    if (musicGain) musicGain.gain.setTargetAtTime(musVol, ctx.currentTime, 0.03);
    musicTimer = setInterval(musicTick, 55);
  };
  au.stopMusic = function () {
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    musicCfg = null;
  };
  au.setIntensity = function (v) { intensity = v ? 1 : 0; };
})();
