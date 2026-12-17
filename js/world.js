/* ==========================================================================
   《甲虫冒险》长卷背景 · 重制版
   两卷四幕：
     moonwood  月下墨林   · 第一关 上幕
     emberfall 熔炉遗境   · 第一关 下幕
     rainfall  雨夜残城   · 第二关 上幕
     throne    烬月王座   · 第二关 下幕
   ========================================================================== */
(function () {
  'use strict';
  var STG = (window.STG = window.STG || {});
  var W = (STG.world = STG.world || {});
  var TAU = Math.PI * 2;
  var activeKey = 'moonwood';

  function hash(n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rgba(hex, a) {
    if (!hex || hex.charAt(0) !== '#') return hex;
    var h = hex.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (isNaN(n)) return hex;
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function mix(a, b, t) {
    var ha = a.charAt(0) === '#' ? a : '#000000', hb = b.charAt(0) === '#' ? b : '#000000';
    if (ha.length === 4) ha = '#' + ha[1] + ha[1] + ha[2] + ha[2] + ha[3] + ha[3];
    if (hb.length === 4) hb = '#' + hb[1] + hb[1] + hb[2] + hb[2] + hb[3] + hb[3];
    var na = parseInt(ha.slice(1), 16), nb = parseInt(hb.slice(1), 16);
    var r = Math.round(lerp((na >> 16) & 255, (nb >> 16) & 255, t));
    var g = Math.round(lerp((na >> 8) & 255, (nb >> 8) & 255, t));
    var bl = Math.round(lerp(na & 255, nb & 255, t));
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }
  function sky(ctx, Wd, H, stops) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, Wd, H);
  }
  function glow(ctx, x, y, r, hex, a) {
    if (r <= 0 || a <= 0) return;
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(hex, a));
    g.addColorStop(0.42, rgba(hex, a * 0.48));
    g.addColorStop(1, rgba(hex, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  function soft(ctx, x, y, rx, ry, hex, a) {
    if (rx <= 0 || ry <= 0 || a <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    var g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, rgba(hex, a));
    g.addColorStop(0.55, rgba(hex, a * 0.5));
    g.addColorStop(1, rgba(hex, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  function stars(ctx, Wd, H, n, seed, t, color, alpha, yMax) {
    ctx.save();
    for (var i = 0; i < n; i++) {
      var x = hash(seed + i * 3.17) * Wd;
      var y = hash(seed + i * 7.73) * (yMax || H * 0.62);
      var s = 0.6 + hash(seed + i * 2.31) * 1.5;
      var tw = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.4 + hash(seed + i * 1.7) * 1.1) + i * 0.7));
      ctx.globalAlpha = tw * (alpha == null ? 0.7 : alpha);
      ctx.fillStyle = i % 9 === 0 ? '#ffe7b8' : (color || '#d7f5ff');
      if (s > 1.7) {
        ctx.fillRect(x - s * 1.6, y - 0.5, s * 3.2, 1);
        ctx.fillRect(x - 0.5, y - s * 1.6, 1, s * 3.2);
      } else {
        ctx.fillRect(x, y, s, s);
      }
    }
    ctx.restore();
  }
  function tile(Wd, camX, z, factor, gap, offset, fn) {
    var sh = camX * z * factor + (offset || 0);
    var base = Math.floor(sh / gap);
    for (var k = base - 1; ; k++) {
      var sx = k * gap - sh;
      if (sx > Wd + gap) break;
      fn(sx, k);
    }
  }
  function ridge(ctx, Wd, H, baseY, amp, seed, camX, z, factor, cTop, cBot, step) {
    var sh = camX * z * factor;
    var base = Math.floor(sh / step);
    ctx.save();
    var g = ctx.createLinearGradient(0, baseY - amp, 0, H);
    g.addColorStop(0, cTop);
    g.addColorStop(0.55, cTop);
    g.addColorStop(1, cBot);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-30, H);
    var first = true;
    for (var k = base - 2; ; k++) {
      var sx = k * step - sh;
      if (sx > Wd + step) break;
      var p1 = hash(seed + k * 1.61);
      var p2 = hash(seed + k * 4.13 + 7);
      var p3 = hash(seed + k * 9.07 + 3);
      var y = baseY - amp * (0.2 + p1 * 0.48 + p2 * 0.22 + p3 * 0.10);
      // 二次成峰，山脊更圆润
      if (first) { ctx.lineTo(sx, y); first = false; }
      else {
        var mx = sx - step * 0.5;
        var pm = baseY - amp * (0.2 + hash(seed + k * 2.27 - 4) * 0.4 + p2 * 0.2);
        ctx.quadraticCurveTo(mx, Math.min(y, pm) - amp * 0.06, sx, y);
      }
    }
    ctx.lineTo(Wd + 40, H);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  function fog(ctx, Wd, y, h, hex, a, t, speed, seed) {
    for (var i = 0; i < 3; i++) {
      var sp = (speed || 6) * (0.6 + i * 0.22);
      var x = ((t * sp + i * Wd * 0.37 + hash((seed || 1) + i * 2.7) * Wd * 0.25) % (Wd * 1.35)) - Wd * 0.18;
      soft(ctx, x, y + Math.sin(t * 0.25 + i + (seed || 0)) * h * 0.12, Wd * 0.42, h, hex, a * (0.7 + i * 0.12));
    }
  }
  function cloudBank(ctx, Wd, t, topY, hex, alpha, count, seed, speed, spread) {
    for (var i = 0; i < count; i++) {
      var w = Wd * (0.2 + hash(seed + i * 3.1) * 0.34);
      var x = ((t * (speed || 4) * (0.5 + hash(seed + i) * 0.9) + hash(seed + i * 4.7) * Wd * 1.3) % (Wd * 1.5)) - Wd * 0.25;
      var y = topY + hash(seed + i * 2.3) * spread;
      soft(ctx, x, y, w, w * 0.32, hex, alpha * (0.65 + hash(seed + i * 9.1) * 0.5));
      soft(ctx, x + w * 0.42, y + w * 0.05, w * 0.55, w * 0.22, hex, alpha * 0.45);
    }
  }
  function leafShape(ctx, len, wid, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.42, -wid * 1.5, len, 0);
    ctx.quadraticCurveTo(len * 0.42, wid * 1.5, 0, 0);
    ctx.closePath();
    ctx.fill();
  }
  function bamboo(ctx, x, baseY, height, width, color, highlight, leafColor, leafCount, t, seed) {
    var sway = Math.sin(t * 1.15 + seed * 5.3) * height * 0.017;
    var topX = x + sway;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, width);
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + sway * 0.35, baseY - height * 0.5, topX, baseY - height);
    ctx.stroke();
    if (highlight) {
      ctx.strokeStyle = highlight;
      ctx.lineWidth = Math.max(0.8, width * 0.26);
      ctx.beginPath();
      ctx.moveTo(x + width * 0.24, baseY);
      ctx.quadraticCurveTo(x + width * 0.24 + sway * 0.35, baseY - height * 0.5, topX + width * 0.24, baseY - height);
      ctx.stroke();
    }
    var nodes = Math.max(3, Math.floor(height / 74));
    for (var i = 1; i < nodes; i++) {
      var k = i / nodes;
      var nx = x + sway * k * k;
      var ny = baseY - height * k;
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1, width * 0.36);
      ctx.beginPath();
      ctx.moveTo(nx - width * 0.55, ny + 1.5);
      ctx.lineTo(nx + width * 0.55, ny - 1.5);
      ctx.stroke();
    }
    ctx.fillStyle = leafColor || color;
    for (var j = 0; j < leafCount; j++) {
      var kk = 0.38 + hash(seed + j * 3.17) * 0.62;
      var ly = baseY - height * kk;
      var lx = x + sway * kk * kk;
      var dir = hash(seed + j * 2.27 + 3) > 0.5 ? 1 : -1;
      var len = (26 + hash(seed + j * 1.93) * 44) * Math.min(1.1, Math.max(0.55, height / 560));
      var ang = dir * (0.42 + hash(seed + j * 4.1) * 0.55) - 0.16 + Math.sin(t * 1.5 + seed + j) * 0.05;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.45, -len * 0.16 - 2, len, 0);
      ctx.quadraticCurveTo(len * 0.45, len * 0.13 + 2, 0, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  function eave(ctx, x, y, w, h, color, rim) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.60, y);
    ctx.quadraticCurveTo(x - w * 0.34, y - h * 0.16, x - w * 0.26, y - h);
    ctx.lineTo(x + w * 0.26, y - h);
    ctx.quadraticCurveTo(x + w * 0.34, y - h * 0.16, x + w * 0.60, y);
    ctx.quadraticCurveTo(x + w * 0.34, y + h * 0.2, x + w * 0.14, y + h * 0.14);
    ctx.lineTo(x - w * 0.14, y + h * 0.14);
    ctx.quadraticCurveTo(x - w * 0.34, y + h * 0.2, x - w * 0.60, y);
    ctx.closePath();
    ctx.fill();
    if (rim) {
      ctx.strokeStyle = rim;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = Math.max(1, h * 0.035);
      ctx.beginPath();
      ctx.moveTo(x - w * 0.42, y - h * 0.52);
      ctx.quadraticCurveTo(x - w * 0.34, y - h * 0.98, x - w * 0.26, y - h);
      ctx.lineTo(x + w * 0.26, y - h);
      ctx.quadraticCurveTo(x + w * 0.34, y - h * 0.98, x + w * 0.42, y - h * 0.52);
      ctx.stroke();
    }
    ctx.restore();
  }
  function pagoda(ctx, x, baseY, w, color, winColor, rim, t, seed) {
    ctx.save();
    var tiers = 4;
    var y = baseY;
    for (var i = 0; i < tiers; i++) {
      var k = i / (tiers - 1);
      var tw = w * (1 - k * 0.56);
      var bh = w * 0.27 * (1 - k * 0.14);
      ctx.fillStyle = color;
      ctx.fillRect(x - tw * 0.33, y - bh, tw * 0.66, bh);
      var wn = Math.max(2, Math.round(tw / (38 * Math.max(0.5, w / 100))));
      for (var j = 0; j < wn; j++) {
        var wx = x - tw * 0.25 + (j / Math.max(1, wn - 1)) * tw * 0.5;
        var lit = hash(seed + i * 7.1 + j * 2.3) > 0.4;
        ctx.fillStyle = lit ? rgba(winColor, 0.78) : 'rgba(0,0,0,.25)';
        var ww = Math.max(1.6, w * 0.024);
        ctx.fillRect(wx - ww * 0.5, y - bh * 0.74, ww, Math.max(2, bh * 0.3));
      }
      eave(ctx, x, y - bh, tw * 0.95, w * 0.19, color, rim);
      y -= bh + w * 0.132;
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, w * 0.02);
    ctx.beginPath();
    ctx.moveTo(x, y + 2);
    ctx.lineTo(x, y - w * 0.46);
    ctx.stroke();
    for (var s = 0; s < 3; s++) {
      var sw = w * 0.06 * (1 - s * 0.22);
      ctx.beginPath();
      ctx.moveTo(x - sw, y - w * (0.13 + s * 0.11));
      ctx.lineTo(x + sw, y - w * (0.13 + s * 0.11));
      ctx.stroke();
    }
    ctx.restore();
  }
  function lantern(ctx, x, y, r, color, t, seed) {
    var sway = Math.sin(t * 1.4 + seed * 3.1) * r * 0.22;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway * 0.012);
    glow(ctx, 0, 0, r * 4.4, color, 0.26);
    ctx.strokeStyle = 'rgba(8,10,14,.7)';
    ctx.lineWidth = Math.max(1, r * 0.12);
    ctx.beginPath();
    ctx.moveTo(0, -r * 2.5);
    ctx.lineTo(0, -r * 1.05);
    ctx.stroke();
    ctx.fillStyle = 'rgba(24,16,12,.92)';
    ctx.fillRect(-r * 0.52, -r * 1.18, r * 1.04, r * 0.26);
    var g = ctx.createRadialGradient(-r * 0.22, -r * 0.25, r * 0.06, 0, 0, r * 1.1);
    g.addColorStop(0, '#fff7df');
    g.addColorStop(0.36, color);
    g.addColorStop(1, rgba(color, 0.32));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.76, r * 1.0, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(70,32,18,.35)';
    ctx.lineWidth = Math.max(0.6, r * 0.07);
    for (var i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(i * r * 0.26, 0, r * 0.3, r * 1.0, 0, 0, TAU);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(24,16,12,.92)';
    ctx.fillRect(-r * 0.36, r * 0.98, r * 0.72, r * 0.2);
    ctx.strokeStyle = rgba(color, 0.7);
    ctx.lineWidth = Math.max(1, r * 0.1);
    ctx.beginPath();
    ctx.moveTo(0, r * 1.18);
    ctx.lineTo(0, r * 2.0);
    ctx.stroke();
    ctx.restore();
  }
  function gate(ctx, x, baseY, w, color, rim, lanternColor, t, seed) {
    var h = w * 0.82;
    var pw = w * 0.085;
    ctx.save();
    ctx.fillStyle = color;
    ctx.fillRect(x - w * 0.56, baseY - w * 0.05, w * 1.12, w * 0.05);
    ctx.fillRect(x - w * 0.47, baseY - w * 0.095, w * 0.94, w * 0.05);
    ctx.fillRect(x - w * 0.38 - pw * 0.5, baseY - h, pw, h);
    ctx.fillRect(x + w * 0.38 - pw * 0.5, baseY - h, pw, h);
    ctx.fillRect(x - w * 0.38 - pw * 0.95, baseY - pw * 1.15, pw * 1.9, pw * 1.15);
    ctx.fillRect(x + w * 0.38 - pw * 0.95, baseY - pw * 1.15, pw * 1.9, pw * 1.15);
    // 主梁：两端上挑
    ctx.beginPath();
    ctx.moveTo(x - w * 0.64, baseY - h * 1.0);
    ctx.quadraticCurveTo(x - w * 0.5, baseY - h * 0.9, x - w * 0.42, baseY - h * 0.93);
    ctx.lineTo(x + w * 0.42, baseY - h * 0.93);
    ctx.quadraticCurveTo(x + w * 0.5, baseY - h * 0.9, x + w * 0.64, baseY - h * 1.0);
    ctx.quadraticCurveTo(x + w * 0.5, baseY - h * 1.0, x + w * 0.42, baseY - h * 1.05);
    ctx.lineTo(x - w * 0.42, baseY - h * 1.05);
    ctx.quadraticCurveTo(x - w * 0.5, baseY - h * 1.0, x - w * 0.64, baseY - h * 1.0);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x - w * 0.47, baseY - h * 0.81, w * 0.94, w * 0.05);
    if (rim) {
      ctx.strokeStyle = rim;
      ctx.globalAlpha = 0.36;
      ctx.lineWidth = Math.max(1, w * 0.008);
      ctx.beginPath();
      ctx.moveTo(x - w * 0.62, baseY - h * 1.0);
      ctx.quadraticCurveTo(x - w * 0.5, baseY - h * 0.92, x - w * 0.42, baseY - h * 1.05);
      ctx.lineTo(x + w * 0.42, baseY - h * 1.05);
      ctx.quadraticCurveTo(x + w * 0.5, baseY - h * 0.92, x + w * 0.62, baseY - h * 1.0);
      ctx.stroke();
    }
    // 匾额
    ctx.fillStyle = color;
    ctx.fillRect(x - w * 0.09, baseY - h * 0.75, w * 0.18, w * 0.11);
    ctx.strokeStyle = rgba(rim || '#ffd978', 0.5);
    ctx.lineWidth = Math.max(1, w * 0.007);
    ctx.strokeRect(x - w * 0.09, baseY - h * 0.75, w * 0.18, w * 0.11);
    if (lanternColor) {
      lantern(ctx, x - w * 0.25, baseY - h * 0.67 + Math.sin(t * 1.2 + seed) * 2, w * 0.052, lanternColor, t, seed);
      lantern(ctx, x + w * 0.25, baseY - h * 0.67 + Math.sin(t * 1.2 + seed + 1.4) * 2, w * 0.052, lanternColor, t, seed + 1);
    }
    ctx.restore();
  }
  function chain(ctx, x, y0, y1, w, color, rim, phase) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, w * 0.24);
    var step = w * 1.15;
    var n = Math.ceil((y1 - y0) / step);
    for (var i = 0; i < n; i++) {
      var y = y0 + i * step + step * 0.42;
      var off = Math.sin((phase || 0) + i * 0.25) * w * 0.12;
      ctx.beginPath();
      if (i % 2 === 0) ctx.ellipse(x + off, y, w * 0.32, step * 0.46, 0, 0, TAU);
      else ctx.ellipse(x + off, y, w * 0.2, step * 0.46, 0, 0, TAU);
      ctx.stroke();
    }
    if (rim) {
      ctx.strokeStyle = rim;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = Math.max(0.8, w * 0.07);
      for (var j = 0; j < n; j += 3) {
        var yy = y0 + j * step + step * 0.42;
        ctx.beginPath();
        ctx.arc(x, yy, w * 0.28, -1.2, 0.1);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  function gearSil(ctx, x, y, r, color, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.fillStyle = color;
    var teeth = 12;
    ctx.beginPath();
    for (var i = 0; i < teeth * 2; i++) {
      var a = (i / (teeth * 2)) * TAU;
      var rr = i % 2 === 0 ? r : r * 0.82;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.42)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.36, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  function rainLayer(ctx, Wd, H, t, count, len, alpha, color, speed, seed, wind) {
    ctx.save();
    ctx.strokeStyle = rgba(color, alpha);
    ctx.lineWidth = Math.max(0.7, len * 0.032);
    ctx.lineCap = 'round';
    for (var i = 0; i < count; i++) {
      var sp = speed * (0.72 + hash(seed + i * 1.93) * 0.56);
      var total = H + len * 3;
      var y = ((t * sp + hash(seed + i * 7.31) * 1.5 * H) % total) - len * 1.5;
      var x = hash(seed + i * 3.17) * (Wd + len) + y * (wind || 0.16) - len;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - len * (wind || 0.16), y + len);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ======================================================================
     场景一：月下墨林（moonwood）
     ====================================================================== */
  function drawMoonwood(ctx, Wd, H, gY, camX, z, t) {
    var u = H / 1000;
    sky(ctx, Wd, H, [[0, '#02070c'], [0.32, '#05141a'], [0.6, '#0a282b'], [0.79, '#17433d'], [1, '#05110f']]);
    soft(ctx, Wd * 0.52, gY * 0.93, Wd * 0.68, H * 0.27, '#2a7a67', 0.32);
    stars(ctx, Wd, H, 66, 2.7, t, '#c9f7e8', 0.55, gY * 0.72);
    cloudBank(ctx, Wd, t, H * 0.13, '#0a2328', 0.34, 4, 3.1, 4, H * 0.14);
    // 月
    var mx = Wd * 0.765, my = H * 0.232;
    var mr = Math.min(H * 0.108, Wd * 0.082);
    glow(ctx, mx, my, mr * 6.2, '#82f7dd', 0.18);
    soft(ctx, mx, my, mr * 2.6, mr * 2.6, '#8df3da', 0.15);
    var mg = ctx.createRadialGradient(mx - mr * 0.3, my - mr * 0.34, mr * 0.08, mx, my, mr);
    mg.addColorStop(0, '#fbfffa');
    mg.addColorStop(0.5, '#def8ea');
    mg.addColorStop(0.84, '#a9dfcd');
    mg.addColorStop(1, '#69b5a1');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, TAU);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, TAU);
    ctx.clip();
    soft(ctx, mx - mr * 0.3, my - mr * 0.18, mr * 0.36, mr * 0.26, '#5a9d8e', 0.26);
    soft(ctx, mx + mr * 0.34, my + mr * 0.14, mr * 0.3, mr * 0.2, '#4e8f84', 0.22);
    soft(ctx, mx - mr * 0.02, my + mr * 0.44, mr * 0.32, mr * 0.16, '#6db3a3', 0.22);
    ctx.restore();
    // 月前薄云
    soft(ctx, mx + Wd * 0.07, my + mr * 0.55, Wd * 0.17, mr * 0.26, '#0a2428', 0.6);
    soft(ctx, mx - Wd * 0.2, my - mr * 0.45, Wd * 0.2, mr * 0.2, '#0a2024', 0.5);
    // 远山
    ridge(ctx, Wd, H, gY * 0.80, H * 0.25, 13, camX, z, 0.028, '#1a4643', '#0a2224', 150 * u);
    fog(ctx, Wd, gY * 0.72, H * 0.08, '#8fe8d4', 0.10, t, 4, 1);
    ridge(ctx, Wd, H, gY * 0.90, H * 0.18, 27, camX, z, 0.055, '#113b37', '#061819', 104 * u);
    // 地平线寺塔
    tile(Wd, camX, z, 0.13, 1700 * u, 340 * u, function (sx, k) {
      pagoda(ctx, sx, gY * 0.985, 112 * u, '#0b2528', '#ffd27a', '#3d8d84', t, k * 5.1);
      pagoda(ctx, sx + 540 * u, gY * 0.985, 74 * u, '#0a2124', '#ffd27a', '#31766f', t, k * 3.7 + 4);
      pagoda(ctx, sx - 500 * u, gY * 0.985, 56 * u, '#0a1e21', '#ffd27a', '#2f7069', t, k * 2.1 + 9);
    });
    fog(ctx, Wd, gY * 0.83, H * 0.06, '#a8f3e2', 0.12, t, 6, 2);
    // 远处竹影
    var gapA = 56 * u;
    tile(Wd, camX, z, 0.2, gapA, 0, function (sx, k) {
      var r = hash(k * 2.17 + 11);
      bamboo(ctx, sx, gY + 8 * u, (180 + hash(k * 1.31 + 5) * 290) * u, (2.4 + r * 2.2) * u, '#0a2326', '#123c38', '#0d2d2c', 4, t, k * 1.7);
    });
    fog(ctx, Wd, gY * 0.89, H * 0.045, '#8fe8d4', 0.09, t, 8, 4);
    // 山门
    tile(Wd, camX, z, 0.36, 1700 * u, 520 * u, function (sx, k) {
      var base = gY + 16 * u;
      ctx.fillStyle = '#0a2223';
      ctx.fillRect(sx - 230 * u, base - 14 * u, 460 * u, 32 * u);
      ctx.fillStyle = '#0d2a2b';
      ctx.fillRect(sx - 260 * u, base + 2 * u, 520 * u, 20 * u);
      gate(ctx, sx, base - 8 * u, 240 * u, '#0e2a2c', '#5eb69d', '#ffb65c', t, k * 3.1);
      pagoda(ctx, sx + 360 * u, base - 4 * u, 66 * u, '#0a2023', '#ffd27a', '#3e8a80', t, k * 5.7 + 2);
      pagoda(ctx, sx - 350 * u, base - 4 * u, 54 * u, '#0a1f22', '#ffd27a', '#3a8178', t, k * 4.2 + 7);
    });
    // 中景灯笼线
    tile(Wd, camX, z, 0.43, 1500 * u, 120 * u, function (sx, k) {
      var y0 = gY - H * 0.31 + Math.sin(k * 1.3) * H * 0.025;
      var len = 560 * u, sag = 68 * u;
      ctx.save();
      ctx.strokeStyle = 'rgba(200,190,150,.22)';
      ctx.lineWidth = Math.max(1, 1.4 * u);
      ctx.beginPath();
      ctx.moveTo(sx, y0);
      ctx.quadraticCurveTo(sx + len * 0.5, y0 + sag, sx + len, y0 + len * 0.02);
      ctx.stroke();
      for (var j = 0; j < 5; j++) {
        var p = (j + 0.5) / 5;
        var lx = sx + len * p;
        var ly = y0 + sag * 4 * p * (1 - p) + len * 0.02 * p * p;
        lantern(ctx, lx, ly + 20 * u, (9 + hash(k + j) * 3) * u, '#ffb45c', t, k * 3 + j + 2);
      }
      ctx.restore();
    });
    // 近中景竹丛
    tile(Wd, camX, z, 0.53, 132 * u, 50 * u, function (sx, k) {
      if (hash(k * 2.9 + 3) < 0.26) return;
      bamboo(ctx, sx, gY + 16 * u, (360 + hash(k * 1.7 + 8) * 340) * u, (7 + hash(k * 3.3 + 2) * 6) * u, '#05191a', '#0f332e', '#072120', 7, t, k * 2.3);
    });
    // 近地雾
    fog(ctx, Wd, gY + 2 * u, H * 0.07, '#9fe8d6', 0.12, t, 7, 3);
    // 顶部垂枝
    tile(Wd, camX, z, 1.1, 760 * u, 260 * u, function (sx, k) {
      var len = H * (0.12 + hash(k * 1.9 + 2) * 0.09);
      ctx.save();
      ctx.strokeStyle = 'rgba(2,10,10,.94)';
      ctx.lineWidth = Math.max(2, 5 * u);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, -10);
      ctx.quadraticCurveTo(sx + 60 * u, len * 0.5, sx + 130 * u, len);
      ctx.stroke();
      for (var j = 0; j < 9; j++) {
        var p = 0.28 + hash(k * 3.1 + j * 1.9) * 0.72;
        var lx = sx + p * 130 * u;
        var ly = p * len;
        for (var side = 0; side < 2; side++) {
          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate(side ? 1.6 - (0.5 + hash(k + j * 4.3) * 0.7) : (0.5 + hash(k + j * 4.3) * 0.7));
          leafShape(ctx, (32 + hash(k + j + side * 5) * 22) * u, 10 * u, side ? '#041413' : '#03100f');
          ctx.restore();
        }
      }
      ctx.restore();
    });
    // 流萤
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 22; i++) {
      var fx = hash(i * 3.7 + 2) * Wd + Math.sin(t * 0.45 + i * 1.3) * Wd * 0.05;
      var fy = H * (0.46 + hash(i * 1.7 + 9) * 0.30) + Math.cos(t * 0.55 + i * 0.7) * H * 0.025;
      var pulse = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.9 + i));
      var col = i % 3 === 0 ? '#ffd88e' : '#8dffd9';
      ctx.fillStyle = rgba(col, 0.14 * pulse);
      ctx.beginPath();
      ctx.arc(fx, fy, 5.5 * u, 0, TAU);
      ctx.fill();
      ctx.fillStyle = rgba(col, 0.85 * pulse);
      ctx.beginPath();
      ctx.arc(fx, fy, 1.6 * u, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    // 飘叶
    for (var l = 0; l < 18; l++) {
      var lt = (t * (0.16 + hash(l * 1.9) * 0.16) + hash(l * 3.1 + 5)) % 1;
      var lx2 = (hash(l * 2.7 + 9) * Wd + Math.sin(t * 0.7 + l * 2.1) * Wd * 0.06 + lt * Wd * 0.1) % Wd;
      var ly2 = H * 0.18 + lt * H * 0.56;
      ctx.save();
      ctx.translate(lx2, ly2);
      ctx.rotate(hash(l * 4.3) * TAU + t * (0.8 + hash(l) * 0.7));
      ctx.globalAlpha = 0.55;
      leafShape(ctx, (8 + hash(l) * 8) * u, (4 + hash(l * 2.1) * 3) * u, l % 3 === 0 ? '#e8cf8e' : '#7fd4b3');
      ctx.restore();
    }
  }

  /* ======================================================================
     场景二：熔炉遗境（emberfall）
     ====================================================================== */
  function foundryHall(ctx, x, baseY, w, k, t, u) {
    var bodyH = w * 0.40;
    var yTop = baseY - bodyH;
    ctx.save();
    // 烟囱（在后）
    var chX = x - w * 0.42, chW = w * 0.085, chTop = baseY - w * 0.86;
    ctx.fillStyle = '#1a0c09';
    ctx.beginPath();
    ctx.moveTo(chX - chW * 0.75, baseY);
    ctx.lineTo(chX - chW * 0.45, chTop);
    ctx.lineTo(chX + chW * 0.45, chTop);
    ctx.lineTo(chX + chW * 0.75, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,150,80,.16)';
    ctx.lineWidth = Math.max(1, 2 * u);
    for (var b = 1; b <= 3; b++) {
      var by = baseY - (baseY - chTop) * (b / 4);
      ctx.beginPath();
      ctx.moveTo(chX - chW * (0.72 - b * 0.07), by);
      ctx.lineTo(chX + chW * (0.72 - b * 0.07), by);
      ctx.stroke();
    }
    soft(ctx, chX + Math.sin(t * 0.35 + k) * w * 0.02, chTop - w * 0.05, w * 0.13, w * 0.065, '#5a2416', 0.38);
    soft(ctx, chX + w * 0.08 + Math.sin(t * 0.25 + k * 2) * w * 0.03, chTop - w * 0.2, w * 0.2, w * 0.1, '#33140d', 0.3);
    // 主殿墙体
    var bg = ctx.createLinearGradient(0, yTop, 0, baseY);
    bg.addColorStop(0, '#2b140d');
    bg.addColorStop(0.55, '#180b08');
    bg.addColorStop(1, '#0a0403');
    ctx.fillStyle = bg;
    ctx.fillRect(x - w * 0.46, yTop, w * 0.92, bodyH);
    // 廊柱
    for (var p = 0; p < 6; p++) {
      ctx.fillStyle = 'rgba(255,150,90,.12)';
      ctx.fillRect(x - w * 0.44 + p * w * 0.16, yTop + 4 * u, w * 0.014, bodyH - 8 * u);
    }
    // 炉门（拱形）
    var mx = x + w * 0.1, my = baseY - w * 0.02, mw = w * 0.19, mh = bodyH * 0.72;
    glow(ctx, mx, my - mh * 0.45, mw * 2.1, '#ff7a22', 0.24);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(mx - mw * 0.5, my);
    ctx.lineTo(mx - mw * 0.5, my - mh * 0.5);
    ctx.quadraticCurveTo(mx - mw * 0.5, my - mh, mx, my - mh);
    ctx.quadraticCurveTo(mx + mw * 0.5, my - mh, mx + mw * 0.5, my - mh * 0.5);
    ctx.lineTo(mx + mw * 0.5, my);
    ctx.closePath();
    var fg = ctx.createLinearGradient(0, my - mh, 0, my);
    fg.addColorStop(0, '#ffe2a0');
    fg.addColorStop(0.35, '#ffab45');
    fg.addColorStop(0.74, '#d14a16');
    fg.addColorStop(1, '#6b1e08');
    ctx.fillStyle = fg;
    ctx.fill();
    ctx.clip();
    // 炉火纹理
    soft(ctx, mx, my - mh * 0.18, mw * 0.42, mh * 0.36, '#fff3c4', 0.55);
    soft(ctx, mx - mw * 0.22, my - mh * 0.4, mw * 0.3, mh * 0.22, '#ffd27a', 0.38);
    // 铁栅
    ctx.strokeStyle = 'rgba(20,8,5,.82)';
    ctx.lineWidth = Math.max(1.6, w * 0.011);
    for (var gx = 1; gx <= 4; gx++) {
      ctx.beginPath();
      ctx.moveTo(mx - mw * 0.5 + gx * mw * 0.2, my);
      ctx.lineTo(mx - mw * 0.5 + gx * mw * 0.2, my - mh);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(mx - mw * 0.5, my - mh * 0.36);
    ctx.lineTo(mx + mw * 0.5, my - mh * 0.36);
    ctx.stroke();
    ctx.restore();
    // 炉门拱框
    ctx.strokeStyle = '#3a190e';
    ctx.lineWidth = Math.max(2, w * 0.018);
    ctx.beginPath();
    ctx.moveTo(mx - mw * 0.5, my);
    ctx.lineTo(mx - mw * 0.5, my - mh * 0.5);
    ctx.quadraticCurveTo(mx - mw * 0.5, my - mh, mx, my - mh);
    ctx.quadraticCurveTo(mx + mw * 0.5, my - mh, mx + mw * 0.5, my - mh * 0.5);
    ctx.lineTo(mx + mw * 0.5, my);
    ctx.stroke();
    // 左侧高窗
    for (var i = 0; i < 4; i++) {
      var wx = x - w * 0.39 + i * w * 0.078;
      var wy = yTop + bodyH * 0.26;
      var lit = hash(k * 3.1 + i * 1.7) > 0.22;
      ctx.fillStyle = lit ? 'rgba(255,178,88,.62)' : 'rgba(14,7,5,.8)';
      ctx.fillRect(wx, wy, w * 0.042, bodyH * 0.18);
      ctx.fillStyle = 'rgba(20,8,5,.65)';
      ctx.fillRect(wx + w * 0.019, wy, Math.max(1, w * 0.004), bodyH * 0.18);
    }
    // 齿轮与管道
    gearSil(ctx, x - w * 0.31, yTop + w * 0.055, w * 0.085, '#1a0b08', t * 0.08 + k);
    ctx.strokeStyle = '#2b130c';
    ctx.lineWidth = Math.max(2, 7 * u);
    ctx.beginPath();
    ctx.moveTo(x - w * 0.36, yTop + bodyH * 0.22);
    ctx.lineTo(x - w * 0.55, yTop + bodyH * 0.04);
    ctx.lineTo(x - w * 0.64, yTop + bodyH * 0.04);
    ctx.stroke();
    // 屋顶
    eave(ctx, x, yTop + 4 * u, w * 0.98, w * 0.155, '#190b08', '#8a4224');
    ctx.fillStyle = '#22100b';
    ctx.fillRect(x - w * 0.3, yTop - w * 0.145, w * 0.6, w * 0.035);
    // 脊兽 / 小尖顶
    ctx.fillStyle = '#1a0b08';
    ctx.beginPath();
    ctx.moveTo(x - w * 0.02, yTop - w * 0.15);
    ctx.lineTo(x, yTop - w * 0.23);
    ctx.lineTo(x + w * 0.02, yTop - w * 0.15);
    ctx.closePath();
    ctx.fill();
    // 檐下灯火
    lantern(ctx, x - w * 0.35, yTop + w * 0.055, w * 0.026, '#ffbf66', t, k * 2 + 1);
    lantern(ctx, x + w * 0.37, yTop + w * 0.055, w * 0.026, '#ffbf66', t, k * 2 + 2);
    // 吊链与铁斗
    chain(ctx, x + w * 0.4, -10, yTop + w * 0.005, 10 * u, '#1a0c09', '#5a2a1a', k);
    ctx.fillStyle = '#180b08';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.36, yTop + w * 0.035);
    ctx.lineTo(x + w * 0.44, yTop + w * 0.035);
    ctx.lineTo(x + w * 0.415, yTop + w * 0.14);
    ctx.lineTo(x + w * 0.385, yTop + w * 0.14);
    ctx.closePath();
    ctx.fill();
    glow(ctx, x + w * 0.4, yTop + w * 0.16, 28 * u, '#ff9a3c', 0.36);
    ctx.restore();
  }
  function drawEmberfall(ctx, Wd, H, gY, camX, z, t) {
    var u = H / 1000;
    sky(ctx, Wd, H, [[0, '#080403'], [0.28, '#1d0a07'], [0.55, '#461509'], [0.77, '#8a2f11'], [1, '#1a0705']]);
    glow(ctx, Wd * 0.7, H * 0.34, H * 0.5, '#ff8a2a', 0.18);
    soft(ctx, Wd * 0.5, gY * 0.94, Wd * 0.65, H * 0.18, '#e0621f', 0.12);
    cloudBank(ctx, Wd, t, H * 0.07, '#180906', 0.48, 5, 7.1, 3, H * 0.22);
    cloudBank(ctx, Wd, t, H * 0.2, '#5a1e0f', 0.16, 4, 2.3, 5, H * 0.12);
    // 熔炉之日与齿轮环
    var sx = Wd * 0.72, sy = H * 0.29, sr = Math.min(H * 0.105, Wd * 0.078);
    ctx.save();
    ctx.globalAlpha = 0.5;
    gearSil(ctx, sx, sy, sr * 1.72, '#1b0a07', t * 0.025);
    ctx.restore();
    glow(ctx, sx, sy, sr * 6.0, '#ff8a2a', 0.22);
    glow(ctx, sx, sy, sr * 2.6, '#ffd27a', 0.24);
    var sg = ctx.createRadialGradient(sx - sr * 0.22, sy - sr * 0.22, sr * 0.05, sx, sy, sr);
    sg.addColorStop(0, '#fff5d2');
    sg.addColorStop(0.32, '#ffbb55');
    sg.addColorStop(0.7, '#d45218');
    sg.addColorStop(1, '#5c1c0a');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, TAU);
    ctx.fill();
    // 日面暗纹
    ctx.save();
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, TAU);
    ctx.clip();
    soft(ctx, sx - sr * 0.1, sy + sr * 0.25, sr * 0.55, sr * 0.2, '#7a2410', 0.4);
    soft(ctx, sx + sr * 0.32, sy - sr * 0.2, sr * 0.36, sr * 0.14, '#8a2c12', 0.32);
    soft(ctx, sx - sr * 0.25, sy - sr * 0.35, sr * 0.25, sr * 0.12, '#ffe5a8', 0.4);
    ctx.restore();
    soft(ctx, sx + Wd * 0.015, sy - sr * 0.3, Wd * 0.2, sr * 0.32, '#3f140b', 0.45);
    soft(ctx, sx - Wd * 0.07, sy + sr * 0.35, Wd * 0.22, sr * 0.3, '#2a0c08', 0.45);
    // 远景工业天际线
    tile(Wd, camX, z, 0.07, 900 * u, 140 * u, function (tx, k) {
      var h1 = (150 + hash(k * 1.7 + 2) * 230) * u;
      var baseY = gY * 0.93;
      ctx.fillStyle = '#21100b';
      ctx.beginPath();
      ctx.moveTo(tx, baseY);
      ctx.lineTo(tx + 12 * hash(k + 3) * u, baseY - h1);
      ctx.lineTo(tx + (46 + hash(k + 5) * 26) * u, baseY - h1);
      ctx.lineTo(tx + (62 + hash(k) * 24) * u, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,160,70,' + (0.4 + hash(k * 3.1) * 0.4) + ')';
      ctx.fillRect(tx + 22 * u, baseY - h1 * 0.56, 8 * u, 12 * u);
      soft(ctx, tx + 30 * u, baseY - h1 - 22 * u, 46 * u, 25 * u, '#4a1a0e', 0.22);
      if (k % 2 === 0) {
        ctx.fillStyle = '#1b0d09';
        ctx.fillRect(tx + 120 * u, baseY - h1 * 0.62, 8 * u, h1 * 0.62);
        ctx.fillRect(tx + 80 * u, baseY - h1 * 0.66, 110 * u, 5 * u);
        ctx.fillRect(tx + 188 * u, baseY - h1 * 0.65, 2 * u, h1 * 0.25);
      }
    });
    fog(ctx, Wd, gY * 0.84, H * 0.08, '#ff8a3c', 0.1, t, 5, 2);
    // 中远层屋顶群
    tile(Wd, camX, z, 0.16, 780 * u, 300 * u, function (tx, k) {
      var hh = (100 + hash(k * 1.7) * 80) * u;
      var ww = (240 + hash(k * 2.3) * 90) * u;
      var top = gY * 0.955 - hh;
      ctx.fillStyle = '#1c0d09';
      ctx.fillRect(tx - ww * 0.4, top, ww * 0.8, hh + 20 * u);
      eave(ctx, tx, top + 3 * u, ww, 34 * u, '#1c0d09', '#6a301a');
      ctx.fillStyle = 'rgba(255,160,75,.4)';
      for (var j = 0; j < 3; j++) {
        if (hash(k * 5.1 + j * 2.3) > 0.35) ctx.fillRect(tx - ww * 0.27 + j * ww * 0.22, top + hh * 0.34, ww * 0.07, hh * 0.2);
      }
      // 小烟囱
      ctx.fillStyle = '#1c0d09';
      ctx.fillRect(tx + ww * 0.24, top - 32 * u, 12 * u, 40 * u);
      soft(ctx, tx + ww * 0.26, top - 42 * u, 34 * u, 20 * u, '#3a150c', 0.25);
    });
    // 中景熔炉殿
    tile(Wd, camX, z, 0.3, 1600 * u, 620 * u, function (tx, k) {
      foundryHall(ctx, tx, gY + 12 * u, 560 * u, k, t, u);
    });
    fog(ctx, Wd, gY * 0.9, H * 0.075, '#ffb066', 0.09, t, 6, 5);
    // 远处细高炉塔
    tile(Wd, camX, z, 0.42, 1500 * u, 40 * u, function (tx, k) {
      var hh = (270 + hash(k * 1.7) * 130) * u;
      var tw = 26 * u;
      ctx.save();
      ctx.fillStyle = '#190b08';
      ctx.beginPath();
      ctx.moveTo(tx - tw, gY + 6 * u);
      ctx.lineTo(tx - tw * 0.72, gY - hh * 0.72);
      ctx.lineTo(tx - tw * 0.42, gY - hh);
      ctx.lineTo(tx + tw * 0.42, gY - hh);
      ctx.lineTo(tx + tw * 0.72, gY - hh * 0.72);
      ctx.lineTo(tx + tw, gY + 6 * u);
      ctx.closePath();
      ctx.fill();
      for (var r = 0; r < 4; r++) {
        var yy = gY - hh * (0.28 + r * 0.17);
        ctx.strokeStyle = r % 2 ? 'rgba(255,150,80,.22)' : 'rgba(80,35,20,.55)';
        ctx.lineWidth = Math.max(1, 2 * u);
        ctx.beginPath();
        ctx.moveTo(tx - tw * 0.84, yy);
        ctx.lineTo(tx + tw * 0.84, yy);
        ctx.stroke();
      }
      glow(ctx, tx, gY - hh, 52 * u, '#ff8a2a', 0.22);
      ctx.fillStyle = '#ffc36e';
      ctx.beginPath();
      ctx.ellipse(tx, gY - hh + 4 * u, 11 * u, 5 * u, 0, 0, TAU);
      ctx.fill();
      soft(ctx, tx, gY - hh - 26 * u, 38 * u, 22 * u, '#4a1c0e', 0.22);
      ctx.restore();
    });
    // 近中景：铁栏与地灯
    tile(Wd, camX, z, 0.62, 250 * u, 90 * u, function (tx, k) {
      var hh = 54 * u;
      ctx.save();
      ctx.fillStyle = '#120807';
      ctx.fillRect(tx, gY - hh, 10 * u, hh);
      ctx.beginPath();
      ctx.moveTo(tx - 5 * u, gY - hh);
      ctx.lineTo(tx + 15 * u, gY - hh);
      ctx.lineTo(tx + 10 * u, gY - hh - 12 * u);
      ctx.lineTo(tx, gY - hh - 12 * u);
      ctx.closePath();
      ctx.fill();
      if (k % 2 === 0) {
        glow(ctx, tx + 5 * u, gY - hh - 20 * u, 30 * u, '#ffb45c', 0.26);
        ctx.fillStyle = '#ffc777';
        ctx.beginPath();
        ctx.arc(tx + 5 * u, gY - hh - 20 * u, 4 * u, 0, TAU);
        ctx.fill();
      }
      // 栏链
      ctx.strokeStyle = 'rgba(28,14,10,.85)';
      ctx.lineWidth = Math.max(1, 2 * u);
      ctx.beginPath();
      ctx.moveTo(tx + 5 * u, gY - hh + 16 * u);
      ctx.quadraticCurveTo(tx + 130 * u, gY - hh + 34 * u, tx + 250 * u, gY - hh + 16 * u);
      ctx.stroke();
      ctx.restore();
    });
    // 吊链
    tile(Wd, camX, z, 0.72, 950 * u, 240 * u, function (tx, k) {
      var len = H * (0.19 + hash(k * 2.1) * 0.19);
      chain(ctx, tx + 80 * u, -20, len, 15 * u, '#1a0c09', '#5a2a1a', t * 0.5 + k * 2);
      if (hash(k * 3.1) > 0.45) {
        glow(ctx, tx + 80 * u, len + 22 * u, 44 * u, '#ff9a3c', 0.22);
        ctx.fillStyle = '#ffbe6b';
        ctx.beginPath();
        ctx.arc(tx + 80 * u, len + 8 * u, 5 * u, 0, TAU);
        ctx.fill();
      }
    });
    fog(ctx, Wd, gY + 2 * u, H * 0.08, '#ffad6a', 0.1, t, 8, 4);
    // 火星
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 42; i++) {
      var et = (t * (0.1 + hash(i * 1.7) * 0.16) + hash(i * 3.3 + 8)) % 1;
      var ex = (hash(i * 2.9 + 4) * Wd + Math.sin(t * 0.5 + i * 1.3) * Wd * 0.05 + et * 30 * u) % Wd;
      if (ex < 0) ex += Wd;
      var ey = gY + 18 * u - et * H * 0.64;
      var ea = (1 - et) * 0.85;
      var col = i % 4 === 0 ? '#ffe2a0' : (i % 3 === 0 ? '#ff9a4a' : '#ffd06a');
      ctx.fillStyle = rgba(col, ea * 0.8);
      ctx.beginPath();
      ctx.arc(ex, ey, (1.2 + hash(i * 5.1) * 2.2) * u, 0, TAU);
      ctx.fill();
      if (i % 4 === 0) {
        ctx.fillStyle = rgba(col, ea * 0.16);
        ctx.beginPath();
        ctx.arc(ex, ey, 6 * u, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
    // 前景吊链与垂落火星
    tile(Wd, camX, z, 1.15, 1600 * u, 420 * u, function (tx, k) {
      ctx.save();
      chain(ctx, tx + 120 * u, -14, H * 0.2, 22 * u, '#0a0403', '#3a180e', t * 0.4 + k);
      soft(ctx, tx + 120 * u, H * 0.2 + 26 * u, 50 * u, 28 * u, '#ff8a3c', 0.12);
      ctx.restore();
    });
  }

  /* ======================================================================
     场景三：雨夜残城（rainfall）
     ====================================================================== */
  function cityHall(ctx, x, baseY, w, col, rim, winColor, t, seed, neon, u) {
    var bodyH = w * 0.3;
    var top = baseY - bodyH;
    ctx.save();
    var bg = ctx.createLinearGradient(0, top, 0, baseY);
    bg.addColorStop(0, '#16324b');
    bg.addColorStop(0.5, col);
    bg.addColorStop(1, '#02070d');
    ctx.fillStyle = bg;
    ctx.fillRect(x - w * 0.44, top, w * 0.88, bodyH);
    ctx.fillStyle = 'rgba(2,7,12,.45)';
    ctx.fillRect(x - w * 0.44, baseY - bodyH * 0.16, w * 0.88, bodyH * 0.16);
    // 梁柱
    ctx.fillStyle = 'rgba(140,200,240,.09)';
    for (var p = 0; p < 4; p++) {
      ctx.fillRect(x - w * 0.44 + p * w * 0.28, top + 3 * u, w * 0.04, bodyH - 6 * u);
    }
    ctx.fillStyle = 'rgba(160,215,250,.11)';
    ctx.fillRect(x - w * 0.45, top + bodyH * 0.08, w * 0.9, Math.max(1.4, 2.6 * u));
    ctx.fillRect(x - w * 0.45, top + bodyH * 0.62, w * 0.9, Math.max(1.2, 2.2 * u));
    // 窗
    for (var r = 0; r < 2; r++) {
      for (var c = 0; c < 4; c++) {
        var lit = hash(seed + r * 3.1 + c * 1.7) > 0.36;
        var wx = x - w * 0.34 + c * w * 0.17, wy = top + bodyH * (0.2 + r * 0.36);
        ctx.fillStyle = lit ? rgba(winColor, 0.56) : 'rgba(7,16,26,.62)';
        ctx.fillRect(wx, wy, w * 0.085, bodyH * 0.2);
        if (lit) soft(ctx, wx + w * 0.042, wy + bodyH * 0.1, w * 0.1, bodyH * 0.13, winColor, 0.12);
        ctx.fillStyle = 'rgba(4,10,16,.55)';
        ctx.fillRect(wx + w * 0.04, wy, Math.max(1, 1.6 * u), bodyH * 0.2);
        ctx.fillRect(wx, wy + bodyH * 0.09, w * 0.085, Math.max(1, 1.4 * u));
      }
    }
    // 主屋檐与二层阁楼
    eave(ctx, x, top + 4 * u, w * 1.08, w * 0.15, col, rim);
    var loftBot = top - w * 0.135;
    var lw = w * (0.44 + hash(seed * 0.7 + 3) * 0.12);
    var lh = w * 0.085;
    ctx.fillStyle = '#0b1b2c';
    ctx.fillRect(x - lw * 0.5, loftBot - lh, lw, lh);
    for (var c2 = 0; c2 < 2; c2++) {
      if (hash(seed * 2.3 + c2 * 4.1) > 0.3) {
        ctx.fillStyle = rgba(winColor, 0.5);
        ctx.fillRect(x - lw * 0.24 + c2 * lw * 0.32, loftBot - lh * 0.72, lw * 0.14, lh * 0.36);
      }
    }
    eave(ctx, x, loftBot - lh + 2 * u, lw * 1.24, w * 0.085, '#0a1a2b', rim);
    // 霓虹招牌
    if (neon) {
      var nx = x + w * 0.4, ny = top + bodyH * 0.2, nh = bodyH * 0.46, nw = w * 0.075;
      ctx.save();
      ctx.strokeStyle = rgba(neon, 0.82);
      ctx.lineWidth = Math.max(1.3, 2.2 * u);
      ctx.fillStyle = rgba(neon, 0.1);
      ctx.beginPath();
      ctx.rect(nx, ny, nw, nh);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = rgba(neon, 0.82);
      for (var l = 0; l < 3; l++) {
        ctx.fillRect(nx + nw * 0.3, ny + nh * (0.18 + l * 0.24), nw * 0.4, Math.max(1.4, 2.2 * u));
      }
      glow(ctx, nx + nw * 0.5, ny + nh * 0.5, nw * 3.4, neon, 0.13);
      ctx.restore();
    }
    lantern(ctx, x - w * 0.4, top + w * 0.09, w * 0.034, '#ffd27a', t, seed * 2 + 1);
    lantern(ctx, x + w * 0.34, top + w * 0.09, w * 0.034, '#ffd27a', t, seed * 2 + 2);
    lantern(ctx, x + w * 0.14, top + w * 0.075, w * 0.028, '#ffd27a', t, seed * 2 + 3);
    ctx.restore();
  }
  function drawRainfall(ctx, Wd, H, gY, camX, z, t) {
    var u = H / 1000;
    sky(ctx, Wd, H, [[0, '#02050e'], [0.34, '#061327'], [0.62, '#0d2139'], [0.82, '#1a3a53'], [1, '#070f1b']]);
    // 远处闪电
    var phase = t % 7.4;
    var fl = phase < 0.24 ? Math.sin((phase / 0.24) * Math.PI) : 0;
    if (fl > 0) {
      soft(ctx, Wd * 0.32, H * 0.2, Wd * 0.32, H * 0.2, '#badfff', 0.24 * fl);
      ctx.save();
      ctx.strokeStyle = rgba('#d8efff', 0.5 * fl);
      ctx.lineWidth = Math.max(1, 2 * u);
      ctx.beginPath();
      ctx.moveTo(Wd * 0.3, H * 0.06);
      var bx = Wd * 0.3, by = H * 0.06;
      for (var b = 0; b < 5; b++) {
        bx += (hash(b * 3.1 + 5) - 0.5) * Wd * 0.06;
        by += H * (0.05 + hash(b * 1.7) * 0.045);
        ctx.lineTo(bx, by);
      }
      ctx.stroke();
      ctx.restore();
    }
    // 被云遮住的月
    var mx = Wd * 0.76, my = H * 0.17;
    var mr = Math.min(H * 0.075, Wd * 0.055);
    glow(ctx, mx, my, mr * 5.2, '#cfe9ff', 0.12);
    var mg = ctx.createRadialGradient(mx - mr * 0.2, my - mr * 0.2, mr * 0.05, mx, my, mr);
    mg.addColorStop(0, 'rgba(236,248,255,.85)');
    mg.addColorStop(0.7, 'rgba(160,200,230,.5)');
    mg.addColorStop(1, 'rgba(90,130,160,.1)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, TAU);
    ctx.fill();
    cloudBank(ctx, Wd, t, H * 0.08, '#071524', 0.6, 5, 9.1, 5, H * 0.2);
    cloudBank(ctx, Wd, t, H * 0.18, '#0d2438', 0.34, 4, 4.3, 7, H * 0.08);
    soft(ctx, mx + Wd * 0.02, my + mr * 0.35, Wd * 0.22, mr * 0.95, '#0a1a2b', 0.8);
    // 远景塔群
    tile(Wd, camX, z, 0.08, 760 * u, 120 * u, function (tx, k) {
      var baseY = gY * 0.985;
      if (((k % 3) + 3) % 3 === 0) {
        var tw = 63 * u, th = (225 + hash(k) * 65) * u;
        ctx.fillStyle = '#061321';
        ctx.fillRect(tx - tw * 0.5, baseY - th, tw, th);
        // 钟楼尖顶
        ctx.beginPath();
        ctx.moveTo(tx - tw * 0.78, baseY - th);
        ctx.lineTo(tx, baseY - th - tw * 0.55);
        ctx.lineTo(tx + tw * 0.78, baseY - th);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(tx - tw * 0.3, baseY - th - tw * 0.95, tw * 0.6, tw * 0.4);
        ctx.beginPath();
        ctx.moveTo(tx - tw * 0.42, baseY - th - tw * 0.95);
        ctx.lineTo(tx, baseY - th - tw * 1.35);
        ctx.lineTo(tx + tw * 0.42, baseY - th - tw * 0.95);
        ctx.closePath();
        ctx.fill();
        // 钟面
        var cy = baseY - th * 0.8;
        glow(ctx, tx, cy, tw * 1.0, '#ffd978', 0.2);
        ctx.strokeStyle = 'rgba(255,230,170,.62)';
        ctx.lineWidth = Math.max(1, 2.2 * u);
        ctx.beginPath();
        ctx.arc(tx, cy, tw * 0.26, 0, TAU);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(tx, cy);
        ctx.lineTo(tx + Math.cos(t * 0.12) * tw * 0.19, cy + Math.sin(t * 0.12) * tw * 0.19);
        ctx.stroke();
      } else {
        pagoda(ctx, tx, baseY, (78 + hash(k + 2) * 32) * u, '#061321', '#ffd27a', '#24536e', t, k * 4.2);
      }
    });
    fog(ctx, Wd, gY * 0.84, H * 0.07, '#7fb5d8', 0.11, t, 5, 2);
    // 中远景屋顶群
    tile(Wd, camX, z, 0.2, 640 * u, 90 * u, function (tx, k) {
      var hh = (130 + hash(k * 1.9) * 90) * u;
      var ww = (250 + hash(k * 2.7) * 80) * u;
      var top = gY * 0.98 - hh;
      ctx.fillStyle = '#07131f';
      ctx.fillRect(tx - ww * 0.42, top, ww * 0.84, hh + 16 * u);
      eave(ctx, tx, top + 4 * u, ww, 42 * u, '#07131f', '#2d5f7a');
      for (var j = 0; j < 3; j++) {
        if (hash(k * 5.1 + j * 2.3) > 0.35) {
          ctx.fillStyle = 'rgba(255,215,140,.38)';
          ctx.fillRect(tx - ww * 0.28 + j * ww * 0.22, top + hh * 0.3, ww * 0.08, hh * 0.2);
        }
      }
    });
    fog(ctx, Wd, gY * 0.9, H * 0.06, '#95c5e2', 0.1, t, 7, 4);
    // 近中景街屋
    var neons = ['#5fd6ff', '#ff7bd5', '#ffd06a', '#64ffe0'];
    tile(Wd, camX, z, 0.36, 1080 * u, 300 * u, function (tx, k) {
      var ww = (430 + hash(k * 2.1) * 110) * u;
      cityHall(ctx, tx, gY + 14 * u, ww, '#05111c', '#2f6784', '#ffd27a', t, k * 3.7, hash(k * 1.3) > 0.28 ? neons[Math.abs(k) % neons.length] : null, u);
      cityHall(ctx, tx + 610 * u, gY + 12 * u, ww * 0.68, '#071522', '#2a5c78', '#ffe0a0', t, k * 4.9 + 3, hash(k * 2.7) > 0.55 ? neons[(Math.abs(k) + 2) % neons.length] : null, u);
    });
    fog(ctx, Wd, gY * 0.955, H * 0.06, '#8fbede', 0.12, t, 8, 7);
    // 空中灯笼线
    tile(Wd, camX, z, 0.46, 1100 * u, 60 * u, function (sx, k) {
      var y0 = gY - H * 0.34 + Math.sin(k * 1.4) * H * 0.03;
      var len = 600 * u, sag = 60 * u;
      ctx.save();
      ctx.strokeStyle = 'rgba(170,210,235,.25)';
      ctx.lineWidth = Math.max(1, 1.3 * u);
      ctx.beginPath();
      ctx.moveTo(sx, y0);
      ctx.quadraticCurveTo(sx + len * 0.5, y0 + sag, sx + len, y0 + len * 0.02);
      ctx.stroke();
      for (var j = 0; j < 6; j++) {
        var p = (j + 0.5) / 6;
        lantern(ctx, sx + len * p, y0 + sag * 4 * p * (1 - p) + len * 0.02 * p * p + 16 * u, (8 + hash(k + j) * 3) * u, '#ffcf7a', t, k * 2 + j);
      }
      ctx.restore();
    });
    // 雨层
    rainLayer(ctx, Wd, H, t, 52, 26 * u + 8, 0.10, '#b9dcff', 600 * u, 11, 0.16);
    rainLayer(ctx, Wd, H, t, 40, 44 * u + 12, 0.16, '#cfe6ff', 900 * u, 23, 0.17);
    rainLayer(ctx, Wd, H, t, 22, 72 * u + 20, 0.20, '#e2f1ff', 1250 * u, 37, 0.18);
    // 近景雨雾
    fog(ctx, Wd, gY - H * 0.02, H * 0.09, '#9ec8e4', 0.08, t, 9, 6);
    // 屋檐滴水形成的雾点
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 20; i++) {
      var sy = gY - H * (0.02 + hash(i * 2.3) * 0.08);
      var sxp = hash(i * 4.1 + 2) * Wd + Math.sin(t * 0.8 + i) * 8 * u;
      ctx.fillStyle = 'rgba(200,232,255,.14)';
      ctx.beginPath();
      ctx.ellipse(sxp, sy, 12 * u, 3 * u, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  /* ======================================================================
     场景四：烬月王座（throne）
     ====================================================================== */
  function blackCitadel(ctx, x, baseY, w, color, rimColor, t, seed) {
    ctx.save();
    var hs = [0.46, 0.84, 0.6, 1.18, 0.7, 1.0, 0.52, 0.9, 0.58];
    var n = hs.length, seg = w / n;
    for (var i = 0; i < n; i++) {
      var hh = w * 0.5 * hs[i];
      var bx = x - w * 0.5 + i * seg;
      ctx.fillStyle = color;
      ctx.fillRect(bx, baseY - hh, seg * 0.82, hh);
      ctx.beginPath();
      ctx.moveTo(bx - seg * 0.1, baseY - hh);
      ctx.lineTo(bx + seg * 0.41, baseY - hh - seg * (0.6 + hash(seed + i) * 0.65));
      ctx.lineTo(bx + seg * 0.92, baseY - hh);
      ctx.closePath();
      ctx.fill();
      if (hash(seed + i * 3.1) > 0.35) {
        ctx.fillStyle = rgba(rimColor, 0.55);
        ctx.fillRect(bx + seg * 0.28, baseY - hh * (0.32 + hash(seed + i * 2.1) * 0.32), Math.max(1.4, seg * 0.12), Math.max(2, hh * 0.055));
      }
      // 飞扶壁
      if (i > 0 && i < n - 1) {
        ctx.strokeStyle = rgba(rimColor, 0.13);
        ctx.lineWidth = Math.max(1, seg * 0.06);
        ctx.beginPath();
        ctx.moveTo(bx - seg * 0.1, baseY - hh * 0.6);
        ctx.quadraticCurveTo(bx - seg * 0.45, baseY - hh * 0.34, bx - seg * 0.9, baseY - hh * 0.42);
        ctx.stroke();
      }
    }
    // 王城主塔
    ctx.fillStyle = color;
    ctx.fillRect(x - w * 0.055, baseY - w * 0.98, w * 0.11, w * 0.98);
    ctx.beginPath();
    ctx.moveTo(x - w * 0.09, baseY - w * 0.98);
    ctx.quadraticCurveTo(x - w * 0.07, baseY - w * 1.22, x, baseY - w * 1.4);
    ctx.quadraticCurveTo(x + w * 0.07, baseY - w * 1.22, x + w * 0.09, baseY - w * 0.98);
    ctx.closePath();
    ctx.fill();
    // 城基红光
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var bw = ctx.createLinearGradient(0, baseY - w * 0.14, 0, baseY);
    bw.addColorStop(0, 'rgba(255,60,90,0)');
    bw.addColorStop(1, 'rgba(255,60,90,.16)');
    ctx.fillStyle = bw;
    ctx.fillRect(x - w * 0.6, baseY - w * 0.14, w * 1.2, w * 0.14);
    ctx.restore();
    ctx.restore();
  }
  function throneMonument(ctx, x, baseY, w, color, rim, glowColor, t, seed) {
    ctx.save();
    // 三级台基
    for (var s = 0; s < 3; s++) {
      var sw = w * (1.08 - s * 0.15);
      var sy = baseY - s * w * 0.062;
      ctx.fillStyle = s === 2 ? '#1a0e27' : color;
      ctx.fillRect(x - sw * 0.5, sy - w * 0.065, sw, w * 0.065);
      ctx.fillStyle = rgba(rim, 0.1);
      ctx.fillRect(x - sw * 0.5, sy - w * 0.065, sw, Math.max(1, w * 0.012));
    }
    var daisY = baseY - w * 0.19;
    // 背光翼状靠背
    ctx.beginPath();
    ctx.moveTo(x - w * 0.32, daisY);
    ctx.bezierCurveTo(x - w * 0.56, baseY - w * 0.46, x - w * 0.56, baseY - w * 0.82, x - w * 0.25, baseY - w * 0.99);
    ctx.bezierCurveTo(x - w * 0.15, baseY - w * 1.1, x - w * 0.06, baseY - w * 1.16, x, baseY - w * 1.21);
    ctx.bezierCurveTo(x + w * 0.06, baseY - w * 1.16, x + w * 0.15, baseY - w * 1.1, x + w * 0.25, baseY - w * 0.99);
    ctx.bezierCurveTo(x + w * 0.56, baseY - w * 0.82, x + w * 0.56, baseY - w * 0.46, x + w * 0.32, daisY);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = rgba(rim, 0.26);
    ctx.lineWidth = Math.max(1, w * 0.007);
    ctx.stroke();
    // 靠背内纹（蚀月与王冠刻纹）
    ctx.strokeStyle = rgba(rim, 0.14);
    ctx.lineWidth = Math.max(1, w * 0.006);
    ctx.beginPath();
    ctx.moveTo(x - w * 0.24, baseY - w * 0.32);
    ctx.bezierCurveTo(x - w * 0.42, baseY - w * 0.52, x - w * 0.4, baseY - w * 0.78, x - w * 0.18, baseY - w * 0.92);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + w * 0.24, baseY - w * 0.32);
    ctx.bezierCurveTo(x + w * 0.42, baseY - w * 0.52, x + w * 0.4, baseY - w * 0.78, x + w * 0.18, baseY - w * 0.92);
    ctx.stroke();
    // 靠背内月轮
    glow(ctx, x, baseY - w * 0.74, w * 0.2, rim, 0.16 + 0.05 * Math.sin(t * 1.4 + seed));
    ctx.strokeStyle = rgba(rim, 0.22);
    ctx.lineWidth = Math.max(1, w * 0.007);
    ctx.beginPath();
    ctx.arc(x, baseY - w * 0.74, w * 0.145, 0, TAU);
    ctx.stroke();
    // 扶手
    ctx.fillStyle = '#0d0716';
    ctx.beginPath();
    ctx.moveTo(x - w * 0.43, baseY - w * 0.44);
    ctx.quadraticCurveTo(x - w * 0.35, baseY - w * 0.5, x - w * 0.26, baseY - w * 0.45);
    ctx.lineTo(x - w * 0.26, baseY - w * 0.36);
    ctx.quadraticCurveTo(x - w * 0.36, baseY - w * 0.38, x - w * 0.4, baseY - w * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + w * 0.43, baseY - w * 0.44);
    ctx.quadraticCurveTo(x + w * 0.35, baseY - w * 0.5, x + w * 0.26, baseY - w * 0.45);
    ctx.lineTo(x + w * 0.26, baseY - w * 0.36);
    ctx.quadraticCurveTo(x + w * 0.36, baseY - w * 0.38, x + w * 0.4, baseY - w * 0.3);
    ctx.closePath();
    ctx.fill();
    // 无面之王：袍摆、躯干、双肩、手臂
    ctx.fillStyle = '#06030b';
    ctx.beginPath();
    ctx.moveTo(x - w * 0.22, daisY);
    ctx.quadraticCurveTo(x - w * 0.19, baseY - w * 0.34, x - w * 0.15, baseY - w * 0.46);
    ctx.lineTo(x + w * 0.15, baseY - w * 0.46);
    ctx.quadraticCurveTo(x + w * 0.19, baseY - w * 0.34, x + w * 0.22, daisY);
    ctx.closePath();
    ctx.fill();
    // 长袍下摆纹
    ctx.strokeStyle = rgba(rim, 0.16);
    ctx.lineWidth = Math.max(1, w * 0.005);
    for (var r = 0; r < 3; r++) {
      ctx.beginPath();
      ctx.moveTo(x - w * (0.18 - r * 0.03), daisY - w * 0.02);
      ctx.quadraticCurveTo(x - w * 0.06, baseY - w * (0.3 + r * 0.03), x + w * (0.12 - r * 0.02), daisY - w * 0.03);
      ctx.stroke();
    }
    ctx.fillStyle = '#06030b';
    ctx.beginPath();
    ctx.moveTo(x - w * 0.16, baseY - w * 0.46);
    ctx.quadraticCurveTo(x - w * 0.17, baseY - w * 0.58, x - w * 0.1, baseY - w * 0.67);
    ctx.lineTo(x + w * 0.1, baseY - w * 0.67);
    ctx.quadraticCurveTo(x + w * 0.17, baseY - w * 0.58, x + w * 0.16, baseY - w * 0.46);
    ctx.closePath();
    ctx.fill();
    // 肩甲尖刺
    ctx.beginPath();
    ctx.moveTo(x - w * 0.1, baseY - w * 0.64);
    ctx.lineTo(x - w * 0.27, baseY - w * 0.72);
    ctx.lineTo(x - w * 0.2, baseY - w * 0.57);
    ctx.lineTo(x - w * 0.15, baseY - w * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + w * 0.1, baseY - w * 0.64);
    ctx.lineTo(x + w * 0.27, baseY - w * 0.72);
    ctx.lineTo(x + w * 0.2, baseY - w * 0.57);
    ctx.lineTo(x + w * 0.15, baseY - w * 0.5);
    ctx.closePath();
    ctx.fill();
    // 手臂搭在扶手上
    ctx.beginPath();
    ctx.moveTo(x - w * 0.17, baseY - w * 0.56);
    ctx.quadraticCurveTo(x - w * 0.34, baseY - w * 0.52, x - w * 0.37, baseY - w * 0.45);
    ctx.lineTo(x - w * 0.31, baseY - w * 0.4);
    ctx.quadraticCurveTo(x - w * 0.26, baseY - w * 0.47, x - w * 0.13, baseY - w * 0.48);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + w * 0.17, baseY - w * 0.56);
    ctx.quadraticCurveTo(x + w * 0.34, baseY - w * 0.52, x + w * 0.37, baseY - w * 0.45);
    ctx.lineTo(x + w * 0.31, baseY - w * 0.4);
    ctx.quadraticCurveTo(x + w * 0.26, baseY - w * 0.47, x + w * 0.13, baseY - w * 0.48);
    ctx.closePath();
    ctx.fill();
    // 头部与无面首
    ctx.beginPath();
    ctx.ellipse(x, baseY - w * 0.735, w * 0.068, w * 0.088, 0, 0, TAU);
    ctx.fill();
    // 高冠三叉
    ctx.beginPath();
    ctx.moveTo(x - w * 0.06, baseY - w * 0.79);
    ctx.lineTo(x - w * 0.085, baseY - w * 0.95);
    ctx.lineTo(x - w * 0.025, baseY - w * 0.84);
    ctx.lineTo(x, baseY - w * 1.02);
    ctx.lineTo(x + w * 0.025, baseY - w * 0.84);
    ctx.lineTo(x + w * 0.085, baseY - w * 0.95);
    ctx.lineTo(x + w * 0.06, baseY - w * 0.79);
    ctx.closePath();
    ctx.fill();
    // 胸口裂核
    glow(ctx, x, baseY - w * 0.54, w * 0.19, glowColor, 0.34 + 0.08 * Math.sin(t * 2 + seed));
    ctx.fillStyle = rgba(glowColor, 0.95);
    ctx.beginPath();
    ctx.arc(x, baseY - w * 0.54, w * 0.022, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = rgba(glowColor, 0.7);
    ctx.lineWidth = Math.max(1, w * 0.008);
    ctx.beginPath();
    ctx.moveTo(x, baseY - w * 0.79);
    ctx.lineTo(x, baseY - w * 0.7);
    ctx.stroke();
    // 台基两侧幽火
    for (var f = -1; f <= 1; f += 2) {
      var fx = x + f * w * 0.48;
      glow(ctx, fx, baseY - w * 0.17, w * 0.1, rim, 0.25);
      ctx.fillStyle = rgba(rim, 0.82);
      ctx.beginPath();
      ctx.ellipse(fx, baseY - w * 0.18, w * 0.015, w * 0.032, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
  function shardIsland(ctx, x, y, w, color, rim, t, seed) {
    ctx.save();
    var bob = Math.sin(t * 0.5 + seed) * 6;
    var yy = y + bob;
    // 紫雾与顶光
    soft(ctx, x, yy + w * 0.06, w * 0.9, w * 0.45, rim, 0.08);
    var g = ctx.createLinearGradient(0, yy - w * 0.16, 0, yy + w * 0.34);
    g.addColorStop(0, '#2a1738');
    g.addColorStop(0.4, '#1a0e27');
    g.addColorStop(1, '#090511');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5, yy - w * 0.02);
    ctx.lineTo(x - w * 0.33, yy - w * 0.13);
    ctx.lineTo(x - w * 0.05, yy - w * 0.16);
    ctx.lineTo(x + w * 0.26, yy - w * 0.12);
    ctx.lineTo(x + w * 0.5, yy - w * 0.03);
    ctx.lineTo(x + w * 0.3, yy + w * 0.08);
    ctx.lineTo(x + w * 0.18, yy + w * 0.28);
    ctx.lineTo(x + w * 0.02, yy + w * 0.18);
    ctx.lineTo(x - w * 0.14, yy + w * 0.34);
    ctx.lineTo(x - w * 0.26, yy + w * 0.14);
    ctx.lineTo(x - w * 0.38, yy + w * 0.08);
    ctx.closePath();
    ctx.fill();
    // 顶缘亮线
    ctx.strokeStyle = rgba(rim, 0.36);
    ctx.lineWidth = Math.max(1, w * 0.014);
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5, yy - w * 0.02);
    ctx.lineTo(x - w * 0.33, yy - w * 0.13);
    ctx.lineTo(x - w * 0.05, yy - w * 0.16);
    ctx.lineTo(x + w * 0.26, yy - w * 0.12);
    ctx.lineTo(x + w * 0.5, yy - w * 0.03);
    ctx.stroke();
    // 断裂石阶
    for (var s = 0; s < 3; s++) {
      var sw = w * (0.22 - s * 0.02);
      var sx = x - w * 0.18 + s * w * 0.15;
      var sy = yy - w * 0.16 - s * w * 0.065;
      ctx.fillStyle = s === 2 ? '#241431' : '#1d102a';
      ctx.fillRect(sx, sy, sw, w * 0.055);
      ctx.fillStyle = rgba(rim, 0.2);
      ctx.fillRect(sx, sy, sw, Math.max(1, w * 0.009));
    }
    // 残柱 / 魂火
    if (hash(seed * 2.7) > 0.35) {
      ctx.fillStyle = '#120a1c';
      ctx.fillRect(x + w * 0.24, yy - w * 0.34, w * 0.04, w * 0.21);
      ctx.fillStyle = rgba(rim, 0.8);
      ctx.beginPath();
      ctx.ellipse(x + w * 0.26, yy - w * 0.38, w * 0.012, w * 0.026, 0, 0, TAU);
      ctx.fill();
      glow(ctx, x + w * 0.26, yy - w * 0.38, w * 0.14, rim, 0.22);
    } else {
      // 枯枝
      ctx.strokeStyle = '#140b1f';
      ctx.lineWidth = Math.max(1, w * 0.02);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - w * 0.08, yy - w * 0.16);
      ctx.quadraticCurveTo(x - w * 0.14, yy - w * 0.32, x - w * 0.22, yy - w * 0.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - w * 0.13, yy - w * 0.27);
      ctx.lineTo(x - w * 0.05, yy - w * 0.36);
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawThrone(ctx, Wd, H, gY, camX, z, t) {
    var u = H / 1000;
    sky(ctx, Wd, H, [[0, '#050309'], [0.3, '#15071d'], [0.58, '#390c25'], [0.79, '#74132f'], [1, '#18050e']]);
    soft(ctx, Wd * 0.72, H * 0.24, Wd * 0.44, H * 0.38, '#9c1838', 0.32);
    glow(ctx, Wd * 0.5, gY * 0.93, Wd * 0.7, '#b02546', 0.16);
    stars(ctx, Wd, H, 56, 5.1, t, '#e3cfff', 0.46, gY * 0.62);
    cloudBank(ctx, Wd, t, H * 0.06, '#160a1c', 0.5, 5, 8.3, 4, H * 0.18);
    cloudBank(ctx, Wd, t, H * 0.22, '#5a1730', 0.16, 4, 3.7, 6, H * 0.1);
    // 蚀月
    var ex = Wd * 0.735, ey = H * 0.235, er = Math.min(H * 0.108, Wd * 0.082);
    glow(ctx, ex, ey, er * 6.4, '#ff3b57', 0.2);
    glow(ctx, ex, ey, er * 3.2, '#ff9b5c', 0.22);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 28; i++) {
      var ang = (i / 28) * TAU + t * 0.02;
      var r1 = er * 1.05;
      var r2 = er * (1.22 + hash(i * 3.1) * 0.46);
      ctx.strokeStyle = rgba(i % 3 === 0 ? '#ffb36b' : (i % 3 === 1 ? '#ff3b57' : '#b273ff'), 0.16 + hash(i * 2.3) * 0.18);
      ctx.lineWidth = Math.max(1, (1.2 + hash(i) * 2) * u);
      ctx.beginPath();
      ctx.moveTo(ex + Math.cos(ang) * r1, ey + Math.sin(ang) * r1);
      ctx.lineTo(ex + Math.cos(ang) * r2, ey + Math.sin(ang) * r2);
      ctx.stroke();
    }
    ctx.restore();
    // 日冕环
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var c = 0; c < 4; c++) {
      ctx.strokeStyle = rgba(c === 0 ? '#ffd0a0' : (c === 1 ? '#ff3b57' : '#b273ff'), 0.5 - c * 0.09);
      ctx.lineWidth = Math.max(1.4, (5 - c) * u);
      ctx.beginPath();
      ctx.arc(ex, ey, er + (3 + c * 4) * u, 0, TAU);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,236,200,.92)';
    ctx.lineWidth = Math.max(1.6, 3 * u);
    ctx.beginPath();
    ctx.arc(ex, ey, er + 2 * u, -2.5, -0.6);
    ctx.stroke();
    ctx.restore();
    // 黑日
    var eg = ctx.createRadialGradient(ex - er * 0.2, ey - er * 0.2, er * 0.1, ex, ey, er);
    eg.addColorStop(0, '#06030b');
    eg.addColorStop(0.7, '#0b0512');
    eg.addColorStop(1, '#24091b');
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.arc(ex, ey, er, 0, TAU);
    ctx.fill();
    soft(ctx, ex - Wd * 0.16, ey + er * 0.8, Wd * 0.24, er * 0.36, '#1a081b', 0.58);
    soft(ctx, ex + Wd * 0.12, ey - er * 0.42, Wd * 0.18, er * 0.28, '#1b081b', 0.42);
    // 蚀月投下的红辉光柱
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var beam = ctx.createLinearGradient(0, ey, 0, gY);
    beam.addColorStop(0, 'rgba(255,70,100,.11)');
    beam.addColorStop(0.6, 'rgba(255,70,100,.04)');
    beam.addColorStop(1, 'rgba(255,70,100,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(ex - er * 0.5, ey);
    ctx.lineTo(ex + er * 0.5, ey);
    ctx.lineTo(ex + er * 2.8, gY);
    ctx.lineTo(ex - er * 2.4, gY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // 远山
    ridge(ctx, Wd, H, gY * 0.82, H * 0.18, 33, camX, z, 0.025, '#261030', '#0e0716', 150 * u);
    fog(ctx, Wd, gY * 0.78, H * 0.07, '#9c3c78', 0.08, t, 4, 1);
    ridge(ctx, Wd, H, gY * 0.9, H * 0.13, 51, camX, z, 0.05, '#1b0c25', '#090510', 110 * u);
    // 远景王城
    tile(Wd, camX, z, 0.075, 1600 * u, 260 * u, function (tx, k) {
      var baseY = gY * 0.98;
      blackCitadel(ctx, tx, baseY, 430 * u, '#130a1d', '#ff4a62', t, k * 3.1);
      // 浮空断桥
      ctx.save();
      ctx.strokeStyle = 'rgba(190,140,240,.16)';
      ctx.lineWidth = Math.max(1, 2 * u);
      ctx.beginPath();
      ctx.moveTo(tx + 220 * u, baseY - 112 * u);
      ctx.quadraticCurveTo(tx + 430 * u, baseY - 174 * u, tx + 660 * u, baseY - 132 * u);
      ctx.stroke();
      ctx.restore();
    });
    fog(ctx, Wd, gY * 0.86, H * 0.075, '#9c3c78', 0.09, t, 4, 1);
    // 王座巨像
    tile(Wd, camX, z, 0.16, 2500 * u, 1000 * u, function (tx, k) {
      throneMonument(ctx, tx, gY + 10 * u, 370 * u, '#150b22', '#ff4a62', '#ff3b57', t, k * 2.2);
    });
    fog(ctx, Wd, gY * 0.9, H * 0.06, '#b06cff', 0.08, t, 6, 3);
    // 浮空碎岛
    tile(Wd, camX, z, 0.3, 600 * u, 40 * u, function (tx, k) {
      if (hash(k * 2.1 + 7) < 0.28) return;
      var iy = gY - H * (0.2 + hash(k * 2.1 + 4) * 0.33);
      shardIsland(ctx, tx, iy, (76 + hash(k * 1.7) * 64) * u, '#130b1e', '#b273ff', t, k * 1.9 + 2);
      if (hash(k * 3.1) > 0.55) {
        var iy2 = iy - H * (0.09 + hash(k * 1.3) * 0.08);
        shardIsland(ctx, tx + 280 * u, iy2, (46 + hash(k * 2.7) * 36) * u, '#130b1e', '#ff4a8a', t, k * 2.7 + 8);
      }
    });
    // 残柱与残旗
    tile(Wd, camX, z, 0.46, 640 * u, 240 * u, function (tx, k) {
      if (hash(k * 1.9 + 3) < 0.3) return;
      var hh = (170 + hash(k * 2.3 + 2) * 220) * u;
      var ww = (36 + hash(k * 1.1) * 18) * u;
      ctx.save();
      ctx.fillStyle = '#140b20';
      ctx.fillRect(tx - ww * 0.5, gY - hh, ww, hh);
      ctx.fillRect(tx - ww * 0.72, gY - 22 * u, ww * 1.44, 22 * u);
      // 柱头
      ctx.fillRect(tx - ww * 0.68, gY - hh - 8 * u, ww * 1.36, 12 * u);
      ctx.beginPath();
      ctx.moveTo(tx - ww * 0.62, gY - hh - 8 * u);
      ctx.lineTo(tx + ww * 0.28, gY - hh - ww * 0.7);
      ctx.lineTo(tx + ww * 0.62, gY - hh - 8 * u);
      ctx.closePath();
      ctx.fill();
      // 柱身符纹
      ctx.strokeStyle = 'rgba(255,70,100,.32)';
      ctx.lineWidth = Math.max(1, 1.8 * u);
      ctx.beginPath();
      ctx.moveTo(tx, gY - hh * 0.8);
      ctx.lineTo(tx - ww * 0.2, gY - hh * 0.62);
      ctx.lineTo(tx + ww * 0.18, gY - hh * 0.45);
      ctx.stroke();
      // 柱顶魂火
      if (hash(k * 2.9) > 0.35) {
        glow(ctx, tx, gY - hh - 16 * u, 38 * u, '#b273ff', 0.2);
        ctx.fillStyle = 'rgba(215,170,255,.8)';
        ctx.beginPath();
        ctx.ellipse(tx, gY - hh - 14 * u, 4.5 * u, 8 * u, 0, 0, TAU);
        ctx.fill();
      }
      // 残旗
      if (hash(k * 2.9 + 5) > 0.45) {
        ctx.fillStyle = 'rgba(112,18,40,.72)';
        ctx.beginPath();
        ctx.moveTo(tx + ww * 0.45, gY - hh * 0.88);
        ctx.quadraticCurveTo(tx + ww * 1.4 + Math.sin(t + k) * 8 * u, gY - hh * 0.74, tx + ww * 1.1, gY - hh * 0.42);
        ctx.quadraticCurveTo(tx + ww * 0.9, gY - hh * 0.62, tx + ww * 0.45, gY - hh * 0.68);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    });
    // 顶部垂落残旗
    tile(Wd, camX, z, 0.86, 1200 * u, 500 * u, function (tx, k) {
      ctx.save();
      var fh = H * (0.12 + hash(k * 1.7 + 2) * 0.1);
      var sway = Math.sin(t * 0.6 + k * 1.8) * 18 * u;
      ctx.fillStyle = 'rgba(95,14,34,.68)';
      ctx.beginPath();
      ctx.moveTo(tx - 26 * u, -10);
      ctx.lineTo(tx + 26 * u, -10);
      ctx.quadraticCurveTo(tx + 40 * u + sway, fh * 0.55, tx + 14 * u + sway, fh);
      ctx.lineTo(tx - 4 * u + sway * 0.8, fh * 0.82);
      ctx.lineTo(tx - 20 * u + sway * 0.6, fh * 1.02);
      ctx.quadraticCurveTo(tx - 36 * u + sway * 0.4, fh * 0.5, tx - 26 * u, -10);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rgba('#ff8a9a', 0.2);
      ctx.lineWidth = Math.max(1, 2 * u);
      ctx.beginPath();
      ctx.moveTo(tx - 26 * u, 0);
      ctx.quadraticCurveTo(tx - 36 * u + sway * 0.4, fh * 0.5, tx - 20 * u + sway * 0.6, fh * 1.02);
      ctx.stroke();
      ctx.restore();
    });
    fog(ctx, Wd, gY + 2 * u, H * 0.08, '#8f4a9e', 0.1, t, 7, 4);
    // 绯色落羽与紫烬
    for (var i2 = 0; i2 < 26; i2++) {
      var pt = (t * (0.08 + hash(i2 * 1.9) * 0.13) + hash(i2 * 3.1 + 7)) % 1;
      var px = (hash(i2 * 2.7 + 3) * Wd + Math.sin(t * 0.55 + i2 * 1.9) * Wd * 0.07 + pt * Wd * 0.1) % Wd;
      var py = -20 * u + pt * (gY + 30 * u);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(hash(i2 * 4.1) * TAU + t * (0.4 + hash(i2) * 0.6));
      ctx.globalAlpha = 0.68 * (0.5 + 0.5 * Math.sin(pt * Math.PI));
      leafShape(ctx, (9 + hash(i2 * 2.3) * 9) * u, (4 + hash(i2 * 1.7) * 3) * u, i2 % 3 === 0 ? '#ff3b57' : (i2 % 3 === 1 ? '#b273ff' : '#ff8a6a'));
      ctx.restore();
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var e = 0; e < 24; e++) {
      var et = (t * (0.08 + hash(e * 1.3) * 0.11) + hash(e * 2.3 + 6)) % 1;
      var exx = hash(e * 3.1 + 2) * Wd + Math.sin(t * 0.4 + e) * 26 * u;
      var eyy = gY + 10 * u - et * H * 0.62;
      ctx.fillStyle = rgba(e % 2 ? '#b273ff' : '#ff6b8a', (1 - et) * 0.6);
      ctx.beginPath();
      ctx.arc(exx, eyy, (1 + hash(e * 5.1) * 2) * u, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  /* ======================================================================
     入口
     ====================================================================== */
  var THEMES = {
    moonwood: { acc: '#5df5d0', acc2: '#ffd978', scene: drawMoonwood },
    emberfall: { acc: '#ff9a3c', acc2: '#ffd27a', scene: drawEmberfall },
    rainfall: { acc: '#5fd6ff', acc2: '#ffd06a', scene: drawRainfall },
    throne: { acc: '#ff3b57', acc2: '#b273ff', scene: drawThrone }
  };
  var ALIAS = {
    bamboo: 'moonwood', mist: 'moonwood', foundry: 'emberfall', rain: 'rainfall', frost: 'rainfall',
    clockwork: 'rainfall', storm: 'rainfall', desert: 'throne', void: 'throne', eclipse: 'throne'
  };

  W.drawTheme = function (theme, ctx, Wd, H, gY, camX, z, t) {
    var key = THEMES[theme] ? theme : (ALIAS[theme] || 'moonwood');
    activeKey = key;
    var cfg = THEMES[key];
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    cfg.scene(ctx, Wd, H, gY, camX, z, t);
    // 统一地平线暗部
    var hg = ctx.createLinearGradient(0, gY - 128, 0, gY + 18);
    hg.addColorStop(0, 'rgba(2,4,9,0)');
    hg.addColorStop(0.62, 'rgba(2,4,9,.26)');
    hg.addColorStop(1, 'rgba(2,4,9,.82)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, Math.max(0, gY - 128), Wd, 146);
    // 边缘暗角
    var vg = ctx.createRadialGradient(Wd * 0.5, H * 0.52, Math.min(Wd, H) * 0.34, Wd * 0.5, H * 0.52, Math.max(Wd, H) * 0.74);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,.34)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, Wd, H);
    ctx.restore();
    return { acc: cfg.acc, acc2: cfg.acc2, key: key };
  };

  /* ---------------- 地面 ---------------- */
  function floorBase(ctx, Wd, H, gY, cTop, cMid, cBot) {
    var g = ctx.createLinearGradient(0, gY, 0, H);
    g.addColorStop(0, cTop);
    g.addColorStop(0.35, cMid);
    g.addColorStop(1, cBot);
    ctx.fillStyle = g;
    ctx.fillRect(0, gY, Wd, H - gY);
  }
  function floorSeams(ctx, Wd, H, gY, camX, z, color, rowAlpha, colAlpha) {
    ctx.save();
    ctx.strokeStyle = color;
    for (var i = 1; i < 5; i++) {
      var k = i / 5;
      var y = gY + Math.pow(k, 1.6) * (H - gY);
      ctx.globalAlpha = rowAlpha * (1 - k * 0.5);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(Wd, y);
      ctx.stroke();
    }
    var gap = 150;
    var off = ((camX * z) % gap + gap) % gap;
    for (var x = -off - gap; x < Wd + gap; x += gap) {
      ctx.globalAlpha = colAlpha;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, gY);
      ctx.lineTo(x - 42 + ((x / gap) % 3) * 12, H);
      ctx.stroke();
    }
    ctx.restore();
  }
  W.drawGround = function (ctx, Wd, H, gY, camX, z, t, acc, acc2) {
    var key = activeKey;
    var u = H / 1000;
    ctx.save();
    ctx.globalAlpha = 1;
    if (key === 'moonwood') {
      floorBase(ctx, Wd, H, gY, '#102421', '#081411', '#030807');
      // 月光与灯火反光
      var g1 = ctx.createLinearGradient(0, gY, 0, gY + (H - gY) * 0.42);
      g1.addColorStop(0, 'rgba(110,235,205,.14)');
      g1.addColorStop(0.4, 'rgba(90,200,175,.05)');
      g1.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, gY, Wd, (H - gY) * 0.42);
      soft(ctx, Wd * 0.75, gY + 10 * u, Wd * 0.26, 44 * u, '#8fffe0', 0.10);
      floorSeams(ctx, Wd, H, gY, camX, z, 'rgba(180,235,215,.11)', 0.8, 0.35);
      // 苔与落叶
      for (var i = 0; i < 16; i++) {
        var x = (hash(i * 3.1 + 2) * (Wd + 120) - ((camX * z * 0.7) % (Wd + 120)) + Wd * 3) % (Wd + 120) - 60;
        var y = gY + (10 + hash(i * 1.7 + 5) * (H - gY) * 0.55);
        var w = (6 + hash(i * 2.3) * 10) * u;
        ctx.fillStyle = i % 2 ? 'rgba(130,190,160,.16)' : 'rgba(200,170,110,.12)';
        ctx.beginPath();
        ctx.ellipse(x, y, w, w * 0.28, (hash(i) - 0.5) * 0.7, 0, TAU);
        ctx.fill();
      }
      // 地平线苔草
      var off = ((camX * z * 0.8) % 46 + 46) % 46;
      for (var gx = -off - 46; gx < Wd + 46; gx += 46) {
        var gh = (5 + hash(gx * 0.13 + 3) * 9) * u;
        ctx.strokeStyle = 'rgba(5,22,18,.9)';
        ctx.lineWidth = Math.max(1, 1.6 * u);
        ctx.beginPath();
        ctx.moveTo(gx, gY + 2);
        ctx.quadraticCurveTo(gx - 3 * u, gY - gh * 0.6, gx - 8 * u, gY - gh);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(gx + 5 * u, gY + 2);
        ctx.quadraticCurveTo(gx + 6 * u, gY - gh * 0.5, gx + 12 * u, gY - gh * 0.8);
        ctx.stroke();
      }
      // 地沿
      ctx.strokeStyle = 'rgba(150,255,225,.32)';
      ctx.lineWidth = Math.max(1, 1.4 * u);
      ctx.beginPath();
      ctx.moveTo(0, gY + 1);
      ctx.lineTo(Wd, gY + 1);
      ctx.stroke();
    } else if (key === 'emberfall') {
      floorBase(ctx, Wd, H, gY, '#1a0e0b', '#0d0605', '#030202');
      var g2 = ctx.createLinearGradient(0, gY, 0, gY + (H - gY) * 0.36);
      g2.addColorStop(0, 'rgba(255,140,60,.16)');
      g2.addColorStop(0.4, 'rgba(200,80,30,.05)');
      g2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, gY, Wd, (H - gY) * 0.36);
      // 铁板接缝
      floorSeams(ctx, Wd, H, gY, camX, z, 'rgba(255,180,120,.1)', 0.8, 0.32);
      // 熔缝
      for (var k = 0; k < 4; k++) {
        var baseX = ((hash(k * 3.1 + 1) * Wd + Wd) - ((camX * z * 0.6) % Wd)) % Wd;
        var yy = gY + (H - gY) * (0.28 + k * 0.15);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(255,110,40,.35)';
        ctx.lineWidth = Math.max(1.4, 3.5 * u);
        ctx.beginPath();
        ctx.moveTo(baseX - 140 * u, yy);
        for (var s = 1; s <= 5; s++) {
          ctx.lineTo(baseX - 140 * u + s * 46 * u, yy + Math.sin(s * 2.1 + k * 3.1) * 6 * u);
        }
        ctx.stroke();
        ctx.restore();
      }
      // 炉口反光
      soft(ctx, Wd * 0.72, gY + 20 * u, Wd * 0.22, 46 * u, '#ff8a2a', 0.12);
      // 铁钉与铆钉
      for (var r = 0; r < 18; r++) {
        var rx = hash(r * 2.7 + 4) * Wd, ry = gY + 12 * u + hash(r * 1.3 + 8) * (H - gY) * 0.4;
        ctx.fillStyle = 'rgba(255,170,110,.14)';
        ctx.beginPath();
        ctx.arc(rx, ry, 1.6 * u, 0, TAU);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,150,90,.3)';
      ctx.lineWidth = Math.max(1, 1.4 * u);
      ctx.beginPath();
      ctx.moveTo(0, gY + 1);
      ctx.lineTo(Wd, gY + 1);
      ctx.stroke();
    } else if (key === 'rainfall') {
      floorBase(ctx, Wd, H, gY, '#101f31', '#08111d', '#02060c');
      var g3 = ctx.createLinearGradient(0, gY, 0, gY + (H - gY) * 0.4);
      g3.addColorStop(0, 'rgba(120,190,240,.15)');
      g3.addColorStop(0.5, 'rgba(60,110,160,.05)');
      g3.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g3;
      ctx.fillRect(0, gY, Wd, (H - gY) * 0.4);
      floorSeams(ctx, Wd, H, gY, camX, z, 'rgba(175,220,255,.12)', 0.9, 0.42);
      // 水面反光条
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (var rr = 0; rr < 5; rr++) {
        var rx = Wd * (0.16 + rr * 0.17) + Math.sin(t * 0.3 + rr) * 16 * u;
        var rw = (22 + hash(rr * 3.1) * 40) * u;
        var rh = (H - gY) * (0.25 + hash(rr * 1.7) * 0.2);
        var rg = ctx.createLinearGradient(0, gY + 10, 0, gY + 10 + rh);
        rg.addColorStop(0, rr % 2 ? 'rgba(255,210,120,.12)' : 'rgba(110,210,255,.12)');
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg;
        ctx.fillRect(rx, gY + 8 * u, rw, rh);
      }
      ctx.restore();
      // 水洼与涟漪
      for (var p = 0; p < 14; p++) {
        var px = ((hash(p * 3.1 + 2) * (Wd + 160) - ((camX * z * 0.55) % (Wd + 160)) + Wd * 4) % (Wd + 160)) - 80;
        var py = gY + 20 * u + hash(p * 1.7 + 4) * (H - gY) * 0.55;
        var pw = (34 + hash(p * 2.3) * 60) * u;
        var ph = pw * 0.22;
        ctx.fillStyle = 'rgba(90,150,200,.08)';
        ctx.beginPath();
        ctx.ellipse(px, py, pw, ph, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = 'rgba(170,220,255,.12)';
        ctx.lineWidth = Math.max(0.8, 1.1 * u);
        ctx.beginPath();
        ctx.ellipse(px, py, pw * 0.72, ph * 0.72, 0, 0, TAU);
        ctx.stroke();
        // 雨滴涟漪
        var rp = (t * 0.9 + hash(p * 4.3 + 1)) % 1;
        ctx.strokeStyle = rgba('#cfe8ff', 0.22 * (1 - rp));
        ctx.beginPath();
        ctx.ellipse(px + Math.sin(p) * pw * 0.2, py, pw * 0.25 * (0.3 + rp), ph * 0.25 * (0.3 + rp), 0, 0, TAU);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(160,215,255,.36)';
      ctx.lineWidth = Math.max(1, 1.4 * u);
      ctx.beginPath();
      ctx.moveTo(0, gY + 1);
      ctx.lineTo(Wd, gY + 1);
      ctx.stroke();
    } else {
      // throne
      floorBase(ctx, Wd, H, gY, '#160a17', '#0a050e', '#030205');
      var g4 = ctx.createLinearGradient(0, gY, 0, gY + (H - gY) * 0.42);
      g4.addColorStop(0, 'rgba(255,70,100,.14)');
      g4.addColorStop(0.45, 'rgba(180,90,255,.06)');
      g4.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g4;
      ctx.fillRect(0, gY, Wd, (H - gY) * 0.42);
      floorSeams(ctx, Wd, H, gY, camX, z, 'rgba(230,170,255,.1)', 0.8, 0.34);
      // 蚀月反光
      soft(ctx, Wd * 0.735, gY + 20 * u, Wd * 0.2, 52 * u, '#ff3b57', 0.16);
      soft(ctx, Wd * 0.735, gY + 42 * u, Wd * 0.1, 80 * u, '#ff6b8a', 0.08);
      // 绯色裂纹
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (var c2 = 0; c2 < 5; c2++) {
        var cx = ((hash(c2 * 3.3 + 4) * Wd - ((camX * z * 0.6) % Wd)) + Wd) % Wd;
        var cy = gY + (18 + hash(c2 * 1.9) * (H - gY) * 0.55);
        ctx.strokeStyle = 'rgba(255,70,100,.32)';
        ctx.lineWidth = Math.max(1.1, 2.4 * u);
        ctx.beginPath();
        ctx.moveTo(cx - 90 * u, cy);
        for (var st = 1; st <= 4; st++) ctx.lineTo(cx - 90 * u + st * 44 * u, cy + Math.sin(st * 2.7 + c2) * 7 * u);
        ctx.stroke();
      }
      ctx.restore();
      // 黑曜石反光滑片
      for (var o = 0; o < 12; o++) {
        var ox = hash(o * 2.7 + 1) * Wd;
        var oy = gY + 14 * u + hash(o * 1.3 + 3) * (H - gY) * 0.5;
        ctx.fillStyle = 'rgba(210,160,255,.06)';
        ctx.beginPath();
        ctx.ellipse(ox, oy, (22 + hash(o) * 40) * u, 3.2 * u, 0, 0, TAU);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,100,140,.34)';
      ctx.lineWidth = Math.max(1, 1.4 * u);
      ctx.beginPath();
      ctx.moveTo(0, gY + 1);
      ctx.lineTo(Wd, gY + 1);
      ctx.stroke();
    }
    // 底部压暗
    var bv = ctx.createLinearGradient(0, gY + (H - gY) * 0.5, 0, H);
    bv.addColorStop(0, 'rgba(0,0,0,0)');
    bv.addColorStop(1, 'rgba(0,0,0,.52)');
    ctx.fillStyle = bv;
    ctx.fillRect(0, gY + (H - gY) * 0.5, Wd, (H - gY) * 0.5);
    ctx.restore();
  };

  W.themeAccent = function (theme) {
    var key = THEMES[theme] ? theme : (ALIAS[theme] || 'moonwood');
    return [THEMES[key].acc, THEMES[key].acc2];
  };
})();
