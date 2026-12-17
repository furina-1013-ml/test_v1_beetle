/* ==========================================================================
   《甲虫冒险》主引擎 · 第一部分：状态 / 输入 / UI / 存档 / 公共工具
   ========================================================================== */
(function () {
  'use strict';
  var STG = window.STG;
  var $ = function (id) { return document.getElementById(id); };
  var TAU = Math.PI * 2;
  var INK = '#0a0c13';
  var PAPER = '#f4ead8';
  var SAVE_KEY = 'inkline_ten_gates_save_v2';
  var SETTINGS_KEY = 'inkline_ten_gates_settings_v1';
  var UNLOCK_KEY = 'inkline_ten_gates_unlock_v1';
  var SWITCH_CD = 0.62;
  var canvas = $('game');
  var ctx = canvas.getContext('2d');
  var game = { mode: 'title', t: 0, time: 0 };
  var G = game;
  window.STG.game = game;

  /* ---------------- 视图 ---------------- */
  var W = 0, H = 0, dpr = 1, zoom = 1, viewW = 0, groundY = 0;
  // 自适应渲染精度：高 DPI 屏默认封顶 1.5×，战斗掉帧时自动降分辨率，流畅后再慢慢回升
  var baseDpr = 1, qualityScale = 1;
  var perfWin = { t: 0, n: 0, lock: 0, good: 0 };
  var cam = { x: 0, shake: 0, shakeX: 0, shakeY: 0 };
  var titleCamX = 300;

  /* ---------------- 数据快捷 ---------------- */
  var HERO_MAP = {};
  STG.HEROES.forEach(function (h) { HERO_MAP[h.id] = h; });
  var ENEMY = STG.ENEMIES;
  var LEVELS = STG.LEVELS;

  /* ---------------- 流程与战斗状态 ---------------- */
  var mode = 'title';
  var heroId = 'qinglan';
  var player = null;
  var level = null;
  var levelIndex = 0;
  var heroCfg = null;
  var enemies = [];
  var eprojs = [];
  var pprojs = [];
  var hazards = [];
  var pickups = [];
  var particles = [];
  var slashes = [];
  var popups = [];
  var fxQueue = [];
  var ghosts = [];
  var ultSeq = null;
  var adds = [];
  var uidSeq = 1;
  var nextEncounter = 0;
  var checkpointIndex = 0;
  var checkpointX = 90;
  var checkpointEnergy = 0;
  // 所有角色的初始大技能量基数（能量上限 100，奥义消耗 100）
  var INITIAL_ULT_ENERGY = 50;
  var encounterActive = null;
  var arena = null;
  var boss = null;
  var bossDefeated = false;
  var exitGate = null;
  var currentAct = 0;
  var actFade = 0;
  var hitstop = 0;
  var slowmoT = 0, slowmoScale = 0.35;
  var cine = null;
  var pendingOver = 0;
  var winT = 0;
  var bossDeath = null;
  var pausedFrom = null;
  var levelTime = 0;
  var damageTaken = 0;
  var kills = 0;
  var comboCount = 0;
  var comboTimer = 0;
  var maxCombo = 0;
  var muted = false;
  var selectedHeroId = 'qinglan';
  var selectedLevelIndex = 0;
  var party = [];
  var activeSlot = 0;
  var switchCD = 0;
  var unlockedLevels = [];
  var save = null;
  var settings = { music: true, sfx: true };
  var flashTimeout = null, bannerTimeout = null, cutinTimeout = null, toastTimeout = null, moveCallTimeout = null;
  var flashScratch = null, flashCtx = null;
  var titleBannerShown = false;
  var uiCache = {};
  var partyCache = [];
  var routeMarkCache = null;
  var pendingUnlockAnim = {};
  var animatingUnlock = {};
  var unlockAnimTimers = {};
  var relockArmBtn = null, relockArmTimer = null;

  /* ---------------- 输入 ---------------- */
  var held = { left: false, right: false, attack: false, jump: false };
  var pressed = { attack: false, jump: false, skill: false, dodge: false, ult: false };
  var joy = { active: false, id: null, startX: 0, startY: 0, dx: 0, dy: 0, R: 42 };

  /* ---------------- 通用工具 ---------------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function sign(v) { return v < 0 ? -1 : 1; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function easeOut(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
  function easeIn(t) { t = clamp(t, 0, 1); return t * t; }
  function hexToRgb(hex) {
    hex = hex.replace('#', '');
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    var n = parseInt(hex, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgba(hex, a) {
    var c = hexToRgb(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  }
  function store(key, obj) {
    try { localStorage.setItem(key, JSON.stringify(obj)); } catch (e) {}
  }
  function readStore(key) {
    try { var s = localStorage.getItem(key); return s ? JSON.parse(s) : null; } catch (e) { return null; }
  }
  function showToast(text, dur) {
    var el = $('checkpointToast');
    el.textContent = text;
    el.classList.add('show');
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(function () { el.classList.remove('show'); }, dur || 1700);
  }
  function screenFlash(color, alpha, dur) {
    var el = $('flash');
    if (flashTimeout) clearTimeout(flashTimeout);
    el.style.transition = 'none';
    el.style.background = color || '#ffffff';
    el.style.opacity = String(alpha == null ? 0.45 : alpha);
    void el.offsetWidth;
    el.style.transition = 'opacity ' + (dur || 0.3) + 's ease-out';
    el.style.opacity = '0';
    flashTimeout = setTimeout(function () { el.style.opacity = '0'; }, (dur || 0.3) * 1000 + 80);
  }
  function showBanner(kicker, title, sub, kind, dur) {
    var el = $('banner');
    if (bannerTimeout) clearTimeout(bannerTimeout);
    el.innerHTML = '<div class="b-inner"><div class="b-kicker">' + kicker + '</div><div class="b-title">' + title + '</div>' + (sub ? '<div class="b-sub">' + sub + '</div>' : '') + '</div>';
    el.className = 'banner ' + (kind || '') + ' show';
    bannerTimeout = setTimeout(function () { el.classList.remove('show'); }, dur || 1600);
  }
  function hideBanner() {
    var el = $('banner');
    if (bannerTimeout) { clearTimeout(bannerTimeout); bannerTimeout = null; }
    el.classList.remove('show');
  }
  function drawCutArt(hero) {
    var canvas = document.getElementById('cutArt');
    if (!canvas || !STG.art) return;
    var w = Math.max(140, canvas.clientWidth || 360);
    var h = Math.max(180, canvas.clientHeight || 420);
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    var c = canvas.getContext('2d');
    if (!c) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    var A = hero.accent, A2 = hero.accent2 || '#ffffff';
    // 背景能量
    var g = c.createRadialGradient(w * 0.5, h * 0.5, 8, w * 0.5, h * 0.5, Math.max(w, h) * 0.64);
    g.addColorStop(0, rgba(A, 0.34));
    g.addColorStop(0.42, rgba(A, 0.12));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    // 刀光轨迹
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round';
    for (var k = 0; k < 3; k++) {
      c.strokeStyle = rgba(k === 1 ? A2 : A, 0.34 - k * 0.07);
      c.lineWidth = 9 - k * 2;
      c.beginPath();
      c.ellipse(w * 0.5, h * 0.54, w * (0.30 + k * 0.07), h * (0.26 + k * 0.055), -0.62, -2.05 + k * 0.1, 0.32 + k * 0.08);
      c.stroke();
    }
    // 细碎飞散的光点
    for (var s = 0; s < 16; s++) {
      var sx = w * (0.25 + ((s * 37) % 60) / 100);
      var sy = h * (0.2 + ((s * 53) % 62) / 100);
      c.fillStyle = rgba(s % 3 ? A2 : A, 0.32);
      c.beginPath();
      c.arc(sx, sy, 1 + (s % 3), 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
    // 主立绘：取终结技最漂亮的一帧
    var moves = hero.attacks || [];
    if (moves.length) {
      var mi = moves.length - 1, move = moves[mi];
      var cutTimes = { qinglan: 0.32, panyan: 0.33, chiyu: 0.345, bailu: 0.30, yeya: 0.475 };
      var st = Math.min(move.dur * 0.9, cutTimes[hero.id] != null ? cutTimes[hero.id] : move.dur * 0.4);
      var fake = {
        cfg: hero, state: 'attack', attackIndex: mi, stateT: st, stateDur: move.dur,
        facing: 1, vx: 0, vy: 0, y: 0, animT: 0.4, ultGlow: true, hitAt: move.hitAt || 0.1, id: hero.id
      };
      // 先画到离屏画布里测量透明边界，再等比缩放居中：
      // 这样不管哪个甲虫的武器/披风有多长，开场帧里都能完整展示全身
      var fitSize = 1000;
      var fit = document.createElement('canvas');
      fit.width = fitSize; fit.height = fitSize;
      var fc = fit.getContext('2d');
      var bbox = null;
      if (fc) {
        fc.save();
        fc.translate(500, 900);
        fc.scale(-1, 1);
        STG.art.drawHero(fc, fake, 0.4);
        fc.restore();
        try {
          var data = fc.getImageData(0, 0, fitSize, fitSize).data;
          var x0 = fitSize, y0 = fitSize, x1 = 0, y1 = 0, found = false;
          for (var yy = 0; yy < fitSize; yy += 2) {
            var row = yy * fitSize;
            for (var xx = 0; xx < fitSize; xx += 2) {
              if (data[(row + xx) * 4 + 3] > 80) {
                if (xx < x0) x0 = xx;
                if (xx > x1) x1 = xx;
                if (yy < y0) y0 = yy;
                if (yy > y1) y1 = yy;
                found = true;
              }
            }
          }
          if (found) {
            var bx0 = Math.max(0, x0 - 8), by0 = Math.max(0, y0 - 8);
            var bx1 = Math.min(fitSize, x1 + 8), by1 = Math.min(fitSize, y1 + 8);
            bbox = { x: bx0, y: by0, w: bx1 - bx0, h: by1 - by0 };
          }
        } catch (err) {}
      }
      c.save();
      if (bbox) {
        var bScale = Math.min((w * 0.94) / bbox.w, (h * 0.88) / bbox.h);
        var bw = bbox.w * bScale, bh = bbox.h * bScale;
        c.drawImage(fit, bbox.x, bbox.y, bbox.w, bbox.h, w * 0.5 - bw / 2, h * 0.5 - bh / 2 + h * 0.012, bw, bh);
      } else {
        var artScale = Math.min(1.92, (h * 0.9) / 225);
        c.translate(w * 0.56, h * 0.93);
        c.scale(-artScale, artScale);
        STG.art.drawHero(c, fake, 0.4);
      }
      c.restore();
    }
    // 前景斜切速度线
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (var l = 0; l < 5; l++) {
      var yy = h * (0.2 + l * 0.15);
      c.strokeStyle = rgba(l % 2 ? A2 : A, 0.14 + (l % 2) * 0.06);
      c.lineWidth = l === 2 ? 3 : 1.4;
      c.beginPath();
      c.moveTo(w * 0.08, yy + h * 0.12);
      c.lineTo(w * 0.94, yy - h * 0.12);
      c.stroke();
    }
    c.restore();
  }
  function showMoveCall(kicker, name, cfg) {
    var el = $('moveCall');
    if (!el || !cfg) return;
    el.style.setProperty('--move-rgb', hexToRgb(cfg.accent).join(','));
    el.innerHTML = '<em>' + kicker + '</em>' + (name || '');
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    if (moveCallTimeout) clearTimeout(moveCallTimeout);
    moveCallTimeout = setTimeout(function () { el.classList.remove('show'); }, 900);
  }
  function showCutin(hero, name, dur) {
    var el = $('ultCutin');
    var mc = $('moveCall'); if (mc) mc.classList.remove('show');
    var rgb = hexToRgb(hero.accent);
    el.style.setProperty('--cut-rgb', rgb.join(','));
    el.innerHTML =
      '<div class="cut-band b1"></div><div class="cut-band b2"></div>' +
      '<div class="cut-art-wrap"><div class="cut-seal">' + (hero.glyph || '奥义') + '</div><canvas id="cutArt" class="cut-art"></canvas></div>' +
      '<div class="cut-text"><div class="cut-kicker">奥义 CUT-IN · ' + (hero.en || '') + '</div>' +
      '<div class="cut-hero">' + hero.name + ' · ' + (hero.title || '') + '</div>' +
      '<div class="cut-name">' + name + '</div><div class="cut-sub">BEETLE ULTIMATE</div></div>' +
      '<div class="cut-slash s1"></div><div class="cut-slash s2"></div>';
    if (cutinTimeout) clearTimeout(cutinTimeout);
    el.classList.remove('out');
    el.classList.add('show');
    document.body.classList.add('cutin-on');
    requestAnimationFrame(function () { drawCutArt(hero); });
    cutinTimeout = setTimeout(function () {
      el.classList.remove('show');
      document.body.classList.remove('cutin-on');
    }, dur || 760);
  }
  function setShake(v) { cam.shake = Math.max(cam.shake, v); }
  function addHitstop(sec) { if (ultSeq) return; hitstop = Math.max(hitstop, sec); }

  /* ---------------- 音效包装 ---------------- */
  function sfx(name, opt) { if (STG.audio) STG.audio.sfx(name, opt); }
  function levelSections(lv) {
    if (!lv) return [];
    if (lv.sections && lv.sections.length) return lv.sections;
    return [{ at: 0, name: lv.name, en: lv.en, theme: lv.theme, accent: lv.accent, accent2: lv.accent2, subtitle: lv.subtitle, music: lv.music }];
  }
  function sectionIndexAtX(lv, x) {
    var secs = levelSections(lv), idx = 0;
    if (!lv) return 0;
    for (var i = 0; i < secs.length; i++) if (x >= secs[i].at * lv.length) idx = i;
    return idx;
  }
  function currentSection() {
    if (!level) return { theme: 'moonwood', accent: '#5df5d0', accent2: '#ffd978' };
    var secs = levelSections(level);
    return secs[clamp(currentAct, 0, secs.length - 1)] || secs[0];
  }
  function sectionAccent() { var s = currentSection(); return s.accent || (level && level.accent) || '#5df5d0'; }
  function sectionAccent2() { var s = currentSection(); return s.accent2 || (level && level.accent2) || '#ffd978'; }
  function sectionTheme() { var s = currentSection(); return s.theme || (level && level.theme) || 'moonwood'; }
  function startMusic() {
    if (!level || !STG.audio || !settings.music || muted) return;
    STG.audio.startMusic(currentSection().music || level.music);
    STG.audio.setIntensity(0);
  }
  function stopMusic() { if (STG.audio) { STG.audio.stopMusic(); } }
  function applyAudioSettings() {
    if (!STG.audio) return;
    STG.audio.setMusicVolume(settings.music && !muted ? 0.8 : 0);
    STG.audio.setSfxVolume(settings.sfx && !muted ? 0.95 : 0);
  }
  /* 音频自检 / 自恢复：每个真实手势都会尝试恢复被浏览器暂停的 AudioContext，
     恢复后自动补上应当播放的音乐，并把状态写到设置面板里，方便判断是策略拦截还是关闭了开关。 */
  var audioHintShown = 0;
  function updateAudioStatus() {
    var hint = $('audioHint');
    if (!hint) return;
    if (!STG.audio) { hint.textContent = '当前浏览器不支持 WebAudio'; return; }
    var d = null;
    try { d = STG.audio.debug(); } catch (e) {}
    if (!d || d.state === 'uninitialized') {
      hint.textContent = '尚未启动 · 点击「试听」或任意按钮启用';
      hint.dataset.state = 'off';
      return;
    }
    if (d.state === 'running') {
      var quiet = (d.musicVol || 0) <= 0.0001 && (d.sfxVol || 0) <= 0.0001;
      hint.textContent = quiet ? '引擎运行中 · 当前音乐与音效均已静音' : '运行中 · 音乐 ' + Math.round((d.musicVol || 0) * 100) + '% · 音效 ' + Math.round((d.sfxVol || 0) * 100) + '%';
      hint.dataset.state = 'on';
    } else {
      hint.textContent = (d.state === 'suspended' ? '被浏览器暂停' : '被系统中断') + ' · 点击「试听」或任意按钮恢复';
      hint.dataset.state = 'off';
    }
  }
  function ensureAudio() {
    if (!STG.audio) return;
    var p = null;
    try { p = STG.audio.unlock(); } catch (e) { p = null; }
    var done = function (ok) {
      if (ok && level && (mode === 'playing' || mode === 'paused') && settings.music && !muted) {
        if (!STG.audio.isMusicPlaying || !STG.audio.isMusicPlaying()) startMusic();
      }
      updateAudioStatus();
    };
    if (p && p.then) p.then(done, function () { updateAudioStatus(); });
    else done(STG.audio.isRunning ? STG.audio.isRunning() : true);
  }
  function audioStartHint() {
    var now = performance.now();
    if (audioHintShown && now - audioHintShown < 12000) return;
    audioHintShown = now;
    if (STG.audio && !STG.audio.isRunning()) {
      showToast('声音未启动 · 点击画面或按任意键重试', 1700);
      updateAudioStatus();
    } else if (!settings.sfx) {
      showToast('打击音效已关闭 · 可在设置中开启', 1700);
    }
  }

  /* ---------------- 存档 / 设置 ---------------- */
  function loadSettings() {
    var s = readStore(SETTINGS_KEY);
    if (s) { settings.music = s.music !== false; settings.sfx = s.sfx !== false; }
    var elM = $('musicToggle'), elS = $('sfxToggle');
    if (elM) { elM.textContent = settings.music ? '开' : '关'; elM.classList.toggle('on', settings.music); }
    if (elS) { elS.textContent = settings.sfx ? '开' : '关'; elS.classList.toggle('on', settings.sfx); }
    applyAudioSettings();
  }
  function saveSettings() { store(SETTINGS_KEY, settings); }
  /* ---------------- 关卡解锁 ---------------- */
  function loadUnlocks() {
    var u = readStore(UNLOCK_KEY);
    unlockedLevels = LEVELS.map(function (_, i) { return i === 0 || !!(u && u.levels && u.levels[i]); });
  }
  function saveUnlocks() { store(UNLOCK_KEY, { levels: unlockedLevels.slice() }); }
  function isLevelUnlocked(i) { return i >= 0 && i < LEVELS.length && (i === 0 || !!unlockedLevels[i]); }
  function unlockLevel(i) {
    if (i > 0 && i < LEVELS.length && !unlockedLevels[i]) {
      unlockedLevels[i] = true;
      saveUnlocks();
      pendingUnlockAnim[i] = true;
      return true;
    }
    return false;
  }
  function loadSave() {
    var s = readStore(SAVE_KEY);
    // 旧版十关存档迁移到新的两卷长关
    if (s && typeof s.levelIndex === 'number' && s.levelIndex >= LEVELS.length) {
      s.levelIndex = s.levelIndex < 5 ? 0 : 1;
      s.cpIndex = 0; s.cpX = 0; s.cpEnergy = 0;
      store(SAVE_KEY, s);
    }
    if (s && s.heroId && HERO_MAP[s.heroId] && typeof s.levelIndex === 'number' && LEVELS[s.levelIndex]) {
      s.cpIndex = Math.max(0, Math.min(LEVELS[s.levelIndex].encounters.length, s.cpIndex || 0));
      s.cpX = Number(s.cpX) || 0;
      s.cpEnergy = Number(s.cpEnergy) || 0;
      save = s;
      // 曾有下卷进度的存档自动补解锁，避免旧存档被锁链挡住
      if (s.levelIndex > 0) unlockLevel(s.levelIndex);
    } else save = null;
  }
  function persistSave() { if (save) store(SAVE_KEY, save); }
  function updateSaveForCurrent() {
    if (!level) return;
    save = { heroId: heroId, levelIndex: levelIndex, cpIndex: checkpointIndex, cpX: checkpointX, cpEnergy: checkpointEnergy };
    persistSave();
  }

  /* ---------------- 画布尺寸 ---------------- */
  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    baseDpr = Math.min(window.devicePixelRatio || 1, 1.5);
    applyRenderResolution();
    zoom = clamp(H / 600, 0.62, 1.5);
    viewW = W / zoom;
    groundY = H * 0.8;
    if (arena) {
      if (arena.type === 'boss' || arena.type === 'encounter') {
        var l = arena.center - viewW / 2;
        var r = arena.center + viewW / 2;
        if (l < 0) { l = 0; r = viewW; }
        if (r > levelLength() ) { r = levelLength(); l = Math.max(0, r - viewW); }
        arena.left = l; arena.right = r; arena.center = (l + r) / 2;
      }
    }
  }
  function applyRenderResolution() {
    dpr = Math.max(0.65, baseDpr * qualityScale);
    canvas.width = Math.max(1, Math.round(W * dpr));
    canvas.height = Math.max(1, Math.round(H * dpr));
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
  }
  function adaptRenderQuality(rawMs) {
    if (rawMs > 250) { perfWin.t = 0; perfWin.n = 0; return; }
    if (perfWin.lock > 0) { perfWin.lock -= rawMs / 1000; return; }
    perfWin.t += rawMs / 1000;
    perfWin.n++;
    if (perfWin.t < 1.4 || perfWin.n < 10) return;
    var avgMs = perfWin.t / perfWin.n * 1000;
    perfWin.t = 0; perfWin.n = 0;
    if (avgMs > 23 && qualityScale > 0.72) {
      qualityScale = Math.max(0.72, qualityScale - 0.1);
      perfWin.lock = 1.2; perfWin.good = 0;
      applyRenderResolution();
    } else if (avgMs < 17.5 && qualityScale < 1) {
      perfWin.good++;
      if (perfWin.good >= 4) {
        qualityScale = Math.min(1, qualityScale + 0.06);
        perfWin.good = 0; perfWin.lock = 1.2;
        applyRenderResolution();
      }
    } else {
      perfWin.good = 0;
    }
  }
  function levelLength() { return level ? level.length : 7000; }
  function isTouchDevice() {
    return (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  }
  /* ---------------- 输入绑定 ---------------- */
  function pressAction(act, down) {
    if (act === 'attack') {
      held.attack = down;
      if (down) pressed.attack = true;
    } else if (act === 'jump') {
      held.jump = down;
      if (down) pressed.jump = true;
    } else if (down) {
      if (act === 'skill') pressed.skill = true;
      else if (act === 'dodge') pressed.dodge = true;
      else if (act === 'ult') pressed.ult = true;
    }
  }
  function resetInput() {
    held.left = held.right = held.attack = held.jump = false;
    pressed.attack = pressed.jump = pressed.skill = pressed.dodge = pressed.ult = false;
    joy.active = false; joy.dx = 0; joy.dy = 0;
    var nub = $('joyNub');
    if (nub) nub.style.transform = 'translate(0px, 0px)';
    Array.prototype.forEach.call(document.querySelectorAll('.act.pressed'), function (b) { b.classList.remove('pressed'); });
  }
  function bindControls() {
    // 动作按钮
    Array.prototype.forEach.call(document.querySelectorAll('.act'), function (btn) {
      var act = btn.getAttribute('data-act');
      var down = function (ev) {
        ev.preventDefault();
        btn.classList.add('pressed');
        if (mode === 'playing') pressAction(act, true);
        try { btn.setPointerCapture(ev.pointerId); } catch (e) {}
      };
      var up = function (ev) {
        btn.classList.remove('pressed');
        if (act === 'attack' || act === 'jump') pressAction(act, false);
      };
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('lostpointercapture', up);
      btn.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    });
    // 虚拟摇杆
    var zone = $('joyZone'), base = $('joyBase'), nub = $('joyNub');
    function joyStart(ev) {
      if (mode !== 'playing' || joy.active) return;
      ev.preventDefault();
      joy.active = true; joy.id = ev.pointerId;
      joy.startX = ev.clientX; joy.startY = ev.clientY;
      var br = base.getBoundingClientRect();
      joy.R = Math.max(30, br.width * 0.32);
      try { zone.setPointerCapture(ev.pointerId); } catch (e) {}
    }
    function joyMove(ev) {
      if (!joy.active || ev.pointerId !== joy.id) return;
      ev.preventDefault();
      // 2D 横版只做左右移动：忽略纵向输入，摇杆与摇杆帽都只沿水平轴走
      var dx = ev.clientX - joy.startX;
      var maxR = joy.R;
      if (dx > maxR) dx = maxR; else if (dx < -maxR) dx = -maxR;
      joy.dx = dx; joy.dy = 0;
      nub.style.transform = 'translate(' + dx.toFixed(1) + 'px,0px)';
      var th = 8;
      held.left = dx < -th;
      held.right = dx > th;
    }
    function joyEnd(ev) {
      if (!joy.active || (ev && ev.pointerId !== joy.id)) return;
      joy.active = false; joy.id = null; joy.dx = 0; joy.dy = 0;
      nub.style.transform = 'translate(0px, 0px)';
      held.left = held.right = false;
    }
    zone.addEventListener('pointerdown', joyStart);
    zone.addEventListener('pointermove', joyMove);
    zone.addEventListener('pointerup', joyEnd);
    zone.addEventListener('pointercancel', joyEnd);
    zone.addEventListener('lostpointercapture', joyEnd);
    zone.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });

    // 键盘
    window.addEventListener('keydown', function (ev) {
      var k = ev.key;
      var lower = k.length === 1 ? k.toLowerCase() : k;
      if (k === 'Escape') {
        ev.preventDefault();
        if (!$('settings').classList.contains('hidden')) closeSettings();
        else if (mode === 'playing') openSettings(false);
        else if (mode === 'title') openSettings(true);
        return;
      }
      if (lower === 'm') {
        muted = !muted; applyAudioSettings();
        updateAudioStatus();
        showToast(muted ? '已静音' : '恢复声音', 1000);
        return;
      }
      if (mode !== 'playing') {
        var modalOpen = !$('settings').classList.contains('hidden') || !$('gameOver').classList.contains('hidden') || !$('levelClear').classList.contains('hidden') || !$('exitScreen').classList.contains('hidden');
        if ((k === 'Enter' || k === ' ') && !modalOpen && !$('titleScreen').classList.contains('hidden')) { ev.preventDefault(); startFromTitle(); }
        return;
      }
      if (lower.length === 1 && lower >= '1' && lower <= '5') {
        ev.preventDefault();
        if (!ev.repeat) switchHeroSlot(parseInt(lower, 10) - 1, {});
        return;
      }
      if (ev.repeat) {
        if (['a', 'd', 'ArrowLeft', 'ArrowRight'].indexOf(lower) >= 0) ev.preventDefault();
        return;
      }
      if (lower === 'a' || k === 'ArrowLeft') { held.left = true; ev.preventDefault(); }
      else if (lower === 'd' || k === 'ArrowRight') { held.right = true; ev.preventDefault(); }
      else if (lower === 'w' || k === 'ArrowUp') { pressAction('jump', true); ev.preventDefault(); }
      else if (lower === 'j' || k === 'Enter') { pressAction('attack', true); ev.preventDefault(); }
      else if (lower === 'k') { pressAction('skill', true); ev.preventDefault(); }
      else if (k === ' ' || lower === 'shift') { pressAction('dodge', true); ev.preventDefault(); }
      else if (lower === 'e') { pressAction('ult', true); ev.preventDefault(); }
    });
    window.addEventListener('keyup', function (ev) {
      var k = ev.key;
      var lower = k.length === 1 ? k.toLowerCase() : k;
      if (lower === 'a' || k === 'ArrowLeft') held.left = false;
      else if (lower === 'd' || k === 'ArrowRight') held.right = false;
      else if (lower === 'w' || k === 'ArrowUp') pressAction('jump', false);
      else if (lower === 'j' || k === 'Enter') pressAction('attack', false);
    });
    window.addEventListener('blur', function () { resetInput(); });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        if (mode === 'playing' && $('settings').classList.contains('hidden')) openSettings(false);
      } else {
        ensureAudio();
      }
    });
    window.addEventListener('focus', function () { ensureAudio(); });
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', function () { setTimeout(resize, 220); });
  }

  /* ---------------- 全屏 / 横屏 ---------------- */
  var fullscreenWanted = false;
  function requestFullscreen() {
    var el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) {
      try {
        var p = el.requestFullscreen({ navigationUI: 'hide' });
        if (p && p.then) p.then(function () { tryLockLandscape(); }).catch(function () {});
      } catch (e) {}
    }
    tryLockLandscape();
  }
  function tryLockLandscape() {
    if (screen.orientation && screen.orientation.lock) {
      try {
        var p = screen.orientation.lock('landscape');
        if (p && p.catch) p.catch(function () {});
      } catch (e) {}
    }
  }
  function updateFsToggle() {
    var b = $('fsToggle');
    if (!b) return;
    var on = !!document.fullscreenElement;
    b.textContent = on ? '退出' : '全屏';
    b.classList.toggle('auto', on);
  }
  document.addEventListener('fullscreenchange', function () { updateFsToggle(); if (document.fullscreenElement) tryLockLandscape(); });

  /* ---------------- 标题 UI ---------------- */
  function buildTitle() {
    var box = $('heroCards');
    box.innerHTML = '';
    STG.HEROES.forEach(function (h, hi) {
      var rgb = hexToRgb(h.accent);
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'hero-card mech-row';
      b.dataset.hero = h.id;
      b.style.setProperty('--accent', h.accent);
      b.style.setProperty('--accent-soft', 'rgba(' + rgb.join(',') + ',.1)');
      b.style.setProperty('--accent-line', 'rgba(' + rgb.join(',') + ',.44)');
      b.style.setProperty('--accent-glow', 'rgba(' + rgb.join(',') + ',.16)');
      b.innerHTML = '<span class="mr-key">' + (hi + 1) + '</span>' +
        '<span class="mr-glyph">' + h.glyph + '</span>' +
        '<span class="mr-main"><span class="mr-name"><b>' + h.name + '</b><em>' + h.title + '</em></span>' +
        '<span class="mr-meta"><b>' + h.hp + ' HP</b> · ' + h.role + ' · 速度 ' + h.speed.toFixed(2) + '</span></span>' +
        '<span class="mr-skill">技能「' + h.skill.name + '」 · 奥义「' + h.ult.name + '」<br>' + h.en + '</span>' +
        '<span class="mr-tag">待命</span>';
      b.addEventListener('click', function () {
        selectedHeroId = h.id;
        ensureAudio();
        sfx('ui');
        updateTitleUI();
      });
      box.appendChild(b);
    });
    var chips = $('levelChips');
    chips.innerHTML = '';
    chips.classList.add('chapters');
    LEVELS.forEach(function (lv, i) {
      var secs = levelSections(lv);
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'level-chip chapter' + (lv.boss ? ' boss' : '');
      b.dataset.level = String(i);
      b.innerHTML = '<span class="ch-kicker">' + (i === 0 ? '上卷' : '下卷') + ' · ' + String(lv.num).padStart(2, '0') + ' / ' + String(LEVELS.length).padStart(2, '0') + '</span>' +
        '<span class="ch-title">' + lv.name + '<em>' + (lv.en || '') + '</em></span>' +
        '<span class="ch-acts">' + secs.map(function (sc) { return sc.name; }).join(' → ') + '</span>' +
        '<span class="ch-boss">' + (lv.boss ? '终局 · ' + lv.boss.name : '出口闸门') + '</span>' +
        '<span class="ch-lock" aria-hidden="true"><i class="lock-chain c1"></i><i class="lock-chain c2"></i>' +
        '<span class="lock-seal"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3"/><rect x="5" y="11" width="14" height="9" rx="2"/><circle cx="12" cy="15.5" r="1.2"/></svg></span>' +
        '<span class="lock-text"><b>下卷封印中</b><em>通关上卷后解锁</em></span></span>';
      b.addEventListener('click', function () {
        if (!isLevelUnlocked(i)) {
          ensureAudio();
          sfx('shield', {});
          b.classList.remove('shake');
          void b.offsetWidth;
          b.classList.add('shake');
          showBanner('SEALED · 锁链封印', '下卷尚未解锁', '通关上卷《墨门长夜》后，锁链才会断开', 'locked', 1350);
          return;
        }
        selectedLevelIndex = i;
        ensureAudio();
        sfx('ui');
        updateTitleUI();
      });
      chips.appendChild(b);
    });
    loadSave();
    updateTitleUI();
  }
  function updateTitleUI() {
    var hs = document.querySelectorAll('.hero-card');
    Array.prototype.forEach.call(hs, function (b) {
      var on = b.dataset.hero === selectedHeroId;
      b.classList.toggle('active', on);
      var tag = b.querySelector('.mr-tag');
      if (tag) tag.textContent = on ? '首发' : '待命';
    });
    if (!isLevelUnlocked(selectedLevelIndex)) selectedLevelIndex = 0;
    var ls = document.querySelectorAll('.level-chip');
    Array.prototype.forEach.call(ls, function (b) {
      var i = Number(b.dataset.level);
      var locked = !isLevelUnlocked(i);
      if (pendingUnlockAnim[i] && !locked && !animatingUnlock[i]) {
        // 刚解锁：保留一层锁链画面，播放锁子打开、X 形锁链向两侧崩开的过场
        pendingUnlockAnim[i] = false;
        animatingUnlock[i] = true;
        var lockTxtB = b.querySelector('.lock-text b');
        var lockTxtE = b.querySelector('.lock-text em');
        if (lockTxtB) lockTxtB.textContent = '锁链已断';
        if (lockTxtE) lockTxtE.textContent = '下卷已开放';
        if (unlockAnimTimers[i]) clearTimeout(unlockAnimTimers[i]);
        (function (idx, card, tb, te) {
          unlockAnimTimers[idx] = setTimeout(function () {
            animatingUnlock[idx] = false;
            unlockAnimTimers[idx] = null;
            card.classList.remove('locked', 'unlocking');
            card.setAttribute('aria-disabled', 'false');
            if (tb) tb.textContent = '下卷封印中';
            if (te) te.textContent = '通关上卷后解锁';
          }, 1050);
        })(i, b, lockTxtB, lockTxtE);
      }
      var animating = !!animatingUnlock[i];
      var showLocked = locked || animating;
      b.classList.toggle('locked', showLocked);
      b.classList.toggle('unlocking', animating);
      b.classList.toggle('active', i === selectedLevelIndex);
      b.setAttribute('aria-disabled', showLocked ? 'true' : 'false');
    });
    var lv = LEVELS[selectedLevelIndex];
    var line = $('levelIntroLine');
    if (line && lv) line.textContent = lv.subtitle;
    var cont = $('btnContinue');
    if (cont) {
      if (save) {
        var sl = LEVELS[save.levelIndex];
        cont.classList.remove('hidden');
        cont.textContent = '继续上次：第 ' + sl.num + ' 关 · ' + sl.name + (save.cpIndex > 0 ? '（检查点）' : '');
      } else cont.classList.add('hidden');
    }
    if (mode === 'title') updateTitleHeroDisplay();
    updateRelockUI();
  }
  function updateTitleHeroDisplay() {}

  /* 下卷解锁记录存在浏览器里；这里提供“清除存档并重新封印”的入口，
     让已经通关/解锁过的浏览器也能重新看到 X 形锁链并重新体验解锁流程。 */
  function updateRelockUI() {
    var unlockedLower = LEVELS.length > 1 && isLevelUnlocked(1);
    var quick = $('relockQuick');
    if (quick) quick.classList.toggle('hidden', !(mode === 'title' && unlockedLower));
    var btn = $('relockBtn');
    if (btn) {
      if (relockArmBtn !== btn) btn.textContent = unlockedLower ? '重新封印' : '已封印';
      btn.disabled = !unlockedLower;
    }
  }
  function armOrConfirmRelock(btn) {
    if (!btn || !isLevelUnlocked(1)) return;
    if (relockArmBtn === btn) {
      if (relockArmTimer) { clearTimeout(relockArmTimer); relockArmTimer = null; }
      relockArmBtn = null;
      resetProgressForSeal();
      return;
    }
    if (relockArmBtn) relockArmBtn.textContent = relockArmBtn.dataset.label || '重新封印';
    if (relockArmTimer) clearTimeout(relockArmTimer);
    relockArmBtn = btn;
    btn.dataset.label = btn.textContent;
    btn.textContent = '再点确认';
    relockArmTimer = setTimeout(function () {
      if (relockArmBtn) relockArmBtn.textContent = relockArmBtn.dataset.label || '重新封印';
      relockArmBtn = null; relockArmTimer = null;
    }, 2600);
    sfx('ui');
  }
  function resetProgressForSeal() {
    if (relockArmTimer) { clearTimeout(relockArmTimer); relockArmTimer = null; }
    if (relockArmBtn) relockArmBtn.textContent = relockArmBtn.dataset.label || '重新封印';
    relockArmBtn = null;
    unlockedLevels = LEVELS.map(function (_, i) { return i === 0; });
    saveUnlocks();
    save = null;
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
    pendingUnlockAnim = {};
    for (var k in animatingUnlock) {
      if (unlockAnimTimers[k]) { clearTimeout(unlockAnimTimers[k]); unlockAnimTimers[k] = null; }
      animatingUnlock[k] = false;
    }
    goTitle();
    selectedLevelIndex = 0;
    var quickBtn = $('relockQuick');
    if (quickBtn) quickBtn.textContent = '重新封印';
    updateTitleUI();
    showBanner('RE-SEALED · 重新封印', '下卷锁链已恢复', '通关上卷《墨门长夜》后再次解锁', 'locked', 1400);
    sfx('ui');
  }

  /* ---------------- 设置弹层 ---------------- */
  function openSettings(fromTitle) {
    pausedFrom = mode;
    if (mode === 'playing') { mode = 'paused'; resetInput(); }
    $('btnResume').textContent = pausedFrom === 'title' ? '返回标题' : '继续游戏';
    $('settings').classList.remove('hidden');
    updateFsToggle();
    updateAudioStatus();
    updateRelockUI();
  }
  function closeSettings() {
    $('settings').classList.add('hidden');
    if (pausedFrom === 'playing') {
      mode = 'playing';
      resetInput();
    } else {
      mode = pausedFrom || 'title';
    }
    pausedFrom = null;
  }
  function openExit() {
    if (mode === 'playing' || mode === 'paused') {
      if (player && level) updateSaveForCurrent();
    }
    resetInput();
    $('settings').classList.add('hidden');
    mode = 'exit';
    try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
    try { window.close(); } catch (e) {}
    setTimeout(function () {
      if (!document.hidden) {
        $('exitScreen').classList.remove('hidden');
        $('hud').classList.add('hidden');
        $('controls').classList.add('hidden');
        $('titleScreen').classList.add('hidden');
      }
    }, 420);
  }

  /* ---------------- UI 事件绑定 ---------------- */
  function bindUI() {
    $('settingsBtn').addEventListener('click', function () { if (mode === 'playing' || mode === 'paused') openSettings(false); });
    $('titleSettings').addEventListener('click', function () { openSettings(true); });
    $('btnResume').addEventListener('click', function () { sfx('ui'); closeSettings(); });
    $('btnExit').addEventListener('click', function () { openExit(); });
    $('btnReenter').addEventListener('click', function () { location.reload(); });
    $('musicToggle').addEventListener('click', function () {
      settings.music = !settings.music;
      this.textContent = settings.music ? '开' : '关'; this.classList.toggle('on', settings.music);
      applyAudioSettings(); saveSettings(); sfx('ui'); updateAudioStatus();
      if (settings.music && (mode === 'playing' || mode === 'paused') && level && !muted) startMusic();
      if (!settings.music) stopMusic();
    });
    $('sfxToggle').addEventListener('click', function () {
      settings.sfx = !settings.sfx;
      this.textContent = settings.sfx ? '开' : '关'; this.classList.toggle('on', settings.sfx);
      applyAudioSettings(); saveSettings(); sfx('ui'); updateAudioStatus();
    });
    $('audioTest').addEventListener('click', function () {
      if (!STG.audio) return;
      var p = STG.audio.unlock();
      Promise.resolve(p).then(function () {
        updateAudioStatus();
        sfx('slash', { vol: 0.42 });
        setTimeout(function () { sfx('hit', { power: 1.5, crit: true, finish: true, material: 'metal' }); }, 130);
        setTimeout(function () { sfx('ultCharge'); }, 300);
        setTimeout(function () { sfx('ultBurst'); }, 620);
      });
    });
    $('fsToggle').addEventListener('click', function () {
      if (!document.fullscreenElement) requestFullscreen(); else { try { document.exitFullscreen(); } catch (e) {} }
      setTimeout(updateFsToggle, 300);
    });
    $('relockBtn').addEventListener('click', function () { armOrConfirmRelock(this); });
    $('relockQuick').addEventListener('click', function (ev) { ev.stopPropagation(); armOrConfirmRelock(this); });
    // v1.5.12：开始/继续绝不再调用 requestFullscreen —— 全屏与横屏只在启动入口点一次；
    // 避免横屏标题页点“开始战斗”时浏览器重新进入全屏并翻回竖屏。
    $('btnStart').addEventListener('click', function () { ensureAudio(); startFromTitle(); });
    $('btnContinue').addEventListener('click', function () { ensureAudio(); continueGame(); });
    $('btnRetry').addEventListener('click', function () { sfx('ui'); $('gameOver').classList.add('hidden'); respawnFromCheckpoint(); });
    $('btnGoTitle').addEventListener('click', function () { sfx('ui'); $('gameOver').classList.add('hidden'); goTitle(); });
    $('btnClearTitle').addEventListener('click', function () { sfx('ui'); $('levelClear').classList.add('hidden'); goTitle(); });
    $('btnReplay').addEventListener('click', function () { sfx('ui'); var idx = levelIndex; var hid = heroId; $('levelClear').classList.add('hidden'); startLevel(idx, hid, { fresh: true }); });
    $('btnNext').addEventListener('click', function () {
      sfx('ui'); var hid = heroId; var next = Math.min(levelIndex + 1, LEVELS.length - 1);
      $('levelClear').classList.add('hidden'); startLevel(next, hid, { fresh: true });
    });
    loadSettings();
    updateFsToggle();
  }
  function startFromTitle() {
    if (!isLevelUnlocked(selectedLevelIndex)) {
      showBanner('SEALED · 锁链封印', '下卷尚未解锁', '通关上卷《墨门长夜》后，锁链才会断开', 'locked', 1350);
      return;
    }
    sfx('ui');
    selectedHeroId = selectedHeroId || 'qinglan';
    startLevel(selectedLevelIndex, selectedHeroId, { fresh: true });
  }
  function continueGame() {
    if (!save) { startFromTitle(); return; }
    sfx('ui');
    startLevel(save.levelIndex, save.heroId, { cpIndex: save.cpIndex, cpX: save.cpX, cpEnergy: save.cpEnergy });
  }

  /* ---------------- 闪白剪影（实体受击白闪） ---------------- */
  function initFlashScratch() {
    flashScratch = document.createElement('canvas');
    // 受击白闪只存在约 0.1 秒；半分辨率已足够，且能显著减少每帧合成开销
    flashScratch.width = 700; flashScratch.height = 600;
    flashCtx = flashScratch.getContext('2d');
  }
  function drawFlashOverlay(e, kind, renderScale, facing, time, anchorX) {
    if (!flashScratch) initFlashScratch();
    var sc = flashCtx;
    sc.setTransform(1, 0, 0, 1, 0, 0);
    sc.clearRect(0, 0, 700, 600);
    sc.save();
    sc.translate(350, 580);
    sc.scale(zoom * renderScale * facing * 0.5, zoom * renderScale * 0.5);
    if (kind === 'enemy') STG.art.drawEnemy(sc, e, time);
    else if (kind === 'boss') STG.art.drawBoss(sc, e, time);
    else if (kind === 'hero') STG.art.drawHero(sc, e, time);
    sc.restore();
    sc.globalCompositeOperation = 'source-atop';
    var a = clamp(e.flash / 0.1, 0, 1) * 0.82;
    sc.fillStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
    sc.fillRect(0, 0, 700, 600);
    sc.globalCompositeOperation = 'source-over';
    var sx = (e.x - cam.x) * zoom + cam.shakeX;
    var sy = groundY + cam.shakeY - (e.y || 0) * zoom;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'screen';
    ctx.drawImage(flashScratch, sx - 700, sy - 1160, 1400, 1200);
    ctx.restore();
  }

  /* ======================================================================
     第二部分 A：粒子 / 跳字 / 玩家动作
     ====================================================================== */
  var GRAV = 2000;
  var JUMP_V = 720;
  var DOUBLE_V = 610;
  var SKILL_HIT = { qinglan: 0.14, panyan: 0.23, chiyu: 0.12, bailu: 0.28, yeya: 0.08 };
  var SKILL_DUR = { qinglan: 0.55, panyan: 0.72, chiyu: 0.55, bailu: 0.62, yeya: 0.46 };
  var SKILL_DASH = { qinglan: { v: 980, t: 0.2 }, chiyu: { v: 1350, t: 0.26 }, yeya: { v: 1500, t: 0.17 } };

  /* ---------------- FX ---------------- */
  function addPopup(x, y, text, color, size, style) {
    if (popups.length > 90) popups.shift();
    popups.push({ x: x, y: y, text: String(text), color: color || '#fff4e0', size: size || 26, style: style || 'hit', life: 0.75, max: 0.75, vy: 78 + Math.random() * 26, vx: rand(-18, 18) });
  }
  function spawnParticle(o) {
    if (particles.length > 680) particles.splice(0, 90);
    o.life = o.life == null ? 0.4 : o.life;
    o.max = o.life;
    if (o.x == null) o.x = 0; if (o.y == null) o.y = 0;
    if (o.vx == null) o.vx = 0; if (o.vy == null) o.vy = 0;
    if (o.g == null) o.g = 0; if (o.drag == null) o.drag = 0;
    if (o.size == null) o.size = 4;
    particles.push(o);
    return o;
  }
  function spawnArc(x, y, dir, r, a0, a1, color, width, life, opt) {
    opt = opt || {};
    return spawnParticle({ kind: 'arc', x: x, y: y, dir: dir, r: r, vr: opt.vr || 180, a0: a0, a1: a1, color: color, width: width || 18, life: life || 0.24, rot: opt.rot || 0, spin: opt.spin || 0, add: true, sy: opt.sy == null ? 0.85 : opt.sy });
  }
  function spawnLine(x, y, dir, len, angle, color, width, life, opt) {
    opt = opt || {};
    return spawnParticle({ kind: 'line', x: x, y: y, dir: dir, len: len, angle: angle || 0, color: color, width: width || 8, life: life || 0.2, vr: opt.vr || 0, add: true });
  }
  function spawnImpact(x, y, color, size) {
    return spawnParticle({ kind: 'impact', x: x, y: y, size: size || 46, color: color || '#ffffff', life: 0.17, add: true, rot: rand(0, TAU) });
  }
  function spawnRing(x, radius, color, life, width, ground) {
    return spawnParticle({ kind: 'ring', x: x, y: ground === false ? 0 : 0, r: radius * 0.22, vr: radius * 3.6, color: color || '#ffffff', width: width || 4, life: life || 0.34, add: true, ground: ground !== false });
  }
  function spawnCrack(x, count, width, color, life) {
    return spawnParticle({ kind: 'crack', x: x, y: 0, count: count || 6, width: width || 4, color: color || '#ffd978', life: life || 0.55, add: false, seed: Math.random() * 90 + 1 });
  }
  function spawnDust(x, count) {
    for (var i = 0; i < count; i++) {
      spawnParticle({ kind: 'smoke', x: x + rand(-14, 14), y: 4, vx: rand(-55, 55), vy: rand(18, 60), g: 60, drag: 2, size: rand(5, 11), life: rand(0.3, 0.55), color: 'rgba(190,205,220,.28)', add: false });
    }
  }
  function spawnInkPuff(x, y, color, count, size, power) {
    count = count || 8; size = size || 8; power = power || 130;
    for (var i = 0; i < count; i++) {
      var a = rand(0, TAU), sp = rand(0.3, 1) * power;
      spawnParticle({ kind: 'ink', x: x + rand(-8, 8), y: y + rand(-6, 6), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp + 40, g: 340, drag: 2.4, size: rand(size * 0.5, size * 1.3), life: rand(0.35, 0.7), color: color || 'rgba(40,30,60,.65)', add: false });
    }
  }
  function spawnBurst(x, y, color, count, power, opt) {
    opt = opt || {};
    count = count || 8; power = power || 1;
    for (var i = 0; i < count; i++) {
      var a = rand(0, TAU), sp = rand(120, 520) * power;
      if (opt.up) a = rand(-Math.PI * 0.9, -Math.PI * 0.1);
      spawnParticle({ kind: Math.random() < 0.6 ? 'spark' : 'dot', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 620, drag: 1.4, size: rand(2.2, 5.6), life: rand(0.18, 0.44), color: color || '#ffffff', add: true });
    }
    spawnImpact(x, y, color || '#ffffff', 42 + 22 * power);
  }
  function spawnPetal(x, y, color, count, power) {
    count = count || 6; power = power || 240;
    for (var i = 0; i < count; i++) {
      spawnParticle({ kind: 'petal', x: x + rand(-12, 12), y: y + rand(-8, 8), vx: rand(-1, 1) * power, vy: rand(-0.2, 1) * power + 40, g: 240, drag: 1.8, size: rand(4, 8), life: rand(0.45, 0.85), color: color, rot: rand(0, TAU), spin: rand(-9, 9), add: true });
    }
  }
  function spawnSparkFan(x, y, dir, color, count, spread) {
    count = count || 6; spread = spread || 0.7;
    for (var i = 0; i < count; i++) {
      var a = (Math.random() - 0.5) * spread;
      var sp = rand(300, 760);
      spawnParticle({ kind: 'spark', x: x, y: y, vx: dir * Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 300, drag: 1.6, size: rand(2, 4.4), life: rand(0.14, 0.32), color: color || '#fff4e0', add: true });
    }
  }
  /* ---------------- 大招专属大形变特效 ---------------- */
  function spawnRocks(x, count, power, colors, spread) {
    var cols = colors || ['#3a281c', '#5a3d27', '#ffb24a', '#ffe1a0'];
    count = count || 12; power = power || 620; spread = spread || 90;
    for (var i = 0; i < count; i++) {
      var up = rand(0.42, 1.12);
      spawnParticle({
        kind: 'rock', x: x + rand(-spread, spread), y: rand(4, 22),
        vx: rand(-0.95, 0.95) * power * 0.9, vy: up * power,
        g: 1550, drag: 0.3, size: rand(9, 26), rot: rand(0, TAU), spin: rand(-8, 8),
        life: rand(0.8, 1.35), color: cols[i % 2], color2: cols[2] || '#ffb24a', color3: cols[3] || '#ffe1a0',
        seed: rand(1, 97), add: false, ground: 0
      });
    }
  }
  function spawnRockPillars(x, count, spread, size, dir) {
    count = count || 5; spread = spread || 150; size = size || 150; dir = dir || 1;
    for (var i = 0; i < count; i++) {
      var k = count === 1 ? 0 : (i / (count - 1) - 0.5);
      var off = k * spread * 2 + rand(-14, 14) + dir * 28;
      spawnParticle({
        kind: 'pillar', x: x + off, y: 0, life: rand(0.74, 0.96), delay: rand(0.01, 0.09),
        size: size * (0.66 + Math.abs(k) * 0.36 + rand(-0.1, 0.18)),
        color: '#2c1c13', color2: '#503321', color3: '#ffb24a', color4: '#ffe6b0',
        seed: rand(1, 97), add: false, dir: k
      });
    }
  }
  function spawnQuakePulse(x, dir, power, opts) {
    opts = opts || {};
    var A = opts.color || '#ffb24a', A2 = opts.color2 || '#ffe6b0';
    var amp = power == null ? 1 : power;
    spawnRing(x, 300 * amp, A, 0.5, 8, true);
    spawnRing(x + (dir || 0) * 34, 190 * amp, A2, 0.42, 5, true);
    spawnDust(x, Math.round(9 * amp));
    spawnCrack(x, 6 + Math.round(amp * 2), 4.8 * amp, A2, 0.8);
    spawnImpact(x, 24, A2, 120 * amp);
    spawnBurst(x + (dir || 0) * 40, 20, A, Math.round(12 * amp), 1.25, { up: true });
    spawnSparkFan(x + (dir || 0) * 60, 24, dir || 1, A2, Math.round(9 * amp), 2.5);
    for (var i = 0; i < 3; i++) {
      var lx = x + rand(-120, 120) * amp;
      spawnLine(lx, 5, i % 2 ? 1 : -1, rand(70, 150) * amp, -0.28, '#ffbf6a', 4, 0.32);
    }
  }
  function fxGlow(ctx, x, y, r, color, a) {
    if (r <= 0 || a <= 0) return;
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(color, a));
    g.addColorStop(0.44, rgba(color, a * 0.46));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  function spawnTornadoSprite(x, dir, color, color2, size) {
    return spawnParticle({
      kind: 'tornado', x: x, y: 0, life: 1.15, size: size || 340, dir: dir || 1,
      color: color || '#6fffe3', color2: color2 || '#ffffff', add: true, seed: rand(1, 50)
    });
  }
  function spawnDragonSprite(x, dir, color, color2, size) {
    return spawnParticle({
      kind: 'dragon', x: x, y: 0, life: 1.05, size: size || 860, dir: dir || 1,
      color: color || '#ff6a58', color2: color2 || '#ffe4a2', add: true
    });
  }
  function spawnStarSigil(x, oy, color, color2, size, life) {
    return spawnParticle({
      kind: 'starsigil', x: x, y: 0, oy: oy == null ? 196 : oy, life: life || 1.3,
      size: size || 150, color: color || '#9fe6ff', color2: color2 || '#ffffff',
      add: true, rot: rand(0, TAU), spin: 0.16
    });
  }
  function spawnInkMoon(x, color, color2, size, oy) {
    return spawnParticle({
      kind: 'inkmoon', x: x, y: 0, oy: oy == null ? 208 : oy, life: 1.0, size: size || 165,
      color: color || '#c37aff', color2: color2 || '#ff6b9e', add: true, seed: rand(1, 60)
    });
  }
  function spawnHealBurst(x, y, color) {
    for (var i = 0; i < 10; i++) {
      var a = rand(0, TAU);
      spawnParticle({ kind: 'dot', x: x + rand(-16, 16), y: y + rand(-10, 20), vx: Math.cos(a) * rand(20, 90), vy: rand(60, 190), g: -40, drag: 1.2, size: rand(2, 4.5), life: rand(0.4, 0.8), color: color || '#57f2a2', add: true });
    }
  }
  function enemyAccent(e) {
    if (!e) return '#ffd978';
    if (e.variant && STG.VARIANTS[e.kind] && STG.VARIANTS[e.kind][e.variant]) return STG.VARIANTS[e.kind][e.variant].accent;
    if (e.elite) return '#ffd978';
    return (e.cfg && e.cfg.accent) || '#ffd978';
  }
  function materialOf(e) {
    var k = e.kind || '';
    if (e.isBoss || k === 'guard' || k === 'brute' || k === 'colossus' || k === 'nightmare') return 'metal';
    if (k === 'archer') return 'bone';
    if (k === 'slime' || k === 'bomber' || k === 'mage' || k === 'mini') return 'goo';
    return 'flesh';
  }
  function bossIsAlive() { return !!(boss && !boss.dead && !boss.vanishing && !boss.hidden); }
  function forEachTarget(fn) {
    for (var i = enemies.length - 1; i >= 0; i--) {
      var e = enemies[i];
      if (!e || e.dead || e.vanishing || e.spawnT > 0.13) continue;
      fn(e, false);
    }
    if (bossIsAlive()) fn(boss, true);
  }
  function nearestTarget(maxDx) {
    var p = player;
    if (!p) return null;
    var best = null, bd = maxDx == null ? Infinity : maxDx;
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (!e || e.dead || e.vanishing || e.spawnT > 0.13) continue;
      var d = Math.abs(e.x - p.x);
      if (d <= bd) { bd = d; best = e; }
    }
    if (boss && bossIsAlive()) {
      var db = Math.abs(boss.x - p.x);
      if (db <= bd + 120) { if (db < bd || !best) { best = boss; } }
    }
    return best;
  }
  function aimTarget(minX, maxX) {
    var p = player, best = null, bd = 1e9;
    forEachTarget(function (t) {
      var dx = (t.x - p.x) * p.facing;
      if (dx < minX || dx > maxX) return;
      var ad = Math.abs(t.x - p.x);
      if (ad < bd) { bd = ad; best = t; }
    });
    return best;
  }
  function playerBodyHit(proj) {
    var p = player;
    if (!p || p.state === 'dead') return false;
    var dx = Math.abs(proj.x - p.x);
    if (proj.ground) {
      if (proj.kind === 'tide') return dx < (proj.r || 30) + 22 && p.y < 58;
      return dx < (proj.r || 26) + 20 && p.y < 34;
    }
    if (dx > (proj.r || 12) + 22) return false;
    return proj.y > p.y - 8 && proj.y < p.y + 142;
  }

  /* ---------------- 玩家：基础 ---------------- */
  function playerMaxX() {
    if (arena) return arena.right - 34;
    return levelLength() - 48;
  }
  function playerMinX() {
    if (arena) return arena.left + 34;
    return 40;
  }
  function clampPlayerX() {
    if (player) player.x = clamp(player.x, Math.max(0, playerMinX()), Math.max(0, playerMaxX()));
  }
  function toFreeState() {
    if (!player) return;
    player.state = player.grounded ? 'idle' : 'air';
    player.stateT = 0;
    player.stateDur = 0.3;
    player.vx = 0;
  }
  function setPlayerState(s, dur) {
    player.state = s; player.stateT = 0; player.stateDur = dur || 0.3;
  }
  function faceNearestAttack(range) {
    var t = nearestTarget(range || 360);
    if (t) player.facing = t.x >= player.x ? 1 : -1;
  }
  function startJump(air) {
    var p = player;
    if (!air) {
      p.vy = JUMP_V; p.grounded = false; p.airJumps = 1; p.state = 'jump'; p.stateT = 0;
      sfx('jump');
      spawnDust(p.x, 4);
    } else if (p.airJumps > 0) {
      p.airJumps--; p.vy = DOUBLE_V; p.grounded = false; p.state = 'jump'; p.stateT = 0;
      sfx('jump');
      spawnRing(p.x, 34, p.cfg.accent, 0.26, 2, false);
      for (var i = 0; i < 6; i++) spawnParticle({ kind: 'spark', x: p.x + rand(-10, 10), y: p.y + rand(20, 40), vx: rand(-90, 90), vy: rand(-240, -60), g: 200, drag: 1, size: rand(2, 4), life: 0.25, color: p.cfg.accent, add: true });
    }
  }
  function lastAttackIndex(cfg) { return Math.max(0, ((cfg.attacks && cfg.attacks.length) || 1) - 1); }
  function getMoveHits(atk) {
    if (atk.hits && atk.hits.length) return atk.hits;
    return [{ at: atk.hitAt != null ? atk.hitAt : atk.dur * 0.4, dmg: atk.dmg, knock: atk.knock, hitstop: atk.hitstop, forceCrit: atk.forceCrit }];
  }
  function resolveMoveColor(token, cfg, alpha) {
    if (token == null) token = 'A';
    if (token === 'A') return alpha != null ? rgba(cfg.accent, alpha) : cfg.accent;
    if (token === 'A2') return alpha != null ? rgba(cfg.accent2 || '#ffffff', alpha) : (cfg.accent2 || '#ffffff');
    if (token === 'W') return alpha != null ? 'rgba(255,255,255,' + alpha + ')' : '#ffffff';
    if (token === 'G') return alpha != null ? 'rgba(255,217,120,' + alpha + ')' : '#ffd978';
    if (token === 'D') return alpha != null ? rgba(cfg.dark || '#1a2030', alpha) : (cfg.dark || '#1a2030');
    return token;
  }
  function scheduleAttackFx(p, atk, idx) {
    if (!atk.fx || !atk.fx.length) return;
    for (var i = 0; i < atk.fx.length; i++) {
      var e = atk.fx[i];
      fxQueue.push({ t: Math.max(0, e.at || 0), e: e, atk: atk, idx: idx });
    }
  }
  function startAttack(idx) {
    var p = player, atk = p.cfg.attacks[idx];
    if (!atk) return;
    var lastIdx = lastAttackIndex(p.cfg);
    if (idx > lastIdx) idx = 0;
    atk = p.cfg.attacks[idx];
    if (!atk) return;
    faceNearestAttack(280 + Math.max(atk.reach || 0, atk.ranged ? (atk.range || 520) : 0));
    p.state = 'attack'; p.stateT = 0; p.stateDur = atk.dur;
    p.attackIndex = idx; p.hitDone = false; p.attackBuffer = 0;
    p.attackHits = getMoveHits(atk);
    p.hitCursor = 0;
    p.attackStartX = p.x;
    p.chainAt = atk.chainAt != null ? atk.chainAt : Math.max(p.attackHits[p.attackHits.length - 1].at + 0.03, atk.dur * 0.55);
    p.comboIndex = idx + 1;
    p.vx = 0;
    p.vy = 0;
    if (p.grounded) {
      spawnDust(p.x - p.facing * 6, atk.heavy ? 5 : 2);
      if (atk.heavy) spawnRing(p.x, 44, p.cfg.accent, 0.24, 2.4, true);
    }
    p.hitAt = p.attackHits[0].at;
    p.attackIsFinisher = idx >= lastIdx;
    showMoveCall(idx >= lastIdx ? '终结式' : '连段 ' + (idx + 1) + ' / ' + (lastIdx + 1), atk.name || '', p.cfg);
    if (atk.fx && atk.fx.length) {
      scheduleAttackFx(p, atk, idx);
    } else if (atk.pose) {
      // 新动作但未配置 fx 时的兜底：保留挥击空气声
      if (atk.ranged) { /* 箭声由命中事件播放 */ }
      else sfx('whoosh', { f0: p.cfg.weapon === 'gauntlet' ? 200 : 520, f1: p.cfg.weapon === 'gauntlet' ? 120 : 1500, dur: Math.min(0.2, atk.dur * 0.55), vol: atk.heavy ? 0.3 : 0.2 });
    } else {
      // 旧版攻击数据（待迁移的英雄）——沿用原来的起手风声
      if (atk.ranged) {
        if (idx === 3) sfx('whoosh', { f0: 900, f1: 1700, dur: Math.min(0.18, atk.dur * 0.5), vol: 0.12 });
      } else {
        var f0, f1, wdur, wvol;
        if (p.cfg.weapon === 'gauntlet') { f0 = 200; f1 = 120; wdur = 0.19; wvol = 0.2; }
        else if (p.cfg.weapon === 'lance') { f0 = 300; f1 = 1500; wdur = 0.22; wvol = 0.2; }
        else if (p.cfg.weapon === 'twin') { f0 = 760; f1 = 2100; wdur = 0.12; wvol = 0.12; }
        else { f0 = 480; f1 = 1350; wdur = 0.18; wvol = 0.16; }
        sfx('whoosh', { f0: f0, f1: f1, dur: Math.min(wdur, atk.dur * 0.62), vol: atk.heavy ? wvol + 0.08 : wvol });
      }
    }
  }
  function critRoll(force) {
    if (force) return true;
    return Math.random() < (player.cfg.crit || 0);
  }
  function spawnLegacyArrow(atk) {
    var p = player;
    var shots = atk.shots || 1;
    var speed = 1250;
    var range = atk.range || 480;
    var target = aimTarget(20, range + 120);
    var baseY = p.y + 92;
    var slope = 0;
    if (target) {
      var tdx = Math.abs(target.x - p.x);
      var aimY = target.y + clamp((target.h || 100) * 0.48, 24, 130);
      slope = (aimY - baseY) / Math.max(150, tdx);
    }
    slope = clamp(slope, -0.38, 0.38);
    for (var i = 0; i < shots; i++) {
      var off = shots === 1 ? 0 : (i === 0 ? -9 : 9);
      var y0 = clamp(baseY + off, 14, 260);
      pprojs.push({
        kind: atk.pierce ? 'star' : 'arrow',
        x: p.x + p.facing * 46, y: y0,
        vx: p.facing * speed, vy: p.facing * speed * slope + (shots > 1 ? (i === 0 ? -26 : 26) : 0),
        dmg: atk.dmg, pierce: atk.pierce || 0, hits: {}, life: range / speed,
        r: 10, heavy: !!atk.heavy, knock: atk.knock || 180, hitstop: (atk.hitstop || 0.026) + 0.008,
        color: p.cfg.accent, color2: p.cfg.accent2, forceCrit: !!atk.forceCrit, critChance: p.cfg.crit, critMul: p.cfg.critMul, skill: false, ult: false,
        range: range
      });
    }
    spawnSparkFan(p.x + p.facing * 50, p.y + 92, p.facing, p.cfg.accent2, 3, 0.3);
    sfx('shoot', { vol: atk.heavy ? 1.1 : 0.85 });
    setShake(atk.heavy ? 3 : 1.5);
  }
  function spawnArrowVolley(p, atk, hit, hitIdx) {
    if (!p || !atk) return;
    var cfg = p.cfg;
    var shots = Math.max(1, hit.shots != null ? hit.shots : (atk.shots || 1));
    var spread = hit.spread != null ? hit.spread : (atk.spread != null ? atk.spread : 0);
    var lane = hit.lane != null ? hit.lane : (atk.lane || 0);
    var speed = hit.speed != null ? hit.speed : (atk.speed || 1250);
    var range = hit.range != null ? hit.range : (atk.range || 500);
    var pierce = hit.pierce != null ? hit.pierce : (atk.pierce || 0);
    var heavy = hit.heavy != null ? hit.heavy : !!atk.heavy;
    var knock = hit.knock != null ? hit.knock : (atk.knock || 180);
    var hitstop = (hit.hitstop != null ? hit.hitstop : (atk.hitstop != null ? atk.hitstop : 0.026)) + 0.008;
    var forceCrit = !!(hit.forceCrit || atk.forceCrit);
    var dmg = hit.dmg != null ? hit.dmg : atk.dmg;
    var kind = hit.kind || atk.kind || (pierce > 0 ? 'star' : 'arrow');
    var baseY = p.y + (hit.oy != null ? hit.oy : (atk.oy != null ? atk.oy : 92));
    var xOff = hit.ox != null ? hit.ox : (atk.ox != null ? atk.ox : 46);
    var target = aimTarget(20, range + 130);
    var aimY = baseY;
    var dxT = 0;
    if (target) {
      dxT = Math.abs(target.x - p.x);
      aimY = target.y + clamp((target.h || 100) * 0.5, 22, 140);
    }
    for (var i = 0; i < shots; i++) {
      var k = shots === 1 ? 0.5 : i / (shots - 1);
      var laneOff = shots > 1 ? (k - 0.5) * lane : 0;
      var y0 = clamp(baseY + laneOff, 14, 320);
      var a = 0;
      if (target) a = Math.atan2(aimY - y0, Math.max(150, dxT));
      a = clamp(a, -0.45, 0.45);
      if (shots > 1) a += (k - 0.5) * spread;
      var vx = p.facing * speed * Math.cos(a);
      var vy = speed * Math.sin(a);
      pprojs.push({
        kind: kind,
        x: p.x + p.facing * xOff, y: y0,
        vx: vx, vy: vy, dmg: dmg, pierce: pierce, hits: {}, life: range / speed,
        r: kind === 'star' ? 16 : 10, heavy: heavy, knock: knock, hitstop: hitstop,
        color: cfg.accent, color2: cfg.accent2 || '#ffffff', forceCrit: forceCrit,
        critChance: cfg.crit, critMul: cfg.critMul, skill: false, ult: false, range: range,
        big: !!(hit.big || atk.big)
      });
    }
    spawnSparkFan(p.x + p.facing * (xOff + 10), baseY, p.facing, cfg.accent2 || '#ffffff', heavy ? 7 : 4, 0.45);
    if (heavy) {
      spawnArc(p.x + p.facing * 18, baseY + 2, p.facing, 108, -0.7, 0.55, cfg.accent, 14, 0.22, { vr: 160 });
      setShake(5);
    } else {
      setShake(1.6);
    }
    sfx('shoot', { vol: heavy ? 1.12 : 0.9 });
  }
  function legacyResolveHit(p, atk, idx) {
    if (atk.ranged) {
      spawnLegacyArrow(atk);
      if (atk.heavy) {
        spawnArc(p.x + p.facing * 16, p.y + 96, p.facing, 110, -0.9, 0.7, p.cfg.accent, 18, 0.2, { vr: 120 });
        spawnLine(p.x + p.facing * 50, p.y + 92, p.facing, 90, 0, p.cfg.accent2, 6, 0.14);
      }
      return;
    }
    var facing = p.facing;
    var reach = atk.reach;
    var heavy = !!atk.heavy;
    var crit = critRoll(atk.forceCrit);
    var critMul = p.cfg.critMul || 1.6;
    var hitstopBase = (atk.hitstop || 0.03) + (crit ? 0.014 : 0);
    attackVisual(idx, atk, heavy);
    var hitCount = 0;
    forEachTarget(function (t, isBoss) {
      var dx = (t.x - p.x) * facing;
      if (dx + t.halfW < -24 || dx - t.halfW > reach + 26) return;
      if (t.y + (t.h || 120) < p.y - 26 || t.y > p.y + 178) return;
      var opts = {
        crit: crit, critMul: critMul, heavy: heavy, knock: (atk.knock || 200), hitstop: hitstopBase,
        shake: heavy ? 8 : 4.5, dir: facing, srcX: p.x, skill: false, ult: false, attack: true
      };
      var dealt = isBoss ? damageBoss(t, atk.dmg, opts) : damageEnemy(t, atk.dmg, opts);
      if (dealt > 0) hitCount++;
    });
    for (var i = eprojs.length - 1; i >= 0; i--) {
      var ep = eprojs[i];
      if (!ep.destructible) continue;
      var dxp = (ep.x - p.x) * facing;
      if (dxp > -26 && dxp < reach + 10 && ep.y > p.y - 30 && ep.y < p.y + 170) {
        spawnBurst(ep.x, ep.y, ep.color || '#ffffff', 6, 0.6);
        eprojs.splice(i, 1);
        sfx('hit', { block: true, power: 0.4 });
        addHitstop(0.02);
        hitCount++;
      }
    }
    if (hitCount > 0) {
      p.x += facing * (heavy ? 11 : 5);
      clampPlayerX();
    }
  }
  function resolveHit(p, atk, hit, hitIdx, atkIdx) {
    if (!atk) return;
    // 旧版数据：没有 pose/hits/fx（尚未迁移的攻击模组）
    if (!atk.hits && !atk.pose) {
      legacyResolveHit(p, atk, atkIdx);
      return;
    }
    if (atk.ranged || hit.shots) {
      spawnArrowVolley(p, atk, hit, hitIdx);
      return;
    }
    var cfg = p.cfg;
    var facing = p.facing;
    var crit = !!(hit.forceCrit || atk.forceCrit) || Math.random() < (cfg.crit || 0);
    var critMul = cfg.critMul || 1.6;
    var reach = hit.reach != null ? hit.reach : (atk.reach != null ? atk.reach : 130);
    var reachBack = hit.reachBack != null ? hit.reachBack : (atk.reachBack != null ? atk.reachBack : 24);
    if (hit.allSides || atk.allSides) reachBack = Math.max(reachBack, reach);
    var heavy = hit.heavy != null ? hit.heavy : !!atk.heavy;
    var knock = hit.knock != null ? hit.knock : (atk.knock != null ? atk.knock : 200);
    var hitstopBase = (hit.hitstop != null ? hit.hitstop : (atk.hitstop != null ? atk.hitstop : 0.028)) + (crit ? 0.012 : 0);
    var dmg = hit.dmg != null ? hit.dmg : atk.dmg;
    var shake = hit.shake != null ? hit.shake : (heavy ? 7.5 : 4.2);
    var hitCount = 0;
    forEachTarget(function (t, isBoss) {
      var dx = (t.x - p.x) * facing;
      if (dx + t.halfW < -reachBack || dx - t.halfW > reach + 20) return;
      if (t.y + (t.h || t.halfH || 120) < p.y - 30 || t.y > p.y + 200) return;
      var opts = {
        crit: crit, critMul: critMul, heavy: heavy, knock: knock, hitstop: hitstopBase,
        shake: shake, dir: facing, srcX: p.x, skill: false, ult: false, attack: true, weapon: cfg.weapon
      };
      var dealt = isBoss ? damageBoss(t, dmg, opts) : damageEnemy(t, dmg, opts);
      if (dealt > 0) hitCount++;
    });
    for (var i = eprojs.length - 1; i >= 0; i--) {
      var ep = eprojs[i];
      if (!ep.destructible) continue;
      var dxp = (ep.x - p.x) * facing;
      if (dxp > -reachBack && dxp < reach + 10 && ep.y > p.y - 30 && ep.y < p.y + 180) {
        spawnBurst(ep.x, ep.y, ep.color || '#ffffff', 6, 0.6);
        eprojs.splice(i, 1);
        sfx('hit', { block: true, power: 0.4 });
        addHitstop(0.02);
        hitCount++;
      }
    }
    if (hitCount > 0 && !atk.advance) {
      p.x += facing * (heavy ? 6 : 2);
      clampPlayerX();
    }
  }
  function attackVisual(idx, atk, heavy) {
    var p = player, cfg = p.cfg, A = cfg.accent, A2 = cfg.accent2 || '#ffffff';
    var fx = p.x + p.facing * 12, fy = p.y + 102;
    if (cfg.weapon === 'katana') {
      var angs = [[-1.15, 0.55], [0.62, -1.05], [1.0, -1.36], [-1.95, 0.9]];
      var a = angs[idx] || angs[0];
      spawnArc(fx, fy, p.facing, 38 + atk.reach * 0.42, a[0], a[1], A, heavy ? 22 : 14, heavy ? 0.3 : 0.22, { vr: heavy ? 260 : 160, rot: 0 });
      spawnArc(fx, fy, p.facing, 26 + atk.reach * 0.34, a[0] + 0.1, a[1] - 0.05, '#ffffff', heavy ? 7 : 4, 0.17, { vr: 120 });
      if (heavy) {
        spawnArc(fx, fy, p.facing, 20 + atk.reach * 0.52, a[0] - 0.12, a[1] + 0.08, A2, 9, 0.3, { vr: 220 });
        spawnPetal(p.x + p.facing * 80, 70, A, 10, 240);
      }
      spawnSparkFan(fx + p.facing * atk.reach * 0.55, fy + (idx === 2 ? -18 : 8), p.facing, A2, heavy ? 5 : 2, 0.9);
    } else if (cfg.weapon === 'gauntlet') {
      var ix = p.x + p.facing * (atk.reach * 0.75 + 10);
      spawnImpact(ix, p.y + 94, A, heavy ? 70 : 46);
      spawnArc(ix, p.y + 94, p.facing, 30, -0.7, 0.7, A2, heavy ? 12 : 6, 0.17, { vr: 220 });
      if (heavy) {
        spawnRing(p.x + p.facing * 100, 85, A, 0.34, 4, false);
        spawnDust(p.x + p.facing * 80, 8);
        spawnSparkFan(ix, p.y + 80, p.facing, A2, 10, 1.2);
      }
    } else if (cfg.weapon === 'lance') {
      var la = [[-0.08, 0.15], [-0.55, 0.4], [-0.7, 0.35], [-0.06, 0.1]][idx] || [0, 0.1];
      spawnLine(p.x + p.facing * 10, p.y + 100 + (idx === 2 ? 12 : 0), p.facing, atk.reach + 30, la[0] + (la[1] || 0) * 0.4, A2, heavy ? 10 : 5, heavy ? 0.22 : 0.14);
      spawnLine(p.x + p.facing * 26, p.y + 100, p.facing, atk.reach + 4, la[0], A, heavy ? 22 : 12, 0.18);
      spawnArc(fx, fy, p.facing, 34 + atk.reach * 0.48, la[0] - 0.18, la[0] + 0.22, '#ffffff', heavy ? 9 : 4, 0.16, { vr: 260 });
      if (heavy) {
        spawnArc(fx, fy, p.facing, 20 + atk.reach * 0.6, -0.35, 0.45, A, 16, 0.26, { vr: 200 });
        spawnSparkFan(p.x + p.facing * atk.reach, p.y + 100, p.facing, A, 8, 0.7);
      }
    } else if (cfg.weapon === 'twin') {
      var angF = [[-1.15, 0.35], [-1.4, 0.3], [-1.15, 0.9], [-1.65, 0.8]][idx] || [-1, 0.4];
      var angB = [[-1.5, 0.2], [0.45, -1.0], [0.55, -1.1], [-1.45, 0.25]][idx] || [0.4, -1.0];
      spawnArc(fx, fy, p.facing, 40 + atk.reach * 0.44, angF[0], angF[1], A, heavy ? 20 : 12, heavy ? 0.28 : 0.2, { vr: 220 });
      spawnArc(fx, fy + 4, p.facing, 34 + atk.reach * 0.38, angB[0], angB[1], A2, heavy ? 12 : 7, heavy ? 0.26 : 0.19, { vr: 180 });
      if (idx === 2 || heavy) {
        spawnArc(fx, fy, p.facing, 26 + atk.reach * 0.5, 0.5, -1.0, '#ffffff', 5, 0.2, { vr: 240 });
      }
      if (heavy) {
        spawnPetal(p.x + p.facing * 70, 90, A, 8, 260);
        spawnSparkFan(p.x + p.facing * atk.reach * 0.6, fy, p.facing, A2, 8, 0.9);
      }
    }
  }
  function spawnWindBlade(p, dmg) {
    var sk = p.cfg.skill;
    var target = aimTarget(10, 900);
    var baseY = p.y + 88;
    var slope = 0;
    if (target) {
      var aimY = target.y + clamp((target.h || 100) * 0.5, 20, 120);
      slope = clamp((aimY - baseY) / Math.max(160, Math.abs(target.x - p.x)), -0.32, 0.32);
    }
    pprojs.push({ kind: 'wind', x: p.x + p.facing * 50, y: baseY, vx: p.facing * 920, vy: p.facing * 920 * slope, dmg: dmg, pierce: 4, hits: {}, life: 0.95, r: 22, heavy: false, knock: 180, hitstop: 0.034, color: p.cfg.accent, color2: p.cfg.accent2 || '#fff', forceCrit: false, critChance: p.cfg.crit, critMul: p.cfg.critMul, skill: true, ult: false });
  }
  function spawnStarArrow(p, dmg, pierce, range, heavy) {
    var target = aimTarget(10, range);
    var baseY = p.y + 94;
    var slope = 0;
    if (target) {
      var aimY = target.y + clamp((target.h || 100) * 0.5, 24, 140);
      slope = clamp((aimY - baseY) / Math.max(160, Math.abs(target.x - p.x)), -0.36, 0.36);
    }
    var speed = 1500;
    pprojs.push({ kind: 'star', x: p.x + p.facing * 50, y: baseY, vx: p.facing * speed, vy: p.facing * speed * slope, dmg: dmg, pierce: pierce, hits: {}, life: range / speed, r: 16, heavy: heavy !== false, knock: 320, hitstop: 0.055, color: p.cfg.accent, color2: p.cfg.accent2 || '#fff', forceCrit: false, critChance: p.cfg.crit, critMul: p.cfg.critMul, skill: true, ult: false });
  }
  function startDodge() {
    var p = player;
    var dir = held.left && !held.right ? -1 : held.right && !held.left ? 1 : p.facing;
    p.state = 'dodge'; p.stateT = 0; p.stateDur = 0.32;
    p.dodgeDir = dir;
    p.dodgeCD = 0.85;
    p.invuln = Math.max(p.invuln, 0.3);
    p.comboIndex = 0; p.comboGrace = 0; p.attackBuffer = 0;
    p.vx = 0; p.vy = 0; p.y = 0; p.grounded = true;
    p.stateT = 0;
    sfx('dash');
    spawnDust(p.x, 5);
    spawnRing(p.x, 34, p.cfg.accent, 0.26, 2.5, false);
    for (var i = 0; i < 7; i++) spawnParticle({ kind: 'spark', x: p.x - dir * rand(0, 40), y: rand(20, 120), vx: -dir * rand(120, 420), vy: rand(-30, 80), g: 120, drag: 2, size: rand(2, 4), life: rand(0.16, 0.3), color: p.cfg.accent, add: true });
  }
  function updateDodge(dt) {
    var p = player;
    p.stateT += dt;
    var pr = clamp(p.stateT / p.stateDur, 0, 1);
    var sp = 760 * (1 - 0.42 * pr);
    p.x += p.dodgeDir * sp * dt;
    p.vx = p.dodgeDir * sp;
    clampPlayerX();
    if (Math.random() < 0.7) spawnParticle({ kind: 'smoke', x: p.x - p.dodgeDir * 14, y: rand(20, 120), vx: -p.dodgeDir * 40, vy: rand(-10, 25), g: 0, drag: 1.5, size: rand(8, 16), life: 0.22, color: rgba(p.cfg.accent, 0.22), add: false });
    if (p.stateT >= p.stateDur) {
      p.vx = 0;
      toFreeState();
    }
  }
  function startSkill() {
    var p = player, cfg = p.cfg, sk = cfg.skill;
    showMoveCall('小技能', sk.name || '', cfg);
    faceNearestAttack(320);
    p.state = 'skill'; p.stateT = 0; p.stateDur = SKILL_DUR[p.id] || 0.55;
    p.skillHit = false; p.skillStartX = p.x; p.skillCD = sk.cd;
    p.comboIndex = 0; p.comboGrace = 0; p.attackBuffer = 0;
    p.vx = 0; p.vy = 0; p.y = 0; p.grounded = true;
    p.skillVx = 0; p.skillVxDur = 0;
    var dash = SKILL_DASH[p.id];
    if (dash) { p.skillVx = p.facing * dash.v; p.skillVxDur = dash.t; }
    p.invuln = Math.max(p.invuln, p.id === 'panyan' ? 0.32 : p.id === 'yeya' ? 0.4 : 0.24);
    spawnRing(p.x, 46, cfg.accent, 0.3, 3, false);
    sfx('whoosh', { f0: 280, f1: 1500, dur: 0.24, vol: 0.3 });
    if (p.id === 'qinglan') spawnPetal(p.x, 85, cfg.accent, 6, 200);
    if (p.id === 'chiyu') spawnSparkFan(p.x + p.facing * 30, p.y + 100, p.facing, cfg.accent, 6, 0.5);
    if (p.id === 'yeya') spawnInkPuff(p.x, 70, rgba(cfg.accent, 0.4), 6, 7, 90);
    if (p.id === 'bailu') spawnSparkFan(p.x + p.facing * 40, p.y + 95, p.facing, cfg.accent2, 5, 0.8);
  }
  function updateSkill(dt) {
    var p = player;
    p.stateT += dt;
    if (p.skillVx && p.stateT <= p.skillVxDur) {
      var prevX = p.x;
      p.x += p.skillVx * dt;
      clampPlayerX();
      if (Math.abs(p.x - prevX) < Math.abs(p.skillVx * dt) * 0.4) p.skillVx = 0;
      if (Math.random() < 0.8) {
        spawnParticle({ kind: 'spark', x: p.x - p.facing * rand(0, 40), y: rand(24, 130), vx: -p.facing * rand(100, 380), vy: rand(-30, 70), g: 100, drag: 2, size: rand(2, 4.5), life: rand(0.14, 0.28), color: p.cfg.accent, add: true });
      }
    }
    var hitAt = SKILL_HIT[p.id] || 0.14;
    if (!p.skillHit && p.stateT >= hitAt) {
      p.skillHit = true;
      executeSkill();
    }
    if (p.stateT >= p.stateDur) {
      p.skillVx = 0;
      p.vx = 0;
      toFreeState();
    }
  }
  function skillOpts(extra) {
    var p = player;
    var o = { crit: critRoll(false), critMul: p.cfg.critMul || 1.6, heavy: true, knock: 280, hitstop: 0.07, shake: 8, dir: p.facing, srcX: p.x, skill: true, ult: false };
    if (extra) for (var k in extra) o[k] = extra[k];
    return o;
  }
  function executeSkill() {
    var p = player, cfg = p.cfg, sk = cfg.skill, A = cfg.accent, A2 = cfg.accent2 || '#fff';
    if (p.id === 'qinglan') {
      var x = p.x + p.facing * 78, y = p.y + 96;
      spawnArc(x, y - 36, p.facing, 112, -1.7, 0.55, A, 26, 0.32, { vr: 280 });
      spawnArc(x, y + 22, p.facing, 158, -0.75, 0.45, A2, 12, 0.3, { vr: 180 });
      spawnArc(x, y, p.facing, 190, -1.2, 0.8, A, 8, 0.26, { vr: 240 });
      spawnPetal(p.x + p.facing * 90, 90, A, 16, 320);
      spawnSparkFan(p.x + p.facing * 150, p.y + 96, p.facing, A2, 12, 0.9);
      var crit = critRoll(false);
      forEachTarget(function (t, isBoss) {
        var dx = (t.x - p.x) * p.facing;
        if (dx + t.halfW < -44 || dx - t.halfW > 285) return;
        if (t.y + (t.h || 120) < p.y - 26 || t.y > p.y + 180) return;
        var o = skillOpts({ crit: crit, knock: 240 });
        if (isBoss) damageBoss(t, sk.dmg, o); else damageEnemy(t, sk.dmg, o);
      });
      spawnWindBlade(p, sk.bladeDmg || 14);
      sfx('slash', { vol: 0.45 }); setShake(8);
    } else if (p.id === 'panyan') {
      var cx = p.x + p.facing * 34, radius = sk.radius || 210;
      spawnRing(cx, radius, A, 0.44, 7, true);
      spawnRing(cx, radius * 0.62, A2, 0.36, 4, true);
      for (var i = 0; i < 12; i++) {
        var a = i / 12 * TAU;
        spawnParticle({ kind: 'smoke', x: cx + Math.cos(a) * radius * 0.55, y: 8, vx: Math.cos(a) * 170, vy: rand(30, 110), g: 120, drag: 2, size: rand(8, 16), life: rand(0.35, 0.6), color: 'rgba(190,170,140,.3)', add: false });
      }
      spawnDust(p.x, 12);
      spawnCrack(cx, 8, 5, A2, 0.7);
      spawnRockPillars(cx + p.facing * 24, 2, 64, 82, p.facing);
      spawnRocks(cx + p.facing * 30, 5, 500, ['#33241a', '#4c3320', '#ffb24a', '#ffe1a0'], 70);
      for (var r = 0; r < 8; r++) {
        var ax = cx + rand(-radius * 0.7, radius * 0.7), len = rand(30, 90);
        spawnParticle({ kind: 'spark', x: ax, y: 2, vx: rand(-40, 40), vy: rand(160, 360), g: 800, drag: 1, size: rand(2, 5), life: rand(0.26, 0.5), color: A, add: true });
        spawnLine(ax, 4, r % 2 ? 1 : -1, len, -0.32, '#ffbf6a', 3, 0.3);
      }
      spawnImpact(cx, 20, A, 120);
      setShake(12);
      sfx('shield', {});
      sfx('explosion', { vol: 0.42 });
      var critP = critRoll(false);
      forEachTarget(function (t, isBoss) {
        if (Math.abs(t.x - cx) > radius + t.halfW * 0.5) return;
        if (t.y > p.y + 170 || t.y + (t.h || 120) < p.y - 26) return;
        var o = skillOpts({ crit: critP, knock: 430, hitstop: 0.085, shake: 11 });
        if (isBoss) damageBoss(t, sk.dmg, o); else damageEnemy(t, sk.dmg, o);
      });
    } else if (p.id === 'chiyu') {
      var dir = p.facing, startX = p.skillStartX;
      var x1 = dir > 0 ? Math.min(startX - 36, p.x - 36) : Math.max(startX + 36, p.x + 36);
      var x2 = dir > 0 ? p.x + 340 : p.x - 340;
      var lx = p.x + dir * 150;
      spawnLine(lx, p.y + 98, dir, 360, 0, A2, 13, 0.28);
      spawnLine(lx, p.y + 98, dir, 320, 0, A, 30, 0.24);
      spawnLine(p.x + dir * 40, p.y + 98, dir, 430, -0.02, '#fff2d0', 6, 0.32);
      spawnArc(p.x + dir * 50, p.y + 100, dir, 130, -0.32, 0.24, A, 16, 0.28, { vr: 320 });
      spawnArc(p.x + dir * 30, p.y + 100, dir, 190, -0.25, 0.2, A2, 7, 0.3, { vr: 240 });
      spawnSparkFan(p.x + dir * 250, p.y + 100, dir, A2, 12, 0.45);
      spawnPetal(p.x + dir * 200, 90, A, 8, 280);
      setShake(10);
      sfx('slash', { vol: 0.5 });
      var critC = critRoll(false);
      forEachTarget(function (t, isBoss) {
        var tx = t.x;
        if (tx + t.halfW < x1 || tx - t.halfW > x2) return;
        if (t.y + (t.h || 120) < p.y - 26 || t.y > p.y + 178) return;
        var o = skillOpts({ crit: critC, knock: 360, hitstop: 0.065 });
        if (isBoss) damageBoss(t, sk.dmg, o); else damageEnemy(t, sk.dmg, o);
      });
    } else if (p.id === 'bailu') {
      spawnStarArrow(p, sk.dmg, sk.pierce || 3, 760, true);
      spawnImpact(p.x + p.facing * 50, p.y + 94, A2, 58);
      spawnArc(p.x + p.facing * 20, p.y + 96, p.facing, 64, -1.0, 0.9, A, 8, 0.22, { vr: 140 });
      spawnSparkFan(p.x + p.facing * 56, p.y + 94, p.facing, A, 10, 0.7);
      setShake(5);
    } else if (p.id === 'yeya') {
      var dir2 = p.facing, sx = p.skillStartX;
      var xa = dir2 > 0 ? sx - 30 : sx + 30;
      var xb = dir2 > 0 ? p.x + 150 : p.x - 150;
      spawnLine(p.x, p.y + 94, dir2, 260, 0.08, A, 16, 0.2);
      spawnLine(p.x, p.y + 94, dir2, 240, -0.34, A2, 9, 0.2);
      spawnArc(p.x, p.y + 98, dir2, 118, -1.25, 0.65, A, 20, 0.26, { vr: 260 });
      spawnArc(p.x, p.y + 98, dir2, 146, 0.5, -1.0, A2, 10, 0.22, { vr: 200 });
      spawnPetal(p.x - dir2 * 30, 88, A, 12, 300);
      spawnInkPuff(p.x, 72, rgba(A, 0.35), 8, 8, 110);
      setShake(7);
      sfx('slash', { vol: 0.42 });
      var critY = critRoll(false);
      forEachTarget(function (t, isBoss) {
        var tx = t.x;
        if (tx + t.halfW < xa || tx - t.halfW > xb) return;
        if (t.y + (t.h || 120) < p.y - 26 || t.y > p.y + 178) return;
        var o = skillOpts({ crit: critY, knock: 230, hitstop: 0.045 });
        if (isBoss) damageBoss(t, sk.dmg, o); else damageEnemy(t, sk.dmg, o);
        spawnArc(t.x, (t.y || 0) + 88, dir2, 62, -1.1, 0.7, A2, 8, 0.22, { vr: 160 });
      });
    }
  }
  function startUlt() {
    var p = player, cfg = p.cfg, ult = cfg.ult;
    if (!p || !cfg || !ult) return;
    faceNearestAttack(900);
    p.energy = Math.max(0, p.energy - (ult.cost || 100));
    p.state = 'ult'; p.stateT = 0; p.stateDur = 2.3;
    p.attackBuffer = 0; p.comboIndex = 0; p.comboGrace = 0;
    // 奥义优先级：取消正在进行的普攻/技能时，同时清空尚未触发的攻击前摇特效队列
    fxQueue.length = 0;
    p.vx = 0; p.vy = 0; p.y = 0; p.grounded = true; p.hitDone = true;
    p.invuln = Math.max(p.invuln, 3.2);
    hitstop = 0; slowmoT = 0;
    // 奥义期间冻结全场，并强制取消 Boss 正在进行的动作
    if (boss && !boss.dead && boss.state !== 'intro' && boss.state !== 'phase') {
      boss.action = null; boss.stage = 0; boss.flags = {}; boss.hidden = false; boss.vanishing = false;
      boss.invuln = false; boss.state = 'idle'; boss.stateT = 0;
    }
    eprojs.length = 0; hazards.length = 0;
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (!e || e.dead) continue;
      if (e.y > 0) e.y = 0;
      e.hitDone = true;
      if (e.state === 'windup' || e.state === 'attack') { e.state = 'chase'; e.stateT = 0; }
    }
    ultSeq = {
      hero: p.id, t: 0, dur: 2.3, steps: [], movers: [], track: ult.pose || null,
      name: ult.name, originX: p.x, originFacing: p.facing
    };
    p.ultT = 0; p.ultTrack = ultSeq.track;
    showCutin(cfg, ult.name, 760);
    sfx('ultCharge');
    setShake(4);
    buildUltSequence(p, cfg, ultSeq);
  }
  function ultClampX(x) {
    if (arena) return clamp(x, arena.left + 34, arena.right - 34);
    return clamp(x, 40, (level ? level.length : 10000) - 50);
  }
  function ultTargetList() {
    var arr = [];
    forEachTarget(function (t) { arr.push(t); });
    return arr;
  }
  function ultPick(i, originX) {
    var arr = ultTargetList();
    if (!arr.length) return null;
    arr.sort(function (a, b) { return Math.abs(a.x - originX) - Math.abs(b.x - originX); });
    return arr[i % arr.length];
  }
  function ultDamageArea(cx, radius, dmg, opts) {
    opts = opts || {};
    var p = player, cfg = p.cfg;
    var crit = Math.random() < (cfg.crit || 0);
    var any = false;
    forEachTarget(function (t, isBoss) {
      if (Math.abs(t.x - cx) > radius + t.halfW * 0.6) return;
      if (t.y > p.y + 240 || t.y + (t.h || t.halfH || 120) < p.y - 50) return;
      var dir = opts.dir || (t.x >= p.x ? 1 : -1);
      var o = {
        crit: crit, critMul: cfg.critMul, heavy: true, knock: opts.knock != null ? opts.knock : 220,
        hitstop: 0.024, shake: 0, dir: dir, srcX: p.x, skill: false, ult: true, noEnergy: true, weapon: cfg.weapon
      };
      if (isBoss) damageBoss(t, dmg, o); else damageEnemy(t, dmg, o);
      any = true;
    });
    return any;
  }
  function ultDamageBeam(xa, xb, dmg, opts) {
    opts = opts || {};
    var p = player, cfg = p.cfg;
    var lo = Math.min(xa, xb), hi = Math.max(xa, xb);
    var crit = Math.random() < (cfg.crit || 0);
    var any = false;
    forEachTarget(function (t, isBoss) {
      if (t.x + t.halfW * 0.7 < lo || t.x - t.halfW * 0.7 > hi) return;
      if (t.y > p.y + 240 || t.y + (t.h || t.halfH || 120) < p.y - 50) return;
      var dir = opts.dir || (t.x >= p.x ? 1 : -1);
      var o = {
        crit: crit, critMul: cfg.critMul, heavy: true, knock: opts.knock != null ? opts.knock : 180,
        hitstop: 0.024, shake: 0, dir: dir, srcX: p.x, skill: false, ult: true, noEnergy: true, weapon: cfg.weapon
      };
      if (isBoss) damageBoss(t, dmg, o); else damageEnemy(t, dmg, o);
      any = true;
    });
    return any;
  }
  function doUltBlinkStrike(p, i, dmg, style) {
    var cfg = p.cfg, A = style.main || cfg.accent, A2 = style.alt || cfg.accent2 || '#fff';
    var tg = ultPick(i, style.originX != null ? style.originX : p.x);
    spawnGhostFromPlayer(p, 0.28);
    if (tg) {
      var side = i % 2 ? 1 : -1;
      var off = clamp(tg.halfW * 0.55 + 58, 78, 150);
      p.x = ultClampX(tg.x - side * off);
      p.facing = tg.x >= p.x ? 1 : -1;
    }
    var px = tg ? tg.x : ultClampX(p.x + p.facing * 110);
    var py = tg ? tg.y + clamp((tg.h || 120) * 0.58, 40, 180) : 100;
    var dir = p.facing;
    var r = style.r || 116;
    spawnArc(px, py, dir, r, -1.52, 0.62, A, 15, 0.25, { vr: 300, sy: 0.8 });
    spawnArc(px, py, dir, r * 0.93, 0.96, -0.72, A2, 11, 0.23, { vr: 260, sy: 0.8 });
    spawnArc(px, py, -dir, r * 0.88, -1.2, 0.52, A2, 9, 0.23, { vr: 240, sy: 0.8 });
    spawnArc(px, py, dir, r * 1.16, -2.2, -0.9, A, 6, 0.3, { vr: 280, sy: 0.72 });
    spawnArc(px, py, -dir, r * 1.05, 1.9, 0.8, '#ffffff', 4, 0.24, { vr: 260, sy: 0.72 });
    spawnLine(px, py, dir, 176, -0.55, A, 6, 0.2);
    spawnLine(px, py, dir, 154, 0.5, A2, 5, 0.2);
    spawnLine(px, py, dir, 210, -0.16, '#ffffff', 4, 0.18);
    spawnSparkFan(px, py, dir, A2, style.sparks || 7, 1.3);
    spawnPetal(px, py, A, (style.petals || 6) + 1, 300);
    spawnRing(tg ? tg.x : px, 112, A, 0.38, 5, true);
    spawnRing(px, 74, A2, 0.26, 3, false);
    if (style.ink) spawnInkPuff(px, py, style.ink, 7, 9, 160);
    screenFlash(A, style.flash != null ? style.flash : 0.07, 0.16);
    setShake(style.shake || 4);
    sfx(style.sound || 'slash', { vol: style.vol || 0.45 });
    ultDamageArea(px, tg ? Math.max(92, tg.halfW * 0.65 + 68) : 120, dmg, { knock: style.knock || 120, dir: dir });
  }
  function ultStarImpact(tx, dmg, radius, big) {
    var p = player, cfg = p.cfg, A = cfg.accent, A2 = cfg.accent2 || '#fff';
    var n = big ? 14 : 6;
    for (var k = 0; k < n; k++) {
      spawnParticle({ kind: 'starfall', x: tx + rand(-60, 60), y: rand(180, big ? 480 : 400), vx: rand(-40, 40), vy: -rand(big ? 800 : 700, big ? 1500 : 1200), g: 0, drag: 0, size: rand(big ? 16 : 12, big ? 34 : 26), life: rand(0.28, big ? 0.6 : 0.5), color: k % 3 === 0 ? A2 : A, add: true, groundX: tx });
    }
    spawnRing(tx, big ? 260 : 130, A, big ? 0.55 : 0.46, big ? 9 : 6, true);
    if (big) spawnRing(tx, 160, A2, 0.46, 6, true);
    spawnImpact(tx, 24, A2, big ? 160 : 96);
    spawnBurst(tx, 20, A2, big ? 20 : 12, big ? 1.4 : 1.1, { up: true });
    spawnSparkFan(tx, 26, 1, A, big ? 16 : 10, 2.5);
    spawnArc(tx, 80, 1, big ? 170 : 96, -1.4, -0.2, A, big ? 15 : 9, big ? 0.38 : 0.28, { vr: 180 });
    if (big) spawnArc(tx, 80, -1, 170, 1.4, 0.2, A2, 12, 0.36, { vr: 180 });
    if (big) {
      spawnStarSigil(tx, 188, A, A2, 216, 1.25);
    } else {
      spawnStarSigil(tx, 152, A, A2, 72, 0.72);
    }
    screenFlash(A2, big ? 0.2 : 0.07, big ? 0.3 : 0.16);
    setShake(big ? 16 : 6);
    sfx(big ? 'ultBurst' : 'explosion', { vol: big ? 0.85 : 0.35 });
    if (big) sfx('shoot', { vol: 1.1 });
    ultDamageArea(tx, radius + (big ? 40 : 0), dmg, { knock: big ? 520 : 120, dir: tx >= p.x ? 1 : -1 });
  }
  function buildUltSequence(p, cfg, U) {
    var A = cfg.accent, A2 = cfg.accent2 || '#fff';
    var origX = U.originX, dir0 = U.originFacing, hero = p.id;
    function add(at, fn) { U.steps.push({ at: at, fn: fn, done: false }); }
    function mover(t0, t1, x0, x1) { U.movers.push({ t0: t0, t1: t1, x0: x0, x1: x1 }); }
    var rockCols = ['#33241a', '#4c3320', '#ffb24a', '#ffe1a0'];
    var emberCols = ['#ffe2a0', '#ff9a4a', '#ffd06a'];

    /* ------------------------------------------------------------------
       青岚 · 千刃风岚
       蓄风 → 四次瞬闪斩 → 落地风涡 + 终末大风斩
       ------------------------------------------------------------------ */
    if (hero === 'qinglan') {
      U.dur = 2.45;
      add(0.02, function () {
        spawnRing(p.x, 118, A, 0.52, 6, true);
        spawnRing(p.x, 74, A2, 0.36, 3, true);
        spawnDust(p.x, 6);
        for (var k = 0; k < 4; k++) spawnArc(p.x - 8, 92, p.facing, 70 + k * 18, -2.45 + k * 0.18, -1.1 + k * 0.2, k % 2 ? A2 : A, 5, 0.38, { vr: 210, sy: 0.82 });
        spawnPetal(p.x, 80, A, 8, 240);
        sfx('ultCharge');
      });
      add(0.26, function () {
        for (var k = 0; k < 4; k++) spawnArc(p.x - 8, 92, p.facing, 78 + k * 18, -2.45 + k * 0.18, -1.05 + k * 0.2, k % 2 ? A2 : A, 5, 0.36, { vr: 210, sy: 0.82 });
        spawnRing(p.x, 96, A2, 0.3, 3, true);
        spawnPetal(p.x, 82, A2, 5, 200);
        sfx('whoosh', { f0: 240, f1: 1000, dur: 0.24, vol: 0.22 });
      });
      add(0.46, function () {
        spawnRing(p.x, 62, A, 0.28, 2.6, true);
        spawnDust(p.x, 3);
        spawnInkPuff(p.x, 78, rgba(A, 0.26), 5, 7, 110);
      });
      [0.74, 0.90, 1.06, 1.22].forEach(function (t, i) {
        add(t, function () {
          doUltBlinkStrike(p, i, 6, { main: A, alt: A2, r: 128, petals: 6, sparks: 6, shake: 5, originX: origX });
          if (i === 3) screenFlash(A2, 0.1, 0.2);
        });
      });
      add(1.40, function () {
        spawnRing(p.x, 78, A, 0.32, 3, true);
        for (var k = 0; k < 4; k++) spawnArc(p.x - 6, 94, p.facing, 84 + k * 18, -2.4 + k * 0.16, -1.0 + k * 0.18, k % 2 ? A2 : A, 5, 0.3, { vr: 220, sy: 0.8 });
        spawnPetal(p.x, 92, A, 9, 280);
        sfx('whoosh', { f0: 220, f1: 1150, dur: 0.26, vol: 0.24 });
      });
      add(1.56, function () {
        var fx = p.x, fy = 100, d = p.facing;
        spawnGhostFromPlayer(p, 0.36);
        spawnTornadoSprite(fx + d * 72, d, A, A2, 356);
        spawnRing(p.x, 340, A, 0.62, 9, true);
        spawnRing(fx + d * 36, 224, A2, 0.52, 5, true);
        spawnDust(p.x, 18);
        for (var k = 0; k < 5; k++) {
          var sdir = d * (k % 2 ? -1 : 1);
          spawnArc(fx + d * 10, fy, sdir, 210 + k * 14, k % 2 ? 1.4 : -1.55, k % 2 ? -1.3 : 0.72, k % 2 ? A2 : A, 25 - k * 3, 0.46, { vr: 480, sy: 0.76 });
        }
        spawnArc(fx, fy + 4, d, 292, -1.9, 0.9, '#ffffff', 8, 0.38, { vr: 440, sy: 0.7 });
        spawnLine(fx, fy, d, 470, -0.04, A2, 12, 0.32);
        spawnLine(fx, fy, d, 400, 0.12, '#ffffff', 5, 0.28);
        spawnPetal(fx + d * 40, fy, A, 18, 620);
        spawnPetal(fx, 80, A2, 8, 460);
        spawnSparkFan(fx + d * 100, fy, d, A2, 11, 1.35);
        screenFlash('#ffffff', 0.24, 0.3);
        setShake(19);
        sfx('ultBurst'); sfx('slash', { vol: 0.86 });
        ultDamageArea(fx + d * 20, 400, 21, { knock: 580, dir: d });
      });
      add(1.84, function () {
        var d = p.facing, fx = p.x;
        spawnTornadoSprite(fx + d * 190, d, A, A2, 250);
        for (var k = 0; k < 3; k++) spawnArc(fx + d * 30, 96, d, 180 + k * 20, -2.1 + k * 0.2, -0.8 + k * 0.2, k % 2 ? A2 : A, 8, 0.32, { vr: 300, sy: 0.75 });
        spawnPetal(fx + d * 130, 88, A, 7, 380);
        screenFlash(A, 0.08, 0.18);
        setShake(6.5);
        sfx('whoosh', { f0: 300, f1: 900, dur: 0.22, vol: 0.22 });
      });
      add(2.08, function () {
        for (var k = 0; k < 5; k++) spawnPetal(p.x + p.facing * rand(-60, 260), rand(70, 150), k % 2 ? A : A2, 1, rand(140, 320));
        spawnInkPuff(p.x + p.facing * 90, 70, rgba(A, 0.22), 5, 8, 120);
      });
      add(2.34, function () { spawnPetal(p.x, 82, A2, 6, 200); });
    } else if (hero === 'panyan') {
      /* ------------------------------------------------------------------
         磐岩 · 崩山
         蓄力 → 跃起 → 崩山砸地（岩柱 + 碎石 + 尘环）→ 三段余震
         ------------------------------------------------------------------ */
      U.dur = 2.55;
      add(0.02, function () {
        spawnRing(p.x, 124, A, 0.52, 6, true);
        spawnRing(p.x, 82, A2, 0.38, 3, true);
        spawnDust(p.x, 9);
        for (var k = 0; k < 4; k++) spawnArc(p.x, 92, k % 2 ? 1 : -1, 68 + k * 16, -2.5, -1.18, k % 2 ? A2 : A, 6, 0.4, { vr: 170 });
        spawnSparkFan(p.x, 66, p.facing, A2, 9, 1.4);
        sfx('ultCharge');
      });
      add(0.24, function () {
        spawnArc(p.x, 92, p.facing, 92, -2.4, -1.0, A2, 8, 0.32, { vr: 200 });
        spawnArc(p.x, 96, -p.facing, 88, -2.4, -1.0, A, 7, 0.32, { vr: 190 });
        spawnRing(p.x, 86, A2, 0.3, 3, true);
        spawnSparkFan(p.x, 60, p.facing, A2, 8, 1.5);
        sfx('whoosh', { f0: 180, f1: 70, dur: 0.3, vol: 0.24 });
      });
      add(0.46, function () {
        spawnDust(p.x, 13);
        spawnRing(p.x, 96, A, 0.34, 5, true);
        for (var k = 0; k < 6; k++) spawnParticle({ kind: 'spark', x: p.x + rand(-36, 36), y: 3, vx: rand(-70, 70), vy: rand(180, 360), g: 700, drag: 1, size: rand(3, 5), life: rand(0.25, 0.45), color: k % 2 ? A : A2, add: true });
        sfx('whoosh', { f0: 170, f1: 60, dur: 0.32, vol: 0.26 });
      });
      add(0.78, function () {
        var d = p.facing, cx = p.x + d * 26;
        spawnGhostFromPlayer(p, 0.36);
        spawnQuakePulse(cx, d, 1.15, { color: A, color2: A2 });
        spawnRockPillars(cx + d * 42, 4, 195, 202, d);
        spawnRocks(cx + d * 42, 12, 800, rockCols, 152);
        spawnRing(cx, 392, A, 0.62, 11, true);
        spawnRing(cx + d * 42, 258, A2, 0.5, 6, true);
        spawnCrack(cx + d * 20, 9, 5.8, A2, 0.88);
        spawnCrack(cx + d * 110, 6, 4.2, A, 0.72);
        spawnImpact(cx + d * 52, 26, A2, 174);
        spawnBurst(cx + d * 50, 20, A, 15, 1.35, { up: true });
        spawnLine(cx, 28, d, 340, 0, A2, 12, 0.28);
        spawnLine(cx, 20, d, 280, 0, '#ffffff', 5, 0.24);
        spawnArc(cx + d * 30, 34, d, 184, -2.9, -0.2, A, 17, 0.36, { vr: 250, sy: 0.6 });
        for (var k = 0; k < 4; k++) {
          var ax = cx + rand(-170, 170), len = rand(35, 110);
          spawnLine(ax, 5, k % 2 ? 1 : -1, len, -0.32, '#ffbf6a', 3.4, 0.34);
        }
        screenFlash('#ffcf8a', 0.27, 0.36);
        setShake(24);
        sfx('explosion', { vol: 0.95 }); sfx('shield'); sfx('ultBurst', { vol: 0.48 });
        ultDamageArea(cx, 340, 22, { knock: 390, dir: d });
      });
      [0.98, 1.16, 1.34].forEach(function (t, i) {
        add(t, function () {
          var d = p.facing;
          var tx = ultClampX(p.x + d * (170 + i * 132));
          var r = 150 + i * 12;
          spawnRockPillars(tx, 2, 122, 154 + i * 12, d);
          spawnRocks(tx, 5, 670, rockCols, 88);
          spawnRing(tx, r + 86, i === 2 ? A2 : A, 0.42, 5, true);
          spawnCrack(tx, 6, 4, i === 2 ? A2 : A, 0.72);
          spawnDust(tx, 7);
          spawnBurst(tx, 16, A, 7, 1.05, { up: true });
          spawnImpact(tx, 24, A2, 104 + i * 12);
          spawnSparkFan(tx, 26, d, A2, 8, 2.6);
          for (var k = 0; k < 3; k++) spawnParticle({ kind: 'spark', x: tx + rand(-84, 84), y: 2, vx: rand(-70, 70), vy: rand(280, 700), g: 950, drag: 1.1, size: rand(3, 7), life: rand(0.4, 0.72), color: k % 2 ? A : A2, add: true });
          screenFlash('#ffcf8a', 0.075, 0.18);
          setShake(11);
          sfx('explosion', { vol: 0.42 });
          ultDamageArea(tx, r + 36, 10, { knock: i === 2 ? 490 : 190, dir: d });
        });
      });
      add(1.58, function () {
        var d = p.facing;
        spawnRocks(p.x + d * 140, 4, 430, rockCols, 170);
        spawnDust(p.x + d * 130, 8);
        for (var k = 0; k < 5; k++) spawnParticle({ kind: 'spark', x: p.x + rand(-220, 320), y: rand(10, 150), vx: rand(-40, 40), vy: rand(30, 140), g: 160, drag: 1.5, size: rand(2, 5), life: rand(0.4, 0.82), color: emberCols[k % 3], add: true });
      });
      add(1.90, function () {
        spawnDust(p.x, 4);
        for (var k = 0; k < 3; k++) spawnParticle({ kind: 'spark', x: p.x + rand(-140, 220), y: rand(10, 90), vx: rand(-20, 20), vy: rand(40, 130), g: 150, drag: 1.5, size: rand(2, 4.6), life: rand(0.35, 0.7), color: emberCols[k % 3], add: true });
      });
      add(2.28, function () { spawnDust(p.x, 5); });
    } else if (hero === 'chiyu') {
      /* ------------------------------------------------------------------
         赤羽 · 龙牙破
         收枪蓄势 → 三段突进贯穿 → 龙牙光枪（龙首光弹）贯穿全场
         ------------------------------------------------------------------ */
      U.dur = 2.6;
      add(0.02, function () {
        spawnRing(p.x, 112, A, 0.5, 5, true);
        spawnRing(p.x, 66, A2, 0.34, 3, true);
        for (var k = 0; k < 3; k++) spawnArc(p.x - 8, 92, p.facing, 70 + k * 20, -2.3 + k * 0.2, -1.0 + k * 0.2, k % 2 ? A2 : A, 5, 0.38, { vr: 210 });
        spawnSparkFan(p.x, 70, p.facing, A2, 7, 1.25);
        sfx('ultCharge');
      });
      add(0.28, function () {
        for (var k = 0; k < 4; k++) spawnArc(p.x - 8, 92, p.facing, 76 + k * 18, -2.3 + k * 0.18, -1.0 + k * 0.18, k % 2 ? A2 : A, 5, 0.36, { vr: 210 });
        spawnLine(p.x - p.facing * 20, 100, -p.facing, 120, 0.06, A, 7, 0.22);
        spawnPetal(p.x - p.facing * 20, 92, A2, 5, 220);
        sfx('whoosh', { f0: 260, f1: 1200, dur: 0.24, vol: 0.22 });
      });
      mover(0.55, 0.95, origX, ultClampX(origX + dir0 * 260));
      [0.62, 0.76, 0.90].forEach(function (t, i) {
        add(t, function () {
          var d = p.facing;
          var fromX = p.x - d * 90, len = 300 + i * 40;
          spawnGhostFromPlayer(p, 0.26);
          spawnLine(fromX, 100, d, len + 70, 0, A, 18, 0.28);
          spawnLine(fromX, 100, d, len + 30, 0, A2, 7, 0.24);
          spawnLine(fromX, 96, d, len * 0.8, 0.03, '#ffffff', 3, 0.2);
          spawnArc(p.x + d * 80, 100, d, 100 + i * 12, -0.35, 0.35, A, 16, 0.24, { vr: 260, sy: 0.72 });
          spawnArc(p.x + d * 40, 100, d, 150 + i * 10, -0.25, 0.25, A2, 8, 0.26, { vr: 220, sy: 0.7 });
          spawnSparkFan(p.x + d * 160, 100, d, A2, 8, 0.55);
          spawnPetal(p.x + d * 70, 100, A, 5, 320);
          for (var k = 0; k < 4; k++) spawnParticle({ kind: 'spark', x: p.x + d * rand(30, 230), y: rand(72, 122), vx: d * rand(100, 280), vy: rand(-80, 140), g: 400, drag: 1, size: rand(2, 4.2), life: rand(0.2, 0.42), color: k % 2 ? A : A2, add: true });
          setShake(6); sfx('slash', { vol: 0.5 });
          ultDamageBeam(Math.min(origX - d * 30, origX + d * 470), Math.max(origX - d * 30, origX + d * 470), 12, { knock: 90 + i * 50, dir: d });
        });
      });
      add(1.06, function () {
        spawnRing(p.x, 84, A, 0.32, 3, true);
        for (var k = 0; k < 4; k++) spawnArc(p.x + 20, 100, p.facing, 96 + k * 20, -2.2 + k * 0.18, -0.9 + k * 0.18, k % 2 ? A2 : A, 6, 0.3, { vr: 200 });
        spawnSparkFan(p.x - p.facing * 10, 100, -p.facing, A2, 6, 1.2);
        sfx('whoosh', { f0: 200, f1: 900, dur: 0.26, vol: 0.24 });
      });
      add(1.25, function () {
        var d = p.facing;
        var x0 = origX - d * 30, x1 = origX + d * 880;
        spawnGhostFromPlayer(p, 0.36);
        spawnLine(origX, 100, d, 880, 0, A, 34, 0.58);
        spawnLine(origX, 100, d, 820, 0, A2, 14, 0.5);
        spawnLine(origX, 100, d, 720, 0.01, '#ffffff', 7, 0.42);
        for (var k = 0; k < 4; k++) {
          var ax = origX + d * (120 + k * 140);
          spawnArc(ax, 100, d, 120 + k * 16, 0.36, -0.36, k % 2 ? A2 : A, 20 - k * 2, 0.44, { vr: 320, sy: 0.68 });
          spawnArc(ax, 100, d, 96 + k * 14, -0.22, 0.22, '#ffffff', 6, 0.38, { vr: 280, sy: 0.7 });
        }
        spawnArc(p.x, 100, d, 176, -2.5, -1.15, A2, 12, 0.4, { vr: 320 });
        spawnArc(p.x, 100, d, 176, 2.5, 1.15, A, 9, 0.36, { vr: 300 });
        spawnCrack(origX + d * 220, 5, 4, A2, 0.9);
        spawnCrack(origX + d * 480, 5, 4, A, 0.8);
        spawnPetal(origX + d * 260, 110, A, 12, 560);
        spawnPetal(origX + d * 430, 100, A2, 8, 460);
        spawnSparkFan(origX + d * 300, 100, d, A2, 10, 1.0);
        spawnSparkFan(origX + d * 620, 100, d, A, 8, 0.85);
        spawnRing(origX + d * 120, 230, A, 0.54, 8, true);
        spawnRing(origX + d * 500, 280, A2, 0.54, 6, true);
        spawnDust(origX + d * 200, 12);
        // 龙首光枪画在光束之上，避免被主光束盖住；从起枪点向前展开，保持在镜头内
        spawnDragonSprite(origX + d * 10, d, A, A2, 700);
        screenFlash('#fff2c8', 0.27, 0.34);
        setShake(22);
        sfx('ultBurst'); sfx('slash', { vol: 0.9 });
        ultDamageBeam(Math.min(x0, x1), Math.max(x0, x1), 19, { knock: 600, dir: d });
      });
      add(1.60, function () {
        var d = p.facing;
        for (var k = 0; k < 4; k++) {
          var lx = origX + d * (150 + k * 170);
          spawnArc(lx, 100, d, 80 + k * 12, 0.3, -0.3, k % 2 ? A2 : A, 10, 0.34, { vr: 260, sy: 0.72 });
          spawnPetal(lx, 86, k % 2 ? A : A2, 4, 300);
          spawnParticle({ kind: 'spark', x: lx, y: rand(8, 24), vx: rand(-40, 40), vy: rand(140, 360), g: 500, drag: 1.2, size: rand(2, 4.4), life: rand(0.3, 0.5), color: '#ffcf8a', add: true });
        }
        spawnPetal(p.x, 78, A2, 10, 300);
      });
      add(1.95, function () {
        var d = p.facing;
        for (var k = 0; k < 6; k++) spawnPetal(origX + d * rand(100, 720), rand(70, 130), k % 2 ? A : A2, 1, rand(160, 380));
        spawnInkPuff(origX + d * 360, 70, 'rgba(255,150,90,.2)', 5, 9, 140);
      });
      add(2.3, function () { spawnPetal(p.x, 80, A2, 7, 230); });
    } else if (hero === 'bailu') {
      /* ------------------------------------------------------------------
         白露 · 落星箭雨
         后跃引弓 → 星图展开 → 五颗落星 → 巨大星陨
         ------------------------------------------------------------------ */
      U.dur = 2.6;
      add(0.02, function () {
        spawnRing(p.x, 94, A, 0.46, 5, true);
        spawnPetal(p.x, 80, A, 7, 220);
        for (var k = 0; k < 5; k++) spawnParticle({ kind: 'spark', x: p.x + rand(-24, 24), y: rand(80, 130), vx: rand(-40, 40), vy: rand(80, 220), g: -120, drag: 1, size: rand(2, 4), life: rand(0.4, 0.8), color: k % 2 ? A : A2, add: true });
        sfx('ultCharge');
      });
      mover(0.10, 0.42, origX, ultClampX(origX - dir0 * 70));
      add(0.34, function () {
        spawnRing(origX, 112, A2, 0.4, 5, true);
        spawnDust(origX, 8);
        sfx('whoosh', { f0: 600, f1: 1400, dur: 0.2, vol: 0.2 });
      });
      add(0.48, function () {
        spawnStarSigil(origX + dir0 * 60, 268, A, A2, 168, 1.9);
        for (var k = 0; k < 12; k++) spawnParticle({ kind: 'spark', x: origX + rand(-260, 260), y: rand(220, 430), vx: rand(-40, 40), vy: rand(-150, -40), g: -70, drag: 1, size: rand(2, 4.6), life: rand(0.6, 1.1), color: k % 2 ? A : A2, add: true });
        sfx('ink', { vol: 0.4 });
      });
      add(0.62, function () {
        var d = p.facing;
        spawnArc(p.x, 112, d, 66, -2.4, -1.1, A2, 5, 0.3, { vr: 160 });
        spawnSparkFan(p.x, 112, d, A, 7, 0.8);
        spawnRing(p.x, 58, A2, 0.25, 2.4, true);
      });
      [0.86, 1.01, 1.16, 1.31, 1.46].forEach(function (t, i) {
        add(t, function () {
          var tg = ultPick(i, origX);
          var tx = ultClampX(tg ? tg.x : origX + p.facing * (150 + i * 100));
          var radius = tg ? Math.max(130, tg.halfW * 0.7 + 94) : 130;
          ultStarImpact(tx, 7, radius, false);
          for (var k = 0; k < 4; k++) spawnParticle({ kind: 'spark', x: tx + rand(-70, 70), y: rand(20, 120), vx: rand(-80, 80), vy: rand(120, 320), g: 500, drag: 1.2, size: rand(2, 4.4), life: rand(0.2, 0.45), color: k % 2 ? A : A2, add: true });
        });
      });
      add(1.72, function () {
        var tg = ultPick(0, origX);
        var tx = ultClampX(tg ? tg.x : origX + p.facing * 340);
        ultStarImpact(tx, 15, 250, true);
        spawnPetal(tx, 100, A, 12, 480);
        spawnStarSigil(tx, 310, A, A2, 112, 1.15);
        spawnRing(tx, 340, A, 0.6, 9, true);
        for (var k = 0; k < 4; k++) spawnParticle({ kind: 'starfall', x: tx + rand(-160, 160), y: rand(280, 520), vx: rand(-50, 50), vy: -rand(900, 1600), g: 0, drag: 0, size: rand(14, 30), life: rand(0.4, 0.7), color: k % 3 === 0 ? A2 : A, add: true });
      });
      add(2.02, function () {
        var tg = ultPick(0, origX);
        var tx = ultClampX(tg ? tg.x : origX + p.facing * 340);
        for (var k = 0; k < 8; k++) spawnParticle({ kind: 'spark', x: tx + rand(-210, 210), y: rand(20, 170), vx: rand(-110, 110), vy: rand(80, 360), g: 420, drag: 1.1, size: rand(2, 4.8), life: rand(0.35, 0.7), color: k % 2 ? A : A2, add: true });
        spawnPetal(tx, 96, A2, 8, 340);
        spawnDust(tx, 9);
      });
      add(2.32, function () { spawnPetal(p.x, 90, A2, 8, 240); });
    } else if (hero === 'yeya') {
      /* ------------------------------------------------------------------
         夜鸦 · 影袭
         墨影蓄势 → 五次瞬闪乱切 → 终末十字影袭 + 墨月
         ------------------------------------------------------------------ */
      U.dur = 2.5;
      add(0.02, function () {
        screenFlash('#12071f', 0.28, 0.34);
        spawnInkPuff(p.x, 70, rgba(A, 0.36), 9, 10, 190);
        spawnRing(p.x, 86, A2, 0.46, 5, true);
        spawnPetal(p.x, 80, A, 9, 240);
        sfx('ultCharge');
      });
      add(0.26, function () {
        for (var k = 0; k < 4; k++) spawnArc(p.x, 94, k % 2 ? -1 : 1, 68 + k * 18, -2.3 + k * 0.2, -1.1 + k * 0.2, k % 2 ? A2 : A, 5, 0.34, { vr: 200 });
        spawnInkPuff(p.x, 68, rgba(A, 0.28), 4, 8, 120);
      });
      [0.74, 0.89, 1.04, 1.19, 1.34].forEach(function (t, i) {
        add(t, function () {
          doUltBlinkStrike(p, i, 7, { main: A, alt: A2, r: 128, petals: 6, sparks: 6, ink: rgba(A, 0.42), flash: 0.06, shake: 4.8, sound: 'slash', vol: 0.45, originX: origX });
        });
      });
      add(1.48, function () {
        spawnGhostFromPlayer(p, 0.32);
        for (var k = 0; k < 3; k++) spawnArc(p.x, 100, p.facing, 112, -2.4, -1.2, A2, 8, 0.3, { vr: 220 });
        spawnRing(p.x, 72, A, 0.3, 3, true);
        spawnInkPuff(p.x, 74, rgba(A, 0.32), 7, 9, 160);
        setShake(3.5);
        sfx('whoosh', { f0: 180, f1: 700, dur: 0.28, vol: 0.22 });
      });
      add(1.66, function () {
        var d = p.facing, fx = p.x, fy = 100;
        spawnGhostFromPlayer(p, 0.36);
        spawnInkMoon(fx, A, A2, 152, 212);
        for (var k = 0; k < 6; k++) {
          var sdir = d * (k % 2 ? -1 : 1);
          spawnArc(fx, fy, sdir, 194 + k * 16, k % 2 ? 1.45 : -1.55, k % 2 ? -1.35 : 0.72, k % 2 ? A2 : A, 23 - k * 2.6, 0.44, { vr: 480, sy: 0.8 });
        }
        spawnArc(fx, fy + 4, d, 266, -1.9, 0.9, '#ffffff', 8, 0.36, { vr: 430, sy: 0.72 });
        spawnLine(fx, fy, d, 430, -0.32, A2, 13, 0.32);
        spawnLine(fx, fy, d, 400, 0.28, '#ffffff', 5, 0.28);
        spawnLine(fx, fy, d, 360, 0.0, A, 9, 0.3);
        spawnInkPuff(fx, 70, rgba(A, 0.48), 16, 14, 260);
        spawnPetal(fx, fy, A, 16, 620);
        spawnPetal(fx, 90, A2, 8, 460);
        spawnRing(p.x, 336, A2, 0.56, 8, true);
        spawnDust(p.x, 10);
        spawnSparkFan(fx + d * 80, fy, d, A2, 10, 1.38);
        screenFlash('#b88cff', 0.16, 0.28);
        screenFlash('#12071f', 0.28, 0.3);
        setShake(20);
        sfx('ultBurst'); sfx('slash', { vol: 0.9 });
        ultDamageArea(fx, 400, 21, { knock: 600, dir: d });
      });
      add(1.94, function () {
        var d = p.facing, fx = p.x;
        spawnInkMoon(fx + d * 120, A, A2, 84, 220);
        for (var k = 0; k < 3; k++) spawnArc(fx, 100, d, 160 + k * 20, -2.2 + k * 0.2, -0.8 + k * 0.2, k % 2 ? A2 : A, 8, 0.32, { vr: 300, sy: 0.76 });
        for (var j = 0; j < 7; j++) spawnPetal(fx + d * rand(-40, 260), rand(70, 160), j % 2 ? A : A2, 1, rand(160, 360));
        spawnInkPuff(fx + d * 80, 70, rgba(A, 0.3), 7, 9, 160);
      });
      add(2.2, function () { spawnPetal(p.x, 84, A2, 8, 250); });
    }
    U.steps.sort(function (a, b) { return a.at - b.at; });
  }

  function updateUltSequence(dt) {
    if (!ultSeq || !player) return;
    var p = player, seq = ultSeq;
    seq.t += dt;
    // 连续位移（突进 / 后跃）
    for (var m = 0; m < seq.movers.length; m++) {
      var mv = seq.movers[m];
      if (seq.t >= mv.t0) {
        var u = clamp((seq.t - mv.t0) / Math.max(0.01, mv.t1 - mv.t0), 0, 1);
        u = 1 - Math.pow(1 - u, 3);
        p.x = mv.x0 + (mv.x1 - mv.x0) * u;
        clampPlayerX();
      }
    }
    for (var i = 0; i < seq.steps.length; i++) {
      var st = seq.steps[i];
      if (!st.done && seq.t >= st.at) {
        st.done = true;
        try { st.fn(); } catch (err) { /* 单步特效异常不阻断后续演出 */ }
      }
    }
    p.ultT = seq.t;
    p.ultTrack = seq.track;
    p.stateT = seq.t;
    p.stateDur = seq.dur;
    p.invuln = Math.max(p.invuln, 0.25);
    if (seq.t >= seq.dur) finishUltSequence();
  }
  function finishUltSequence() {
    if (!ultSeq) return;
    ultSeq = null;
    var p = player;
    if (p) {
      p.ultTrack = null;
      p.ultT = 0;
      p.state = 'idle'; p.stateT = 0; p.stateDur = 0.2;
      p.hitDone = false; p.attackHits = null; p.attackBuffer = 0; p.comboIndex = 0; p.comboGrace = 0.2;
      p.invuln = Math.max(p.invuln, 0.5);
    }
    if (boss && !boss.dead && boss.pendingPhase) {
      boss.pendingPhase = false;
      checkBossPhase(boss);
    }
  }
  function cleanupUltimate() {
    ultSeq = null;
    if (player) {
      player.ultTrack = null; player.ultT = 0;
      if (player.state === 'ult') { player.state = 'idle'; player.stateT = 0; player.stateDur = 0.2; player.invuln = Math.max(player.invuln, 0.4); }
    }
  }

  function updateAttack(dt) {
    var p = player, atk = p.cfg.attacks[p.attackIndex];
    if (!atk) { toFreeState(); return; }
    p.stateT += dt;
    // 攻击自带位移（突进 / 后撤）
    if (atk.advance) {
      var startsAt = atk.advStart != null ? atk.advStart : 0;
      var endsAt = atk.advEnd != null ? atk.advEnd : Math.max(startsAt + 0.04, (p.attackHits && p.attackHits[0] ? p.attackHits[0].at : atk.dur * 0.4));
      var pr = clamp((p.stateT - startsAt) / Math.max(0.01, endsAt - startsAt), 0, 1);
      var easeP = atk.advEase === 'linear' ? pr : atk.advEase === 'in' ? pr * pr : (1 - Math.pow(1 - pr, 3));
      p.x = p.attackStartX + p.facing * atk.advance * easeP;
      clampPlayerX();
    }
    var hits = p.attackHits || [];
    var hitGhost = false;
    while (p.hitCursor < hits.length && p.stateT >= hits[p.hitCursor].at) {
      resolveHit(p, atk, hits[p.hitCursor], p.hitCursor, p.attackIndex);
      p.hitCursor++;
      hitGhost = true;
    }
    if (hitGhost) spawnGhostFromPlayer(p, 0.17);
    if (hitGhost && p.hitCursor === 1 && p.id === 'panyan' && p.attackIsFinisher) {
      // 崩山·陨星：终结式先震起一圈碎石，让连段收尾也有重量
      spawnRocks(p.x + p.facing * 112, 5, 440, ['#33241a', '#4c3320', '#ffb24a', '#ffe1a0'], 72);
      spawnRockPillars(p.x + p.facing * 124, 1, 44, 76, p.facing);
    }
    p.hitDone = p.hitCursor >= hits.length;
    var lastIdx = lastAttackIndex(p.cfg);
    if (p.stateT >= p.chainAt && p.hitDone && p.attackIndex < lastIdx && p.attackBuffer > 0) {
      startAttack(p.attackIndex + 1);
      return;
    }
    if (p.stateT >= p.stateDur) {
      if (p.attackIndex >= lastIdx) {
        p.comboIndex = 0;
        p.comboGrace = 0;
        if (p.attackBuffer > 0) {
          startAttack(0);
          return;
        }
      } else {
        p.comboIndex = p.attackIndex + 1;
        p.comboGrace = 0.34;
        if (p.attackBuffer > 0) {
          startAttack(p.comboIndex);
          return;
        }
      }
      toFreeState();
    }
  }
  /* ---------------- 攻击特效事件解释器 ---------------- */
  function spawnGhostFromPlayer(p, life) {
    if (!p) return;
    life = life || 0.22;
    ghosts.push({
      x: p.x, y: p.y, facing: p.facing, cfg: p.cfg, state: p.state, stateT: p.stateT,
      stateDur: p.stateDur, attackIndex: p.attackIndex, hitAt: p.hitAt,
      ultStage: p.ultStage, ultT: p.ultT, ultTrack: p.ultTrack, ultGlow: p.ultGlow,
      life: life, max: life, animT: game.t
    });
    if (ghosts.length > 6) ghosts.shift();
  }
  function updateGhosts(dt) {
    for (var i = ghosts.length - 1; i >= 0; i--) {
      ghosts[i].life -= dt;
      if (ghosts[i].life <= 0) ghosts.splice(i, 1);
    }
  }
  function executeCustomFx(s, p, item) {
    // 预留：由各英雄的专属终结技扩展
    switch (s.name) {
      case 'qinglanFinisherTouch':
        break;
      default:
        break;
    }
  }
  function execFxEvent(item, p) {
    var e = item.e, cfg = p.cfg;
    if (!e || !cfg) return;
    var facing = p.facing;
    var x, y, dir, col;
    function X(ox) { return p.x + facing * (ox || 0); }
    function Y(oy) { return p.y + (oy == null ? 100 : oy); }
    function C(tok) { return resolveMoveColor(tok || 'A', cfg); }
    switch (e.type) {
      case 'arcs':
        for (var i = 0; i < e.list.length; i++) {
          var s = e.list[i];
          var sdir = facing * (s.dir === -1 ? -1 : 1);
          spawnArc(X(s.ox || 0), Y(s.oy), sdir, s.r || 100, s.a0 || 0, s.a1 == null ? 1 : s.a1, C(s.color), s.w || 12, s.life || 0.22, {
            vr: s.vr || 180, rot: s.rot || 0, spin: s.spin || 0, sy: s.sy == null ? 0.85 : s.sy
          });
        }
        break;
      case 'lines':
        for (var j = 0; j < e.list.length; j++) {
          var ln = e.list[j];
          spawnLine(X(ln.ox || 0), Y(ln.oy), facing * (ln.dir === -1 ? -1 : 1), ln.len || 120, ln.angle || 0, C(ln.color), ln.w || 6, ln.life || 0.18, { vr: ln.vr || 0 });
        }
        break;
      case 'impact':
        spawnImpact(X(e.ox || 0), Y(e.oy), C(e.color), e.size || 50);
        break;
      case 'burst':
        spawnBurst(X(e.ox || 0), Y(e.oy), C(e.color), e.count || 8, e.power || 1, { up: !!e.up });
        break;
      case 'sparkFan':
        spawnSparkFan(X(e.ox || 0), Y(e.oy), facing * (e.dir === -1 ? -1 : 1), C(e.color), e.count || 5, e.spread || 0.8);
        break;
      case 'petal':
        spawnPetal(X(e.ox || 0), Y(e.oy), C(e.color), e.count || 5, e.power || 200);
        break;
      case 'ring':
        spawnRing(X(e.ox || 0), e.radius || 80, C(e.color), e.life || 0.35, e.width || 4, e.ground !== false);
        break;
      case 'crack':
        spawnCrack(X(e.ox || 0), e.count || 6, e.width || 4, C(e.color), e.life || 0.55);
        break;
      case 'dust':
        spawnDust(X(e.ox || 0), e.count || 6);
        break;
      case 'ink':
        spawnInkPuff(X(e.ox || 0), Y(e.oy == null ? 70 : e.oy), e.color ? (e.color.charAt(0) === '#' ? rgba(e.color, e.alpha == null ? 0.4 : e.alpha) : e.color) : rgba(cfg.accent, 0.4), e.count || 8, e.size || 8, e.power || 130);
        break;
      case 'ghost':
        spawnGhostFromPlayer(p, e.life);
        break;
      case 'flash':
        screenFlash(C(e.color), e.alpha == null ? 0.2 : e.alpha, e.dur || 0.3);
        break;
      case 'shake':
        setShake(e.value || 5);
        break;
      case 'sfx':
        sfx(e.name, e.opt || {});
        break;
      case 'custom':
        executeCustomFx(e, p, item);
        break;
      default:
        break;
    }
  }
  function updateFxQueue(dt) {
    for (var i = fxQueue.length - 1; i >= 0; i--) {
      var it = fxQueue[i];
      it.t -= dt;
      if (it.t <= 0) {
        fxQueue.splice(i, 1);
        if (player) execFxEvent(it, player);
      }
    }
  }
  function updatePlayer(dt) {
    var p = player;
    if (!p) return;
    var cfg = p.cfg;
    p.invuln = Math.max(0, p.invuln - dt);
    p.skillCD = Math.max(0, p.skillCD - dt);
    p.dodgeCD = Math.max(0, p.dodgeCD - dt);
    switchCD = Math.max(0, switchCD - dt);
    p.flash = Math.max(0, p.flash - dt);
    if (p.comboGrace > 0) { p.comboGrace -= dt; if (p.comboGrace <= 0 && p.state !== 'attack') p.comboIndex = 0; }
    p.attackBuffer = Math.max(0, p.attackBuffer - dt);

    var ia = pressed.attack, ij = pressed.jump, isk = pressed.skill, idg = pressed.dodge, iu = pressed.ult;
    pressed.attack = pressed.jump = pressed.skill = pressed.dodge = pressed.ult = false;
    var blocked = !!cine || winT > 0 || pendingOver > 0 || mode !== 'playing';
    if (blocked) { ia = ij = isk = idg = iu = false; }
    var ha = held.attack && !blocked;
    if (ia) p.attackBuffer = 0.18;
    if (ha) p.attackBuffer = Math.max(p.attackBuffer, 0.07);

    if (p.state === 'dead') {
      p.stateT += dt;
      p.vx *= Math.exp(-5 * dt);
      p.x += p.vx * dt;
      clampPlayerX();
      return;
    }
    var canDodge = p.state === 'idle' || p.state === 'run' || p.state === 'jump' || p.state === 'air' || p.state === 'attack';
    var canSkill = p.state === 'idle' || p.state === 'run' || p.state === 'jump' || p.state === 'air' || (p.state === 'attack' && p.hitDone);
    // 奥义为最高优先级：只要能量足够且未在奥义中，可在普攻任意阶段、技能、闪避与受击硬直中立即取消并起手
    var canUlt = p.state !== 'ult';
    if (iu && p.energy >= (cfg.ult.cost || 100) && canUlt) { startUlt(); return; }
    if (idg && canDodge && p.dodgeCD <= 0) { startDodge(); return; }

    if (p.state === 'ult') {
      if (ultSeq) return;
      p.stateT += dt;
      if (p.stateT >= p.stateDur) toFreeState();
      return;
    }
    if (p.state === 'hurt') {
      p.stateT += dt;
      p.vx *= Math.exp(-7 * dt);
      p.x += p.vx * dt;
      clampPlayerX();
      if (p.stateT >= p.stateDur) toFreeState();
      return;
    }
    if (p.state === 'dodge') { updateDodge(dt); return; }
    if (isk && canSkill && p.skillCD <= 0) { startSkill(); return; }
    if (p.state === 'skill') { updateSkill(dt); return; }
    if (p.state === 'attack') { updateAttack(dt); return; }

    // 自由状态：移动 / 跳跃 / 普攻
    if (!p.grounded && p.y > 0) {
      // 空中允许一点水平控制
    }
    if (ij) {
      if (p.grounded) startJump(false);
      else if (p.airJumps > 0) startJump(true);
    }
    var dir = (held.left ? -1 : 0) + (held.right ? 1 : 0);
    var spd = 300 * cfg.speed;
    if (dir !== 0) {
      p.facing = dir;
      p.vx += (dir * spd - p.vx) * Math.min(1, dt * 16);
    } else {
      p.vx *= Math.exp(-14 * dt);
      if (Math.abs(p.vx) < 6) p.vx = 0;
    }
    if (p.attackBuffer > 0 && p.grounded) {
      var next = p.comboIndex; if (next > lastAttackIndex(cfg)) next = 0;
      startAttack(next);
      return;
    }
    p.x += p.vx * dt;
    if (!p.grounded) {
      p.vy -= GRAV * dt;
      var fallSpeed = p.vy;
      p.y += p.vy * dt;
      if (p.y <= 0) {
        p.y = 0; p.vy = 0; p.grounded = true; p.airJumps = 1;
        if (fallSpeed < -420) { sfx('land'); spawnDust(p.x, 6); }
      }
    }
    clampPlayerX();
    if (!p.grounded) p.state = p.vy > 0 ? 'jump' : 'air';
    else p.state = (Math.abs(p.vx) > 28 || dir !== 0) ? 'run' : 'idle';
  }

  /* ======================================================================
     第二部分 B：伤害、敌人数据、弹幕与拾取
     ====================================================================== */
  function clampEnemyX(e, x) {
    var l = arena ? arena.left + 22 : 30;
    var r = arena ? arena.right - 22 : levelLength() - 30;
    return clamp(x, l, r);
  }
  function addsAlive() {
    var n = 0;
    for (var i = 0; i < enemies.length; i++) if (enemies[i] && enemies[i].bossAdd && !enemies[i].dead) n++;
    return n;
  }
  function spawnSummonBeam(e) {
    if (!e) return;
    var A = enemyAccent(e);
    var A2 = (e.cfg && e.cfg.accent2) || '#e8fbff';
    var mini = e.kind === 'mini' || !!e.mini;
    var thick = clamp((e.h || 80) * (mini ? 0.46 : 0.6) + (e.elite ? 22 : 0), 22, 118);
    spawnParticle({
      kind: 'summon', x: e.x, y: 0, size: thick, h: 760,
      color: A, color2: A2, life: (e.spawnT || 0.42) + 0.06, add: true
    });
  }
  function spawnEnemy(type, x, opt) {
    opt = opt || {};
    var cfg = ENEMY[type];
    if (!cfg) return null;
    var elite = !!opt.elite;
    var variant = opt.variant || null;
    if (variant && !(STG.VARIANTS[type] && STG.VARIANTS[type][variant])) variant = null;
    var hp = opt.hp != null ? opt.hp : (elite ? cfg.eliteHp : cfg.hp);
    var dmg = opt.dmg != null ? opt.dmg : (elite ? cfg.eliteDmg : cfg.dmg);
    var vname = variant && STG.VARIANTS[type] && STG.VARIANTS[type][variant] ? STG.VARIANTS[type][variant].name : null;
    var name = opt.name || (elite ? (vname || cfg.eliteName || cfg.name) : (vname || cfg.name));
    var facing = player && x > player.x ? -1 : 1;
    var beamT = opt.spawnT != null ? opt.spawnT : ((cfg.mini || opt.mini) ? 0.28 : 0.56);
    var e = {
      uid: uidSeq++, kind: type, ai: cfg.ai, cfg: cfg, elite: elite, variant: variant, name: name,
      mini: !!(cfg.mini || opt.mini), bossAdd: !!opt.bossAdd, noDrop: !!opt.noDrop,
      x: x, y: 0, vx: 0, vy: 0, facing: facing, halfW: cfg.halfW, h: cfg.h,
      hp: hp, maxHp: hp, dmg: dmg, speed: cfg.speed, weight: cfg.weight || 1,
      cd: opt.cd != null ? opt.cd : rand(0.45, 1.05), state: beamT === 0 ? 'chase' : 'spawn',
      stateT: 0, stateDur: 0.35, spawnT: beamT, spawnMax: beamT,
      animT: 0, seed: rand(0, 20), flash: 0, dead: false, deathT: 0,
      guardBroken: 0, fuse: 0, kvx: 0, vanishing: false, teleCd: rand(0.8, 1.8), dirToPlayer: facing,
      hopVx: 0, lungeVx: 0, dashVx: 0, dashDir: facing, didSecond: false, hitDone: false, hit1: false, hit2: false,
      hit3: false, teleX: x, secondSlam: false, onGround: true
    };
    if (type === 'guard') { e.guardPoise = 0; e.guardPoiseMax = elite ? 55 : 36; }
    var ix = clamp(e.x, arena ? arena.left + 26 : 40, arena ? arena.right - 26 : levelLength() - 40);
    e.x = ix;
    enemies.push(e);
    if (beamT > 0.02) spawnSummonBeam(e);
    return e;
  }
  function spawnPickup(x, y) {
    pickups.push({ x: x, y: y == null ? 34 : y, vy: rand(70, 140), life: 16, phase: rand(0, TAU), got: false });
  }
  function spawnResidualBurst(x) {
    var offs = [-74, 76];
    for (var i = 0; i < offs.length; i++) {
      hazards.push({ x: clamp(x + offs[i], arena ? arena.left + 30 : 20, arena ? arena.right - 30 : levelLength() - 20), radius: 74, t: 0, delay: 0.36 + i * 0.22, dmg: 12, color: '#ff8a2a', done: false, dodgeByJump: true, kind: 'blast' });
    }
  }
  function killEnemy(e, opts) {
    if (!e || e.dead) return;
    opts = opts || {};
    e.dead = true; e.deathT = 0; e.hp = 0; e.state = 'dead'; e.hitDone = true;
    kills++;
    var col = enemyAccent(e);
    var cy = e.y + Math.min(e.h, 160) * 0.55;
    spawnBurst(e.x, cy, col, e.elite ? 18 : 11, e.elite ? 1.4 : 1.05);
    spawnInkPuff(e.x, cy, rgba(col, 0.4), e.elite ? 11 : 6, e.elite ? 11 : 8, e.elite ? 180 : 130);
    spawnDust(e.x, e.elite ? 8 : 4);
    if (!opts.silent) sfx('death', {});
    setShake(e.elite ? 9 : 4.5);
    if (e.kind === 'slime' && e.elite && !opts.noSplit) {
      spawnEnemy('mini', e.x - 28, { bossAdd: e.bossAdd, noDrop: true, spawnT: 0.25 });
      spawnEnemy('mini', e.x + 30, { bossAdd: e.bossAdd, noDrop: true, spawnT: 0.25 });
      addPopup(e.x, cy + 40, '分裂', '#c8ff8a', 20, 'info');
    }
    if (e.kind === 'bomber' && e.elite && opts.exploded) spawnResidualBurst(e.x);
    if (!opts.noDrop && !e.noDrop && (e.elite || Math.random() < 0.065)) spawnPickup(e.x, e.y + 34);
  }
  function breakGuard(e, label) {
    e.guardPoise = 0;
    e.guardBroken = e.elite ? 1.8 : 1.95;
    e.state = 'stun'; e.stateT = 0; e.stateDur = e.guardBroken;
    e.cd = Math.max(e.cd, 1.25);
    addPopup(e.x, e.y + e.h + 42, label || '破防', '#ffd978', 27, 'crit');
    spawnBurst(e.x + e.facing * 22, e.y + e.h * 0.55, '#ffe6a6', 15, 1.28);
    spawnRing(e.x, 96, '#ffd978', 0.38, 4, true);
    spawnArc(e.x + e.facing * 20, e.y + e.h * 0.52, e.facing, 64, -1.2, 1.0, '#ffe6a6', 10, 0.22, { vr: 200 });
    spawnInkPuff(e.x + e.facing * 20, e.y + e.h * 0.5, 'rgba(255,225,160,.32)', 6, 8, 140);
    setShake(7); addHitstop(0.05);
    sfx('shield');
  }
  function damageEnemy(e, baseDmg, opts) {
    opts = opts || {};
    if (!e || e.dead || e.vanishing) return 0;
    var dmg = baseDmg;
    if (opts.crit) dmg *= (opts.critMul || 1.6);
    dmg = Math.max(1, Math.round(dmg));
    // 盾卫格挡：轻击会累积盾势，盾势耗尽即破防；重击 / 终结式 / 技能 / 奥义仍可直接破防
    if (e.kind === 'guard' && !(e.guardBroken > 0)) {
      var srcX = opts.srcX != null ? opts.srcX : player.x;
      var fromFront = (srcX - e.x) * e.facing > 0;
      if (fromFront) {
        if (opts.heavy) {
          breakGuard(e, '破防');
        } else {
          var maxP = e.guardPoiseMax || (e.elite ? 55 : 36);
          e.guardPoise = (e.guardPoise || 0) + Math.max(10, Math.round((baseDmg != null ? baseDmg : dmg) * 1.05) + 6);
          e.flash = Math.max(e.flash, 0.04);
          if (e.guardPoise >= maxP) {
            breakGuard(e, '盾裂 · 破防');
          } else {
            addPopup(e.x, e.y + e.h + 26, '格挡', '#9fe8ff', 20, 'info');
            spawnSparkFan(e.x + e.facing * 26, e.y + e.h * 0.55, e.facing, '#bffcff', 6, 0.8);
            spawnArc(e.x + e.facing * 24, e.y + e.h * 0.55, e.facing, 46, -1.0, 0.9, '#9fe8ff', 9, 0.2, { vr: 150 });
            spawnParticle({ kind: 'spark', x: e.x + e.facing * 26, y: e.y + e.h * 0.58, vx: -e.facing * rand(80, 160), vy: rand(80, 170), g: 500, drag: 1, size: 3.6, life: 0.25, color: '#d6fbff', add: true });
            spawnRing(e.x + e.facing * 20, 40, '#9fe8ff', 0.22, 2.4, false);
            sfx('hit', { block: true, power: 0.4 });
            addHitstop(0.018); setShake(2.2);
            return 0;
          }
        }
      }
    }
    e.hp -= dmg;
    e.flash = 0.11;
    e.kvx = (e.kvx || 0) + (opts.dir || 1) * (opts.knock || 150) / Math.max(0.4, e.weight || 1);
    if (!opts.noCombo) {
      comboCount++; comboTimer = 2.4;
      if (comboCount > maxCombo) maxCombo = comboCount;
    }
    if (!opts.noEnergy && player) player.energy = Math.min(100, player.energy + (opts.crit ? 5 : 4));
    addHitstop(opts.hitstop != null ? opts.hitstop : 0.028);
    setShake(opts.shake != null ? opts.shake : 4);
    var cy = e.y + Math.min(e.h, 170) * 0.58;
    spawnBurst(e.x, cy, enemyAccent(e), opts.crit ? 8 : 5, opts.crit ? 1.02 : 0.7);
    addPopup(e.x + rand(-10, 10), e.y + e.h + 22, dmg, opts.crit ? '#ffe27a' : '#fff4e0', opts.crit ? 34 : 26, opts.crit ? 'crit' : 'hit');
    sfx('hit', { power: clamp(dmg / 24, 0.5, 1.7), crit: !!opts.crit, finish: !!opts.heavy, material: materialOf(e), weapon: opts.weapon });
    if (e.hp <= 0) killEnemy(e, opts);
    return dmg;
  }
  function damageBoss(b, baseDmg, opts) {
    opts = opts || {};
    if (!b || b.dead || b.state === 'intro' || b.state === 'phase' || b.invuln || b.hidden) return 0;
    var dmg = baseDmg;
    if (opts.crit) dmg *= (opts.critMul || 1.6);
    dmg = Math.max(1, Math.round(dmg));
    b.hp = Math.max(0, b.hp - dmg);
    b.flash = 0.11;
    if (!opts.noCombo) {
      comboCount++; comboTimer = 2.4;
      if (comboCount > maxCombo) maxCombo = comboCount;
    }
    if (!opts.noEnergy && player) player.energy = Math.min(100, player.energy + (opts.crit ? 5 : 4));
    addHitstop(opts.hitstop != null ? opts.hitstop : 0.03);
    setShake(opts.shake != null ? opts.shake : 5);
    var cy = b.y + 165;
    spawnBurst(b.x + (opts.srcX != null ? Math.sign(opts.srcX - b.x) * 60 : 0), cy, opts.crit ? '#ffe27a' : '#ffd0a0', opts.crit ? 11 : 7, opts.crit ? 1.15 : 0.88);
    spawnSparkFan(b.x, cy, opts.dir || 1, '#ffc27a', 4, 1.0);
    addPopup(b.x + rand(-20, 20), 250 + rand(-10, 10), dmg, opts.crit ? '#ffe27a' : '#fff4e0', opts.crit ? 40 : 30, opts.crit ? 'crit' : 'hit');
    sfx('hit', { power: clamp(dmg / 30, 0.6, 1.9), crit: !!opts.crit, finish: !!opts.heavy, material: 'metal', weapon: opts.weapon });
    if (b.hp <= 0) { killBoss(b); return dmg; }
    checkBossPhase(b);
    return dmg;
  }
  function checkBossPhase(b) {
    if (!b || b.dead || b.state === 'phase') return;
    if (ultSeq) { b.pendingPhase = true; return; }
    if (b.kind === 'colossus') {
      if (b.phase === 1 && b.hp <= b.phase2Hp) triggerBossPhase(b, 2);
    } else if (b.kind === 'nightmare') {
      if (b.phase === 1 && b.hp <= b.phase2Hp) triggerBossPhase(b, 2);
      else if (b.phase === 2 && !b.enraged && b.hp <= b.enrageHp) triggerEnrage(b);
    }
  }
  function triggerBossPhase(b, phase) {
    if (b.state === 'phase' || b.dead) return;
    b.phase = phase;
    b.state = 'phase'; b.stateT = 0; b.stateDur = 1.45;
    b.invuln = true; b.action = null; b.stage = 0; b.flags = {};
    b.hidden = false; b.vanishing = false;
    b.cd = 0.8;
    eprojs.length = 0; hazards.length = 0;
    screenFlash(b.kind === 'colossus' ? '#ffd8a8' : '#c9a4ff', 0.42, 0.55);
    setShake(16);
    sfx('phase'); if (STG.audio) STG.audio.setIntensity(1);
    var cx = b.x, cy = 160;
    spawnRing(b.x, 360, b.kind === 'colossus' ? '#ff9a3c' : '#b273ff', 0.62, 10, true);
    spawnRing(b.x, 240, '#ffffff', 0.5, 5, true);
    spawnBurst(cx, cy, b.kind === 'colossus' ? '#ffb23c' : '#c58cff', 28, 1.8);
    spawnInkPuff(cx, 120, b.kind === 'colossus' ? 'rgba(255,130,50,.4)' : 'rgba(120,70,200,.5)', 16, 15, 260);
    if (b.kind === 'colossus') {
      showBanner('PHASE 2', '核心过载', '熔炉之心 · 全面解放', 'phase', 1350);
      if (STG.audio) STG.audio.sfx('bossRoar', {});
      b.phaseAddsPending = true;
    } else {
      showBanner('PHASE 2', '无面之潮', '墨雨落下 · 王座开始崩解', 'phase', 1350);
      if (STG.audio) STG.audio.sfx('bossRoar', {});
      b.darkT = 0;
    }
    cine = {
      t: 0, dur: 1.25, type: 'phase',
      onEnd: function () {
        if (!boss || boss !== b || b.dead) return;
        b.invuln = false; b.state = 'idle'; b.stateT = 0; b.action = null; b.cd = 0.7;
        if (b.phaseAddsPending) { b.phaseAddsPending = false; summonBossAdds(b, 'bomber', 2); }
      }
    };
  }
  function triggerEnrage(b) {
    if (b.enraged || b.dead) return;
    b.enraged = true;
    showBanner('ENRAGE', '狂暴', '攻速提升 · 无面之王最后的疯狂', 'enrage', 1100);
    screenFlash('#ff3355', 0.36, 0.45);
    setShake(14); addHitstop(0.06);
    sfx('phase');
    spawnRing(b.x, 340, '#ff3b57', 0.55, 9, true);
    spawnRing(b.x, 250, '#ffffff', 0.4, 4, true);
    spawnBurst(b.x, 160, '#ff6b7f', 30, 1.8);
    spawnArc(b.x, 150, 1, 190, 0, TAU, '#ff3b57', 10, 0.36, { vr: 260 });
    spawnArc(b.x, 150, -1, 155, 0, TAU, '#b273ff', 8, 0.34, { vr: 200 });
    spawnPetal(b.x, 150, '#ff3b57', 14, 320);
    b.cd = Math.min(b.cd, 0.35);
  }
  function summonBossAdds(b, type, count) {
    if (!arena) return;
    var made = 0;
    for (var i = 0; i < count; i++) {
      var x = i % 2 === 0 ? clamp(arena.center - 250, arena.left + 70, arena.right - 70) : clamp(arena.center + 250, arena.left + 70, arena.right - 70);
      var opt = { bossAdd: true, cd: rand(0.7, 1.3), spawnT: 0.4 };
      if (type === 'wolf') { opt.variant = 'void'; opt.name = '墨影'; opt.hp = 22; opt.dmg = 8; }
      if (type === 'bomber' && b.phase && b.kind === 'colossus') { opt.hp = 18; opt.dmg = 14; }
      spawnEnemy(type, x, opt);
      spawnInkPuff(x, 40, 'rgba(50,35,80,.5)', 8, 10, 150);
      made++;
    }
    if (made > 0) showToast(type === 'wolf' ? '墨影被唤醒了' : '熔核召唤：爆裂墨灵', 1300);
  }
  /* ---------------- Boss 死亡演出：慢动作 → 分阶段散架 → 核心崩裂 ---------------- */
  function bossDeathColors(kind) {
    if (kind === 'colossus') return {
      plates: ['#6f7f90', '#3b4a5c', '#202b38', '#c9d4de', '#ff8a2a', '#ffd27a', '#8c4a24'],
      glow: '#ffd27a', halo: '#ff9a3c', ink: 'rgba(255,140,50,.5)', crack: '#ff9a3c'
    };
    return {
      plates: ['#3b2b62', '#241637', '#120a20', '#6b4ba5', '#b273ff', '#ff3b57', '#ffd66e', '#0c0716'],
      glow: '#ff7ac0', halo: '#b273ff', ink: 'rgba(120,70,210,.55)', crack: '#c58cff'
    };
  }
  function spawnBossShard(b, opt) {
    opt = opt || {};
    var cols = b._deathCols || (b._deathCols = bossDeathColors(b.kind));
    var shape = opt.shape || (Math.random() < 0.22 ? 'spike' : 'plate');
    var dir = opt.dir != null ? opt.dir : (Math.random() < 0.5 ? -1 : 1);
    var f = opt.power == null ? 1 : opt.power;
    var ox = opt.ox != null ? opt.ox : rand(-0.8, 0.8) * b.halfW;
    var oy = opt.oy != null ? opt.oy : rand(24, Math.max(90, b.h * 0.9));
    var size = opt.size != null ? opt.size : (shape === 'core' ? rand(26, 34) : shape === 'eye' ? rand(16, 22) : rand(11, shape === 'spike' ? 38 : 29));
    spawnParticle({
      kind: 'shard',
      x: b.x + ox, y: oy,
      vx: opt.vx != null ? opt.vx : dir * rand(90, 540) * f + rand(-50, 50),
      vy: opt.vy != null ? opt.vy : rand(130, 520) * (opt.up == null ? 1 : opt.up),
      g: opt.g != null ? opt.g : (shape === 'core' ? 500 : rand(820, 1100)),
      drag: opt.drag != null ? opt.drag : 0.12,
      size: size, rot: rand(0, TAU), spin: rand(-10, 10),
      color: opt.color || cols.plates[(Math.random() * cols.plates.length) | 0],
      color2: opt.edge || cols.glow, color3: cols.halo,
      shape: shape, seed: rand(1, 99),
      life: opt.life != null ? opt.life : rand(0.95, 1.8),
      add: shape === 'core'
    });
  }
  function bossDebrisWave(b, count, power, up) {
    var cols = b._deathCols || (b._deathCols = bossDeathColors(b.kind));
    for (var i = 0; i < count; i++) {
      var big = i < Math.ceil(count * 0.3);
      spawnBossShard(b, { power: power, up: up, size: big ? rand(24, 40) : rand(10, 22), life: rand(0.95, 1.8) });
    }
    for (var k = 0; k < Math.max(3, Math.round(count * 0.5)); k++) {
      spawnParticle({ kind: 'spark', x: b.x + rand(-b.halfW * 0.7, b.halfW * 0.7), y: rand(40, b.h * 0.92), vx: rand(-260, 260), vy: rand(60, 360), g: 430, drag: 1.2, size: rand(2, 4.8), life: rand(0.25, 0.6), color: k % 2 ? cols.glow : cols.halo, add: true });
    }
    spawnInkPuff(b.x + rand(-40, 40), rand(80, b.h * 0.6), cols.ink, 2, 9, 130);
  }
  function updateBossDeath(dt) {
    if (!bossDeath) return;
    var b = boss;
    if (!b || !(b.dying || b.dead)) { bossDeath = null; return; }
    var d = bossDeath;
    d.t += dt;
    if (d.t < 0) return;
    var cols = b._deathCols || (b._deathCols = bossDeathColors(b.kind));
    if (d.stage === 0) {
      d.stage = 1;
      if (!ultSeq) { slowmoT = 1.85; slowmoScale = 0.22; }
      sfx('bossDie'); sfx('explosion', { vol: 0.7 });
      screenFlash(b.kind === 'colossus' ? '#ffe0b0' : '#e3c8ff', 0.48, 0.5);
      setShake(20); addHitstop(0.05);
      spawnRing(b.x, b.kind === 'colossus' ? 500 : 430, cols.halo, 0.8, 12, true);
      spawnRing(b.x, 280, '#ffffff', 0.5, 6, true);
      spawnBurst(b.x, b.h * 0.55, cols.glow, 18, 1.9);
      spawnInkPuff(b.x, 150, cols.ink, 12, 16, 320);
      bossDebrisWave(b, 6, 0.58, 1.1);
      return;
    }
    if (d.stage === 1 && d.t >= 0.28) { d.stage = 2; bossDebrisWave(b, 5, 0.62, 0.95); spawnRing(b.x + rand(-30, 30), 230, cols.glow, 0.4, 4, true); setShake(8); return; }
    if (d.stage === 2 && d.t >= 0.56) { d.stage = 3; bossDebrisWave(b, 5, 0.66, 0.95); spawnInkPuff(b.x + rand(-50, 50), rand(100, 260), cols.ink, 2, 12, 150); setShake(9); return; }
    if (d.stage === 3 && d.t >= 0.84) { d.stage = 4; bossDebrisWave(b, 5, 0.7, 1.0); screenFlash(b.kind === 'colossus' ? '#ffd0a0' : '#d7b8ff', 0.16, 0.22); setShake(11); return; }
    if (d.stage === 4 && d.t >= 1.12) { d.stage = 5; bossDebrisWave(b, 6, 0.76, 1.05); spawnRing(b.x, 260, '#ffffff', 0.34, 5, true); return; }
    if (d.stage === 5 && d.t >= 1.48) {
      d.stage = 6;
      b.collapsed = true;
      setShake(28); addHitstop(0.1);
      screenFlash('#ffffff', 0.7, 0.6);
      sfx('bossRoar'); sfx('explosion', { vol: 1 });
      spawnRing(b.x, b.kind === 'colossus' ? 620 : 540, cols.halo, 0.9, 14, true);
      spawnRing(b.x, 380, cols.glow, 0.72, 9, true);
      spawnRing(b.x, 220, '#ffffff', 0.5, 5, true);
      spawnBurst(b.x, b.h * 0.55, cols.glow, 32, 2.5);
      spawnInkPuff(b.x, b.h * 0.5, cols.ink, 20, 20, 380);
      spawnCrack(b.x, 9, 6, cols.crack, 1.0);
      bossDebrisWave(b, 12, 1.15, 1.15);
      spawnBossShard(b, { shape: 'core', color: cols.glow, edge: '#ffffff', ox: rand(-20, 20), oy: b.h * 0.44, vx: rand(-45, 45), vy: rand(180, 280), power: 0, up: 0, g: 520, life: 1.5, size: rand(28, 36) });
      if (b.kind === 'nightmare') {
        spawnBossShard(b, { shape: 'eye', color: '#220612', edge: '#ff3b57', ox: -34, oy: b.h * 0.76, vx: rand(-260, -160), vy: rand(220, 360), up: 0, g: 820, life: 1.35, size: 17 });
        spawnBossShard(b, { shape: 'eye', color: '#220612', edge: '#ff3b57', ox: 34, oy: b.h * 0.76, vx: rand(160, 260), vy: rand(220, 360), up: 0, g: 820, life: 1.35, size: 17 });
      } else {
        spawnBossShard(b, { shape: 'core', color: '#ff9a3c', edge: '#ffe3b0', ox: -52, oy: b.h * 0.66, vx: rand(-160, -70), vy: rand(160, 260), up: 0, g: 760, life: 1.2, size: 15 });
        spawnBossShard(b, { shape: 'core', color: '#ff9a3c', edge: '#ffe3b0', ox: 52, oy: b.h * 0.66, vx: rand(70, 160), vy: rand(160, 260), up: 0, g: 760, life: 1.2, size: 15 });
      }
      return;
    }
    if (d.stage === 6 && d.t >= 2.08) {
      d.stage = 7;
      spawnRing(b.x, 180, cols.glow, 0.4, 4, true);
      spawnDust(b.x, 10);
      setShake(4);
    }
  }
  function killBoss(b) {
    if (!b || b.dead) return;
    b.dead = true; b.dying = true; b.hp = 0; b.state = 'dying'; b.stateT = 0; b.invuln = true;
    b.hidden = false; b.action = null; b.collapsed = false; b.deathT = 0;
    b._deathCols = bossDeathColors(b.kind === 'colossus' ? 'colossus' : 'nightmare');
    // 奥义击杀时先等奥义画面播完，再开始慢动作散架演出
    var wait = 0;
    if (ultSeq) wait = Math.max(0.08, (ultSeq.dur - ultSeq.t) + 0.14);
    bossDeath = { t: -wait, stage: 0 };
    // 旧版在 2.0 秒后直接弹出通关面板；新版慢约 0.5 秒，并把散架演出的时间留出来
    winT = wait + 2.55;
    eprojs.length = 0; hazards.length = 0; pprojs.length = 0;
    screenFlash('#ffffff', 0.55, 0.75);
    setShake(22); addHitstop(0.14);
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (e && e.bossAdd && !e.dead) { e.dead = true; e.deathT = 0; e.hp = 0; e.state = 'dead'; spawnBurst(e.x, 40, enemyAccent(e), 8, 1); }
    }
    if (player) { player.invuln = Math.max(player.invuln, 3.5); player.attackBuffer = 0; }
    if (STG.audio) STG.audio.setIntensity(0);
  }
  function hitPlayer(dmg, opts) {
    opts = opts || {};
    var p = player;
    if (!p || p.state === 'dead' || mode !== 'playing' || winT > 0) return false;
    if (p.invuln > 0) return false;
    if (ultSeq || p.state === 'ult') return false;
    dmg = Math.max(1, Math.round(dmg));
    var dir;
    if (opts.fromX != null) dir = p.x >= opts.fromX ? 1 : -1;
    else dir = -p.facing;
    p.hp = Math.max(0, p.hp - dmg);
    damageTaken += dmg;
    p.energy = Math.min(100, p.energy + 6);
    p.invuln = Math.max(p.invuln, 0.72);
    p.flash = 0.12;
    p.comboIndex = 0; p.comboGrace = 0; p.attackBuffer = 0;
    p.skillVx = 0;
    comboCount = 0; comboTimer = 0;
    p.vx = dir * (opts.knock || 230) * 0.85;
    addPopup(p.x, p.y + 170, '-' + dmg, '#ff6f7a', 28, 'player');
    spawnBurst(p.x, p.y + 85, '#ff8a93', 10, 1.05);
    spawnImpact(p.x, p.y + 85, '#ff9aa2', 60);
    setShake(9.5); addHitstop(0.045);
    screenFlash('#ff3355', 0.16, 0.24);
    sfx('hurt');
    if (p.hp <= 0) {
      killPlayer(dir);
    } else {
      p.state = 'hurt'; p.stateT = 0; p.stateDur = 0.31;
    }
    return true;
  }
  function killPlayer(dir) {
    var p = player;
    if (!p || p.state === 'dead') return;
    syncActiveSlot();
    var slot = party[activeSlot];
    if (slot) { slot.hp = 0; slot.energy = p.energy; slot.down = true; }
    var nextSlot = nextAliveSlot(activeSlot);
    p.state = 'dead'; p.stateT = 0; p.stateDur = 1.2; p.hp = 0;
    p.vx = (dir || 1) * 260;
    sfx('death'); screenFlash('#ff2244', 0.42, 0.55);
    setShake(16);
    spawnBurst(p.x, 90, '#ff8a93', 24, 1.5);
    spawnInkPuff(p.x, 80, 'rgba(255,80,100,.35)', 12, 12, 220);
    spawnRing(p.x, 150, '#ff5c5f', 0.5, 5, true);
    if (nextSlot >= 0) {
      addPopup(p.x, 150, '甲虫倒下', '#ff8a93', 28, 'crit');
      slowmoT = Math.max(slowmoT, 0.32); slowmoScale = 0.48;
      hitstop = Math.max(hitstop, 0.05);
      if (switchHeroSlot(nextSlot, { auto: true })) {
      showToast('甲虫倒下 · 自动切换 ' + heroCfg.name, 1500);
        return;
      }
    }
    pendingOver = 1.15;
    slowmoT = 0.95; slowmoScale = 0.3;
    addPopup(p.x, 160, '全队倒下', '#ff8a93', 30, 'crit');
  }
  function showGameOverOverlay() {
    if (mode === 'gameover') return;
    mode = 'gameover';
    resetInput();
    var lv = level;
    var txt = $('goText');
    if (txt) {
      var cpTxt = checkpointIndex > 0 ? '将从本关第 ' + checkpointIndex + ' 个检查点重新开始。' : '本关还没有检查点，将从关卡起点重新开始。';
      txt.textContent = '全队甲虫倒下。' + cpTxt + '（编队会恢复满血）';
      if (lv && lv.boss) txt.textContent = '全队甲虫倒下。击败过的墨妖不会复生，Boss 战需要重新挑战。' + (checkpointIndex > 0 ? '（检查点：' + checkpointIndex + ' · 编队满血恢复）' : '（从关卡起点重来 · 编队满血恢复）');
    }
    $('gameOver').classList.remove('hidden');
    $('controls').classList.add('hidden');
      if (STG.audio) STG.audio.setMusicVolume(settings.music && !muted ? 0.3 : 0);
  }

  /* ---------------- 飞行物 / 延迟爆炸 ---------------- */
  function spawnEnemyProjectile(o) {
    var p = {
      kind: o.kind || 'arrow', x: o.x, y: o.y == null ? 0 : o.y,
      vx: o.vx || 0, vy: o.vy || 0, dmg: o.dmg || 10, life: o.life || 3,
      r: o.r || 12, color: o.color || '#ff8a9a', color2: o.color2 || '#fff',
      destructible: !!o.destructible, ground: !!o.ground, gravity: o.gravity || 0,
      knock: o.knock || 240, hitPad: o.hitPad || 0, spin: o.spin || 0, angle: o.angle || 0, w: o.w || 0
    };
    eprojs.push(p);
    return p;
  }
  function enemyArrow(e) {
    var dir = player.x >= e.x ? 1 : -1;
    e.facing = dir;
    var count = e.elite ? 3 : 1;
    var angles = count === 1 ? [0] : [-0.17, 0, 0.17];
    var speed = e.elite ? 540 : 500;
    for (var i = 0; i < count; i++) {
      var a = angles[i];
      spawnEnemyProjectile({ kind: 'bone', x: e.x + dir * 26, y: 76, vx: dir * speed * Math.cos(a), vy: speed * Math.sin(a), dmg: e.elite ? Math.round(e.dmg * 0.85) : e.dmg, life: 2.5, r: 9, color: enemyAccent(e), color2: '#fff3d6', knock: 200, destructible: false });
    }
    spawnSparkFan(e.x + dir * 30, 80, dir, enemyAccent(e), 6, 0.7);
    sfx('shoot', { vol: 0.65 });
  }
  function enemyOrbs(e) {
    var dir = player.x >= e.x ? 1 : -1;
    e.facing = dir;
    var count = e.elite ? 3 : 1;
    var baseAngles = count === 1 ? [0] : [-0.23, 0, 0.23];
    var sx = e.x + dir * 36, sy = 82;
    var tx = player.x, ty = player.y + 66;
    var base = Math.atan2(ty - sy, tx - sx);
    if (dir < 0) base = Math.atan2(ty - sy, tx - sx);
    var speed = e.elite ? 300 : 265;
    for (var i = 0; i < count; i++) {
      var a = base + baseAngles[i];
      spawnEnemyProjectile({ kind: 'orb', x: sx, y: sy, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, dmg: e.elite ? Math.round(e.dmg * 0.9) : e.dmg, life: 4.2, r: 18, color: enemyAccent(e), color2: (e.cfg && e.cfg.accent2) || '#58ffe4', destructible: true, knock: 230 });
    }
    spawnSparkFan(e.x + dir * 42, 84, dir, enemyAccent(e), 8, 0.9);
    spawnRing(e.x, 48, enemyAccent(e), 0.3, 3, false);
    sfx('ink', {});
  }
  function spawnShockwave(e, dir, speed, dmg, life, color, sourceX) {
    var x = sourceX == null ? e.x + dir * 48 : sourceX;
    return spawnEnemyProjectile({ kind: 'shock', x: x, y: 0, vx: dir * speed, vy: 0, dmg: dmg, life: life || 1.7, r: 26, color: color || enemyAccent(e || {}), ground: true, knock: 320 });
  }
  function spawnTide(b) {
    if (!arena) return;
    var x = arena.right + 30;
    spawnEnemyProjectile({ kind: 'tide', x: x, y: 0, vx: -360, vy: 0, dmg: 19, life: (arena.right - arena.left + 160) / 360, r: 34, color: '#b273ff', color2: '#ff7aa8', ground: true, knock: 430, destructible: false });
    sfx('ink');
    setShake(6);
  }
  function spawnHazard(o) {
    var h = { x: o.x, radius: o.radius || 80, t: 0, delay: o.delay || 0.55, dmg: o.dmg || 16, color: o.color || '#ff8a2a', done: false, dodgeByJump: o.dodgeByJump !== false, kind: o.kind || 'blast', y: 0 };
    hazards.push(h);
    return h;
  }

  /* ---------------- 敌人 AI ---------------- */
  function enemyFace(e, dir) {
    if (dir !== 0) { e.facing = dir; e.dirToPlayer = dir; }
  }
  function enemyMeleeHit(e, reach, dmg, knock) {
    if (player.state === 'dead') return false;
    var dx = (player.x - e.x) * e.facing;
    if (dx < -20 || dx > reach) return false;
    if (player.y > e.y + 112) return false;
    hitPlayer(dmg, { fromX: e.x, knock: knock || 190, src: 'melee' });
    return true;
  }
  function bruteSlam(e) {
    var dir = e.facing;
    var dmg = e.dmg;
    var dx = (player.x - e.x) * dir;
    if (dx > -30 && dx < 175 && player.y < 105) hitPlayer(dmg, { fromX: e.x, knock: 440, src: 'slam' });
    spawnRing(e.x + dir * 70, 160, enemyAccent(e), 0.46, 7, true);
    spawnRing(e.x, 110, '#ffe1a6', 0.32, 4, true);
    spawnImpact(e.x + dir * 60, 22, enemyAccent(e), 100);
    spawnDust(e.x + dir * 50, 12);
    spawnSparkFan(e.x + dir * 70, 30, dir, enemyAccent(e), 12, 1.2);
    spawnShockwave(e, dir, e.elite ? 335 : 300, Math.round(dmg * 0.72), 1.8, enemyAccent(e));
    spawnShockwave(e, -dir, e.elite ? 300 : 270, Math.round(dmg * 0.65), 1.9, enemyAccent(e));
    setShake(10); sfx('shield'); sfx('explosion', { vol: 0.42 });
  }
  function explodeBomber(e) {
    var rad = e.elite ? 132 : 116;
    spawnRing(e.x, rad, enemyAccent(e), 0.44, 7, true);
    spawnRing(e.x, rad * 0.6, '#ffffff', 0.3, 4, true);
    spawnBurst(e.x, 60, '#ffb23c', 22, 1.7);
    spawnBurst(e.x, 60, enemyAccent(e), 12, 1.2);
    spawnInkPuff(e.x, 50, 'rgba(80,45,30,.45)', 12, 12, 220);
    screenFlash('#ffb23c', 0.13, 0.2);
    setShake(12); sfx('explosion', { vol: 0.8 });
    if (player.state !== 'dead' && Math.abs(player.x - e.x) < rad + 18 && player.y < 105) {
      hitPlayer(e.dmg, { fromX: e.x, knock: 360, src: 'explosion' });
    }
    killEnemy(e, { exploded: true, silent: false });
  }
  function enemyShoot(e) {
    if (e.kind === 'archer') enemyArrow(e);
    else if (e.kind === 'mage') enemyOrbs(e);
  }
  function updateEnemyAI(e, dt) {
    if (player.state === 'dead') {
      if (e.y > 0) e.y = 0;
      if (e.state === 'windup' || e.state === 'attack') { e.state = 'chase'; e.stateT = 0; e.hitDone = true; }
      return;
    }
    if (ultSeq) {
      // 奥义演出期间小怪停止行动
      if (e.y > 0) e.y = 0;
      if (e.state === 'windup' || e.state === 'attack') { e.state = 'chase'; e.stateT = 0; e.hitDone = true; }
      return;
    }
    var dx = player.x - e.x;
    var ad = Math.abs(dx);
    var dir = dx > 0 ? 1 : -1;
    if (e.state === 'spawn') { e.state = 'chase'; e.stateT = 0; }
    if (e.kind === 'mini' || e.kind === 'slime') {
      var sm = e.kind === 'mini' ? 0.56 : 1;
      if (e.state === 'windup') {
        if (e.stateT === 0) { e.dirToPlayer = dir; }
        e.stateT += dt;
        if (e.stateT >= e.stateDur) {
          e.state = 'attack'; e.stateT = 0; e.stateDur = e.elite ? 0.68 : 0.6;
          e.hopVx = (e.dirToPlayer || e.facing) * (e.elite ? 235 : 195) * sm; e.hitDone = false;
        }
        return;
      }
      if (e.state === 'attack') {
        e.stateT += dt;
        var pr = clamp(e.stateT / e.stateDur, 0, 1);
        e.x += e.hopVx * dt;
        e.y = Math.sin(pr * Math.PI) * (e.elite ? 94 : 74) * sm;
        if (e.stateT >= e.stateDur) {
          e.y = 0; e.x = clampEnemyX(e, e.x);
          var rad = (e.elite ? 100 : 86) * (e.kind === 'mini' ? 0.6 : 1);
          if (!e.hitDone) {
            e.hitDone = true;
            if (Math.abs(player.x - e.x) < rad && player.y < 48) hitPlayer(e.dmg, { fromX: e.x, knock: 210, src: 'hop' });
            spawnRing(e.x, rad, enemyAccent(e), 0.34, 4, true);
            spawnInkPuff(e.x, 6, rgba(enemyAccent(e), 0.4), e.elite ? 10 : 5, 8, 120);
            setShake(e.elite ? 6 : 3);
            sfx('land');
          }
          e.state = 'recover'; e.stateT = 0; e.stateDur = e.elite ? 0.46 : 0.4;
          e.cd = (e.elite ? 1.55 : 1.8) + rand(0, 0.5);
        }
        return;
      }
      if (e.state === 'recover') {
        e.stateT += dt;
        if (e.stateT >= e.stateDur) { e.state = 'chase'; e.stateT = 0; e.y = 0; }
        return;
      }
      e.state = 'chase';
      if (e.cd <= 0 && ad < 310 && ad > 10) {
        e.facing = dir; e.dirToPlayer = dir; e.state = 'windup'; e.stateT = 0; e.stateDur = e.elite ? 0.32 : 0.38;
        return;
      }
      var sp = e.speed * (e.elite ? 1.08 : 1) * (e.kind === 'mini' ? 1.1 : 1);
      if (ad > (e.kind === 'mini' ? 48 : 66)) { e.x += dir * sp * dt; e.facing = dir; } else e.facing = dir;
      if (e.kind === 'mini') e.y = Math.abs(Math.sin(game.t * 9 + e.seed)) * 12;
      return;
    }
    if (e.kind === 'imp') {
      if (e.state === 'windup') {
        if (e.stateT === 0) { e.dirToPlayer = dir; }
        e.stateT += dt;
        if (e.stateT >= e.stateDur) {
          e.state = 'attack'; e.stateT = 0; e.stateDur = e.elite ? 0.82 : 0.74;
          e.facing = e.dirToPlayer || e.facing; e.lungeVx = e.facing * 140; e.hit1 = false; e.hit2 = false;
        }
        return;
      }
      if (e.state === 'attack') {
        e.stateT += dt;
        if (e.stateT < 0.2) e.x += e.lungeVx * (1 - e.stateT / 0.2) * dt;
        if (e.elite) e.y = Math.sin(clamp(e.stateT / 0.44, 0, 1) * Math.PI) * 34;
        if (!e.hit1 && e.stateT >= (e.elite ? 0.15 : 0.1)) {
          e.hit1 = true;
          enemyMeleeHit(e, e.elite ? 132 : 112, e.dmg, 180);
          spawnArc(e.x + e.facing * 30, 70, e.facing, 70, -1.2, 0.7, enemyAccent(e), 10, 0.2, { vr: 160 });
        }
        if (!e.hit2 && e.stateT >= (e.elite ? 0.47 : 0.38)) {
          e.hit2 = true;
          enemyMeleeHit(e, e.elite ? 142 : 122, e.dmg, 240);
          spawnArc(e.x + e.facing * 26, 62, e.facing, 88, 0.8, -1.1, enemyAccent(e), 14, 0.22, { vr: 180 });
          if (e.elite) { spawnRing(e.x + e.facing * 30, 90, enemyAccent(e), 0.3, 4, true); spawnDust(e.x, 4); }
        }
        if (e.stateT >= e.stateDur) {
          e.y = 0; e.state = 'recover'; e.stateT = 0; e.stateDur = 0.34;
          e.cd = (e.elite ? 1.2 : 1.4) + rand(0, 0.35);
        }
        return;
      }
      if (e.state === 'recover') {
        e.stateT += dt;
        if (e.stateT >= e.stateDur) { e.state = 'chase'; e.stateT = 0; }
        return;
      }
      e.state = 'chase';
      if (e.cd <= 0 && ad < 195 && ad > 14) {
        e.facing = dir; e.dirToPlayer = dir; e.state = 'windup'; e.stateT = 0; e.stateDur = e.elite ? 0.36 : 0.42;
        return;
      }
      if (ad > 86) { e.x += dir * e.speed * dt; e.facing = dir; } else e.facing = dir;
      return;
    }
    if (e.kind === 'wolf') {
      if (e.state === 'windup') {
        if (e.stateT === 0) { e.dirToPlayer = dir; }
        e.stateT += dt;
        if (e.stateT >= e.stateDur) {
          e.state = 'attack'; e.stateT = 0; e.stateDur = e.elite ? 0.44 : 0.38;
          e.dashDir = e.dirToPlayer || e.facing; e.facing = e.dashDir;
          e.dashVx = e.dashDir * (e.elite ? 570 : 495); e.hitDone = false;
        }
        return;
      }
      if (e.state === 'attack') {
        e.stateT += dt;
        e.x += e.dashVx * dt;
        if (!e.hitDone && Math.abs(player.x - e.x) < e.halfW + 28 && player.y < e.y + 124) {
          e.hitDone = true;
          hitPlayer(e.dmg, { fromX: e.x, knock: 300, src: 'pounce' });
          spawnArc(e.x, 64, e.facing, 80, -1.0, 0.8, enemyAccent(e), 12, 0.2, { vr: 200 });
        }
        var edge = window.__arenaEdge ? false : false;
        var hitEdge = arena && (e.x <= arena.left + 34 || e.x >= arena.right - 34);
        if (e.stateT >= e.stateDur || hitEdge) {
          e.x = clampEnemyX(e, e.x);
          if (e.elite && !e.didSecond) {
            e.didSecond = true;
            e.state = 'windup'; e.stateT = 0; e.stateDur = 0.27;
            e.dirToPlayer = player.x >= e.x ? 1 : -1;
          } else {
            e.state = 'recover'; e.stateT = 0; e.stateDur = 0.5;
            e.cd = (e.elite ? 1.2 : 1.35) + rand(0, 0.35);
          }
        }
        return;
      }
      if (e.state === 'recover') {
        e.stateT += dt;
        if (e.stateT >= e.stateDur) { e.state = 'chase'; e.stateT = 0; e.didSecond = false; }
        return;
      }
      e.state = 'chase';
      if (e.cd <= 0 && ad < 380 && ad > 36) {
        e.facing = dir; e.dirToPlayer = dir; e.state = 'windup'; e.stateT = 0; e.stateDur = e.elite ? 0.32 : 0.36; e.didSecond = false;
        return;
      }
      if (ad > 115) { e.x += dir * e.speed * dt; e.facing = dir; } else e.facing = dir;
      return;
    }
    if (e.kind === 'guard') {
      if (e.guardBroken > 0 || e.state === 'stun') {
        e.state = 'stun'; e.stateT += dt;
        if (e.guardBroken <= 0) { e.state = 'chase'; e.stateT = 0; e.cd = Math.max(e.cd, 0.88); e.guardPoise = 0; }
        return;
      }
      if (e.state === 'windup') {
        if (e.stateT === 0) { e.dirToPlayer = dir; }
        e.stateT += dt;
        if (e.stateT >= e.stateDur) {
          e.state = 'attack'; e.stateT = 0; e.stateDur = 0.62;
          e.facing = e.dirToPlayer || e.facing; e.hitDone = false;
        }
        return;
      }
      if (e.state === 'attack') {
        e.stateT += dt;
        if (!e.hitDone && e.stateT >= 0.14) {
          e.hitDone = true;
          enemyMeleeHit(e, 138, e.dmg, 280);
          spawnArc(e.x + e.facing * 40, 72, e.facing, 80, -1.0, 0.8, enemyAccent(e), 16, 0.22, { vr: 160 });
          spawnImpact(e.x + e.facing * 62, 70, enemyAccent(e), 60);
          setShake(4);
          if (e.elite) {
            spawnShockwave(e, e.facing, 320, Math.round(e.dmg * 0.75), 1.6, enemyAccent(e));
            spawnDust(e.x + e.facing * 40, 5);
          }
        }
        if (e.stateT >= e.stateDur) {
          e.state = 'recover'; e.stateT = 0; e.stateDur = 0.7;
          e.cd = (e.elite ? 1.75 : 2.05) + rand(0, 0.35);
        }
        return;
      }
      if (e.state === 'recover') {
        e.stateT += dt;
        if (e.stateT >= e.stateDur) { e.state = 'chase'; e.stateT = 0; }
        return;
      }
      e.state = 'chase';
      e.facing = dir;
      if (e.cd <= 0 && ad < 140 && ad > 18) {
        e.dirToPlayer = dir; e.state = 'windup'; e.stateT = 0; e.stateDur = 0.52;
        return;
      }
      if (ad > 96) e.x += dir * e.speed * dt;
      return;
    }
    if (e.kind === 'archer') {
      if (e.state === 'windup') {
        if (e.stateT === 0) { e.dirToPlayer = dir; }
        e.stateT += dt;
        if (e.stateT === dt) e.facing = e.dirToPlayer || e.facing;
        if (e.stateT >= e.stateDur) {
          e.state = 'attack'; e.stateT = 0; e.stateDur = 0.4;
          enemyArrow(e);
        }
        return;
      }
      if (e.state === 'attack') {
        e.stateT += dt;
        if (e.stateT >= e.stateDur) { e.state = 'recover'; e.stateT = 0; e.stateDur = 0.42; e.cd = (e.elite ? 1.4 : 1.65) + rand(0, 0.35); }
        return;
      }
      if (e.state === 'recover') {
        e.stateT += dt;
        if (e.stateT >= e.stateDur) { e.state = 'chase'; e.stateT = 0; }
        return;
      }
      e.state = 'chase';
      e.facing = dir;
      if (e.cd <= 0 && ad < 500 && ad > 90) {
        e.dirToPlayer = dir; e.facing = dir; e.state = 'windup'; e.stateT = 0; e.stateDur = 0.58;
        return;
      }
      if (ad < 190) e.x -= dir * e.speed * 1.25 * dt;
      else if (ad > 385) e.x += dir * e.speed * 0.95 * dt;
      return;
    }
    if (e.kind === 'brute') {
      if (e.state === 'windup') {
        if (e.stateT === 0) { e.dirToPlayer = dir; }
        e.stateT += dt;
        if (e.stateT >= e.stateDur) {
          e.state = 'attack'; e.stateT = 0; e.stateDur = e.elite ? 1.16 : 0.96;
          e.facing = e.dirToPlayer || e.facing; e.hitDone = false; e.secondSlam = false;
        }
        return;
      }
      if (e.state === 'attack') {
        e.stateT += dt;
        if (!e.hitDone && e.stateT >= 0.22) { e.hitDone = true; bruteSlam(e); }
        if (e.elite && !e.secondSlam && e.stateT >= 0.66) { e.secondSlam = true; bruteSlam(e); }
        if (e.stateT >= e.stateDur) {
          e.state = 'recover'; e.stateT = 0; e.stateDur = 0.65;
          e.cd = (e.elite ? 1.85 : 2.15) + rand(0, 0.4);
        }
        return;
      }
      if (e.state === 'recover') {
        e.stateT += dt;
        if (e.stateT >= e.stateDur) { e.state = 'chase'; e.stateT = 0; }
        return;
      }
      e.state = 'chase';
      e.facing = dir;
      if (e.cd <= 0 && ad < 225 && ad > 30) {
        e.dirToPlayer = dir; e.state = 'windup'; e.stateT = 0; e.stateDur = e.elite ? 0.7 : 0.8;
        return;
      }
      if (ad > 195) e.x += dir * e.speed * dt;
      return;
    }
    if (e.kind === 'mage') {
      if (e.state === 'vanish') {
        e.vanishing = true; e.stateT += dt;
        if (e.stateT >= e.stateDur) {
          e.x = clampEnemyX(e, e.teleX);
          e.y = 0; e.vanishing = false; e.hidden = false;
          e.state = 'chase'; e.stateT = 0; e.cd = Math.max(e.cd, 0.55);
          e.facing = player.x >= e.x ? 1 : -1;
          spawnInkPuff(e.x, 76, rgba(enemyAccent(e), 0.45), 10, 10, 160);
          spawnRing(e.x, 60, enemyAccent(e), 0.3, 4, true);
          sfx('ink');
        }
        return;
      }
      if (e.state === 'windup') {
        if (e.stateT === 0) { e.dirToPlayer = dir; }
        e.stateT += dt;
        if (e.stateT >= e.stateDur) {
          e.state = 'attack'; e.stateT = 0; e.stateDur = 0.48;
          enemyOrbs(e);
        }
        return;
      }
      if (e.state === 'attack') {
        e.stateT += dt;
        if (e.stateT >= e.stateDur) { e.state = 'recover'; e.stateT = 0; e.stateDur = 0.45; e.cd = (e.elite ? 1.6 : 1.85) + rand(0, 0.3); }
        return;
      }
      if (e.state === 'recover') {
        e.stateT += dt;
        if (e.stateT >= e.stateDur) { e.state = 'chase'; e.stateT = 0; }
        return;
      }
      e.state = 'chase';
      e.facing = dir;
      if (ad < 150 && e.teleCd <= 0) {
        var leftSide = player.x < (arena ? arena.center : player.x);
        e.teleX = leftSide ? arena.right - 86 : arena.left + 86;
        if (Math.abs(e.teleX - player.x) < 190) e.teleX = leftSide ? arena.left + 86 : arena.right - 86;
        e.state = 'vanish'; e.stateT = 0; e.stateDur = 0.27; e.vanishing = true; e.teleCd = 2.1;
        spawnInkPuff(e.x, 76, rgba(enemyAccent(e), 0.45), 8, 9, 130);
        sfx('ink');
        return;
      }
      if (e.cd <= 0 && ad > 140 && ad < 570) {
        e.dirToPlayer = dir; e.state = 'windup'; e.stateT = 0; e.stateDur = 0.6;
        return;
      }
      if (ad < 215) e.x -= dir * e.speed * dt;
      else if (ad > 430) e.x += dir * e.speed * 0.85 * dt;
      return;
    }
    if (e.kind === 'bomber') {
      if (e.fuse > 0) {
        e.fuse -= dt;
        e.state = 'fuse'; e.stateT += dt;
        if (e.fuse <= 0) { e.fuse = 0; explodeBomber(e); }
        return;
      }
      e.state = 'chase';
      var targetDir = dir;
      e.facing = targetDir;
      if (ad > 46) e.x += targetDir * e.speed * dt;
      if (e.cd <= 0 && ad < 150 && ad > 8) {
        e.fuse = e.elite ? 0.68 : 0.8; e.state = 'fuse'; e.stateT = 0; e.cd = 2.0;
        sfx('warn');
      }
      return;
    }
  }
  function updateEnemies(dt) {
    for (var i = enemies.length - 1; i >= 0; i--) {
      var e = enemies[i];
      if (!e) { enemies.splice(i, 1); continue; }
      if (e.dead) {
        e.deathT += dt;
        if (e.deathT > 0.48) enemies.splice(i, 1);
        continue;
      }
      e.flash = Math.max(0, e.flash - dt);
      if (e.guardBroken > 0) e.guardBroken = Math.max(0, e.guardBroken - dt);
      if (e.cd > 0) e.cd -= dt;
      if (e.teleCd > 0) e.teleCd -= dt;
      if (e.kvx) {
        e.x += e.kvx * dt;
        e.kvx *= Math.exp(-9 * dt);
        if (Math.abs(e.kvx) < 4) e.kvx = 0;
        e.x = clampEnemyX(e, e.x);
      }
      if (e.spawnT > 0) {
        e.spawnT -= dt;
        if (e.spawnT <= 0 && e.state === 'spawn') { e.state = 'chase'; e.stateT = 0; }
        continue;
      }
      updateEnemyAI(e, dt);
      e.x = clampEnemyX(e, e.x);
    }
    // 轻量分离，避免完全重叠
    for (var a = 0; a < enemies.length; a++) {
      var ea = enemies[a];
      if (!ea || ea.dead || ea.spawnT > 0 || ea.kind === 'mini') continue;
      for (var b = a + 1; b < enemies.length; b++) {
        var eb = enemies[b];
        if (!eb || eb.dead || eb.spawnT > 0 || eb.kind === 'mini') continue;
        var dd = eb.x - ea.x;
        var minD = (ea.halfW + eb.halfW) * 0.72;
        if (Math.abs(dd) < minD && Math.abs(dd) > 0.01) {
          var push = (minD - Math.abs(dd)) * 0.16 * (dd > 0 ? 1 : -1);
          if (ea.state !== 'attack' && ea.state !== 'windup') ea.x = clampEnemyX(ea, ea.x - push);
          if (eb.state !== 'attack' && eb.state !== 'windup') eb.x = clampEnemyX(eb, eb.x + push);
        }
      }
    }
  }

  /* ---------------- Boss 数据与行动 ---------------- */
  function createBoss(def, ar) {
    var kind = def.type;
    var stats = kind === 'colossus' ? { halfW: 150, h: 342, renderScale: 0.9, speed: 62 } : { halfW: 112, h: 350, renderScale: 0.9, speed: 50 };
    var b = {
      uid: uidSeq++, kind: kind, isBoss: true, cfg: null, def: def, name: def.name, en: def.en || '', title: def.title || '',
      x: clamp(ar.left + viewW * 0.72, ar.left + 170, ar.right - 120), y: 0, facing: -1,
      halfW: stats.halfW, h: stats.h, renderScale: stats.renderScale, speed: stats.speed, weight: 50,
      hp: def.hp, maxHp: def.hp, phase: 1, phase2Hp: def.phase2 || 0, enrageHp: def.enrage || 0, enraged: false,
      invuln: true, hidden: false, vanishing: false, dead: false, dying: false, deathT: 0,
      state: 'intro', stateT: 0, stateDur: 1.2, action: null, cd: 0.8, windDur: 0.7,
      flash: 0, seed: rand(0, 10), cycleIndex: 0, stage: 0, flags: {}, chargeHit: false, windDir: 0,
      phaseAddsPending: false, lastAddT: -99, actT: 0, animT: 0, elapsed: 0,
      collapsed: false
    };
    b.def.dmg = def.dmg || 20;
    boss = b;
    return b;
  }
  function bossSetState(b, state, dur) {
    b.state = state; b.stateT = 0; b.stateDur = dur == null ? 0.4 : dur;
  }
  function bossIdleMove(b, dt) {
    if (!arena) return;
    if (b.kind === 'colossus') {
      var dx = player.x - b.x;
      b.facing = dx >= 0 ? 1 : -1;
      if (Math.abs(dx) > 200) b.x += (dx >= 0 ? 1 : -1) * b.speed * dt;
      b.x = clamp(b.x, arena.left + 160, arena.right - 110);
    } else {
      var ideal = arena.left + (arena.right - arena.left) * 0.62;
      if (Math.abs(player.x - b.x) < 170) ideal = b.x + (b.x >= player.x ? 1 : -1) * 125;
      ideal = clamp(ideal, arena.left + 100, arena.right - 100);
      b.x += (ideal - b.x) * Math.min(1, dt * 1.9);
      b.facing = player.x >= b.x ? 1 : -1;
    }
  }
  function chooseBossAction(b) {
    if (!arena || b.dead) return;
    var dist = Math.abs(player.x - b.x);
    if (b.kind === 'colossus') {
      var list;
      if (b.phase === 2) list = dist > 330 ? ['eruption', 'charge', 'eruption', 'slam', 'charge'] : ['slam', 'charge', 'eruption', 'slam', 'charge'];
      else list = dist > 330 ? ['eruption', 'charge', 'slam'] : ['slam', 'charge', 'eruption'];
      startBossAction(b, list[b.cycleIndex % list.length]);
      b.cycleIndex++;
    } else {
      var acts = b.phase === 2 ? ['scythe', 'tide', 'shadowStrike', 'triple', 'scythe', 'shadowStrike', 'summon', 'tide', 'scythe', 'triple'] : ['scythe', 'shadowStrike', 'scythe', 'summon', 'shadowStrike', 'scythe'];
      var name = null;
      for (var i = 0; i < acts.length; i++) {
        var cand = acts[(b.cycleIndex + i) % acts.length];
        if (cand === 'summon' && addsAlive() >= 2) continue;
        if ((cand === 'tide' || cand === 'triple') && b.phase !== 2) continue;
        name = cand; b.cycleIndex = (b.cycleIndex + i + 1) % acts.length; break;
      }
      if (!name) name = 'scythe';
      startBossAction(b, name);
    }
  }
  function startBossAction(b, name) {
    var wind = 0.6;
    if (b.kind === 'colossus') {
      if (name === 'slam') wind = 0.58;
      else if (name === 'eruption') wind = 0.72;
      else if (name === 'charge') wind = 0.52;
      if (b.phase === 2) wind *= 0.88;
    } else {
      if (name === 'scythe') wind = 0.50;
      else if (name === 'summon') wind = 0.46;
      else if (name === 'shadowStrike') wind = 0.28;
      else if (name === 'tide') wind = 0.76;
      else if (name === 'triple') wind = 0.64;
    }
    if (b.enraged) wind *= 0.74;
    b.action = name; b.actT = 0; b.flags = {}; b.stage = 0;
    b.state = 'windup'; b.stateT = 0; b.stateDur = wind; b.windDur = wind;
  }
  function endBossAction(b, act) {
    b.action = null; b.state = 'idle'; b.stateT = 0; b.stage = 0; b.flags = {};
    b.windDur = 0.7;
    var cd;
    if (act === 'slam') cd = b.phase === 2 ? 0.46 : 0.66;
    else if (act === 'eruption') cd = b.phase === 2 ? 0.50 : 0.68;
    else if (act === 'charge') cd = 0.58;
    else if (act === 'scythe') cd = 0.50;
    else if (act === 'summon') cd = 0.50;
    else if (act === 'shadowStrike') cd = 0.56;
    else if (act === 'triple') cd = 0.56;
    else if (act === 'tide') cd = 0.66;
    else cd = 0.66;
    if (b.enraged) cd *= 0.68;
    b.cd = cd * rand(0.92, 1.08);
  }
  function colossusSlam(b) {
    var cx = b.x + b.facing * 130;
    spawnRing(cx, 195, '#ff8a2a', 0.5, 8, true);
    spawnRing(cx, 130, '#ffe0a8', 0.36, 4, true);
    spawnRing(cx, 250, '#ff5a1f', 0.56, 3, true);
    spawnArc(cx, 46, 1, 235, 0, Math.PI, '#ffb347', 10, 0.32, { vr: 120 });
    spawnArc(cx, 46, -1, 235, 0, Math.PI, '#ffb347', 10, 0.32, { vr: 120 });
    spawnImpact(cx, 26, '#ffd27a', 150);
    spawnDust(cx, 16);
    spawnSparkFan(cx, 32, b.facing, '#ffd27a', 18, 1.5);
    spawnBurst(cx, 30, '#ff8a2a', 20, 1.5);
    spawnPetal(cx, 52, '#ffbe5a', b.phase === 2 ? 10 : 5, 280);
    setShake(14);
    sfx('shield'); sfx('explosion', { vol: 0.5 });
    if (Math.abs(player.x - cx) < 172 && player.y < 105) hitPlayer(b.def.dmg || 20, { fromX: cx, knock: 460, src: 'slam' });
    var spd = b.phase === 2 ? 385 : 340;
    spawnShockwave(b, 1, spd, 15, 1.9, '#ff8a2a', cx + 28);
    spawnShockwave(b, -1, spd, 15, 1.9, '#ff8a2a', cx - 28);
    // 二阶段余震：额外一圈延迟熔岩喷发，逼玩家走位/跳跃
    if (b.phase === 2 && arena) {
      spawnHazard({ x: clamp(player.x, arena.left + 60, arena.right - 60), radius: 92, delay: 0.62, dmg: 16, color: '#ff8a2a', dodgeByJump: true, kind: 'blast' });
    }
    if (b.phase === 2 && addsAlive() === 0 && game.t - (b.lastAddT || -99) > 6.5) {
      b.lastAddT = game.t;
      summonBossAdds(b, 'bomber', 2);
    }
  }
  function colossusEruption(b) {
    var pa = arena;
    if (!pa) return;
    var xs = [player.x, player.x - 235, player.x + 235];
    if (b.phase === 2) xs.push(clamp(player.x + (player.x < pa.center ? 250 : -250), pa.left + 60, pa.right - 60));
    var seen = [];
    for (var i = 0; i < xs.length; i++) {
      var x = clamp(xs[i], pa.left + 56, pa.right - 56);
      var dup = false;
      for (var j = 0; j < seen.length; j++) if (Math.abs(seen[j] - x) < 80) dup = true;
      if (dup) continue;
      seen.push(x);
      spawnHazard({ x: x, radius: 90, delay: 0.64 + i * 0.07, dmg: 17, color: '#ff8a2a', dodgeByJump: true, kind: 'blast' });
      if (b.phase === 2) spawnHazard({ x: x, radius: 70, delay: 0.98 + i * 0.075, dmg: 13, color: '#ff5a1f', dodgeByJump: true, kind: 'blast' });
      spawnRing(x, 105, '#ff9a3c', 0.34, 3, true);
    }
    spawnRing(b.x, 250, '#ff8a2a', 0.46, 5, true);
    spawnRing(b.x, 320, '#ff5a1f', 0.55, 4, true);
    spawnBurst(b.x, 200, '#ffb23c', 20, 1.4);
    spawnSparkFan(b.x, 210, b.facing, '#ffd27a', 18, 1.9);
    spawnPetal(b.x, 190, '#ff8a2a', 10, 280);
    setShake(8);
    sfx('bossRoar');
  }
  function updateColossusAction(b, dt) {
    var act = b.action;
    if (!act) return;
    if (b.state === 'windup') {
      b.stateT += dt;
      if (b.stateT >= b.stateDur) {
        if (act === 'slam') {
          b.state = 'attack'; b.stateT = 0; b.stateDur = 0.30;
          colossusSlam(b);
        } else if (act === 'eruption') {
          b.state = 'attack'; b.stateT = 0; b.stateDur = 0.32;
          colossusEruption(b);
        } else if (act === 'charge') {
          b.state = 'charge'; b.stateT = 0; b.stateDur = 0.48;
          b.windDir = player.x >= b.x ? 1 : -1; b.facing = b.windDir; b.chargeHit = false;
          sfx('bossRoar');
          spawnDust(b.x, 10); setShake(5);
        }
      }
      return;
    }
    if (b.state === 'attack') {
      b.stateT += dt;
      if (b.stateT >= b.stateDur) {
        b.state = 'recover'; b.stateT = 0;
        b.stateDur = act === 'slam' ? (b.phase === 2 ? 0.56 : 0.70) : (b.phase === 2 ? 0.52 : 0.64);
      }
      return;
    }
    if (b.state === 'charge') {
      b.stateT += dt;
      b.x += b.facing * (b.phase === 2 ? 650 : 580) * dt;
      // 冲锋拖尾：火星与二阶段熔岩残影
      b.trailT = (b.trailT || 0) + dt;
      if (b.trailT >= 0.055) {
        b.trailT = 0;
        spawnBurst(b.x - b.facing * 55, 54, '#ff9a3c', 3, 0.9);
        spawnPetal(b.x - b.facing * 80, 44, '#ffbe5a', 1, 120);
        if (b.phase === 2) spawnArc(b.x - b.facing * 45, 66, -b.facing, 92, -0.3, 0.3, '#ff7a2a', 8, 0.2, { vr: 80 });
      }
      if (!b.chargeHit && Math.abs(player.x - b.x) < b.halfW + 22 && player.y < 145) {
        b.chargeHit = true;
        hitPlayer(24, { fromX: b.x, knock: 500, src: 'charge' });
        spawnImpact(player.x, 90, '#ffd27a', 120);
        spawnBurst(player.x, 90, '#ff8a2a', 16, 1.4);
        setShake(15); addHitstop(0.06);
      }
      var edge = arena ? (b.x <= arena.left + 150 || b.x >= arena.right - 105) : false;
      if (edge) {
        b.x = clamp(b.x, arena ? arena.left + 150 : 0, arena ? arena.right - 105 : levelLength());
        b.state = 'stun'; b.stateT = 0; b.stateDur = 0.88;
        addPopup(b.x, 280, '撞墙硬直', '#ffe27a', 30, 'crit');
        spawnRing(b.x, 190, '#ffd27a', 0.45, 6, true);
        spawnDust(b.x, 18); setShake(14); sfx('shield');
      } else if (b.stateT >= b.stateDur) {
        if (!b.chargeHit) {
          b.state = 'stun'; b.stateT = 0; b.stateDur = 0.78;
          addPopup(b.x, 280, '落空硬直', '#ffe27a', 28, 'crit');
          setShake(6);
        } else {
          b.state = 'recover'; b.stateT = 0; b.stateDur = 0.38;
        }
      }
      return;
    }
    if (b.state === 'stun') {
      b.stateT += dt;
      if (b.stateT >= b.stateDur) endBossAction(b, act);
      return;
    }
    if (b.state === 'recover') {
      b.stateT += dt;
      if (b.stateT >= b.stateDur) endBossAction(b, act);
    }
  }
  function nightmareScythe(b, i) {
    var dir = b.facing;
    var heavy = i === 2;
    var reach = heavy ? 320 : 270;
    var dmg = heavy ? 17 : 13;
    if (b.enraged) dmg += 2;
    var a = i === 0 ? [-1.55, 0.35] : i === 1 ? [0.85, -1.35] : heavy ? [-2.0, 1.05] : [0.45, -1.1];
    spawnArc(b.x + dir * 26, 142, dir, reach * 0.8, a[0], a[1], '#ff5470', heavy ? 30 : 24, 0.3, { vr: 360 });
    spawnArc(b.x + dir * 26, 142, dir, reach * 0.8 + 34, a[0] + 0.08, a[1] - 0.06, '#b273ff', b.enraged ? 14 : 10, 0.28, { vr: 260 });
    spawnArc(b.x + dir * 26, 142, dir, reach * 0.8 - 30, a[0] + 0.15, a[1] - 0.12, '#ffffff', 4, 0.22, { vr: 220 });
    spawnLine(b.x + dir * 30, 120, dir, reach, -0.24 + (i % 3) * 0.24, '#ff7aa2', 7, 0.22);
    spawnPetal(b.x + dir * 80, 130, b.enraged ? '#ff3b57' : '#ff7aa2', b.enraged ? 9 : 5, 280);
    if (b.enraged) {
      spawnInkPuff(b.x + dir * 42, 128, 'rgba(90,30,120,.42)', 6, 10, 190);
      spawnRing(b.x + dir * 36, 125, '#b273ff', 0.26, 3, true);
    }
    setShake(heavy ? 10 : 7);
    sfx('slash', { vol: heavy ? 0.72 : 0.55 });
    var dx = (player.x - b.x) * dir;
    if (dx > -60 && dx < reach && player.y < 205) hitPlayer(dmg, { fromX: b.x, knock: i === 2 ? 420 : 320, src: 'scythe' });
  }
  function nightmareSummon(b) {
    if (!arena) return;
    var n = Math.min(2, Math.max(0, 2 - addsAlive()));
    if (n > 0) summonBossAdds(b, 'wolf', n);
    spawnRing(b.x, 190, '#b273ff', 0.42, 5, true);
    spawnInkPuff(b.x, 120, 'rgba(70,40,130,.55)', 14, 13, 240);
    spawnArc(b.x, 150, 1, 150, 0, TAU, '#b273ff', 8, 0.3, { vr: 100 });
    spawnRing(b.x, 250, '#6f4bd1', 0.5, 4, true);
    spawnPetal(b.x, 140, '#b273ff', 8, 240);
    setShake(5); sfx('ink');
  }
  function nightmareTriple(b) {
    if (!arena) return;
    var xs = [player.x, player.x - 215, player.x + 215];
    if (b.enraged) xs.push(player.x + (player.x < arena.center ? 280 : -280));
    for (var i = 0; i < xs.length; i++) {
      var x = clamp(xs[i], arena.left + 60, arena.right - 60);
      spawnHazard({ x: x, radius: 96, delay: 0.46 + i * 0.06, dmg: 19, color: '#c58cff', dodgeByJump: false, kind: 'slash' });
      spawnArc(x, 90, i % 2 ? -1 : 1, 80, -1.4, 0.9, '#c58cff', 12, 0.34, { vr: 240 });
      spawnRing(x, 120, '#ff3b57', 0.32, 3, true);
    }
    spawnInkPuff(b.x, 160, 'rgba(160,110,255,.45)', 14, 13, 240);
    spawnRing(b.x, 240, '#b273ff', 0.38, 5, true);
    spawnPetal(b.x, 150, '#c58cff', 10, 280);
    setShake(7); sfx('warn');
  }
  function shadowStrikeHit(b) {
    var dir = b.facing;
    spawnLine(b.x + dir * 20, 120, dir, 290, 0, '#ff3b57', 16, 0.3);
    spawnLine(b.x + dir * 20, 120, dir, 260, -0.2, '#ffffff', 5, 0.26);
    spawnArc(b.x, 120, dir, 170, -1.35, 0.95, '#ff5470', 26, 0.3, { vr: 340 });
    spawnArc(b.x, 120, dir, 135, -1.2, 0.8, '#b273ff', 12, 0.28, { vr: 260 });
    spawnPetal(b.x + dir * 60, 110, '#ff7aa2', 9, 320);
    spawnInkPuff(b.x, 110, 'rgba(50,20,90,.5)', 8, 11, 180);
    spawnRing(b.x + dir * 30, 118, '#ff3b57', 0.36, 5, true);
    spawnArc(b.x + dir * 22, 120, dir, 210, -1.2, 1.0, '#ff9fbb', 8, 0.26, { vr: 300 });
    if (b.enraged) spawnBurst(b.x + dir * 50, 130, '#ff3b57', 12, 1.2);
    setShake(10);
    sfx('slash', { vol: 0.75 });
    var dx = (player.x - b.x) * dir;
    if (dx > -70 && dx < 245 && player.y < 200) hitPlayer(23, { fromX: b.x, knock: 420, src: 'shadowStrike' });
  }
  function updateNightmareAction(b, dt) {
    var act = b.action;
    if (!act) return;
    if (act === 'shadowStrike') {
      b.stateT += dt;
      if (b.stage === 0) {
        // 第一次前摇：准备遁入墨影
        if (b.stateT >= b.stateDur) {
          b.hidden = true; b.invuln = true; b.state = 'vanish'; b.stage = 1; b.stateT = 0; b.stateDur = 0.4;
          spawnInkPuff(b.x, 140, 'rgba(60,35,110,.6)', 16, 14, 240);
          spawnRing(b.x, 150, '#b273ff', 0.42, 5, true);
          sfx('ink'); setShake(4);
        }
        return;
      }
      if (b.stage === 1) {
        if (b.stateT >= b.stateDur) {
          var side = player.x < (arena ? arena.center : player.x) ? 1 : -1;
          var tx = player.x + side * 205;
          if (tx < (arena ? arena.left + 100 : 0) || tx > (arena ? arena.right - 110 : 9000)) tx = player.x - side * 205;
          b.x = clamp(tx, arena ? arena.left + 100 : 30, arena ? arena.right - 110 : levelLength() - 30);
          b.facing = player.x >= b.x ? 1 : -1;
          b.hidden = false; b.invuln = false;
          b.state = 'windup'; b.stage = 2; b.stateT = 0; b.stateDur = 0.26; b.windDur = 0.26;
          spawnInkPuff(b.x, 140, 'rgba(40,20,70,.65)', 18, 14, 260);
          spawnRing(b.x, 130, '#ff3b57', 0.34, 5, true);
          spawnArc(b.x, 130, b.facing, 210, -1.3, 0.9, '#ff3b57', 14, 0.24, { vr: 200 });
          setShake(7); sfx('ink');
        }
        return;
      }
      if (b.stage === 2) {
        if (b.stateT >= b.stateDur) {
          b.state = 'attack'; b.stage = 3; b.stateT = 0; b.stateDur = 0.32;
          shadowStrikeHit(b);
        }
        return;
      }
      if (b.stage === 3) {
        if (b.stateT >= b.stateDur) { b.state = 'recover'; b.stage = 4; b.stateT = 0; b.stateDur = 0.45; }
        return;
      }
      if (b.stage === 4) {
        if (b.stateT >= b.stateDur) endBossAction(b, 'shadowStrike');
        return;
      }
      return;
    }
    b.stateT += dt;
    if (b.state === 'windup') {
      if (b.stateT >= b.stateDur) {
        if (act === 'scythe') {
          b.state = 'attack'; b.stateT = 0; b.stateDur = 0.94; b.flags = { hits: [false, false, false, false] };
        } else if (act === 'summon') {
          nightmareSummon(b);
          b.state = 'recover'; b.stateT = 0; b.stateDur = 0.5;
        } else if (act === 'triple') {
          nightmareTriple(b);
          b.state = 'attack'; b.stateT = 0; b.stateDur = 0.4;
        } else if (act === 'tide') {
          b.state = 'attack'; b.stateT = 0; b.stateDur = 0.95; b.flags = { w1: false, w2: false };
        }
      }
      return;
    }
    if (b.state === 'attack') {
      if (act === 'scythe') {
        var times = b.enraged ? [0.06, 0.28, 0.50, 0.72] : [0.06, 0.35, 0.64];
        for (var i = 0; i < times.length; i++) {
          if (!b.flags.hits[i] && b.stateT >= times[i]) { b.flags.hits[i] = true; nightmareScythe(b, i); }
        }
      } else if (act === 'tide') {
        if (!b.flags.w1 && b.stateT >= 0.05) { b.flags.w1 = true; spawnTide(b); }
        if (!b.flags.w2 && b.stateT >= 0.58) { b.flags.w2 = true; spawnTide(b); }
      }
      if (b.stateT >= b.stateDur) {
        b.state = 'recover'; b.stateT = 0;
        b.stateDur = act === 'scythe' ? 0.48 : act === 'triple' ? 0.60 : act === 'tide' ? 0.54 : 0.58;
      }
      return;
    }
    if (b.state === 'recover') {
      if (b.stateT >= b.stateDur) endBossAction(b, act);
    }
  }
  function updateBoss(b, dt) {
    if (!b) return;
    b.flash = Math.max(0, b.flash - dt);
    b.animT = game.t;
    if (b.dying || b.dead) {
      b.deathT += dt;
      return;
    }
    if (b.state === 'intro' || b.state === 'phase') return;
    if (ultSeq) {
      // 奥义演出期间 Boss 停止行动，并解除瞬移/无敌等招式状态
      b.action = null; b.stage = 0; b.flags = {};
      b.hidden = false; b.vanishing = false; b.invuln = false;
      b.state = 'idle'; b.stateT = 0;
      return;
    }
    if (player.state === 'dead' || winT > 0 || pendingOver > 0) return;
    if (b.action) { updateBossAction(b, dt); return; }
    if (b.cd > 0) b.cd -= dt;
    bossIdleMove(b, dt);
    if (b.cd <= 0 && !cine) chooseBossAction(b);
  }
  function updateBossAction(b, dt) {
    if (b.kind === 'colossus') updateColossusAction(b, dt);
    else updateNightmareAction(b, dt);
  }

  /* ---------------- 弹幕 / 延迟爆炸 / 拾取 ---------------- */
  function updateEnemyProjectiles(dt) {
    for (var i = eprojs.length - 1; i >= 0; i--) {
      var p = eprojs[i];
      if (!p) { eprojs.splice(i, 1); continue; }
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.gravity) p.vy -= p.gravity * dt;
      if (p.kind === 'shock' || p.kind === 'tide') p.y = 0;
      if (p.life <= 0 || p.y < -10) { eprojs.splice(i, 1); continue; }
      var bounds = arena ? [arena.left - 80, arena.right + 90] : [0, levelLength()];
      if (p.x < bounds[0] || p.x > bounds[1]) { eprojs.splice(i, 1); continue; }
      if (p.spin) p.angle += p.spin * dt;
      if (player && player.state !== 'dead' && playerBodyHit(p)) {
        var hit = hitPlayer(p.dmg, { fromX: p.x, knock: p.knock || 240, src: p.kind });
        if (hit) {
          if (p.kind !== 'shock' && p.kind !== 'tide') {
            spawnBurst(p.x, p.y || 40, p.color || '#ffffff', 8, 0.9);
            eprojs.splice(i, 1);
          } else {
            setShake(8);
            spawnBurst(p.x, 30, p.color || '#ffb23c', 12, 1.2);
          }
        }
      }
    }
  }
  function updatePlayerProjectiles(dt) {
    for (var i = pprojs.length - 1; i >= 0; i--) {
      var p = pprojs[i];
      if (!p) { pprojs.splice(i, 1); continue; }
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) { pprojs.splice(i, 1); continue; }
      // 拖尾
      if (p.kind === 'wind') {
        if (Math.random() < 0.9) spawnParticle({ kind: 'spark', x: p.x + rand(-10, 10), y: p.y + rand(-14, 14), vx: -p.vx * 0.12 + rand(-40, 40), vy: rand(-30, 40), g: 60, drag: 2, size: rand(2, 4.5), life: rand(0.16, 0.3), color: p.color, add: true });
        if (Math.random() < 0.5) spawnArc(p.x - Math.sign(p.vx) * 20, p.y, Math.sign(p.vx), 26, -1.0, 1.0, p.color, 5, 0.16, { vr: 100 });
      } else if (p.kind === 'star') {
        if (Math.random() < 0.8) spawnParticle({ kind: 'dot', x: p.x - p.vx * 0.012, y: p.y + rand(-6, 6), vx: -p.vx * 0.04, vy: rand(-20, 20), g: 0, drag: 2, size: rand(2, 5), life: rand(0.14, 0.26), color: p.color2 || p.color, add: true });
      } else if (Math.random() < 0.35) {
        spawnParticle({ kind: 'dot', x: p.x, y: p.y, vx: -p.vx * 0.02, vy: 0, g: 0, drag: 2, size: 1.8, life: 0.14, color: p.color, add: true });
      }
      var removed = false;
      var dirSign = Math.sign(p.vx) || 1;
      // 敌人
      for (var j = enemies.length - 1; j >= 0; j--) {
        var e = enemies[j];
        if (!e || e.dead || e.vanishing || p.hits[e.uid]) continue;
        if (Math.abs(p.x - e.x) > e.halfW + p.r + 12) continue;
        if (p.y < e.y - 36 || p.y > e.y + e.h + 36) continue;
        p.hits[e.uid] = true;
        var crit = p.forceCrit || Math.random() < (p.critChance || 0);
        var opts = { crit: crit, critMul: p.critMul || 1.6, heavy: !!p.heavy, knock: p.knock || 200, hitstop: p.hitstop || 0.03, shake: p.heavy ? 6 : 3, dir: dirSign, srcX: player.x, skill: !!p.skill, ult: !!p.ult, weapon: 'bow' };
        damageEnemy(e, p.dmg, opts);
        if (p.pierce > 0) p.pierce--; else { removed = true; break; }
      }
      if (!removed && boss && bossIsAlive() && !p.hits.boss) {
        var b = boss;
        if (Math.abs(p.x - b.x) <= b.halfW + p.r + 24 && p.y > b.y - 70 && p.y < b.y + b.h + 70) {
          p.hits.boss = true;
          var critB = p.forceCrit || Math.random() < (p.critChance || 0);
          damageBoss(b, p.dmg, { crit: critB, critMul: p.critMul || 1.6, heavy: !!p.heavy, knock: p.knock || 200, hitstop: p.hitstop || 0.03, shake: p.heavy ? 7 : 4, dir: dirSign, srcX: player.x, skill: !!p.skill, ult: !!p.ult, weapon: 'bow' });
          if (p.pierce > 0) p.pierce--; else removed = true;
        }
      }
      if (removed) { pprojs.splice(i, 1); continue; }
      if (p.x < (arena ? arena.left - 120 : -100) || p.x > (arena ? arena.right + 120 : levelLength() + 100)) { pprojs.splice(i, 1); continue; }
    }
  }
  function updateHazards(dt) {
    for (var i = hazards.length - 1; i >= 0; i--) {
      var h = hazards[i];
      h.t += dt;
      if (h.t >= h.delay) {
        var alive = player && player.state !== 'dead';
        var hit = false;
        if (alive) {
          var dx = Math.abs(player.x - h.x);
          if (dx <= h.radius + 14 && (h.dodgeByJump === false || player.y < 78)) hit = hitPlayer(h.dmg, { fromX: h.x, knock: 300, src: h.kind });
        }
        if (h.kind === 'slash') {
          spawnArc(h.x, 90, 1, h.radius, -1.7, 1.4, h.color || '#c58cff', 24, 0.34, { vr: 320 });
          spawnArc(h.x, 90, -1, h.radius, -1.4, 1.6, '#ff7aa2', 10, 0.3, { vr: 240 });
          spawnLine(h.x, 90, 1, h.radius, -0.1, '#ffffff', 6, 0.26);
          spawnImpact(h.x, 80, h.color || '#c58cff', 110);
          sfx('slash', { vol: 0.65 });
        } else {
          spawnRing(h.x, h.radius, h.color || '#ff8a2a', 0.45, 7, true);
          spawnRing(h.x, h.radius * 0.55, '#ffffff', 0.3, 4, true);
          spawnImpact(h.x, 24, h.color || '#ff8a2a', 120);
          spawnBurst(h.x, 30, h.color || '#ff8a2a', 16, 1.4);
          spawnDust(h.x, 10);
          sfx('explosion', { vol: 0.55 });
        }
        setShake(11); addHitstop(0.035);
        hazards.splice(i, 1);
      }
    }
  }
  function updatePickups(dt) {
    for (var i = pickups.length - 1; i >= 0; i--) {
      var p = pickups[i];
      p.life -= dt;
      p.vy -= 700 * dt;
      p.y += p.vy * dt;
      if (p.y < 18) { p.y = 18; p.vy = 0; }
      if (p.life <= 0) { pickups.splice(i, 1); continue; }
      if (player && player.state !== 'dead' && Math.abs(player.x - p.x) < 42 && player.y < 120) {
        var heal = 14;
        var before = player.hp;
        player.hp = Math.min(player.maxHp, player.hp + heal);
        var gained = player.hp - before;
        addPopup(player.x, player.y + 160, '+' + (gained || 0), '#6cffb0', 28, 'heal');
        spawnHealBurst(p.x, 40, '#57f2a2');
        spawnRing(p.x, 50, '#6cffb0', 0.36, 3, true);
        sfx('heal');
        pickups.splice(i, 1);
      }
    }
  }

  /* ======================================================================
     第三部分 A：关卡流程 / 相机 / 主循环辅助
     ====================================================================== */
  function createPlayer(cfg, x, energy) {
    return {
      cfg: cfg, id: cfg.id, x: x, y: 0, vx: 0, vy: 0, facing: 1, grounded: true,
      hp: cfg.hp, maxHp: cfg.hp, energy: clamp(energy || 0, 0, 100),
      state: 'idle', stateT: 0, stateDur: 0.3, attackIndex: 0, comboIndex: 0, comboGrace: 0,
      attackBuffer: 0, hitDone: false, chainAt: 0, hitAt: 0, skillCD: 0, dodgeCD: 0,
      invuln: 0, airJumps: 1, skillHit: false, skillStartX: 0, skillVx: 0, skillVxDur: 0,
      dodgeDir: 1, flash: 0
    };
  }
    /* ---------------- 甲虫编队与切换 ---------------- */
  function buildParty(startHeroId, startEnergy) {
    var baseEnergy = Math.max(INITIAL_ULT_ENERGY, clamp(startEnergy || 0, 0, 100));
    party = STG.HEROES.map(function (h) {
      var isStart = h.id === startHeroId;
      return { id: h.id, hp: h.hp, maxHp: h.hp, energy: isStart ? baseEnergy : INITIAL_ULT_ENERGY, down: false, skillCD: 0, dodgeCD: 0 };
    });
    activeSlot = 0;
    for (var i = 0; i < party.length; i++) if (party[i].id === startHeroId) { activeSlot = i; break; }
    heroId = party[activeSlot].id;
    heroCfg = HERO_MAP[heroId];
    return heroCfg;
  }
  function syncActiveSlot() {
    var slot = party[activeSlot];
    if (!slot || !player) return;
    slot.hp = Math.max(0, player.hp);
    slot.energy = clamp(player.energy, 0, 100);
    slot.skillCD = player.skillCD || 0;
    slot.dodgeCD = player.dodgeCD || 0;
    slot.down = player.state === 'dead' || slot.hp <= 0;
  }
  function nextAliveSlot(from) {
    for (var n = 1; n < party.length; n++) {
      var i = (from + n) % party.length;
      var s = party[i];
      if (s && !s.down && s.hp > 0) return i;
    }
    return -1;
  }
  function applyHeroHud() {
    var hud = $('hud');
    if (!hud || !heroCfg) return;
    hud.style.setProperty('--accent', heroCfg.accent);
    hud.style.setProperty('--accent2', heroCfg.accent2 || '#ffd978');
    $('hudGlyph').textContent = heroCfg.glyph;
    $('hudHero').textContent = heroCfg.name;
    $('hudRole').textContent = heroCfg.role;
  }
  function buildPartyBar() {
    var box = $('partyBar');
    if (!box) return;
    box.innerHTML = '';
    partyCache = [];
    STG.HEROES.forEach(function (h, i) {
      var rgb = hexToRgb(h.accent);
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'party-slot';
      b.dataset.slot = String(i);
      b.title = '切换至 ' + h.name + ' · ' + h.title + '（' + (i + 1) + '）';
      b.style.setProperty('--accent', h.accent);
      b.style.setProperty('--accent2', h.accent2 || '#ffd978');
      b.style.setProperty('--accent-line', 'rgba(' + rgb.join(',') + ',.5)');
      b.style.setProperty('--accent-glow', 'rgba(' + rgb.join(',') + ',.2)');
      b.style.setProperty('--accent-soft', 'rgba(' + rgb.join(',') + ',.08)');
      b.innerHTML = '<span class="ps-key">' + (i + 1) + '</span><span class="ps-glyph">' + h.glyph + '</span>' +
        '<span class="ps-main"><b>' + h.name + '</b><i class="ps-hp"><em style="width:100%"></em></i></span>';
      // 用 pointerdown 而不是 click：左手按住摇杆移动时，右手第二根手指点角色卡，
      // 浏览器在多点触控抬起后不会可靠地合成 click（实测按住摇杆时点角色无反应）。
      b.addEventListener('pointerdown', function (ev) {
        if (ev.button !== undefined && ev.button !== 0) return;
        ev.preventDefault();
        ensureAudio();
        if (mode === 'playing') {
          if (!switchHeroSlot(i)) sfx('ui', { vol: 0.3 });
        }
      });
      box.appendChild(b);
    });
  }
  function updatePartyBar() {
    var box = $('partyBar');
    if (!box) return;
    var nodes = box.children;
    for (var i = 0; i < nodes.length; i++) {
      var b = nodes[i];
      var h = STG.HEROES[i];
      if (!h) continue;
      var slot = party[i] || { hp: h.hp, maxHp: h.hp, energy: 0, down: false };
      var active = i === activeSlot;
      var live = active && player ? player : null;
      var hp = live ? live.hp : slot.hp;
      var maxHp = live ? live.maxHp : (slot.maxHp || h.hp);
      var en = live ? live.energy : (slot.energy || 0);
      var down = live ? (live.state === 'dead' || live.hp <= 0) : (slot.down || slot.hp <= 0);
      var cache = partyCache[i] || (partyCache[i] = { fill: null });
      if (cache.active !== active) { cache.active = active; b.classList.toggle('active', active); }
      var dnow = !!down;
      if (cache.down !== dnow) { cache.down = dnow; b.classList.toggle('down', dnow); }
      var ready = !down && en >= 100;
      if (cache.ready !== ready) { cache.ready = ready; b.classList.toggle('ready', ready); }
      if (!cache.fill) cache.fill = b.querySelector('.ps-hp em');
      var w = (down ? 0 : clamp(hp / maxHp * 100, 0, 100)).toFixed(1) + '%';
      if (cache.w !== w) { cache.w = w; if (cache.fill) cache.fill.style.width = w; }
      var aria = h.name + (down ? ' 已倒下' : (active ? ' 当前甲虫' : ' 点击切换')) + '，能量 ' + Math.floor(en);
      if (cache.aria !== aria) { cache.aria = aria; b.setAttribute('aria-label', aria); }
    }
  }
  function createSwitchPlayer(targetSlot, old, opts) {
    var slot = party[targetSlot];
    var cfg = HERO_MAP[slot.id];
    var p = createPlayer(cfg, old.x, slot.energy || 0);
    p.hp = Math.max(1, Math.min(cfg.hp, slot.hp > 0 ? slot.hp : cfg.hp));
    p.energy = clamp(slot.energy || 0, 0, 100);
    p.x = old.x; p.y = old.y || 0; p.vx = old.vx || 0; p.vy = old.vy || 0;
    p.facing = old.facing || 1;
    p.grounded = old.grounded !== false;
    p.airJumps = old.airJumps != null ? old.airJumps : 1;
    p.skillCD = slot.skillCD || 0;
    p.dodgeCD = slot.dodgeCD || 0;
    p.invuln = Math.max(old.invuln || 0, opts && opts.auto ? 1.05 : 0.42);
    p.state = p.grounded ? 'idle' : (p.vy > 0 ? 'jump' : 'air');
    p.stateT = 0; p.stateDur = 0.3;
    p.flash = 0;
    return p;
  }
  function switchHeroSlot(idx, opts) {
    opts = opts || {};
    if (!level || !player || !party.length) return false;
    if (idx < 0 || idx >= party.length || idx === activeSlot) return false;
    if (ultSeq || winT > 0 || pendingOver > 0) return false;
    if (cine && !opts.auto) return false;
    if (!opts.auto) {
      if (mode !== 'playing' || player.state === 'dead') return false;
      if (switchCD > 0) { showToast('切换冷却中', 650); sfx('ui', { vol: 0.22 }); return false; }
    }
    var slot = party[idx];
    if (!slot || slot.down || slot.hp <= 0) {
      if (!opts.auto) showToast('该甲虫已倒下', 950);
      return false;
    }
    var old = player;
    syncActiveSlot();
    var oldCfg = heroCfg;
    var oldX = old.x, oldFacing = old.facing || 1;
    // 留影与切换气流
    spawnGhostFromPlayer(old, 0.26);
    spawnRing(oldX, 92, oldCfg.accent, 0.36, 4, true);
    spawnInkPuff(oldX, 78, rgba(oldCfg.accent, 0.34), 7, 9, 150);
    for (var i = 0; i < 10; i++) {
      var a = (i / 10) * TAU;
      spawnParticle({ kind: 'spark', x: oldX, y: 70 + rand(-20, 20), vx: Math.cos(a) * rand(160, 360), vy: Math.sin(a) * rand(120, 300) + 60, g: 220, drag: 1.6, size: rand(2, 4), life: rand(0.2, 0.36), color: i % 2 ? oldCfg.accent : oldCfg.accent2, add: true });
    }
    player = createSwitchPlayer(idx, old, opts);
    activeSlot = idx;
    heroId = slot.id;
    heroCfg = HERO_MAP[heroId];
    selectedHeroId = heroId;
    pressed.attack = pressed.jump = pressed.skill = pressed.dodge = pressed.ult = false;
    held.attack = false; held.jump = false;
    applyHeroHud();
    spawnRing(player.x, 58, heroCfg.accent2 || '#ffffff', 0.28, 2.6, true);
    spawnSparkFan(player.x + player.facing * 18, 84, player.facing, heroCfg.accent2 || '#ffffff', 8, 1.25);
    spawnDust(player.x, 3);
    screenFlash(heroCfg.accent, opts.auto ? 0.12 : 0.06, 0.22);
    setShake(opts.auto ? 7.5 : 3.2);
    if (opts.auto) sfx('ink', { vol: 0.55 }); else { sfx('dash', { vol: 0.34 }); sfx('ui', { vol: 0.34 }); }
    switchCD = opts.auto ? 0.32 : SWITCH_CD;
    if (save) { save.heroId = heroId; persistSave(); }
    if (!opts.auto) showToast('切换甲虫 · ' + heroCfg.name, 820);
    return true;
  }
  function flattenWave(wave) {
    var list = [];
    for (var i = 0; i < wave.length; i++) {
      var sp = wave[i];
      for (var n = 0; n < (sp.n || 1); n++) list.push({ type: sp.type, elite: !!sp.elite, variant: sp.variant || null, name: sp.name || null });
    }
    return list;
  }
  function aliveEnemyCount() {
    var n = 0;
    for (var i = 0; i < enemies.length; i++) if (enemies[i] && !enemies[i].dead) n++;
    return n;
  }
  function formatTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function buildRoute() {
    var box = $('routeMarkers');
    if (!box) return;
    box.innerHTML = '';
    routeMarkCache = null;
    uiCache.marks = null;
    level.encounters.forEach(function (enc, i) {
      var m = document.createElement('span');
      m.className = 'rmark';
      m.dataset.enc = String(i);
      m.style.left = (enc.at * 100).toFixed(2) + '%';
      m.title = '遭遇 ' + (i + 1);
      box.appendChild(m);
    });
    if (level.boss) {
      var bm = document.createElement('span');
      bm.className = 'rmark boss';
      bm.dataset.boss = '1';
      bm.style.left = (level.boss.at * 100).toFixed(2) + '%';
      bm.title = level.boss.name;
      box.appendChild(bm);
    } else {
      var em = document.createElement('span');
      em.className = 'rmark';
      em.dataset.exit = '1';
      em.style.left = '97.5%';
      em.title = '出口';
      box.appendChild(em);
    }
  }
  function buildBossTicks() {
    var box = $('bossTicks');
    if (!box) return;
    box.innerHTML = '';
    if (!boss) return;
    var marks = [];
    if (boss.phase2Hp > 0 && boss.phase2Hp < boss.maxHp) marks.push({ hp: boss.phase2Hp, enrage: false });
    if (boss.enrageHp > 0 && boss.enrageHp < boss.maxHp) marks.push({ hp: boss.enrageHp, enrage: true });
    marks.forEach(function (m) {
      var t = document.createElement('i');
      t.className = 'boss-tick' + (m.enrage ? ' enrage' : '');
      t.style.left = (clamp(m.hp / boss.maxHp, 0, 1) * 100).toFixed(2) + '%';
      box.appendChild(t);
    });
  }
  function startLevel(idx, hid, opts) {
    opts = opts || {};
    heroId = HERO_MAP[hid] ? hid : 'qinglan';
    heroCfg = HERO_MAP[heroId];
    levelIndex = clamp(idx | 0, 0, LEVELS.length - 1);
    level = LEVELS[levelIndex];
    if (!isLevelUnlocked(levelIndex) && !opts.ignoreLock) {
      level = null;
      showBanner('SEALED · 锁链封印', '下卷尚未解锁', '通关上卷《墨门长夜》后，锁链才会断开', 'locked', 1350);
      return false;
    }
    selectedHeroId = heroId;
    selectedLevelIndex = levelIndex;
    enemies.length = 0; eprojs.length = 0; pprojs.length = 0; hazards.length = 0; pickups.length = 0; particles.length = 0; popups.length = 0; slashes.length = 0;
    fxQueue.length = 0; ghosts.length = 0; ultSeq = null;
    boss = null; bossDefeated = false; arena = null; encounterActive = null; cine = null;
    hitstop = 0; slowmoT = 0; pendingOver = 0; winT = 0; bossDeath = null;
    levelTime = 0; damageTaken = 0; kills = 0; comboCount = 0; comboTimer = 0; maxCombo = 0;
    nextEncounter = opts.cpIndex != null ? clamp(opts.cpIndex | 0, 0, level.encounters.length) : 0;
    checkpointIndex = nextEncounter;
    var startX = 360;
    if (opts.cpX != null && opts.cpX > 0 && !opts.fresh) startX = clamp(opts.cpX, 60, level.length - 60);
    currentAct = sectionIndexAtX(level, startX);
    actFade = 0;
    switchCD = 0;
    checkpointX = startX;
    checkpointEnergy = opts.cpEnergy != null ? clamp(opts.cpEnergy, 0, 100) : INITIAL_ULT_ENERGY;
    exitGate = (!level.boss && level.exit) ? { x: level.length - 210, triggerX: level.length - 300 } : null;
    buildParty(heroId, checkpointEnergy);
    // 初始能量下限 50：新关卡、读档继续、从检查点复活，当前角色与未出场角色都至少带 50 点能量
    var startEnergy = Math.max(INITIAL_ULT_ENERGY, Math.round(checkpointEnergy));
    checkpointEnergy = startEnergy;
    player = createPlayer(heroCfg, startX, startEnergy);
    player.invuln = 1.0;
    game.t = game.t || 0;
    viewW = W / zoom;
    cam.x = clamp(player.x - viewW * 0.35, 0, Math.max(0, level.length - viewW));
    cam.shake = 0; cam.shakeX = 0; cam.shakeY = 0;
    mode = 'playing';
    $('titleScreen').classList.add('hidden');
    $('gameOver').classList.add('hidden');
    $('levelClear').classList.add('hidden');
    $('settings').classList.add('hidden');
    $('exitScreen').classList.add('hidden');
    $('hud').classList.remove('hidden');
    $('controls').classList.remove('hidden');
    $('bossBar').classList.add('hidden');
    $('combo').classList.remove('show');
    resetInput();
    buildPartyBar();
    applyHeroHud();
    $('levelLabel').textContent = '第 ' + level.num + ' 关';
    $('levelName').textContent = level.name;
    var actEl = $('actTag');
    if (actEl) {
      var sec0 = currentSection();
      actEl.textContent = (currentAct === 0 ? '上幕' : '下幕') + ' · ' + sec0.name;
    }
    buildRoute();
    perfWin.t = 0; perfWin.n = 0; perfWin.lock = 1.2;
    // 存档（当前关卡与检查点）
    save = { heroId: heroId, levelIndex: levelIndex, cpIndex: checkpointIndex, cpX: checkpointX, cpEnergy: checkpointEnergy };
    persistSave();
    if (STG.audio) {
      var ap = STG.audio.unlock();
      if (ap && ap.then) ap.then(function () { updateAudioStatus(); }, function () {});
      STG.audio.setMusicVolume(settings.music && !muted ? 0.8 : 0);
      STG.audio.setSfxVolume(settings.sfx && !muted ? 0.95 : 0);
      if (settings.music && !muted) { STG.audio.startMusic(currentSection().music || level.music); STG.audio.setIntensity(0); } else STG.audio.stopMusic();
      setTimeout(audioStartHint, 900);
    }
    showBanner('第 ' + level.num + ' 关 · ' + (level.en || ''), level.name, level.subtitle, 'level', 1500);
    safeUpdateTitleBits();
  }
  function safeUpdateTitleBits() {
    var cont = $('btnContinue');
    if (cont && save) {
      var sl = LEVELS[save.levelIndex];
      cont.classList.remove('hidden');
      cont.textContent = '继续上次：第 ' + sl.num + ' 关 · ' + sl.name + (save.cpIndex > 0 ? '（检查点）' : '');
    }
  }
  function respawnFromCheckpoint() {
    if (!level || !player) return;
    var ci = checkpointIndex, cx = checkpointX, ce = checkpointEnergy;
    startLevel(levelIndex, heroId, { cpIndex: ci, cpX: cx, cpEnergy: ce });
  }
  function goTitle() {
    mode = 'title';
    cine = null; hitstop = 0; slowmoT = 0; pendingOver = 0; winT = 0; bossDeath = null;
    resetInput();
    stopMusic();
    $('hud').classList.add('hidden');
    $('controls').classList.add('hidden');
    $('gameOver').classList.add('hidden');
    $('levelClear').classList.add('hidden');
    $('settings').classList.add('hidden');
    $('exitScreen').classList.add('hidden');
    $('bossBar').classList.add('hidden');
    $('combo').classList.remove('show');
    hideBanner();
    cleanupUltimate();
    var cut = $('ultCutin'); if (cut) cut.classList.remove('show');
    document.body.classList.remove('cutin-on');
    var mc2 = $('moveCall'); if (mc2) mc2.classList.remove('show');
    $('titleScreen').classList.remove('hidden');
    if (save && LEVELS[save.levelIndex]) {
      selectedLevelIndex = save.levelIndex;
      selectedHeroId = (save.heroId && HERO_MAP[save.heroId]) ? save.heroId : heroId;
    } else {
      selectedHeroId = heroId; selectedLevelIndex = levelIndex;
    }
    updateTitleUI();
  }
  function endLevel() {
    if (!level || mode !== 'playing') return;
    cleanupUltimate();
    mode = 'levelclear';
    resetInput();
    $('controls').classList.add('hidden');
    $('bossBar').classList.add('hidden');
    $('combo').classList.remove('show');
    hideBanner();
    var wasFinal = levelIndex >= LEVELS.length - 1;
    var nextIdx = wasFinal ? levelIndex : levelIndex + 1;
    if (!wasFinal) unlockLevel(nextIdx);
    save = { heroId: heroId, levelIndex: nextIdx, cpIndex: 0, cpX: 0, cpEnergy: 0 };
    persistSave();
    sfx('clear');
    if (STG.audio) STG.audio.setMusicVolume(settings.music && !muted ? 0.3 : 0);
    screenFlash('#ffffff', 0.35, 0.6);
    $('clearTitle').textContent = wasFinal ? '十门尽破' : level.name + ' · 通关';
    $('clearSub').textContent = wasFinal ? '无面之王的王座化为飞灰，最后一道墨线归于寂静。' : (level.boss ? (level.boss.type === 'colossus' ? '熔核巨像沉入炉底，下卷《无面王座》的锁链已经断开。' : '墨妖之王已伏诛，通往下一关的闸门已经打开。') : '出口闸门已通过，下一段墨线正在延伸。');
    $('clearStats').innerHTML =
      '<div class="stat"><b>' + formatTime(levelTime) + '</b><span>通关用时</span></div>' +
      '<div class="stat"><b>' + maxCombo + '</b><span>最高连击</span></div>' +
      '<div class="stat"><b>' + kills + '</b><span>击破墨妖</span></div>' +
      '<div class="stat"><b>' + Math.round(damageTaken) + '</b><span>承受伤害</span></div>';
    $('btnNext').classList.toggle('hidden', wasFinal);
    $('levelClear').classList.remove('hidden');
    if (STG.audio) STG.audio.setIntensity(0);
  }

  /* ---------------- 遭遇与 Boss 入场 ---------------- */
  function beginEncounter(index, enc, tx) {
    if (arena || encounterActive) return;
    var L = level.length;
    var center = clamp(tx + viewW * 0.12, viewW / 2, L - viewW / 2);
    var left = center - viewW / 2, right = center + viewW / 2;
    if (left < 0) { left = 0; right = Math.min(L, viewW); }
    if (right > L) { right = L; left = Math.max(0, L - viewW); }
    center = (left + right) / 2;
    arena = { type: 'encounter', index: index, center: center, left: left, right: right };
    encounterActive = { index: index, enc: enc, waves: enc.waves, waveIndex: -1, waveDelay: 0.4 };
    player.x = clamp(player.x, arena.left + 34, arena.right - 34);
    if (!settings.music) { /* 无声也可进行 */ }
    sfx('warn');
    showToast('墨妖封锁了前路 · 共 ' + enc.waves.length + ' 波', 1100);
    spawnRing(player.x, 130, sectionAccent(), 0.45, 4, true);
  }
  function spawnWave(encounter, waveIndex) {
    if (!arena) return;
    var specs = flattenWave(encounter.waves[waveIndex]);
    var n = specs.length;
    var side = player.x > arena.center ? -1 : 1;
    for (var i = 0; i < n; i++) {
      var frac = n === 1 ? 0.72 : 0.55 + (i * 0.36) / (n - 1);
      var x = side > 0 ? arena.left + viewW * frac : arena.right - viewW * frac;
      x = clamp(x + rand(-16, 16), arena.left + 46, arena.right - 46);
      var sp = specs[i];
      spawnEnemy(sp.type, x, { elite: sp.elite, variant: sp.variant, name: sp.name, cd: rand(0.55, 1.15) + i * 0.08 });
    }
    if (n > 0) sfx('warn');
  }
  function updateEncounterFlow(dt) {
    if (!encounterActive || !arena) return;
    if (encounterActive.waveDelay > 0) { encounterActive.waveDelay -= dt; return; }
    if (aliveEnemyCount() > 0) return;
    if (encounterActive.waveIndex + 1 < encounterActive.waves.length) {
      encounterActive.waveIndex++;
      spawnWave(encounterActive, encounterActive.waveIndex);
      encounterActive.waveDelay = 0.34;
    } else {
      finishEncounter();
    }
  }
  function finishEncounter() {
    if (!encounterActive || !arena) return;
    var idx = encounterActive.index;
    var ar = arena;
    var px = clamp(player.x, 60, level.length - 60);
    arena = null;
    encounterActive = null;
    nextEncounter = Math.min(level.encounters.length, idx + 1);
    checkpointIndex = nextEncounter;
    checkpointX = px;
    checkpointEnergy = Math.round(clamp(player.energy, 0, 100));
    save = { heroId: heroId, levelIndex: levelIndex, cpIndex: checkpointIndex, cpX: checkpointX, cpEnergy: checkpointEnergy };
    persistSave();
    showToast('区域肃清 · 检查点已保存', 1600);
    sfx('checkpoint');
    screenFlash('#57f2a2', 0.07, 0.32);
    spawnRing(player.x, 90, '#57f2a2', 0.55, 3, true);
    spawnHealBurst(player.x, 50, '#6cffb0');
    // 镜头缓动解除
    void ar;
  }
  function beginBossEncounter() {
    if (!level.boss || boss || arena) return;
    var def = level.boss;
    var L = level.length;
    var tx = def.at * L;
    var center = clamp(tx + viewW * 0.08, viewW / 2, L - viewW / 2);
    var left = center - viewW / 2, right = center + viewW / 2;
    if (left < 0) { left = 0; right = Math.min(L, viewW); }
    if (right > L) { right = L; left = Math.max(0, L - viewW); }
    center = (left + right) / 2;
    arena = { type: 'boss', center: center, left: left, right: right };
    player.x = clamp(player.x, arena.left + 34, arena.right - 34);
    var b = createBoss(def, arena);
    bossDefeated = false;
    b.state = 'intro'; b.stateT = 0; b.stateDur = 1.35; b.invuln = true;
    cam.x = clamp(arena.left, 0, Math.max(0, L - viewW));
    buildBossTicks();
    $('bossBar').classList.remove('hidden');
    sfx('bossRoar');
    screenFlash('#ff5c5f', 0.16, 0.5);
    setShake(9);
    spawnInkPuff(b.x, 170, 'rgba(70,30,100,.55)', 22, 16, 300);
    spawnRing(b.x, 360, def.type === 'colossus' ? '#ff8a2a' : '#b273ff', 0.7, 8, true);
    showBanner('BOSS · ' + (def.en || ''), def.name, def.type === 'colossus' ? '终局 · 熔炉之主' : '终章 · 无面之王', 'boss', 1400);
    if (STG.audio) STG.audio.setIntensity(1);
    cine = {
      t: 0, dur: 1.45, type: 'bossIntro',
      onEnd: function () {
        if (!boss || boss.dead) return;
        boss.state = 'idle'; boss.stateT = 0; boss.invuln = false; boss.cd = 0.8;
      }
    };
  }

  /* ---------------- 主更新 ---------------- */
  function updateParticles(dt) {
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      if (p.vx) p.x += p.vx * dt;
      if (p.vy) p.y += p.vy * dt;
      if (p.g) p.vy -= p.g * dt;
      if (p.drag) { var f = Math.exp(-p.drag * dt); p.vx *= f; p.vy *= f; }
      if (p.vr) p.r += p.vr * dt;
      if (p.spin) p.rot += p.spin * dt;
      if ((p.kind === 'rock' || p.kind === 'shard') && p.y <= 0 && p.vy < 0) {
        p.y = 0;
        p.vy = -p.vy * (p.kind === 'shard' ? 0.3 : 0.36);
        p.vx *= p.kind === 'shard' ? 0.56 : 0.62;
        p.spin *= 0.5;
        if (Math.abs(p.vy) < 90) { p.vy = 0; p.g = 0; p.vx *= 0.7; p.drag = Math.max(p.drag, 5); }
      }
    }
  }
  function updatePopups(dt) {
    for (var i = popups.length - 1; i >= 0; i--) {
      var p = popups[i];
      p.life -= dt;
      if (p.life <= 0) { popups.splice(i, 1); continue; }
      p.y += p.vy * dt;
      p.vy -= 160 * dt;
      p.x += p.vx * dt;
    }
  }
  function updateCamera(dt) {
    if (!level || !player) return;
    viewW = W / zoom;
    var L = level.length;
    var target;
    if (arena) target = arena.left;
    else target = player.x - viewW * 0.37 + player.facing * 62;
    target = clamp(target, 0, Math.max(0, L - viewW));
    cam.x += (target - cam.x) * (1 - Math.exp(-(ultSeq ? 12 : 8) * dt));
    cam.x = clamp(cam.x, 0, Math.max(0, L - viewW));
    cam.shake *= Math.exp(-9 * dt);
    if (cam.shake < 0.08) cam.shake = 0;
    cam.shakeX = (Math.random() * 2 - 1) * cam.shake;
    cam.shakeY = (Math.random() * 2 - 1) * cam.shake * 0.72;
  }
  function updateActProgress(dt) {
    if (actFade > 0) actFade = Math.max(0, actFade - dt * 1.15);
    if (!level || !player || !level.sections || level.sections.length < 2) return;
    if (ultSeq || arena || boss || cine || winT > 0) return;
    var idx = sectionIndexAtX(level, player.x);
    if (idx === currentAct) return;
    currentAct = clamp(idx, 0, level.sections.length - 1);
    var sec = currentSection();
    actFade = 0.86;
    showBanner('第 ' + level.num + ' 关 · ' + (currentAct === 0 ? '上幕' : '下幕') + ' · ' + (sec.en || ''), sec.name, sec.subtitle || '', 'level', 1700);
    if (STG.audio && settings.music && !muted) {
      STG.audio.startMusic(sec.music || level.music);
      STG.audio.setIntensity(level.boss && boss ? 1 : 0);
    }
    sfx('ink', {});
    screenFlash(sectionAccent(), 0.07, 0.32);
  }
  function updateSim(dt) {
    if (!level || !player) return;
    game.t += dt;
    levelTime += dt;
    if (comboTimer > 0) { comboTimer -= dt; if (comboTimer <= 0) comboCount = 0; }
    updatePlayer(dt);
    updateUltSequence(dt);
    updateFxQueue(dt);
    updateGhosts(dt);
    updateActProgress(dt);
    // 触发遭遇 / Boss / 出口
    if (!ultSeq && !arena && !boss && !encounterActive) {
      if (nextEncounter < level.encounters.length) {
        var enc = level.encounters[nextEncounter];
        var tx = enc.at * level.length;
        if (player.x >= tx) beginEncounter(nextEncounter, enc, tx);
      }
      if (!arena && !boss && level.boss && nextEncounter >= level.encounters.length) {
        var btx = level.boss.at * level.length;
        if (player.x >= btx) beginBossEncounter();
      }
      if (!arena && !boss && exitGate && nextEncounter >= level.encounters.length && player.x >= exitGate.triggerX) {
        endLevel();
        return;
      }
    }
    updateEncounterFlow(dt);
    if (mode !== 'playing') return;
    updateBoss(boss, dt);
    updateEnemies(dt);
    updateEnemyProjectiles(dt);
    updatePlayerProjectiles(dt);
    updateHazards(dt);
    updatePickups(dt);
    updateParticles(dt);
    updatePopups(dt);
  }
  function updateWorldTimers(dtReal) {
    updateBossDeath(dtReal);
    if (pendingOver > 0) {
      pendingOver -= dtReal;
      if (pendingOver <= 0 && mode === 'playing') showGameOverOverlay();
    }
    if (winT > 0) {
      winT -= dtReal;
      if (winT <= 0 && mode === 'playing') endLevel();
    }
  }
  function syncGameMode() { game.mode = mode; }
  function updateDOM() {
    syncGameMode();
    if (!level || !player || mode === 'title' || mode === 'exit') return;
    var p = player, cfg = p.cfg, c = uiCache;
    // 只在数值变化时写 DOM，避免每帧刷新样式/文本持续触发样式计算
    var el = c.hpFill || (c.hpFill = $('hpFill'));
    var hpW = clamp(p.hp / p.maxHp * 100, 0, 100).toFixed(1) + '%';
    if (c.hpW !== hpW) { c.hpW = hpW; el.style.width = hpW; }
    el = c.hpText || (c.hpText = $('hpText'));
    var hpTxt = Math.max(0, Math.ceil(p.hp)) + ' / ' + p.maxHp;
    if (c.hpTxt !== hpTxt) { c.hpTxt = hpTxt; el.textContent = hpTxt; }
    el = c.energyFill || (c.energyFill = $('energyFill'));
    var enW = clamp(p.energy, 0, 100).toFixed(1) + '%';
    if (c.enW !== enW) { c.enW = enW; el.style.width = enW; }
    el = c.energyText || (c.energyText = $('energyText'));
    var enTxt = '能量 ' + Math.floor(p.energy);
    if (c.enTxt !== enTxt) { c.enTxt = enTxt; el.textContent = enTxt; }
    updatePartyBar();
    var actEl = c.actTag || (c.actTag = $('actTag'));
    if (actEl) {
      var secNow = currentSection();
      var actTxt = (currentAct === 0 ? '上幕' : '下幕') + ' · ' + secNow.name;
      if (c.actTxt !== actTxt) { c.actTxt = actTxt; actEl.textContent = actTxt; }
    }
    var sRing = c.skillRing || (c.skillRing = $('skillRing'));
    var sFrac = clamp(p.skillCD / (cfg.skill.cd || 4), 0, 1);
    var sStr = sFrac.toFixed(3), sOn = sFrac > 0.002;
    if (c.sFrac !== sStr) { c.sFrac = sStr; sRing.style.setProperty('--cd', sStr); }
    if (c.sOn !== sOn) { c.sOn = sOn; sRing.classList.toggle('on', sOn); }
    var skillBtn = c.skillBtn || (c.skillBtn = document.querySelector('.act-skill'));
    var dimS = p.skillCD > 0.04;
    if (skillBtn && c.dimS !== dimS) { c.dimS = dimS; skillBtn.classList.toggle('dim', dimS); }
    var dodgeBtn = c.dodgeBtn || (c.dodgeBtn = document.querySelector('.act-dodge'));
    var dimD = p.dodgeCD > 0.04;
    if (dodgeBtn && c.dimD !== dimD) { c.dimD = dimD; dodgeBtn.classList.toggle('dim', dimD); }
    var uRing = c.ultRing || (c.ultRing = $('ultRing'));
    var eFrac = clamp(p.energy / 100, 0, 1);
    var eStr = eFrac.toFixed(3);
    if (c.enRing !== eStr) { c.enRing = eStr; uRing.style.setProperty('--en', eStr); }
    var uBtn = c.ultBtn || (c.ultBtn = document.querySelector('.act-ult'));
    if (uBtn) {
      var ready = p.energy >= 100;
      if (c.uReady !== ready) { c.uReady = ready; uBtn.classList.toggle('ready', ready); uBtn.classList.toggle('dim', !ready); }
    }
    var pct = clamp(p.x / level.length * 100, 0, 100).toFixed(2) + '%';
    if (c.routePct !== pct) {
      c.routePct = pct;
      (c.routeFill || (c.routeFill = $('routeFill'))).style.width = pct;
      (c.routeDot || (c.routeDot = $('routeDot'))).style.left = pct;
    }
    if (!routeMarkCache) routeMarkCache = document.querySelectorAll('.rmark');
    var marks = routeMarkCache;
    for (var i = 0; i < marks.length; i++) {
      var m = marks[i], done = false;
      if (m.dataset.enc != null) done = Number(m.dataset.enc) < nextEncounter;
      else if (m.dataset.boss != null) done = bossDefeated || (boss && boss.dead);
      else if (m.dataset.exit != null) done = mode === 'levelclear';
      var doneStr = done ? '1' : '0';
      if (m.dataset.done !== doneStr) { m.dataset.done = doneStr; m.classList.toggle('done', !!done); }
    }
    var showBoss = !!(boss && !boss.dead && (mode === 'playing' || mode === 'paused'));
    $('bossBar').classList.toggle('hidden', !showBoss);
    if (showBoss) {
      el = c.bossName || (c.bossName = $('bossName'));
      if (c.bossNameTxt !== boss.name) { c.bossNameTxt = boss.name; el.textContent = boss.name; }
      el = c.bossTitle || (c.bossTitle = $('bossTitle'));
      if (c.bossTitleTxt !== boss.title) { c.bossTitleTxt = boss.title; el.textContent = boss.title; }
      var phaseTxt = '第一阶段';
      if (boss.kind === 'colossus') phaseTxt = boss.phase >= 2 ? '第二阶段 · 核心过载' : '第一阶段';
      else phaseTxt = boss.phase >= 2 ? (boss.enraged ? '狂暴 · 第三阶段' : '第二阶段 · 无面之潮') : '第一阶段';
      el = c.bossPhase || (c.bossPhase = $('bossPhase'));
      if (c.bossPhaseTxt !== phaseTxt) { c.bossPhaseTxt = phaseTxt; el.textContent = phaseTxt; }
      el = c.bossFill || (c.bossFill = $('bossFill'));
      var bossW = clamp(boss.hp / boss.maxHp * 100, 0, 100).toFixed(1) + '%';
      if (c.bossW !== bossW) { c.bossW = bossW; el.style.width = bossW; }
    }
    var comboEl = c.combo || (c.combo = $('combo'));
    if (comboCount >= 2 && comboTimer > 0 && mode === 'playing') {
      if (comboEl.dataset.n !== String(comboCount)) {
        comboEl.innerHTML = '<b>' + comboCount + '</b><span>连击</span>';
        comboEl.dataset.n = String(comboCount);
      }
      if (!comboEl.classList.contains('show')) comboEl.classList.add('show');
    } else {
      if (comboEl.classList.contains('show')) comboEl.classList.remove('show');
      if (comboEl.dataset.n !== '') comboEl.dataset.n = '';
    }
  }

  /* ======================================================================
     第三部分 B：渲染辅助 / 标题场景 / 世界场景
     ====================================================================== */
  var AH = STG.art && STG.art.helpers ? STG.art.helpers : null;
  var AP = AH ? AH.P : function () {};
  var AL = AH ? AH.L : function () {};
  var ACur = AH ? AH.C : function () {};
  var AGr = AH ? AH.G : function () {};
  function rrPath(c, x, y, w, h, r) {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function drawStarPath(c, x, y, r, points, inner) {
    c.beginPath();
    for (var i = 0; i < points * 2; i++) {
      var rr = i % 2 === 0 ? r : r * (inner == null ? 0.42 : inner);
      var a = -Math.PI / 2 + i * Math.PI / points;
      if (i === 0) c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      else c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    c.closePath();
  }
  function drawTitleScene() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var lv = LEVELS[selectedLevelIndex] || LEVELS[0];
    var hero = HERO_MAP[selectedHeroId] || STG.HEROES[0];
    var time = performance.now() / 1000;
    var camX = 320 + ((time * 24) % 1900);
    var th = STG.world.drawTheme(lv.theme, ctx, W, H, groundY, camX, zoom, time);
    STG.world.drawGround(ctx, W, H, groundY, camX, zoom, time, th.acc, th.acc2);
    var sx = W * (W / Math.max(1, H) > 1.58 ? 0.79 : 0.76);
    var sy = groundY + H * 0.03;
    var s = zoom * 1.36;
    // 环境光晕
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var rg = ctx.createRadialGradient(sx, sy - 86 * s, 10, sx, sy - 86 * s, 250 * s);
    rg.addColorStop(0, rgba(hero.accent, 0.16));
    rg.addColorStop(0.45, rgba(hero.accent, 0.055));
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    // 地台光
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var fg = ctx.createLinearGradient(sx - 190 * s, 0, sx + 190 * s, 0);
    fg.addColorStop(0, 'rgba(0,0,0,0)');
    fg.addColorStop(0.5, rgba(hero.accent, 0.24));
    fg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = fg;
    ctx.fillRect(sx - 190 * s, sy + 1, 380 * s, 2.2);
    ctx.restore();
    // 影子
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(1, 0.32);
    var sg = ctx.createRadialGradient(0, 0, 8, 0, 0, 82 * s);
    sg.addColorStop(0, 'rgba(0,0,0,0.55)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(0, 0, 82 * s, 0, TAU); ctx.fill();
    ctx.restore();
    // 甲虫英雄
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(-s, s);
    var fake = { cfg: hero, id: hero.id, x: 0, y: 0, vx: 0, vy: 0, facing: 1, grounded: true, state: 'idle', stateT: time, stateDur: 1, animT: time };
    STG.art.drawHero(ctx, fake, time);
    ctx.restore();
    // 悬浮光尘
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 26; i++) {
      var t = time * 0.34 + i * 1.91;
      var px = W * 0.5 + ((i * 137.7 + Math.sin(t) * 26) % (W * 0.52));
      var pp = ((i * 73.3 + time * 26 * (0.5 + (i % 3) * 0.25)) % (H * 0.78));
      var py = groundY - pp;
      var al = 0.1 + 0.11 * (0.5 + 0.5 * Math.sin(t * 2.2 + i));
      ctx.fillStyle = i % 3 === 0 ? rgba(hero.accent2 || '#ffffff', al) : rgba(hero.accent, al);
      ctx.beginPath();
      ctx.arc(px, py, 1.1 + (i % 3) * 0.7, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
  function drawPhaseTint(time) {
    if (!boss || boss.phase < 2) return;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var colossus = boss.kind === 'colossus';
    var g = ctx.createLinearGradient(0, 0, 0, H);
    if (colossus) {
      g.addColorStop(0, 'rgba(255,110,34,0.24)');
      g.addColorStop(0.5, 'rgba(255,90,24,0.08)');
      g.addColorStop(1, 'rgba(255,110,34,0.19)');
    } else {
      g.addColorStop(0, 'rgba(52,20,104,0.36)');
      g.addColorStop(0.5, 'rgba(30,10,62,0.16)');
      g.addColorStop(1, 'rgba(52,20,104,0.32)');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    if (colossus) {
      for (var j = 0; j < 34; j++) {
        var ex = ((j * 149 + time * 30 * (0.5 + (j % 3) * 0.3)) % (W + 80)) - 40;
        var ey = H - ((j * 97 + time * 92 * (0.4 + (j % 4) * 0.24)) % (H * 0.84));
        var a = 0.12 + 0.1 * Math.sin(time * 3.2 + j);
        ctx.fillStyle = 'rgba(255,150,60,' + a.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(ex, ey, 1.4 + (j % 3), 0, TAU); ctx.fill();
      }
    } else {
      for (var i = 0; i < 46; i++) {
        var sp = 520 + (i % 5) * 110;
        var x = ((i * 137.7 + time * sp * 0.22) % (W + 140)) - 70;
        var y = ((i * 83.3 + time * sp * 0.68) % (H + 100)) - 50;
        ctx.strokeStyle = i % 4 === 0 ? 'rgba(190,140,255,0.35)' : 'rgba(70,40,140,0.48)';
        ctx.lineWidth = i % 3 === 0 ? 2.2 : 1.3;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 11, y + 32); ctx.stroke();
      }
      var pulse = boss.enraged ? 0.5 + 0.5 * Math.sin(time * 7) : 0.3 + 0.2 * Math.sin(time * 2.4);
      var eg = ctx.createRadialGradient(W * 0.5, H * 0.48, Math.min(W, H) * 0.28, W * 0.5, H * 0.48, Math.max(W, H) * 0.68);
      eg.addColorStop(0, 'rgba(0,0,0,0)');
      eg.addColorStop(1, 'rgba(' + (boss.enraged ? '255,40,70' : '120,60,200') + ',' + (0.12 * pulse + 0.08).toFixed(3) + ')');
      ctx.fillStyle = eg;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }
  function drawExitGate(time, acc) {
    if (!exitGate) return;
    var gx = exitGate.x;
    var A1 = acc || '#57f2a2';
    var A2 = '#ffd978';
    ctx.save();
    ctx.translate(gx, 0);
    // 地面光
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var lg = ctx.createRadialGradient(0, -20, 10, 0, -20, 190);
    lg.addColorStop(0, rgba(A1, 0.2));
    lg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.ellipse(0, 0, 190, 45, 0, 0, TAU); ctx.fill();
    ctx.restore();
    // 门柱
    AP(ctx, 'M -86 0 L -64 0 L -58 -190 L -84 -200 Z', AGr(ctx, -84, -200, -58, 0, [[0, '#dce7f0'], [0.25, '#7a8b9a'], [0.58, '#344351'], [0.85, '#17202a'], [1, '#080c11']]), INK, 4.5, {});
    AP(ctx, 'M 64 0 L 86 0 L 84 -200 L 58 -190 Z', AGr(ctx, 58, -200, 84, 0, [[0, '#dce7f0'], [0.25, '#7a8b9a'], [0.58, '#344351'], [0.85, '#17202a'], [1, '#080c11']]), INK, 4.5, {});
    // 横梁（鸟居）
    AP(ctx, 'M -116 -210 L 116 -210 L 104 -188 L -104 -188 Z', AGr(ctx, 0, -210, 0, -188, [[0, '#e7f1f8'], [0.35, '#8396a6'], [0.7, '#334355'], [1, '#0d151e']]), INK, 4.5, {});
    AP(ctx, 'M -104 -190 L 104 -190 L 94 -176 L -94 -176 Z', AGr(ctx, 0, -190, 0, -176, [[0, '#b7c6d3'], [0.5, '#556778'], [1, '#14202c']]), INK, 3.4, {});
    // 门柱发光纹
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = A1; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-72, -12); ctx.lineTo(-68, -172); ctx.moveTo(72, -12); ctx.lineTo(68, -172); ctx.stroke();
    ctx.strokeStyle = A2; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(-92, -190); ctx.lineTo(92, -190); ctx.stroke();
    // 传送门
    var cy = -96;
    var rg = ctx.createRadialGradient(0, cy, 4, 0, cy, 74);
    rg.addColorStop(0, 'rgba(255,255,255,0.5)');
    rg.addColorStop(0.32, rgba(A1, 0.32));
    rg.addColorStop(0.76, rgba(A1, 0.12));
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(0, cy, 78, 0, TAU); ctx.fill();
    ctx.strokeStyle = A1; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, cy, 65, 0, TAU); ctx.stroke();
    ctx.strokeStyle = A2; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, cy, 54, time * 0.9, time * 0.9 + 4.3); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, cy, 44, -time * 1.2, -time * 1.2 + 2.6); ctx.stroke();
    for (var i = 0; i < 5; i++) {
      var a = time * 0.7 + i * TAU / 5;
      ctx.strokeStyle = rgba(A2, 0.55);
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 24, cy + Math.sin(a) * 24); ctx.lineTo(Math.cos(a + 0.4) * 50, cy + Math.sin(a + 0.4) * 50); ctx.stroke();
    }
    ctx.restore();
    // 门上标记
    ctx.save();
    ctx.font = '700 30px "STKaiti","KaiTi",serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(6,12,16,0.7)';
    ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineJoin = 'round';
    ctx.strokeText('出口', 0, -246);
    ctx.fillStyle = '#f8fff4';
    ctx.fillText('出口', 0, -246);
    ctx.restore();
    // 地面法阵
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = rgba(A1, 0.45);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, 112, 30, 0, 0, TAU); ctx.stroke();
    ctx.strokeStyle = rgba(A2, 0.3);
    ctx.beginPath(); ctx.ellipse(0, 0, 86, 22, 0, 0, TAU); ctx.stroke();
    ctx.restore();
    ctx.restore();
  }
  function drawGroundTelegraphs(time) {
    for (var i = 0; i < hazards.length; i++) {
      var h = hazards[i];
      var prog = clamp(h.t / h.delay, 0, 1);
      var r = h.radius;
      var a = 0.22 + 0.45 * prog;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // 地面填充
      ctx.fillStyle = rgba(h.color, 0.08 + 0.15 * prog);
      ctx.beginPath(); ctx.ellipse(h.x, 0, r, r * 0.37, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba(h.color, a);
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.ellipse(h.x, 0, r, r * 0.37, 0, 0, TAU); ctx.stroke();
      ctx.strokeStyle = rgba('#ffffff', 0.55);
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(h.x, 0, r - 7, (r - 7) * 0.35, 0, 0, TAU); ctx.stroke();
      // 进度环
      ctx.strokeStyle = h.color;
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(h.x, 0, r * 0.8, (r * 0.8) * 0.34, 0, -Math.PI / 2, -Math.PI / 2 + TAU * prog); ctx.stroke();
      ctx.restore();
      if (h.kind === 'slash') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        var hgt = 230;
        var grad = ctx.createLinearGradient(0, -hgt, 0, 0);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(0.8, rgba(h.color, 0.22 + 0.2 * prog));
        grad.addColorStop(1, rgba(h.color, 0.5 * prog));
        ctx.fillStyle = grad;
        ctx.fillRect(h.x - 8, -hgt, 16, hgt);
        ctx.strokeStyle = rgba(h.color, 0.4 + 0.4 * prog);
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(h.x - 70, -12); ctx.lineTo(h.x + 70, -12); ctx.stroke();
        ctx.restore();
      }
    }
  }
  function drawEnemyTelegraphs(time) {
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (!e || e.dead || e.spawnT > 0) continue;
      if (e.state === 'windup' && (e.kind === 'archer' || e.kind === 'mage')) {
        var prog = clamp(e.stateT / e.stateDur, 0, 1);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.25 + 0.5 * prog;
        ctx.strokeStyle = enemyAccent(e);
        ctx.lineWidth = 1.8;
        ctx.setLineDash([12, 12]);
        ctx.beginPath();
        if (e.kind === 'archer') {
          ctx.moveTo(e.x + e.facing * 30, -78);
          ctx.lineTo(e.x + e.facing * 520, -78);
        } else {
          ctx.moveTo(e.x + e.facing * 36, -82);
          ctx.lineTo(player.x, -(player.y + 66));
        }
        ctx.stroke();
        ctx.setLineDash([]);
        if (e.kind === 'archer') {
          ctx.fillStyle = rgba(enemyAccent(e), 0.7);
          ctx.beginPath();
          ctx.moveTo(e.x + e.facing * 528, -78);
          ctx.lineTo(e.x + e.facing * 512, -85);
          ctx.lineTo(e.x + e.facing * 512, -71);
          ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }
      if (e.kind === 'bomber' && e.fuse > 0) {
        var maxF = e.elite ? 0.68 : 0.8;
        var pr = clamp(1 - e.fuse / maxF, 0, 1);
        var rad = (e.elite ? 132 : 116) * (0.35 + 0.65 * pr);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = rgba('#ff5a2a', 0.08 + 0.12 * pr);
        ctx.beginPath(); ctx.ellipse(e.x, 0, rad, rad * 0.36, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = rgba('#ffb23c', 0.5 + 0.4 * Math.sin(time * 22));
        ctx.lineWidth = 2.6;
        ctx.setLineDash([8, 8]);
        ctx.beginPath(); ctx.ellipse(e.x, 0, rad, rad * 0.36, 0, 0, TAU); ctx.stroke();
        ctx.restore();
      }
      if (e.kind === 'brute' && e.state === 'windup') {
        var p2 = clamp(e.stateT / e.stateDur, 0, 1);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.2 + 0.3 * p2;
        ctx.strokeStyle = enemyAccent(e); ctx.lineWidth = 2.4; ctx.setLineDash([10, 9]);
        ctx.beginPath(); ctx.ellipse(e.x + e.facing * 70, 0, 110, 38, 0, 0, TAU); ctx.stroke();
        ctx.restore();
      }
    }
  }
  function drawBossTelegraphs(time) {
    if (!boss || boss.dead || boss.hidden) return;
    var b = boss;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (b.kind === 'colossus') {
      if (b.action === 'slam' && b.state === 'windup') {
        var pr = clamp(b.stateT / b.stateDur, 0, 1);
        var cx = b.x + b.facing * 130;
        ctx.fillStyle = 'rgba(255,138,42,' + (0.08 + 0.16 * pr).toFixed(3) + ')';
        ctx.beginPath(); ctx.ellipse(cx, 0, 170, 58, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,180,80,' + (0.4 + 0.45 * pr).toFixed(3) + ')';
        ctx.lineWidth = 3.4; ctx.setLineDash([13, 10]);
        ctx.beginPath(); ctx.ellipse(cx, 0, 170, 58, 0, 0, TAU); ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(255,217,122,.6)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(cx, 0, 170 * pr, 58 * pr, 0, 0, TAU); ctx.stroke();
      }
      if (b.action === 'charge' && b.state === 'windup') {
        var p2 = clamp(b.stateT / b.stateDur, 0, 1);
        var dir = player.x >= b.x ? 1 : -1;
        var edge = dir > 0 ? arena.right - 105 : arena.left + 150;
        ctx.strokeStyle = 'rgba(255,180,90,' + (0.25 + 0.35 * p2).toFixed(3) + ')';
        ctx.lineWidth = 3; ctx.setLineDash([16, 12]);
        ctx.beginPath(); ctx.moveTo(b.x + dir * 110, -8); ctx.lineTo(edge, -8); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(255,138,42,' + (0.06 + 0.1 * p2).toFixed(3) + ')';
        ctx.fillRect(Math.min(b.x + dir * 110, edge), -12, Math.abs(edge - (b.x + dir * 110)), 12);
      }
    } else {
      var dir2 = b.facing;
      if (b.action === 'scythe' && b.state === 'windup') {
        var p3 = clamp(b.stateT / b.stateDur, 0, 1);
        ctx.strokeStyle = 'rgba(255,84,112,' + (0.25 + 0.4 * p3).toFixed(3) + ')';
        ctx.lineWidth = 3; ctx.setLineDash([12, 10]);
        ctx.beginPath(); ctx.moveTo(b.x, -8); ctx.lineTo(b.x + dir2 * 320, -8); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(255,59,87,' + (0.05 + 0.1 * p3).toFixed(3) + ')';
        ctx.beginPath(); ctx.ellipse(b.x + dir2 * 190, -100, 210, 110, 0, 0, TAU); ctx.fill();
      }
      if (b.action === 'shadowStrike' && b.state === 'windup' && b.stateDur <= 0.31) {
        ctx.fillStyle = 'rgba(255,59,87,0.1)';
        ctx.beginPath(); ctx.ellipse(player.x, 0, 230, 62, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,90,120,.6)'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.ellipse(player.x, 0, 230, 62, 0, 0, TAU); ctx.stroke();
      }
      if (b.action === 'tide' && b.state === 'windup') {
        var p4 = clamp(b.stateT / b.stateDur, 0, 1);
        ctx.strokeStyle = 'rgba(178,115,255,' + (0.3 + 0.35 * p4).toFixed(3) + ')';
        ctx.lineWidth = 3; ctx.setLineDash([14, 12]);
        ctx.beginPath(); ctx.ellipse(arena.right - 40, 0, 120, 34, 0, 0, TAU); ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    ctx.restore();
  }
  function drawPickups(time) {
    for (var i = 0; i < pickups.length; i++) {
      var p = pickups[i];
      var bob = Math.sin(time * 3.2 + p.phase) * 4;
      var y = -p.y - bob;
      ctx.save();
      ctx.translate(p.x, y);
      ctx.globalCompositeOperation = 'lighter';
      var gl = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
      gl.addColorStop(0, 'rgba(110,255,180,.5)');
      gl.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gl;
      ctx.beginPath(); ctx.arc(0, 0, 34, 0, TAU); ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.translate(p.x, y);
      ctx.fillStyle = 'rgba(6,20,14,.92)';
      ctx.strokeStyle = '#6cffb0'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, 13, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#6cffb0';
      rrPath(ctx, -2.6, -8, 5.2, 16, 2); ctx.fill();
      rrPath(ctx, -8, -2.6, 16, 5.2, 2); ctx.fill();
      ctx.restore();
    }
  }
  function drawPlayerProjectiles() {
    for (var i = 0; i < pprojs.length; i++) {
      var p = pprojs[i];
      var ang = Math.atan2(-p.vy, p.vx);
      ctx.save();
      ctx.translate(p.x, -p.y);
      ctx.rotate(ang);
      ctx.globalCompositeOperation = 'lighter';
      if (p.kind === 'wind') {
        ctx.save();
        ctx.rotate(0);
        var swirl = game.t * 14;
        for (var k = 0; k < 3; k++) {
          var rad = 18 + k * 9;
          ctx.save();
          ctx.rotate(swirl + k * 1.2);
          ctx.strokeStyle = k === 0 ? '#ffffff' : p.color;
          ctx.lineWidth = k === 0 ? 3 : 5;
          ctx.globalAlpha = k === 0 ? 0.85 : 0.65;
          ctx.beginPath(); ctx.arc(0, 0, rad, -1.2, 1.2); ctx.stroke();
          ctx.restore();
        }
        // 风刃主体
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(0, 0, 26, -1.35, 1.35); ctx.stroke();
        ctx.strokeStyle = p.color; ctx.lineWidth = 11; ctx.globalAlpha = 0.6;
        ctx.beginPath(); ctx.arc(0, 0, 30, -1.2, 1.2); ctx.stroke();
        ctx.restore();
      } else if (p.kind === 'star') {
        // 星光长箭
        var tr = ctx.createLinearGradient(-92, 0, 12, 0);
        tr.addColorStop(0, 'rgba(0,0,0,0)');
        tr.addColorStop(0.6, rgba(p.color, 0.45));
        tr.addColorStop(1, '#ffffff');
        ctx.strokeStyle = tr; ctx.lineWidth = 12; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-94, 0); ctx.lineTo(8, 0); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.4;
        ctx.beginPath(); ctx.moveTo(-62, 0); ctx.lineTo(12, 0); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        drawStarPath(ctx, 15, 0, 16, 4, 0.28); ctx.fill();
        ctx.strokeStyle = p.color2 || p.color; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(15, 0, 24, 0, TAU); ctx.stroke();
        ctx.fillStyle = p.color2 || p.color;
        ctx.beginPath(); ctx.moveTo(-6, -9); ctx.lineTo(-22, 0); ctx.lineTo(-6, 9); ctx.lineTo(-2, 0); ctx.closePath(); ctx.fill();
      } else {
        // 普通追星箭
        var gr = ctx.createLinearGradient(-46, 0, 6, 0);
        gr.addColorStop(0, 'rgba(0,0,0,0)');
        gr.addColorStop(1, rgba(p.color, 0.7));
        ctx.strokeStyle = gr; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-46, 0); ctx.lineTo(6, 0); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(11, 0); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.moveTo(19, 0); ctx.lineTo(6, -7.4); ctx.lineTo(9, 0); ctx.lineTo(6, 7.4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.moveTo(-10, -5); ctx.lineTo(-22, 0); ctx.lineTo(-10, 5); ctx.lineTo(-6, 0); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = p.color2 || p.color; ctx.lineWidth = 1.4; ctx.globalAlpha = 0.8;
        ctx.beginPath(); ctx.arc(10, 0, 12, 0, TAU); ctx.stroke();
      }
      ctx.restore();
    }
  }
  function drawEnemyProjectiles(time) {
    for (var i = 0; i < eprojs.length; i++) {
      var p = eprojs[i];
      if (p.kind === 'shock') {
        ctx.save();
        ctx.translate(p.x, 0);
        ctx.scale(p.vx >= 0 ? 1 : -1, 1);
        ctx.globalCompositeOperation = 'lighter';
        for (var k = 0; k < 3; k++) {
          ctx.strokeStyle = k === 0 ? '#ffffff' : p.color;
          ctx.lineWidth = k === 0 ? 2.4 : 5;
          ctx.globalAlpha = 0.55 + 0.3 * (1 - k * 0.25);
          ctx.beginPath();
          ctx.ellipse(0, 0, 22 + k * 12, 18 + k * 10, 0, Math.PI + 0.12, TAU - 0.12);
          ctx.stroke();
        }
        ctx.fillStyle = rgba(p.color, 0.32);
        ctx.beginPath(); ctx.ellipse(-4, 0, 38, 9, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = p.color;
        for (var j = 0; j < 3; j++) {
          var sx = -10 - j * 12;
          ctx.beginPath(); ctx.moveTo(sx, -4 - j * 6); ctx.lineTo(sx + 8, -18 - j * 8); ctx.lineTo(sx + 4, -3 - j * 5); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      } else if (p.kind === 'tide') {
        ctx.save();
        ctx.translate(p.x, 0);
        ctx.globalCompositeOperation = 'lighter';
        var hgt = 96;
        var g = ctx.createLinearGradient(0, -hgt, 0, 4);
        g.addColorStop(0, 'rgba(120,70,220,0)');
        g.addColorStop(0.4, 'rgba(120,70,220,.35)');
        g.addColorStop(1, 'rgba(255,90,160,.55)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-36, 4);
        ctx.bezierCurveTo(-48, -30, -26, -56, -12, -74);
        ctx.bezierCurveTo(-4, -92, 8, -98, 18, -78);
        ctx.bezierCurveTo(30, -58, 30, -34, 44, -20);
        ctx.bezierCurveTo(32, -28, 26, -42, 20, -54);
        ctx.bezierCurveTo(12, -76, 4, -92, -4, -78);
        ctx.bezierCurveTo(-12, -62, -22, -44, -18, -24);
        ctx.bezierCurveTo(-12, -12, -6, -6, -2, 4);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#ff8ab4'; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-30, 0);
        ctx.bezierCurveTo(-40, -28, -24, -52, -10, -70);
        ctx.bezierCurveTo(-2, -88, 8, -94, 16, -76);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(210,160,255,.6)'; ctx.lineWidth = 2;
        for (var w = 0; w < 3; w++) {
          ctx.beginPath(); ctx.arc(-6 + w * 12, -40 - w * 16, 16 + w * 4, 0.2, 2.4); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255,160,200,.65)';
        for (var d = 0; d < 7; d++) {
          ctx.beginPath(); ctx.arc(rand(20, 46), -rand(8, 72), 1.6 + Math.random() * 2.2, 0, TAU); ctx.fill();
        }
        ctx.fillStyle = 'rgba(90,40,160,.4)';
        ctx.beginPath(); ctx.ellipse(0, 0, 54, 10, 0, 0, TAU); ctx.fill();
        ctx.restore();
      } else if (p.kind === 'orb') {
        ctx.save();
        ctx.translate(p.x, -p.y);
        ctx.globalCompositeOperation = 'lighter';
        var pulse = 1 + 0.1 * Math.sin(time * 18 + p.x * 0.1);
        var or = ctx.createRadialGradient(0, 0, 2, 0, 0, 42 * pulse);
        or.addColorStop(0, '#ffffff');
        or.addColorStop(0.3, rgba(p.color2 || p.color, 0.9));
        or.addColorStop(0.65, rgba(p.color, 0.55));
        or.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = or;
        ctx.beginPath(); ctx.arc(0, 0, 42 * pulse, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#160a24'; ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.arc(0, 0, 18, 0, TAU); ctx.stroke();
        ctx.strokeStyle = rgba(p.color2 || '#ffffff', 0.9); ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(0, 0, 21, time * 4, time * 4 + 2.2); ctx.stroke();
        ctx.restore();
        ctx.save();
        ctx.translate(p.x, -p.y);
        ctx.fillStyle = '#0a0510';
        ctx.beginPath(); ctx.arc(0, 0, 15, 0, TAU); ctx.fill();
        ctx.fillStyle = p.color2 || '#fff';
        ctx.beginPath(); ctx.ellipse(0, 0, 4, 11, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(-3, -4, 2, 0, TAU); ctx.fill();
        ctx.restore();
      } else if (p.kind === 'bone') {
        var ang = Math.atan2(-p.vy, p.vx);
        ctx.save();
        ctx.translate(p.x, -p.y);
        ctx.rotate(ang);
        ctx.globalCompositeOperation = 'lighter';
        var bg = ctx.createLinearGradient(-40, 0, 10, 0);
        bg.addColorStop(0, 'rgba(0,0,0,0)');
        bg.addColorStop(1, rgba(p.color, 0.6));
        ctx.strokeStyle = bg; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-38, 0); ctx.lineTo(6, 0); ctx.stroke();
        ctx.strokeStyle = '#fff4df'; ctx.lineWidth = 3.4;
        ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(16, 0); ctx.stroke();
        ctx.strokeStyle = '#7a6a56'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(-18, -3.4); ctx.lineTo(-12, -3.4); ctx.moveTo(-4, 3.4); ctx.lineTo(2, 3.4); ctx.stroke();
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.moveTo(28, 0); ctx.lineTo(13, -8); ctx.lineTo(17, 0); ctx.lineTo(13, 8); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#2a1a12'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(28, 0); ctx.lineTo(13, -8); ctx.lineTo(17, 0); ctx.lineTo(13, 8); ctx.closePath(); ctx.stroke();
        ctx.restore();
      } else {
        // 兜底
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, -p.y, p.r, 0, TAU); ctx.fill();
        ctx.restore();
      }
    }
  }
  function drawParticles(onlyKind, skipKind) {
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      if (onlyKind && p.kind !== onlyKind) continue;
      if (skipKind && p.kind === skipKind) continue;
      var k = clamp(p.life / p.max, 0, 1);
      if (k <= 0) continue;
      ctx.save();
      if (p.add !== false) ctx.globalCompositeOperation = 'lighter';
      if (p.kind === 'dot') {
        ctx.globalAlpha = k;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, -p.y, Math.max(0.4, p.size * Math.sqrt(k)), 0, TAU);
        ctx.fill();
      } else if (p.kind === 'spark') {
        ctx.globalAlpha = k;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1, p.size * (0.45 + 0.55 * k));
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, -p.y);
        ctx.lineTo(p.x - p.vx * 0.048, -(p.y - p.vy * 0.048));
        ctx.stroke();
      } else if (p.kind === 'summon') {
        // 怪物登场光柱：从粗到细收束，底部有接地光斑；随后怪物从光中显形
        var sT = clamp(1 - p.life / p.max, 0, 1);
        var sNarrow = 1 - Math.pow(1 - clamp(sT / 0.72, 0, 1), 3);
        var sW = p.size * (1 - sNarrow) + 5 * sNarrow;
        var sFade = clamp(p.life / 0.16, 0, 1);
        var sH = p.h || 760;
        ctx.globalAlpha = 0.52 * sFade;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - sW * 0.62, -sH, sW * 1.24, sH);
        ctx.globalAlpha = 0.34 * sFade;
        ctx.fillStyle = p.color2 || '#ffffff';
        ctx.fillRect(p.x - sW * 0.3, -sH, sW * 0.6, sH);
        ctx.globalAlpha = 0.92 * sFade;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(p.x - Math.max(1, sW * 0.075), -sH, Math.max(2, sW * 0.15), sH);
        var sGround = ctx.createRadialGradient(p.x, 0, 2, p.x, 0, Math.max(36, p.size * 1.6));
        sGround.addColorStop(0, 'rgba(255,255,255,.92)');
        sGround.addColorStop(0.38, p.color2 || '#ffffff');
        sGround.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.82 * sFade;
        ctx.fillStyle = sGround;
        ctx.beginPath(); ctx.ellipse(p.x, 0, Math.max(30, p.size * 1.3), 13, 0, 0, TAU); ctx.fill();
        ctx.globalAlpha = 0.75 * sFade;
        ctx.strokeStyle = p.color2 || '#ffffff';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(p.x, 0, 28 + 34 * (1 - sNarrow), 9 + 10 * (1 - sNarrow), 0, 0, TAU); ctx.stroke();
      } else if (p.kind === 'shard') {
        // Boss 散架碎片：大块装甲 / 尖刺 / 核心 / 眼珠
        var sFadeS = clamp(k * 2.4, 0, 1);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = sFadeS;
        ctx.translate(p.x, -p.y);
        ctx.rotate(p.rot || 0);
        var sz = p.size || 16;
        if (p.shape === 'core') {
          ctx.globalCompositeOperation = 'lighter';
          var cg = ctx.createRadialGradient(0, 0, 1, 0, 0, sz * 1.9);
          cg.addColorStop(0, '#ffffff');
          cg.addColorStop(0.28, p.color2 || p.color || '#ffd27a');
          cg.addColorStop(0.62, p.color || '#ff9a3c');
          cg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = cg;
          ctx.beginPath(); ctx.arc(0, 0, sz * 1.9, 0, TAU); ctx.fill();
          ctx.globalAlpha = sFadeS * 0.8;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(0, 0, sz * (1.06 + 0.16 * Math.sin(game.t * 26 + (p.seed || 0))), 0, TAU); ctx.stroke();
        } else if (p.shape === 'eye') {
          ctx.fillStyle = p.color || '#120a20';
          ctx.beginPath(); ctx.ellipse(0, 0, sz, sz * 0.62, 0, 0, TAU); ctx.fill();
          ctx.strokeStyle = p.color2 || '#ff3b57';
          ctx.lineWidth = Math.max(1.6, sz * 0.1);
          ctx.stroke();
          var eg = ctx.createRadialGradient(0, 0, 1, 0, 0, sz * 0.6);
          eg.addColorStop(0, '#ffffff');
          eg.addColorStop(0.35, p.color2 || '#ff3b57');
          eg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = eg;
          ctx.beginPath(); ctx.ellipse(0, 0, sz * 0.56, sz * 0.4, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = '#12060a';
          ctx.beginPath(); ctx.ellipse(0, 0, sz * 0.14, sz * 0.3, 0, 0, TAU); ctx.fill();
        } else {
          var spike = p.shape === 'spike';
          var pts = spike ? 4 : 5;
          ctx.beginPath();
          for (var si = 0; si < pts; si++) {
            var sa = (si / pts) * TAU;
            var rr = spike ? (si % 2 ? 0.32 : 1) : (0.7 + 0.32 * Math.abs(Math.sin((p.seed || 2) * 1.7 + si * 2.13)));
            var px = Math.cos(sa) * rr * (spike ? 1.15 : 1) * sz;
            var py = Math.sin(sa) * rr * (spike ? 0.62 : 0.82) * sz;
            if (si === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fillStyle = p.color || '#4b5768';
          ctx.fill();
          ctx.strokeStyle = rgba(p.color2 || '#ffd27a', 0.78);
          ctx.lineWidth = Math.max(1.2, sz * 0.07);
          ctx.lineJoin = 'round';
          ctx.stroke();
          ctx.globalAlpha = sFadeS * 0.7;
          ctx.beginPath();
          ctx.moveTo(-sz * 0.5, -sz * 0.08);
          ctx.lineTo(-sz * 0.05, -sz * 0.55);
          ctx.lineTo(sz * 0.42, -sz * 0.18);
          ctx.closePath();
          ctx.fillStyle = rgba(p.color3 || '#ffffff', 0.26);
          ctx.fill();
          ctx.strokeStyle = rgba(p.color3 || '#ffffff', 0.35);
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      } else if (p.kind === 'arc') {
        ctx.translate(p.x, -p.y);
        ctx.scale(p.dir || 1, 1);
        if (p.rot) ctx.rotate(p.rot);
        ctx.scale(1, p.sy == null ? 0.85 : p.sy);
        var anti = p.a1 < p.a0;
        var w = p.width;
        // 外层宽光
        ctx.globalAlpha = k * 0.45;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = w;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(0, 0, Math.max(1, p.r), p.a0, p.a1, anti); ctx.stroke();
        // 中层
        ctx.globalAlpha = k * 0.9;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = w * 0.42;
        ctx.beginPath(); ctx.arc(0, 0, Math.max(1, p.r), p.a0, p.a1, anti); ctx.stroke();
        // 核心白线
        ctx.globalAlpha = k * 0.92;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.2, w * 0.14);
        ctx.beginPath(); ctx.arc(0, 0, Math.max(1, p.r), p.a0, p.a1, anti); ctx.stroke();
      } else if (p.kind === 'line') {
        ctx.translate(p.x, -p.y);
        ctx.scale(p.dir || 1, 1);
        if (p.angle) ctx.rotate(p.angle);
        ctx.lineCap = 'round';
        ctx.globalAlpha = k * 0.42;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.width;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(p.len, 0); ctx.stroke();
        ctx.globalAlpha = k * 0.92;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.4, p.width * 0.26);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(p.len * 0.94, 0); ctx.stroke();
      } else if (p.kind === 'impact') {
        ctx.translate(p.x, -p.y);
        ctx.rotate(p.rot || 0);
        ctx.globalAlpha = k;
        ctx.strokeStyle = p.color;
        ctx.lineCap = 'round';
        var spikes = 10;
        for (var s = 0; s < spikes; s++) {
          var a = s / spikes * TAU;
          var r0 = p.size * 0.16;
          var r1 = p.size * (s % 2 ? 0.55 : 0.95) * (0.5 + 0.5 * k);
          ctx.lineWidth = s % 2 ? 2.2 : 4.2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
          ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
          ctx.stroke();
        }
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = k * 0.85;
        ctx.beginPath(); ctx.arc(0, 0, p.size * 0.14 * k, 0, TAU); ctx.fill();
      } else if (p.kind === 'crack') {
        ctx.translate(p.x, 0);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = k * 0.95;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        var cc = p.count || 6;
        for (var ci = 0; ci < cc; ci++) {
          var rr1 = Math.sin(p.seed * 12.9898 + ci * 78.233) * 43758.5453; rr1 = rr1 - Math.floor(rr1);
          var rr2 = Math.sin(p.seed * 39.346 + ci * 11.135) * 24634.6345; rr2 = rr2 - Math.floor(rr2);
          var cang = (rr1 * 2 - 1) * 1.15;
          var clen = (0.45 + rr2 * 0.65) * 118;
          var cx0 = ci === 0 ? 0 : (rr1 * 2 - 1) * 18;
          ctx.beginPath();
          ctx.moveTo(cx0, 4 + rr1 * 6);
          for (var cs = 1; cs <= 4; cs++) {
            var ct = cs / 4;
            ctx.lineTo(cx0 + Math.cos(cang) * clen * ct + Math.sin(cs * 2.3 + ci) * 7, 4 + rr2 * 8 + Math.sin(cang) * clen * ct * 0.35 + Math.cos(cs * 1.8 + ci) * 4);
          }
          ctx.strokeStyle = 'rgba(8,10,16,.7)';
          ctx.lineWidth = p.width * 1.9;
          ctx.stroke();
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1, p.width * 0.8);
          ctx.stroke();
        }
      } else if (p.kind === 'ring') {
        ctx.translate(p.x, -p.y);
        ctx.globalAlpha = k * 0.95;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.width;
        var ry = p.ground ? 0.36 : 1;
        ctx.beginPath(); ctx.ellipse(0, 0, Math.max(0.2, p.r), Math.max(0.2, p.r * ry), 0, 0, TAU); ctx.stroke();
        ctx.globalAlpha = k * 0.6;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1, p.width * 0.34);
        ctx.beginPath(); ctx.ellipse(0, 0, Math.max(0.2, p.r * 0.94), Math.max(0.2, p.r * ry * 0.94), 0, 0, TAU); ctx.stroke();
      } else if (p.kind === 'smoke') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = k * 0.72;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, -p.y, p.size * (1.25 - 0.3 * k), 0, TAU);
        ctx.fill();
      } else if (p.kind === 'ink') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = k * 0.92;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, -p.y, p.size * (1.15 - 0.4 * k), 0, TAU);
        ctx.fill();
      } else if (p.kind === 'petal') {
        ctx.translate(p.x, -p.y);
        ctx.rotate(p.rot || 0);
        ctx.globalAlpha = clamp(k * 1.5, 0, 1);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.ellipse(0, 0, p.size * 1.9, p.size * 0.72, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.5)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(-p.size * 1.4, 0); ctx.lineTo(p.size * 1.4, 0); ctx.stroke();
      } else if (p.kind === 'starfall') {
        ctx.translate(p.x, -p.y);
        ctx.globalAlpha = clamp(k * 2.2, 0, 1);
        ctx.strokeStyle = p.color;
        ctx.lineCap = 'round';
        var grd = ctx.createLinearGradient(0, -110, 0, 12);
        grd.addColorStop(0, 'rgba(0,0,0,0)');
        grd.addColorStop(0.7, rgba(p.color, 0.5));
        grd.addColorStop(1, '#ffffff');
        ctx.strokeStyle = grd;
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(0, -110); ctx.lineTo(0, 8); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        drawStarPath(ctx, 0, 0, p.size * 0.7, 4, 0.3); ctx.fill();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, p.size, 0, TAU); ctx.stroke();
      } else if (p.kind === 'rock') {
        // 被崩山震起的岩块：多边形石块 + 受光切面 + 弹跳
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = clamp(k * 2.4, 0, 1);
        ctx.translate(p.x, -p.y);
        ctx.rotate(p.rot || 0);
        var rs = p.seed || 3;
        var pts = 7;
        ctx.beginPath();
        for (var ri = 0; ri < pts; ri++) {
          var ra = (ri / pts) * TAU;
          var rr = p.size * (0.62 + 0.38 * Math.abs(Math.sin(rs * 1.73 + ri * 2.31)));
          var px = Math.cos(ra) * rr, py = Math.sin(ra) * rr * 0.82;
          if (ri === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = p.color || '#3a281c';
        ctx.fill();
        ctx.strokeStyle = rgba(p.color2 || '#ffb24a', 0.6);
        ctx.lineWidth = Math.max(1.2, p.size * 0.09);
        ctx.lineJoin = 'round';
        ctx.stroke();
        // 受光切面
        ctx.globalAlpha = clamp(k * 2.2, 0, 1) * 0.72;
        ctx.beginPath();
        ctx.moveTo(-p.size * 0.5, -p.size * 0.16);
        ctx.lineTo(-p.size * 0.06, -p.size * 0.62);
        ctx.lineTo(p.size * 0.34, -p.size * 0.2);
        ctx.lineTo(-p.size * 0.04, p.size * 0.06);
        ctx.closePath();
        ctx.fillStyle = rgba(p.color3 || '#ffe1a0', 0.26);
        ctx.fill();
        ctx.strokeStyle = rgba(p.color3 || '#ffe1a0', 0.5);
        ctx.lineWidth = Math.max(1, p.size * 0.055);
        ctx.stroke();
      } else if (p.kind === 'pillar') {
        // 从地表顶出的岩柱
        var ageP = 1 - k;
        if (ageP < (p.delay || 0)) { ctx.restore(); continue; }
        var rise = easeOut(clamp((ageP - (p.delay || 0)) / 0.26, 0, 1));
        var fadeP = clamp(k / 0.28, 0, 1);
        var H = p.size * (0.32 + 0.68 * rise);
        var w = p.size * 0.34;
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = fadeP;
        ctx.translate(p.x, 0);
        // 底部扬尘
        ctx.save();
        ctx.globalAlpha = fadeP * 0.34;
        ctx.fillStyle = 'rgba(205,190,160,.5)';
        ctx.beginPath(); ctx.ellipse(0, -4, w * 1.25, w * 0.34, 0, 0, TAU); ctx.fill();
        ctx.restore();
        var pg = ctx.createLinearGradient(0, 0, 0, -H);
        pg.addColorStop(0, p.color || '#2c1c13');
        pg.addColorStop(0.55, p.color2 || '#503321');
        pg.addColorStop(1, p.color3 || '#ffb24a');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.moveTo(-w * 0.52, 0);
        ctx.lineTo(-w * 0.4, -H * 0.3);
        ctx.lineTo(-w * 0.25, -H * 0.5);
        ctx.lineTo(-w * 0.12, -H * 0.78);
        ctx.lineTo(-w * 0.02, -H * 0.98);
        ctx.lineTo(w * 0.12, -H * 0.7);
        ctx.lineTo(w * 0.18, -H * 0.42);
        ctx.lineTo(w * 0.36, -H * 0.34);
        ctx.lineTo(w * 0.5, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(8,7,8,.55)';
        ctx.lineWidth = Math.max(1.4, p.size * 0.018);
        ctx.stroke();
        // 受光切面
        ctx.globalAlpha = fadeP * 0.8;
        ctx.fillStyle = rgba(p.color3 || '#ffb24a', 0.3);
        ctx.beginPath();
        ctx.moveTo(-w * 0.34, -H * 0.12);
        ctx.lineTo(-w * 0.07, -H * 0.7);
        ctx.lineTo(w * 0.02, -H * 0.34);
        ctx.lineTo(w * 0.2, -H * 0.08);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = rgba(p.color4 || '#ffe6b0', 0.75);
        ctx.lineWidth = Math.max(1.2, p.size * 0.016);
        ctx.beginPath();
        ctx.moveTo(-w * 0.4, -H * 0.3);
        ctx.lineTo(-w * 0.25, -H * 0.5);
        ctx.lineTo(-w * 0.12, -H * 0.78);
        ctx.lineTo(-w * 0.02, -H * 0.98);
        ctx.stroke();
      } else if (p.kind === 'tornado') {
        // 青岚·千刃风岚：落地风涡
        var ageT = 1 - k;
        var growT = easeOut(clamp(ageT / 0.32, 0, 1));
        var fadeT = clamp(k / 0.3, 0, 1);
        var HT = p.size * growT;
        ctx.translate(p.x, 0);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = fadeT;
        for (var ti = 0; ti < 9; ti++) {
          var tf = ti / 8;
          var ty = -HT * tf;
          var tr = (28 + 124 * Math.pow(tf, 1.25)) * (0.72 + 0.28 * growT);
          var turn = ageT * 7.5 + ti * 0.52;
          ctx.strokeStyle = rgba(ti % 2 ? (p.color2 || '#fff') : (p.color || '#6fffe3'), 0.16 + 0.28 * (0.4 + 0.6 * tf));
          ctx.lineWidth = 2.2 + tf * 4.2;
          ctx.beginPath();
          ctx.ellipse(0, ty, tr, tr * 0.24, 0.1 * Math.sin(turn), turn, turn + Math.PI * 1.15);
          ctx.stroke();
          ctx.strokeStyle = rgba('#ffffff', 0.16 + 0.14 * tf);
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.ellipse(0, ty, tr * 0.94, tr * 0.22, 0.1 * Math.sin(turn), turn + 0.5, turn + 1.6);
          ctx.stroke();
        }
        // 螺旋刀风
        ctx.strokeStyle = rgba(p.color || '#6fffe3', 0.55 * fadeT);
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        for (var tj = 0; tj <= 18; tj++) {
          var ta = tj * 0.42 + ageT * 6.2;
          var trr = (16 + tj * 6.2) * (0.65 + 0.35 * growT);
          var tyy = -HT * (tj / 18);
          var tx = Math.cos(ta) * trr;
          var ty2 = tyy + Math.sin(ta) * trr * 0.24;
          if (tj === 0) ctx.moveTo(tx, ty2); else ctx.lineTo(tx, ty2);
        }
        ctx.stroke();
        // 地面风流
        ctx.globalAlpha = fadeT * 0.75;
        ctx.strokeStyle = rgba(p.color2 || '#fff', 0.8);
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(0, 0, p.size * 0.9 * growT, p.size * 0.18 * growT, 0, 0, TAU); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(0, 0, p.size * 0.55 * growT, p.size * 0.1 * growT, 0, 0, TAU); ctx.stroke();
      } else if (p.kind === 'dragon') {
        // 赤羽·龙牙破：龙首光枪
        var ageD = 1 - k;
        var growD = easeOut(clamp(ageD / 0.22, 0, 1));
        var fadeD = clamp(k / 0.32, 0, 1);
        var lenD = p.size * growD;
        ctx.translate(p.x, -104);
        ctx.scale(p.dir || 1, 1);
        // 龙首与龙身用实色叠在光枪之上，避免被加色光束洗成一片白
        ctx.globalCompositeOperation = 'source-over';
        var dg = ctx.createLinearGradient(0, 0, lenD, 0);
        dg.addColorStop(0, rgba(p.color || '#ff5c5f', 0));
        dg.addColorStop(0.2, rgba(p.color || '#ff5c5f', 0.38));
        dg.addColorStop(0.68, rgba(p.color2 || '#ffe4a2', 0.6));
        dg.addColorStop(1, 'rgba(255,248,230,.9)');
        ctx.globalAlpha = fadeD;
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.lineTo(lenD * 0.18, -24);
        ctx.lineTo(lenD * 0.62, -30);
        ctx.lineTo(lenD * 0.9, -16);
        ctx.lineTo(lenD, 0);
        ctx.lineTo(lenD * 0.9, 16);
        ctx.lineTo(lenD * 0.62, 28);
        ctx.lineTo(lenD * 0.18, 22);
        ctx.closePath();
        ctx.fill();
        // 光束主轴
        ctx.globalAlpha = fadeD * 0.9;
        var coreG = ctx.createLinearGradient(0, 0, lenD, 0);
        coreG.addColorStop(0, 'rgba(255,240,210,0)');
        coreG.addColorStop(0.25, 'rgba(255,236,196,.55)');
        coreG.addColorStop(0.86, 'rgba(255,255,255,.95)');
        coreG.addColorStop(1, 'rgba(255,255,255,1)');
        ctx.fillStyle = coreG;
        ctx.beginPath();
        ctx.moveTo(0, -3);
        ctx.lineTo(lenD * 0.84, -8);
        ctx.lineTo(lenD, 0);
        ctx.lineTo(lenD * 0.84, 8);
        ctx.lineTo(0, 3);
        ctx.closePath();
        ctx.fill();
        // 龙鳞
        for (var si = 0; si < 12; si++) {
          var sx0 = lenD * (0.12 + si * 0.058);
          ctx.strokeStyle = rgba(si % 2 ? (p.color2 || '#ffe4a2') : (p.color || '#ff5c5f'), 0.45 + 0.2 * Math.sin(si * 1.7 + ageD * 9));
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(sx0, 0, 12 + si * 0.8, -1.4, 1.4);
          ctx.stroke();
        }
        // 龙首
        var hx = lenD * 0.86;
        ctx.globalAlpha = fadeD;
        ctx.save();
        ctx.translate(hx + 30, 0);
        ctx.scale(1.28, 1.5);
        ctx.translate(-(hx + 30), 0);
        var hg = ctx.createLinearGradient(hx - 20, -30, lenD, 24);
        hg.addColorStop(0, '#7a161d');
        hg.addColorStop(0.45, p.color || '#ff5c5f');
        hg.addColorStop(0.8, p.color2 || '#ffe4a2');
        hg.addColorStop(1, '#fff8e8');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.moveTo(hx - 10, -18);
        ctx.lineTo(hx + 20, -26);
        ctx.lineTo(lenD - 26, -16);
        ctx.lineTo(lenD, -2);
        ctx.lineTo(lenD - 8, 6);
        ctx.lineTo(hx + 34, 4);
        ctx.lineTo(hx + 10, 18);
        ctx.lineTo(hx - 16, 12);
        ctx.lineTo(hx - 34, 20);
        ctx.lineTo(hx - 20, 2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,246,225,.7)';
        ctx.lineWidth = 2;
        ctx.stroke();
        // 龙角
        ctx.strokeStyle = rgba(p.color2 || '#ffe4a2', 0.95);
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(hx - 6, -16);
        ctx.quadraticCurveTo(hx - 40, -64, hx - 78, -58);
        ctx.moveTo(hx + 12, -18);
        ctx.quadraticCurveTo(hx - 20, -78, hx - 56, -82);
        ctx.stroke();
        // 龙须
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(hx + 76, -10);
        ctx.quadraticCurveTo(hx + 130, -40, hx + 170, -12);
        ctx.moveTo(hx + 76, 4);
        ctx.quadraticCurveTo(hx + 120, 34, hx + 160, 18);
        ctx.stroke();
        // 龙眼
        fxGlow(ctx, hx + 34, -6, 30, p.color2 || '#ffe4a2', 0.74);
        ctx.fillStyle = '#fffdf2';
        ctx.beginPath(); ctx.ellipse(hx + 34, -6, 7, 4.4, -0.2, 0, TAU); ctx.fill();
        ctx.fillStyle = '#3a0a0c';
        ctx.beginPath(); ctx.ellipse(hx + 36, -6, 2.2, 3.8, 0, 0, TAU); ctx.fill();
        // 背后尖刺
        ctx.fillStyle = rgba(p.color2 || '#ffe4a2', 0.66);
        for (var di = 0; di < 5; di++) {
          var dx0 = lenD * (0.16 + di * 0.14);
          ctx.beginPath(); ctx.moveTo(dx0, -24); ctx.lineTo(dx0 + 24, -50 - di * 4); ctx.lineTo(dx0 + 34, -24); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      } else if (p.kind === 'starsigil') {
        // 白露·落星箭雨：星图与四芒星印
        var ageS = 1 - k;
        var growS = easeOut(clamp(ageS / 0.24, 0, 1));
        var fadeS = clamp(k / 0.32, 0, 1);
        var RS = p.size * (0.58 + 0.42 * growS);
        ctx.translate(p.x, -(p.oy == null ? 190 : p.oy));
        ctx.rotate((p.rot || 0) + ageS * 0.55);
        ctx.globalCompositeOperation = 'lighter';
        // 外环与内环
        ctx.strokeStyle = rgba(p.color || '#9fe6ff', 0.58 * fadeS);
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(0, 0, RS, 0, TAU); ctx.stroke();
        ctx.strokeStyle = rgba(p.color2 || '#fff', 0.36 * fadeS);
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(0, 0, RS * 0.74, 0, TAU); ctx.stroke();
        ctx.strokeStyle = rgba(p.color || '#9fe6ff', 0.28 * fadeS);
        ctx.setLineDash([7, 9]);
        ctx.beginPath(); ctx.arc(0, 0, RS * 1.14, 0, TAU); ctx.stroke();
        ctx.setLineDash([]);
        // 八芒星
        ctx.beginPath();
        for (var st = 0; st < 16; st++) {
          var sa = (st / 16) * TAU;
          var sr = st % 2 === 0 ? RS * 0.94 : RS * 0.36;
          if (st === 0) ctx.moveTo(Math.cos(sa) * sr, Math.sin(sa) * sr);
          else ctx.lineTo(Math.cos(sa) * sr, Math.sin(sa) * sr);
        }
        ctx.closePath();
        ctx.fillStyle = rgba(p.color || '#9fe6ff', 0.15 * fadeS);
        ctx.fill();
        ctx.strokeStyle = rgba(p.color2 || '#fff', 0.72 * fadeS);
        ctx.lineWidth = 1.8;
        ctx.stroke();
        // 四芒核心
        ctx.fillStyle = rgba('#ffffff', 0.9 * fadeS);
        ctx.beginPath();
        for (var cst = 0; cst < 8; cst++) {
          var ca = (cst / 8) * TAU;
          var cr = cst % 2 === 0 ? RS * 0.34 : RS * 0.1;
          if (cst === 0) ctx.moveTo(Math.cos(ca) * cr, Math.sin(ca) * cr);
          else ctx.lineTo(Math.cos(ca) * cr, Math.sin(ca) * cr);
        }
        ctx.closePath(); ctx.fill();
        // 星点
        for (var ni = 0; ni < 8; ni++) {
          var na = (ni / 8) * TAU + 0.2;
          var nx = Math.cos(na) * RS * 1.16, ny = Math.sin(na) * RS * 1.16;
          fxGlow(ctx, nx, ny, 18, p.color2 || '#fff', 0.7 * fadeS);
          ctx.fillStyle = rgba('#ffffff', 0.9 * fadeS);
          ctx.beginPath();
          ctx.moveTo(nx, ny - 6); ctx.lineTo(nx + 1.8, ny); ctx.lineTo(nx, ny + 6); ctx.lineTo(nx - 1.8, ny); ctx.closePath(); ctx.fill();
        }
        // 垂直星辉
        var vg = ctx.createLinearGradient(0, -RS * 1.3, 0, RS * 1.3);
        vg.addColorStop(0, 'rgba(255,255,255,0)');
        vg.addColorStop(0.48, rgba(p.color2 || '#fff', 0.18 * fadeS));
        vg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = vg;
        ctx.fillRect(-RS * 0.04, -RS * 1.3, RS * 0.08, RS * 2.6);
      } else if (p.kind === 'inkmoon') {
        // 夜鸦·影袭：墨月与十字影斩
        var ageM = 1 - k;
        var growM = easeOut(clamp(ageM / 0.24, 0, 1));
        var fadeM = clamp(k / 0.3, 0, 1);
        var RM = p.size * (0.58 + 0.42 * growM);
        ctx.translate(p.x, -(p.oy == null ? 208 : p.oy));
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = fadeM * 0.94;
        var mg = ctx.createRadialGradient(-RM * 0.25, -RM * 0.22, RM * 0.08, 0, 0, RM);
        mg.addColorStop(0, '#120a1c');
        mg.addColorStop(0.72, '#090512');
        mg.addColorStop(1, '#1e0b30');
        ctx.fillStyle = mg;
        ctx.beginPath(); ctx.arc(0, 0, RM, 0, TAU); ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
        // 墨月日冕
        for (var mi = 0; mi < 3; mi++) {
          ctx.strokeStyle = rgba(mi === 0 ? (p.color2 || '#ff6b9e') : (p.color || '#c37aff'), 0.55 - mi * 0.13);
          ctx.lineWidth = 3.2 - mi * 0.6;
          ctx.beginPath(); ctx.arc(0, 0, RM + 4 + mi * 7, 0, TAU); ctx.stroke();
        }
        ctx.strokeStyle = rgba('#ffffff', 0.85 * fadeM);
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, RM + 2, -2.6, -0.65); ctx.stroke();
        // 十字影斩
        ctx.globalAlpha = fadeM;
        for (var xi = 0; xi < 2; xi++) {
          ctx.save();
          ctx.rotate(xi === 0 ? -0.72 : 0.72);
          var xg = ctx.createLinearGradient(-RM * 1.35, 0, RM * 1.35, 0);
          xg.addColorStop(0, 'rgba(0,0,0,0)');
          xg.addColorStop(0.34, rgba(p.color || '#c37aff', 0.55));
          xg.addColorStop(0.5, 'rgba(255,255,255,.95)');
          xg.addColorStop(0.66, rgba(p.color2 || '#ff6b9e', 0.55));
          xg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = xg;
          ctx.beginPath();
          ctx.moveTo(-RM * 1.35, 0);
          ctx.quadraticCurveTo(0, -11, RM * 1.35, 0);
          ctx.quadraticCurveTo(0, 11, -RM * 1.35, 0);
          ctx.fill();
          ctx.restore();
        }
        // 墨羽环
        for (var fi = 0; fi < 12; fi++) {
          var fa = (fi / 12) * TAU + ageM * 0.9;
          var fr = RM * (1.18 + 0.22 * Math.sin(fi * 2.1 + ageM * 5));
          ctx.strokeStyle = rgba(fi % 2 ? (p.color || '#c37aff') : (p.color2 || '#ff6b9e'), 0.55);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(fa) * fr, Math.sin(fa) * fr);
          ctx.quadraticCurveTo(Math.cos(fa + 0.22) * (fr + 14), Math.sin(fa + 0.22) * (fr + 14), Math.cos(fa + 0.18) * (fr + 34), Math.sin(fa + 0.18) * (fr + 34));
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }
  function drawPopups() {
    for (var i = 0; i < popups.length; i++) {
      var p = popups[i];
      var k = clamp(p.life / p.max, 0, 1);
      var alpha = clamp(k * 2.4, 0, 1);
      var age = 1 - k;
      var scale = 1 + (p.style === 'crit' ? 0.3 * Math.sin(Math.min(1, age * 5) * Math.PI) : 0.12 * Math.sin(Math.min(1, age * 6) * Math.PI));
      var fs = p.size * scale;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '800 ' + fs.toFixed(1) + 'px "PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(4,7,11,0.9)';
      ctx.lineWidth = Math.max(3, fs * 0.16);
      ctx.strokeText(p.text, p.x, -p.y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, -p.y);
      ctx.restore();
    }
  }
  function drawEnemyBars() {
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (!e || e.dead || e.hidden || e.spawnT > 0.16) continue;
      var mini = e.kind === 'mini';
      var w = mini ? 30 : clamp(e.halfW * 1.55, 42, 92);
      if (e.elite) w *= 1.1;
      var h = mini ? 3.2 : 4.6;
      var cx = e.x;
      var cy = -(e.y + e.h + (mini ? 16 : 19));
      var pct = clamp(e.hp / e.maxHp, 0, 1);
      ctx.save();
      rrPath(ctx, cx - w / 2 - 2.5, cy - 2.5, w + 5, h + 5, 4);
      ctx.fillStyle = 'rgba(4,7,11,0.82)';
      ctx.fill();
      ctx.strokeStyle = e.elite ? 'rgba(255,217,120,0.6)' : 'rgba(185,215,240,0.22)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      if (pct > 0) {
        var g = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
        g.addColorStop(0, '#e0263f');
        g.addColorStop(0.55, '#ff3b57');
        g.addColorStop(1, '#ff8792');
        rrPath(ctx, cx - w / 2, cy, w * pct, h, 2.4);
        ctx.fillStyle = g;
        ctx.fill();
      }
      if (e.kind === 'guard') {
        // 盾势条：轻击格挡会削减，耗尽后盾卫进入破防失衡
        var gw = w * 0.82;
        var gx0 = cx - gw / 2;
        var gy0 = cy + h + 5;
        var maxP = e.guardPoiseMax || (e.elite ? 55 : 36);
        var guardPct = e.guardBroken > 0 ? 0 : clamp(1 - (e.guardPoise || 0) / maxP, 0, 1);
        ctx.fillStyle = 'rgba(4,7,11,.82)';
        ctx.fillRect(gx0 - 1, gy0 - 1, gw + 2, 5);
        if (guardPct > 0) {
          var gg = ctx.createLinearGradient(gx0, 0, gx0 + gw, 0);
          gg.addColorStop(0, '#5ccfff');
          gg.addColorStop(0.65, '#a8f2ff');
          gg.addColorStop(1, '#ffe6a0');
          ctx.fillStyle = gg;
          ctx.fillRect(gx0, gy0, gw * guardPct, 3);
        }
        ctx.strokeStyle = e.guardBroken > 0 ? 'rgba(255,217,120,.75)' : 'rgba(159,232,255,.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(gx0 - 1.5, gy0 - 1.5, gw + 3, 6);
      }
      if (e.elite) {
        ctx.fillStyle = '#ffd978';
        ctx.fillRect(cx - w / 2 - 4.5, cy - 1, 3.4, h + 2);
        ctx.fillRect(cx + w / 2 + 1.1, cy - 1, 3.4, h + 2);
        var nm = e.name || e.cfg.eliteName || '精英';
        ctx.font = '600 12px "PingFang SC","Microsoft YaHei",sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(4,7,11,0.9)';
        ctx.lineWidth = 3.4;
        ctx.strokeText(nm, cx, cy - 13);
        ctx.fillStyle = '#ffe7ae';
        ctx.fillText(nm, cx, cy - 13);
      }
      ctx.restore();
    }
  }
  function drawShadows() {
    if (boss && !boss.hidden && !boss.collapsed) drawShadow(boss.x, boss.kind === 'colossus' ? 165 : 128, 0.5, 0);
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (!e || e.hidden || e.spawnT > 0.13) continue;
      var fade = e.dead ? clamp(1 - e.deathT / 0.48, 0, 1) : 1;
      var r = e.kind === 'mini' ? 16 : e.halfW * (e.kind === 'brute' ? 1.2 : 1.0) + 8;
      drawShadow(e.x, r, 0.36 * fade * (e.y > 0 ? 0.6 : 1), 0);
    }
    if (player) {
      var sq = 1 - clamp(player.y / 420, 0, 0.5);
      drawShadow(player.x, 44 * sq, 0.42 * sq, 0);
    }
  }
  function drawShadow(x, r, alpha, y) {
    ctx.save();
    ctx.translate(x, y || 0);
    ctx.scale(1, 0.32);
    var g = ctx.createRadialGradient(0, 0, r * 0.12, 0, 0, r);
    g.addColorStop(0, 'rgba(0,0,0,' + alpha.toFixed(3) + ')');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function drawBossEntity(time) {
    if (!boss || boss.hidden || boss.collapsed) return;
    var b = boss;
    if (b.dying || b.dead) {
      // 死亡演出：本体在原地震颤闪烁，碎片从身上分阶段剥离；核心崩裂后由 collapsed 隐藏本体
      var d = bossDeath;
      var activeT = d ? d.t : 1;
      var amp = activeT >= 0 ? 1.6 + Math.min(1, activeT / 1.6) * 4.8 : 0.7;
      ctx.save();
      ctx.translate(b.x + rand(-amp, amp), -b.y + rand(-amp * 0.6, amp * 0.6));
      ctx.rotate(rand(-0.022, 0.022) * (1 + Math.max(0, activeT)));
      ctx.scale(b.facing * b.renderScale, b.renderScale);
      ctx.globalAlpha = 0.84 + 0.16 * Math.abs(Math.sin(time * 32 + b.seed));
      STG.art.drawBoss(ctx, b, time);
      ctx.restore();
      return;
    }
    // 光环 / 阶段气息
    if (b.phase >= 2 || b.enraged) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var gx = b.x, gy = -180;
      var rad = b.kind === 'colossus' ? 300 : 280;
      var col = b.kind === 'colossus' ? '255,130,50' : (b.enraged ? '255,50,84' : '150,90,255');
      var rg = ctx.createRadialGradient(gx, gy, 30, gx, gy, rad);
      rg.addColorStop(0, 'rgba(' + col + ',0.16)');
      rg.addColorStop(0.55, 'rgba(' + col + ',0.07)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.ellipse(gx, gy, rad, 250, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
    // v1.5.8 Boss 常态威压：地面旋转法阵 + 环绕能量弧 + 起手核心聚光
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var ar = b.kind === 'colossus' ? 220 : 185;
    var ac = b.kind === 'colossus' ? '255,132,48' : (b.enraged ? '255,62,96' : '168,110,255');
    var tt = time || 0;
    ctx.save();
    ctx.translate(b.x, 0);
    ctx.scale(1, 0.3);
    ctx.strokeStyle = 'rgba(' + ac + ',.28)';
    ctx.lineWidth = 4;
    ctx.setLineDash([18, 15]);
    ctx.lineDashOffset = -tt * 34;
    ctx.beginPath(); ctx.arc(0, 0, ar, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(' + ac + ',.14)';
    ctx.lineDashOffset = tt * 24;
    ctx.beginPath(); ctx.arc(0, 0, ar * 0.76, 0, TAU); ctx.stroke();
    ctx.restore();
    for (var ai = 0; ai < 3; ai++) {
      var aa = tt * (b.kind === 'colossus' ? 0.55 : 0.95) + ai * 2.094;
      ctx.strokeStyle = 'rgba(' + ac + ',' + (b.phase >= 2 || b.enraged ? 0.28 : 0.16) + ')';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(b.x, -160, ar * 0.78, aa, aa + 0.72); ctx.stroke();
    }
    if (b.state === 'windup' && b.stateDur > 0) {
      var wp = clamp(b.stateT / b.stateDur, 0, 1);
      var wg = ctx.createRadialGradient(b.x, -165, 8, b.x, -165, 150);
      wg.addColorStop(0, 'rgba(' + ac + ',' + (0.28 * wp).toFixed(3) + ')');
      wg.addColorStop(1, 'rgba(' + ac + ',0)');
      ctx.fillStyle = wg;
      ctx.beginPath(); ctx.arc(b.x, -165, 150, 0, TAU); ctx.fill();
    }
    ctx.restore();
    ctx.save();
    ctx.translate(b.x, -b.y);
    ctx.scale(b.facing * b.renderScale, b.renderScale);
    ctx.globalAlpha = 1;
    STG.art.drawBoss(ctx, b, time);
    ctx.restore();
    if (b.flash > 0 && !b.dead) drawFlashOverlay(b, 'boss', b.renderScale, b.facing, time);
  }
  function drawEnemies(time) {
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (!e || e.hidden) continue;
      var alpha, sc = 1;
      if (e.dead) alpha = clamp(1 - e.deathT / 0.48, 0, 1);
      else if (e.spawnT > 0) {
        // 光柱收束到最细时，怪物才从光里显形
        if (e.spawnT > 0.16) continue;
        alpha = clamp(1 - e.spawnT / 0.16, 0, 1);
        sc = 0.78 + 0.22 * alpha;
      } else alpha = 1;
      if (alpha <= 0.01) continue;
      ctx.save();
      ctx.translate(e.x, -e.y);
      ctx.scale(e.facing * sc, sc);
      ctx.globalAlpha = alpha;
      STG.art.drawEnemy(ctx, e, time);
      ctx.restore();
      if (e.flash > 0 && !e.dead) drawFlashOverlay(e, 'enemy', 1, e.facing, time);
    }
  }
  function drawPlayerEntity(time) {
    var p = player;
    if (!p) return;
    ctx.save();
    ctx.translate(p.x, -p.y);
    ctx.scale(p.facing, 1);
    STG.art.drawHero(ctx, p, time);
    ctx.restore();
    if (p.flash > 0 && p.state !== 'dead') drawFlashOverlay(p, 'hero', 1, p.facing, time);
  }
  function drawGhosts(time) {
    for (var i = 0; i < ghosts.length; i++) {
      var g = ghosts[i];
      var k = clamp(g.life / g.max, 0, 1);
      if (k <= 0 || !g.cfg) continue;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.32 * k + 0.07;
      ctx.translate(g.x, -g.y);
      ctx.scale(g.facing, 1);
      STG.art.drawGhost(ctx, g, time);
      ctx.restore();
    }
  }
  function drawScreenOverlay(time) {
    if (!player) return;
    // Boss 狂暴边缘
    if (boss && boss.enraged && !boss.dead && mode === 'playing') {
      var pulse = 0.5 + 0.5 * Math.sin(time * 7);
      var rg = ctx.createRadialGradient(W / 2, H * 0.48, Math.min(W, H) * 0.3, W / 2, H * 0.48, Math.max(W, H) * 0.68);
      rg.addColorStop(0, 'rgba(0,0,0,0)');
      rg.addColorStop(1, 'rgba(255,40,70,' + (0.14 + 0.08 * pulse).toFixed(3) + ')');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
    }
    // 低血量红色边缘
    if (mode === 'playing' && player.state !== 'dead' && player.hp / player.maxHp <= 0.3) {
      var lw = 0.5 + 0.5 * Math.sin(time * 5.4);
      var lr = ctx.createRadialGradient(W / 2, H * 0.5, Math.min(W, H) * 0.25, W / 2, H * 0.5, Math.max(W, H) * 0.63);
      lr.addColorStop(0, 'rgba(0,0,0,0)');
      lr.addColorStop(1, 'rgba(255,28,52,' + (0.12 + 0.1 * lw).toFixed(3) + ')');
      ctx.fillStyle = lr;
      ctx.fillRect(0, 0, W, H);
    }
    // 遭遇区域边界光
    if (arena && mode === 'playing') {
      var ac = 'rgba(' + hexToRgb(sectionAccent()).join(',') + ',';
      var g1 = ctx.createLinearGradient(0, 0, 80, 0);
      g1.addColorStop(0, ac + '0.13)');
      g1.addColorStop(1, ac + '0)');
      ctx.fillStyle = g1; ctx.fillRect(0, 0, 80, H);
      var g2 = ctx.createLinearGradient(W, 0, W - 80, 0);
      g2.addColorStop(0, ac + '0.13)');
      g2.addColorStop(1, ac + '0)');
      ctx.fillStyle = g2; ctx.fillRect(W - 80, 0, 80, H);
    }
    // 过场黑边
    if (cine) {
      var barH = 26 * Math.sin(Math.PI * clamp(cine.t / cine.dur, 0, 1));
      if (barH > 0.5) {
        ctx.fillStyle = 'rgba(2,4,8,0.88)';
        ctx.fillRect(0, 0, W, barH);
        ctx.fillRect(0, H - barH, W, barH);
      }
    }
    // 奥义演出：电影黑边 + 压暗边缘
    if (ultSeq) {
      var ubar = 32 * Math.sin(Math.PI * clamp(ultSeq.t / ultSeq.dur, 0, 1));
      if (ubar > 0.5) {
        ctx.fillStyle = 'rgba(2,4,8,0.84)';
        ctx.fillRect(0, 0, W, ubar);
        ctx.fillRect(0, H - ubar, W, ubar);
      }
      var upulse = 0.5 + 0.5 * Math.sin(time * 9);
      var ug = ctx.createRadialGradient(W / 2, H * 0.5, Math.min(W, H) * 0.32, W / 2, H * 0.5, Math.max(W, H) * 0.7);
      ug.addColorStop(0, 'rgba(0,0,0,0)');
      ug.addColorStop(1, 'rgba(0,0,0,' + (0.16 + 0.06 * upulse).toFixed(3) + ')');
      ctx.fillStyle = ug;
      ctx.fillRect(0, 0, W, H);
    }
    // 幕间转场：墨色淡出
    if (actFade > 0) {
      ctx.fillStyle = 'rgba(2,4,9,' + Math.min(0.84, actFade * 1.05).toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
    }
  }
  function renderWorldScene() {
    var time = game.t;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var th = STG.world.drawTheme(sectionTheme(), ctx, W, H, groundY, cam.x, zoom, time);
    STG.world.drawGround(ctx, W, H, groundY, cam.x, zoom, time, th.acc, th.acc2);
    if (boss && boss.phase >= 2) drawPhaseTint(time);
    ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, dpr * (-cam.x * zoom + cam.shakeX), dpr * (groundY + cam.shakeY));
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    drawExitGate(time, th.acc);
    drawGroundTelegraphs(time);
    drawEnemyTelegraphs(time);
    drawBossTelegraphs(time);
    drawPickups(time);
    drawShadows();
    drawParticles('summon');
    drawBossEntity(time);
    drawEnemies(time);
    drawGhosts(time);
    drawPlayerEntity(time);
    drawPlayerProjectiles();
    drawEnemyProjectiles(time);
    drawParticles(null, 'summon');
    drawEnemyBars();
    drawPopups();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawScreenOverlay(time);
  }
  function render() {
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowBlur = 0;
    ctx.clearRect(0, 0, W, H);
    if (mode === 'title' || !level || !player) drawTitleScene();
    else renderWorldScene();
  }

  /* ======================================================================
     第三部分 C：主循环 / 调试接口 / 启动
     ====================================================================== */
  var lastFrame = 0;
  function frame(now) {
    // 竖屏系统锁定 → 已切到旋转 iframe 兼容画面时，冻结顶层旧游戏循环
    if (window.__gameSuspended) return;
    requestAnimationFrame(frame);
    if (!lastFrame) lastFrame = now;
    var rawMs = Math.max(0, now - lastFrame);
    var dtReal = clamp(rawMs / 1000, 0, 0.06);
    lastFrame = now;
    if (mode === 'playing') {
      if (hitstop > 0 && !ultSeq) {
        hitstop = Math.max(0, hitstop - dtReal);
      } else {
        var scale = 1;
        if (ultSeq) scale = 1;
        // v1.5.8：Boss 登场 / 核心过载阶段切换不再进入慢动作，保持正常战斗节奏
        else if (cine) scale = 1;
        else if (slowmoT > 0) {
          scale = slowmoScale;
          slowmoT = Math.max(0, slowmoT - dtReal);
        }
        updateSim(dtReal * scale);
        updateWorldTimers(dtReal);
        if (cine && mode === 'playing') {
          cine.t += dtReal;
          if (cine.t >= cine.dur) {
            var c = cine;
            cine = null;
            if (c.onEnd) c.onEnd();
          }
        }
      }
      updateCamera(dtReal);
    } else if (mode === 'title') {
      game.t += dtReal;
      cam.shake = 0; cam.shakeX = 0; cam.shakeY = 0;
    }
    render();
    updateDOM();
    if (mode === 'playing' && player && level && !document.hidden) adaptRenderQuality(rawMs);
  }

  /* ---------------- 调试与自动化接口 ---------------- */
  window.__INK = {
    get player() { return player; },
    get level() { return level; },
    get levelIndex() { return levelIndex; },
    get hero() { return heroCfg; },
    get enemies() { return enemies; },
    get boss() { return boss; },
    get arena() { return arena; },
    get state() { return mode; },
    get particles() { return particles; },
    get particleCount() { return particles.length; },
    get hitstop() { return hitstop; },
    get slowmoT() { return slowmoT; },
    get winT() { return winT; },
    get bossDeath() { return bossDeath ? { t: bossDeath.t, stage: bossDeath.stage } : null; },
    get renderScale() { return qualityScale; },
    get dpr() { return dpr; },
    get baseDpr() { return baseDpr; },
    setQuality: function (v) {
      qualityScale = clamp(Number(v) || 1, 0.5, 1);
      perfWin.t = 0; perfWin.n = 0; perfWin.lock = 8;
      applyRenderResolution();
      return qualityScale;
    },
    get cine() { return cine ? { type: cine.type, t: cine.t, dur: cine.dur } : null; },
    get ult() { return ultSeq ? { hero: ultSeq.hero, t: ultSeq.t, dur: ultSeq.dur, steps: ultSeq.steps.length } : null; },
    get worldTime() { return game.t; },
    get held() { return { left: held.left, right: held.right, attack: held.attack, jump: held.jump }; },
    get joy() { return { active: joy.active, id: joy.id, dx: joy.dx, dy: joy.dy }; },
    get hazards() { return hazards; },
    get party() { return party; },
    get activeSlot() { return activeSlot; },
    get switchCD() { return switchCD; },
    get unlocks() { return unlockedLevels.slice(); },
    get ultSprites() { return particles.filter(function (p) { return p.kind === 'pillar' || p.kind === 'rock' || p.kind === 'tornado' || p.kind === 'dragon' || p.kind === 'starsigil' || p.kind === 'inkmoon'; }).length; },
    start: function (lv, hid, opts) { startLevel(lv, hid, opts || { fresh: true }); return true; },
    respawn: function () { respawnFromCheckpoint(); },
    title: function () { goTitle(); },
    teleport: function (x) { if (player) { player.x = clamp(x, 40, level.length - 50); cam.x = clamp(player.x - viewW * 0.37, 0, Math.max(0, level.length - viewW)); if (arena) player.x = clamp(player.x, arena.left + 34, arena.right - 34); } return player ? player.x : null; },
    attack: function (idx) { if (player && !ultSeq && player.state !== 'dead') { startAttack(clamp(idx | 0, 0, lastAttackIndex(player.cfg))); } return player ? player.state : null; },
    energy: function (v) { if (player) player.energy = clamp(v == null ? 100 : v, 0, 100); return player ? player.energy : null; },
    hp: function (v) { if (player) { player.hp = clamp(v == null ? player.maxHp : v, 0, player.maxHp); } return player ? player.hp : null; },
    spawn: function (kind, x, opt) { return spawnEnemy(kind, x, opt || {}); },
    killAll: function () { enemies.slice().forEach(function (e) { if (!e.dead) killEnemy(e, { silent: true }); }); },
    defeatBoss: function () { if (boss) { boss.hp = 1; damageBoss(boss, 9999, { crit: false, heavy: true, noEnergy: true, noCombo: true }); } },
    forceBoss: function () { if (level && level.boss && !boss) { player.x = level.boss.at * level.length + 10; } },
    hitBoss: function (n) { if (boss && !boss.dead) damageBoss(boss, n || 10, { crit: false, heavy: true, noEnergy: true, noCombo: true, hitstop: 0.02, shake: 3 }); return boss ? boss.hp : null; },
    hurt: function (n) { if (!player) return false; player.invuln = 0; return hitPlayer(n || 10, { fromX: player.x + 60, knock: 200, src: 'debug' }); },
    get nextEncounter() { return nextEncounter; },
    get checkpoint() { return { index: checkpointIndex, x: checkpointX, energy: checkpointEnergy }; },
    openSettings: function () { openSettings(false); },
    closeSettings: function () { closeSettings(); },
    cutin: function (dur) { if (player) showCutin(player.cfg, player.cfg.ult.name, dur || 760); },
    endLevel: function () { endLevel(); },
    setCamera: function (x) { cam.x = clamp(x, 0, Math.max(0, level.length - viewW)); },
    bossAction: function (name) { if (boss) startBossAction(boss, name); },
    switchHero: function (idx, opts) { return switchHeroSlot(idx | 0, opts || { auto: true }); },
    unlockAll: function () { for (var i = 1; i < LEVELS.length; i++) unlockLevel(i); if (mode === 'title') updateTitleUI(); return unlockedLevels.slice(); },
    errors: []
  };
  window.addEventListener('error', function (ev) {
    if (window.__INK && window.__INK.errors) window.__INK.errors.push(String(ev.message || ev.error || 'error'));
  });
  window.addEventListener('unhandledrejection', function (ev) {
    if (window.__INK && window.__INK.errors) window.__INK.errors.push(String(ev.reason || 'rejection'));
  });

  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    if (!(location.protocol === 'http:' || location.protocol === 'https:')) return;
    try {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    } catch (e) {}
  }
  function init() {
    resize();
    loadUnlocks();
    buildTitle();
    bindControls();
    bindUI();
    ['pointerdown', 'keydown', 'touchstart', 'touchend', 'click'].forEach(function (evt) {
      window.addEventListener(evt, function () { ensureAudio(); }, { capture: true, passive: true });
    });
    var touchDevice = isTouchDevice();
    if (touchDevice) {
      document.body.classList.add('touch-ui');
      var hint = document.querySelector('.title-actions .hint');
    if (hint) hint.textContent = '左侧摇杆左右移动 · 右侧编队切换甲虫 · 右下按键战斗 · 连按攻击打出五段连击';
    }
    updateFsToggle();
    window.addEventListener('load', function () { resize(); });
    registerSW();
    lastFrame = performance.now();
    game.t = 0;
    syncGameMode();
    requestAnimationFrame(frame);
    // 首屏加载成功（仅用于隐藏启动兜底提示，不影响游戏逻辑）
    window.__gameBooted = true;
    if (window.__bootTimer) clearTimeout(window.__bootTimer);
    var bf = document.getElementById('bootFallback');
    if (bf) bf.hidden = true;
  }
  init();
})();
