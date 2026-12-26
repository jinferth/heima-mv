// ============================================================================
// 《黑马》MV 原生 480×270 像素场景与互动引擎 — mv_engine.js (v2 HD)
// Style 1 像素游戏风：原生 480×270 ×4 整数放大至 1920×1080、严格 32 色、
// Bayer 4×4 点阵、零混像素、强场景因果互动（倒影/前景遮挡/水花/落纸/触窗）
// ============================================================================

(function (global) {
  'use strict';

  const { PAL, drawCharacter } = global.CHARACTER;

  const BAYER4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5]
  ].map(r => r.map(v => (v + 0.5) / 16));

  function makeRNG(seed) {
    let s = (seed >>> 0) || 1;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function px(ctx, x, y, c) { ctx.fillStyle = c; ctx.fillRect(x | 0, y | 0, 1, 1); }
  function rect(ctx, x, y, w, h, c) {
    if (w <= 0 || h <= 0) return;
    ctx.fillStyle = c;
    ctx.fillRect(x | 0, y | 0, Math.round(w), Math.round(h));
  }
  function line(ctx, x0, y0, x1, y1, c, t = 1) {
    x0 = Math.round(x0); y0 = Math.round(y0);
    x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    ctx.fillStyle = c;
    const off = Math.floor(t / 2);
    while (true) {
      ctx.fillRect(x0 - off, y0 - off, t, t);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  }
  function ditherVGrad(ctx, x0, y0, w, h, ramp) {
    const n = ramp.length - 1;
    for (let y = 0; y < h; y++) {
      const t = Math.max(0, Math.min(0.9999, y / Math.max(1, h - 1)));
      const pos = t * n, idx = Math.floor(pos), frac = pos - idx;
      for (let x = 0; x < w; x++) {
        ctx.fillStyle = ramp[Math.min(n, idx + (frac > BAYER4[(y0 + y) & 3][(x0 + x) & 3] ? 1 : 0))];
        ctx.fillRect(x0 + x, y0 + y, 1, 1);
      }
    }
  }
  function ditherHGrad(ctx, x0, y0, w, h, ramp) {
    const n = ramp.length - 1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const t = Math.max(0, Math.min(0.9999, x / Math.max(1, w - 1)));
        const pos = t * n, idx = Math.floor(pos), frac = pos - idx;
        ctx.fillStyle = ramp[Math.min(n, idx + (frac > BAYER4[(y0 + y) & 3][(x0 + x) & 3] ? 1 : 0))];
        ctx.fillRect(x0 + x, y0 + y, 1, 1);
      }
    }
  }
  function fillPoly(ctx, pts, c) {
    let minY = 9999, maxY = -9999;
    for (const p of pts) { if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1]; }
    minY = Math.floor(minY); maxY = Math.ceil(maxY);
    ctx.fillStyle = c;
    const n = pts.length;
    for (let y = minY; y <= maxY; y++) {
      const sy = y + 0.5, xs = [];
      for (let i = 0; i < n; i++) {
        const a = pts[i], b = pts[(i + 1) % n];
        if ((a[1] <= sy && b[1] > sy) || (b[1] <= sy && a[1] > sy))
          xs.push(a[0] + ((sy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k < xs.length - 1; k += 2) {
        const xS = Math.ceil(xs[k] - 0.5), xE = Math.floor(xs[k + 1] - 0.5);
        if (xE >= xS) ctx.fillRect(xS, y, xE - xS + 1, 1);
      }
    }
  }
  function ditherPoly(ctx, pts, c, density = 0.5) {
    let minY = 9999, maxY = -9999;
    for (const p of pts) { if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1]; }
    minY = Math.floor(minY); maxY = Math.ceil(maxY);
    ctx.fillStyle = c;
    const n = pts.length;
    for (let y = minY; y <= maxY; y++) {
      const sy = y + 0.5, xs = [];
      for (let i = 0; i < n; i++) {
        const a = pts[i], b = pts[(i + 1) % n];
        if ((a[1] <= sy && b[1] > sy) || (b[1] <= sy && a[1] > sy))
          xs.push(a[0] + ((sy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k < xs.length - 1; k += 2) {
        const xS = Math.ceil(xs[k] - 0.5), xE = Math.floor(xs[k + 1] - 0.5);
        for (let x = xS; x <= xE; x++) {
          if (BAYER4[y & 3][x & 3] < density) ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }
  function ellipse(ctx, cx, cy, rx, ry, fill, stroke) {
    cx |= 0; cy |= 0; rx = Math.max(1, Math.round(rx)); ry = Math.max(1, Math.round(ry));
    for (let dy = -ry; dy <= ry; dy++) {
      for (let dx = -rx; dx <= rx; dx++) {
        const d = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
        if (d <= 1.0) {
          const edge = stroke && ((dx * dx) / ((rx - 0.9) * (rx - 0.9) + 0.01) + (dy * dy) / ((ry - 0.9) * (ry - 0.9) + 0.01) > 1.0);
          ctx.fillStyle = edge ? stroke : fill;
          ctx.fillRect(cx + dx, cy + dy, 1, 1);
        }
      }
    }
  }
  function limb(ctx, x0, y0, x1, y1, r, fill, shade, outline = PAL.INK) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const minX = Math.min(x0, x1) - r - 1, maxX = Math.max(x0, x1) + r + 1;
    const minY = Math.min(y0, y1) - r - 1, maxY = Math.max(y0, y1) + r + 1;
    const vx = x1 - x0, vy = y1 - y0, len2 = vx * vx + vy * vy || 1;
    const rOut = (r + 1) * (r + 1), rIn = r * r;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const t = Math.max(0, Math.min(1, ((x - x0) * vx + (y - y0) * vy) / len2));
        const cx = x0 + t * vx, cy = y0 + t * vy;
        const d2 = (x - cx) * (x - cx) + (y - cy) * (y - cy);
        if (d2 <= rOut) {
          if (d2 <= rIn) {
            ctx.fillStyle = (shade && ((x - cx) < -r * 0.2 || (y - cy) > r * 0.35)) ? shade : fill;
          } else {
            ctx.fillStyle = outline;
          }
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }

  // Split-screen helpers for 480×270
  function drawSplitLR(ctx, leftFn, rightFn, divX = 240, divCol = PAL.GOLD_HI) {
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, divX - 1, 270); ctx.clip();
    leftFn(ctx, 480, 270);
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.rect(divX + 1, 0, 480 - divX - 1, 270); ctx.clip();
    rightFn(ctx, 480, 270);
    ctx.restore();
    rect(ctx, divX - 2, 0, 4, 270, PAL.INK);
    rect(ctx, divX - 1, 0, 2, 270, divCol);
  }

  function drawSplitTB(ctx, topFn, botFn, divY = 135, divCol = PAL.GOLD_HI) {
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, 480, divY - 1); ctx.clip();
    topFn(ctx, 480, 270);
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.rect(0, divY + 1, 480, 270 - divY - 1); ctx.clip();
    botFn(ctx, 480, 270);
    ctx.restore();
    rect(ctx, 0, divY - 2, 480, 4, PAL.INK);
    rect(ctx, 0, divY - 1, 480, 2, divCol);
  }

  // ==========================================================================
  // INTERACTION & ATMOSPHERE HELPERS (Ground Reflections, Foreground Occlusion!)
  // ==========================================================================
  function drawFloorReflection(ctx, x, footY, outfitCol, hairCol = PAL.RED_D, h = 22) {
    // Shimmering inverted pixel reflection on reflective concert stage or wet cobblestones!
    for (let dy = 2; dy < h; dy += 2) {
      const col = dy < h * 0.65 ? outfitCol : hairCol;
      const w = Math.max(4, Math.round(14 - dy * 0.35));
      for (let dx = -w; dx <= w; dx++) {
        if (BAYER4[(footY + dy) & 3][(x + dx) & 3] < 0.42 - dy * 0.012) {
          px(ctx, x + dx, footY + dy, col);
        }
      }
    }
  }

  function drawForegroundGrass(ctx, w, yBase, frame = 0, warm = true) {
    const sway = (frame % 2) ? -2 : 0;
    for (let gx = 10; gx < w - 8; gx += 13) {
      const bh = 8 + ((gx * 7) % 10);
      const col = warm ? (gx % 26 === 0 ? PAL.GOLD_HI : PAL.GOLD) : PAL.SLATE_M;
      line(ctx, gx, yBase + 8, gx - 5 + sway, yBase + 8 - bh, col, 1);
      line(ctx, gx + 3, yBase + 9, gx - 2 + sway, yBase + 9 - Math.round(bh * 0.7), PAL.LEATH_D, 1);
    }
  }

  function drawForegroundCommuters(ctx, w, h, scrollX = 0, withUmbrella = false) {
    // Large dark depth-foreground silhouettes passing IN FRONT OF the hero!
    const baseXs = [44, 412];
    baseXs.forEach((bx, idx) => {
      const cx = ((bx - scrollX * 1.6) % (w + 90) + (w + 90)) % (w + 90) - 45;
      if (withUmbrella) {
        ellipse(ctx, cx, h - 122, 34, 13, PAL.INK);
        line(ctx, cx - 28, h - 122, cx + 28, h - 122, PAL.SLATE_D, 1);
      }
      ellipse(ctx, cx, h - 98, 15, 15, PAL.INK);
      rect(ctx, cx - 18, h - 84, 36, 84, PAL.INK);
      line(ctx, cx - 18, h - 84, cx - 18, h, PAL.DARK, 2);
    });
  }

  function drawRain(ctx, w, h, frame = 0, count = 72, col = PAL.MIST, xMax = w, slant = -1) {
    const rng = makeRNG(901 + (frame % 4) * 31);
    for (let i = 0; i < count; i++) {
      const rx = Math.floor(rng() * xMax);
      const ry = Math.floor(rng() * h);
      const len = 6 + Math.floor(rng() * 7);
      line(ctx, rx, ry, rx + slant * Math.ceil(len / 3), ry + len, col, 1);
    }
  }

  function drawDust(ctx, w, h, frame = 0, count = 42, col = PAL.GOLD_HI, seed = 404) {
    const rng = makeRNG(seed);
    for (let i = 0; i < count; i++) {
      const x = (Math.floor(rng() * w) + frame * (2 + (i % 2))) % w;
      const y = (Math.floor(rng() * (h - 32)) + Math.floor(Math.sin(i + frame * 0.4) * 3) + h) % (h - 30);
      px(ctx, x, y, i % 3 === 0 ? PAL.WHITE : col);
    }
  }

  function drawStars(ctx, w, h, count = 64, seed = 777) {
    const rng = makeRNG(seed);
    for (let i = 0; i < count; i++) {
      const x = Math.floor(rng() * w);
      const y = Math.floor(rng() * h);
      const big = rng() > 0.80;
      px(ctx, x, y, i % 4 === 0 ? PAL.GOLD_HI : PAL.WHITE);
      if (big) {
        px(ctx, x - 1, y, PAL.MIST); px(ctx, x + 1, y, PAL.MIST);
        px(ctx, x, y - 1, PAL.MIST); px(ctx, x, y + 1, PAL.MIST);
      }
    }
  }

  function drawCumulus(ctx, cx, cy, rx, ry, topC, midC, botC) {
    ellipse(ctx, cx - rx * 0.46, cy + ry * 0.14, rx * 0.46, ry * 0.56, midC);
    ellipse(ctx, cx + rx * 0.46, cy + ry * 0.16, rx * 0.44, ry * 0.52, midC);
    ellipse(ctx, cx - rx * 0.14, cy - ry * 0.20, rx * 0.50, ry * 0.76, topC);
    ellipse(ctx, cx + rx * 0.22, cy - ry * 0.10, rx * 0.42, ry * 0.64, topC);
    rect(ctx, cx - rx * 0.86, cy + ry * 0.22, rx * 1.72, Math.max(3, ry * 0.46), botC);
  }

  function drawRedRibbonProp(ctx, x, y, frame = 0, len = 22) {
    const wave = (frame % 2) ? 2 : -1;
    line(ctx, x, y, x + Math.floor(len * 0.45), y - 2 + wave, PAL.RED_M, 3);
    line(ctx, x + Math.floor(len * 0.45), y - 2 + wave, x + len, y + 2 - wave, PAL.RED_L, 2);
  }

  // ==========================================================================
  // 1. CLIFF & DAWN / WILDERNESS (Native 480×270)
  // ==========================================================================
  function bgCliffDawn(ctx, w, h, opts = {}) {
    const { mode = 'split_dawn', frame = 0, scrollX = 0, showVillage = true, cliffRight = false } = opts;
    const sunX = mode === 'clear_dawn' ? Math.round(w * 0.68) : Math.round(w * 0.76);
    const sunY = Math.round(h * 0.34);

    if (mode === 'split_dawn') {
      const coldRamp = [PAL.DARK, PAL.SLATE_D, PAL.SLATE_M, PAL.SLATE_L];
      const warmRamp = [PAL.SLATE_D, PAL.LEATH_M, PAL.OCHRE, PAL.GOLD, PAL.GOLD_HI, PAL.WHITE];
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const nx = x / w, ny = y / h;
          const dist = Math.hypot((x - sunX) / (w * 0.48), (y - sunY) / (h * 0.55));
          const wb = nx * 1.15 + ny * 0.32 - 0.34 + (1 - Math.min(1, dist)) * 0.42;
          const b = BAYER4[y & 3][x & 3];
          if (wb > 0.28 + (b - 0.5) * 0.5) {
            const wt = Math.max(0, Math.min(0.999, 1.0 - dist * 0.66 + ny * 0.14));
            const pos = wt * (warmRamp.length - 1), i = Math.floor(pos);
            px(ctx, x, y, warmRamp[Math.min(warmRamp.length - 1, i + (pos - i > b ? 1 : 0))]);
          } else {
            const ct = Math.max(0, Math.min(0.999, ny * 1.1));
            const pos = ct * (coldRamp.length - 1), i = Math.floor(pos);
            px(ctx, x, y, coldRamp[Math.min(coldRamp.length - 1, i + (pos - i > b ? 1 : 0))]);
          }
        }
      }
      drawStars(ctx, Math.round(w * 0.45), Math.round(h * 0.35), 14, 101);
    } else if (mode === 'clear_dawn') {
      ditherVGrad(ctx, 0, 0, w, Math.round(h * 0.78), [PAL.BLUE_D, PAL.SLATE_M, PAL.OCHRE, PAL.GOLD, PAL.GOLD_HI]);
      drawStars(ctx, w, Math.round(h * 0.42), 38, 740);
    } else if (mode === 'golden_meadow') {
      ditherVGrad(ctx, 0, 0, w, Math.round(h * 0.72), [PAL.SLATE_M, PAL.OCHRE, PAL.GOLD, PAL.GOLD_HI, PAL.WHITE]);
    } else if (mode === 'storm_cliff') {
      ditherVGrad(ctx, 0, 0, w, Math.round(h * 0.76), [PAL.INK, PAL.DARK, PAL.SLATE_D, PAL.RED_D, PAL.OCHRE]);
    } else if (mode === 'dusk_road') {
      ditherVGrad(ctx, 0, 0, w, Math.round(h * 0.66), [PAL.DARK, PAL.RED_D, PAL.LEATH_L, PAL.OCHRE, PAL.GOLD]);
    }

    if (mode !== 'storm_cliff') {
      ellipse(ctx, sunX, sunY, Math.round(w * 0.055), Math.round(w * 0.055), PAL.GOLD_HI);
      ellipse(ctx, sunX, sunY, Math.round(w * 0.032), Math.round(w * 0.032), PAL.WHITE);
      ditherPoly(ctx, [[sunX, sunY], [sunX - w * 0.34, h], [sunX - w * 0.16, h]], PAL.GOLD_HI, 0.25);
      ditherPoly(ctx, [[sunX, sunY], [sunX + w * 0.06, h], [sunX + w * 0.26, h]], PAL.GOLD_HI, 0.22);
    }

    if (mode === 'split_dawn') {
      drawCumulus(ctx, Math.round(w * 0.18), Math.round(h * 0.22), Math.round(w * 0.20), Math.round(h * 0.11), PAL.SLATE_M, PAL.SLATE_D, PAL.DARK);
      drawCumulus(ctx, Math.round(w * 0.40), Math.round(h * 0.16), Math.round(w * 0.16), Math.round(h * 0.09), PAL.SLATE_L, PAL.SLATE_M, PAL.SLATE_D);
      drawCumulus(ctx, Math.round(w * 0.72), Math.round(h * 0.20), Math.round(w * 0.14), Math.round(h * 0.08), PAL.WHITE, PAL.GOLD_HI, PAL.GOLD);
    } else if (mode === 'storm_cliff') {
      drawCumulus(ctx, Math.round(w * 0.26), Math.round(h * 0.20), Math.round(w * 0.24), Math.round(h * 0.12), PAL.SLATE_D, PAL.DARK, PAL.INK);
      drawCumulus(ctx, Math.round(w * 0.72), Math.round(h * 0.24), Math.round(w * 0.20), Math.round(h * 0.10), PAL.RED_D, PAL.DARK, PAL.INK);
    } else {
      drawCumulus(ctx, Math.round(w * 0.25), Math.round(h * 0.22), Math.round(w * 0.16), Math.round(h * 0.08), PAL.GOLD_HI, PAL.GOLD, PAL.OCHRE);
      drawCumulus(ctx, Math.round(w * 0.78), Math.round(h * 0.18), Math.round(w * 0.14), Math.round(h * 0.07), PAL.WHITE, PAL.GOLD_HI, PAL.GOLD);
    }

    const horY = Math.round(h * 0.66);
    fillPoly(ctx, [[0, h], [0, horY], [w * 0.20, horY - 18], [w * 0.45, horY - 6], [w * 0.72, horY - 24], [w, horY - 9], [w, h]],
      mode === 'clear_dawn' || mode === 'golden_meadow' ? PAL.LEATH_L : PAL.SLATE_D);

    if (showVillage && mode === 'split_dawn') {
      const vy = horY + 6;
      for (let i = 0; i < 4; i++) {
        const vx = 20 + i * 36;
        const vh = 15 + (i % 2) * 6;
        rect(ctx, vx, vy - vh, 24, vh + 18, PAL.DARK);
        fillPoly(ctx, [[vx - 3, vy - vh], [vx + 12, vy - vh - 9], [vx + 27, vy - vh]], PAL.INK);
        rect(ctx, vx + 6, vy - vh + 6, 4, 5, PAL.GOLD);
      }
      drawRain(ctx, Math.round(w * 0.44), h, frame, 50, PAL.SLATE_L, Math.round(w * 0.44));
    }

    if (cliffRight) {
      fillPoly(ctx, [[0, Math.round(h * 0.74)], [Math.round(w * 0.56), Math.round(h * 0.78)], [Math.round(w * 0.64), h], [0, h]], PAL.DARK);
      fillPoly(ctx, [[0, Math.round(h * 0.74)], [Math.round(w * 0.56), Math.round(h * 0.78)], [Math.round(w * 0.52), Math.round(h * 0.82)], [0, Math.round(h * 0.79)]], PAL.LEATH_M);
    } else if (mode === 'golden_meadow' || mode === 'dusk_road') {
      ditherVGrad(ctx, 0, horY, w, h - horY, [PAL.OCHRE, PAL.LEATH_L, PAL.LEATH_M, PAL.LEATH_D]);
      const rng = makeRNG(202 + (scrollX | 0));
      for (let i = 0; i < 44; i++) {
        const gx = ((Math.floor(rng() * w) - scrollX) % w + w) % w;
        const gy = horY + 8 + Math.floor(rng() * (h - horY - 14));
        line(ctx, gx, gy, gx - 3, gy - 5, PAL.GOLD, 1);
        line(ctx, gx + 2, gy, gx + 4, gy - 3, PAL.LEATH_D, 1);
      }
    } else {
      fillPoly(ctx, [[0, Math.round(h * 0.85)], [Math.round(w * 0.34), Math.round(h * 0.76)], [Math.round(w * 0.72), Math.round(h * 0.79)], [w, Math.round(h * 0.86)], [w, h], [0, h]], PAL.LEATH_D);
      fillPoly(ctx, [[Math.round(w * 0.25), Math.round(h * 0.77)], [Math.round(w * 0.72), Math.round(h * 0.79)], [Math.round(w * 0.84), Math.round(h * 0.86)], [Math.round(w * 0.28), Math.round(h * 0.86)]], PAL.LEATH_M);
      line(ctx, Math.round(w * 0.34), Math.round(h * 0.76), Math.round(w * 0.72), Math.round(h * 0.79), PAL.GOLD, 2);
      for (let gx = 28; gx < w - 16; gx += 14) {
        const gy = Math.round(h * 0.81 + Math.sin(gx * 0.03) * 4);
        line(ctx, gx, gy, gx - 5, gy - 7, gx > w * 0.45 ? PAL.GOLD : PAL.SLATE_M, 1);
      }
    }
    drawDust(ctx, w, h, frame, 36, PAL.GOLD_HI, 108);
  }

  // ==========================================================================
  // 2. COLD RAIN STONE ALLEY / CITY STREET (Native 480×270)
  // ==========================================================================
  function bgRainAlley(ctx, w, h, opts = {}) {
    const { frame = 0, scrollX = 0, withCrowd = false } = opts;
    ditherVGrad(ctx, 0, 0, w, Math.round(h * 0.72), [PAL.INK, PAL.DARK, PAL.SLATE_D, PAL.SLATE_M]);

    for (let i = -1; i < 10; i++) {
      const bx = i * 64 - (scrollX % 64);
      const bh = 86 + ((i * 29) & 47);
      rect(ctx, bx, Math.round(h * 0.74) - bh, 58, bh, i % 2 === 0 ? PAL.DARK : PAL.SLATE_D);
      for (let wy = Math.round(h * 0.74) - bh + 12; wy < Math.round(h * 0.68); wy += 16) {
        for (let wx = bx + 8; wx < bx + 50; wx += 14) {
          rect(ctx, wx, wy, 6, 9, ((wx + wy) % 7 === 0) ? PAL.GOLD : PAL.SLATE_M);
        }
      }
      if (i % 2 === 0) {
        rect(ctx, bx + 52, Math.round(h * 0.40), 3, Math.round(h * 0.36), PAL.INK);
        rect(ctx, bx + 49, Math.round(h * 0.38), 9, 4, PAL.GOLD_HI);
        ditherPoly(ctx, [[bx + 53, Math.round(h * 0.42)], [bx + 26, Math.round(h * 0.80)], [bx + 80, Math.round(h * 0.80)]], PAL.GOLD, 0.18);
      }
    }

    rect(ctx, 0, Math.round(h * 0.74), w, h - Math.round(h * 0.74), PAL.DARK);
    for (let sy = Math.round(h * 0.76); sy < h; sy += 9) line(ctx, 0, sy, w, sy, PAL.SLATE_D, 1);
    for (let px0 = 38; px0 < w; px0 += 92) {
      ellipse(ctx, px0 - (scrollX % 92), Math.round(h * 0.84), 22, 4, PAL.SLATE_M);
      line(ctx, px0 - 10 - (scrollX % 92), Math.round(h * 0.84), px0 + 10 - (scrollX % 92), Math.round(h * 0.84), PAL.MIST, 1);
    }

    if (withCrowd) {
      const crowdXs = [56, 138, 336, 412];
      crowdXs.forEach((cx) => {
        const yBase = Math.round(h * 0.80);
        rect(ctx, cx - 7, yBase - 46, 14, 30, PAL.SLATE_D);
        ellipse(ctx, cx, yBase - 54, 7, 7, PAL.SLATE_D);
        rect(ctx, cx - 5, yBase - 16, 4, 16, PAL.INK);
        rect(ctx, cx + 1, yBase - 16, 4, 16, PAL.INK);
        // Speech noise blocks
        rect(ctx, cx - 10, yBase - 72, 20, 9, PAL.SLATE_L);
        rect(ctx, cx - 7, yBase - 69, 6, 2, PAL.INK);
        rect(ctx, cx + 2, yBase - 69, 6, 2, PAL.INK);
        rect(ctx, cx - 5, yBase - 65, 11, 1, PAL.DARK);
      });
    }
    drawRain(ctx, w, h, frame, 82, PAL.MIST);
  }

  // ==========================================================================
  // 3. MIDNIGHT STUDIO DESK (S09 — Native 480×270 w/ moving window rain shadows!)
  // ==========================================================================
  function bgStudioDesk(ctx, w, h, opts = {}) {
    const { frame = 0 } = opts;
    ditherVGrad(ctx, 0, 0, w, h, [PAL.INK, PAL.DARK, PAL.BLUE_D]);
    for (let x = 0; x < w; x += 36) line(ctx, x, 0, x, h, PAL.INK, 1);

    // Rainy studio window on left
    const wx = 30, wy = 24, ww = 142, wh = 108;
    rect(ctx, wx - 4, wy - 4, ww + 8, wh + 8, PAL.LEATH_D);
    ditherVGrad(ctx, wx, wy, ww, wh, [PAL.DARK, PAL.SLATE_D, PAL.BLUE_D]);
    drawRain(ctx, ww, wh, frame, 36, PAL.MIST, ww);
    rect(ctx, wx + Math.floor(ww / 2) - 2, wy, 4, wh, PAL.LEATH_D);
    rect(ctx, wx, wy + Math.floor(wh / 2) - 2, ww, 4, PAL.LEATH_D);

    // Moving diagonal rain shadow cast across wall from window!
    for (let rs = 0; rs < 6; rs++) {
      const rx = 186 + rs * 22 + ((frame * 2) % 10);
      line(ctx, rx, 36, rx - 14, 134, PAL.DARK, 2);
    }

    // Acoustic foam wall panel on right
    rect(ctx, w - 106, 32, 78, 66, PAL.DARK);
    for (let fx = w - 100; fx < w - 34; fx += 12) {
      for (let fy = 38; fy < 92; fy += 12) rect(ctx, fx, fy, 9, 9, PAL.SLATE_D);
    }

    // Warm desk lamp glow pool illuminating desk, hero & bear!
    const lx = Math.round(w * 0.72), ly = Math.round(h * 0.44);
    ditherPoly(ctx, [[lx, ly], [lx - 118, Math.round(h * 0.85)], [lx + 64, Math.round(h * 0.85)]], PAL.GOLD, 0.28);
    ditherPoly(ctx, [[lx, ly], [lx - 68, Math.round(h * 0.82)], [lx + 36, Math.round(h * 0.82)]], PAL.GOLD_HI, 0.24);
    line(ctx, lx + 20, Math.round(h * 0.76), lx + 26, ly + 6, PAL.SLATE_L, 3);
    line(ctx, lx + 26, ly + 6, lx + 3, ly - 6, PAL.SLATE_L, 3);
    fillPoly(ctx, [[lx - 12, ly + 3], [lx + 12, ly + 3], [lx + 6, ly - 9], [lx - 6, ly - 9]], PAL.OCHRE);
    rect(ctx, lx - 8, ly + 3, 16, 3, PAL.WHITE);

    rect(ctx, 0, Math.round(h * 0.82), w, h - Math.round(h * 0.82), PAL.LEATH_D);
  }

  // ==========================================================================
  // 4. NEWSPAPER REINS SPACE (S11–S14, Native 480×270 + Front/Back Wrapping!)
  // ==========================================================================
  function bgNewspaperReins(ctx, w, h, opts = {}) {
    const { frame = 0, shattered = false, showCrowd = false } = opts;
    ditherVGrad(ctx, 0, 0, w, h, [PAL.SLATE_L, PAL.MIST, PAL.SLATE_L, PAL.SLATE_M]);

    for (let x = 22; x < w; x += 68) {
      line(ctx, x, 0, x, h, PAL.SLATE_M, 1);
      for (let y = 16; y < h - 36; y += 12) {
        rect(ctx, x + 7, y, 40 + ((x + y) % 14), 3, (y % 36 === 0) ? PAL.SLATE_D : PAL.SLATE_L);
      }
    }

    if (!shattered) {
      for (let rx = 30; rx < w; rx += 32) {
        const dropLen = Math.round(h * 0.68 + ((rx * 7) % 34));
        line(ctx, rx, 0, rx, dropLen, PAL.DARK, 2);
      }
    } else {
      const cx = Math.round(w * 0.5), cy = Math.round(h * 0.54);
      for (let a = 0; a < 18; a++) {
        const ang = (a / 18) * Math.PI * 2 + 0.15;
        const rIn = (a % 2 === 0) ? 24 : 34;
        const rOut = (a % 2 === 0) ? Math.round(w * 0.48) : Math.round(w * 0.36);
        line(ctx, cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn,
          cx + Math.cos(ang) * rOut, cy + Math.sin(ang) * rOut,
          a % 2 === 0 ? PAL.GOLD_HI : PAL.GOLD, a % 2 === 0 ? 3 : 1);
      }
      const rng = makeRNG(140 + frame);
      for (let i = 0; i < 48; i++) {
        const fx = Math.floor(rng() * w), fy = Math.floor(rng() * (h - 24));
        const dx = (fx < cx ? -1 : 1) * (7 + (i % 7));
        const dy = (fy < cy ? -1 : 1) * (4 + (i % 5));
        line(ctx, fx, fy, fx + dx, fy + dy, i % 3 === 0 ? PAL.WHITE : (i % 3 === 1 ? PAL.GOLD_HI : PAL.INK), 2);
      }
    }

    if (showCrowd) {
      for (const cx of [58, 422]) {
        const dir = cx < w / 2 ? 1 : -1;
        rect(ctx, cx - 14, h - 114, 28, 84, PAL.DARK);
        ellipse(ctx, cx, h - 128, 13, 13, PAL.DARK);
        line(ctx, cx, h - 96, cx + 38 * dir, h - 108, PAL.INK, 6);
      }
    }
  }

  // ==========================================================================
  // 5. MISTY VILLAGE, MEADOW & LOCKED WARM EAVES (Native 480×270)
  // ==========================================================================
  function bgVillageMeadow(ctx, w, h, opts = {}) {
    const { mode = 'village_meadow', frame = 0, scrollX = 0 } = opts;
    if (mode === 'eaves') {
      // C05 STRICT LOCKED EAVES ON 480×270 (eaves edge x = 232!)
      ditherVGrad(ctx, 0, 0, w, h, [PAL.DARK, PAL.SLATE_D, PAL.SLATE_M]);
      for (let tx = 266; tx < w; tx += 38) {
        ellipse(ctx, tx, 162, 24, 32, PAL.DARK);
        rect(ctx, tx - 3, 180, 6, 52, PAL.INK);
      }
      // Timber house wall on left (x = 0..180)
      rect(ctx, 0, 62, 180, 172, PAL.LEATH_D);
      for (let y = 68; y < 232; y += 14) line(ctx, 0, y, 180, y, PAL.INK, 1);
      // Overhanging roof eaves extending to x = 232
      fillPoly(ctx, [[0, 20], [190, 20], [238, 68], [0, 68]], PAL.INK);
      fillPoly(ctx, [[0, 26], [184, 26], [226, 65], [0, 65]], PAL.SLATE_D);
      // Warm lantern under eaves (x = 202)
      rect(ctx, 200, 68, 9, 13, PAL.GOLD_HI);
      rect(ctx, 202, 71, 5, 7, PAL.WHITE);
      ditherPoly(ctx, [[204, 81], [142, 232], [248, 232]], PAL.GOLD, 0.25);
      // Warm wooden window (x=42..144, y=100..176) with bear_buddy inside!
      rect(ctx, 38, 96, 110, 84, PAL.INK);
      rect(ctx, 42, 100, 102, 76, PAL.GOLD);
      rect(ctx, 48, 106, 90, 64, PAL.GOLD_HI);
      drawCharacter(ctx, { id: 'bear_buddy', x: 93, y: 174, scale: 1, lighting: 'warm_dawn' });
      rect(ctx, 92, 100, 3, 76, PAL.LEATH_D);
      rect(ctx, 42, 136, 102, 3, PAL.LEATH_D);
      // Ground & stone step under eaves (y = 226)
      rect(ctx, 0, 228, w, 42, PAL.DARK);
      rect(ctx, 0, 222, 234, 12, PAL.LEATH_M);
      line(ctx, 0, 222, 234, 222, PAL.OCHRE, 2);
      // Eaves drip line at x = 232
      for (let dy = 74; dy < 226; dy += 28) {
        rect(ctx, 232, dy + ((frame * 6) % 24), 2, 6, PAL.MIST);
      }
      drawRain(ctx, w, h, frame, 90, PAL.MIST);
      return;
    }

    ditherHGrad(ctx, 0, 0, w, Math.round(h * 0.68), [PAL.SLATE_D, PAL.SLATE_M, PAL.OCHRE, PAL.GOLD]);
    fillPoly(ctx, [[0, h], [0, 162], [144, 152], [285, 144], [405, 156], [w, 146], [w, h]], PAL.GREEN_D);
    fillPoly(ctx, [[180, h], [225, 170], [360, 158], [w, 168], [w, h]], PAL.OCHRE);
    const vxOff = -(scrollX % 60);
    for (let i = 0; i < 3; i++) {
      const hx = 18 + i * 56 + vxOff;
      rect(ctx, hx, 138, 44, 52, PAL.SLATE_L);
      fillPoly(ctx, [[hx - 6, 138], [hx + 22, 116], [hx + 50, 138]], PAL.DARK);
      rect(ctx, hx + 15, 154, 12, 12, PAL.GOLD_HI);
    }
    rect(ctx, 0, 200, w, 70, PAL.LEATH_M);
    rect(ctx, 0, 212, w, 24, PAL.LEATH_L);
    if (mode === 'fence_dusk') {
      for (let fx = 14 - (scrollX % 54); fx < w; fx += 54) rect(ctx, fx, 182, 6, 44, PAL.LEATH_D);
      rect(ctx, 0, 192, w, 3, PAL.LEATH_D);
      rect(ctx, 0, 208, w, 3, PAL.LEATH_D);
    } else if (mode === 'creek') {
      ditherHGrad(ctx, 0, 210, w, 36, [PAL.BLUE_D, PAL.BLUE_M, PAL.BLUE_L, PAL.BLUE_M]);
      drawRain(ctx, Math.round(w * 0.5), h, frame, 36, PAL.MIST);
    } else {
      drawRain(ctx, Math.round(w * 0.58), h, frame, 48, PAL.MIST);
    }
  }

  // ==========================================================================
  // 6. 李荣浩「黑马」世界巡回演唱会 5 机位实景舞美引擎 (Native 480×270 HD)
  // 还原真实巡演核心装置：巨型黑马雕塑艺术装置、曲面动态LED巨幕、「黑马镇」
  // 建筑灯架、多层次机械升降延伸 T 台、喷火柱、干冰烟雾与 5 种独立电影透视机位！
  // ==========================================================================
  function drawGiantHorseSculpture(ctx, cx, baseY, scale, rimCol, glowCol) {
    // Monumental faceted architectural Black Horse sculpture (iconic Dark Horse World Tour centerpiece!)
    const s = scale || 1;
    const p = (dx, dy) => [Math.round(cx + dx * s), Math.round(baseY + dy * s)];
    // Sculptural dark metallic pedestal
    fillPoly(ctx, [p(-58, 0), p(58, 0), p(48, -14), p(-48, -14)], PAL.DARK);
    line(ctx, ...p(-48, -14), ...p(48, -14), rimCol, 2);
    // Heroic rearing/striding giant horse faceted body
    fillPoly(ctx, [p(-52, -14), p(-34, -56), p(-10, -70), p(26, -74), p(46, -112), p(66, -104), p(76, -88), p(52, -74), p(44, -44), p(62, -14), p(38, -14), p(24, -42), p(-16, -42), p(-32, -14)], PAL.INK);
    // Faceted metallic dark-slate sculpture planes
    fillPoly(ctx, [p(-30, -52), p(-8, -66), p(22, -68), p(18, -48), p(-18, -46)], PAL.DARK);
    fillPoly(ctx, [p(26, -72), p(46, -108), p(58, -96), p(38, -62)], PAL.DARK);
    // Dramatic architectural backlight rim & glowing sculpture eye!
    line(ctx, ...p(-34, -56), ...p(-10, -70), rimCol, 2);
    line(ctx, ...p(-10, -70), ...p(26, -74), rimCol, 2);
    line(ctx, ...p(26, -74), ...p(46, -112), glowCol, 2);
    line(ctx, ...p(46, -112), ...p(66, -104), glowCol, 2);
    line(ctx, ...p(66, -104), ...p(76, -88), rimCol, 2);
    // Windswept metallic mane blades
    line(ctx, ...p(38, -102), ...p(18, -94), rimCol, 2);
    line(ctx, ...p(32, -92), ...p(12, -84), rimCol, 2);
    px(ctx, ...p(56, -96), PAL.WHITE);
  }

  function drawDryIceMist(ctx, w, h, yBase, frame = 0, col = PAL.MIST) {
    // Organic billowing dry-ice fog rolling across stage floor OVER hero's boots!
    const drift = (frame * 3) % 64;
    for (let x = -32; x < w + 48; x += 42) {
      const cx = x + drift;
      const ry = 10 + ((x * 7) % 8);
      ditherPoly(ctx, [[cx - 28, yBase + 12], [cx - 18, yBase - ry], [cx + 18, yBase - ry - 2], [cx + 30, yBase + 12]], col, 0.30);
      ditherPoly(ctx, [[cx - 16, yBase + 14], [cx - 8, yBase - Math.round(ry * 0.5)], [cx + 12, yBase - Math.round(ry * 0.5)], [cx + 18, yBase + 14]], PAL.WHITE, 0.16);
    }
  }

  function drawPyroFlames(ctx, xs, baseY, frame = 0) {
    // Dramatic concert pyro flame pillars shooting up from stage edge!
    xs.forEach((fx, idx) => {
      const fh = 48 + ((frame * 13 + idx * 19) % 34);
      fillPoly(ctx, [[fx - 12, baseY], [fx - 4, baseY - fh], [fx, baseY - fh - 14], [fx + 4, baseY - fh], [fx + 12, baseY]], PAL.RED_L);
      fillPoly(ctx, [[fx - 7, baseY], [fx, baseY - fh + 4], [fx + 7, baseY]], PAL.GOLD_HI);
      fillPoly(ctx, [[fx - 3, baseY], [fx, baseY - Math.round(fh * 0.55)], [fx + 3, baseY]], PAL.WHITE);
    });
  }

  function bgConcertStage(ctx, w, h, opts = {}) {
    const {
      theme = 'warm_gold', frame = 0, confetti = false, redRibbon = false,
      view = 'tour_main_tstage', // 'tour_main_tstage'|'tour_low_hero'|'tour_diag_band'|'tour_crowd_mist'|'tour_solo_spot'|'old_empty'
      liftPx = 0, pyro = false
    } = opts;

    const T = {
      silhouette:  { sky: PAL.INK, beam1: PAL.INK, beam2: PAL.INK, ledBg: PAL.INK, ledAcc: PAL.DARK, deck: PAL.INK, deckHi: PAL.DARK, crowd: PAL.DARK },
      warm_gold:   { sky: PAL.INK, beam1: PAL.GOLD_HI, beam2: PAL.WHITE, ledBg: PAL.LEATH_D, ledAcc: PAL.GOLD, deck: PAL.DARK, deckHi: PAL.GOLD, crowd: PAL.GOLD_HI },
      red_rock:    { sky: PAL.INK, beam1: PAL.RED_L, beam2: PAL.GOLD_HI, ledBg: PAL.RED_D, ledAcc: PAL.RED_L, deck: PAL.INK, deckHi: PAL.RED_M, crowd: PAL.RED_L },
      soft_gold:   { sky: PAL.INK, beam1: PAL.GOLD, beam2: PAL.MIST, ledBg: PAL.DARK, ledAcc: PAL.GOLD_HI, deck: PAL.DARK, deckHi: PAL.SLATE_L, crowd: PAL.GOLD_HI },
      funk_brass:  { sky: PAL.INK, beam1: PAL.GOLD_HI, beam2: PAL.OCHRE, ledBg: PAL.LEATH_D, ledAcc: PAL.GOLD_HI, deck: PAL.DARK, deckHi: PAL.OCHRE, crowd: PAL.GOLD },
      galaxy_blue: { sky: PAL.INK, beam1: PAL.BLUE_HI, beam2: PAL.GOLD_HI, ledBg: PAL.BLUE_D, ledAcc: PAL.BLUE_L, deck: PAL.DARK, deckHi: PAL.BLUE_L, crowd: PAL.BLUE_HI },
      old_empty:   { sky: PAL.INK, beam1: PAL.SLATE_M, beam2: PAL.SLATE_L, ledBg: PAL.DARK, ledAcc: PAL.SLATE_D, deck: PAL.SLATE_D, deckHi: PAL.SLATE_M, crowd: PAL.INK }
    }[theme] || {};

    rect(ctx, 0, 0, w, h, T.sky);

    // ==================== VIEW 5: SOLO SPOTLIGHT CIRCLE ====================
    if (view === 'tour_solo_spot') {
      // Intimate stadium blackout: single volumetric overhead spotlight cylinder + distant phone flashlights!
      drawStars(ctx, w, Math.round(h * 0.72), 85, 505); // distant stadium stands phone lights
      // Steel truss top edge
      rect(ctx, 0, 0, w, 16, PAL.DARK);
      rect(ctx, 224, 14, 32, 8, PAL.SLATE_L);
      rect(ctx, 228, 20, 24, 3, PAL.WHITE);
      // Crisp overhead volumetric spotlight cylinder bathing hero
      ditherPoly(ctx, [[226, 22], [254, 22], [330, 232], [150, 232]], T.beam1, 0.24);
      ditherPoly(ctx, [[232, 22], [248, 22], [292, 232], [188, 232]], PAL.WHITE, 0.16);
      // Glossy dark stage floor + glowing circular light pool!
      rect(ctx, 0, 198, w, 72, PAL.INK);
      line(ctx, 0, 198, w, 198, PAL.DARK, 2);
      ellipse(ctx, 240, 220, 96, 14, PAL.DARK, T.beam1);
      ellipse(ctx, 240, 220, 62, 8, T.ledBg, PAL.WHITE);
      drawDust(ctx, w, h, frame, 48, T.beam1, 515);
      return;
    }

    // ==================== VIEW 2: LOW-ANGLE HEROIC UP-SHOT ====================
    if (view === 'tour_low_hero') {
      // Dramatic low camera right behind giant wedge monitor looking UP at truss towers & giant Black Horse!
      ditherVGrad(ctx, 0, 0, w, h, [PAL.INK, T.ledBg, PAL.DARK]);
      // Converging perspective steel truss rafters overhead
      fillPoly(ctx, [[0, 0], [180, 0], [116, 84], [0, 56]], PAL.DARK);
      fillPoly(ctx, [[w, 0], [300, 0], [364, 84], [w, 56]], PAL.DARK);
      line(ctx, 0, 56, 116, 84, PAL.SLATE_L, 2);
      line(ctx, w, 56, 364, 84, PAL.SLATE_L, 2);
      // Giant curved LED glow & looming Giant Black Horse Sculpture silhouette behind hero!
      drawGiantHorseSculpture(ctx, 336, 204, 1.15, T.beam1, T.beam2);
      // Radial starburst stadium lighting beams shooting down from top corners
      const sway = Math.round(Math.sin(frame * 0.5) * 16);
      for (const sx of [46, 118, 240, 362, 434]) {
        ditherPoly(ctx, [[sx - 4, 14], [sx + 4, 14], [sx + (240 - sx) * 0.4 + sway + 34, 240], [sx + (240 - sx) * 0.4 + sway - 34, 240]], T.beam1, 0.20);
      }
      // Low stage floor edge + massive foreground angled wedge monitors left & right!
      rect(ctx, 0, 212, w, 58, PAL.INK);
      line(ctx, 0, 212, w, 212, T.deckHi, 2);
      fillPoly(ctx, [[0, 270], [0, 216], [108, 232], [126, 270]], PAL.DARK);
      line(ctx, 0, 216, 108, 232, PAL.SLATE_L, 2);
      fillPoly(ctx, [[w, 270], [w, 216], [372, 232], [354, 270]], PAL.DARK);
      line(ctx, w, 216, 372, 232, PAL.SLATE_L, 2);
      if (pyro) drawPyroFlames(ctx, [72, 408], 212, frame);
      if (confetti) drawDust(ctx, w, h, frame, 76, PAL.GOLD_HI, 318);
      return;
    }

    // ==================== VIEW 3: 45° DIAGONAL BAND & PYRO STAGE ====================
    if (view === 'tour_diag_band') {
      // Dynamic diagonal perspective: angled curved LED screen on left, backlit band & amp wall on right!
      rect(ctx, 0, 0, w, h, PAL.INK);
      // Angled top steel rig
      fillPoly(ctx, [[0, 0], [w, 0], [w, 28], [0, 52]], PAL.DARK);
      line(ctx, 0, 52, w, 28, PAL.SLATE_M, 2);
      // Giant angled curved LED screen on left-center (dynamic animated equalizer / magma / galaxy!)
      fillPoly(ctx, [[16, 62], [294, 42], [294, 178], [16, 196]], T.ledBg);
      line(ctx, 16, 62, 294, 42, T.beam1, 2);
      // Animated vertical soundwave equalizer bars pulsing on LED screen!
      for (let bx = 28; bx < 284; bx += 14) {
        const bh = 28 + ((bx * 7 + frame * 19) % 72);
        rect(ctx, bx, 176 - bh, 8, bh, (bx % 28 === 0) ? T.beam1 : T.ledAcc);
      }
      // Backlit elevated rock band deck & Marshall amp wall on right!
      rect(ctx, 312, 120, 152, 68, PAL.DARK);
      for (let ax = 320; ax < 452; ax += 28) {
        rect(ctx, ax, 126, 24, 28, PAL.INK);
        ellipse(ctx, ax + 12, 140, 7, 7, PAL.SLATE_D, PAL.GOLD);
      }
      // Drummer & brass horn player silhouettes on right riser
      ellipse(ctx, 384, 96, 8, 8, PAL.INK); rect(ctx, 376, 104, 16, 28, PAL.INK);
      if (theme === 'funk_brass') line(ctx, 390, 100, 420, 88, PAL.GOLD_HI, 4);
      else { line(ctx, 362, 114, 406, 114, PAL.GOLD, 2); }
      // Diagonal spotlight shafts sweeping across frame
      ditherPoly(ctx, [[110, 44], [136, 42], [320, 232], [230, 232]], T.beam1, 0.22);
      ditherPoly(ctx, [[320, 34], [344, 32], [180, 232], [100, 232]], T.beam2, 0.18);
      // Diagonal reflective stage floor
      fillPoly(ctx, [[0, 198], [w, 184], [w, 244], [0, 256]], T.deck);
      line(ctx, 0, 198, w, 184, T.deckHi, 2);
      if (pyro) drawPyroFlames(ctx, [86, 332, 438], 192, frame);
      rect(ctx, 0, 242, w, 28, PAL.INK);
      if (confetti) drawDust(ctx, w, h, frame, 72, PAL.GOLD_HI, 422);
      return;
    }

    // ==================== VIEW 1 & VIEW 4: 「黑马镇」MAIN STAGE + GIANT HORSE + ELEVATING T-STAGE ====================
    // 1. Top steel truss rig
    const trussY = Math.round(h * 0.08);
    rect(ctx, 0, 0, w, trussY, PAL.DARK);
    line(ctx, 0, trussY, w, trussY, PAL.SLATE_D, 2);
    for (let tx = 0; tx < w; tx += 24) {
      line(ctx, tx, 0, tx + 12, trussY, PAL.SLATE_M, 1);
      line(ctx, tx + 12, trussY, tx + 24, 0, PAL.SLATE_M, 1);
      rect(ctx, tx + 8, trussY, 8, 6, PAL.SLATE_L);
      if (theme !== 'silhouette') rect(ctx, tx + 9, trussY + 4, 6, 3, T.beam1);
    }

    // 2. Wraparound Curved Main LED Giant Screen + 「黑马镇」Town Silhouettes
    const ledX = Math.round(w * 0.08), ledY = Math.round(h * 0.14);
    const ledW = Math.round(w * 0.84), ledH = Math.round(h * 0.50);
    if (theme !== 'old_empty') {
      rect(ctx, ledX - 3, ledY - 3, ledW + 6, ledH + 6, PAL.SLATE_D);
      rect(ctx, ledX, ledY, ledW, ledH, T.ledBg);
      if (theme !== 'silhouette') {
        if (theme === 'galaxy_blue') {
          ditherVGrad(ctx, ledX, ledY, ledW, ledH, [PAL.INK, PAL.BLUE_D, PAL.BLUE_M, PAL.BLUE_D]);
          drawStars(ctx, ledW - 16, ledH - 16, 64, 660);
        } else if (theme === 'red_rock') {
          ditherVGrad(ctx, ledX, ledY, ledW, ledH, [PAL.INK, PAL.RED_D, PAL.RED_M, PAL.OCHRE]);
        } else {
          ditherVGrad(ctx, ledX, ledY, ledW, ledH, [PAL.DARK, PAL.LEATH_M, PAL.OCHRE, PAL.GOLD]);
        }
        // Dynamic animated LED audio-visualizer wave ribs!
        for (let bx = ledX + 12; bx < ledX + ledW - 12; bx += 16) {
          const bh = 10 + ((bx * 3 + frame * 11) % 28);
          rect(ctx, bx, ledY + ledH - bh, 8, bh, T.ledAcc);
        }
        // 「黑马镇」architectural western-town gable silhouettes flanking LED wings!
        fillPoly(ctx, [[ledX, ledY + ledH], [ledX, ledY + ledH - 42], [ledX + 26, ledY + ledH - 58], [ledX + 54, ledY + ledH - 42], [ledX + 54, ledY + ledH]], PAL.INK);
        fillPoly(ctx, [[ledX + ledW - 54, ledY + ledH], [ledX + ledW - 54, ledY + ledH - 46], [ledX + ledW - 26, ledY + ledH - 64], [ledX + ledW, ledY + ledH - 46], [ledX + ledW, ledY + ledH]], PAL.INK);
        rect(ctx, ledX + 18, ledY + ledH - 28, 8, 10, T.beam1);
        rect(ctx, ledX + ledW - 28, ledY + ledH - 30, 8, 10, T.beam1);

        // ICONIC CENTERPIECE: Giant Sculptural Black Horse Art Installation!
        drawGiantHorseSculpture(ctx, Math.round(w * 0.5), ledY + ledH + 10, 0.92, T.beam1, T.beam2);
      }
    } else {
      rect(ctx, 0, trussY + 4, w, Math.round(h * 0.66), PAL.DARK);
      for (let by = trussY + 14; by < Math.round(h * 0.74); by += 12) line(ctx, 0, by, w, by, PAL.SLATE_D, 1);
    }

    // 3. Matrix Volumetric Spotlight Beams
    if (theme !== 'silhouette') {
      const sway = Math.round(Math.sin(frame * 0.4) * 16);
      [0.10, 0.26, 0.42, 0.58, 0.74, 0.90].forEach((bx, idx) => {
        const sx = Math.round(w * bx);
        const tx = Math.round(w * (idx < 3 ? bx + 0.14 : bx - 0.14)) + sway;
        ditherPoly(ctx, [[sx - 3, trussY + 6], [sx + 3, trussY + 6], [tx + 26, Math.round(h * 0.84)], [tx - 26, Math.round(h * 0.84)]],
          idx % 2 === 0 ? T.beam1 : T.beam2, 0.19);
      });
    }

    // 4. Reflective Curved Main Stage Deck + MULTI-LEVEL ELEVATING T-CATWALK!
    const deckTop = Math.round(h * 0.70);
    const deckBot = Math.round(h * 0.85);
    fillPoly(ctx, [[Math.round(w * 0.04), deckTop], [Math.round(w * 0.96), deckTop], [w, deckBot], [0, deckBot]], T.deck);
    line(ctx, Math.round(w * 0.04), deckTop, Math.round(w * 0.96), deckTop, T.deckHi, 2);
    line(ctx, 0, deckBot, w, deckBot, T.deckHi, 2);

    // Hydraulic Elevating T-Stage Platform (rises dynamically by liftPx!)
    if (theme !== 'old_empty') {
      const pTop = deckBot - 16 - liftPx;
      if (liftPx > 2) {
        // Glowing hydraulic scissor-lift struts under raised catwalk!
        rect(ctx, 198, pTop + 10, 84, liftPx + 8, PAL.INK);
        line(ctx, 202, pTop + 12, 278, deckBot, PAL.SLATE_M, 2);
        line(ctx, 278, pTop + 12, 202, deckBot, PAL.SLATE_M, 2);
      }
      fillPoly(ctx, [[184, pTop], [296, pTop], [312, pTop + 14], [168, pTop + 14]], PAL.DARK);
      line(ctx, 184, pTop, 296, pTop, T.beam1, 2);
      line(ctx, 168, pTop + 14, 312, pTop + 14, T.beam2, 2);
      if (redRibbon) drawRedRibbonProp(ctx, 272, pTop + 8, frame, 20);
    }

    if (pyro && theme !== 'silhouette') drawPyroFlames(ctx, [76, 146, 334, 404], deckTop + 6, frame);

    // 5. Layered Audience Lightstick Sea & Fan Signs
    rect(ctx, 0, deckBot + 1, w, h - deckBot, PAL.INK);
    if (theme !== 'old_empty' && theme !== 'silhouette') {
      const rng = makeRNG(860 + (frame % 3));
      const wave = (frame % 2) ? 3 : -3;
      for (let cx = 8; cx < w - 6; cx += 11) {
        const ch = 11 + Math.floor(rng() * 14);
        ellipse(ctx, cx, h - 5, 6, 6, PAL.DARK);
        line(ctx, cx, h - 10, cx + wave, h - 10 - ch, (cx % 33 === 0) ? T.beam2 : T.crowd, 2);
        px(ctx, cx + wave, h - 11 - ch, PAL.WHITE);
      }
      if (view === 'tour_crowd_mist' || view === 'audience_pov') {
        for (let fx = 22; fx < w; fx += 64) {
          ellipse(ctx, fx, h - 8, 19, 17, PAL.INK);
          rect(ctx, fx + 10, h - 46, 28, 14, PAL.DARK);
          rect(ctx, fx + 12, h - 44, 24, 10, T.beam1);
          rect(ctx, fx + 15, h - 41, 18, 4, PAL.INK);
        }
      }
    }

    if (confetti) {
      const rng = makeRNG(318 + frame * 17);
      for (let i = 0; i < 104; i++) {
        const cx = Math.floor(rng() * w);
        const cy = Math.floor(rng() * (h - 20));
        rect(ctx, cx, cy, 3, 2, i % 3 === 0 ? PAL.WHITE : (i % 2 === 0 ? PAL.GOLD_HI : PAL.GOLD));
      }
    }
  }

  // ==========================================================================
  // 7. STARRY GALAXY NIGHT HILL & VINE SWING (Native 480×270)
  // ==========================================================================
  function bgStarryNight(ctx, w, h, opts = {}) {
    const { mode = 'hill', frame = 0, shootingStar = false } = opts;
    ditherVGrad(ctx, 0, 0, w, h, [PAL.INK, PAL.DARK, PAL.BLUE_D, PAL.SLATE_D]);
    ditherPoly(ctx, [[0, Math.round(h * 0.45)], [w, 0], [w, Math.round(h * 0.34)], [0, Math.round(h * 0.78)]], PAL.BLUE_M, 0.30);
    ditherPoly(ctx, [[0, Math.round(h * 0.56)], [w, Math.round(h * 0.10)], [w, Math.round(h * 0.24)], [0, Math.round(h * 0.68)]], PAL.BLUE_HI, 0.18);
    drawStars(ctx, w, Math.round(h * 0.80), 96, 340);

    if (shootingStar) {
      line(ctx, Math.round(w * 0.32), Math.round(h * 0.18), Math.round(w * 0.68), Math.round(h * 0.30), PAL.BLUE_HI, 2);
      line(ctx, Math.round(w * 0.56), Math.round(h * 0.26), Math.round(w * 0.68), Math.round(h * 0.30), PAL.WHITE, 3);
    }

    if (mode === 'hill') {
      fillPoly(ctx, [[0, h], [0, Math.round(h * 0.80)], [Math.round(w * 0.36), Math.round(h * 0.72)], [Math.round(w * 0.74), Math.round(h * 0.76)], [w, Math.round(h * 0.82)], [w, h]], PAL.INK);
      line(ctx, Math.round(w * 0.36), Math.round(h * 0.72), Math.round(w * 0.74), Math.round(h * 0.76), PAL.BLUE_L, 2);
    } else if (mode === 'swing') {
      // Single unified steel beam + back vine rope + solid wooden swing seat (front rope drawn AFTER character!)
      rect(ctx, 0, 12, w, 9, PAL.DARK);
      line(ctx, 0, 21, w, 21, PAL.SLATE_M, 1);
      const lx = 218, rx = 262;
      line(ctx, lx, 21, lx, 198, PAL.LEATH_L, 3);
      line(ctx, rx, 21, rx, 198, PAL.LEATH_L, 3);
      for (let vy = 28; vy < 194; vy += 11) {
        rect(ctx, lx - 4 + ((vy / 11) & 1) * 5, vy, 5, 4, PAL.GREEN_M);
        px(ctx, lx - 3 + ((vy / 11) & 1) * 5, vy, PAL.GREEN_L);
        rect(ctx, rx - 4 + ((vy / 11) & 1) * 5, vy + 4, 5, 4, PAL.GREEN_M);
        px(ctx, rx - 3 + ((vy / 11) & 1) * 5, vy + 4, PAL.GREEN_L);
      }
      rect(ctx, lx - 10, 194, (rx - lx) + 20, 8, PAL.INK);
      rect(ctx, lx - 8, 196, (rx - lx) + 16, 4, PAL.OCHRE);
    } else if (mode === 'dawn_sky') {
      ditherVGrad(ctx, 0, Math.round(h * 0.56), w, h - Math.round(h * 0.56), [PAL.BLUE_D, PAL.SLATE_M, PAL.OCHRE, PAL.GOLD, PAL.GOLD_HI]);
      drawStars(ctx, w, Math.round(h * 0.58), 76, 760);
    }
  }

  // ==========================================================================
  // 8. SUNLIT ROOFTOP REHEARSAL SPACE (Native 480×270)
  // ==========================================================================
  function bgSunlitRooftop(ctx, w, h, opts = {}) {
    const { frame = 0, scrollX = 0, gridMode = 'none' } = opts;
    ditherVGrad(ctx, 0, 0, w, Math.round(h * 0.68), [PAL.BLUE_M, PAL.BLUE_L, PAL.BLUE_HI, PAL.GOLD_HI]);
    drawCumulus(ctx, Math.round(w * 0.24), Math.round(h * 0.22), 78, 26, PAL.WHITE, PAL.MIST, PAL.SLATE_L);
    drawCumulus(ctx, Math.round(w * 0.78), Math.round(h * 0.18), 70, 22, PAL.WHITE, PAL.GOLD_HI, PAL.GOLD);

    for (let i = 0; i < 12; i++) {
      const bx = i * 48 - (scrollX % 48);
      const bh = 28 + ((i * 31) % 44);
      rect(ctx, bx, Math.round(h * 0.68) - bh, 42, bh, PAL.SLATE_M);
      for (let wy = Math.round(h * 0.68) - bh + 6; wy < Math.round(h * 0.65); wy += 10) {
        rect(ctx, bx + 6, wy, 6, 4, PAL.SLATE_L);
        rect(ctx, bx + 20, wy, 6, 4, PAL.SLATE_L);
      }
    }

    const railY = Math.round(h * 0.64);
    rect(ctx, 0, railY, w, 3, PAL.SLATE_D);
    rect(ctx, 0, railY + 18, w, 3, PAL.SLATE_D);
    for (let rx = 18 - (scrollX % 48); rx < w; rx += 48) rect(ctx, rx, railY, 3, 34, PAL.DARK);
    drawRedRibbonProp(ctx, Math.round(w * 0.74) - (scrollX % 80), railY + 3, frame, 18);

    // Stacked red/white guitar amps
    rect(ctx, 26, Math.round(h * 0.56), 44, 52, PAL.INK);
    rect(ctx, 29, Math.round(h * 0.58), 38, 20, PAL.RED_M);
    rect(ctx, 29, Math.round(h * 0.68), 38, 28, PAL.DARK);
    rect(ctx, 32, Math.round(h * 0.70), 32, 22, PAL.SLATE_D);
    rect(ctx, 35, Math.round(h * 0.60), 26, 4, PAL.WHITE);

    rect(ctx, 0, Math.round(h * 0.76), w, h - Math.round(h * 0.76), PAL.SLATE_L);
    line(ctx, 0, Math.round(h * 0.76), w, Math.round(h * 0.76), PAL.WHITE, 2);
    for (let cx = 36 - (scrollX % 72); cx < w; cx += 72) line(ctx, cx, Math.round(h * 0.76), cx - 26, h, PAL.SLATE_M, 1);

    if (gridMode === 'cage') {
      for (let gx = 28; gx < w; gx += 38) line(ctx, gx, 0, gx, h - 24, PAL.SLATE_D, 1);
      for (let gy = 26; gy < h - 28; gy += 32) line(ctx, 0, gy, w, gy, PAL.SLATE_D, 1);
    } else if (gridMode === 'shatter') {
      const rng = makeRNG(450 + frame);
      for (let i = 0; i < 70; i++) {
        const sx = Math.floor(rng() * w), sy = Math.floor(rng() * (h - 28));
        rect(ctx, sx, sy, 4, 3, i % 2 === 0 ? PAL.GOLD_HI : PAL.WHITE);
        line(ctx, sx, sy, sx + 8, sy - 5, PAL.SLATE_D, 1);
      }
    }
  }

  // ==========================================================================
  // 9. COLD RAIN STATION BENCH (Native 480×270)
  // ==========================================================================
  function bgRainStation(ctx, w, h, opts = {}) {
    const { frame = 0 } = opts;
    ditherVGrad(ctx, 0, 0, w, h, [PAL.DARK, PAL.SLATE_D, PAL.SLATE_M]);
    rect(ctx, 0, 20, w, 18, PAL.INK);
    rect(ctx, 0, 38, w, 4, PAL.SLATE_L);
    rect(ctx, 50, 42, 8, 182, PAL.DARK);
    rect(ctx, w - 58, 42, 8, 182, PAL.DARK);
    rect(ctx, 144, 40, 192, 4, PAL.MIST);
    rect(ctx, 0, 218, w, 52, PAL.DARK);
    line(ctx, 0, 218, w, 218, PAL.GOLD, 2);
    // Solid iron bench centered at x=240, seat y=198 (physical support!)
    rect(ctx, 170, 182, 140, 9, PAL.SLATE_D);
    rect(ctx, 170, 196, 140, 8, PAL.SLATE_L);
    rect(ctx, 182, 204, 6, 20, PAL.INK);
    rect(ctx, 292, 204, 6, 20, PAL.INK);
    // Old acoustic guitar case resting right beside hero on the bench!
    rect(ctx, 266, 178, 18, 20, PAL.LEATH_D);
    rect(ctx, 268, 180, 14, 16, PAL.LEATH_M);
    rect(ctx, 272, 175, 6, 3, PAL.GOLD);
    drawRain(ctx, w, h, frame, 76, PAL.MIST);
  }

  // ==========================================================================
  // 10. BACKSTAGE CORRIDOR & 11. HIGHWAY STORM (Native 480×270)
  // ==========================================================================
  function bgBackstageCorridor(ctx, w, h) {
    rect(ctx, 0, 0, w, h, PAL.INK);
    fillPoly(ctx, [[0, 0], [162, 50], [162, 218], [0, h]], PAL.DARK);
    fillPoly(ctx, [[w, 0], [318, 50], [318, 218], [w, h]], PAL.DARK);
    for (let i = 0; i < 4; i++) {
      const y = 12 + i * 10;
      line(ctx, i * 36, y, w - i * 36, y, PAL.SLATE_D, 2);
    }
    ditherVGrad(ctx, 162, 50, 156, 168, [PAL.BLUE_L, PAL.BLUE_HI, PAL.WHITE, PAL.BLUE_HI]);
    ditherPoly(ctx, [[162, 218], [318, 218], [396, h], [84, h]], PAL.BLUE_HI, 0.35);
    for (let s = 0; s < 5; s++) {
      const sy = 218 + s * 9;
      line(ctx, 156 - s * 15, sy, 324 + s * 15, sy, PAL.SLATE_M, 1);
    }
  }

  function bgHighwayStorm(ctx, w, h) {
    ditherVGrad(ctx, 0, 0, w, 162, [PAL.INK, PAL.DARK, PAL.RED_D, PAL.OCHRE, PAL.GOLD]);
    ellipse(ctx, 240, 152, 34, 20, PAL.RED_L);
    ellipse(ctx, 240, 156, 18, 12, PAL.GOLD_HI);
    drawCumulus(ctx, 96, 52, 92, 26, PAL.SLATE_D, PAL.DARK, PAL.INK);
    drawCumulus(ctx, 384, 46, 86, 26, PAL.SLATE_D, PAL.DARK, PAL.INK);
    rect(ctx, 0, 162, w, 108, PAL.LEATH_D);
    fillPoly(ctx, [[220, 162], [260, 162], [402, h], [78, h]], PAL.DARK);
    line(ctx, 220, 162, 78, h, PAL.SLATE_M, 2);
    line(ctx, 260, 162, 402, h, PAL.SLATE_M, 2);
    for (let y = 172; y < h; y += 18) rect(ctx, 238, y, 4, 9, PAL.GOLD);
  }

  // ==========================================================================
  // 12A. REDESIGNED S02 (0:04): ARTISTIC CURVED ACOUSTIC GUITAR & SCULPTED HAND!
  // Native 480×270: organic curved dreadnought body, rosewood bridge & 6 pins,
  // double-ring rosette, tortoise pickguard, pearl fret dots, sculpted hand w/
  // thumb + index pinching pick & curled lower fingers casting soft shadow!
  // ==========================================================================
  function drawMacroAcousticGuitar(ctx, w, h, frame = 0) {
    // Warm sunlit mahogany & dawn atmospheric backdrop
    ditherVGrad(ctx, 0, 0, w, h, [PAL.INK, PAL.LEATH_D, PAL.LEATH_M, PAL.LEATH_D]);
    // Diagonal golden dawn sunbeam across top-right
    ditherPoly(ctx, [[180, 0], [480, 0], [480, 170], [40, 270]], PAL.GOLD, 0.14);

    // 1. GRACEFUL CURVED DREADNOUGHT BODY (Organic upper bout, waist & lower bout — NO sharp rectangle!)
    // Mahogany bevel rim
    ellipse(ctx, 76, 164, 152, 122, PAL.LEATH_D, PAL.INK);
    ellipse(ctx, 214, 134, 114, 94, PAL.LEATH_D, PAL.INK);
    // Warm spruce soundboard top with subtle wood-grain lines
    ellipse(ctx, 74, 162, 142, 112, PAL.OCHRE, PAL.LEATH_L);
    ellipse(ctx, 212, 132, 106, 86, PAL.OCHRE, PAL.LEATH_L);
    ellipse(ctx, 82, 158, 132, 102, PAL.GOLD);
    ellipse(ctx, 208, 132, 98, 78, PAL.GOLD);
    // Subtle organic spruce wood grain lines angled along body
    for (let gy = 54; gy < 252; gy += 7) {
      if (gy % 14 === 0) line(ctx, 0, gy + 12, 290, gy - 32, PAL.OCHRE, 1);
    }
    // Warm sunlight sheen on upper soundboard
    ditherPoly(ctx, [[10, 62], [280, 22], [300, 110], [20, 154]], PAL.GOLD_HI, 0.28);

    // 2. TEARDROP TORTOISESHELL PICKGUARD beneath soundhole
    ellipse(ctx, 222, 186, 46, 26, PAL.TORTOISE, PAL.LEATH_D);
    ellipse(ctx, 214, 180, 34, 18, PAL.RED_D);
    // Specular tortoiseshell flecks
    px(ctx, 204, 176, PAL.GOLD); px(ctx, 226, 184, PAL.OCHRE); px(ctx, 240, 178, PAL.GOLD);

    // 3. ORNATE DOUBLE-RING INLAID ROSETTE & DARK SOUNDHOLE (center 196, 128)
    ellipse(ctx, 196, 128, 56, 56, PAL.GOLD_HI, PAL.LEATH_D);
    ellipse(ctx, 196, 128, 52, 52, PAL.OCHRE, PAL.LEATH_D);
    ellipse(ctx, 196, 128, 48, 48, PAL.GOLD_HI, PAL.INK);
    ellipse(ctx, 196, 128, 44, 44, PAL.INK);
    // Interior wooden bracing shadow inside soundhole
    rect(ctx, 162, 114, 68, 4, PAL.LEATH_D);
    rect(ctx, 162, 144, 68, 4, PAL.LEATH_D);

    // 4. ROSEWOOD BRIDGE + IVORY SADDLE + 6 IVORY BRIDGE PINS (on left of soundhole!)
    fillPoly(ctx, [[36, 108], [76, 100], [92, 196], [52, 204]], PAL.INK);
    fillPoly(ctx, [[39, 110], [73, 103], [88, 193], [54, 200]], PAL.LEATH_D);
    line(ctx, 64, 108, 80, 194, PAL.WHITE, 3); // ivory saddle!
    for (let s = 0; s < 6; s++) {
      const py = 116 + s * 13;
      const px0 = 51 + Math.round(s * 2.2);
      ellipse(ctx, px0, py, 3, 3, PAL.WHITE, PAL.INK);
    }

    // 5. ROSEWOOD FRETBOARD extending cleanly upper-right + BRASS FRETS + PEARL INLAY DOTS!
    fillPoly(ctx, [[226, 86], [480, 34], [480, 108], [238, 158]], PAL.INK);
    fillPoly(ctx, [[229, 89], [480, 38], [480, 104], [240, 154]], PAL.LEATH_D);
    line(ctx, 229, 89, 480, 38, PAL.LEATH_L, 2); // neck binding edge
    for (let i = 0; i < 8; i++) {
      const fx = 252 + i * 30;
      const fy = Math.round(85 - i * 6.2);
      line(ctx, fx, fy, fx + 12, fy + 64, PAL.GOLD_HI, 2);
      if (i === 1 || i === 3 || i === 5) {
        ellipse(ctx, fx + 20, fy + 30, 3, 3, PAL.WHITE); // pearl inlay dots!
      }
    }

    // 6. SIX SHIMMERING DADGAD STEEL STRINGS anchored into bridge pins!
    const strumOff = (frame % 3 === 0) ? 2 : (frame % 3 === 1 ? -1 : 0);
    for (let s = 0; s < 6; s++) {
      const yL = 116 + s * 13;
      const xL = 56 + Math.round(s * 2.2);
      const yR = 44 + s * 11;
      const vib = ((frame + s) % 2 === 0) ? 1 : 0;
      line(ctx, xL, yL, 480, yR + vib, s < 3 ? PAL.GOLD_HI : PAL.WHITE, s < 2 ? 2 : 1);
    }

    // 7. GRACEFUL SLENDER ANATOMICAL STRUMMING HAND (Soft SKIN_D creases, tapered curved fingers!)
    ditherPoly(ctx, [[86, 270], [134, 156], [214, 146], [226, 208], [174, 270]], PAL.LEATH_D, 0.38);
    // Rolled sage-cream shirt cuff & slender silver bracelet entering gracefully from lower-left
    fillPoly(ctx, [[58, 270], [108, 192], [160, 218], [130, 270]], PAL.SAGE);
    fillPoly(ctx, [[58, 270], [108, 192], [122, 199], [78, 270]], PAL.WHITE);
    line(ctx, 58, 270, 108, 192, PAL.SLATE_D, 2);
    line(ctx, 130, 270, 160, 218, PAL.SLATE_D, 2);
    line(ctx, 107, 193, 158, 218, PAL.SLATE_L, 4);
    line(ctx, 111, 194, 153, 215, PAL.WHITE, 2);

    const hy = 152 + strumOff * 3;
    // Seamless slender wrist + softly arched dorsal hand (sculpted tendons & warm underside)
    fillPoly(ctx, [[108, 194], [128, hy + 16], [156, hy], [184, hy - 3], [192, hy + 18], [172, hy + 42], [154, 218]], PAL.SKIN_L);
    fillPoly(ctx, [[124, hy + 15], [156, hy + 2], [182, hy - 1], [178, hy + 12], [136, hy + 27]], PAL.SKIN_HI);
    fillPoly(ctx, [[134, hy + 32], [180, hy + 24], [172, hy + 42], [154, 218]], PAL.SKIN_M);
    // Delicate dorsal hand tendon lines + warm exterior contour (zero heavy black outlines!)
    line(ctx, 142, hy + 18, 174, hy + 9, PAL.SKIN_M, 1);
    line(ctx, 146, hy + 25, 170, hy + 20, PAL.SKIN_M, 1);
    line(ctx, 108, 194, 128, hy + 16, PAL.SKIN_D, 1);
    line(ctx, 128, hy + 16, 156, hy, PAL.SKIN_D, 1);
    line(ctx, 154, 218, 172, hy + 42, PAL.SKIN_D, 2);

    // Slender, organically curved cascading lower fingers (gracefully tapered tips!)
    // Middle finger (slimmer 9px profile, curved tip, subtle knuckle highlight)
    fillPoly(ctx, [[178, hy + 6], [204, hy + 11], [216, hy + 17], [214, hy + 22], [202, hy + 21], [175, hy + 16]], PAL.SKIN_L);
    line(ctx, 180, hy + 8, 211, hy + 16, PAL.SKIN_HI, 2);
    line(ctx, 178, hy + 6, 204, hy + 11, PAL.SKIN_D, 1);
    line(ctx, 175, hy + 16, 212, hy + 22, PAL.SKIN_D, 1);
    rect(ctx, 210, hy + 17, 4, 3, PAL.WHITE);
    // Ring finger (gracefully tucked below middle)
    fillPoly(ctx, [[172, hy + 17], [198, hy + 23], [207, hy + 29], [205, hy + 34], [194, hy + 33], [168, hy + 26]], PAL.SKIN_L);
    line(ctx, 174, hy + 19, 202, hy + 28, PAL.SKIN_HI, 2);
    line(ctx, 168, hy + 26, 204, hy + 34, PAL.SKIN_D, 1);
    rect(ctx, 201, hy + 29, 3, 2, PAL.SKIN_HI);
    // Pinky finger (delicately shorter & softly shadowed)
    fillPoly(ctx, [[165, hy + 27], [186, hy + 33], [193, hy + 38], [190, hy + 42], [182, hy + 41], [160, hy + 35]], PAL.SKIN_M);
    line(ctx, 167, hy + 29, 189, hy + 37, PAL.SKIN_L, 2);
    line(ctx, 160, hy + 35, 189, hy + 42, PAL.SKIN_D, 1);

    // Curved Index finger behind pick + Ruby teardrop pick + Graceful slender opposing Thumb!
    fillPoly(ctx, [[172, hy - 5], [202, hy - 11], [206, hy - 4], [176, hy + 4]], PAL.SKIN_M);
    line(ctx, 172, hy - 5, 202, hy - 11, PAL.SKIN_D, 1);
    fillPoly(ctx, [[199, hy - 14], [218, hy - 2], [199, hy + 7]], PAL.RED_L);
    line(ctx, 199, hy - 14, 218, hy - 2, PAL.RED_HI, 2);
    line(ctx, 218, hy - 2, 199, hy + 7, PAL.RED_D, 2);
    // Slender sculpted thumb arching smoothly over pick
    fillPoly(ctx, [[140, hy + 6], [168, hy - 9], [199, hy - 13], [204, hy - 7], [196, hy - 2], [156, hy + 13]], PAL.SKIN_L);
    fillPoly(ctx, [[148, hy + 3], [171, hy - 7], [196, hy - 10], [194, hy - 6], [156, hy + 6]], PAL.SKIN_HI);
    line(ctx, 140, hy + 6, 168, hy - 9, PAL.SKIN_D, 1);
    line(ctx, 168, hy - 9, 199, hy - 13, PAL.SKIN_D, 1);
    line(ctx, 156, hy + 13, 196, hy - 2, PAL.SKIN_D, 1);
    rect(ctx, 196, hy - 11, 4, 3, PAL.WHITE);

    if (frame % 2 === 0) {
      px(ctx, 218, hy - 2, PAL.WHITE);
      px(ctx, 216, hy - 5, PAL.GOLD_HI); px(ctx, 220, hy + 1, PAL.GOLD_HI);
    }

    drawDust(ctx, w, h, frame, 42, PAL.GOLD_HI, 202);
  }

  // ==========================================================================
  // 12B. REDESIGNED S38 (1:35): ZERO-CLIPPING SCULPTED HAND GRIPPING SILVER MIC!
  // Layer 1: Recessed rooftop railing + knotted flowing red ribbon in background
  // Layer 2: Wrist & palm base entering from bottom-left (mic exits cleanly below palm!)
  // Layer 3: Tapered sparkling diamond silver mic nestled INSIDE palm cradle
  // Layer 4: Sculpted opposing thumb + 4 rounded tapered fingers wrapping OVER mic!
  // ==========================================================================
  function drawMacroSilverMic(ctx, w, h, frame = 0) {
    // 1. Rich sunlit rooftop sky + layered warm clouds + city skyline in background
    ditherVGrad(ctx, 0, 0, w, h, [PAL.BLUE_M, PAL.BLUE_L, PAL.BLUE_HI, PAL.GOLD_HI]);
    drawCumulus(ctx, 376, 54, 72, 22, PAL.WHITE, PAL.GOLD_HI, PAL.GOLD);
    drawCumulus(ctx, 110, 62, 58, 18, PAL.WHITE, PAL.MIST, PAL.SLATE_L);
    // Distant city buildings along lower horizon
    for (let i = 0; i < 10; i++) {
      const bx = i * 52, bh = 28 + ((i * 23) % 38);
      rect(ctx, bx, 196 - bh, 44, bh + 74, PAL.SLATE_M);
      for (let wy = 202 - bh; wy < 192; wy += 10) rect(ctx, bx + 8, wy, 8, 4, PAL.SLATE_L);
    }

    // 2. Recessed rooftop steel railing (y = 178) & knotted flowing red silk ribbon!
    rect(ctx, 0, 178, w, 6, PAL.SLATE_D);
    rect(ctx, 0, 178, w, 2, PAL.MIST);
    rect(ctx, 82, 178, 8, 92, PAL.DARK);
    // Knotted red silk ribbon tied neatly around post, two soft ribbons fluttering left!
    ellipse(ctx, 86, 181, 8, 7, PAL.RED_M, PAL.RED_D);
    const wv = (frame % 2) ? 3 : -2;
    line(ctx, 80, 179, 44, 164 + wv, PAL.RED_M, 7);
    line(ctx, 44, 164 + wv, 10, 176 - wv, PAL.RED_L, 5);
    line(ctx, 80, 183, 48, 194 - wv, PAL.RED_D, 5);
    line(ctx, 48, 194 - wv, 18, 206 + wv, PAL.RED_M, 3);

    // 3. LAYER 1 (BEHIND MIC): Seamless Forearm, Wrist & Curved Palm (ZERO internal wrist seam!)
    fillPoly(ctx, [[104, 270], [186, 178], [218, 152], [254, 154], [262, 192], [234, 206], [174, 270]], PAL.SKIN_M);
    fillPoly(ctx, [[114, 270], [192, 182], [220, 155], [250, 158], [256, 190], [228, 204], [164, 270]], PAL.SKIN_L);
    fillPoly(ctx, [[122, 270], [196, 184], [224, 160], [236, 168], [212, 198], [144, 270]], PAL.SKIN_HI);
    line(ctx, 104, 270, 186, 178, PAL.SKIN_D, 1);
    line(ctx, 186, 178, 218, 152, PAL.SKIN_D, 1);
    line(ctx, 174, 270, 234, 206, PAL.SKIN_D, 1);
    line(ctx, 234, 206, 260, 192, PAL.SKIN_D, 1);

    // 4. LAYER 2 (NESTLED INSIDE PALM): Sparkling Diamond Silver Microphone!
    fillPoly(ctx, [[232, 218], [250, 224], [306, 98], [282, 90]], PAL.INK);
    fillPoly(ctx, [[235, 216], [248, 221], [303, 99], [285, 92]], PAL.SLATE_L);
    fillPoly(ctx, [[240, 217], [247, 220], [301, 100], [292, 96]], PAL.MIST);
    line(ctx, 244, 216, 297, 98, PAL.WHITE, 2);
    fillPoly(ctx, [[233, 218], [249, 224], [246, 232], [230, 226]], PAL.DARK);
    for (let s = 0; s < 6; s++) {
      px(ctx, 276 + s * 3, 126 - s * 5, PAL.WHITE);
      px(ctx, 282 + s * 2, 118 - s * 4, PAL.GOLD_HI);
    }
    ellipse(ctx, 304, 68, 28, 28, PAL.SLATE_L, PAL.INK);
    ellipse(ctx, 301, 65, 24, 24, PAL.MIST);
    ellipse(ctx, 296, 58, 14, 14, PAL.WHITE);
    line(ctx, 278, 60, 330, 78, PAL.SLATE_D, 4);
    line(ctx, 278, 60, 330, 78, PAL.WHITE, 1);
    for (let g = -18; g <= 18; g += 7) line(ctx, 284, 68 + g, 324, 68 + g, PAL.SLATE_M, 1);
    const spX = 290, spY = 50;
    line(ctx, spX - 5, spY, spX + 5, spY, PAL.WHITE, 1);
    line(ctx, spX, spY - 5, spX, spY + 5, PAL.WHITE, 1);

    // 5. LAYER 3 (OVER FRONT OF MIC SHAFT): Slender Angled Sculpted Thumb & 4 Organic Curled Fingers!
    // Seamless curved thumb arching naturally along left bevel of mic
    fillPoly(ctx, [[220, 176], [250, 136], [274, 126], [282, 134], [269, 146], [238, 184]], PAL.SKIN_L);
    fillPoly(ctx, [[226, 169], [253, 138], [274, 129], [275, 134], [244, 172]], PAL.SKIN_HI);
    line(ctx, 220, 176, 250, 136, PAL.SKIN_D, 1);
    line(ctx, 250, 136, 274, 126, PAL.SKIN_D, 1);
    line(ctx, 238, 184, 269, 146, PAL.SKIN_D, 1);
    // 4 slender diagonally angled fingers wrapping organically around mic shaft!
    const fingers = [
      { y: 132, x0: 266, x1: 300, h: 10 }, // index
      { y: 145, x0: 261, x1: 299, h: 10 }, // middle
      { y: 158, x0: 256, x1: 292, h: 10 }, // ring
      { y: 170, x0: 251, x1: 282, h: 9 }   // pinky
    ];
    fingers.forEach((fg, idx) => {
      fillPoly(ctx, [
        [fg.x0, fg.y + 5],
        [fg.x1 - 5, fg.y - 1],
        [fg.x1, fg.y + 3],
        [fg.x1 - 4, fg.y + fg.h - 1],
        [fg.x0 - 2, fg.y + fg.h + 4]
      ], idx === 3 ? PAL.SKIN_M : PAL.SKIN_L);
      line(ctx, fg.x0 + 2, fg.y + 5, fg.x1 - 6, fg.y + 1, PAL.SKIN_HI, 2);
      line(ctx, fg.x0, fg.y + fg.h + 2, fg.x1 - 5, fg.y + fg.h - 2, PAL.SKIN_M, 2);
      line(ctx, fg.x0 - 1, fg.y + fg.h + 4, fg.x1 - 4, fg.y + fg.h - 1, PAL.SKIN_D, 1);
      rect(ctx, fg.x1 - 6, fg.y + 2, 3, 3, PAL.SKIN_HI);
    });
  }

  function drawEndingTitleCard(ctx, w, h) {
    // Crisp minimalist pixel-art signature plate in open top-left starry sky (zero overlap with horse or sun!)
    const bx = 18, by = 18;
    rect(ctx, bx - 2, by - 2, 152, 34, PAL.INK);
    rect(ctx, bx, by, 148, 30, PAL.DARK);
    line(ctx, bx, by, bx + 148, by, PAL.GOLD_HI, 2);
    line(ctx, bx, by + 30, bx + 148, by + 30, PAL.GOLD, 1);
    // Tiny galloping horse emblem on left of badge
    fillPoly(ctx, [[bx + 8, by + 22], [bx + 14, by + 13], [bx + 22, by + 11], [bx + 26, by + 6], [bx + 30, by + 9], [bx + 24, by + 18], [bx + 26, by + 22]], PAL.GOLD_HI);
    // Crisp typography drawn cleanly on pixel canvas (pixelated crisp)
    ctx.fillStyle = PAL.WHITE;
    ctx.font = 'bold 13px "Microsoft YaHei", sans-serif';
    ctx.fillText('黑马 · 李荣浩', bx + 38, by + 15);
    ctx.fillStyle = PAL.GOLD_HI;
    ctx.font = 'bold 8px Consolas, monospace';
    ctx.fillText('THE DARK HORSE', bx + 38, by + 25);
  }

  function drawMacroWhipSlash(ctx, w, h, twin = false) {
    rect(ctx, 0, 0, w, h, PAL.INK);
    line(ctx, Math.round(w * 0.90), 16, Math.round(w * 0.10), Math.round(h * 0.85), PAL.RED_D, 18);
    line(ctx, Math.round(w * 0.90), 16, Math.round(w * 0.10), Math.round(h * 0.85), PAL.RED_L, 9);
    line(ctx, Math.round(w * 0.90), 16, Math.round(w * 0.10), Math.round(h * 0.85), PAL.GOLD_HI, 4);
    line(ctx, Math.round(w * 0.90), 16, Math.round(w * 0.10), Math.round(h * 0.85), PAL.WHITE, 2);
    if (twin) {
      line(ctx, Math.round(w * 0.84), 66, Math.round(w * 0.22), Math.round(h * 0.87), PAL.RED_M, 10);
      line(ctx, Math.round(w * 0.84), 66, Math.round(w * 0.22), Math.round(h * 0.87), PAL.GOLD_HI, 3);
    }
    for (let i = 0; i < 22; i++) {
      const sx = 72 + i * 16, sy = 216 - i * 9;
      rect(ctx, sx + ((i % 2) ? 14 : -18), sy + ((i % 3) ? 7 : -8), 9, 2, i % 2 ? PAL.GOLD_HI : PAL.RED_L);
    }
  }

  function applyBayerFade(ctx, w, h, amount) {
    if (amount <= 0) return;
    ctx.fillStyle = PAL.INK;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (BAYER4[y & 3][x & 3] < amount) ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  global.MV_ENGINE = {
    PAL, BAYER4, makeRNG, px, rect, line, limb, ellipse, fillPoly, ditherPoly,
    ditherVGrad, ditherHGrad, drawSplitLR, drawSplitTB,
    drawFloorReflection, drawForegroundGrass, drawForegroundCommuters,
    drawDryIceMist, drawPyroFlames, drawGiantHorseSculpture, drawEndingTitleCard,
    drawRain, drawDust, drawStars, drawCumulus, drawRedRibbonProp, applyBayerFade,
    bgCliffDawn, bgRainAlley, bgStudioDesk, bgNewspaperReins, bgVillageMeadow,
    bgConcertStage, bgStarryNight, bgSunlitRooftop, bgRainStation,
    bgBackstageCorridor, bgHighwayStorm,
    drawMacroAcousticGuitar, drawMacroWhipSlash, drawMacroSilverMic
  };
})(window);
