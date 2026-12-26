// ============================================================================
// 《黑马》MV 全片统一画布时间轴、丝滑像素转场引擎与置顶固定字幕 — mv_transitions.js (v2)
// - 单画布统一渲染 (原生 480×270 → ×4 最近邻整数放大至 1920×1080，零混像素)
// - 6 类丝滑像素动态转场：whip_pan(速度线甩镜) / light_sweep(舞台追光斜扫) /
//   mist_roll(干冰烟雾翻涌) / iris_open(聚光灯圆环开合) / bayer_dither / split_glide
// - 仅在 3 处真空急停保留瞬间爆切，彻底告别生硬硬切与单色竖条！
// ============================================================================

(function (global) {
  'use strict';

  const E = global.MV_ENGINE;
  const PAL = E.PAL;
  const BAYER4 = E.BAYER4;
  const SHOTS = global.MV_SHOTS;

  const LW = 480, LH = 270;

  const bufA = document.createElement('canvas');
  bufA.width = LW; bufA.height = LH;
  const ctxA = bufA.getContext('2d', { willReadFrequently: true });
  ctxA.imageSmoothingEnabled = false;

  const bufB = document.createElement('canvas');
  bufB.width = LW; bufB.height = LH;
  const ctxB = bufB.getContext('2d', { willReadFrequently: true });
  ctxB.imageSmoothingEnabled = false;

  const bufOut = document.createElement('canvas');
  bufOut.width = LW; bufOut.height = LH;
  const ctxOut = bufOut.getContext('2d', { willReadFrequently: true });
  ctxOut.imageSmoothingEnabled = false;

  // ==========================================================================
  // 1. DYNAMIC lyrics.srt PARSER
  // ==========================================================================
  let parsedSubtitles = [];

  function parseSrtTime(str) {
    const m = str.trim().match(/(\d+):(\d+):(\d+)[,.](\d+)/);
    if (!m) return 0;
    return parseInt(m[1], 10) * 3600 + parseInt(m[2], 10) * 60 + parseInt(m[3], 10) + parseInt(m[4], 10) / 1000;
  }

  function loadSrtText(srtText) {
    const clean = srtText.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').trim();
    const blocks = clean.split(/\n\s*\n/);
    const cues = [];
    for (const blk of blocks) {
      const lines = blk.split('\n').map(s => s.trim()).filter(Boolean);
      if (lines.length < 3) continue;
      const tm = lines[1].split('-->');
      if (tm.length !== 2) continue;
      cues.push({
        idx: parseInt(lines[0], 10),
        start: parseSrtTime(tm[0]),
        end: parseSrtTime(tm[1]),
        text: lines.slice(2).join(' ')
      });
    }
    parsedSubtitles = cues;
    return cues;
  }

  function getSubtitleAt(sec) {
    for (let i = 0; i < parsedSubtitles.length; i++) {
      const c = parsedSubtitles[i];
      if (sec >= c.start && sec <= c.end) return c;
    }
    return null;
  }

  // ==========================================================================
  // 2. SILKY PIXEL-NATIVE CINEMATIC TRANSITIONS (ZERO STIFF HARD CUTS!)
  // ==========================================================================
  function easeInOut(p) {
    p = Math.max(0, Math.min(1, p));
    return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
  }

  function compositeBayerDissolve(dstCtx, aCtx, bCtx, progress) {
    const imgA = aCtx.getImageData(0, 0, LW, LH);
    const imgB = bCtx.getImageData(0, 0, LW, LH);
    const out = dstCtx.createImageData(LW, LH);
    const da = imgA.data, db = imgB.data, do_ = out.data;
    const thresh = Math.round(progress * 10) / 10;
    for (let y = 0; y < LH; y++) {
      const brow = BAYER4[y & 3];
      const rowOff = y * LW * 4;
      for (let x = 0; x < LW; x++) {
        const useB = brow[x & 3] < thresh;
        const p = rowOff + (x << 2);
        const src = useB ? db : da;
        do_[p] = src[p]; do_[p + 1] = src[p + 1]; do_[p + 2] = src[p + 2]; do_[p + 3] = 255;
      }
    }
    dstCtx.putImageData(out, 0, 0);
  }

  function compositeWhipPan(dstCtx, aCanvas, bCanvas, p, dir = 1) {
    // 4-6 frame high-speed integer horizontal whip-pan + dynamic pixel speed lines!
    const q = easeInOut(p);
    const shift = Math.round(q * LW / 4) * 4;
    if (dir > 0) {
      dstCtx.drawImage(aCanvas, -shift, 0);
      dstCtx.drawImage(bCanvas, LW - shift, 0);
    } else {
      dstCtx.drawImage(aCanvas, shift, 0);
      dstCtx.drawImage(bCanvas, shift - LW, 0);
    }
    // Crisp horizontal motion speed streaks peaking at mid-whip!
    const intensity = Math.sin(p * Math.PI);
    if (intensity > 0.25) {
      const rng = E.makeRNG(Math.round(p * 100) + 77);
      const count = Math.round(intensity * 26);
      for (let i = 0; i < count; i++) {
        const sy = Math.floor(rng() * (LH - 30));
        const sx = Math.floor(rng() * LW);
        const len = 36 + Math.floor(rng() * 84);
        E.rect(dstCtx, sx, sy, len, 2, i % 3 === 0 ? PAL.WHITE : PAL.GOLD_HI);
      }
    }
  }

  function compositeLightSweep(dstCtx, aCanvas, bCanvas, p, col = PAL.GOLD_HI) {
    // Diagonal concert spotlight beam sweeping across frame, revealing incoming camera angle behind it!
    const q = easeInOut(p);
    const sweepX = Math.round((-80 + q * (LW + 160)) / 4) * 4;
    dstCtx.drawImage(aCanvas, 0, 0);
    // Clip diagonal left region to show incoming shot B
    dstCtx.save();
    dstCtx.beginPath();
    dstCtx.moveTo(0, 0);
    dstCtx.lineTo(sweepX + 44, 0);
    dstCtx.lineTo(sweepX - 44, LH);
    dstCtx.lineTo(0, LH);
    dstCtx.closePath();
    dstCtx.clip();
    dstCtx.drawImage(bCanvas, 0, 0);
    dstCtx.restore();
    // Volumetric spotlight flare band right along the diagonal sweep seam!
    E.ditherPoly(dstCtx, [[sweepX + 18, 0], [sweepX + 76, 0], [sweepX - 12, LH], [sweepX - 70, LH]], col, 0.55);
    E.fillPoly(dstCtx, [[sweepX + 34, 0], [sweepX + 54, 0], [sweepX - 34, LH], [sweepX - 54, LH]], PAL.WHITE);
  }

  function compositeMistRoll(dstCtx, aCanvas, bCanvas, p, col = PAL.MIST) {
    // Organic multi-puff billowing dry-ice fog / golden dust cloud rolling seamlessly across frame!
    const q = easeInOut(p);
    const cutX = Math.round(q * (LW + 90) / 4) * 4 - 45;
    dstCtx.drawImage(aCanvas, 0, 0);
    if (cutX > 0) dstCtx.drawImage(bCanvas, 0, 0, Math.min(LW, cutX), LH, 0, 0, Math.min(LW, cutX), LH);
    // Organic scalloped billows along boundary (ZERO straight vertical rectangles!)
    for (let y = 0; y <= LH + 24; y += 26) {
      const wob = Math.round(Math.sin(y * 0.08 + p * 6) * 18);
      const r = 24 + ((y * 3) % 14);
      E.ellipse(dstCtx, cutX + wob, y, r, Math.round(r * 0.85), col);
      E.ellipse(dstCtx, cutX + wob - 6, y - 4, Math.round(r * 0.55), Math.round(r * 0.5), PAL.WHITE);
    }
  }

  function compositeIris(dstCtx, aCanvas, bCanvas, p) {
    // Classic pixel-art spotlight iris expanding cleanly from hero center!
    const q = easeInOut(p);
    const rad = Math.round(q * 310);
    dstCtx.drawImage(aCanvas, 0, 0);
    dstCtx.save();
    dstCtx.beginPath();
    dstCtx.arc(240, 128, rad, 0, Math.PI * 2);
    dstCtx.clip();
    dstCtx.drawImage(bCanvas, 0, 0);
    dstCtx.restore();
    // Crisp golden spotlight rim on expanding circle
    if (rad > 4 && rad < 290) {
      dstCtx.strokeStyle = PAL.GOLD_HI;
      dstCtx.lineWidth = 3;
      dstCtx.beginPath();
      dstCtx.arc(240, 128, rad, 0, Math.PI * 2);
      dstCtx.stroke();
    }
  }

  function compositeSplitSlide(dstCtx, aCanvas, bCanvas, dir, p) {
    const q = easeInOut(p);
    if (dir === 'tb_open' || dir === 'tb_close') {
      const cutY = Math.round((dir === 'tb_open' ? (1 - q * 0.5) : (0.5 + q * 0.5)) * LH / 4) * 4;
      dstCtx.drawImage(aCanvas, 0, 0);
      dstCtx.drawImage(bCanvas, 0, cutY, LW, LH - cutY, 0, cutY, LW, LH - cutY);
      E.rect(dstCtx, 0, cutY - 2, LW, 4, PAL.INK);
      E.rect(dstCtx, 0, cutY - 1, LW, 2, PAL.GOLD_HI);
      return;
    }
    const cutX = Math.round((1 - q) * LW / 4) * 4;
    dstCtx.drawImage(aCanvas, 0, 0);
    if (cutX < LW) dstCtx.drawImage(bCanvas, cutX, 0, LW - cutX, LH, cutX, 0, LW - cutX, LH);
    E.rect(dstCtx, cutX - 2, 0, 4, LH, PAL.INK);
    E.rect(dstCtx, cutX - 1, 0, 2, LH, PAL.GOLD_HI);
  }

  // ==========================================================================
  // 3. HAND-DRAWN CANVAS EIGHTH-NOTE ICON + FIXED TOP-LAYER 120px SUBTITLES
  // ==========================================================================
  function drawHandDrawnNoteIcon(ctx, x, y, col) {
    ctx.fillStyle = col;
    ctx.fillRect(x, y + 14, 11, 7);
    ctx.fillRect(x + 18, y + 11, 11, 7);
    ctx.fillRect(x + 8, y - 4, 4, 20);
    ctx.fillRect(x + 26, y - 7, 4, 20);
    ctx.fillRect(x + 8, y - 7, 22, 5);
  }

  function drawFixedTopSubtitles(ctx, sec) {
    const cue = getSubtitleAt(sec);
    if (!cue) return;

    let alpha = 1.0;
    if (sec > 231.63) alpha = Math.max(0.18, 1.0 - (sec - 231.63) / 4.4);

    ctx.save();
    ctx.globalAlpha = alpha;
    const text = cue.text;
    ctx.font = 'bold 44px "Microsoft YaHei", "PingFang SC", "SimHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const tw = ctx.measureText(text).width;
    const pillW = Math.min(1760, Math.round(tw + 116));
    const pillH = 68;
    const pillX = Math.round((1920 - pillW) / 2);
    const pillY = 986;

    ctx.fillStyle = 'rgba(16, 20, 26, 0.72)';
    ctx.fillRect(pillX, pillY, pillW, pillH);
    ctx.fillStyle = '#DEAA64';
    ctx.fillRect(pillX, pillY, pillW, 3);
    ctx.fillRect(pillX, pillY + pillH - 3, pillW, 3);

    drawHandDrawnNoteIcon(ctx, pillX + 22, pillY + 26, '#F7D68B');

    ctx.lineJoin = 'round';
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#10141A';
    ctx.strokeText(text, 960 + 14, pillY + 36);
    ctx.fillStyle = '#F4F0E8';
    ctx.fillText(text, 960 + 14, pillY + 36);
    ctx.restore();
  }

  // ==========================================================================
  // 4. MASTER SINGLE-CANVAS FRAME RENDERER (480×270 ×4 -> 1920×1080)
  // ==========================================================================
  function findShotIndex(sec) {
    let lo = 0, hi = SHOTS.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const s = SHOTS[mid];
      if (sec < s.startSec) hi = mid - 1;
      else if (sec >= s.endSec) lo = mid + 1;
      else return mid;
    }
    return Math.max(0, Math.min(SHOTS.length - 1, lo));
  }

  function renderMVFrame(masterCtx, sec, opts = {}) {
    const showSafeGuide = !!opts.showSafeGuide;
    const sIdx = findShotIndex(sec);
    const shot = SHOTS[sIdx];
    const localSec = Math.max(0, sec - shot.startSec);
    const t = Math.min(1, localSec / Math.max(0.001, shot.dur));
    const animFrame = Math.floor(sec * 10);

    ctxA.fillStyle = PAL.INK;
    ctxA.fillRect(0, 0, LW, LH);
    shot.render(ctxA, LW, LH, t, animFrame, 'video');

    // Silky dynamic transition bridge (default smooth transition for non-drop shots!)
    const fx = shot.transFx || (shot.transType === 'T5' ? 'none' : (shot.transType === 'T6' ? 'bayer' : (shot.transType === 'T4' ? 'split' : 'whip_right')));
    const transDur = shot.transDur !== undefined ? shot.transDur : (fx === 'none' ? 0 : (fx === 'bayer' ? 0.55 : (fx === 'light_sweep' || fx === 'mist_roll' ? 0.28 : 0.22)));
    const timeLeft = shot.endSec - sec;
    let finalBuf = bufA;

    if (transDur > 0 && timeLeft < transDur && sIdx + 1 < SHOTS.length) {
      const nextShot = SHOTS[sIdx + 1];
      const tp = 1 - (timeLeft / transDur);
      ctxB.fillStyle = PAL.INK;
      ctxB.fillRect(0, 0, LW, LH);
      nextShot.render(ctxB, LW, LH, 0.0, animFrame, 'video');

      ctxOut.fillStyle = PAL.INK;
      ctxOut.fillRect(0, 0, LW, LH);
      if (fx === 'bayer') {
        compositeBayerDissolve(ctxOut, ctxA, ctxB, tp);
      } else if (fx === 'light_sweep') {
        compositeLightSweep(ctxOut, bufA, bufB, tp, shot.sweepCol || PAL.GOLD_HI);
      } else if (fx === 'mist_roll') {
        compositeMistRoll(ctxOut, bufA, bufB, tp, shot.mistCol || PAL.MIST);
      } else if (fx === 'iris') {
        compositeIris(ctxOut, bufA, bufB, tp);
      } else if (fx === 'split') {
        compositeSplitSlide(ctxOut, bufA, bufB, shot.transDir || 'lr_open', tp);
      } else if (fx === 'whip_left') {
        compositeWhipPan(ctxOut, bufA, bufB, tp, -1);
      } else {
        compositeWhipPan(ctxOut, bufA, bufB, tp, 1);
      }
      finalBuf = bufOut;
    }

    let shakeX = 0, shakeY = 0;
    if (shot.shakeAt && shot.shakeAt.length) {
      for (const hit of shot.shakeAt) {
        const dt = localSec - hit;
        if (dt >= 0 && dt < 0.11) {
          const step = Math.floor(dt * 30);
          const mag = step === 0 ? 3 : (step === 1 ? -3 : (step === 2 ? 2 : 0));
          shakeX = mag * 4;
          shakeY = (step % 2 === 0 ? -2 : 2) * 4;
          break;
        }
      }
    }

    masterCtx.fillStyle = PAL.INK;
    masterCtx.fillRect(0, 0, 1920, 1080);
    masterCtx.imageSmoothingEnabled = false;
    masterCtx.drawImage(finalBuf, 0, 0, LW, LH, shakeX, shakeY, 1920, 1080);

    // Native 1920×1080 HD Photo Easter-Egg Layer (Concert LED wings, Polaroid pop-ins, Finale Memory Wall)
    if (global.MV_PHOTOS && !opts.skipPhotos) {
      const transFade = (transDur > 0 && timeLeft < transDur && sIdx + 1 < SHOTS.length)
        ? Math.max(0, Math.min(1, timeLeft / transDur)) : 1.0;
      masterCtx.save();
      if (transFade < 1 && shot.id !== 'S76') masterCtx.globalAlpha = transFade;
      global.MV_PHOTOS.drawOverlay(masterCtx, shot, t, animFrame, sec);
      masterCtx.restore();
    }

    if (showSafeGuide) {
      masterCtx.save();
      masterCtx.strokeStyle = 'rgba(247, 214, 139, 0.75)';
      masterCtx.lineWidth = 2;
      masterCtx.setLineDash([12, 8]);
      masterCtx.beginPath();
      masterCtx.moveTo(0, 960); masterCtx.lineTo(1920, 960);
      masterCtx.stroke();
      masterCtx.restore();
    }

    drawFixedTopSubtitles(masterCtx, sec);
    return { shotId: shot.id, t, animFrame };
  }

  global.MV_PLAYER = {
    loadSrtText,
    getSubtitleAt,
    renderMVFrame,
    findShotIndex
  };
})(window);
