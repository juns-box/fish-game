'use strict';
/*
 * 大鱼吃小鱼 - 世界海域大冒险 v9
 * 开局鱼苗自选：19 种幼体鱼苗（橙子+18 物种）主菜单点选保存，或选随机每局换；
 * 闯关=世界地图选海域，每片海从小鱼苗吃起、进化到最高级虎鲸才通关解锁下一片；
 * 无尽/限时/每日/禅模式；鱼恢复 v2 鲜明画风；朝向左右翻转+俯仰钳制，头永远朝前。
 */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('gameCanvas');
  var ctx = canvas.getContext('2d');
  var sound = new window.SoundEngine();

  /* ================= 数据 ================= */
  /* 体型严格按 v2 半径制（minSize 出场 -> maxSize 形态内长满），仅小鱼苗按 Emily 要求再调小 */
  var STAGES = [
    { name: '小鱼苗', species: 'fry', size: 12.5, maxSize: 19, speed: 215, turn: 5.2, ability: '灵活转弯', glow: 'rgba(255,205,110,.4)' },
    { name: '小丑鱼', species: 'clown', size: 21, maxSize: 28, speed: 225, turn: 5.6, ability: '珊瑚宠儿', glow: 'rgba(255,150,80,.4)' },
    { name: '神仙鱼', species: 'angel', size: 28, maxSize: 36, speed: 218, turn: 4.6, ability: '长鳍吸小鱼', glow: 'rgba(255,170,210,.42)' },
    { name: '蓝吊鱼', species: 'tang', size: 36, maxSize: 46, speed: 245, turn: 4.4, ability: '冲刺强劲', glow: 'rgba(90,160,255,.45)' },
    { name: '金枪鱼', species: 'tuna', size: 46, maxSize: 58, speed: 285, turn: 3.9, ability: '极速连击', glow: 'rgba(140,230,255,.45)' },
    { name: '虎鲸', species: 'orca', size: 58, maxSize: 82, speed: 262, turn: 3.4, ability: '威慑群鱼', glow: 'rgba(200,220,255,.5)' }
  ];
  var XP_THRESHOLDS = [0, 55, 150, 300, 520, 820];

  /* 开局鱼苗自选池：原版橙子 + 18 物种幼体版，共 19 种。
     只换样子/名字/光晕，体型速度能力与 STAGES[0] 完全一致，不影响平衡。
     skinRx/skinRy/hatX/hatY 让皮肤覆盖层和缪斯帽贴合各鱼苗体型。 */
  var FRY_POOL = [
    { id: 'orange',    name: '橙子鱼苗', species: 'fry',       glow: 'rgba(255,205,110,.4)' },
    { id: 'sardine',   name: '沙丁鱼苗', species: 'sardine',   glow: 'rgba(165,216,255,.42)', skinRx: 1.55, skinRy: 0.68 },
    { id: 'clown',     name: '小丑鱼苗', species: 'clown',     glow: 'rgba(255,150,80,.4)' },
    { id: 'angel',     name: '神仙鱼苗', species: 'angel',     glow: 'rgba(255,170,210,.42)', skinRx: 1.05, skinRy: 1.28, hatY: -1.15 },
    { id: 'tang',      name: '蓝吊鱼苗', species: 'tang',      glow: 'rgba(90,160,255,.45)' },
    { id: 'puffer',    name: '河豚苗',   species: 'puffer',    glow: 'rgba(255,224,102,.42)', skinRx: 1.12, skinRy: 1.0 },
    { id: 'seahorse',  name: '海马苗',   species: 'seahorse',  glow: 'rgba(255,169,77,.42)', skinRx: 0.82, skinRy: 1.42, hatX: 0.34, hatY: -1.42 },
    { id: 'ray',       name: '魟鱼苗',   species: 'ray',       glow: 'rgba(177,151,252,.42)', skinRx: 1.28, skinRy: 1.45, hatY: -0.95 },
    { id: 'eel',       name: '鳗鱼苗',   species: 'eel',       glow: 'rgba(105,219,124,.4)', skinRx: 1.65, skinRy: 0.62 },
    { id: 'swordfish', name: '剑鱼苗',   species: 'swordfish', glow: 'rgba(116,143,252,.42)', skinRx: 1.5, skinRy: 0.72 },
    { id: 'barracuda', name: '梭鱼苗',   species: 'barracuda', glow: 'rgba(173,181,189,.42)', skinRx: 1.58, skinRy: 0.66 },
    { id: 'shark',     name: '鲨鱼苗',   species: 'shark',     glow: 'rgba(147,197,253,.42)', skinRx: 1.48, skinRy: 0.86 },
    { id: 'goldking',  name: '金鱼王苗', species: 'goldking',  glow: 'rgba(255,200,40,.55)' },
    { id: 'goldfish',  name: '金鱼苗',   species: 'goldfish',  glow: 'rgba(255,179,92,.45)' },
    { id: 'guppy',     name: '孔雀鱼苗', species: 'guppy',     glow: 'rgba(126,224,210,.45)', skinRx: 1.3, skinRy: 0.78 },
    { id: 'octopus',   name: '章鱼苗',   species: 'octopus',   glow: 'rgba(244,154,193,.45)', skinRx: 1.0, skinRy: 1.12, hatX: 0, hatY: -1.08 },
    { id: 'crab',      name: '螃蟹苗',   species: 'crab',      glow: 'rgba(244,132,95,.45)', skinRx: 1.34, skinRy: 1.0, hatX: 0.55, hatY: -0.88 },
    { id: 'turtle',    name: '海龟苗',   species: 'turtle',    glow: 'rgba(140,200,140,.42)', skinRx: 1.34, skinRy: 0.96, hatY: -1.02 },
    { id: 'lantern',   name: '灯笼鱼苗', species: 'lantern',   glow: 'rgba(165,243,252,.5)', skinRx: 1.3, skinRy: 0.92 }
  ];

  var REGIONS = [
    { name: '中国 · 南海珊瑚海', short: '南海珊瑚海', flag: '🇨🇳', pin: '🪸', x: 14, y: 72,
      top: '#5fb8c4', mid: '#2e7fa3', bottom: '#1d5a7d', sand: '#e8d29a', far: 'rgba(20,90,110,.3)', midC: '#0e7490',
      decor: 'coral', predator: 0.16, weights: { sardine: 12, clown: 14, angel: 12, tang: 8, puffer: 7, seahorse: 6, ray: 5, eel: 4, swordfish: 3, barracuda: 4, shark: 3, goldfish: 10, guppy: 11, octopus: 5, crab: 6, turtle: 5, lantern: 3 } },
    { name: '日本 · 黑潮海域', short: '黑潮海域', flag: '🇯🇵', pin: '🌊', x: 30, y: 42,
      top: '#4a7fb5', mid: '#2b5685', bottom: '#1a3d63', sand: '#9db3a8', far: 'rgba(16,52,88,.34)', midC: '#14532d',
      decor: 'rockweed', predator: 0.2, weights: { sardine: 20, clown: 6, angel: 7, tang: 9, puffer: 7, seahorse: 5, ray: 5, eel: 8, swordfish: 8, barracuda: 8, shark: 6, goldfish: 6, guppy: 7, octopus: 6, crab: 5, turtle: 6, lantern: 4 } },
    { name: '澳大利亚 · 大堡礁', short: '大堡礁', flag: '🇦🇺', pin: '🐚', x: 47, y: 74,
      top: '#6fc7b8', mid: '#3793a8', bottom: '#226b84', sand: '#f2e3b3', far: 'rgba(16,104,116,.28)', midC: '#0d9488',
      decor: 'reef', predator: 0.18, weights: { sardine: 10, clown: 13, angel: 12, tang: 15, puffer: 11, seahorse: 10, ray: 8, eel: 5, swordfish: 3, barracuda: 4, shark: 3, goldfish: 9, guppy: 10, octopus: 6, crab: 7, turtle: 8, lantern: 3 } },
    { name: '美国 · 加州海带林', short: '加州海带林', flag: '🇺🇸', pin: '🌿', x: 64, y: 38,
      top: '#5f9c86', mid: '#33685c', bottom: '#1e4740', sand: '#b7a77e', far: 'rgba(14,66,58,.34)', midC: '#14532d',
      decor: 'kelp', predator: 0.27, weights: { sardine: 14, clown: 5, angel: 6, tang: 7, puffer: 7, seahorse: 5, ray: 8, eel: 9, swordfish: 7, barracuda: 12, shark: 9, goldfish: 5, guppy: 6, octopus: 7, crab: 8, turtle: 6, lantern: 4 } },
    { name: '北极 · 冰海', short: '北极冰海', flag: '🧊', pin: '❄️', x: 78, y: 66,
      top: '#bcd9ea', mid: '#6f9fc0', bottom: '#3a648c', sand: '#cfe3ee', far: 'rgba(190,225,245,.75)', midC: '#7fb6d9',
      decor: 'ice', predator: 0.34, weights: { sardine: 13, clown: 4, angel: 5, tang: 5, puffer: 6, seahorse: 4, ray: 6, eel: 8, swordfish: 9, barracuda: 11, shark: 12, goldfish: 4, guppy: 5, octopus: 6, crab: 6, turtle: 5, lantern: 6 } },
    { name: '马里亚纳 · 深渊', short: '马里亚纳深渊', flag: '🌋', pin: '👑', x: 85, y: 28,
      top: '#16283f', mid: '#0d1a2e', bottom: '#050b16', sand: '#2a3040', far: 'rgba(10,22,44,.55)', midC: '#111827',
      decor: 'abyss', predator: 0.38, weights: { sardine: 8, clown: 3, angel: 4, tang: 4, puffer: 6, seahorse: 3, ray: 7, eel: 12, swordfish: 9, barracuda: 10, shark: 13, goldfish: 3, guppy: 4, octopus: 9, crab: 6, turtle: 4, lantern: 14 } }
  ];

  var REGION_TARGETS = [5, 5, 5, 5, 5, 5]; /* 每海域目标形态 stage 下标：全部最高级虎鲸 */

  var SPECIES = {
    sardine:   { name: '沙丁鱼', desc: '银亮小鱼，成群结队', base: 20, rMin: 9, rMax: 15, xp: 8, score: 12, speed: 92 },
    clown:     { name: '小丑鱼', desc: '橙白条纹，爱绕珊瑚', base: 24, rMin: 12, rMax: 20, xp: 11, score: 18, speed: 70 },
    angel:     { name: '神仙鱼', desc: '圆盘身体，长鳍飘飘', base: 30, rMin: 15, rMax: 26, xp: 14, score: 24, speed: 56 },
    tang:      { name: '蓝吊鱼', desc: '蓝身黄尾，游得快', base: 32, rMin: 15, rMax: 26, xp: 16, score: 28, speed: 104 },
    puffer:    { name: '河豚', desc: '受惊鼓成刺球', base: 30, rMin: 15, rMax: 27, xp: 15, score: 26, speed: 48 },
    seahorse:  { name: '海马', desc: '竖着游，尾巴卷卷', base: 24, rMin: 13, rMax: 20, xp: 20, score: 42, speed: 30 },
    ray:       { name: '魟鱼', desc: '贴着海底滑翔', base: 46, rMin: 24, rMax: 40, xp: 22, score: 44, speed: 62 },
    eel:       { name: '鳗鱼', desc: '扭着身子钻珊瑚', base: 42, rMin: 18, rMax: 32, xp: 20, score: 40, speed: 78 },
    swordfish: { name: '剑鱼', desc: '长剑瞄准直冲，小心', base: 52, rMin: 26, rMax: 44, xp: 26, score: 58, speed: 96 },
    barracuda: { name: '梭鱼', desc: '尖牙埋伏，突然加速', base: 50, rMin: 24, rMax: 42, xp: 26, score: 58, speed: 88 },
    shark:     { name: '鲨鱼', desc: '海中霸主，躲远点', base: 74, rMin: 34, rMax: 58, xp: 40, score: 110, speed: 96 },
    goldfish:  { name: '金鱼', desc: '大尾鳍飘飘，慢悠悠', base: 24, rMin: 10, rMax: 17, xp: 10, score: 16, speed: 52, gentle: true },
    guppy:     { name: '孔雀鱼', desc: '彩虹大尾，一窜一窜', base: 18, rMin: 8, rMax: 13, xp: 7, score: 11, speed: 86, gentle: true },
    octopus:   { name: '章鱼', desc: '受惊喷墨逃跑', base: 36, rMin: 16, rMax: 28, xp: 24, score: 52, speed: 58, gentle: true },
    crab:      { name: '螃蟹', desc: '贴着海底横着走', base: 30, rMin: 13, rMax: 22, xp: 18, score: 38, speed: 44, gentle: true },
    turtle:    { name: '海龟', desc: '慢速大个，不欺负小鱼', base: 52, rMin: 24, rMax: 38, xp: 30, score: 70, speed: 38, gentle: true },
    lantern:   { name: '灯笼鱼', desc: '头顶小灯，深海发光', base: 28, rMin: 13, rMax: 21, xp: 18, score: 40, speed: 54, gentle: true },
    goldking:  { name: '金鱼王', desc: '稀有金鱼，抓住大奖', base: 30, rMin: 16, rMax: 20, xp: 60, score: 300, speed: 118 }
  };
  var DEX_ORDER = ['sardine','clown','angel','tang','puffer','seahorse','ray','eel','swordfish','barracuda','shark','goldfish','guppy','octopus','crab','turtle','lantern','goldking'];

  var TALENTS = [
    { id: 'suction', icon: '🌀', name: '吸力嘴', desc: '附近小鱼自动被吸过来' },
    { id: 'lightning', icon: '⚡', name: '闪电尾', desc: '冲刺不消耗体力' },
    { id: 'armor', icon: '🛡', name: '厚鳞甲', desc: '被咬一次不死（每局一次）' },
    { id: 'magnet', icon: '🧲', name: '珍珠磁铁', desc: '道具自动飞向你' },
    { id: 'swift', icon: '💨', name: '疾风鳍', desc: '游速 +18%' },
    { id: 'bigmouth', icon: '👄', name: '大嘴巴', desc: '能吃比自己大一点的鱼' },
    { id: 'combo', icon: '🔥', name: '连击之心', desc: '连击保持时间翻倍' },
    { id: 'luck', icon: '🍀', name: '幸运鳞', desc: '珍珠收益翻倍' }
  ];

  var SKINS = [
    { id: 'default', name: '原生态', desc: '每种鱼本来的样子', price: 0 },
    { id: 'gold', name: '金鳞', desc: '金光闪闪的鳞片+金色拖光', price: 60 },
    { id: 'neon', name: '夜光', desc: '深海夜光条纹，越暗越亮', price: 90 },
    { id: 'muse', name: '黄羽绒缪斯鱼', desc: '黄色羽绒+米白针织帽', price: 120 }
  ];

  var ACHIEVEMENTS = [
    { id: 'combo10', name: '连击高手', desc: '达成 10 连击' },
    { id: 'orca', name: '进化到虎鲸', desc: '任意模式进化成虎鲸' },
    { id: 'bosskill', name: '称霸海域', desc: '击败鲨鱼王' },
    { id: 'goldking', name: '抓住金鱼王', desc: '吃掉稀有金鱼王' },
    { id: 'nearmiss', name: '擦边大师', desc: '单局惊险逃生 5 次' },
    { id: 'traveler', name: '环游世界', desc: '闯关通关第 3 片海域' },
    { id: 'score5000', name: '高分猎手', desc: '单局得分 5000' },
    { id: 'dexall', name: '图鉴收藏家', desc: '吃齐 18 种鱼' }
  ];

  var DIFFS = {
    easy: { predatorMul: 0.65, speedMul: 0.88 },
    normal: { predatorMul: 1, speedMul: 1 },
    hard: { predatorMul: 1.45, speedMul: 1.14 }
  };

  /* ================= 存档 ================= */
  var profile = loadProfile();
  function loadProfile() {
    var def = { pearls: 0, skins: ['default'], skin: 'default', dex: [], ach: [], best: 0,
      leaderboard: [], dailyBest: {}, unlockedRegion: 0, campaignBestRegion: 0, difficulty: 'normal',
      regionStars: {}, regionBest: {}, clearedRegion: -1, fryChoice: 'orange' };
    try {
      var raw = localStorage.getItem('fish_v3_profile');
      if (raw) { var p = JSON.parse(raw); for (var k in def) if (p[k] === undefined) p[k] = def[k]; return p; }
    } catch (e) {}
    return def;
  }
  function saveProfile() { try { localStorage.setItem('fish_v3_profile', JSON.stringify(profile)); } catch (e) {} }

  /* ================= 状态 ================= */
  var W = 0, H = 0, DPR = 1;
  /* 自适应画质：帧率持续低自动降级（降 DPR/关阴影/减粒子），流畅优先 */
  var quality = { tier: 0, ema: 16.7, frames: 0 };
  var bgCache = null, bgKey = '', decorVersion = 0;
  function isForcedLandscape() { return $('app').classList.contains('force-landscape'); }
  function dprCap() {
    if (isForcedLandscape()) return quality.tier >= 2 ? 0.9 : 1; /* 旋转合成层像素量减到 1/4 */
    if (W > H) return quality.tier >= 2 ? 1 : quality.tier === 1 ? 1.25 : 1.5;
    return quality.tier >= 2 ? 1.25 : quality.tier === 1 ? 1.5 : 2;
  }
  var state = {
    screen: 'menu', mode: 'campaign', region: 0, regionFade: 0, pendingRegion: -1,
    time: 0, score: 0, pearlsEarned: 0, timer: 0, danger: 0, night: 0, current: 0, currentDir: 1,
    eventTimer: 18, spawnTimer: 0, pickupTimer: 6, jellyTimer: 9, goldTimer: 38,
    boss: null, bossSpawned: false, paused: false, over: false, won: false,
    nearMiss: 0, eaten: 0, startRegion: 0, maxRegion: 0, camX: 0, shake: 0, cleared: false, fryIdx: 0
  };
  var player = null;
  var fishes = [], pickups = [], jellies = [], popups = [], bubbles = [], particles = [], decor = [], farDecor = [];
  var rng = Math.random;
  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function rand(a, b) { return a + rng() * (b - a); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function dist(x1, y1, x2, y2) { var dx = x2 - x1, dy = y2 - y1; return Math.sqrt(dx * dx + dy * dy); }
  function angleLerp(a, b, t) {
    var d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return a + d * clamp(t, 0, 1);
  }
  /* 朝向：左右翻转 + 俯仰钳制，头永远朝运动方向、尾巴在后 */
  var MAX_PITCH = 0.52; /* 约 30°，优雅不倒栽 */
  function maxPitchFor(species) {
    return species === 'seahorse' ? 0.16 : species === 'ray' ? 0.28 :
      (species === 'crab' || species === 'turtle' || species === 'octopus') ? 0.18 : MAX_PITCH;
  }
  function updateHeading(e, dt, species) {
    var sp = Math.sqrt(e.vx * e.vx + e.vy * e.vy);
    if (sp < 12) return;
    if (Math.abs(e.vx) > 18) e.face = e.vx < 0 ? -1 : 1;
    var max = maxPitchFor(species);
    var target = clamp(Math.atan2(e.vy, Math.max(26, Math.abs(e.vx))), -max, max);
    e.pitch += (target - e.pitch) * Math.min(1, dt * 5.5);
    e.pitch = clamp(e.pitch, -max, max);
    e.angle = Math.atan2(Math.sin(e.pitch), e.face * Math.cos(e.pitch));
  }
  function headingVector(e) {
    return { x: e.face * Math.cos(e.pitch), y: Math.sin(e.pitch) };
  }
  function vibrate(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }

  function resize() {
    var app = $('app');
    var newW = app.clientWidth, newH = app.clientHeight;
    if (!newW || !newH) return; /* WebView 旋转途中可能报 0 尺寸，忽略等下一次 */
    /* 用户在强制横屏时把手机真转过来了：已是真横屏，撤掉旋转免得叠两层 */
    if (isForcedLandscape() && window.innerWidth > window.innerHeight) {
      app.classList.remove('force-landscape');
      newW = app.clientWidth; newH = app.clientHeight;
      if (!newW || !newH) return;
    }
    W = newW; H = newH;
    var newDPR = Math.min(window.devicePixelRatio || 1, dprCap());
    /* 尺寸/DPR 没真变就不动 canvas：重置 canvas.width 和背景缓存重建都很贵，
       旋转动画的 resize 风暴里反复做会把主线程堵死，看起来像卡死 */
    if (canvas.width !== Math.round(W * newDPR) || canvas.height !== Math.round(H * newDPR)) {
      DPR = newDPR;
      canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
      /* 不清 bgKey：缓存 key 含 W/H/DPR，真变了自然重建，没变直接复用 */
    }
    if (player) { player.x = clamp(player.x, 30, W - 30); player.y = clamp(player.y, 60, H - 40); }
    var lb = $('landscapeBtn');
    if (lb) {
      lb.textContent = isForcedLandscape() ? '⟳ 竖屏' : '⟳ 横屏';
      /* 已真横屏（手机横过来了）时按钮没活干，藏起来免得点了没反应像卡死 */
      lb.style.display = (!isForcedLandscape() && W > H) ? 'none' : '';
    }
  }
  /* 外部 resize（地址栏伸缩/旋转动画）防抖合并；按钮切换走同步 resize() 立刻生效 */
  var resizeTimer = 0;
  function scheduleResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 80);
  }
  window.addEventListener('resize', scheduleResize);

  /* ================= 背景装饰生成 ================= */
  function genDecor(regionIdx) {
    var r = REGIONS[regionIdx];
    decor = []; farDecor = []; decorVersion++; bgKey = '';
    var i, x;
    for (i = 0; i < 7; i++) farDecor.push({ x: rng(), s: rand(0.7, 1.5), v: rng() });
    var kinds = { coral: ['coral', 'grass', 'fan', 'anemone', 'grass', 'brain', 'pebble', 'coral', 'grass', 'urchin', 'shell', 'grass'],
      rockweed: ['rock', 'weed', 'grass', 'rock', 'pebble', 'weed', 'grass', 'shell', 'urchin', 'grass'],
      reef: ['coral', 'anemone', 'grass', 'fan', 'brain', 'grass', 'coral', 'shell', 'grass', 'urchin'],
      kelp: ['kelp', 'grass', 'rock', 'kelp', 'pebble', 'grass', 'kelp', 'urchin', 'grass', 'rock'],
      ice: ['icecol', 'rock', 'grass', 'icecol', 'pebble', 'icecol', 'grass', 'shell', 'rock'],
      abyss: ['vent', 'rock', 'glowplant', 'vent', 'pebble', 'rock', 'vent', 'glowplant', 'grass'] }[r.decor];
    for (i = 0; i < kinds.length; i++) {
      /* 随机错落，不等距排列 */
      x = (i + 0.15 + rng() * 0.85) / kinds.length;
      decor.push({ kind: kinds[i], x: x, s: rand(0.6, 1.4), v: rng(), hue: rng() });
    }
    decor.sort(function (a, b) { return a.s - b.s; }); /* 小的在后、大的在前 */
    bubbles = [];
    for (i = 0; i < 24; i++) bubbles.push({ x: rng(), y: rng(), r: rand(1.2, 4.2), sp: rand(9, 30), wob: rng() * 6.28 });
  }

  /* ================= 分层背景（v4 重做：柔和景深、飘带水草、多形态珊瑚） ================= */
  function duneY(x, base) {
    return base + Math.sin((x + state.camX * 0.8) * 0.006) * 16
      + Math.sin((x + state.camX * 0.8) * 0.017 + 1.7) * 7;
  }
  function drawBackground(dt) {
    /* 静态层（渐变/光柱/远景/装饰/海床）预渲染离屏缓存，每帧只贴图+动态气泡，
       不再每帧重算几百个贝塞尔和渐变——横屏卡顿主因之一 */
    var key = state.region + '|' + W + 'x' + H + '|' + DPR + '|' + decorVersion;
    if (key !== bgKey || !bgCache) {
      bgKey = key;
      bgCache = document.createElement('canvas');
      bgCache.width = Math.round((W + 120) * DPR); bgCache.height = Math.round(H * DPR);
      var mainCtx = ctx, savedCam = state.camX;
      ctx = bgCache.getContext('2d');
      ctx.setTransform(DPR, 0, 0, DPR, 60 * DPR, 0);
      state.camX = 0;
      drawBackgroundStatic();
      state.camX = savedCam;
      ctx = mainCtx;
    }
    var par = clamp(-state.camX * 0.35, -38, 38);
    ctx.drawImage(bgCache, -60 + par, 0, W + 120, H);
    if (quality.tier < 2) drawForegroundGrass(REGIONS[state.region]);
    drawBubbles(dt);
    if (state.night > 0) { ctx.fillStyle = 'rgba(2,6,24,' + (0.45 * state.night) + ')'; ctx.fillRect(0, 0, W, H); }
    if (state.regionFade > 0) { ctx.fillStyle = 'rgba(3,30,52,' + state.regionFade + ')'; ctx.fillRect(0, 0, W, H); }
  }
  function drawBackgroundStatic() {
    var r = REGIONS[state.region];
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, r.top); g.addColorStop(0.45, r.mid); g.addColorStop(1, r.bottom);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    /* 水面柔光晕 */
    if (state.region < 5) {
      var glow = ctx.createRadialGradient(W * 0.68, -H * 0.18, 10, W * 0.68, -H * 0.18, H * 0.95);
      glow.addColorStop(0, state.region === 4 ? 'rgba(224,242,254,.34)' : 'rgba(254,249,195,.30)');
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    }

    /* 斜射光柱：宽、柔、淡，边缘羽化 */
    if (state.region < 5) {
      ctx.save();
      for (var i = 0; i < 3; i++) {
        var lx = (i * 0.34 + 0.02 + Math.sin(state.time * 0.05 + i * 2) * 0.015) * W - state.camX * 0.12;
        var bw = W * (0.16 + i * 0.035);
        var rayG = ctx.createLinearGradient(lx, 0, lx + bw, 0);
        var rayC = state.region === 4 ? '224,242,254' : '255,250,205';
        rayG.addColorStop(0, 'rgba(' + rayC + ',0)');
        rayG.addColorStop(0.5, 'rgba(' + rayC + ',0.075)');
        rayG.addColorStop(1, 'rgba(' + rayC + ',0)');
        ctx.fillStyle = rayG;
        ctx.beginPath();
        ctx.moveTo(lx, -20); ctx.lineTo(lx + bw, -20);
        ctx.lineTo(lx + bw + W * 0.13, H * 0.82); ctx.lineTo(lx + W * 0.13, H * 0.82);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }

    drawFarLayer(r);
    drawMidLayer(r, 0);
    drawSeabed(r);
  }
  function drawBubbles(dt) {
    /* 悬浮微粒景深：远层小而淡、近层气泡 */
    ctx.save();
    for (var pi = 0; pi < 26; pi++) {
      var px = ((pi * 0.173 + state.time * 0.004 * (1 + pi % 3)) % 1.05) * W - state.camX * 0.18;
      var py = ((pi * 0.291 + Math.sin(state.time * 0.4 + pi) * 0.008) % 1) * H;
      ctx.fillStyle = 'rgba(255,255,255,' + (0.05 + (pi % 4) * 0.025) + ')';
      ctx.beginPath(); ctx.arc(px, py, 0.8 + (pi % 3) * 0.7, 0, 6.29); ctx.fill();
    }
    var bStep = quality.tier >= 2 ? 2 : 1;
    for (var b = 0; b < bubbles.length; b += bStep) {
      var bb = bubbles[b];
      bb.y -= bb.sp * dt / H;
      if (bb.y < -0.02) { bb.y = 1.02; bb.x = rng(); }
      var bx = bb.x * W + Math.sin(state.time * 1.3 + bb.wob) * 7 - state.camX * 0.3;
      ctx.beginPath(); ctx.arc(bx, bb.y * H, bb.r, 0, 6.29);
      if (state.region === 5) {
        ctx.fillStyle = 'rgba(103,232,249,' + (0.3 + 0.28 * Math.sin(state.time * 2 + bb.wob)) + ')';
        if (quality.tier === 0) { ctx.shadowColor = '#22d3ee'; ctx.shadowBlur = 8; }
        ctx.fill(); ctx.shadowBlur = 0;
      } else {
        ctx.strokeStyle = 'rgba(255,255,255,.38)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.10)'; ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.55)';
        ctx.beginPath(); ctx.arc(bx - bb.r * 0.35, bb.y * H - bb.r * 0.35, bb.r * 0.28, 0, 6.29); ctx.fill();
      }
    }
    ctx.restore();
  }

  function ridgePath(baseY, amp, seed, par) {
    ctx.beginPath(); ctx.moveTo(-30, H);
    for (var x = -30; x <= W + 30; x += 24) {
      var xx = x + state.camX * par;
      var y = baseY - (Math.sin(xx * 0.004 + seed) * 0.5 + Math.sin(xx * 0.011 + seed * 2.3) * 0.32 + 0.82) * amp;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W + 30, H); ctx.closePath();
  }
  function drawFarLayer(r) {
    ctx.save();
    if (r.decor === 'ice') {
      /* 冰山：圆润柔边、半透明 */
      for (var i = 0; i < farDecor.length; i++) {
        var f = farDecor[i];
        var x = f.x * W * 1.2 - W * 0.1 - state.camX * 0.3;
        var w = W * 0.34 * f.s, h = H * (0.16 + f.v * 0.13);
        var ig = ctx.createLinearGradient(0, 0, 0, h * 1.6);
        ig.addColorStop(0, 'rgba(240,249,255,.88)');
        ig.addColorStop(1, 'rgba(147,197,227,.28)');
        ctx.fillStyle = ig;
        ctx.beginPath();
        ctx.moveTo(x - w / 2, H * 0.05);
        ctx.bezierCurveTo(x - w * 0.3, -h * 0.12, x - w * 0.05, h * 0.1, x + w * 0.08, H * 0.05);
        ctx.bezierCurveTo(x + w * 0.3, h * 0.02, x + w * 0.46, H * 0.07, x + w / 2, H * 0.1);
        ctx.bezierCurveTo(x + w * 0.3, H * 0.1 + h, x + w * 0.05, H * 0.1 + h * 1.3, x - w * 0.14, H * 0.1 + h);
        ctx.bezierCurveTo(x - w * 0.34, H * 0.1 + h * 0.6, x - w * 0.44, H * 0.12, x - w / 2, H * 0.05);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = 'rgba(240,249,255,.9)'; ctx.fillRect(0, 0, W, H * 0.035);
    } else {
      /* 两层雾化海底丘陵剪影（低对比、柔边） */
      ctx.fillStyle = r.far;
      ctx.globalAlpha = 0.55;
      ridgePath(H * 0.9, H * 0.13, 1.3, 0.22); ctx.fill();
      ctx.globalAlpha = 0.8;
      ridgePath(H * 0.94, H * 0.09, 4.1, 0.38); ctx.fill();
      ctx.globalAlpha = 1;
      if (r.decor === 'kelp') {
        /* 远景桥影：淡、雾化 */
        ctx.save();
        ctx.globalAlpha = 0.16; ctx.fillStyle = '#0b2e28'; ctx.strokeStyle = '#0b2e28';
        var by = H * 0.09, bx = W * 0.52 - state.camX * 0.25;
        ctx.fillRect(bx - W * 0.55, by, W * 1.1, 6);
        ctx.fillRect(bx - W * 0.3, by - H * 0.1, 8, H * 0.16);
        ctx.fillRect(bx + W * 0.26, by - H * 0.1, 8, H * 0.16);
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(bx - W * 0.55, by);
        ctx.quadraticCurveTo(bx - W * 0.02, by + H * 0.09, bx + W * 0.55, by); ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawMidLayer(r, dt) {
    var groundY = H * 0.945;
    for (var i = 0; i < decor.length; i++) {
      var d = decor[i];
      var x = d.x * (W * 1.22) - W * 0.11 - state.camX * 0.62;
      if (x < -170 || x > W + 170) continue;
      var s = d.s * Math.min(W, 540) / 355;
      var gy = duneY(x, groundY) + 6;
      ctx.save(); ctx.translate(x, gy);
      if (d.kind === 'coral') drawBranchCoral(s, d.hue);
      else if (d.kind === 'fan') drawFanCoral(s, d.hue);
      else if (d.kind === 'brain') drawBrainCoral(s, d.hue);
      else if (d.kind === 'anemone') drawAnemone(s, d.hue);
      else if (d.kind === 'kelp') drawKelp(s, d.v);
      else if (d.kind === 'weed') drawGrassClump(s * 1.15, d.v, r, 0.75);
      else if (d.kind === 'grass') drawGrassClump(s, d.v, r, 1);
      else if (d.kind === 'icecol') drawIceCol(s, d.v);
      else if (d.kind === 'vent') drawVent(s, d.v);
      else if (d.kind === 'glowplant') drawGlowPlant(s, d.v);
      else if (d.kind === 'shell') drawShell(s, d.hue);
      else if (d.kind === 'urchin') drawUrchin(s);
      else if (d.kind === 'pebble') drawPebbles(s, d.v);
      else drawRock(s, d.v, r);
      ctx.restore();
    }
  }

  /* 飘带叶片：贝塞尔面片，基部宽、尖端弯 */
  function bladePath(x0, len, bend, width) {
    ctx.beginPath();
    ctx.moveTo(x0 - width / 2, 0);
    ctx.bezierCurveTo(x0 - width * 0.4, -len * 0.45, x0 + bend * 0.55 - width * 0.18, -len * 0.8, x0 + bend, -len);
    ctx.bezierCurveTo(x0 + bend * 0.55 + width * 0.22, -len * 0.78, x0 + width * 0.42, -len * 0.42, x0 + width / 2, 0);
    ctx.closePath();
  }
  function drawGrassClump(s, v, r, alpha) {
    var palettes = {
      coral: ['#2e8b74', '#3aa88a', '#57c49a'], rockweed: ['#2f7d5c', '#3f9c72', '#5cb98a'],
      reef: ['#2e9e7e', '#43b98f', '#6fd3a7'], kelp: ['#2c7a52', '#3d9968', '#5cb584'],
      ice: ['#4d8f7d', '#63a892', '#86c2ab'], abyss: ['#1d4e4a', '#27665e', '#358377']
    };
    var pal = palettes[r.decor] || palettes.coral;
    var blades = 11;
    /* 远层：淡、矮 */
    for (var layer = 0; layer < 2; layer++) {
      for (var i = 0; i < blades; i++) {
        var t = i / (blades - 1);
        var seed = v * 17 + i * 2.39 + layer * 5.1;
        var hgt = (34 + Math.sin(seed * 3.7) * 13 + (1 - Math.abs(t - 0.5) * 2) * 26) * s * (layer ? 1 : 0.62);
        var x0 = (t - 0.5) * 52 * s + Math.sin(seed) * 5 * s;
        var sway = Math.sin(state.time * 0.9 + v * 6.28 + i * 0.55 + layer) * 9 * s;
        var bend = (t - 0.5) * 30 * s + sway;
        ctx.globalAlpha = alpha * (layer ? 0.92 : 0.42);
        var bg = ctx.createLinearGradient(0, 0, 0, -hgt);
        bg.addColorStop(0, pal[layer ? 0 : 1]);
        bg.addColorStop(1, pal[2]);
        ctx.fillStyle = bg;
        bladePath(x0, hgt, bend, (5.5 - layer) * s);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawKelp(s, v) {
    /* 长飘带海带：升到近水面、边缘波浪、气囊、半透明叠层 */
    var hgt = H * 0.62 * s;
    for (var k = 1; k >= 0; k--) {
      var baseX = (k - 0.5) * 30 * s;
      var phase = v * 6.28 + k * 1.7;
      var swayTop = Math.sin(state.time * 0.42 + phase) * 72 * s;
      var wdt = (30 - k * 6) * s;
      var pts = [];
      for (var seg = 0; seg <= 8; seg++) {
        var t = seg / 8;
        var cx = baseX + Math.sin(state.time * 0.5 + phase + t * 5.6) * 34 * s * t + swayTop * t * t;
        pts.push([cx, -hgt * t, t]);
      }
      var kg = ctx.createLinearGradient(0, 0, 0, -hgt);
      kg.addColorStop(0, 'rgba(24,84,52,.88)');
      kg.addColorStop(0.6, 'rgba(52,145,88,.72)');
      kg.addColorStop(1, 'rgba(140,210,155,.55)');
      ctx.fillStyle = kg;
      ctx.beginPath();
      pts.forEach(function (p, idx) {
        var wob = Math.sin(state.time * 1.6 + phase + p[2] * 9) * 3.2 * s;
        var hw = wdt * (1 - p[2] * 0.45) / 2 + wob;
        if (idx === 0) ctx.moveTo(p[0] - hw, p[1]); else ctx.lineTo(p[0] - hw, p[1]);
      });
      for (var j = pts.length - 1; j >= 0; j--) {
        var p2 = pts[j];
        var wob2 = Math.sin(state.time * 1.6 + phase + p2[2] * 9 + 1.2) * 3.2 * s;
        ctx.lineTo(p2[0] + wdt * (1 - p2[2] * 0.45) / 2 + wob2, p2[1]);
      }
      ctx.closePath(); ctx.fill();
      /* 中脉 + 气囊 */
      ctx.strokeStyle = 'rgba(220,245,220,.35)'; ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      pts.forEach(function (p, idx) { if (idx === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
      ctx.stroke();
      /* 侧生小叶，打破直棍轮廓 */
      ctx.fillStyle = 'rgba(96,186,124,.55)';
      for (var lf = 1; lf < 8; lf++) {
        var lp = pts[lf];
        var side = lf % 2 ? 1 : -1;
        ctx.save(); ctx.translate(lp[0] + side * wdt * 0.32, lp[1]);
        ctx.rotate(side * (0.85 + Math.sin(state.time * 1.1 + phase + lf) * 0.18));
        ctx.beginPath(); ctx.ellipse(13 * s, 0, 15 * s, 4.6 * s, 0, 0, 6.29); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = 'rgba(214,178,94,.9)';
      for (var bIdx = 2; bIdx < 8; bIdx += 2) {
        var bp = pts[bIdx];
        ctx.beginPath(); ctx.arc(bp[0] + (bIdx % 4 === 0 ? 1 : -1) * wdt * 0.34, bp[1], 3.6 * s, 0, 6.29); ctx.fill();
      }
    }
  }

  function drawBranchCoral(s, hue) {
    var palettes = [['#e88ca0', '#f4b8c4'], ['#e8a87c', '#f6cfa8'], ['#c39bd8', '#dec3ec'], ['#e57373', '#f2a9a9']];
    var pal = palettes[Math.floor(hue * palettes.length) % palettes.length];
    ctx.lineCap = 'round';
    function branch(x, y, ang, len, wdt, depth, seed) {
      var sway = Math.sin(state.time * 0.8 + seed) * 0.02;
      var nx = x + Math.cos(ang + sway) * len, ny = y + Math.sin(ang + sway) * len;
      var cg = ctx.createLinearGradient(x, y, nx, ny);
      cg.addColorStop(0, pal[0]); cg.addColorStop(1, pal[1]);
      ctx.strokeStyle = cg; ctx.lineWidth = wdt;
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.quadraticCurveTo((x + nx) / 2 + Math.sin(seed) * 3 * s, (y + ny) / 2, nx, ny);
      ctx.stroke();
      ctx.fillStyle = pal[1];
      ctx.beginPath(); ctx.arc(nx, ny, wdt * 0.52, 0, 6.29); ctx.fill();
      if (depth <= 0) return;
      branch(nx, ny, ang - 0.46, len * 0.72, wdt * 0.68, depth - 1, seed + 1.3);
      branch(nx, ny, ang + 0.4, len * 0.78, wdt * 0.68, depth - 1, seed + 2.7);
      if (depth === 3) branch(nx, ny, ang + 0.05, len * 0.66, wdt * 0.6, depth - 1, seed + 4.1);
    }
    /* 基座岩 */
    ctx.fillStyle = 'rgba(90,80,96,.9)';
    ctx.beginPath(); ctx.ellipse(0, 2 * s, 24 * s, 9 * s, 0, 0, 6.29); ctx.fill();
    branch(0, 0, -Math.PI / 2, 27 * s, 11 * s, 3, hue * 9);
    branch(-13 * s, 0, -Math.PI / 2 - 0.35, 18 * s, 8 * s, 2, hue * 9 + 5);
    branch(13 * s, 0, -Math.PI / 2 + 0.32, 20 * s, 8 * s, 2, hue * 9 + 8);
  }
  function drawFanCoral(s, hue) {
    var colors = ['rgba(186,140,220,', 'rgba(240,150,170,', 'rgba(250,180,110,'];
    var col = colors[Math.floor(hue * 3) % 3];
    var sway = Math.sin(state.time * 0.7 + hue * 8) * 0.05;
    ctx.save(); ctx.rotate(sway);
    var fg = ctx.createRadialGradient(0, 0, 4, 0, 0, 62 * s);
    fg.addColorStop(0, col + '0.55)'); fg.addColorStop(1, col + '0.14)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-52 * s, -18 * s, -46 * s, -66 * s, -14 * s, -78 * s);
    ctx.bezierCurveTo(8 * s, -86 * s, 38 * s, -70 * s, 44 * s, -40 * s);
    ctx.bezierCurveTo(48 * s, -16 * s, 26 * s, -4 * s, 0, 0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = col + '0.65)'; ctx.lineWidth = 1.3 * s;
    for (var i = 0; i < 9; i++) {
      var a = -Math.PI / 2 + (i - 4) * 0.24;
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(Math.cos(a) * 34 * s, Math.sin(a) * 40 * s,
        Math.cos(a) * 56 * s, Math.sin(a) * 68 * s);
      ctx.stroke();
    }
    for (var ring = 1; ring <= 3; ring++) {
      ctx.beginPath();
      ctx.ellipse(0, 0, ring * 16 * s, ring * 21 * s, 0, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawBrainCoral(s, hue) {
    var pal = hue > 0.5 ? ['#d9a05b', '#a9713a'] : ['#7fb069', '#4e7d46'];
    var bg = ctx.createRadialGradient(-12 * s, -26 * s, 4, 0, -8 * s, 52 * s);
    bg.addColorStop(0, pal[0]); bg.addColorStop(1, pal[1]);
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.ellipse(0, 0, 42 * s, 30 * s, 0, Math.PI, 0);
    ctx.quadraticCurveTo(30 * s, 8 * s, 0, 8 * s);
    ctx.quadraticCurveTo(-30 * s, 8 * s, -42 * s, 0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(70,45,20,.22)'; ctx.lineWidth = 1.7 * s; ctx.lineCap = 'round';
    for (var i = 0; i < 5; i++) {
      var y = -6 * s - i * 6 * s;
      ctx.beginPath();
      for (var x = -34; x <= 34; x += 6) {
        var yy = y + Math.sin(x * 0.22 + i * 1.8) * 3.4 * s - Math.max(0, 14 - Math.abs(x) * 0.32) * s * (i / 5);
        if (x === -34) ctx.moveTo(x * s, yy); else ctx.lineTo(x * s, yy);
      }
      ctx.stroke();
    }
  }
  function drawAnemone(s, hue) {
    var palettes = [['#f78fb3', '#ffd3e2'], ['#b197fc', '#e2d6ff'], ['#63d6a4', '#c8f5df']];
    var pal = palettes[Math.floor(hue * 3) % 3];
    ctx.fillStyle = pal[0];
    ctx.beginPath(); ctx.ellipse(0, 0, 20 * s, 10 * s, 0, 0, 6.29); ctx.fill();
    ctx.lineCap = 'round';
    for (var i = 0; i < 15; i++) {
      var t = (i / 14 - 0.5) * 2;
      var bx = t * 17 * s;
      var len = (30 - Math.abs(t) * 10 + Math.sin(i * 2.7) * 4) * s;
      var sway = Math.sin(state.time * 1.5 + i * 0.8 + hue * 7) * 6 * s;
      var tg = ctx.createLinearGradient(bx, 0, bx + sway, -len);
      tg.addColorStop(0, pal[0]); tg.addColorStop(1, pal[1]);
      ctx.strokeStyle = tg; ctx.lineWidth = 4.6 * s;
      ctx.beginPath(); ctx.moveTo(bx, -3 * s);
      ctx.quadraticCurveTo(bx + t * 8 * s + sway * 0.4, -len * 0.6, bx + t * 13 * s + sway, -len);
      ctx.stroke();
      ctx.fillStyle = pal[1];
      ctx.beginPath(); ctx.arc(bx + t * 13 * s + sway, -len, 3.1 * s, 0, 6.29); ctx.fill();
    }
  }
  function drawIceCol(s, v) {
    var hgt = (74 + v * 62) * s;
    var ig = ctx.createLinearGradient(0, -hgt, 0, 0);
    ig.addColorStop(0, 'rgba(240,249,255,.92)');
    ig.addColorStop(1, 'rgba(147,197,227,.55)');
    ctx.fillStyle = ig;
    ctx.beginPath();
    ctx.moveTo(-20 * s, 0);
    ctx.bezierCurveTo(-18 * s, -hgt * 0.5, -12 * s, -hgt * 0.86, -3 * s, -hgt);
    ctx.bezierCurveTo(5 * s, -hgt * 0.9, 14 * s, -hgt * 0.55, 20 * s, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    ctx.beginPath();
    ctx.moveTo(-4 * s, -hgt * 0.96);
    ctx.bezierCurveTo(1 * s, -hgt * 0.6, 4 * s, -hgt * 0.3, 5 * s, 0);
    ctx.lineTo(-3 * s, 0);
    ctx.bezierCurveTo(-4 * s, -hgt * 0.4, -5 * s, -hgt * 0.7, -4 * s, -hgt * 0.96);
    ctx.closePath(); ctx.fill();
  }
  function drawVent(s, v) {
    ctx.fillStyle = '#232a36';
    ctx.beginPath();
    ctx.moveTo(-24 * s, 0);
    ctx.bezierCurveTo(-18 * s, -34 * s, -10 * s, -62 * s, -2 * s, -80 * s);
    ctx.bezierCurveTo(6 * s, -64 * s, 16 * s, -34 * s, 24 * s, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.13)';
    ctx.beginPath(); ctx.ellipse(-6 * s, -42 * s, 6 * s, 26 * s, 0.18, 0, 6.29); ctx.fill();
    var og = ctx.createRadialGradient(0, -79 * s, 1, 0, -79 * s, 16 * s);
    og.addColorStop(0, 'rgba(255,176,66,.95)'); og.addColorStop(1, 'rgba(249,115,22,0)');
    ctx.fillStyle = og;
    ctx.beginPath(); ctx.arc(0, -79 * s, 16 * s, 0, 6.29); ctx.fill();
    for (var i = 0; i < 5; i++) {
      var p = (state.time * 0.2 + v + i * 0.2) % 1;
      ctx.fillStyle = 'rgba(18,24,36,' + (0.42 * (1 - p)) + ')';
      ctx.beginPath();
      ctx.arc(Math.sin(p * 6 + v * 9) * 14 * s, -82 * s - p * 130 * s, (8 + p * 20) * s, 0, 6.29);
      ctx.fill();
    }
  }
  function drawGlowPlant(s, v) {
    ctx.lineCap = 'round';
    for (var i = 0; i < 7; i++) {
      var t = (i / 6 - 0.5) * 2;
      var len = (40 - Math.abs(t) * 12) * s;
      var sway = Math.sin(state.time * 1.2 + i + v * 5) * 7 * s;
      ctx.strokeStyle = 'rgba(45,212,191,.75)'; ctx.lineWidth = 3 * s;
      ctx.beginPath(); ctx.moveTo(t * 8 * s, 0);
      ctx.quadraticCurveTo(t * 16 * s + sway * 0.4, -len * 0.6, t * 24 * s + sway, -len);
      ctx.stroke();
      ctx.save();
      ctx.shadowColor = '#2dd4bf'; ctx.shadowBlur = 13;
      ctx.fillStyle = '#a7f3ea';
      ctx.beginPath(); ctx.arc(t * 24 * s + sway, -len, 3.6 * s, 0, 6.29); ctx.fill();
      ctx.restore();
    }
  }
  function drawShell(s, hue) {
    var sg = ctx.createRadialGradient(-4 * s, -10 * s, 2, 0, 0, 20 * s);
    sg.addColorStop(0, hue > 0.5 ? '#ffe3ef' : '#fff0c9');
    sg.addColorStop(1, hue > 0.5 ? '#e79ec0' : '#e3b96e');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(-17 * s, 0);
    ctx.bezierCurveTo(-17 * s, -15 * s, -8 * s, -22 * s, 0, -22 * s);
    ctx.bezierCurveTo(9 * s, -22 * s, 17 * s, -14 * s, 17 * s, 0);
    ctx.quadraticCurveTo(0, 5 * s, -17 * s, 0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(150,90,50,.4)'; ctx.lineWidth = 1.5 * s;
    for (var i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(0, 1 * s);
      ctx.quadraticCurveTo(i * 5 * s, -10 * s, i * 7.4 * s, -19 * s + Math.abs(i) * 2.6 * s);
      ctx.stroke();
    }
  }
  function drawUrchin(s) {
    ctx.strokeStyle = '#3b2f4a'; ctx.lineCap = 'round'; ctx.lineWidth = 2 * s;
    for (var i = 0; i < 18; i++) {
      var a = Math.PI + (i / 17) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 7 * s, Math.sin(a) * 6 * s - 4 * s);
      ctx.lineTo(Math.cos(a) * 17 * s, Math.sin(a) * 15 * s - 4 * s);
      ctx.stroke();
    }
    var ug = ctx.createRadialGradient(-3 * s, -8 * s, 1, 0, -4 * s, 11 * s);
    ug.addColorStop(0, '#6d5a86'); ug.addColorStop(1, '#332843');
    ctx.fillStyle = ug;
    ctx.beginPath(); ctx.ellipse(0, -4 * s, 10 * s, 8 * s, 0, 0, 6.29); ctx.fill();
  }
  function drawPebbles(s, v) {
    var cols = ['#9aa7b4', '#b8c2cc', '#8b98a5', '#c4b49a'];
    for (var i = 0; i < 5; i++) {
      var x = (i - 2) * 15 * s + Math.sin(v * 20 + i * 3) * 4 * s;
      var w = (10 + ((i * 7) % 9)) * s, h = w * 0.55;
      var pg = ctx.createRadialGradient(x - w * 0.3, -h * 0.7, 1, x, 0, w);
      pg.addColorStop(0, '#eef2f5'); pg.addColorStop(1, cols[i % 4]);
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.ellipse(x, 0, w, h, 0, Math.PI, 0);
      ctx.quadraticCurveTo(x, h * 0.4, x - w, 0);
      ctx.closePath(); ctx.fill();
    }
  }
  function drawRock(s, v, r) {
    var rg = ctx.createLinearGradient(0, -46 * s, 0, 0);
    if (r.decor === 'abyss') { rg.addColorStop(0, '#2a3342'); rg.addColorStop(1, '#121926'); }
    else if (r.decor === 'ice') { rg.addColorStop(0, '#8fb4c9'); rg.addColorStop(1, '#5d8199'); }
    else { rg.addColorStop(0, '#6b7f8e'); rg.addColorStop(1, '#42566a'); }
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(-40 * s, 0);
    ctx.bezierCurveTo(-38 * s, -20 * s, -26 * s, -34 * s, -10 * s, -40 * s * (0.75 + v * 0.5));
    ctx.bezierCurveTo(4 * s, -46 * s * (0.75 + v * 0.5), 24 * s, -36 * s, 34 * s, -20 * s);
    ctx.bezierCurveTo(42 * s, -10 * s, 42 * s, -3 * s, 40 * s, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.16)';
    ctx.beginPath(); ctx.ellipse(-12 * s, -30 * s, 17 * s, 8 * s, -0.35, 0, 6.29); ctx.fill();
    if (r.decor !== 'abyss' && r.decor !== 'ice') {
      ctx.fillStyle = 'rgba(94,168,120,.5)';
      ctx.beginPath(); ctx.ellipse(8 * s, -36 * s, 15 * s, 6 * s, -0.15, 0, 6.29); ctx.fill();
    }
  }
  function drawStarfish(x, y, s, color, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    var sg = ctx.createRadialGradient(0, -2 * s, 1, 0, 0, 13 * s);
    sg.addColorStop(0, '#ffd9b0'); sg.addColorStop(1, color);
    ctx.fillStyle = sg;
    for (var i = 0; i < 5; i++) {
      var a = -Math.PI / 2 + i * Math.PI * 2 / 5;
      ctx.save(); ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(-3.6 * s, 0);
      ctx.bezierCurveTo(-3.4 * s, -7 * s, -1.6 * s, -11 * s, 0, -13 * s);
      ctx.bezierCurveTo(1.6 * s, -11 * s, 3.4 * s, -7 * s, 3.6 * s, 0);
      ctx.quadraticCurveTo(0, 2.6 * s, -3.6 * s, 0);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.beginPath(); ctx.arc(0, 0, 4.6 * s, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.65)';
    for (var d = 0; d < 5; d++) {
      var da = -Math.PI / 2 + d * Math.PI * 2 / 5;
      ctx.beginPath(); ctx.arc(Math.cos(da) * 7.5 * s, Math.sin(da) * 7.5 * s, 1.1 * s, 0, 6.29); ctx.fill();
    }
    ctx.restore();
  }
  function drawSeabed(r) {
    var base = H * 0.945;
    var sg = ctx.createLinearGradient(0, base - 16, 0, H);
    sg.addColorStop(0, r.sand);
    sg.addColorStop(1, 'rgba(70,56,34,.24)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.moveTo(-20, H + 20);
    for (var x = -20; x <= W + 20; x += 22) ctx.lineTo(x, duneY(x, base));
    ctx.lineTo(W + 20, H + 20); ctx.closePath(); ctx.fill();

    /* 沙纹 */
    ctx.save();
    ctx.strokeStyle = 'rgba(120,96,55,.28)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    for (var row = 0; row < 3; row++) {
      ctx.beginPath();
      for (var sx = -10; sx <= W + 10; sx += 18) {
        var sy = duneY(sx, base) + 13 + row * 13 + Math.sin((sx + state.camX) * 0.045 + row * 2) * 2.6;
        if (sx === -10) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }
    /* 波光光斑 caustics */
    if (state.region < 5) {
      ctx.globalCompositeOperation = 'overlay';
      for (var ci = 0; ci < 12; ci++) {
        var cx = ((ci * 0.097 + state.time * 0.006) % 1.08) * W - state.camX * 0.5;
        var cy = duneY(cx, base) + 8 + (ci % 3) * 14;
        var cg = ctx.createRadialGradient(cx, cy, 1, cx, cy, 44);
        cg.addColorStop(0, 'rgba(255,252,220,.5)');
        cg.addColorStop(1, 'rgba(255,252,220,0)');
        ctx.fillStyle = cg;
        ctx.save(); ctx.translate(cx, cy); ctx.scale(1, 0.32); ctx.translate(-cx, -cy);
        ctx.beginPath(); ctx.arc(cx, cy, 44, 0, 6.29); ctx.fill();
        ctx.restore();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();

    /* 克制的海星点缀（圆润、少量） */
    var starCols = ['#e8935c', '#d9779b', '#e8b45c'];
    for (var i = 0; i < 3; i++) {
      var stx = ((i * 0.37 + 0.14) * W - state.camX * 0.8 % (W * 1.2) + W * 1.2) % (W * 1.2) - W * 0.1;
      drawStarfish(stx, duneY(stx, base) + 22 + i * 7, 0.85, starCols[i], i * 1.15);
    }
  }
  function drawForegroundGrass(r) {
    /* 只在画面两缘的大叶片前景，营造景深，不排成一排 */
    var spots = [-0.02, 0.05, 0.93, 1.0];
    for (var i = 0; i < spots.length; i++) {
      var x = spots[i] * W - state.camX * 1.2;
      ctx.save(); ctx.translate(x, H + 8);
      ctx.globalAlpha = 0.34;
      drawGrassClump(2.1, i * 0.41 + 0.2, r, 0.5);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }


  /* ================= 鱼的画法：恢复 v2 鲜明圆润画风（每种独立轮廓） ================= */
  function eye(x, y, r, angry) {
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(x + r * 0.25, y, r * 0.55, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x + r * 0.05, y - r * 0.28, r * 0.24, 0, 6.29); ctx.fill();
    if (angry) {
      ctx.strokeStyle = 'rgba(15,23,42,.8)'; ctx.lineWidth = Math.max(1.4, r * 0.32);
      ctx.beginPath(); ctx.moveTo(x - r * 0.9, y - r * 1.15); ctx.lineTo(x + r * 0.8, y - r * 0.55); ctx.stroke();
    }
  }
  function bodyGrad(top, mid, belly, ht) {
    const g = ctx.createLinearGradient(0, -ht, 0, ht);
    g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, belly);
    return g;
  }
  function finShape(x, y, w, h, rot, color, alpha) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.globalAlpha = alpha == null ? 0.9 : alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-w * 0.7, -h, -w, -h * 0.25);
    ctx.quadraticCurveTo(-w * 0.55, h * 0.45, 0, h * 0.35);
    ctx.closePath(); ctx.fill();
    ctx.restore(); ctx.globalAlpha = 1;
  }
  function forkTail(len, ht, wag, color, depth) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-len * 0.78, 0);
    ctx.lineTo(-len * (1.28 + (depth || 0)), -ht * 0.78 + wag);
    ctx.quadraticCurveTo(-len * 1.05, wag * 0.5, -len * (1.28 + (depth || 0)), ht * 0.78 + wag);
    ctx.closePath(); ctx.fill();
  }
  function ovalBody(len, ht, grad, point) {
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(len, 0);
    ctx.quadraticCurveTo(len * (point || 0.55), -ht * 0.98, -len * 0.16, -ht * 0.86);
    ctx.quadraticCurveTo(-len * 0.74, -ht * 0.62, -len * 0.84, 0);
    ctx.quadraticCurveTo(-len * 0.74, ht * 0.62, -len * 0.16, ht * 0.86);
    ctx.quadraticCurveTo(len * (point || 0.55), ht * 0.98, len, 0);
    ctx.fill();
  }
  function outline(color, w) {
    ctx.strokeStyle = color; ctx.lineWidth = w || 1.1; ctx.stroke();
  }

  const DRAW = {
    fry(r, wag, o) {
      const len = r * 1.05, ht = r * 0.92;
      finShape(-len * 0.72, 0, r * 0.62, r * 0.55, wag * 0.02, '#ffb84d');
      ctx.fillStyle = bodyGrad('#ffd43b', '#ff922b', '#fff3d6', ht);
      ctx.beginPath(); ctx.ellipse(0, 0, len, ht, 0, 0, 6.29); ctx.fill();
      outline('rgba(255,255,255,.4)');
      finShape(len * 0.05, ht * 0.32, r * 0.5, r * 0.34, 0.7 + Math.sin(o.tailPhase) * 0.25, '#ffe066');
      ctx.fillStyle = 'rgba(255,120,140,.55)';
      ctx.beginPath(); ctx.ellipse(len * 0.42, ht * 0.3, r * 0.2, r * 0.13, 0, 0, 6.29); ctx.fill();
      eye(len * 0.42, -ht * 0.22, r * 0.3);
    },
    clown(r, wag, o) {
      const len = r * 1.3, ht = r * 0.82;
      ctx.fillStyle = '#ff7a18';
      ctx.beginPath();
      ctx.moveTo(-len * 0.75, 0);
      ctx.quadraticCurveTo(-len * 1.3, -ht * 0.72 + wag, -len * 1.34, wag * 0.6);
      ctx.quadraticCurveTo(-len * 1.3, ht * 0.72 + wag, -len * 0.75, 0);
      ctx.fill();
      finShape(-len * 0.1, -ht * 0.78, r * 0.85, r * 0.5, -0.25, '#ff922b');
      ovalBody(len, ht, bodyGrad('#ffa94d', '#ff7a18', '#ffd8a8', ht), 0.62);
      ctx.save(); ctx.clip();
      ctx.fillStyle = '#ffffff';
      [[0.52, 0.17], [0.02, 0.2], [-0.52, 0.15]].forEach(([fx, fw]) => {
        ctx.beginPath();
        ctx.ellipse(len * fx, 0, len * fw, ht * 1.12, 0.1, 0, 6.29); ctx.fill();
        ctx.strokeStyle = 'rgba(30,20,10,.75)'; ctx.lineWidth = Math.max(1.2, r * 0.07); ctx.stroke();
      });
      ctx.restore();
      finShape(len * 0.18, ht * 0.3, r * 0.55, r * 0.4, 0.65 + Math.sin(o.tailPhase) * 0.3, '#ffb84d');
      eye(len * 0.66, -ht * 0.24, r * 0.2);
    },
    angel(r, wag, o) {
      const len = r * 1.02, ht = r * 1.28;
      /* 长飘鳍带 */
      ctx.strokeStyle = 'rgba(247,131,172,.85)'; ctx.lineCap = 'round';
      [-0.35, 0, 0.35].forEach((off, i) => {
        ctx.lineWidth = Math.max(1.6, r * 0.11);
        ctx.beginPath();
        ctx.moveTo(-len * 0.3, ht * off);
        ctx.quadraticCurveTo(-len * 1.15, ht * (off + 0.55) + wag * (1 + i * 0.3),
          -len * 1.55, ht * (off + 1.05) + wag * 1.6);
        ctx.stroke();
      });
      ctx.fillStyle = '#f783ac';
      ctx.beginPath();
      ctx.moveTo(-len * 0.55, -ht * 0.4);
      ctx.quadraticCurveTo(-len * 1.05, -ht * 1.25, -len * 0.15, -ht * 0.92);
      ctx.quadraticCurveTo(-len * 0.5, -ht * 0.7, -len * 0.55, -ht * 0.4);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-len * 0.55, ht * 0.4);
      ctx.quadraticCurveTo(-len * 1.05, ht * 1.25, -len * 0.15, ht * 0.92);
      ctx.quadraticCurveTo(-len * 0.5, ht * 0.7, -len * 0.55, ht * 0.4);
      ctx.fill();
      ctx.fillStyle = bodyGrad('#fcc2d7', '#f783ac', '#fff0f6', ht);
      ctx.beginPath();
      ctx.moveTo(len * 0.95, 0);
      ctx.quadraticCurveTo(len * 0.3, -ht, -len * 0.62, -ht * 0.78);
      ctx.quadraticCurveTo(-len * 0.9, 0, -len * 0.62, ht * 0.78);
      ctx.quadraticCurveTo(len * 0.3, ht, len * 0.95, 0);
      ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = 'rgba(120,40,90,.5)';
      [0.45, 0.05, -0.38].forEach((fx) => {
        ctx.beginPath(); ctx.ellipse(len * fx, 0, len * 0.11, ht * 1.1, 0.06, 0, 6.29); ctx.fill();
      });
      ctx.restore();
      eye(len * 0.58, -ht * 0.2, r * 0.17);
    },
    tang(r, wag, o) {
      const len = r * 1.34, ht = r * 0.86;
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.moveTo(-len * 0.78, 0);
      ctx.lineTo(-len * 1.38, -ht * 0.85 + wag);
      ctx.lineTo(-len * 1.22, wag * 0.4);
      ctx.lineTo(-len * 1.38, ht * 0.85 + wag);
      ctx.closePath(); ctx.fill();
      ovalBody(len, ht, bodyGrad('#4dabf7', '#1971c2', '#a5d8ff', ht), 0.6);
      ctx.save(); ctx.clip();
      ctx.fillStyle = '#0b2a4a';
      ctx.beginPath();
      ctx.moveTo(len * 0.72, -ht * 0.62);
      ctx.quadraticCurveTo(len * 0.1, -ht * 1.02, -len * 0.72, -ht * 0.34);
      ctx.quadraticCurveTo(-len * 0.2, -ht * 0.08, len * 0.28, -ht * 0.18);
      ctx.quadraticCurveTo(len * 0.62, -ht * 0.28, len * 0.72, -ht * 0.62);
      ctx.fill();
      ctx.restore();
      finShape(len * 0.1, ht * 0.34, r * 0.6, r * 0.38, 0.7 + Math.sin(o.tailPhase) * 0.3, '#ffd43b');
      eye(len * 0.62, -ht * 0.2, r * 0.19);
    },
    tuna(r, wag, o) {
      const len = r * 1.62, ht = r * 0.72;
      ctx.fillStyle = '#1864ab';
      ctx.beginPath();
      ctx.moveTo(-len * 0.8, 0);
      ctx.quadraticCurveTo(-len * 1.18, -ht * 1.25 + wag, -len * 1.34, -ht * 1.5 + wag);
      ctx.quadraticCurveTo(-len * 1.08, wag * 0.3, -len * 1.34, ht * 1.5 + wag);
      ctx.quadraticCurveTo(-len * 1.18, ht * 1.25 + wag, -len * 0.8, 0);
      ctx.fill();
      finShape(-len * 0.05, -ht * 0.82, r * 0.8, r * 0.55, -0.3, '#1971c2');
      ovalBody(len, ht, bodyGrad('#1864ab', '#4dabf7', '#e7f5ff', ht), 0.72);
      ctx.save(); ctx.clip();
      ctx.fillStyle = 'rgba(255,212,59,.85)';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.ellipse(-len * (0.45 + i * 0.13), -ht * (0.52 - i * 0.1), r * 0.09, r * 0.16, 0.5, 0, 6.29);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(10,50,90,.55)'; ctx.lineWidth = Math.max(1.4, r * 0.06);
      ctx.beginPath(); ctx.arc(len * 0.42, 0, ht * 0.78, -1.1, 1.1); ctx.stroke();
      ctx.restore();
      finShape(len * 0.22, ht * 0.3, r * 0.62, r * 0.34, 0.85 + Math.sin(o.tailPhase) * 0.2, '#ffd43b');
      eye(len * 0.68, -ht * 0.24, r * 0.16);
    },
    orca(r, wag, o) {
      const len = r * 1.58, ht = r * 0.88;
      ctx.fillStyle = '#14181f';
      ctx.beginPath();
      ctx.moveTo(-len * 0.8, 0);
      ctx.quadraticCurveTo(-len * 1.22, -ht * 0.95 + wag, -len * 1.42, -ht * 0.72 + wag);
      ctx.quadraticCurveTo(-len * 1.12, wag * 0.35, -len * 1.42, ht * 0.72 + wag);
      ctx.quadraticCurveTo(-len * 1.22, ht * 0.95 + wag, -len * 0.8, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-len * 0.02, -ht * 0.8);
      ctx.quadraticCurveTo(-len * 0.22, -ht * 1.95, -len * 0.42, -ht * 1.9);
      ctx.quadraticCurveTo(-len * 0.44, -ht * 1.1, -len * 0.58, -ht * 0.72);
      ctx.closePath(); ctx.fill();
      ovalBody(len, ht, bodyGrad('#2b3038', '#14181f', '#14181f', ht), 0.66);
      ctx.save(); ctx.clip();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(len * 0.18, ht * 0.72, len * 0.85, ht * 0.62, 0, 0, 6.29); ctx.fill();
      ctx.beginPath();
      ctx.ellipse(len * 0.52, -ht * 0.42, len * 0.2, ht * 0.2, -0.25, 0, 6.29); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#14181f';
      ctx.save(); ctx.translate(len * 0.18, ht * 0.52); ctx.rotate(0.75 + Math.sin(o.tailPhase) * 0.18);
      ctx.beginPath(); ctx.ellipse(-r * 0.3, 0, r * 0.52, r * 0.24, 0, 0, 6.29); ctx.fill();
      ctx.restore();
      eye(len * 0.66, -ht * 0.12, r * 0.13);
    },
    sardine(r, wag, o) {
      const len = r * 1.7, ht = r * 0.5;
      forkTail(len, ht, wag, '#74c0fc', 0.12);
      ovalBody(len, ht, bodyGrad('#4dabf7', '#a5d8ff', '#f1f8ff', ht), 0.78);
      ctx.strokeStyle = 'rgba(30,100,160,.6)'; ctx.lineWidth = Math.max(1, r * 0.07);
      ctx.beginPath(); ctx.moveTo(-len * 0.8, 0); ctx.lineTo(len * 0.55, 0); ctx.stroke();
      finShape(-len * 0.05, -ht * 0.8, r * 0.55, r * 0.42, -0.3, '#74c0fc');
      eye(len * 0.66, -ht * 0.22, r * 0.2);
    },
    puffer(r, wag, o) {
      const puff = o.puffed || 0;
      const rad = r * (1 + puff * 0.34);
      finShape(-rad * 0.85, 0, r * 0.5, r * 0.42, wag * 0.03, '#fab005');
      if (puff > 0.12) {
        ctx.strokeStyle = '#fff3bf'; ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(1.6, r * 0.1);
        for (let s = 0; s < 14; s++) {
          const a = (s / 14) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * rad * 0.9, Math.sin(a) * rad * 0.86);
          ctx.lineTo(Math.cos(a) * rad * (1.02 + puff * 0.42), Math.sin(a) * rad * (0.98 + puff * 0.4));
          ctx.stroke();
        }
      }
      ctx.fillStyle = bodyGrad('#ffe066', '#fcc419', '#fff9db', rad);
      ctx.beginPath(); ctx.ellipse(0, 0, rad * 1.08, rad * 0.96, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = 'rgba(160,110,10,.5)';
      [[-0.4, -0.45], [0.05, -0.62], [0.42, -0.3], [-0.18, 0.18], [0.3, 0.42], [-0.55, 0.3]]
        .forEach(([fx, fy]) => {
          ctx.beginPath(); ctx.arc(rad * fx, rad * fy, rad * 0.11, 0, 6.29); ctx.fill();
        });
      finShape(rad * 0.1, rad * 0.36, r * 0.48, r * 0.34, 0.7 + Math.sin(o.tailPhase * 1.6) * 0.4, '#ffd43b');
      ctx.strokeStyle = '#8a6108'; ctx.lineWidth = Math.max(1.4, r * 0.08);
      ctx.beginPath(); ctx.arc(rad * 0.92, rad * 0.08, rad * (0.12 + puff * 0.1), 0, 6.29); ctx.stroke();
      eye(rad * 0.52, -rad * 0.3, r * 0.22);
    },
    seahorse(r, wag, o) {
      const s = r * 1.25;
      ctx.strokeStyle = '#e8590c'; ctx.lineCap = 'round';
      ctx.lineWidth = s * 0.34;
      ctx.beginPath();
      ctx.moveTo(s * 0.32, -s * 0.95);
      ctx.quadraticCurveTo(s * 0.62, -s * 0.35, s * 0.42, s * 0.18);
      ctx.quadraticCurveTo(s * 0.24, s * 0.66, -s * 0.28, s * 0.78);
      ctx.stroke();
      ctx.lineWidth = s * 0.2;
      ctx.beginPath();
      ctx.arc(-s * 0.34, s * 0.62, s * 0.3, 0.4, 5.4);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,220,170,.75)'; ctx.lineWidth = Math.max(1.2, s * 0.05);
      for (let i = 0; i < 5; i++) {
        const yy = -s * 0.72 + i * s * 0.34;
        ctx.beginPath(); ctx.moveTo(s * 0.2, yy); ctx.lineTo(s * 0.62, yy + s * 0.08); ctx.stroke();
      }
      finShape(-s * 0.05, -s * 0.18, s * 0.5, s * 0.42,
        -0.6 + Math.sin(o.tailPhase * 2.4) * 0.45, 'rgba(255,169,77,.9)');
      ctx.fillStyle = '#f76707';
      ctx.beginPath(); ctx.ellipse(s * 0.38, -s * 1.02, s * 0.34, s * 0.3, 0.5, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#e8590c'; ctx.lineWidth = s * 0.17;
      ctx.beginPath(); ctx.moveTo(s * 0.62, -s * 0.98); ctx.lineTo(s * 1.12, -s * 0.9); ctx.stroke();
      ctx.fillStyle = '#ffa94d';
      [-0.16, 0, 0.16].forEach((off) => {
        ctx.beginPath();
        ctx.moveTo(s * (0.3 + off), -s * 1.24);
        ctx.lineTo(s * (0.38 + off), -s * 1.52);
        ctx.lineTo(s * (0.48 + off), -s * 1.24);
        ctx.closePath(); ctx.fill();
      });
      eye(s * 0.48, -s * 1.08, s * 0.13);
    },
    ray(r, wag, o) {
      const len = r * 1.25, wing = r * 1.65;
      const flap = Math.sin(o.tailPhase * 1.5) * r * 0.42;
      ctx.strokeStyle = 'rgba(90,70,140,.9)'; ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(1.6, r * 0.09);
      ctx.beginPath();
      ctx.moveTo(-len * 0.7, 0);
      ctx.quadraticCurveTo(-len * 1.7, wag * 1.4, -len * 2.5, wag * 2.2);
      ctx.stroke();
      ctx.fillStyle = bodyGrad('#9775fa', '#7048e8', '#d0bfff', wing);
      ctx.beginPath();
      ctx.moveTo(len, 0);
      ctx.quadraticCurveTo(len * 0.25, -wing - flap, -len * 0.55, -wing * 0.42 - flap * 0.5);
      ctx.quadraticCurveTo(-len * 0.95, 0, -len * 0.55, wing * 0.42 + flap * 0.5);
      ctx.quadraticCurveTo(len * 0.25, wing + flap, len, 0);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.75)';
      [[0.25, -0.5], [-0.1, -0.85], [0.25, 0.5], [-0.1, 0.85], [0.5, 0]].forEach(([fx, fy]) => {
        ctx.beginPath(); ctx.arc(len * fx, wing * fy * 0.72, r * 0.1, 0, 6.29); ctx.fill();
      });
      eye(len * 0.62, -wing * 0.16, r * 0.14);
      eye(len * 0.62, wing * 0.16, r * 0.14);
    },
    eel(r, wag, o) {
      const len = r * 2.1;
      ctx.lineCap = 'round';
      for (let pass = 0; pass < 2; pass++) {
        ctx.strokeStyle = pass === 0 ? '#2b8a3e' : '#40c057';
        ctx.lineWidth = r * (pass === 0 ? 0.78 : 0.52);
        ctx.beginPath();
        for (let i = 0; i <= 16; i++) {
          const t = i / 16;
          const x = len * (0.95 - t * 1.95);
          const y = Math.sin(o.tailPhase * 1.7 - t * 6.2) * r * (0.16 + t * 0.5);
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      const hy = Math.sin(o.tailPhase * 1.7) * r * 0.16;
      ctx.fillStyle = '#2f9e44';
      ctx.beginPath(); ctx.ellipse(len * 0.92, hy, r * 0.52, r * 0.4, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        const tx = len * (1.02 + i * 0.09);
        ctx.moveTo(tx, hy + r * 0.14); ctx.lineTo(tx + r * 0.05, hy + r * 0.34);
        ctx.lineTo(tx + r * 0.1, hy + r * 0.14); ctx.closePath(); ctx.fill();
      }
      eye(len * 0.98, hy - r * 0.18, r * 0.15, true);
    },
    swordfish(r, wag, o) {
      const len = r * 1.5, ht = r * 0.66;
      ctx.fillStyle = '#3b5bdb';
      ctx.beginPath();
      ctx.moveTo(-len * 0.8, 0);
      ctx.quadraticCurveTo(-len * 1.16, -ht * 1.3 + wag, -len * 1.32, -ht * 1.55 + wag);
      ctx.quadraticCurveTo(-len * 1.05, wag * 0.3, -len * 1.32, ht * 1.55 + wag);
      ctx.quadraticCurveTo(-len * 1.16, ht * 1.3 + wag, -len * 0.8, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(len * 0.18, -ht * 0.8);
      ctx.quadraticCurveTo(-len * 0.05, -ht * 2.15, -len * 0.42, -ht * 2.0);
      ctx.quadraticCurveTo(-len * 0.38, -ht * 1.1, -len * 0.58, -ht * 0.7);
      ctx.closePath(); ctx.fill();
      ovalBody(len, ht, bodyGrad('#364fc7', '#4c6ef5', '#dbe4ff', ht), 0.74);
      ctx.fillStyle = '#22306e';
      ctx.beginPath();
      ctx.moveTo(len * 0.86, -ht * 0.14);
      ctx.lineTo(len * 2.25, -ht * 0.02);
      ctx.lineTo(len * 0.86, ht * 0.14);
      ctx.closePath(); ctx.fill();
      if (o.aiming) {
        ctx.strokeStyle = 'rgba(255,80,80,.75)'; ctx.lineWidth = 2;
        ctx.setLineDash([7, 7]);
        ctx.beginPath(); ctx.moveTo(len * 2.3, 0); ctx.lineTo(len * 4.6, 0); ctx.stroke();
        ctx.setLineDash([]);
      }
      finShape(len * 0.15, ht * 0.32, r * 0.66, r * 0.36, 0.9 + Math.sin(o.tailPhase) * 0.2, '#748ffc');
      eye(len * 0.66, -ht * 0.26, r * 0.17, true);
    },
    barracuda(r, wag, o) {
      const len = r * 1.85, ht = r * 0.52;
      forkTail(len, ht, wag, '#868e96', 0.1);
      finShape(-len * 0.42, -ht * 0.8, r * 0.6, r * 0.55, -0.35, '#868e96');
      finShape(-len * 0.42, ht * 0.8, r * 0.6, r * 0.55, 0.35, '#868e96');
      ovalBody(len, ht, bodyGrad('#495057', '#868e96', '#e9ecef', ht), 0.8);
      ctx.save(); ctx.clip();
      ctx.fillStyle = 'rgba(30,35,40,.55)';
      [-0.55, -0.3, -0.05, 0.2].forEach((fx) => {
        ctx.beginPath(); ctx.ellipse(len * fx, -ht * 0.25, len * 0.045, ht * 0.75, 0.15, 0, 6.29); ctx.fill();
      });
      ctx.restore();
      ctx.fillStyle = '#dee2e6';
      ctx.beginPath();
      ctx.moveTo(len * 0.55, ht * 0.34);
      ctx.lineTo(len * 1.12, ht * 0.2);
      ctx.lineTo(len * 0.6, ht * 0.62);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 5; i++) {
        const tx = len * (0.68 + i * 0.1);
        ctx.beginPath();
        ctx.moveTo(tx, ht * 0.3); ctx.lineTo(tx + r * 0.05, ht * 0.58);
        ctx.lineTo(tx + r * 0.1, ht * 0.3); ctx.closePath(); ctx.fill();
      }
      eye(len * 0.72, -ht * 0.3, r * 0.17, true);
    },
    shark(r, wag, o) {
      const len = r * 1.62, ht = r * 0.8;
      ctx.fillStyle = '#33506e';
      ctx.beginPath();
      ctx.moveTo(-len * 0.78, 0);
      ctx.quadraticCurveTo(-len * 1.08, -ht * 0.75 + wag, -len * 1.42, -ht * 1.35 + wag);
      ctx.quadraticCurveTo(-len * 1.12, wag * 0.3, -len * 1.3, ht * 0.72 + wag);
      ctx.quadraticCurveTo(-len * 1.0, ht * 0.3 + wag, -len * 0.78, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-len * 0.02, -ht * 0.78);
      ctx.lineTo(-len * 0.34, -ht * 1.85);
      ctx.quadraticCurveTo(-len * 0.46, -ht * 1.0, -len * 0.62, -ht * 0.66);
      ctx.closePath(); ctx.fill();
      ovalBody(len, ht, bodyGrad('#2b4c6f', '#4f709c', '#eef4fb', ht), 0.76);
      ctx.save(); ctx.clip();
      ctx.fillStyle = '#f4f9fd';
      ctx.beginPath(); ctx.ellipse(len * 0.1, ht * 0.78, len * 0.9, ht * 0.58, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = 'rgba(15,35,55,.65)'; ctx.lineWidth = Math.max(1.4, r * 0.055);
      for (let gI = 0; gI < 3; gI++) {
        const gx = len * (0.3 - gI * 0.13);
        ctx.beginPath(); ctx.moveTo(gx, -ht * 0.4); ctx.lineTo(gx - r * 0.1, ht * 0.34); ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = '#33506e';
      ctx.save(); ctx.translate(len * 0.28, ht * 0.55); ctx.rotate(0.8 + Math.sin(o.tailPhase) * 0.16);
      ctx.beginPath(); ctx.ellipse(-r * 0.34, 0, r * 0.58, r * 0.2, 0, 0, 6.29); ctx.fill();
      ctx.restore();
      if (o.mouthOpen > 0.1 || o.danger) {
        ctx.fillStyle = '#7f1d2d';
        ctx.beginPath();
        ctx.moveTo(len * 0.98, 0);
        ctx.lineTo(len * 0.52, -ht * 0.34);
        ctx.lineTo(len * 0.52, ht * 0.4);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff';
        for (let i = 0; i < 5; i++) {
          const tx = len * (0.58 + i * 0.09);
          ctx.beginPath();
          ctx.moveTo(tx, -ht * (0.3 - i * 0.05)); ctx.lineTo(tx + r * 0.05, -ht * 0.02);
          ctx.lineTo(tx + r * 0.1, -ht * (0.3 - i * 0.05)); ctx.closePath(); ctx.fill();
          ctx.beginPath();
          ctx.moveTo(tx, ht * (0.36 - i * 0.05)); ctx.lineTo(tx + r * 0.05, ht * 0.1);
          ctx.lineTo(tx + r * 0.1, ht * (0.36 - i * 0.05)); ctx.closePath(); ctx.fill();
        }
      }
      eye(len * 0.64, -ht * 0.3, r * 0.15, true);
    },
goldfish(r, wag, o) {
      const len = r * 1.05, ht = r * 0.95;
      /* 大飘尾双叶 */
      [-1, 1].forEach((side) => {
        ctx.fillStyle = side < 0 ? 'rgba(255,120,60,.55)' : 'rgba(255,150,70,.7)';
        ctx.beginPath();
        ctx.moveTo(-len * 0.6, 0);
        ctx.quadraticCurveTo(-len * 1.8, side * ht * 1.25 + wag, -len * 2.15, side * ht * 0.3 + wag * 1.6);
        ctx.quadraticCurveTo(-len * 1.5, side * ht * 0.2 + wag, -len * 0.6, ht * 0.16 * side);
        ctx.closePath(); ctx.fill();
      });
      finShape(-len * 0.05, -ht * 0.85, r * 0.7, r * 0.55, -0.3, 'rgba(255,170,80,.85)');
      ovalBody(len, ht, bodyGrad('#ffb35c', '#ff7b2e', '#ffe3c2', ht), 0.58);
      ctx.save(); ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,.5)';
      ctx.beginPath(); ctx.ellipse(len * 0.15, ht * 0.55, len * 0.6, ht * 0.42, 0, 0, 6.29); ctx.fill();
      ctx.restore();
      finShape(len * 0.12, ht * 0.36, r * 0.52, r * 0.46, 0.75 + Math.sin(o.tailPhase * 1.4) * 0.35, 'rgba(255,190,100,.9)');
      eye(len * 0.58, -ht * 0.3, r * 0.3);
      ctx.strokeStyle = '#b34a12'; ctx.lineWidth = Math.max(1.2, r * 0.07);
      ctx.beginPath(); ctx.arc(len * 0.92, ht * 0.12, r * 0.12, 0, 6.29); ctx.stroke();
    },
    guppy(r, wag, o) {
      const len = r * 1.25, ht = r * 0.55;
      /* 彩虹扇尾 */
      const cols = ['#ff5d8f', '#ffb703', '#3ec1d3', '#7b61c9'];
      for (let i = 0; i < 4; i++) {
        const spread = -0.85 + i * 0.57;
        ctx.fillStyle = cols[i] + 'cc';
        ctx.beginPath();
        ctx.moveTo(-len * 0.55, 0);
        ctx.quadraticCurveTo(-len * 1.5, ht * spread * 1.5 + wag * 1.4, -len * 1.95, ht * spread * 2.1 + wag * 1.9);
        ctx.quadraticCurveTo(-len * 1.35, ht * spread * 0.7 + wag, -len * 0.55, ht * 0.14);
        ctx.closePath(); ctx.fill();
      }
      ovalBody(len, ht, bodyGrad('#7ee0d2', '#2aa8b5', '#e6fff8', ht), 0.62);
      ctx.save(); ctx.clip();
      ctx.fillStyle = 'rgba(255,93,143,.75)';
      [0.25, -0.15, -0.5].forEach((fx) => {
        ctx.beginPath(); ctx.ellipse(len * fx, -ht * 0.2, len * 0.1, ht * 0.55, 0.2, 0, 6.29); ctx.fill();
      });
      ctx.restore();
      finShape(-len * 0.05, -ht * 0.85, r * 0.55, r * 0.5, -0.35, 'rgba(255,183,3,.9)');
      eye(len * 0.62, -ht * 0.24, r * 0.24);
    },
    octopus(r, wag, o) {
      const s = r * 1.15;
      /* 触手（身后下方波浪） */
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const off = -0.75 + i * 0.3;
        ctx.strokeStyle = i % 2 ? '#e56aa0' : '#d94f8c';
        ctx.lineWidth = s * 0.2;
        ctx.beginPath();
        ctx.moveTo(s * off * 0.55, s * 0.42);
        ctx.quadraticCurveTo(s * (off - 0.35), s * 0.95 + Math.sin(o.tailPhase * 1.8 + i) * s * 0.14,
          s * (off - 0.75), s * (1.25 + Math.sin(o.tailPhase * 1.8 + i * 1.3) * 0.16));
        ctx.stroke();
      }
      /* 圆头 */
      ctx.fillStyle = bodyGrad('#f49ac1', '#e56aa0', '#ffd6e8', s);
      ctx.beginPath();
      ctx.moveTo(s * 0.95, s * 0.35);
      ctx.quadraticCurveTo(s * 0.9, -s * 0.85, 0, -s * 1.0);
      ctx.quadraticCurveTo(-s * 0.95, -s * 0.85, -s * 0.9, s * 0.35);
      ctx.quadraticCurveTo(-s * 0.45, s * 0.62, 0, s * 0.5);
      ctx.quadraticCurveTo(s * 0.45, s * 0.62, s * 0.95, s * 0.35);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.5)';
      [[-0.35, -0.55], [0.1, -0.72], [0.45, -0.4]].forEach(([fx, fy]) => {
        ctx.beginPath(); ctx.arc(s * fx, s * fy, s * 0.13, 0, 6.29); ctx.fill();
      });
      eye(s * 0.42, -s * 0.08, s * 0.2);
      ctx.fillStyle = 'rgba(255,120,150,.55)';
      ctx.beginPath(); ctx.ellipse(s * 0.62, s * 0.24, s * 0.16, s * 0.1, 0, 0, 6.29); ctx.fill();
    },
    crab(r, wag, o) {
      const s = r * 1.2;
      /* 腿 */
      ctx.strokeStyle = '#c73e1d'; ctx.lineCap = 'round'; ctx.lineWidth = s * 0.13;
      [-1, 1].forEach((side) => {
        for (let i = 0; i < 3; i++) {
          const lx = s * (-0.25 + i * 0.38);
          const step = Math.sin(o.tailPhase * 2.6 + i * 1.4 + (side > 0 ? 0 : 2)) * s * 0.12;
          ctx.beginPath();
          ctx.moveTo(lx, s * 0.3);
          ctx.lineTo(lx - s * 0.18, s * 0.72 + step * side);
          ctx.lineTo(lx - s * 0.42, s * 0.98 + step * side);
          ctx.stroke();
        }
      });
      /* 大钳 */
      [-1, 1].forEach((side) => {
        ctx.fillStyle = '#ff9e57';
        ctx.save(); ctx.translate(s * 1.0, side * s * 0.58);
        ctx.rotate(side * (0.5 + Math.sin(o.tailPhase * 1.6) * 0.12));
        ctx.beginPath(); ctx.ellipse(s * 0.24, 0, s * 0.54, s * 0.34, 0, 0, 6.29); ctx.fill();
        ctx.strokeStyle = 'rgba(140,45,15,.6)'; ctx.lineWidth = Math.max(1.2, s * 0.06); ctx.stroke();
        ctx.fillStyle = '#f4a261';
        ctx.beginPath();
        ctx.moveTo(s * 0.5, -s * 0.1); ctx.lineTo(s * 0.85, -s * 0.34); ctx.lineTo(s * 0.62, s * 0.05);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      });
      /* 壳 */
      ctx.fillStyle = bodyGrad('#f4845f', '#e4572e', '#f7c59f', s * 0.7);
      ctx.beginPath(); ctx.ellipse(0, 0, s * 1.05, s * 0.68, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = 'rgba(140,45,15,.45)'; ctx.lineWidth = Math.max(1.2, s * 0.06);
      [-0.45, 0, 0.45].forEach((fx) => {
        ctx.beginPath(); ctx.arc(s * fx, s * 0.28, s * 0.34, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      });
      /* 眼柄 */
      ctx.strokeStyle = '#c73e1d'; ctx.lineWidth = s * 0.09;
      [-1, 1].forEach((side) => {
        ctx.beginPath(); ctx.moveTo(s * 0.72, side * s * 0.2);
        ctx.lineTo(s * 0.95, side * s * 0.34); ctx.stroke();
      });
      eye(s * 1.0, -s * 0.36, s * 0.17);
      eye(s * 1.0, s * 0.36, s * 0.17);
    },
    turtle(r, wag, o) {
      const len = r * 1.3, ht = r * 0.85;
      /* 鳍肢 */
      ctx.fillStyle = '#5da271';
      [[0.45, 0.62, 0.7], [-0.55, 0.55, 0.9]].forEach(([fx, fy, rot]) => {
        ctx.save(); ctx.translate(len * fx, ht * fy);
        ctx.rotate(rot + Math.sin(o.tailPhase * 1.3 + fx * 4) * 0.3);
        ctx.beginPath(); ctx.ellipse(-r * 0.28, 0, r * 0.52, r * 0.22, 0, 0, 6.29); ctx.fill();
        ctx.restore();
      });
      /* 头 */
      ctx.fillStyle = '#7fb98e';
      ctx.beginPath(); ctx.ellipse(len * 1.12, -ht * 0.08, r * 0.42, r * 0.36, 0, 0, 6.29); ctx.fill();
      /* 壳 */
      ctx.fillStyle = bodyGrad('#6aa84f', '#3e7d3a', '#cfe8b8', ht);
      ctx.beginPath();
      ctx.moveTo(len * 0.95, ht * 0.3);
      ctx.quadraticCurveTo(len * 0.7, -ht * 1.05, -len * 0.15, -ht * 1.05);
      ctx.quadraticCurveTo(-len * 0.95, -ht * 0.95, -len * 0.9, ht * 0.3);
      ctx.quadraticCurveTo(0, ht * 0.72, len * 0.95, ht * 0.3);
      ctx.fill();
      ctx.save(); ctx.clip();
      ctx.strokeStyle = 'rgba(30,70,35,.55)'; ctx.lineWidth = Math.max(1.4, r * 0.06);
      [-0.55, -0.15, 0.28, 0.66].forEach((fx) => {
        ctx.beginPath(); ctx.arc(len * fx, ht * 0.32, ht * 0.62, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
      });
      ctx.beginPath(); ctx.moveTo(-len * 0.9, -ht * 0.28); ctx.lineTo(len * 0.95, -ht * 0.28); ctx.stroke();
      ctx.restore();
      eye(len * 1.24, -ht * 0.2, r * 0.16);
    },
    lantern(r, wag, o) {
      const len = r * 1.25, ht = r * 0.9;
      forkTail(len, ht * 0.8, wag, '#2b3a67', 0.05);
      ovalBody(len, ht, bodyGrad('#3a4a7a', '#232c4d', '#8fa3cc', ht), 0.66);
      /* 大嘴小牙 */
      ctx.fillStyle = '#10162e';
      ctx.beginPath();
      ctx.moveTo(len * 0.98, ht * 0.05);
      ctx.lineTo(len * 0.45, -ht * 0.3);
      ctx.lineTo(len * 0.45, ht * 0.42);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8f4ff';
      for (let i = 0; i < 4; i++) {
        const tx = len * (0.52 + i * 0.11);
        ctx.beginPath();
        ctx.moveTo(tx, -ht * (0.24 - i * 0.04)); ctx.lineTo(tx + r * 0.05, ht * 0.02);
        ctx.lineTo(tx + r * 0.1, -ht * (0.24 - i * 0.04)); ctx.closePath(); ctx.fill();
      }
      /* 发光点 */
      ctx.fillStyle = '#a5f3fc';
      [-0.5, -0.2, 0.1].forEach((fx) => {
        ctx.beginPath(); ctx.arc(len * fx, ht * 0.45, r * 0.09, 0, 6.29); ctx.fill();
      });
      /* 头顶小灯（径向渐变光晕，无 shadowBlur） */
      ctx.strokeStyle = '#2b3a67'; ctx.lineWidth = Math.max(1.6, r * 0.09); ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(len * 0.35, -ht * 0.8);
      ctx.quadraticCurveTo(len * 0.75, -ht * 1.7, len * 1.15, -ht * 1.35);
      ctx.stroke();
      const bulb = ctx.createRadialGradient(len * 1.15, -ht * 1.35, 1, len * 1.15, -ht * 1.35, r * 0.85);
      bulb.addColorStop(0, 'rgba(255,246,180,.95)');
      bulb.addColorStop(0.35, 'rgba(255,220,110,.55)');
      bulb.addColorStop(1, 'rgba(255,220,110,0)');
      ctx.fillStyle = bulb;
      ctx.beginPath(); ctx.arc(len * 1.15, -ht * 1.35, r * 0.85, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath(); ctx.arc(len * 1.15, -ht * 1.35, r * 0.2, 0, 6.29); ctx.fill();
      eye(len * 0.55, -ht * 0.42, r * 0.18);
    },
    goldking(r, wag, o) {
      const len = r * 1.1, ht = r * 0.95;
      ctx.fillStyle = 'rgba(255,183,3,.72)';
      [-1, 1].forEach((side) => {
        ctx.beginPath();
        ctx.moveTo(-len * 0.62, 0);
        ctx.quadraticCurveTo(-len * 1.75, side * ht * 1.15 + wag, -len * 2.05, side * ht * 0.35 + wag * 1.5);
        ctx.quadraticCurveTo(-len * 1.45, side * ht * 0.28 + wag, -len * 0.62, ht * 0.18 * side);
        ctx.closePath(); ctx.fill();
      });
      finShape(-len * 0.1, -ht * 0.85, r * 0.8, r * 0.62, -0.3, 'rgba(255,200,40,.85)');
      ovalBody(len, ht, bodyGrad('#ffe066', '#ffb703', '#fff3bf', ht), 0.6);
      ctx.save(); ctx.clip();
      ctx.strokeStyle = 'rgba(180,110,0,.4)'; ctx.lineWidth = Math.max(1, r * 0.05);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.arc(len * (0.25 - i * 0.34), 0, ht * 0.72, -1.15, 1.15); ctx.stroke();
      }
      ctx.restore();
      finShape(len * 0.12, ht * 0.36, r * 0.58, r * 0.5, 0.75 + Math.sin(o.tailPhase * 1.4) * 0.35,
        'rgba(255,214,64,.9)');
      eye(len * 0.6, -ht * 0.28, r * 0.27);
      ctx.fillStyle = 'rgba(255,90,120,.6)';
      ctx.beginPath(); ctx.ellipse(len * 0.48, ht * 0.28, r * 0.18, r * 0.12, 0, 0, 6.29); ctx.fill();
    },
  };


  /* 幼体版画法：小小圆滚滚、大眼睛、腮红，轮廓一眼认得出是哪种。
     只用于玩家开局鱼苗（opts.baby），NPC 仍是 v2 成体原样。 */
  function blush(x, y, r) {
    ctx.fillStyle = 'rgba(255,120,140,.55)';
    ctx.beginPath(); ctx.ellipse(x, y, r * 0.2, r * 0.13, 0, 0, 6.29); ctx.fill();
  }
  const DRAW_BABY = {
    sardine(r, wag, o) {
      const len = r * 1.32, ht = r * 0.72;
      forkTail(len, ht, wag, '#74c0fc', 0.02);
      ovalBody(len, ht, bodyGrad('#4dabf7', '#a5d8ff', '#f1f8ff', ht), 0.66);
      ctx.strokeStyle = 'rgba(30,100,160,.55)'; ctx.lineWidth = Math.max(1, r * 0.07);
      ctx.beginPath(); ctx.moveTo(-len * 0.72, 0); ctx.lineTo(len * 0.45, 0); ctx.stroke();
      finShape(-len * 0.05, -ht * 0.82, r * 0.5, r * 0.44, -0.3, '#74c0fc');
      finShape(len * 0.1, ht * 0.36, r * 0.46, r * 0.34, 0.7 + Math.sin(o.tailPhase) * 0.3, '#a5d8ff');
      blush(len * 0.4, ht * 0.34, r);
      eye(len * 0.58, -ht * 0.24, r * 0.3);
    },
    clown(r, wag, o) { DRAW.clown(r * 0.94, wag, o); },
    angel(r, wag, o) { DRAW.angel(r * 0.88, wag, o); },
    tang(r, wag, o) { DRAW.tang(r * 0.94, wag, o); },
    puffer(r, wag, o) { DRAW.puffer(r * 0.96, wag, o); },
    seahorse(r, wag, o) { DRAW.seahorse(r * 0.92, wag, o); },
    ray(r, wag, o) {
      const len = r * 1.18, wing = r * 1.34;
      const flap = Math.sin(o.tailPhase * 1.5) * r * 0.34;
      ctx.strokeStyle = 'rgba(90,70,140,.9)'; ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(1.5, r * 0.09);
      ctx.beginPath();
      ctx.moveTo(-len * 0.7, 0);
      ctx.quadraticCurveTo(-len * 1.45, wag * 1.1, -len * 2.0, wag * 1.7);
      ctx.stroke();
      ctx.fillStyle = bodyGrad('#b197fc', '#845ef7', '#e5dbff', wing);
      ctx.beginPath();
      ctx.moveTo(len, 0);
      ctx.quadraticCurveTo(len * 0.3, -wing - flap, -len * 0.5, -wing * 0.45 - flap * 0.5);
      ctx.quadraticCurveTo(-len * 0.92, 0, -len * 0.5, wing * 0.45 + flap * 0.5);
      ctx.quadraticCurveTo(len * 0.3, wing + flap, len, 0);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.8)';
      [[0.2, -0.5], [-0.15, -0.8], [0.2, 0.5], [-0.15, 0.8]].forEach(([fx, fy]) => {
        ctx.beginPath(); ctx.arc(len * fx, wing * fy * 0.7, r * 0.11, 0, 6.29); ctx.fill();
      });
      blush(len * 0.52, wing * 0.3, r);
      eye(len * 0.6, -wing * 0.18, r * 0.24);
      eye(len * 0.6, wing * 0.18, r * 0.24);
    },
    eel(r, wag, o) {
      const len = r * 1.55;
      ctx.lineCap = 'round';
      for (let pass = 0; pass < 2; pass++) {
        ctx.strokeStyle = pass === 0 ? '#2b8a3e' : '#51cf66';
        ctx.lineWidth = r * (pass === 0 ? 0.92 : 0.64);
        ctx.beginPath();
        for (let i = 0; i <= 14; i++) {
          const t = i / 14;
          const x = len * (0.92 - t * 1.9);
          const y = Math.sin(o.tailPhase * 1.7 - t * 5.2) * r * (0.14 + t * 0.42);
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      const hy = Math.sin(o.tailPhase * 1.7) * r * 0.14;
      ctx.fillStyle = '#40c057';
      ctx.beginPath(); ctx.ellipse(len * 0.9, hy, r * 0.58, r * 0.5, 0, 0, 6.29); ctx.fill();
      blush(len * 0.95, hy + r * 0.26, r);
      eye(len * 1.0, hy - r * 0.2, r * 0.26);
    },
    swordfish(r, wag, o) {
      const len = r * 1.28, ht = r * 0.8;
      ctx.fillStyle = '#3b5bdb';
      ctx.beginPath();
      ctx.moveTo(-len * 0.78, 0);
      ctx.quadraticCurveTo(-len * 1.14, -ht * 1.05 + wag, -len * 1.3, -ht * 1.25 + wag);
      ctx.quadraticCurveTo(-len * 1.04, wag * 0.3, -len * 1.3, ht * 1.25 + wag);
      ctx.quadraticCurveTo(-len * 1.14, ht * 1.05 + wag, -len * 0.78, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(len * 0.14, -ht * 0.82);
      ctx.quadraticCurveTo(-len * 0.08, -ht * 1.85, -len * 0.4, -ht * 1.72);
      ctx.quadraticCurveTo(-len * 0.36, -ht * 0.95, -len * 0.56, -ht * 0.7);
      ctx.closePath(); ctx.fill();
      ovalBody(len, ht, bodyGrad('#4c6ef5', '#748ffc', '#dbe4ff', ht), 0.68);
      ctx.fillStyle = '#364fc7';
      ctx.beginPath();
      ctx.moveTo(len * 0.84, -ht * 0.15);
      ctx.lineTo(len * 1.72, -ht * 0.02);
      ctx.lineTo(len * 0.84, ht * 0.15);
      ctx.closePath(); ctx.fill();
      finShape(len * 0.12, ht * 0.36, r * 0.56, r * 0.36, 0.85 + Math.sin(o.tailPhase) * 0.25, '#91a7ff');
      blush(len * 0.44, ht * 0.34, r);
      eye(len * 0.6, -ht * 0.28, r * 0.28);
    },
    barracuda(r, wag, o) {
      const len = r * 1.45, ht = r * 0.68;
      forkTail(len, ht, wag, '#adb5bd', 0.02);
      finShape(-len * 0.4, -ht * 0.82, r * 0.54, r * 0.5, -0.35, '#adb5bd');
      finShape(-len * 0.4, ht * 0.82, r * 0.54, r * 0.5, 0.35, '#adb5bd');
      ovalBody(len, ht, bodyGrad('#868e96', '#ced4da', '#f1f3f5', ht), 0.72);
      ctx.save(); ctx.clip();
      ctx.fillStyle = 'rgba(73,80,87,.5)';
      [-0.5, -0.22, 0.06].forEach((fx) => {
        ctx.beginPath(); ctx.ellipse(len * fx, -ht * 0.25, len * 0.05, ht * 0.72, 0.15, 0, 6.29); ctx.fill();
      });
      ctx.restore();
      ctx.fillStyle = '#e9ecef';
      ctx.beginPath();
      ctx.moveTo(len * 0.6, ht * 0.3);
      ctx.lineTo(len * 1.08, ht * 0.16);
      ctx.lineTo(len * 0.64, ht * 0.58);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 3; i++) {
        const tx = len * (0.72 + i * 0.11);
        ctx.beginPath();
        ctx.moveTo(tx, ht * 0.28); ctx.lineTo(tx + r * 0.05, ht * 0.5);
        ctx.lineTo(tx + r * 0.1, ht * 0.28); ctx.closePath(); ctx.fill();
      }
      blush(len * 0.42, ht * 0.3, r);
      eye(len * 0.66, -ht * 0.3, r * 0.28);
    },
    shark(r, wag, o) {
      const len = r * 1.34, ht = r * 0.94;
      ctx.fillStyle = '#4f709c';
      ctx.beginPath();
      ctx.moveTo(-len * 0.78, 0);
      ctx.quadraticCurveTo(-len * 1.06, -ht * 0.68 + wag, -len * 1.36, -ht * 1.18 + wag);
      ctx.quadraticCurveTo(-len * 1.1, wag * 0.3, -len * 1.26, ht * 0.66 + wag);
      ctx.quadraticCurveTo(-len * 1.0, ht * 0.28 + wag, -len * 0.78, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-len * 0.02, -ht * 0.8);
      ctx.lineTo(-len * 0.3, -ht * 1.62);
      ctx.quadraticCurveTo(-len * 0.42, -ht * 0.95, -len * 0.58, -ht * 0.68);
      ctx.closePath(); ctx.fill();
      ovalBody(len, ht, bodyGrad('#4f709c', '#74a3cc', '#eef4fb', ht), 0.7);
      ctx.save(); ctx.clip();
      ctx.fillStyle = '#f4f9fd';
      ctx.beginPath(); ctx.ellipse(len * 0.12, ht * 0.8, len * 0.88, ht * 0.58, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = 'rgba(15,35,55,.5)'; ctx.lineWidth = Math.max(1.2, r * 0.055);
      for (let gI = 0; gI < 2; gI++) {
        const gx = len * (0.26 - gI * 0.14);
        ctx.beginPath(); ctx.moveTo(gx, -ht * 0.38); ctx.lineTo(gx - r * 0.09, ht * 0.3); ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = '#4f709c';
      ctx.save(); ctx.translate(len * 0.24, ht * 0.56); ctx.rotate(0.8 + Math.sin(o.tailPhase) * 0.16);
      ctx.beginPath(); ctx.ellipse(-r * 0.3, 0, r * 0.52, r * 0.22, 0, 0, 6.29); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#33506e'; ctx.lineWidth = Math.max(1.3, r * 0.07); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(len * 0.78, ht * 0.18, r * 0.2, 0.25, 1.5); ctx.stroke();
      blush(len * 0.48, ht * 0.3, r);
      eye(len * 0.6, -ht * 0.32, r * 0.3);
    },
    goldking(r, wag, o) { DRAW.goldking(r * 0.94, wag, o); },
    goldfish(r, wag, o) { DRAW.goldfish(r * 0.94, wag, o); },
    guppy(r, wag, o) { DRAW.guppy(r * 1.02, wag, o); },
    octopus(r, wag, o) { DRAW.octopus(r * 0.9, wag, o); },
    crab(r, wag, o) { DRAW.crab(r * 0.9, wag, o); },
    turtle(r, wag, o) { DRAW.turtle(r * 0.92, wag, o); },
    lantern(r, wag, o) { DRAW.lantern(r * 0.94, wag, o); }
  };

  /* 鱼渲染严格按 v2 原样：无阴影、无身体弯曲变换、无 overlay 改色、无王冠伤疤；
     只有 v2 本来就有的光晕（主角/金鱼王/危险）和皮肤覆盖层（alpha 平涂+缪斯帽） */
  function drawFishShape(c, species, size, opts) {
    opts = opts || {};
    var mainCtx = ctx; ctx = c;
    var wagPhase = opts.wag || 0;
    var wag = Math.sin(wagPhase) * size * 0.22;
    c.save();
    if (opts.silhouette) { try { c.filter = 'brightness(0)'; } catch (e) {} c.globalAlpha = 0.45; }
    if (opts.glow) {
      var halo = c.createRadialGradient(0, 0, size * 0.4, 0, 0, size * 1.85);
      halo.addColorStop(0, opts.glow);
      halo.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = halo;
      c.beginPath(); c.arc(0, 0, size * 1.85, 0, 6.29); c.fill();
    }
    if (opts.danger) {
      var pulse = 0.2 + Math.sin(state.time * 7) * 0.09;
      var dhalo = c.createRadialGradient(0, 0, size * 0.5, 0, 0, size * 1.9);
      dhalo.addColorStop(0, 'rgba(255,75,92,' + pulse + ')');
      dhalo.addColorStop(1, 'rgba(255,75,92,0)');
      c.fillStyle = dhalo;
      c.beginPath(); c.arc(0, 0, size * 1.9, 0, 6.29); c.fill();
    }
    var drawOpts = { tailPhase: wagPhase, puffed: opts.puff || 0,
      mouthOpen: opts.mouthOpen || 0, danger: species === 'sharkking' };
    var drawFn = (opts.baby && DRAW_BABY[species]) ||
      DRAW[species === 'sharkking' ? 'shark' : species] || DRAW.clown;
    drawFn(size, wag, drawOpts);
    /* 皮肤覆盖层：与 v2 完全一致（alpha 平涂椭圆 + 缪斯针织帽原坐标） */
    if (opts.skin && opts.skin !== 'default' && !opts.silhouette) {
      c.globalAlpha = opts.skin === 'muse' ? 0.34 : 0.3;
      c.fillStyle = opts.skin === 'gold' ? '#ffb703' :
        opts.skin === 'neon' ? '#22d3ee' : '#ffd43b';
      c.beginPath();
      c.ellipse(0, 0, size * (opts.skinRx || 1.42), size * (opts.skinRy || 0.86), 0, 0, 6.29);
      c.fill();
      c.globalAlpha = 1;
      if (opts.skin === 'muse') {
        var hx = size * (opts.hatX != null ? opts.hatX : 0.42),
            hy = size * (opts.hatY != null ? opts.hatY : -0.78);
        c.fillStyle = '#fff6e3';
        c.beginPath(); c.arc(hx, hy, size * 0.42, Math.PI, 0); c.fill();
        c.fillRect(hx - size * 0.46, hy - 2, size * 0.92, size * 0.2);
        c.beginPath(); c.arc(hx, hy - size * 0.44, size * 0.17, 0, 6.29); c.fill();
        c.strokeStyle = 'rgba(190,160,110,.7)'; c.lineWidth = 1.4;
        for (var hi = -2; hi <= 2; hi++) {
          c.beginPath();
          c.moveTo(hx + hi * size * 0.16, hy - size * 0.36);
          c.lineTo(hx + hi * size * 0.16, hy);
          c.stroke();
        }
      }
    }
    try { c.filter = 'none'; } catch (e) {}
    c.globalAlpha = 1;
    c.restore(); ctx = mainCtx;
  }


  /* ================= 游戏逻辑 ================= */
  function makePlayer(stageIdx) {
    var st = STAGES[stageIdx];
    return {
      x: W * 0.5, y: H * 0.5, vx: 0, vy: 0, angle: 0, face: 1, pitch: 0, bank: 0,
      stage: stageIdx, xp: XP_THRESHOLDS[stageIdx], size: st.size,
      stamina: 100, boosting: false, combo: 0, comboTimer: 0, maxCombo: 0,
      shield: false, speedTimer: 0, stun: 0, invuln: 0, talents: {}, armorUsed: false,
      wag: 0, trail: [], dead: false
    };
  }
  /* ===== 开局鱼苗自选 ===== */
  function fryById(id) {
    for (var i = 0; i < FRY_POOL.length; i++) if (FRY_POOL[i].id === id) return i;
    return 0;
  }
  function currentFry() { return FRY_POOL[state.fryIdx] || FRY_POOL[0]; }
  /* 每局初始化定鱼苗：自选固定用选中款；选了随机则每局随机换且不撞上一局。
     死亡重开/下一片海都走 startGame，沿用同一选择（随机则重新随机）。 */
  function pickFryForGame() {
    if (profile.fryChoice === 'random') {
      var idx = state.fryIdx;
      while (idx === state.fryIdx) idx = Math.floor(Math.random() * FRY_POOL.length);
      state.fryIdx = idx;
    } else {
      state.fryIdx = fryById(profile.fryChoice);
    }
    return currentFry();
  }
  function playerSpecies() {
    return player.stage === 0 ? currentFry().species : STAGES[player.stage].species;
  }
  function playerStageName() {
    return player.stage === 0 ? currentFry().name : STAGES[player.stage].name;
  }
  function fryDrawOpts(extra) {
    var f = currentFry(), o = extra || {};
    if (player.stage === 0) {
      o.baby = true; o.skinRx = f.skinRx; o.skinRy = f.skinRy;
      o.hatX = f.hatX; o.hatY = f.hatY;
    }
    return o;
  }
  function playerSize() {
    var st = STAGES[player.stage];
    var next = XP_THRESHOLDS[player.stage + 1];
    var frac = next ? clamp((player.xp - XP_THRESHOLDS[player.stage]) / (next - XP_THRESHOLDS[player.stage]), 0, 1) : 1;
    return st.size + (st.maxSize - st.size) * frac; /* 形态内从 min 长到 max，成长感拉满 */
  }

  /* 多样性保底选种：缺席物种权重 x2.2、同种 2 条 x0.35、3 条以上近乎停刷
     （沙丁鱼群允许稍多）；同屏不足 7 种时 90% 直接补缺席物种，
     保证任意时刻同屏至少 6-7 种，不会总刷那几条 */
  function pickSpecies() {
    var weights = REGIONS[state.region].weights;
    var counts = {}, distinct = 0, i, k;
    for (i = 0; i < fishes.length; i++) {
      if (!counts[fishes[i].species]) distinct++;
      counts[fishes[i].species] = (counts[fishes[i].species] || 0) + 1;
    }
    var pool = weights;
    if (distinct < 7 && fishes.length >= 7 && rng() < 0.9) {
      var absent = {};
      for (k in weights) if (!counts[k]) absent[k] = weights[k];
      if (Object.keys(absent).length) pool = absent;
    }
    var total = 0, eff = {};
    for (k in pool) {
      var w = pool[k], c = counts[k] || 0;
      if (c === 0) w *= 2.2;
      else if (c === 2) w *= 0.35;
      else if (c >= 3) w *= (k === 'sardine' ? 0.15 : 0.06);
      eff[k] = w; total += w;
    }
    var roll = rng() * total;
    for (k in eff) { roll -= eff[k]; if (roll <= 0) return k; }
    return 'sardine';
  }

  function spawnFish(forceSpecies, atX, atY, forcePrey) {
    var species = forceSpecies || pickSpecies();
    var spec = SPECIES[species];
    var diff = DIFFS[profile.difficulty];
    var region = REGIONS[state.region];
    var isPredatorSpecies = (species === 'shark' || species === 'barracuda' || species === 'swordfish');
    /* 小形态时天敌少，随进化逐步加压（后期海域从小鱼开始也能活） */
    var predatorChance = region.predator * diff.predatorMul * (0.3 + player.stage * 0.14);
    /* 体型按 v2 radiusForKind：猎物 0.42~0.88 倍玩家、天敌 1.25~1.75 倍，
       再夹到物种 rMin/rMax 区间——小鱼苗开局猎物更小能吃、天敌明显更大 */
    var pr = playerSize();
    var size;
    var roll = rng();
    if (state.mode === 'zen' || forcePrey) {
      /* 真猎物尺寸：连魟/海龟也有小号，上限压到玩家 0.9 倍保证能吃 */
      size = Math.min(rand(pr * 0.42, pr * 0.88), pr * 0.9);
      size = Math.max(size, 6.5);
    } else if (isPredatorSpecies && roll < predatorChance) {
      size = Math.min(clamp(rand(pr * 1.25, pr * 1.75), spec.rMin, spec.rMax * 1.2), pr * 2.4);
    } else if (roll < predatorChance * 0.5) {
      size = Math.min(clamp(rand(pr * 1.25, pr * 1.6), spec.rMin, spec.rMax * 1.2), pr * 2.4);
    } else if (rng() < 0.62) {
      /* 多数刷小号个体：小鱼苗阶段也能看到/吃到多种猎物，不是只剩沙丁鱼 */
      size = Math.max(rand(pr * 0.42, pr * 0.9), 6.5);
    } else {
      size = rand(spec.rMin, spec.rMax);
    }
    var fromLeft = rng() < 0.5;
    var x = atX !== undefined ? atX : (fromLeft ? -70 : W + 70);
    var y = atY !== undefined ? atY : rand(H * 0.14, H * 0.84);
    if (species === 'ray') y = H * rand(0.72, 0.86);
    if (species === 'crab') y = H * 0.9;
    if (species === 'lantern') y = H * rand(0.45, 0.85);
    if (species === 'turtle') y = H * rand(0.3, 0.7);
    var dir = x < W / 2 ? 1 : -1;
    fishes.push({
      species: species, x: x, y: y, size: size,
      vx: dir * spec.speed * rand(0.75, 1.15) * diff.speedMul, vy: rand(-14, 14),
      angle: dir > 0 ? 0 : Math.PI, face: dir, pitch: 0, wag: rng() * 6.28, phase: rng() * 6.28,
      anchorX: rand(W * 0.15, W * 0.85), anchorY: rand(H * 0.3, H * 0.75),
      puff: 0, charge: 0, chargeCd: rand(2, 5), burst: 0, nearMissCd: 0, mouthOpen: 0, inkCd: 0
    });
  }

  function spawnPickup(kind) {
    pickups.push({
      kind: kind || ['pearl', 'pearl', 'shield', 'speed'][Math.floor(rng() * 4)],
      x: rand(W * 0.12, W * 0.88), y: rand(H * 0.18, H * 0.8), phase: rng() * 6.28
    });
  }
  function addPopup(x, y, text, color, size) {
    popups.push({ x: x, y: y, text: text, color: color || '#fff', size: size || 16, life: 1.15 });
  }
  function burst(x, y, color, n) {
    if (particles.length > 130) particles.splice(0, particles.length - 130);
    for (var i = 0; i < (n || 12); i++) {
      var a = rng() * 6.28, sp = rand(30, 130);
      particles.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 24, life: rand(0.4, 0.9), r: rand(1.6, 4), color: color });
    }
  }

  var bannerTimer = null;
  function showBanner(text, ms) {
    $('bannerText').textContent = text;
    $('banner').classList.remove('hidden');
    if (bannerTimer) clearTimeout(bannerTimer);
    bannerTimer = setTimeout(function () { $('banner').classList.add('hidden'); }, ms || 2600);
  }

  function startGame(mode, startRegion) {
    state.mode = mode;
    state.screen = 'playing';
    state.over = false; state.won = false; state.paused = false;
    state.score = 0; state.pearlsEarned = 0; state.time = 0;
    state.night = 0; state.current = 0; state.danger = 0;
    state.boss = null; state.bossSpawned = false;
    state.eventTimer = 20; state.spawnTimer = 0; state.pickupTimer = 5;
    state.jellyTimer = 10; state.goldTimer = rand(30, 50);
    state.nearMiss = 0; state.eaten = 0; state.regionFade = 0; state.pendingRegion = -1; state.cleared = false;
    state.timer = mode === 'timed' ? 60 : 0;

    if (mode === 'daily') {
      var d = new Date();
      rng = mulberry32(d.getFullYear() * 372 + (d.getMonth() + 1) * 31 + d.getDate());
      state.region = (d.getDate() + d.getMonth()) % 6;
    } else {
      rng = Math.random;
      state.region = mode === 'campaign' ? (startRegion || 0) : Math.floor(Math.random() * 4);
    }
    state.startRegion = state.region;
    state.maxRegion = state.region;

    /* 闯关选哪片海都从小鱼苗开始，不延续上一海域的形态/分数；
       鱼苗用自选款（随机则每局换），每日挑战同样用自选 */
    var fry = pickFryForGame();
    player = makePlayer(0);
    player.invuln = 2.5; /* 开局保护，与 v2 一致 */
    fishes = []; pickups = []; jellies = []; popups = []; particles = [];
    genDecor(state.region);
    sound.setRegion(state.region);
    sound.ensureContext(); sound.startBgm(); sound.setTension(0);

    for (var i = 0; i < 9; i++) {
      var sx = rand(W * 0.06, W * 0.94), sy = rand(H * 0.14, H * 0.86);
      if (Math.abs(sx - W / 2) < W * 0.24 && Math.abs(sy - H / 2) < H * 0.2) sx = sx < W / 2 ? W * 0.1 : W * 0.9;
      spawnFish(null, sx, sy, i < 8);
    }
    hideAllOverlays();
    $('hud').classList.remove('hidden');
    $('boostBtn').classList.remove('hidden');
    $('landscapeBtn').classList.remove('hidden');
    $('regionPill').classList.remove('hidden');
    $('statusBar').classList.remove('hidden');
    $('timerPill').classList.toggle('hidden', mode !== 'timed');
    $('bossBar').classList.add('hidden');
    updateRegionPill(); updateHUD();
    var modeNames = { campaign: '🗺 ' + REGIONS[state.region].short + ' · 目标：进化成虎鲸（最高级）' +
        (state.region === 5 ? '，击败鲨鱼王' : ''),
      endless: '♾ 无尽模式：进化到虎鲸，挑战鲨鱼王！',
      timed: '⏱ 限时60秒：狂吃得分！', daily: '📅 每日挑战：今日海况固定', zen: '🧘 禅模式：没有天敌，慢慢游' };
    showBanner(modeNames[mode] + ' · 本局鱼苗：' + fry.name, 3000);
  }

  function updateRegionPill() {
    var r = REGIONS[state.region];
    $('regionPill').textContent = r.flag + ' ' + r.name;
  }

  function transitionRegion(next) {
    if (next === state.region || next > 5) return;
    state.pendingRegion = next;
    state.regionFade = 0.01;
  }
  function applyRegion(next) {
    state.region = next;
    state.maxRegion = Math.max(state.maxRegion, next);
    genDecor(next);
    sound.setRegion(next);
    updateRegionPill();
    var r = REGIONS[next];
    showBanner('🌊 抵达 ' + r.flag + ' ' + r.name + '！', 3400);
    sound.playEvent();
    /* 换海域鱼群：清掉一半旧鱼，新鱼种进来 */
    fishes = fishes.filter(function (_, i) { return i % 2 === 0; });
    for (var i = 0; i < 5; i++) spawnFish();
  }

  function gainXp(amount) {
    if (state.mode === 'campaign') amount = Math.round(amount * 1.3); /* 闯关每关走满6形态，经验加成控时长约3-5分钟 */
    player.xp += amount;
    while (player.stage < 5 && player.xp >= XP_THRESHOLDS[player.stage + 1]) {
      player.stage++;
      onEvolve();
    }
  }
  function onEvolve() {
    var st = STAGES[player.stage];
    sound.playEvolve(); vibrate([50, 60, 50, 60, 110]);
    burst(player.x, player.y, '#fbbf24', 30);
    $('evolveText').textContent = '✨ 进化 · ' + st.name + '！';
    var ef = $('evolveFlash');
    ef.classList.remove('hidden');
    var inner = ef.firstElementChild;
    inner.style.animation = 'none'; void inner.offsetWidth; inner.style.animation = '';
    setTimeout(function () { ef.classList.add('hidden'); }, 1550);
    if (player.stage === 5) unlockAch('orca');
    /* 闯关：进化到最高级虎鲸才通关结算；深渊进化到虎鲸后决战鲨鱼王 */
    if (state.mode === 'campaign') {
      if (state.region < 5 && player.stage >= REGION_TARGETS[state.region]) {
        updateHUD();
        setTimeout(levelClear, 1050);
        return;
      }
      if (state.region === 5 && player.stage === 5 && !state.bossSpawned) {
        setTimeout(spawnBoss, 1600);
      }
    }
    if ((state.mode === 'endless' || state.mode === 'daily') && player.stage === 5 && !state.bossSpawned) {
      setTimeout(spawnBoss, 1800);
    }
    if (state.mode === 'endless') transitionRegion(Math.min(5, player.stage));
    openTalentChoice(st);
    updateHUD();
  }

  function openTalentChoice(st) {
    state.paused = true;
    $('talentTitle').textContent = '✨ 进化成' + st.name + '（' + st.ability + '）· 选一个天赋';
    var pool = TALENTS.filter(function (t) { return !player.talents[t.id]; });
    var picks = [];
    while (picks.length < 3 && pool.length) {
      picks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    }
    var box = $('talentCards');
    box.innerHTML = '';
    picks.forEach(function (t) {
      var btn = document.createElement('button');
      btn.className = 'talent-card'; btn.type = 'button';
      btn.innerHTML = '<div class="t-icon">' + t.icon + '</div><div class="t-name">' + t.name + '</div><div class="t-desc">' + t.desc + '</div>';
      btn.addEventListener('click', function () {
        player.talents[t.id] = true;
        $('talentOverlay').classList.add('hidden');
        state.paused = false;
        sound.playPearl();
        showBanner('获得天赋：' + t.icon + ' ' + t.name, 1800);
      });
      box.appendChild(btn);
    });
    $('talentOverlay').classList.remove('hidden');
  }

  function spawnBoss() {
    if (state.bossSpawned || state.screen !== 'playing' || state.over) return;
    state.bossSpawned = true;
    state.boss = {
      x: W + 130, y: H * 0.42, vx: -70, vy: 0, angle: Math.PI, face: -1, pitch: 0,
      size: 68, hp: 3, maxHp: 3,
      wag: 0, invuln: 0, charge: 0, chargeCd: 3.2, mouthOpen: 0.6
    };
    $('bossBar').classList.remove('hidden');
    $('regionPill').classList.add('hidden');
    $('bossFill').style.width = '100%';
    showBanner('👑 鲨鱼王来了！冲刺撞它三次，或引它撞墙！', 3600);
    sound.playBoss(); vibrate([90, 60, 90]);
  }

  function triggerEvent() {
    var events = ['migration', 'current', 'night', 'treasure'];
    var ev = events[Math.floor(rng() * events.length)];
    sound.playEvent();
    if (ev === 'migration') {
      showBanner('🐟 鱼群迁徙！一大群小鱼游过，鲨鱼也可能跟来');
      var dir = rng() < 0.5 ? 1 : -1;
      var school = ['sardine', 'guppy', 'goldfish', 'sardine', 'clown', 'guppy', 'sardine', 'goldfish', 'tang', 'guppy'];
      for (var i = 0; i < 10; i++) {
        spawnFish(school[i], dir > 0 ? -60 - i * 34 : W + 60 + i * 34, H * rand(0.3, 0.62), true);
      }
      if (state.mode !== 'zen' && rng() < 0.65) spawnFish('shark');
    } else if (ev === 'current') {
      state.current = 7; state.currentDir = rng() < 0.5 ? 1 : -1;
      showBanner('🌊 洋流来了！海水把你往' + (state.currentDir > 0 ? '右' : '左') + '推');
    } else if (ev === 'night') {
      state.night = 1;
      showBanner('🌙 夜幕降临，鱼儿发光了');
      setTimeout(function () { state.night = 0; }, 12000);
    } else {
      showBanner('💎 沉船宝箱出现！快去打开');
      pickups.push({ kind: 'treasure', x: rand(W * 0.2, W * 0.8), y: H * 0.84, phase: 0 });
    }
  }

  function unlockAch(id) {
    if (profile.ach.indexOf(id) >= 0) return;
    profile.ach.push(id); saveProfile();
    var a = ACHIEVEMENTS.filter(function (x) { return x.id === id; })[0];
    if (a) showBanner('🏅 成就解锁：' + a.name, 2600);
  }

  function eatFish(f) {
    var spec = SPECIES[f.species];
    player.combo++;
    player.comboTimer = player.talents.combo ? 5 : 2.6;
    player.maxCombo = Math.max(player.maxCombo, player.combo);
    if (player.combo >= 10) unlockAch('combo10');
    var mul = 1 + Math.min(player.combo, 20) * 0.08 * (player.stage === 4 ? 1.6 : 1);
    var gained = Math.round(spec.score * mul);
    state.score += gained;
    state.eaten++;
    addPopup(f.x, f.y - f.size * 0.5, '+' + gained, player.combo >= 5 ? '#fbbf24' : '#fff', player.combo >= 5 ? 20 : 15);
    burst(f.x, f.y, '#bae6fd', 10);
    sound.playEat(player.combo); vibrate(12);
    if (profile.dex.indexOf(f.species) < 0) {
      profile.dex.push(f.species); saveProfile();
      showBanner('📖 图鉴新收录：' + spec.name + '（' + profile.dex.length + '/12）', 2200);
      if (profile.dex.length >= DEX_ORDER.length) unlockAch('dexall');
    }
    if (f.species === 'goldking') {
      unlockAch('goldking');
      sound.playGold();
      var pearls = 15 * (player.talents.luck ? 2 : 1);
      profile.pearls += pearls; state.pearlsEarned += pearls; saveProfile();
      addPopup(f.x, f.y - 34, '🦪 +' + pearls, '#fde68a', 20);
    }
    gainXp(spec.xp);
    updateHUD();
  }

  function hurtPlayer(source) {
    if (player.invuln > 0 || state.over) return false;
    if (player.shield) {
      player.shield = false; player.invuln = 1.6;
      sound.playShieldBreak(); vibrate(70);
      showBanner('🛡 护盾挡下了这一口！', 1800);
      burst(player.x, player.y, '#7dd3fc', 18);
      updateHUD(); return true;
    }
    if (player.talents.armor && !player.armorUsed) {
      player.armorUsed = true; player.invuln = 1.8;
      sound.playShieldBreak(); vibrate(90);
      showBanner('🛡 厚鳞甲救了你一命！', 2000);
      burst(player.x, player.y, '#fbbf24', 20);
      return true;
    }
    gameOver(false, source);
    return true;
  }

  function showOverOverlay(delay) {
    setTimeout(function () {
      $('hud').classList.add('hidden');
      $('boostBtn').classList.add('hidden');
      $('landscapeBtn').classList.add('hidden');
      $('regionPill').classList.add('hidden');
      $('bossBar').classList.add('hidden');
      $('overOverlay').classList.remove('hidden');
      state.screen = 'over';
    }, delay);
  }
  function levelClear() {
    if (state.over || state.cleared || state.screen !== 'playing') return;
    state.cleared = true; state.over = true; state.won = true;
    sound.setTension(0); sound.playEvolve(); vibrate([60, 50, 60, 50, 140]);
    burst(player.x, player.y, '#fbbf24', 40);
    var region = state.region;
    var parTime = 90 + REGION_TARGETS[region] * 30; /* 240秒 */
    var stars = 1 + (state.time <= parTime ? 1 : 0) + (state.score >= 200 * REGION_TARGETS[region] ? 1 : 0);
    stars = Math.min(3, stars);
    var bonus = 12 + stars * 6;
    profile.pearls += bonus; state.pearlsEarned += bonus;
    profile.clearedRegion = Math.max(profile.clearedRegion, region);
    profile.unlockedRegion = Math.max(profile.unlockedRegion, Math.min(5, region + 1));
    profile.campaignBestRegion = Math.max(profile.campaignBestRegion, region);
    profile.regionStars[region] = Math.max(profile.regionStars[region] || 0, stars);
    profile.regionBest[region] = Math.max(profile.regionBest[region] || 0, state.score);
    profile.best = Math.max(profile.best, state.score);
    if (region >= 2) unlockAch('traveler');
    saveProfile();
    $('overTitle').textContent = '🎉 ' + REGIONS[region].short + ' 通关！';
    $('overDesc').textContent = '你从' + currentFry().name + '进化成了' + STAGES[player.stage].name +
      '，解锁了下一片海：' + REGIONS[region + 1].name + '。下一片海同样从小鱼苗吃起。';
    $('overStats').innerHTML =
      '<div><span>得分</span><strong>' + state.score + '</strong></div>' +
      '<div><span>用时</span><strong>' + Math.round(state.time) + ' 秒</strong></div>' +
      '<div><span>星级</span><strong>' + '★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars) + '</strong></div>' +
      '<div><span>珍珠收获</span><strong>🦪 ' + state.pearlsEarned + '</strong></div>';
    $('againBtn').querySelector('.mode-name').textContent = '▶ 下一片海 · ' + REGIONS[region + 1].short;
    $('overMenuBtn').querySelector('.mode-name').textContent = '🗺 回世界地图';
    $('scoreCardImg').classList.add('hidden');
    showOverOverlay(450);
  }

  function gameOver(won, source) {
    if (state.over) return;
    state.over = true; state.won = won;
    sound.setTension(0);
    if (won) { sound.playEvolve(); unlockAch('bosskill'); }
    else { sound.playGameOver(); vibrate(160); burst(player.x, player.y, '#f87171', 26); }

    var bonusPearls = 0;
    if (state.mode === 'campaign') bonusPearls = won ? 60 : state.region * 3;
    if (state.mode === 'campaign' && won) {
      profile.clearedRegion = Math.max(profile.clearedRegion, 5);
      profile.regionStars[5] = Math.max(profile.regionStars[5] || 0, 3);
      profile.regionBest[5] = Math.max(profile.regionBest[5] || 0, state.score);
    }
    if (bonusPearls) { profile.pearls += bonusPearls; state.pearlsEarned += bonusPearls; }
    profile.best = Math.max(profile.best, state.score);
    if (state.score >= 5000) unlockAch('score5000');
    if (state.mode === 'endless') {
      profile.leaderboard.push({ score: state.score, stage: playerStageName(),
        date: new Date().toISOString().slice(0, 10) });
      profile.leaderboard.sort(function (a, b) { return b.score - a.score; });
      profile.leaderboard = profile.leaderboard.slice(0, 10);
    }
    if (state.mode === 'daily') {
      var key = new Date().toISOString().slice(0, 10);
      profile.dailyBest[key] = Math.max(profile.dailyBest[key] || 0, state.score);
    }
    saveProfile();

    var titles = {
      campaign: won ? '👑 称霸世界海域！' : '被大鱼吃掉了',
      endless: won ? '👑 称霸海域！' : '被大鱼吃掉了',
      timed: '⏱ 时间到！', daily: won ? '👑 每日挑战通关！' : '每日挑战结束',
      zen: '🧘 禅模式结束'
    };
    $('overTitle').textContent = titles[state.mode] || '游戏结束';
    var desc = '';
    if (state.mode === 'campaign') {
      desc = won ? '你在马里亚纳深渊从' + currentFry().name + '进化成虎鲸，击败了鲨鱼王，六大海域全部通关！'
        : '你在 ' + REGIONS[state.region].name + ' 以' + playerStageName() +
          '的形态倒下了。目标是进化成虎鲸（最高级）' + (state.region === 5 ? '并击败鲨鱼王' : '') + '，再来一局从小鱼苗吃起。';
    } else if (state.mode === 'timed') desc = '60 秒里你进化成了' + playerStageName() + '，吃了 ' + state.eaten + ' 条鱼。';
    else desc = '你进化成了' + playerStageName() + '，吃了 ' + state.eaten + ' 条鱼，最高 ' + player.maxCombo + ' 连击。';
    $('overDesc').textContent = desc;
    $('overStats').innerHTML =
      '<div><span>得分</span><strong>' + state.score + '</strong></div>' +
      '<div><span>最终形态</span><strong>' + playerStageName() + '</strong></div>' +
      '<div><span>到达海域</span><strong>' + REGIONS[state.maxRegion].short + '</strong></div>' +
      '<div><span>珍珠收获</span><strong>🦪 ' + state.pearlsEarned + '</strong></div>';
    $('againBtn').querySelector('.mode-name').textContent = '再来一局';
    $('overMenuBtn').querySelector('.mode-name').textContent = '回主菜单';
    $('scoreCardImg').classList.add('hidden');
    showOverOverlay(won ? 600 : 900);
  }

  /* ================= 输入 ================= */
  var pointer = { active: false, x: 0, y: 0 };
  var keys = {};
  var boostHeld = false;
  function pointerPos(e) {
    if (!isForcedLandscape()) return { x: e.clientX, y: e.clientY };
    /* 页面 rotate(90deg) 后把屏幕坐标逆变换回游戏坐标，否则鱼朝错误方向游 */
    return { x: W / 2 + (e.clientY - window.innerHeight / 2),
             y: H / 2 - (e.clientX - window.innerWidth / 2) };
  }
  canvas.addEventListener('pointerdown', function (e) {
    var p = pointerPos(e);
    pointer.active = true; pointer.x = p.x; pointer.y = p.y;
    sound.ensureContext();
  });
  window.addEventListener('pointermove', function (e) {
    if (pointer.active) { var p = pointerPos(e); pointer.x = p.x; pointer.y = p.y; }
  });
  window.addEventListener('pointerup', function () { pointer.active = false; });
  window.addEventListener('keydown', function (e) {
    keys[e.key.toLowerCase()] = true;
    if (e.key === ' ') { boostHeld = true; e.preventDefault(); }
    if (e.key === 'Escape' && state.screen === 'playing') togglePause();
  });
  window.addEventListener('keyup', function (e) {
    keys[e.key.toLowerCase()] = false;
    if (e.key === ' ') boostHeld = false;
  });
  var boostBtn = $('boostBtn');
  boostBtn.addEventListener('pointerdown', function (e) { e.preventDefault(); boostHeld = true; boostBtn.classList.add('active'); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
    boostBtn.addEventListener(ev, function () { boostHeld = false; boostBtn.classList.remove('active'); });
  });

  function update(dt) {
    state.time += dt;
    /* 海域过渡淡入淡出 */
    if (state.pendingRegion >= 0) {
      state.regionFade = Math.min(0.92, state.regionFade + dt * 1.5);
      if (state.regionFade >= 0.92) {
        var next = state.pendingRegion;
        state.pendingRegion = -1;
        applyRegion(next);
      }
    } else if (state.regionFade > 0) {
      state.regionFade = Math.max(0, state.regionFade - dt * 1.1);
    }
    if (state.screen !== 'playing' || state.paused || state.over) {
      updateAmbient(dt);
      return;
    }

    if (state.mode === 'timed') {
      state.timer -= dt;
      var tp = $('timerPill');
      tp.textContent = '⏱ ' + Math.max(0, Math.ceil(state.timer));
      tp.classList.toggle('urgent', state.timer <= 10);
      if (state.timer <= 0) { gameOver(false); return; }
    }
    if (state.current > 0) state.current -= dt;

    /* 生成 */
    state.spawnTimer -= dt;
    var cap = state.mode === 'zen' ? 13 : (state.mode === 'campaign' ? 18 : 16);
    if (state.spawnTimer <= 0 && fishes.length < cap) {
      spawnFish();
      state.spawnTimer = state.mode === 'campaign' ? rand(0.4, 0.95) : rand(0.5, 1.15);
    }
    state.pickupTimer -= dt;
    if (state.pickupTimer <= 0) { spawnPickup(); state.pickupTimer = rand(7, 13); }
    state.jellyTimer -= dt;
    if (state.jellyTimer <= 0 && state.mode !== 'zen') {
      jellies.push({ x: rand(W * 0.15, W * 0.85), y: rand(H * 0.2, H * 0.7), phase: rng() * 6.28, size: rand(20, 28) });
      state.jellyTimer = rand(13, 22);
    }
    state.goldTimer -= dt;
    if (state.goldTimer <= 0) {
      spawnFish('goldking');
      showBanner('✨ 稀有金鱼王出现了！抓住它！', 2800);
      sound.playGold();
      state.goldTimer = rand(45, 75);
    }
    state.eventTimer -= dt;
    if (state.eventTimer <= 0) { triggerEvent(); state.eventTimer = rand(24, 38); }

    updatePlayer(dt);
    updateFishes(dt);
    updateBoss(dt);
    updatePickups(dt);
    updateAmbient(dt);

    /* 危险程度 -> 音乐紧张层 + 红边 */
    var danger = 0;
    fishes.forEach(function (f) {
      if (f.size > playerSize() * 1.12) {
        var d = dist(f.x, f.y, player.x, player.y);
        if (d < 260) danger = Math.max(danger, 1 - d / 260);
      }
    });
    if (state.boss) danger = Math.max(danger, 0.85);
    state.danger += (danger - state.danger) * Math.min(1, dt * 4);
    sound.setTension(state.danger);
    state.camX += ((player.x - W / 2) * 0.09 - state.camX) * Math.min(1, dt * 2.2);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 26);
  }

  function updateAmbient(dt) {
    popups = popups.filter(function (p) { p.y -= 34 * dt; p.life -= dt; return p.life > 0; });
    particles = particles.filter(function (p) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 26 * dt; p.life -= dt;
      return p.life > 0;
    });
    jellies = jellies.filter(function (j) {
      j.y += Math.sin(state.time * 1.4 + j.phase) * 12 * dt;
      j.x += Math.cos(state.time * 0.6 + j.phase) * 8 * dt;
      return j.y > -60 && j.y < H + 60;
    });
  }

  function updatePlayer(dt) {
    var st = STAGES[player.stage];
    var tx = 0, ty = 0, hasTarget = false;
    if (pointer.active) {
      var dx = pointer.x - player.x, dy = pointer.y - player.y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d > 14) { tx = dx / d; ty = dy / d; hasTarget = true; }
    }
    var kx = (keys['d'] || keys['arrowright'] ? 1 : 0) - (keys['a'] || keys['arrowleft'] ? 1 : 0);
    var ky = (keys['s'] || keys['arrowdown'] ? 1 : 0) - (keys['w'] || keys['arrowup'] ? 1 : 0);
    if (kx || ky) {
      var kd = Math.sqrt(kx * kx + ky * ky);
      tx = kx / kd; ty = ky / kd; hasTarget = true;
    }
    var speed = st.speed * (player.talents.swift ? 1.18 : 1) * (player.speedTimer > 0 ? 1.35 : 1);
    player.boosting = boostHeld && player.stun <= 0 && (player.talents.lightning || player.stamina > 2);
    if (player.boosting) {
      speed *= player.stage === 3 ? 1.85 : 1.62;
      if (!player.talents.lightning) player.stamina = Math.max(0, player.stamina - 34 * dt);
      sound.playDash();
      if (rng() < 0.65) {
        var hv0 = headingVector(player);
        particles.push({ x: player.x - hv0.x * playerSize(), y: player.y - hv0.y * playerSize(),
          vx: -hv0.x * 60 + rand(-16, 16), vy: -hv0.y * 30 + rand(-24, 6), life: 0.55, r: rand(2, 4.6), color: 'rgba(186,230,253,.9)' });
      }
    } else {
      player.stamina = Math.min(100, player.stamina + 20 * dt);
    }
    if (player.stun > 0) { player.stun -= dt; speed *= 0.25; }
    if (player.speedTimer > 0) player.speedTimer -= dt;
    if (player.invuln > 0) player.invuln -= dt;
    if (player.comboTimer > 0) { player.comboTimer -= dt; if (player.comboTimer <= 0) player.combo = 0; }

    var desiredVx = hasTarget ? tx * speed : player.vx * 0.94;
    var desiredVy = hasTarget ? ty * speed : player.vy * 0.94;
    if (state.current > 0) desiredVx += state.currentDir * 95;
    var turnRate = st.turn * (player.boosting ? 0.72 : 1);
    player.vx += (desiredVx - player.vx) * Math.min(1, dt * turnRate);
    player.vy += (desiredVy - player.vy) * Math.min(1, dt * turnRate);
    player.x = clamp(player.x + player.vx * dt, 26, W - 26);
    player.y = clamp(player.y + player.vy * dt, 74, H - 34);

    var sp = Math.sqrt(player.vx * player.vx + player.vy * player.vy);
    updateHeading(player, dt, playerSpecies());
    var bankTarget = clamp((desiredVy - player.vy) * 0.00045, -0.13, 0.13);
    player.bank += (bankTarget - player.bank) * Math.min(1, dt * 5);
    player.wag += dt * (4.2 + sp * 0.028) * (player.boosting ? 1.7 : 1);

    /* 皮肤拖光 */
    if (profile.skin !== 'default') {
      var hv1 = headingVector(player);
      player.trail.push({ x: player.x - hv1.x * playerSize() * 0.9,
        y: player.y - hv1.y * playerSize() * 0.9, life: 0.5 });
      if (player.trail.length > 26) player.trail.shift();
    }
    player.trail = player.trail.filter(function (t) { t.life -= dt; return t.life > 0; });

    /* 神仙鱼吸力 / 吸力嘴天赋 */
    var suctionR = player.talents.suction ? 190 : (player.stage === 2 ? 130 : 0);
    if (suctionR) {
      fishes.forEach(function (f) {
        if (f.size < playerSize() * 0.92) {
          var d = dist(f.x, f.y, player.x, player.y);
          if (d < suctionR && d > 4) {
            f.vx += (player.x - f.x) / d * 210 * dt;
            f.vy += (player.y - f.y) / d * 210 * dt;
          }
        }
      });
    }
    /* 虎鲸威慑 */
    if (player.stage === 5) {
      fishes.forEach(function (f) {
        if (f.size < playerSize() && f.species !== 'shark') {
          var d = dist(f.x, f.y, player.x, player.y);
          if (d < 170 && d > 4) {
            f.vx += (f.x - player.x) / d * 130 * dt;
            f.vy += (f.y - player.y) / d * 130 * dt;
          }
        }
      });
    }
  }

  function updateFishes(dt) {
    var pSize = playerSize();
    var eatRatio = player.talents.bigmouth ? 1.14 : 1.02;
    fishes = fishes.filter(function (f) {
      var spec = SPECIES[f.species];
      f.wag += dt * (3.2 + Math.sqrt(f.vx * f.vx + f.vy * f.vy) * 0.035);
      f.nearMissCd -= dt;
      var d = dist(f.x, f.y, player.x, player.y);
      var isPredator = f.size > pSize * 1.12 && state.mode !== 'zen' && !spec.gentle;
      var isPrey = f.size < pSize * eatRatio;

      /* 物种行为 */
      if (f.species === 'clown') {
        var ax = f.anchorX + Math.cos(state.time * 0.7 + f.phase) * 56;
        var ay = f.anchorY + Math.sin(state.time * 0.9 + f.phase) * 34;
        f.vx += (ax - f.x) * 0.32 * dt; f.vy += (ay - f.y) * 0.32 * dt;
      } else if (f.species === 'sardine') {
        f.vy += Math.sin(state.time * 2.1 + f.phase) * 26 * dt;
      } else if (f.species === 'ray') {
        f.y += (H * 0.8 - f.y) * 0.5 * dt;
        f.vy *= 0.92;
      } else if (f.species === 'seahorse') {
        f.vx *= 0.985; f.vy += Math.sin(state.time * 1.7 + f.phase) * 15 * dt;
      } else if (f.species === 'swordfish' && isPredator) {
        f.chargeCd -= dt;
        if (f.chargeCd <= 0 && d < 330 && f.charge <= 0) {
          f.charge = 0.55;
          f.chargeCd = rand(2.6, 4.2);
          var ca = Math.atan2(player.y - f.y, player.x - f.x);
          f.chargeVx = Math.cos(ca) * 395; f.chargeVy = Math.sin(ca) * 395;
        }
        if (f.charge > 0) { f.charge -= dt; f.vx += (f.chargeVx - f.vx) * Math.min(1, dt * 9); f.vy += (f.chargeVy - f.vy) * Math.min(1, dt * 9); }
      } else if (f.species === 'barracuda' && isPredator) {
        f.chargeCd -= dt;
        if (f.chargeCd <= 0 && d < 250) {
          f.burst = 0.5; f.chargeCd = rand(2.2, 3.8);
          var ba = Math.atan2(player.y - f.y, player.x - f.x);
          f.burstVx = Math.cos(ba) * 330; f.burstVy = Math.sin(ba) * 330;
        }
        if (f.burst > 0) { f.burst -= dt; f.vx += ((f.burstVx || 0) - f.vx) * Math.min(1, dt * 8); f.vy += ((f.burstVy || 0) - f.vy) * Math.min(1, dt * 8); }
      }
      if (f.species === 'goldfish') {
        f.vy += Math.sin(state.time * 1.6 + f.phase) * 20 * dt;
      } else if (f.species === 'guppy') {
        /* 一窜一窜：周期性小冲刺 */
        if (Math.sin(state.time * 3.1 + f.phase) > 0.86) f.vx += (f.vx >= 0 ? 1 : -1) * 240 * dt;
        f.vy += Math.sin(state.time * 2.6 + f.phase) * 34 * dt;
      } else if (f.species === 'octopus') {
        /* 脉冲喷水前进；被追近时喷墨加速逃 */
        f.inkCd -= dt;
        if (Math.sin(state.time * 2.2 + f.phase) > 0.8) f.vx += (f.vx >= 0 ? 1 : -1) * 150 * dt;
        f.vy += Math.sin(state.time * 1.8 + f.phase) * 16 * dt;
        if (isPrey && d < 120 && f.inkCd <= 0) {
          f.inkCd = 2.6;
          f.vx += (f.x - player.x) / Math.max(d, 1) * 190;
          f.vy += (f.y - player.y) / Math.max(d, 1) * 120 - 30;
          burst(f.x, f.y, 'rgba(60,40,90,.85)', 14);
        }
      } else if (f.species === 'crab') {
        /* 贴底横行：锁定海床高度，偶尔换向 */
        f.y += (H * 0.9 - f.y) * Math.min(1, dt * 2.5);
        f.vy *= 0.8;
        if (rng() < dt * 0.12) f.vx *= -1;
      } else if (f.species === 'turtle') {
        f.vy += Math.sin(state.time * 0.9 + f.phase) * 10 * dt;
      } else if (f.species === 'lantern') {
        f.vy += Math.sin(state.time * 1.3 + f.phase) * 22 * dt;
      }
      if (f.species === 'puffer') {
        var targetPuff = d < 130 && isPrey ? 1 : 0;
        f.puff += (targetPuff - f.puff) * Math.min(1, dt * 5);
      }

      /* 追 / 逃（温和版速度） */
      if (isPredator && d < 300 && f.charge <= 0 && f.burst <= 0) {
        var chase = (f.species === 'shark' ? 74 : 60) * DIFFS[profile.difficulty].speedMul * (0.55 + player.stage * 0.09);
        f.vx += (player.x - f.x) / Math.max(d, 1) * chase * dt * 2.1;
        f.vy += (player.y - f.y) / Math.max(d, 1) * chase * dt * 2.1;
        f.mouthOpen = Math.min(1, f.mouthOpen + dt * 3);
      } else if (isPrey && d < 150) {
        f.vx += (f.x - player.x) / Math.max(d, 1) * 190 * dt;
        f.vy += (f.y - player.y) / Math.max(d, 1) * 190 * dt;
        f.mouthOpen = Math.max(0, f.mouthOpen - dt * 3);
      } else {
        f.mouthOpen = Math.max(0, f.mouthOpen - dt * 2);
      }

      var maxSp = spec.speed * (f.charge > 0 || f.burst > 0 ? 3.4 : 1.55) * DIFFS[profile.difficulty].speedMul;
      var sp = Math.sqrt(f.vx * f.vx + f.vy * f.vy);
      if (sp > maxSp) { f.vx = f.vx / sp * maxSp; f.vy = f.vy / sp * maxSp; }
      if (sp < spec.speed * 0.45 && f.species !== 'seahorse') {
        f.vx += (f.vx >= 0 ? 1 : -1) * 26 * dt;
      }
      f.x += f.vx * dt; f.y += f.vy * dt;
      f.y = clamp(f.y, 66, H - 40);
      if (f.y <= 67 || f.y >= H - 41) f.vy *= -0.55;
      updateHeading(f, dt, f.species);

      /* 吃与被吃 */
      var phv = headingVector(player);
      var mouthX = player.x + phv.x * pSize * 0.82;
      var mouthY = player.y + phv.y * pSize * 0.82;
      if (isPrey && dist(mouthX, mouthY, f.x, f.y) < pSize * 0.72 + f.size * 0.42) {
        eatFish(f);
        return false;
      }
      if (isPredator) {
        var fhv = headingVector(f);
        var fMouthX = f.x + fhv.x * f.size * 0.85;
        var fMouthY = f.y + fhv.y * f.size * 0.85;
        var md = dist(fMouthX, fMouthY, player.x, player.y);
        if (md < f.size * 0.5 + pSize * 0.34) {
          if (hurtPlayer(f.species) && !state.over) { f.vx *= -0.6; f.vy *= -0.6; }
        } else if (md < f.size * 0.95 + pSize * 0.4 && f.nearMissCd <= 0 && player.boosting) {
          f.nearMissCd = 2.4;
          state.nearMiss++;
          state.score += 45;
          addPopup(player.x, player.y - pSize - 8, '惊险逃生 +45', '#fda4af', 16);
          sound.playEvent();
          if (state.nearMiss >= 5) unlockAch('nearmiss');
          updateHUD();
        }
      }
      return f.x > -190 && f.x < W + 190;
    });

    /* 水母 */
    jellies = jellies.filter(function (j) {
      if (dist(j.x, j.y, player.x, player.y) < j.size + pSize * 0.5 && player.invuln <= 0) {
        player.stun = 1.15; player.invuln = 1.4;
        sound.playShock(); vibrate(80);
        showBanner('🪼 被水母电麻了！', 1600);
        burst(player.x, player.y, '#f0abfc', 14);
        return false;
      }
      return true;
    });
  }

  function updateBoss(dt) {
    var b = state.boss;
    if (!b) return;
    b.wag += dt * 3.6;
    if (b.invuln > 0) b.invuln -= dt;
    var d = dist(b.x, b.y, player.x, player.y);
    b.chargeCd -= dt;
    if (b.chargeCd <= 0 && d > 190 && d < 460 && b.charge <= 0) {
      b.charge = 0.62; b.chargeCd = rand(3.4, 4.6);
      var a = Math.atan2(player.y - b.y, player.x - b.x);
      b.chargeVx = Math.cos(a) * 330; b.chargeVy = Math.sin(a) * 330;
      showBanner('⚠️ 鲨鱼王要冲过来了，躲开引它撞墙！', 1700);
    }
    if (b.charge > 0) {
      b.charge -= dt;
      b.vx += (b.chargeVx - b.vx) * Math.min(1, dt * 7);
      b.vy += (b.chargeVy - b.vy) * Math.min(1, dt * 7);
    } else {
      var chaseSp = 96; /* 温和版：比玩家冲刺慢 */
      var ta = Math.atan2(player.y - b.y, player.x - b.x);
      b.vx += (Math.cos(ta) * chaseSp - b.vx) * Math.min(1, dt * 1.5);
      b.vy += (Math.sin(ta) * chaseSp - b.vy) * Math.min(1, dt * 1.5);
    }
    updateHeading(b, dt, 'shark');
    b.x += b.vx * dt; b.y += b.vy * dt;
    b.y = clamp(b.y, 96, H - 70);

    /* 撞墙受伤 */
    if ((b.x < 56 || b.x > W - 56) && b.charge > 0 && b.invuln <= 0) {
      damageBoss('撞墙啦！');
      b.vx *= -0.45; b.charge = 0;
    }
    b.x = clamp(b.x, 46, W - 46);

    /* 玩家冲刺撞 Boss */
    if (d < b.size * 0.86 + playerSize() * 0.55) {
      if (player.boosting && b.invuln <= 0) {
        damageBoss('撞中了！');
        player.vx *= -0.55; player.vy *= -0.55;
        player.invuln = Math.max(player.invuln, 0.9);
      } else if (!player.boosting) {
        var bhv = headingVector(b);
        var bMouthX = b.x + bhv.x * b.size * 0.88;
        var bMouthY = b.y + bhv.y * b.size * 0.88;
        if (dist(bMouthX, bMouthY, player.x, player.y) < b.size * 0.52 + playerSize() * 0.3) {
          if (hurtPlayer('sharkking') && !state.over) { b.vx *= -0.5; b.vy *= -0.5; }
        }
      }
    }
  }
  function damageBoss(how) {
    var b = state.boss;
    if (!b || b.invuln > 0) return;
    b.hp--; b.invuln = 1.35;
    state.shake = 9;
    sound.playHit(); vibrate([70, 40, 70]);
    burst(b.x, b.y, '#fca5a5', 24);
    $('bossFill').style.width = Math.max(0, b.hp / b.maxHp * 100) + '%';
    if (b.hp <= 0) {
      state.score += 1500;
      burst(b.x, b.y, '#fbbf24', 46);
      state.boss = null;
      $('bossBar').classList.add('hidden');
      showBanner('👑 鲨鱼王被击败了！+1500', 3200);
      updateHUD();
      setTimeout(function () { gameOver(true); }, 900);
    } else {
      showBanner('💥 ' + how + '鲨鱼王还剩 ' + b.hp + ' 下！', 2200);
    }
  }

  function updatePickups(dt) {
    pickups = pickups.filter(function (pk) {
      pk.phase += dt * 2.4;
      var d = dist(pk.x, pk.y, player.x, player.y);
      if (player.talents.magnet && d < 210 && d > 4) {
        pk.x += (player.x - pk.x) / d * 260 * dt;
        pk.y += (player.y - pk.y) / d * 260 * dt;
      }
      if (d < playerSize() * 0.85 + 20) {
        if (pk.kind === 'pearl') {
          var n = 3 * (player.talents.luck ? 2 : 1);
          profile.pearls += n; state.pearlsEarned += n; saveProfile();
          addPopup(pk.x, pk.y - 16, '🦪 +' + n, '#fde68a', 17);
          sound.playPearl();
        } else if (pk.kind === 'shield') {
          player.shield = true;
          addPopup(pk.x, pk.y - 16, '🛡 护盾！', '#7dd3fc', 17);
          sound.playPearl();
        } else if (pk.kind === 'speed') {
          player.speedTimer = 6;
          addPopup(pk.x, pk.y - 16, '💨 疾流加速！', '#6ee7b7', 17);
          sound.playPearl();
        } else if (pk.kind === 'treasure') {
          var tn = 18 * (player.talents.luck ? 2 : 1);
          profile.pearls += tn; state.pearlsEarned += tn;
          player.shield = true; saveProfile();
          addPopup(pk.x, pk.y - 20, '💎 宝箱 🦪 +' + tn + ' +护盾', '#fde68a', 18);
          sound.playGold(); burst(pk.x, pk.y, '#fbbf24', 26);
        }
        updateHUD();
        return false;
      }
      return true;
    });
  }

  /* ================= 渲染 ================= */
  /* 左右翻转 + 小幅俯仰：头朝运动方向、尾巴在后，绝不倒栽/肚皮朝天 */
  function drawEntity(x, y, face, pitch, bank, drawFn) {
    ctx.save();
    ctx.translate(x, y);
    if (face < 0) ctx.scale(-1, 1);
    ctx.rotate(clamp(pitch, -MAX_PITCH, MAX_PITCH));
    if (bank) ctx.rotate(bank);
    drawFn();
    ctx.restore();
  }

  function render(dt) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (state.shake > 0) {
      ctx.translate(rand(-state.shake, state.shake) * 0.5, rand(-state.shake, state.shake) * 0.5);
    }
    drawBackground(dt);

    /* 道具 */
    pickups.forEach(function (pk) {
      var bobY = pk.y + Math.sin(pk.phase) * 6;
      ctx.save(); ctx.translate(pk.x, bobY);
      if (quality.tier === 0) { ctx.shadowColor = 'rgba(251,191,36,.8)'; ctx.shadowBlur = 14; }
      if (pk.kind === 'pearl') {
        ctx.fillStyle = '#f9a8d4';
        ctx.beginPath(); ctx.ellipse(0, 4, 17, 11, 0, 0, 6.29); ctx.fill();
        ctx.fillStyle = '#fbcfe8';
        ctx.beginPath(); ctx.ellipse(0, -5, 16, 10, -0.25, Math.PI, 0); ctx.fill();
        var pg = ctx.createRadialGradient(-3, -6, 1, 0, -2, 10);
        pg.addColorStop(0, '#fff'); pg.addColorStop(1, '#fde8f3');
        ctx.fillStyle = pg;
        ctx.beginPath(); ctx.arc(0, -2, 8, 0, 6.29); ctx.fill();
      } else if (pk.kind === 'shield') {
        ctx.font = '30px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('🛡', 0, 0);
      } else if (pk.kind === 'speed') {
        ctx.font = '30px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('💨', 0, 0);
      } else {
        ctx.fillStyle = '#92400e';
        ctx.fillRect(-24, -6, 48, 26);
        ctx.fillStyle = '#b45309';
        ctx.beginPath(); ctx.arc(0, -6, 24, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#fbbf24'; ctx.fillRect(-4, -26, 8, 46);
        ctx.beginPath(); ctx.arc(0, -2, 7, 0, 6.29); ctx.fill();
      }
      ctx.restore();
    });

    /* 水母 */
    jellies.forEach(function (j) {
      ctx.save(); ctx.translate(j.x, j.y + Math.sin(state.time * 2 + j.phase) * 5);
      var pulse = 1 + Math.sin(state.time * 3.4 + j.phase) * 0.1;
      ctx.scale(pulse, 2 - pulse > 1.12 ? 1.12 : 2 - pulse);
      var jg = ctx.createLinearGradient(0, -j.size, 0, j.size);
      jg.addColorStop(0, 'rgba(240,171,252,.9)'); jg.addColorStop(1, 'rgba(168,85,247,.45)');
      ctx.fillStyle = jg;
      if (quality.tier === 0) { ctx.shadowColor = 'rgba(217,70,239,.7)'; ctx.shadowBlur = 16; }
      ctx.beginPath(); ctx.arc(0, 0, j.size, Math.PI, 0);
      ctx.quadraticCurveTo(j.size * 0.5, j.size * 0.42, 0, j.size * 0.3);
      ctx.quadraticCurveTo(-j.size * 0.5, j.size * 0.42, -j.size, 0);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(240,171,252,.75)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      for (var ti = -2; ti <= 2; ti++) {
        ctx.beginPath(); ctx.moveTo(ti * j.size * 0.34, j.size * 0.3);
        ctx.quadraticCurveTo(ti * j.size * 0.34 + Math.sin(state.time * 3 + ti) * 6, j.size * 0.95,
          ti * j.size * 0.3 + Math.sin(state.time * 3.6 + ti * 1.4) * 9, j.size * 1.55);
        ctx.stroke();
      }
      ctx.restore();
    });

    /* NPC 鱼 */
    fishes.forEach(function (f) {
      var fDanger = player && state.screen === 'playing' && !SPECIES[f.species].gentle &&
        f.size > playerSize() * 1.12 &&
        dist(f.x, f.y, player.x, player.y) < 300;
      drawEntity(f.x, f.y, f.face, f.pitch, 0, function () {
        drawFishShape(ctx, f.species, f.size, { wag: f.wag, puff: f.puff,
          mouthOpen: fDanger ? 0.7 : f.mouthOpen, danger: fDanger,
          glow: state.night > 0.4 ? 'rgba(120,230,255,.4)' :
            f.species === 'goldking' ? 'rgba(255,200,40,.65)' :
            f.species === 'lantern' ? 'rgba(165,243,252,.35)' : null });
      });
      if (state.night > 0.4) {
        ctx.save();
        if (quality.tier === 0) { ctx.shadowColor = '#67e8f9'; ctx.shadowBlur = 18; }
        ctx.fillStyle = 'rgba(103,232,249,.5)';
        ctx.beginPath(); ctx.arc(f.x, f.y, 3, 0, 6.29); ctx.fill();
        ctx.restore();
      }
    });

    /* Boss */
    if (state.boss) {
      var b = state.boss;
      if (!(b.invuln > 0 && Math.floor(state.time * 14) % 2 === 0)) {
        drawEntity(b.x, b.y, b.face, b.pitch, 0, function () {
          drawFishShape(ctx, 'sharkking', b.size, { wag: b.wag, mouthOpen: 0.75, danger: true });
        });
        ctx.font = '900 15px sans-serif'; ctx.textAlign = 'center';
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(60,0,10,.85)';
        ctx.strokeText('👑 鲨鱼王', b.x, b.y - b.size - 18);
        ctx.fillStyle = '#ffd7d7';
        ctx.fillText('👑 鲨鱼王', b.x, b.y - b.size - 18);
      }
    }

    /* 玩家 */
    if (player && state.screen !== 'menu') {
      var trailColors = { gold: 'rgba(251,191,36,', neon: 'rgba(103,232,249,', muse: 'rgba(253,224,130,' };
      if (trailColors[profile.skin]) {
        player.trail.forEach(function (t, i) {
          ctx.fillStyle = trailColors[profile.skin] + (t.life * 0.55) + ')';
          ctx.beginPath(); ctx.arc(t.x, t.y, 3 + i * 0.24, 0, 6.29); ctx.fill();
        });
      }
      var blink = player.invuln > 0 && Math.floor(state.time * 12) % 2 === 0;
      if (!blink && !state.over) {
        drawEntity(player.x, player.y, player.face, player.pitch, player.bank, function () {
          var skinGlow = profile.skin === 'gold' ? 'rgba(255,200,40,.55)' :
            profile.skin === 'neon' ? 'rgba(80,230,255,.6)' :
            profile.skin === 'muse' ? 'rgba(255,220,90,.5)' :
            player.stage === 0 ? currentFry().glow : STAGES[player.stage].glow;
          drawFishShape(ctx, playerSpecies(), playerSize(),
            fryDrawOpts({ wag: player.wag, skin: profile.skin, glow: skinGlow,
              mouthOpen: player.boosting ? 0.5 : 0.12 }));
        });
        if (player.shield) {
          ctx.save();
          ctx.strokeStyle = 'rgba(125,211,252,.8)'; ctx.lineWidth = 2.6;
          if (quality.tier === 0) { ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 14; }
          ctx.beginPath(); ctx.arc(player.x, player.y, playerSize() * 1.28, 0, 6.29); ctx.stroke();
          ctx.restore();
        }
        if (player.stun > 0) {
          ctx.font = '20px serif'; ctx.textAlign = 'center';
          ctx.fillText('💫', player.x, player.y - playerSize() - 12);
        }
      }
    }

    /* 粒子与飘字 */
    particles.forEach(function (p) {
      ctx.globalAlpha = clamp(p.life * 1.6, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
    });
    ctx.globalAlpha = 1;
    popups.forEach(function (p) {
      ctx.globalAlpha = clamp(p.life, 0, 1);
      ctx.font = '800 ' + p.size + 'px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.4; ctx.strokeStyle = 'rgba(3,40,66,.75)';
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    });
    ctx.globalAlpha = 1;

    /* 危险红边 */
    if (state.danger > 0.28 && state.screen === 'playing') {
      var dg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.36, W / 2, H / 2, Math.max(W, H) * 0.72);
      dg.addColorStop(0, 'rgba(220,38,38,0)');
      dg.addColorStop(1, 'rgba(220,38,38,' + ((state.danger - 0.28) * 0.62) + ')');
      ctx.fillStyle = dg; ctx.fillRect(0, 0, W, H);
    }
  }

  function updateHUD() {
    if (!player) return;
    $('scoreValue').textContent = state.score;
    $('hudBestValue').textContent = Math.max(profile.best, state.score);
    $('stageName').textContent = playerStageName();
    $('sizeLabel').textContent = 'Lv.' + (player.stage + 1);
    var cur = XP_THRESHOLDS[player.stage];
    var next = XP_THRESHOLDS[player.stage + 1];
    $('progressFill').style.width = (next ? clamp((player.xp - cur) / (next - cur) * 100, 0, 100) : 100) + '%';
    var cb = $('comboBadge');
    if (player.combo >= 2) { cb.textContent = 'x' + player.combo + ' 连击'; cb.classList.remove('hidden'); }
    else cb.classList.add('hidden');
    $('shieldPill').classList.toggle('hidden', !player.shield);
    $('speedPill').classList.toggle('hidden', player.speedTimer <= 0);
    $('pearlValue').textContent = profile.pearls;
  }

  /* ================= 界面 ================= */
  var OVERLAYS = ['menuOverlay', 'mapOverlay', 'shopOverlay', 'dexOverlay', 'rankOverlay', 'talentOverlay', 'pauseOverlay', 'overOverlay', 'fryOverlay'];
  function hideAllOverlays() {
    OVERLAYS.forEach(function (id) { $(id).classList.add('hidden'); });
  }
  function showMenu() {
    state.screen = 'menu';
    state.region = profile.unlockedRegion;
    genDecor(state.region);
    sound.setRegion(state.region);
    hideAllOverlays();
    $('menuOverlay').classList.remove('hidden');
    $('hud').classList.add('hidden');
    $('boostBtn').classList.add('hidden');
    $('landscapeBtn').classList.add('hidden');
    $('regionPill').classList.add('hidden');
    $('timerPill').classList.add('hidden');
    $('bossBar').classList.add('hidden');
    $('pearlValue').textContent = profile.pearls;
    $('campaignDesc').textContent = '选一片海，从小鱼苗吃起，进化到最高级虎鲸通关' +
      (profile.clearedRegion >= 0 ? '（已通关 ' + (profile.clearedRegion + 1) + '/6）' : '');
    document.querySelectorAll('#diffSwitch button').forEach(function (btn) {
      btn.classList.toggle('on', btn.dataset.diff === profile.difficulty);
    });
    renderFryEntry();
    fishes = [];
    player = makePlayer(2); /* 菜单展示鱼 */
    player.x = W * 0.5; player.y = H * 0.62;
    for (var i = 0; i < 7; i++) spawnFish(null, rand(W * 0.06, W * 0.94), rand(H * 0.12, H * 0.8));
  }

  function renderMap() {
    var nodes = $('mapNodes');
    nodes.innerHTML = '';
    var d = REGIONS.map(function (r, i) { return (i === 0 ? 'M' : 'L') + r.x + ' ' + r.y; }).join(' ');
    $('routePath').setAttribute('d', d);
    REGIONS.forEach(function (r, i) {
      var unlocked = i <= profile.unlockedRegion;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'map-node' + (unlocked ? '' : ' locked') +
        (i === Math.min(5, profile.clearedRegion + 1) && profile.clearedRegion < 5 ? ' current' : (i <= profile.clearedRegion ? ' done' : ''));
      btn.style.left = r.x + '%'; btn.style.top = r.y + '%';
      var sceneGrad = ['linear-gradient(160deg,#8fd8d2,#2e7fa3)','linear-gradient(160deg,#7aa8cf,#2b5685)',
        'linear-gradient(160deg,#a8e6cf,#3793a8)','linear-gradient(160deg,#8fbf9f,#33685c)',
        'linear-gradient(160deg,#eaf6fd,#6f9fc0)','linear-gradient(160deg,#33475e,#050b16)'][i];
      btn.innerHTML = '<span class="pin" style="background:' + (unlocked ? sceneGrad : '') + '">' + (unlocked ? r.pin : '🔒') + '</span>' +
        '<span class="node-name">' + r.flag + ' ' + r.short + '</span>' +
        '<span class="node-sub">' + (unlocked
          ? ('目标：进化成虎鲸<br>（最高级）' + (i === 5 ? '<br>击败鲨鱼王' : '') +
             (profile.regionStars[i] ? '<br>' + '★'.repeat(profile.regionStars[i]) : ''))
          : '通关上一片海解锁') + '</span>';
      if (unlocked) {
        btn.addEventListener('click', function () {
          sound.ensureContext(); sound.playClick(); sound.startBgm();
          startGame('campaign', i);
        });
      }
      nodes.appendChild(btn);
    });
    var nextRegion = Math.min(5, profile.clearedRegion + 1);
    $('continueBtn').querySelector('.mode-name').textContent =
      '▶ 进入 ' + REGIONS[nextRegion].short + '（' +
      (profile.fryChoice === 'random' ? '随机鱼苗' : FRY_POOL[fryById(profile.fryChoice)].name) + '出发）';
  }

  function previewCanvas(species, size, skin, silhouette, extra) {
    var cv = document.createElement('canvas');
    cv.width = 220; cv.height = 130;
    var c2 = cv.getContext('2d');
    c2.translate(110, 65);
    var o = { wag: 1.2, skin: skin, silhouette: silhouette, shadow: false };
    if (extra) for (var k in extra) o[k] = extra[k];
    drawFishShape(c2, species, size, o);
    return cv;
  }

  /* 主菜单选鱼苗入口：当前选中预览+名字 */
  function renderFryEntry() {
    var cv = $('fryEntryCanvas');
    if (!cv) return;
    var c2 = cv.getContext('2d');
    c2.clearRect(0, 0, cv.width, cv.height);
    c2.save(); c2.translate(cv.width / 2, cv.height / 2);
    if (profile.fryChoice === 'random') {
      drawFishShape(c2, 'fry', 19, { wag: 1.2, skin: profile.skin, baby: true, shadow: false });
      c2.fillStyle = '#fde68a';
      c2.font = '900 30px sans-serif'; c2.textAlign = 'center';
      c2.fillText('?', 34, -12);
      $('fryEntryName').textContent = '选鱼苗 · 随机鱼苗';
      $('fryEntryDesc').textContent = '每局随机换一只，点开可改';
    } else {
      var f = FRY_POOL[fryById(profile.fryChoice)];
      drawFishShape(c2, f.species, 19, { wag: 1.2, skin: profile.skin, baby: true,
        skinRx: f.skinRx, skinRy: f.skinRy, hatX: f.hatX, hatY: f.hatY, shadow: false });
      $('fryEntryName').textContent = '选鱼苗 · ' + f.name;
      $('fryEntryDesc').textContent = '每局都用它开局，点开换一只';
    }
    c2.restore();
  }

  /* 选鱼苗网格：19 种幼体 + 随机格，点选即保存 */
  function renderFryPicker() {
    var grid = $('fryGrid');
    grid.innerHTML = '';
    FRY_POOL.forEach(function (f) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fry-card' + (profile.fryChoice === f.id ? ' selected' : '');
      btn.dataset.fry = f.id;
      btn.appendChild(previewCanvas(f.species, 36, profile.skin, false,
        { baby: true, skinRx: f.skinRx, skinRy: f.skinRy, hatX: f.hatX, hatY: f.hatY }));
      var name = document.createElement('div');
      name.className = 'fry-name'; name.textContent = f.name;
      btn.appendChild(name);
      btn.addEventListener('click', function () {
        profile.fryChoice = f.id;
        state.fryIdx = fryById(f.id);
        saveProfile(); sound.ensureContext(); sound.playClick();
        renderFryPicker(); renderFryEntry();
      });
      grid.appendChild(btn);
    });
    var rnd = document.createElement('button');
    rnd.type = 'button';
    rnd.className = 'fry-card' + (profile.fryChoice === 'random' ? ' selected' : '');
    rnd.dataset.fry = 'random';
    var dice = document.createElement('div');
    dice.className = 'fry-dice'; dice.textContent = '🎲';
    rnd.appendChild(dice);
    var rname = document.createElement('div');
    rname.className = 'fry-name'; rname.textContent = '随机';
    rnd.appendChild(rname);
    var rdesc = document.createElement('div');
    rdesc.className = 'fry-desc'; rdesc.textContent = '每局换一只';
    rnd.appendChild(rdesc);
    rnd.addEventListener('click', function () {
      profile.fryChoice = 'random';
      saveProfile(); sound.ensureContext(); sound.playClick();
      renderFryPicker(); renderFryEntry();
    });
    grid.appendChild(rnd);
  }

  function renderShop() {
    $('shopPearls').textContent = profile.pearls;
    var grid = $('skinGrid');
    grid.innerHTML = '';
    SKINS.forEach(function (skin) {
      var owned = profile.skins.indexOf(skin.id) >= 0;
      var equipped = profile.skin === skin.id;
      var card = document.createElement('div');
      card.className = 'skin-card';
      card.appendChild(previewCanvas('clown', 38, skin.id, false));
      var name = document.createElement('div'); name.className = 'skin-name'; name.textContent = skin.name;
      var desc = document.createElement('div'); desc.className = 'skin-desc'; desc.textContent = skin.desc;
      var btn = document.createElement('button'); btn.type = 'button';
      btn.textContent = equipped ? '使用中' : owned ? '换上' : '🦪 ' + skin.price + ' 购买';
      btn.className = equipped ? 'equipped' : owned ? 'owned' : '';
      btn.addEventListener('click', function () {
        sound.ensureContext();
        if (!owned) {
          if (profile.pearls < skin.price) { showBanner('珍珠不够，还差 ' + (skin.price - profile.pearls) + ' 颗', 2000); return; }
          profile.pearls -= skin.price;
          profile.skins.push(skin.id);
          sound.playGold();
        } else sound.playClick();
        profile.skin = skin.id;
        saveProfile(); renderShop();
        $('pearlValue').textContent = profile.pearls;
      });
      card.appendChild(name); card.appendChild(desc); card.appendChild(btn);
      grid.appendChild(card);
    });
  }

  function renderDex() {
    var grid = $('dexGrid');
    grid.innerHTML = '';
    DEX_ORDER.forEach(function (sp) {
      var got = profile.dex.indexOf(sp) >= 0;
      var card = document.createElement('div');
      card.className = 'dex-card';
      card.appendChild(previewCanvas(sp, (sp === 'ray' || sp === 'shark' || sp === 'turtle' || sp === 'octopus' || sp === 'crab') ? 32 : 31, 'default', !got));
      var name = document.createElement('div'); name.className = 'dex-name';
      name.textContent = got ? SPECIES[sp].name : '？？？';
      var desc = document.createElement('div'); desc.className = 'dex-desc';
      desc.textContent = got ? SPECIES[sp].desc : '还没吃到过';
      card.appendChild(name); card.appendChild(desc);
      grid.appendChild(card);
    });
    var list = $('achList');
    list.innerHTML = '';
    ACHIEVEMENTS.forEach(function (a) {
      var got = profile.ach.indexOf(a.id) >= 0;
      var row = document.createElement('div');
      row.className = 'ach-item' + (got ? '' : ' locked');
      row.innerHTML = '<span>' + (got ? '🏅' : '🔒') + ' <strong>' + a.name + '</strong> · ' + a.desc + '</span><span>' + (got ? '已达成' : '未达成') + '</span>';
      list.appendChild(row);
    });
  }

  function renderRank() {
    var list = $('rankList');
    list.innerHTML = '';
    if (!profile.leaderboard.length) {
      list.innerHTML = '<div class="rank-empty">还没有成绩，去无尽模式游一局吧</div>';
      return;
    }
    profile.leaderboard.forEach(function (row, i) {
      var div = document.createElement('div');
      div.className = 'rank-item';
      div.innerHTML = '<span>' + (i + 1) + '. ' + row.stage + ' · ' + row.date + '</span><strong>' + row.score + '</strong>';
      list.appendChild(div);
    });
  }

  function makeScoreCard() {
    var cv = document.createElement('canvas');
    cv.width = 750; cv.height = 1000;
    var c = cv.getContext('2d');
    var r = REGIONS[state.maxRegion];
    var g = c.createLinearGradient(0, 0, 0, 1000);
    g.addColorStop(0, r.top); g.addColorStop(0.55, r.mid); g.addColorStop(1, r.bottom);
    c.fillStyle = g; c.fillRect(0, 0, 750, 1000);
    c.fillStyle = 'rgba(255,255,255,.12)';
    for (var i = 0; i < 40; i++) {
      c.beginPath(); c.arc(Math.random() * 750, Math.random() * 1000, 2 + Math.random() * 5, 0, 6.29); c.fill();
    }
    c.textAlign = 'center';
    c.fillStyle = '#fde68a';
    c.font = '900 64px "PingFang SC","Microsoft YaHei",sans-serif';
    c.fillText('大鱼吃小鱼', 375, 130);
    c.fillStyle = '#e0f2fe'; c.font = '30px "PingFang SC","Microsoft YaHei",sans-serif';
    c.fillText(state.won ? '👑 称霸世界海域' : '世界海域大冒险', 375, 182);
    c.save(); c.translate(375, 400);
    drawFishShape(c, playerSpecies(), 105,
      fryDrawOpts({ wag: 1.2, skin: profile.skin, shadow: false }));
    c.restore();
    c.fillStyle = '#fff'; c.font = '900 92px "PingFang SC","Microsoft YaHei",sans-serif';
    c.fillText(state.score + ' 分', 375, 640);
    c.font = '34px "PingFang SC","Microsoft YaHei",sans-serif'; c.fillStyle = '#dbeafe';
    c.fillText('最终形态 · ' + playerStageName(), 375, 712);
    c.fillText('到达海域 · ' + r.name, 375, 764);
    c.fillText('吃了 ' + state.eaten + ' 条鱼 · 最高 ' + player.maxCombo + ' 连击', 375, 816);
    c.fillStyle = 'rgba(255,255,255,.75)'; c.font = '26px "PingFang SC","Microsoft YaHei",sans-serif';
    c.fillText(new Date().toISOString().slice(0, 10), 375, 920);
    var url = cv.toDataURL('image/png');
    var img = $('scoreCardImg');
    img.src = url;
    img.classList.remove('hidden');
    var a = document.createElement('a');
    a.href = url; a.download = 'fish-game-score.png';
    document.body.appendChild(a); a.click(); a.remove();
    showBanner('战绩图已生成，可长按图片保存', 2400);
  }

  function togglePause() {
    if (state.screen !== 'playing' || state.over) return;
    if (!$('talentOverlay').classList.contains('hidden')) return;
    state.paused = !state.paused;
    $('pauseOverlay').classList.toggle('hidden', !state.paused);
    sound.setTension(0);
  }

  /* ================= 绑定 ================= */
  function userGestureStart() {
    sound.ensureContext();
    sound.startBgm();
    updateMuteIcon();
  }
  document.querySelectorAll('#menuOverlay button, #mapOverlay button').forEach(function (btn) {
    btn.addEventListener('click', userGestureStart);
  });
  $('campaignBtn').addEventListener('click', function () {
    sound.playClick();
    hideAllOverlays();
    renderMap();
    $('mapOverlay').classList.remove('hidden');
  });
  $('continueBtn').addEventListener('click', function () {
    sound.playClick();
    startGame('campaign', Math.min(5, profile.clearedRegion + 1));
  });
  document.querySelectorAll('[data-mode]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      sound.playClick();
      startGame(btn.dataset.mode, 0);
    });
  });
  document.querySelectorAll('#diffSwitch button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      profile.difficulty = btn.dataset.diff;
      saveProfile();
      document.querySelectorAll('#diffSwitch button').forEach(function (b) {
        b.classList.toggle('on', b === btn);
      });
      sound.playClick();
    });
  });
  $('fryBtn').addEventListener('click', function () { hideAllOverlays(); renderFryPicker(); $('fryOverlay').classList.remove('hidden'); });
  $('shopBtn').addEventListener('click', function () { hideAllOverlays(); renderShop(); $('shopOverlay').classList.remove('hidden'); });
  $('dexBtn').addEventListener('click', function () { hideAllOverlays(); renderDex(); $('dexOverlay').classList.remove('hidden'); });
  $('rankBtn').addEventListener('click', function () { hideAllOverlays(); renderRank(); $('rankOverlay').classList.remove('hidden'); });
  document.querySelectorAll('[data-close]').forEach(function (btn) {
    btn.addEventListener('click', function () { showMenu(); });
  });
  $('pauseBtn').addEventListener('click', togglePause);
  $('resumeBtn').addEventListener('click', togglePause);
  $('restartBtn').addEventListener('click', function () { startGame(state.mode, state.startRegion); });
  $('quitBtn').addEventListener('click', showMenu);
  $('againBtn').addEventListener('click', function () {
    if (state.mode === 'campaign' && state.cleared && state.region < 5) {
      startGame('campaign', state.region + 1); /* 下一片海，同样小鱼苗开始 */
    } else {
      startGame(state.mode, state.mode === 'campaign' ? state.startRegion : 0);
    }
  });
  $('cardBtn').addEventListener('click', makeScoreCard);
  $('overMenuBtn').addEventListener('click', function () {
    var wasCleared = state.cleared;
    showMenu();
    if (wasCleared) {
      hideAllOverlays();
      renderMap();
      $('mapOverlay').classList.remove('hidden');
    }
  });
  function updateMuteIcon() { $('muteBtn').textContent = sound.muted ? '🔇' : '🔊'; }
  $('muteBtn').addEventListener('click', function () {
    sound.ensureContext();
    sound.toggleMute();
    updateMuteIcon();
    if (!sound.muted) sound.startBgm();
  });
  /* 横屏只做 CSS 旋转，绝不碰全屏/锁方向 API：
     v6 在 Android WebView 里点横屏卡死——全屏可能假成功（有 fullscreenElement
     但方向锁无效或 Promise 永不返回），旧逻辑就永远不走兜底，点了没反应；
     真进全屏的 WebView 还可能黑屏/暂停 rAF。旋转方案点下去立刻转、立刻能玩，
     已做低 DPR + 背景缓存 + 触控逆变换，宁可朴素不能卡死。 */
  $('landscapeBtn').addEventListener('click', function () {
    var app = $('app');
    var toLandscape = !isForcedLandscape();
    app.classList.toggle('force-landscape', toLandscape);
    resize(); /* 同步生效，不等任何异步回调 */
    /* 切换验收：1 秒后若布局没真变成横屏（WebView 怪癖），自动退回可玩状态 */
    setTimeout(function () {
      if (toLandscape && isForcedLandscape() &&
          app.clientWidth <= app.clientHeight) {
        app.classList.remove('force-landscape');
        resize();
      }
    }, 1000);
  });
  window.addEventListener('orientationchange', scheduleResize);

  /* 菜单背景鱼游动 */
  function menuAmbient(dt) {
    fishes.forEach(function (f) {
      f.wag += dt * 4;
      f.x += f.vx * 0.55 * dt;
      f.y += Math.sin(state.time * 1.5 + f.phase) * 14 * dt;
      if (f.x < -120) { f.x = W + 100; }
      if (f.x > W + 120) { f.x = -100; }
      f.face = f.vx >= 0 ? 1 : -1;
      f.pitch = Math.sin(state.time * 1.5 + f.phase) * 0.1;
    });
    if (player) {
      player.wag += dt * 3.4;
      player.x = W * 0.5 + Math.sin(state.time * 0.45) * W * 0.16;
      player.y = H * 0.66 + Math.sin(state.time * 0.9) * 16;
      player.face = Math.cos(state.time * 0.45) >= 0 ? 1 : -1;
      player.pitch = Math.cos(state.time * 0.9) * 0.08;
    }
  }

  /* ================= 主循环 ================= */
  var lastTs = 0;
  var loopGen = 0, lastFrameAt = 0;
  function loop(ts) {
    var gen = loopGen;
    requestAnimationFrame(function (t) { if (gen === loopGen) loop(t); });
    lastFrameAt = performance.now();
    var rawMs = ts - lastTs;
    var dt = Math.min(0.033, rawMs / 1000 || 0.016);
    lastTs = ts;
    /* 自适应降级：帧耗时 EMA 持续 >26ms 就降一档（最多两档），不回升防抖动 */
    if (rawMs > 0 && rawMs < 120 && state.screen === 'playing') {
      quality.ema = quality.ema * 0.95 + rawMs * 0.05;
      if (++quality.frames > 150 && quality.ema > 26 && quality.tier < 2) {
        quality.tier++; quality.frames = 0; quality.ema = 16.7;
        resize();
      }
    }
    if (state.screen === 'menu' || state.screen === 'over') {
      state.time += dt;
      if (state.screen === 'menu') menuAmbient(dt);
      updateAmbient(dt);
      if (state.regionFade > 0) state.regionFade = Math.max(0, state.regionFade - dt);
    } else {
      update(dt);
    }
    render(dt);
    if (state.screen === 'playing' && player && Math.floor(state.time * 8) !== Math.floor((state.time - dt) * 8)) updateHUD();
  }

  /* 看门狗：画面连续 1.2 秒没更新（rAF 被 WebView 暂停/吞掉）就重启循环。
     loopGen 让旧循环链自动作废，不会双开。页面在后台时 rAF 本来就停，不误报。 */
  setInterval(function () {
    if (document.hidden || !lastFrameAt) return;
    if (performance.now() - lastFrameAt > 1200) {
      loopGen++; lastTs = 0; lastFrameAt = performance.now();
      requestAnimationFrame(loop);
    }
  }, 500);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { lastFrameAt = performance.now(); scheduleResize(); }
  });

  resize();
  showMenu();
  updateMuteIcon();
  requestAnimationFrame(loop);
})();
