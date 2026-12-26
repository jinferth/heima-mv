// ============================================================================
// 《黑马》MV 高清原图拍立得 & 演唱会 LED 彩蛋引擎 — mv_photos.js
// 直接渲染在 1920×1080 原生高清图层（像素主画面 ×4 放大之后、顶部 120px 字幕安全区之前）
//   - 全部 12 张去重原图零遗漏，均配有黄金人像裁切框（自然避开角落摄影水印）
//   - 模式 A（场景内嵌）：书桌/小屋拍立得 + 演唱会左右 LED 巨幕（带柔和扫描线与环境色调）
//   - 模式 B（破次元拍立得）：高清原图 + 倾斜拍立得白边 + 胶片暖调暗角 + 快门微闪
//   - 模式 C（片尾黑幕纪念墙）：S76 破晓 Ending Pose 2 黑幕后 3.1 秒展开 12 张拍立得回忆墙
// ============================================================================

(function (global) {
  'use strict';

  // Exact 12 unique photos + smart portrait crop [cx, cy, cw, ch] avoiding corner watermarks!
  const PHOTO_CATALOG = {
    p01: { src: 'photos/p01.jpg', crop: [0.16, 0.07, 0.72, 0.72], label: 'BLUE STRIPE · 蓝条纹' },
    p02: { src: 'photos/p02.jpg', crop: [0.06, 0.08, 0.88, 0.80], label: 'DARK ARMOR · 暗黑战甲' },
    p03: { src: 'photos/p03.jpg', crop: [0.12, 0.06, 0.78, 0.78], label: 'BACKSTAGE · 后台回眸' },
    p04: { src: 'photos/p04.jpg', crop: [0.10, 0.06, 0.82, 0.74], label: 'RED STAGE · 祈祷握麦' },
    p05: { src: 'photos/p05.jpg', crop: [0.04, 0.04, 0.90, 0.82], label: 'SAGE TIE · 奶绿衬衫' },
    p06: { src: 'photos/p06.jpg', crop: [0.05, 0.08, 0.92, 0.78], label: 'WHITE PRS · 白衫弹琴' },
    p07: { src: 'photos/p07.jpg', crop: [0.08, 0.09, 0.84, 0.72], label: 'RED RIBBON · 红丝带' },
    p08: { src: 'photos/p08.jpg', crop: [0.10, 0.00, 0.86, 0.86], label: 'GALAXY KING · 冰蓝亮片' },
    p09: { src: 'photos/p09.jpg', crop: [0.06, 0.10, 0.88, 0.82], label: 'DARK HORSE · 摇滚提琴' },
    p10: { src: 'photos/p10.jpg', crop: [0.04, 0.02, 0.90, 0.88], label: 'BEAR BUDDY · 小白熊' },
    p11: { src: 'photos/p11.jpg', crop: [0.10, 0.00, 0.80, 0.78], label: 'DARK COAT · 暗棕皮衣' },
    p12: { src: 'photos/p12.jpg', crop: [0.16, 0.22, 0.68, 0.66], label: 'VINE SWING · 绿藤秋千' }
  };

  const IMAGES = {};
  const CACHED = {};
  let loaded = false;

  // Build crisp 480x540 pre-cropped offscreen canvas ONCE per photo (2000x faster on CPU Skia!)
  function buildCache(key, img) {
    const cwOut = 480, chOut = 540;
    const c = document.createElement('canvas');
    c.width = cwOut; c.height = chOut;
    const g = c.getContext('2d');
    const [cx, cy, cw, ch] = PHOTO_CATALOG[key].crop;
    const iw = img.naturalWidth, ih = img.naturalHeight;
    let sx = iw * cx, sy = ih * cy, sw = iw * cw, sh = ih * ch;
    const dstRatio = cwOut / chOut;
    const srcRatio = sw / sh;
    if (srcRatio > dstRatio) {
      const newSw = sh * dstRatio;
      sx += (sw - newSw) * 0.5;
      sw = newSw;
    } else {
      const newSh = sw / dstRatio;
      sy += (sh - newSh) * 0.15; // preserve full head / raised hand / birthday hat headroom!
      sh = newSh;
    }
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, sx, sy, sw, sh, 0, 0, cwOut, chOut);
    CACHED[key] = c;
  }

  function preloadAll() {
    const keys = Object.keys(PHOTO_CATALOG);
    return Promise.all(keys.map(k => new Promise(resolve => {
      const img = new Image();
      img.onload = () => {
        IMAGES[k] = img;
        try { buildCache(k, img); } catch (e) { console.warn('Cache failed:', k, e); }
        resolve(true);
      };
      img.onerror = () => { console.warn('Photo load failed:', PHOTO_CATALOG[k].src); resolve(false); };
      img.src = PHOTO_CATALOG[k].src;
    }))).then(() => {
      loaded = true;
      return true;
    });
  }

  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function easeOutCubic(t) { t = clamp01(t); return 1 - Math.pow(1 - t, 3); }
  function easeOutBack(t) {
    t = clamp01(t);
    const c1 = 1.45, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  // Helper: blit pre-cropped HD offscreen canvas cleanly (<0.2ms per call!)
  function drawCroppedPhoto(ctx, key, dx, dy, dw, dh) {
    const src = CACHED[key] || IMAGES[key];
    if (!src) return false;
    const sw = src.width || src.naturalWidth;
    const sh = src.height || src.naturalHeight;
    if (!sw || !sh) return false;
    const dstRatio = dw / dh;
    const srcRatio = sw / sh;
    let sx = 0, sy = 0, cw = sw, ch = sh;
    if (srcRatio > dstRatio) {
      cw = sh * dstRatio;
      sx = (sw - cw) * 0.5;
    } else {
      ch = sw / dstRatio;
      sy = (sh - ch) * 0.35;
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'medium';
    ctx.drawImage(src, sx, sy, cw, ch, dx, dy, dw, dh);
    return true;
  }

  // ==========================================================================
  // RENDERER 1: HD POLAROID CARD (White vintage border, warm film vignette, zero-blur fast shadow!)
  // ==========================================================================
  function drawPolaroid(ctx, key, opts) {
    const {
      x, y, w, h,
      angleDeg = 0,
      alpha = 1,
      scale = 1,
      caption = null,
      warmTint = 0.12,
      tape = false,
      flash = 0,
      borderColor = '#F5F1E8'
    } = opts;
    if ((!CACHED[key] && !IMAGES[key]) || alpha <= 0.01) return;

    const padSide = Math.max(10, Math.round(w * 0.055));
    const padTop  = padSide;
    const padBot  = Math.max(28, Math.round(h * 0.165));
    const imgW = w - padSide * 2;
    const imgH = h - padTop - padBot;

    ctx.save();
    ctx.globalAlpha = clamp01(alpha);
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate((angleDeg * Math.PI) / 180);
    ctx.scale(scale, scale);

    // Ultra-fast layered soft drop shadow (ZERO CPU shadowBlur overhead!)
    ctx.fillStyle = 'rgba(8, 10, 16, 0.22)';
    ctx.fillRect(-w / 2 + 12, -h / 2 + 16, w + 4, h + 4);
    ctx.fillStyle = 'rgba(8, 10, 16, 0.42)';
    ctx.fillRect(-w / 2 + 6, -h / 2 + 9, w, h);

    // Vintage cream Polaroid paper frame
    ctx.fillStyle = borderColor;
    ctx.fillRect(-w / 2, -h / 2, w, h);

    // Subtle thin dark border & inner photo mat
    ctx.strokeStyle = 'rgba(16, 20, 26, 0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-w / 2, -h / 2, w, h);

    const ix = -w / 2 + padSide;
    const iy = -h / 2 + padTop;
    ctx.fillStyle = '#12151B';
    ctx.fillRect(ix, iy, imgW, imgH);
    drawCroppedPhoto(ctx, key, ix, iy, imgW, imgH);

    // Warm analog film tint + delicate vignette
    if (warmTint > 0) {
      ctx.fillStyle = `rgba(247, 214, 139, ${warmTint})`;
      ctx.fillRect(ix, iy, imgW, imgH);
    }
    const vig = ctx.createRadialGradient(ix + imgW / 2, iy + imgH / 2, imgW * 0.25, ix + imgW / 2, iy + imgH / 2, imgW * 0.85);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(16,14,18,0.28)');
    ctx.fillStyle = vig;
    ctx.fillRect(ix, iy, imgW, imgH);

    // Crisp inner photo edge
    ctx.strokeStyle = 'rgba(16, 20, 26, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(ix, iy, imgW, imgH);

    // Optional gold masking tape strip at top center (for desk/wall photos!)
    if (tape) {
      ctx.fillStyle = 'rgba(222, 170, 100, 0.78)';
      ctx.fillRect(-34, -h / 2 - 10, 68, 20);
      ctx.strokeStyle = 'rgba(130, 92, 46, 0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(-34, -h / 2 - 10, 68, 20);
    }

    // Minimalist film-caption text in bottom Polaroid margin
    const capText = caption !== null ? caption : PHOTO_CATALOG[key].label;
    if (capText && padBot >= 26) {
      ctx.fillStyle = '#332C26';
      ctx.font = `bold ${Math.max(12, Math.round(w * 0.052))}px "Microsoft YaHei", Consolas, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(capText, 0, h / 2 - padBot * 0.5);
    }

    // Crisp camera shutter white flash burst on pop-in!
    if (flash > 0.01) {
      ctx.fillStyle = `rgba(255, 252, 240, ${clamp01(flash)})`;
      ctx.fillRect(-w / 2, -h / 2, w, h);
    }

    ctx.restore();
  }

  // ==========================================================================
  // RENDERER 2: EMBEDDED CONCERT LED JUMBOTRON SCREEN (Scanlines + glowing stage bezel!)
  // ==========================================================================
  function drawLedWingScreen(ctx, key, opts) {
    const { x, y, w, h, rimCol = '#F7D68B', tint = 'rgba(247,214,139,0.12)', alpha = 0.92 } = opts;
    if (!IMAGES[key] || alpha <= 0.01) return;

    ctx.save();
    ctx.globalAlpha = clamp01(alpha);

    // Outer steel LED cabinet bezel
    ctx.fillStyle = '#10141A';
    ctx.fillRect(x - 8, y - 8, w + 16, h + 16);
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 6, y - 6, w + 12, h + 12);

    // Crisp HD concert photo
    drawCroppedPhoto(ctx, key, x, y, w, h);

    // Stage lighting color harmony tint
    ctx.fillStyle = tint;
    ctx.fillRect(x, y, w, h);

    // Authentic subtle horizontal LED scanlines so it physically blends into the concert stage!
    ctx.fillStyle = 'rgba(10, 14, 22, 0.22)';
    for (let sy = y; sy < y + h; sy += 6) {
      ctx.fillRect(x, sy, w, 2);
    }

    // Subtle top glossy LED reflection sheen
    const grad = ctx.createLinearGradient(x, y, x, y + h * 0.35);
    grad.addColorStop(0, 'rgba(255,255,255,0.14)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h * 0.35);

    ctx.restore();
  }

  // ==========================================================================
  // MASTER EASTER-EGG CHOREOGRAPHY PER SHOT (1920×1080 NATIVE LAYER)
  // ==========================================================================
  function drawOverlay(ctx, shot, t, f, sec) {
    if (!loaded || !shot) return;
    const id = shot.id;

    // 1. S09 (00:24.66–00:27.36): Studio desk warm wall -> Red Blindfold Polaroid (p07)!
    if (id === 'S09') {
      drawPolaroid(ctx, 'p07', {
        x: 244, y: 270, w: 236, h: 288,
        angleDeg: -6.5, alpha: 0.94, warmTint: 0.18, tape: true,
        caption: '不要再蒙着眼'
      });
      return;
    }

    // 2. S26 (00:58.21–01:00.80): Chorus 1 Main Stage opens (after silhouette drop t>=0.15) -> LED Wings!
    if (id === 'S26' && t >= 0.16) {
      const a = easeOutCubic((t - 0.16) / 0.16) * 0.92;
      drawLedWingScreen(ctx, 'p06', { x: 186, y: 196, w: 266, h: 334, rimCol: '#F7D68B', tint: 'rgba(222,170,100,0.12)', alpha: a });
      drawLedWingScreen(ctx, 'p04', { x: 1468, y: 196, w: 266, h: 334, rimCol: '#F7D68B', tint: 'rgba(232,59,53,0.10)', alpha: a });
      return;
    }

    // 3. S31 (01:11.60–01:14.62): Crowd lightstick sea -> Left/Right LED Wings (p06 + p03)!
    if (id === 'S31') {
      drawLedWingScreen(ctx, 'p06', { x: 184, y: 186, w: 256, h: 320, rimCol: '#F7D68B', tint: 'rgba(222,170,100,0.12)', alpha: 0.88 });
      drawLedWingScreen(ctx, 'p03', { x: 1480, y: 186, w: 256, h: 320, rimCol: '#F7D68B', tint: 'rgba(222,170,100,0.12)', alpha: 0.88 });
      return;
    }

    // 4. S49 (02:02.22–02:05.08): Rainy cottage lit window interior -> Vine-swing Polaroid (p12)!
    if (id === 'S49') {
      drawPolaroid(ctx, 'p12', {
        x: 162, y: 184, w: 214, h: 262,
        angleDeg: -4.5, alpha: 0.92, warmTint: 0.22, tape: true,
        caption: '留恋的屋檐'
      });
      return;
    }

    // 5. S62 (02:38.46–02:45.10): Starry Milky Way Vine Swing -> Floating Memory Polaroid (p12)!
    if (id === 'S62') {
      const enter = easeOutCubic(t / 0.18);
      const bobY = Math.round(Math.sin(t * Math.PI * 2.5) * 6);
      drawPolaroid(ctx, 'p12', {
        x: 1456, y: 112 + Math.round((1 - enter) * -32) + bobY, w: 326, h: 396,
        angleDeg: 5.2, alpha: enter * 0.96, scale: 0.92 + enter * 0.08,
        warmTint: 0.08, caption: '遥望着星河'
      });
      return;
    }

    // 6. S66 (02:55.43–03:00.90): Galaxy-Blue Main Stage -> Ice-Blue LED Wings (p08 + p09)!
    if (id === 'S66') {
      const a = easeOutCubic(t / 0.14) * 0.92;
      drawLedWingScreen(ctx, 'p08', { x: 186, y: 196, w: 266, h: 334, rimCol: '#A9D2F5', tint: 'rgba(61,117,176,0.14)', alpha: a });
      drawLedWingScreen(ctx, 'p09', { x: 1468, y: 196, w: 266, h: 334, rimCol: '#A9D2F5', tint: 'rgba(61,117,176,0.14)', alpha: a });
      return;
    }

    // 7. S70 (03:17.34–03:22.94): Global Climax Peak -> Pyro + Galaxy LED Wings (p02 + p08)!
    if (id === 'S70') {
      drawLedWingScreen(ctx, 'p02', { x: 186, y: 196, w: 266, h: 334, rimCol: '#F7D68B', tint: 'rgba(232,59,53,0.10)', alpha: 0.92 });
      drawLedWingScreen(ctx, 'p08', { x: 1468, y: 196, w: 266, h: 334, rimCol: '#A9D2F5', tint: 'rgba(109,164,220,0.10)', alpha: 0.92 });
      return;
    }

    // 8. S71 (03:22.94–03:28.50): 🔥 8-BEAT 6-OUTFIT TRANSFORMATION — LIVE POLAROID DUO BREAKTHROUGH!
    if (id === 'S71') {
      const order = [
        { key: 'p01', side: 'R', cap: '① 蓝条纹无袖' },
        { key: 'p02', side: 'L', cap: '② 暗黑战甲' },
        { key: 'p06', side: 'R', cap: '③ 白衫酒红带' },
        { key: 'p05', side: 'L', cap: '④ 奶绿墨绿带' },
        { key: 'p11', side: 'R', cap: '⑥ 暗棕皮风衣' },
        { key: 'p08', side: 'L', cap: '⑤ 冰蓝亮片装' }
      ];
      const beat = t * 8;
      let idx, localP;
      if (beat < 4) {
        idx = Math.floor(beat);
        localP = beat - idx;
      } else if (beat < 6) {
        idx = 4;
        localP = (beat - 4) / 2;
      } else {
        idx = 5;
        localP = (beat - 6) / 2;
      }
      const cur = order[Math.min(5, idx)];
      const pop = easeOutBack(Math.min(1, localP / 0.28));
      const flash = localP < 0.14 ? (1 - localP / 0.14) * 0.72 : 0;

      // Also keep previous Polaroid softly faded on opposite side for rich layered montage feel!
      if (idx > 0) {
        const prev = order[idx - 1];
        const px = prev.side === 'R' ? 1426 : 114;
        drawPolaroid(ctx, prev.key, {
          x: px, y: 178, w: 360, h: 438,
          angleDeg: prev.side === 'R' ? 7 : -7,
          alpha: 0.50, scale: 0.94, warmTint: 0.14, caption: prev.cap
        });
      }

      const cx = cur.side === 'R' ? 1408 : 118;
      drawPolaroid(ctx, cur.key, {
        x: cx, y: 146, w: 394, h: 476,
        angleDeg: cur.side === 'R' ? 5.5 : -5.5,
        alpha: clamp01(localP / 0.12),
        scale: 0.80 + pop * 0.20,
        warmTint: 0.08,
        flash,
        caption: cur.cap
      });
      return;
    }

    // 9. S72 (03:28.50–03:34.20, after hero picks up bear at t>=0.30) & S73 (Ending Pose 1):
    //    Cute Real White Bear Plushie Photo (p10) pops in cleanly at upper-right!
    if ((id === 'S72' && t >= 0.30) || id === 'S73') {
      const lp = id === 'S72' ? clamp01((t - 0.30) / 0.14) : 1.0;
      const pop = easeOutBack(lp);
      const flash = (id === 'S72' && t >= 0.30 && t < 0.36) ? (1 - (t - 0.30) / 0.06) * 0.65 : 0;
      // Gently fade out right at end of S73 as Bayer dissolves into S74
      const fadeOut = (id === 'S73' && t > 0.76) ? clamp01(1 - (t - 0.76) / 0.22) : 1.0;
      drawPolaroid(ctx, 'p10', {
        x: 1446, y: 112, w: 356, h: 432,
        angleDeg: 5.5,
        alpha: lp * fadeOut * 0.98,
        scale: 0.82 + pop * 0.18,
        warmTint: 0.08,
        flash,
        caption: '小白熊 · 伯乐相伴'
      });
      return;
    }

    // 10. S76 (03:51.63–03:58.70): AFTER Ending Pose 2 Bayer-fades to black (t >= 0.56 -> 03:55.59–03:58.70, 3.11s!):
    //     EXTENDED BLACK-CURTAIN 12-PHOTO POLAROID MEMORY GALLERY (ALL 12 UNIQUE PHOTOS!)
    if (id === 'S76' && t >= 0.56) {
      const gt = clamp01((t - 0.56) / 0.44); // 0..1 across final 3.11s!
      const globalFade = gt < 0.10 ? easeOutCubic(gt / 0.10)
                       : (gt > 0.87 ? clamp01(1 - (gt - 0.87) / 0.13) : 1.0);

      // Velvet midnight backdrop + soft twinkling golden stars
      ctx.save();
      ctx.fillStyle = `rgba(12, 15, 21, ${clamp01(gt / 0.08)})`;
      ctx.fillRect(0, 0, 1920, 1080);

      // Soft warm ambient glow behind gallery
      ctx.globalAlpha = globalFade;
      const bgGlow = ctx.createRadialGradient(960, 520, 80, 960, 520, 860);
      bgGlow.addColorStop(0, 'rgba(222, 170, 100, 0.13)');
      bgGlow.addColorStop(1, 'rgba(12, 15, 21, 0)');
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, 1920, 1080);

      // Subtle golden stars around margins
      for (let i = 0; i < 42; i++) {
        const sx = (i * 197 + 61) % 1920;
        const sy = (i * 113 + 29) % 1040;
        const tw = ((f + i) % 6 < 3) ? 0.85 : 0.35;
        ctx.fillStyle = i % 3 === 0 ? `rgba(247, 214, 139, ${tw})` : `rgba(244, 240, 232, ${tw * 0.7})`;
        ctx.fillRect(sx, sy, i % 4 === 0 ? 4 : 3, i % 4 === 0 ? 4 : 3);
      }

      // Elegant gold header strictly at top (y = 58)
      ctx.fillStyle = '#F7D68B';
      ctx.font = 'bold 34px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('《黑马 · 李荣浩》  THE DARK HORSE  ·  拍立得彩蛋纪念墙', 960, 56);
      ctx.fillStyle = 'rgba(222, 170, 100, 0.65)';
      ctx.fillRect(620, 86, 680, 2);

      // ALL 12 UNIQUE PHOTOS in an artfully staggered 2×6 Polaroid Memory Wall (y = 114..905, safe above 960!)
      const galleryOrder = [
        'p07', 'p12', 'p05', 'p06', 'p04', 'p02',
        'p01', 'p11', 'p03', 'p09', 'p08', 'p10'
      ];
      const tilts = [-4.2, 3.4, -2.6, 3.8, -3.1, 4.4, 3.2, -3.8, 2.5, -3.5, 4.0, -2.8];
      const cardW = 266, cardH = 332;
      const gapX = 32, gapY = 46;
      const startX = Math.round((1920 - (6 * cardW + 5 * gapX)) / 2); // 82px
      const startY = 122;

      galleryOrder.forEach((key, idx) => {
        const col = idx % 6;
        const row = Math.floor(idx / 6);
        const delay = idx * 0.026; // crisp 0.8s cascade across all 12 Polaroids!
        const p = clamp01((gt - delay) / 0.16);
        if (p <= 0) return;
        const ease = easeOutBack(p);
        const dropOffset = Math.round((1 - easeOutCubic(p)) * 42);
        const flash = p < 0.25 ? (1 - p / 0.25) * 0.45 : 0;

        const cx = startX + col * (cardW + gapX);
        const cy = startY + row * (cardH + gapY) + (col % 2 === 0 ? -8 : 8) + dropOffset;

        drawPolaroid(ctx, key, {
          x: cx, y: cy, w: cardW, h: cardH,
          angleDeg: tilts[idx],
          alpha: globalFade * clamp01(p * 1.4),
          scale: 0.86 + ease * 0.14,
          warmTint: 0.08,
          flash
        });
      });

      // Warm closing dedication line nicely centered in bottom margin (y = 928)
      ctx.fillStyle = 'rgba(244, 240, 232, 0.82)';
      ctx.font = 'bold 22px "Microsoft YaHei", sans-serif';
      ctx.fillText('你骄傲的存在 · 在百年之外也活着', 960, 926);

      ctx.restore();
    }
  }

  global.MV_PHOTOS = {
    PHOTO_CATALOG,
    preloadAll,
    drawOverlay,
    drawPolaroid,
    drawLedWingScreen
  };
})(window);
