/* ==========================================================================
   《甲虫冒险》数据表：英雄基础属性 / 墨妖 / 关卡
   英雄的五段连击、关键帧姿态与技能/奥义姿态配置在 js/combat.js 中（运行时写入 STG.HEROES[i]）。
   ========================================================================== */
(function () {
  'use strict';
  var STG = (window.STG = window.STG || {});

  /* ---------------- 英雄 ---------------- */
  STG.HEROES = [
    {
      id: 'qinglan', name: '青岚', en: 'QINGLAN', glyph: '岚',
      title: '狐耳感应剑机', role: '甲虫剑士 · 青绿',
      accent: '#2af5d0', accent2: '#eafffb', dark: '#0c2631', armor: '#2b3c49', armorLight: '#8fa3b3',
      hp: 70, speed: 1.0, weight: 1.0, crit: 0.08, critMul: 1.6, weapon: 'katana', head: 'fox',
    desc: '轻装甲虫剑士。五段普攻「起风·横切 → 回风·逆袈裟 → 落樱·二连 → 燕返·挑月 → 风绝·居合」，小技能「风切」前突斩并放出风刃。',
      skill: { name: '风切', cd: 4.5, dmg: 16, bladeDmg: 14 },
      ult: { name: '千刃风岚', cost: 100, dmg: 45 },
    },
    {
      id: 'panyan', name: '磐岩', en: 'PANYAN', glyph: '岩',
      title: '单眼熔炉重拳机', role: '重装拳机 · 琥珀',
      accent: '#ffb22e', accent2: '#ffe6a6', dark: '#2e2a27', armor: '#494541', armorLight: '#b8c3cc',
      hp: 90, speed: 0.92, weight: 1.25, crit: 0.06, critMul: 1.6, weapon: 'gauntlet', head: 'cyclops',
    desc: '工业重装拳机。五段普攻「崩拳·直刺 → 摆拳·横锤 → 靠山·铁肘 → 炮拳·连环 → 崩山·陨星」，小技能「震地」范围破防。',
      skill: { name: '震地', cd: 5.5, dmg: 24, radius: 210 },
      ult: { name: '崩山', cost: 100, dmg: 52 },
    },
    {
      id: 'chiyu', name: '赤羽', en: 'CHIYU', glyph: '羽',
      title: '黄金尖喙长枪机', role: '轨道枪机 · 绯红',
      accent: '#ff5c5f', accent2: '#ffd978', dark: '#2b1020', armor: '#7d2633', armorLight: '#f0d9b0',
      hp: 70, speed: 1.0, weight: 1.0, crit: 0.08, critMul: 1.6, weapon: 'lance', head: 'beak',
    desc: '高速轨道枪机。五段普攻「穿云刺 → 盘龙扫 → 挑星 → 梨花·三叠 → 龙牙·破军」，小技能「穿云刺」长距离贯穿。',
      skill: { name: '穿云刺', cd: 5.0, dmg: 26 },
      ult: { name: '龙牙破', cost: 100, dmg: 55 },
    },
    {
      id: 'bailu', name: '白露', en: 'BAILU', glyph: '露',
      title: '单镜狙击弓机', role: '狙击弓机 · 天蓝',
      accent: '#54c8ff', accent2: '#e6f8ff', dark: '#0c2238', armor: '#2c4c6a', armorLight: '#e8f4ff',
      hp: 60, speed: 0.95, weight: 0.9, crit: 0.1, critMul: 1.6, weapon: 'bow', head: 'scope', ranged: true,
    desc: '狙击重弓机。五段普攻「瞬步·速射 → 旋身·双星 → 弦月·连珠 → 回风·燕射 → 贯星·天穹」踏空连射，小技能「追星箭」蓄力贯穿。',
      skill: { name: '追星箭', cd: 4.5, dmg: 26, pierce: 3 },
      ult: { name: '落星箭雨', cost: 100, dmg: 50 },
    },
    {
      id: 'yeya', name: '夜鸦', en: 'YEYA', glyph: '鸦',
      title: '四目隐袭机', role: '隐袭机 · 紫罗兰',
      accent: '#c37aff', accent2: '#ff6b9e', dark: '#150b26', armor: '#3e2067', armorLight: '#a57ed1',
      hp: 50, speed: 1.12, weight: 0.85, crit: 0.16, critMul: 1.6, weapon: 'twin', head: 'crow',
    desc: '四目隐袭甲虫，全场最快。五段普攻「掠影·左刃 → 追魂·右刃 → 影舞·乱切 → 鸦羽·回旋 → 月蚀·影袭」，终结技必暴击；小技能「影步」无敌瞬斩。',
      skill: { name: '影步', cd: 4.0, dmg: 12 },
      ult: { name: '影袭', cost: 100, dmg: 56 },
    },
  ];

  /* ---------------- 墨妖 ---------------- */
  STG.ENEMIES = {
    slime: { name: '墨滴怪', en: 'INKLING', hp: 20, dmg: 10, eliteHp: 40, eliteDmg: 15, eliteName: '金纹墨滴', speed: 135, weight: 0.8, halfW: 34, h: 58, ai: 'slime', cd: 2.1, accent: '#b8ff3c', accent2: '#58f2ff' },
    imp: { name: '尖牙鬼', en: 'FANG IMP', hp: 30, dmg: 10, eliteHp: 50, eliteDmg: 15, eliteName: '金角鬼', speed: 158, weight: 0.9, halfW: 32, h: 106, ai: 'imp', cd: 1.8, accent: '#ff3d9a', accent2: '#ffe14a' },
    wolf: { name: '影狼', en: 'SHADE WOLF', hp: 40, dmg: 15, eliteHp: 70, eliteDmg: 20, eliteName: '雾隐狼王', speed: 215, weight: 0.95, halfW: 52, h: 94, ai: 'wolf', cd: 2.4, accent: '#3fd6ff', accent2: '#9be8ff' },
    guard: { name: '盾卫', en: 'BULWARK', hp: 50, dmg: 15, eliteHp: 80, eliteDmg: 20, eliteName: '雨夜铁卫', speed: 92, weight: 1.9, halfW: 38, h: 136, ai: 'guard', cd: 2.3, accent: '#3df5c0', accent2: '#ffd978' },
    archer: { name: '骸弓手', en: 'BONE ARCHER', hp: 30, dmg: 10, eliteHp: 50, eliteDmg: 15, eliteName: '钟楼猎手', speed: 108, weight: 0.8, halfW: 30, h: 132, ai: 'archer', cd: 2.1, accent: '#9fffd0', accent2: '#ffe08a' },
    brute: { name: '重甲怪', en: 'IRON BRUTE', hp: 80, dmg: 20, eliteHp: 130, eliteDmg: 25, eliteName: '雷狱力士', speed: 76, weight: 3.0, halfW: 58, h: 176, ai: 'brute', cd: 2.6, accent: '#ff4b2e', accent2: '#ffc46b' },
    mage: { name: '幽术师', en: 'VOID MAGE', hp: 40, dmg: 10, eliteHp: 70, eliteDmg: 15, eliteName: '虚瞳', speed: 100, weight: 0.8, halfW: 34, h: 150, ai: 'mage', cd: 2.3, accent: '#ff62d4', accent2: '#58ffe4' },
    bomber: { name: '爆裂墨灵', en: 'BLAST WRETCH', hp: 20, dmg: 15, eliteHp: 40, eliteDmg: 20, eliteName: '白热墨灵', speed: 168, weight: 0.9, halfW: 38, h: 92, ai: 'bomber', cd: 1.5, accent: '#ffe23c', accent2: '#ff5a2a' },
    mini: { name: '小墨滴', en: 'TINY INKLING', hp: 6, dmg: 6, eliteHp: 6, eliteDmg: 6, eliteName: '小墨滴', speed: 150, weight: 0.5, halfW: 18, h: 28, ai: 'slime', cd: 1.6, accent: '#b8ff3c', accent2: '#58f2ff', mini: true },
  };

  STG.VARIANTS = {
    guard: {
      sand: { name: '沙海守墓人', accent: '#f3c35f', accent2: '#ffe6a1', palette: 'sand' },
      rain: { name: '雨夜铁卫', accent: '#63f2ff', accent2: '#ffd978', palette: 'rain' },
    },
    mage: {
      frost: { name: '霜语术士', accent: '#bfe9ff', accent2: '#ffd978', palette: 'frost' },
    },
    wolf: {
      void: { name: '夜爪', accent: '#8f6cff', accent2: '#ff6b9e', palette: 'void' },
    },
  };

  /* ---------------- 关卡 ---------------- */
  function spec(type, n, opt) {
    var o = { type: type, n: n || 1 };
    if (opt) for (var k in opt) o[k] = opt[k];
    return o;
  }
  function elite(type, name, variant) {
    var e = { type: type, n: 1, elite: true };
    if (name) e.name = name;
    if (variant) e.variant = variant;
    return e;
  }

  STG.LEVELS = [
    {
      num: 1, name: '墨门长夜', en: 'THE LONG NIGHT', theme: 'moonwood', length: 20000,
      accent: '#5df5d0', accent2: '#ffd978', music: { root: 45, scale: 'minorPent', bpm: 92 },
      subtitle: '墨林尽头的炉火，烧穿了半座山门', tip: '长按方向移动，连按攻击键打出五段连击；终结式才能破开盾卫',
      sections: [
        { at: 0, name: '月下墨林', en: 'MOONLIT INKWOOD', theme: 'moonwood', accent: '#5df5d0', accent2: '#ffd978', subtitle: '竹影、月色与被惊起的流萤', music: { root: 45, scale: 'minorPent', bpm: 92 } },
        { at: 0.47, name: '熔炉遗境', en: 'EMBERFALL FOUNDRY', theme: 'emberfall', accent: '#ff9a3c', accent2: '#ffd27a', subtitle: '断桥尽头，铁与火仍在呼吸', music: { root: 41, scale: 'phrygian', bpm: 104 } },
      ],
      encounters: [
        { at: 0.09, waves: [[spec('slime', 2), spec('imp', 1)]] },
        { at: 0.19, waves: [[spec('wolf', 2)], [spec('imp', 2), spec('archer', 1)]] },
        { at: 0.29, waves: [[spec('guard', 1), spec('archer', 2)], [spec('slime', 2), spec('imp', 2)]] },
        { at: 0.39, waves: [[elite('wolf', '雾隐狼王'), spec('wolf', 1)], [spec('mage', 1), spec('slime', 2)]] },
        { at: 0.52, waves: [[spec('bomber', 2), spec('imp', 2)], [spec('guard', 1), spec('archer', 1)]] },
        { at: 0.62, waves: [[spec('brute', 1), spec('archer', 1)], [spec('wolf', 2), spec('bomber', 1)]] },
        { at: 0.72, waves: [[elite('brute', '雷狱力士'), spec('bomber', 1)], [elite('mage', '霜语术士', 'frost'), spec('wolf', 1)]] },
        { at: 0.81, waves: [[spec('brute', 1), spec('imp', 2)], [elite('slime', '金纹墨滴'), elite('imp', '金角鬼')]] },
      ],
  boss: { type: 'colossus', name: '熔核巨像', en: 'THE MOLTEN COLOSSUS', title: '熔炉之主', at: 0.92, hp: 300, phase2: 150, dmg: 23 },
      exit: false,
    },
    {
      num: 2, name: '无面王座', en: 'THE FACELESS THRONE', theme: 'rainfall', length: 22000,
      accent: '#5fd6ff', accent2: '#ffd06a', music: { root: 43, scale: 'minorPent', bpm: 100 },
      subtitle: '长街的灯还亮着，蚀月下的王座正在等人', tip: '五段连击与奥义都能破防；终结式命中后立刻闪避收招',
      sections: [
        { at: 0, name: '雨夜残城', en: 'RAINLIT RUINS', theme: 'rainfall', accent: '#5fd6ff', accent2: '#ffd06a', subtitle: '长街的灯还亮着，守夜人已经换了三批', music: { root: 43, scale: 'minorPent', bpm: 100 } },
        { at: 0.47, name: '烬月王座', en: 'THE EMBER THRONE', theme: 'throne', accent: '#ff3b57', accent2: '#b273ff', subtitle: '蚀月之下，无面之王等待最后一刀', music: { root: 40, scale: 'phrygian', bpm: 118 } },
      ],
      encounters: [
        { at: 0.09, waves: [[elite('guard', '雨夜铁卫', 'rain'), spec('archer', 1)], [spec('imp', 2), spec('bomber', 1)]] },
        { at: 0.19, waves: [[spec('archer', 2), spec('wolf', 2)], [spec('mage', 1), spec('bomber', 2)]] },
        { at: 0.29, waves: [[elite('archer', '钟楼猎手'), spec('archer', 2)], [spec('guard', 1), spec('wolf', 1)]] },
        { at: 0.39, waves: [[elite('brute', '雷狱力士'), spec('bomber', 1)], [spec('archer', 2), spec('guard', 1)]] },
        { at: 0.52, waves: [[elite('mage', '虚瞳'), elite('wolf', '夜爪', 'void')], [spec('bomber', 2), spec('wolf', 1)]] },
        { at: 0.62, waves: [[elite('guard', '沙海守墓人', 'sand'), spec('guard', 1)], [spec('bomber', 2), spec('mage', 1)]] },
        { at: 0.72, waves: [[elite('bomber', '白热墨灵'), spec('mage', 2)], [spec('brute', 1), spec('archer', 2)]] },
        { at: 0.81, waves: [[spec('brute', 1), spec('imp', 2), spec('wolf', 1)], [spec('guard', 1), spec('bomber', 2)]] },
      ],
  boss: { type: 'nightmare', name: '墨魇 · 无面之王', en: 'INK NIGHTMARE, THE FACELESS KING', title: '终章', at: 0.92, hp: 520, phase2: 260, enrage: 100, dmg: 23 },
      exit: false,
    },
  ];

  STG.ELITE_HP_UNIT = 10;
  STG.GAME_TITLE = '甲虫冒险';
  STG.GAME_EN = 'BEETLE ADVENTURE';
})();
