// ============================================================================
// 《黑马》MV 全 76 镜 v4 大升级渲染库 — mv_shots.js
// 严格落实 6 项 /grill-me 终极共识：
// 1. 彻底取消丑侧面：全部近景/中景/舞台均为帅气正面，仅 S50/S64 保留远景背影
// 2. 1.5× 原生高清全身(drawHeroMedium ~104px) + 雕塑分指手(零圆圈手!)
// 3. 5 机位李荣浩「黑马」世界巡回演唱会实景舞美（巨型黑马雕塑/升降T台/喷火柱/干冰/单束顶光）
// 4. 丝滑像素动态转场（追光斜扫/干冰翻涌/速度线甩镜/聚光圆环/点阵融切）
// 5. 全套双线场景因果强互动（升降台升空/干冰漫靴/接檐雨/触雨窗/抚马颈/前缀遮挡）
// 6. 双重终极 Ending Pose：S73 舞台怀抱小白熊指天 + S76 破晓悬崖正面背琴黑马并立+像素落款
// ============================================================================

(function (global) {
  'use strict';

  const { drawCharacter, drawHeroMedium, drawCloseUp } = global.CHARACTER;
  const E = global.MV_ENGINE;
  const PAL = E.PAL;

  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function easeOut(v) { const u = 1 - clamp01(v); return 1 - u * u; }
  function blinkExpr(base, f, period = 30) {
    const m = f % period;
    return (m === period - 2 || m === period - 1) ? 'eyes_closed' : base;
  }

  function drawHeroSilhouette(ctx, x, y, rimCol, preLight = false) {
    E.ditherPoly(ctx, [[x - 46, y - 110], [x + 46, y - 110], [x + 62, y], [x - 62, y]], preLight ? PAL.SLATE_D : PAL.DARK, preLight ? 0.48 : 0.35);
    E.rect(ctx, x - 12, y - 68, 24, 34, PAL.INK);
    E.rect(ctx, x - 10, y - 34, 8, 34, PAL.INK);
    E.rect(ctx, x + 2, y - 34, 8, 34, PAL.INK);
    E.ellipse(ctx, x, y - 82, 11, 13, PAL.INK);
    E.line(ctx, x - 10, y - 92, x + 10, y - 92, PAL.RED_M, 2);
    E.line(ctx, x - 8, y - 95, x + 8, y - 95, rimCol, 1);
    E.line(ctx, x - 13, y - 68, x - 13, y - 36, PAL.SLATE_D, 1);
    E.line(ctx, x + 13, y - 68, x + 13, y - 36, PAL.SLATE_D, 1);
    E.line(ctx, x - 12, y - 68, x + 12, y - 68, rimCol, 2);
  }

  function parseSec(str) {
    const parts = str.split(':');
    return parseInt(parts[0], 10) * 60 + parseFloat(parts[1]);
  }

  const SHOTS = [
    // ======================= ACT 1: INTRO (S01 – S06) =======================
    {
      id: 'S01', start: '00:00.00', end: '00:02.33', type: 'LS', singer: '纯器乐',
      role: '黑马图腾', lyric: '前奏A：木吉他重扫 · 冷雨灰村 vs 破晓金光', transFx: 'iris', transDur: 0.28,
      render(ctx, w, h, t, f) {
        E.bgCliffDawn(ctx, w, h, { mode: 'split_dawn', frame: f, showVillage: true });
        if (t > 0.16) E.ditherPoly(ctx, [[364, 92], [174, 270], [280, 270]], PAL.GOLD_HI, 0.25);
        drawCharacter(ctx, { id: 'heima_horse', x: 248, y: 216, scale: 1, facing: 'right', action: 'idle', lighting: 'warm_dawn', frame: f });
        E.drawForegroundGrass(ctx, w, 218, f, true);
      }
    },
    {
      id: 'S02', start: '00:02.33', end: '00:05.36', type: 'ECU', singer: '纯器乐',
      role: '④奶绿(柔边手/琴)', lyric: '前奏A：高速 DADGAD 原声木吉他指弹微距', transFx: 'light_sweep', sweepCol: PAL.GOLD_HI,
      render(ctx, w, h, t, f) {
        E.drawMacroAcousticGuitar(ctx, w, h, f);
      }
    },
    {
      id: 'S03', start: '00:05.36', end: '00:07.73', type: 'MS', singer: '纯器乐',
      role: '④奶绿正面抱琴', lyric: '前奏A：末扫尾音衰减 · 抬头望云隙天光', transFx: 'bayer', transDur: 0.45,
      render(ctx, w, h, t, f) {
        E.bgCliffDawn(ctx, w, h, { mode: 'split_dawn', frame: f, showVillage: false });
        // Solid cliff boulder seat + front-facing 1.5x hero strumming acoustic guitar!
        E.fillPoly(ctx, [[168, 228], [182, 198], [242, 198], [254, 230]], PAL.LEATH_D);
        E.line(ctx, 182, 198, 242, 198, PAL.GOLD, 2);
        drawHeroMedium(ctx, { x: 212, y: 224, outfit: 'sage_green_tie', expression: blinkExpr('calm', f), action: t < 0.40 ? 'play_guitar_stand' : 'idle', prop: 'guitar_acoustic', lighting: 'warm_dawn', frame: t < 0.40 ? f : 0 });
        E.drawForegroundGrass(ctx, w, 222, f, true);
      }
    },
    {
      id: 'S04', start: '00:07.73', end: '00:08.62', type: 'CU', singer: '无声屏息',
      role: '⑥暗棕+红丝带', lyric: '⚠️ 静默气口(-40dB)：红丝带蒙眼扣紧边缘', transType: 'T5', transFx: 'none',
      render(ctx, w, h, t, f) {
        E.ditherVGrad(ctx, 0, 0, w, h, [PAL.INK, PAL.DARK, PAL.SLATE_D]);
        drawCloseUp(ctx, { x: 240, y: 274, outfit: 'dark_leather', facing: 'front', expression: 'calm', action: t < 0.45 ? 'blindfold_stand' : 'remove_blindfold', prop: 'blindfold_red', lighting: 'cold_rain', frame: f });
        E.drawRain(ctx, w, h, f, 68, PAL.MIST);
      }
    },
    {
      id: 'S05', start: '00:08.62', end: '00:13.94', type: 'MS', singer: '李荣浩(Hey!)',
      role: '⑥暗棕皮风衣正面', lyric: '前奏B：「Hey!」全乐队轰入 · 冷雨石板巷迎面踏水', transFx: 'split', transDir: 'lr_open', transDur: 0.34,
      shakeAt: [0.0, 0.42],
      render(ctx, w, h, t, f) {
        E.bgRainAlley(ctx, w, h, { frame: f, scrollX: Math.round(t * 142) });
        const heroX = Math.round(182 + t * 62);
        E.drawFloorReflection(ctx, heroX, 224, PAL.LEATH_D, PAL.RED_D, 22);
        drawHeroMedium(ctx, { x: heroX, y: 224, outfit: 'dark_leather', expression: t < 0.25 ? 'fierce' : 'calm', action: 'walk_3q_right', prop: 'guitar_back', lighting: 'cold_rain', frame: f });
        if (f % 4 === 0 || f % 4 === 2) {
          E.ellipse(ctx, heroX + 4, 225, 14, 3, PAL.SLATE_L, PAL.WHITE);
          E.px(ctx, heroX - 10, 219, PAL.WHITE); E.px(ctx, heroX + 14, 218, PAL.WHITE);
        }
      }
    },
    {
      id: 'S06', start: '00:13.94', end: '00:19.32', type: 'SPLIT', singer: '纯器乐',
      role: '⑥皮衣正面 / 黑马', lyric: '前奏B：左右分屏平行跟拍 · 86 BPM 同频推进', transFx: 'split', transDir: 'lr_close_right', transDur: 0.32,
      render(ctx, w, h, t, f) {
        E.drawSplitLR(ctx,
          (l, lw, lh) => {
            E.bgRainAlley(l, lw, lh, { frame: f, scrollX: 142 + Math.round(t * 192) });
            E.drawFloorReflection(l, 120, 224, PAL.LEATH_D, PAL.RED_D, 22);
            drawHeroMedium(l, { x: 120, y: 224, outfit: 'dark_leather', expression: 'calm', action: 'walk_3q_right', prop: 'guitar_back', lighting: 'cold_rain', frame: f });
          },
          (r, rw, rh) => {
            E.bgCliffDawn(r, rw, rh, { mode: 'golden_meadow', frame: f, scrollX: Math.round(t * 200) });
            drawCharacter(r, { id: 'heima_horse', x: 358, y: 218, scale: 1, facing: 'right', action: 'run', lighting: 'warm_dawn', frame: f });
          },
          240, PAL.GOLD_HI
        );
      }
    },

    // ======================= ACT 2: VERSE 1A (S07 – S16) =======================
    {
      id: 'S07', start: '00:19.32', end: '00:21.76', type: 'LS', singer: '李荣浩(独唱)',
      role: '黑马图腾', lyric: '黑马奔向那个事外桃源', transFx: 'mist_roll', mistCol: PAL.GOLD,
      render(ctx, w, h, t, f) {
        E.bgCliffDawn(ctx, w, h, { mode: 'split_dawn', frame: f, showVillage: true });
        const hx = Math.round(168 + t * 184);
        drawCharacter(ctx, { id: 'heima_horse', x: hx, y: 216, scale: 1, facing: 'right', action: 'run', lighting: 'warm_dawn', frame: f });
        E.rect(ctx, hx - 34, 212, 6, 3, PAL.GOLD); E.rect(ctx, hx - 48, 206, 5, 3, PAL.OCHRE);
      }
    },
    {
      id: 'S08', start: '00:21.76', end: '00:24.66', type: 'MCU', singer: '李荣浩(独唱)',
      role: '⑥暗棕+红丝带', lyric: '说它命不由天不要再蒙着眼', transFx: 'light_sweep', sweepCol: PAL.RED_L,
      render(ctx, w, h, t, f) {
        E.ditherHGrad(ctx, 0, 0, w, h, t < 0.35 ? [PAL.DARK, PAL.SLATE_D, PAL.SLATE_M, PAL.OCHRE] : [PAL.DARK, PAL.SLATE_D, PAL.OCHRE, PAL.GOLD]);
        if (t < 0.42) {
          drawCloseUp(ctx, { x: 228, y: 274, outfit: 'dark_leather', hideGlasses: true, facing: 'front', expression: 'fierce', action: 'remove_blindfold', prop: 'blindfold_red', lighting: 'warm_dawn', frame: f });
        } else {
          drawCloseUp(ctx, { x: 228, y: 274, outfit: 'dark_leather', hideGlasses: true, facing: 'front', expression: 'fierce', action: 'stand_proud', prop: 'none', lighting: 'warm_dawn', frame: 0 });
          const rx = Math.round(274 + ((t - 0.42) / 0.58) * 200);
          if (rx < w + 20) E.drawRedRibbonProp(ctx, rx, 118 - Math.round((t - 0.42) * 26), f, 48);
        }
      }
    },
    {
      id: 'S09', start: '00:24.66', end: '00:27.36', type: 'MS', singer: '李荣浩(独唱)',
      role: '日常灰卫衣+熊', lyric: '孤独向来都是雪上加盐', transFx: 'mist_roll', mistCol: PAL.SLATE_L,
      render(ctx, w, h, t, f) {
        E.bgStudioDesk(ctx, w, h, { frame: f });
        const writing = t < 0.65;
        drawCharacter(ctx, { x: 262, y: 222, outfit: 'grey_sweatshirt', facing: 'front', expression: blinkExpr('sad', f), action: 'desk_write', prop: 'pen_notebook', lighting: 'warm_dawn', frame: writing ? f : 1 });
        const inkLen = Math.round(Math.min(1, t / 0.65) * 9);
        E.line(ctx, 256, 198, 256 + inkLen, 198, PAL.INK, 1);
        drawCharacter(ctx, { id: 'bear_buddy', x: 312, y: 200, scale: 1, lighting: 'warm_dawn' });
        E.rect(ctx, 214, 193, 9, 8, PAL.WHITE);
        const stOff = f % 5;
        E.px(ctx, 218, 189 - stOff, PAL.MIST); E.px(ctx, 219, 184 - stOff, PAL.SLATE_L);
      }
    },
    {
      id: 'S10', start: '00:27.36', end: '00:30.22', type: 'MS', singer: '李荣浩(独唱)',
      role: '⑥暗棕皮风衣正面', lyric: '若能视而不见方可攻其不备', transFx: 'whip_right',
      render(ctx, w, h, t, f) {
        const scroll = Math.round(t * 78);
        E.bgRainAlley(ctx, w, h, { frame: f, scrollX: 48 + scroll, withCrowd: true });
        const hx = Math.round(206 + t * 34);
        E.drawFloorReflection(ctx, hx, 224, PAL.LEATH_D, PAL.RED_D, 22);
        drawHeroMedium(ctx, { x: hx, y: 224, outfit: 'dark_leather', expression: 'calm', action: 'walk_3q_right', prop: 'none', lighting: 'cold_rain', frame: f });
        E.drawForegroundCommuters(ctx, w, h, scroll, false);
      }
    },
    {
      id: 'S11', start: '00:30.22', end: '00:32.30', type: 'CU', singer: '李荣浩(主+垫)',
      role: '③白衫酒红带', lyric: '缰绳总会言之有理的出现（前半）', transFx: 'bayer', transDur: 0.22,
      render(ctx, w, h, t, f) {
        E.bgNewspaperReins(ctx, w, h, { frame: f, shattered: false });
        drawCloseUp(ctx, { x: 240, y: 274, outfit: 'white_shirt_red', facing: 'front', expression: blinkExpr('calm', f), action: 'idle', prop: 'none', lighting: 'cold_rain', frame: 0 });
        const dropY = Math.round(32 + easeOut(t) * 168);
        E.line(ctx, 188, 0, 198, dropY, PAL.INK, 4); E.line(ctx, 189, 0, 199, dropY, PAL.SLATE_D, 1);
        E.line(ctx, 292, 0, 282, dropY, PAL.INK, 4); E.line(ctx, 293, 0, 283, dropY, PAL.SLATE_D, 1);
      }
    },
    {
      id: 'S12', start: '00:32.30', end: '00:34.18', type: 'MCU', singer: '李荣浩(主+垫)',
      role: '③白衫酒红带', lyric: '缰绳总会言之有理的出现（后半）', transFx: 'split', transDir: 'tri_open', transDur: 0.28,
      render(ctx, w, h, t, f) {
        E.bgNewspaperReins(ctx, w, h, { frame: f, shattered: false });
        drawCloseUp(ctx, { x: 240, y: 266, outfit: 'white_shirt_red', facing: 'front', expression: 'fierce', action: 'play_guitar_stand', prop: 'guitar_white_prs', lighting: 'cold_rain', frame: 0 });
        E.line(ctx, 196, 0, 202, 210, PAL.INK, 3); E.line(ctx, 284, 0, 278, 210, PAL.INK, 3);
      }
    },
    {
      id: 'S13', start: '00:34.18', end: '00:36.20', type: 'SPLIT', singer: '李荣浩(主+和)',
      role: '③白衫酒红带', lyric: '用各种大众语言（三格竖分屏）', transFx: 'split', transDir: 'tri_close', transDur: 0.26,
      render(ctx, w, h, t, f) {
        E.bgNewspaperReins(ctx, w, h, { frame: f, shattered: false, showCrowd: true });
        E.rect(ctx, 146, 0, 188, h, PAL.INK);
        E.ditherVGrad(ctx, 150, 0, 180, h, [PAL.SLATE_M, PAL.MIST, PAL.SLATE_L]);
        drawCloseUp(ctx, { x: 240, y: 274, outfit: 'white_shirt_red', facing: 'front', expression: 'singing', action: 'play_guitar_stand', prop: 'guitar_white_prs', lighting: 'neutral', frame: f });
      }
    },
    {
      id: 'S14', start: '00:36.20', end: '00:38.00', type: 'MCU', singer: '李荣浩(主+和)',
      role: '③白衫酒红带', lyric: '用各种大众语言（重扫震碎缰绳）', transFx: 'light_sweep', sweepCol: PAL.GOLD_HI,
      shakeAt: [0.0],
      render(ctx, w, h, t, f) {
        E.bgNewspaperReins(ctx, w, h, { frame: f, shattered: true });
        drawCloseUp(ctx, { x: 240, y: 266, outfit: 'white_shirt_red', facing: 'front', expression: 'fierce', action: 'play_guitar_rock', prop: 'guitar_white_prs', lighting: 'warm_dawn', frame: t < 0.35 ? f : 1 });
        for (let a = 0; a < 10; a++) {
          const ang = (a / 10) * Math.PI * 2 + 0.2;
          const r = Math.round(48 + t * 110);
          const sx = Math.round(232 + Math.cos(ang) * r), sy = Math.round(200 + Math.sin(ang) * r * 0.65);
          E.line(ctx, sx, sy, sx + Math.round(Math.cos(ang) * 14), sy + Math.round(Math.sin(ang) * 10), a % 2 === 0 ? PAL.GOLD_HI : PAL.INK, 2);
        }
      }
    },
    {
      id: 'S15', start: '00:38.00', end: '00:39.80', type: 'LS', singer: '纯器乐',
      role: '黑马图腾', lyric: '过门1：碎缰化草絮 · 黑马踏溪奔村边', transFx: 'mist_roll', mistCol: PAL.MIST,
      render(ctx, w, h, t, f) {
        E.bgVillageMeadow(ctx, w, h, { mode: 'creek', frame: f, scrollX: Math.round(t * 100) });
        const hx = Math.round(176 + t * 172);
        E.drawFloorReflection(ctx, hx, 222, PAL.DARK, PAL.DARK, 16);
        drawCharacter(ctx, { id: 'heima_horse', x: hx, y: 222, scale: 1, facing: 'right', action: 'run', lighting: 'warm_dawn', frame: f });
        E.drawDust(ctx, w, h, f, 44, PAL.WHITE, 150);
      }
    },
    {
      id: 'S16', start: '00:39.80', end: '00:41.52', type: 'MS', singer: '纯器乐',
      role: '④奶绿正面入村', lyric: '过门1：背吉他步入细雨灰瓦村口', transFx: 'whip_right',
      render(ctx, w, h, t, f) {
        E.bgVillageMeadow(ctx, w, h, { mode: 'village_meadow', frame: f, scrollX: Math.round(t * 30) });
        drawHeroMedium(ctx, { x: Math.round(176 + t * 38), y: 224, outfit: 'sage_green_tie', expression: 'calm', action: 'walk_3q_right', prop: 'guitar_back', lighting: 'cold_rain', frame: f });
      }
    },

    // ======================= ACT 3: VERSE 1B + DROP 1 (S17 – S25) =======================
    {
      id: 'S17', start: '00:41.52', end: '00:44.08', type: 'LS', singer: '李荣浩(独唱)',
      role: '④奶绿3/4顺向走+黑马', lyric: '黑马路过村庄路过草原', transFx: 'mist_roll', mistCol: PAL.SLATE_L,
      render(ctx, w, h, t, f) {
        E.bgVillageMeadow(ctx, w, h, { mode: 'village_meadow', frame: f, scrollX: 30 + Math.round(t * 54) });
        drawCharacter(ctx, { id: 'heima_horse', x: Math.round(282 + t * 136), y: 198, scale: 1, facing: 'right', action: 'run', lighting: 'warm_dawn', frame: f });
        drawHeroMedium(ctx, { x: Math.round(168 + t * 48), y: 226, outfit: 'sage_green_tie', expression: 'calm', action: 'walk_3q_right', prop: 'guitar_back', lighting: 'neutral', frame: f });
        E.drawForegroundGrass(ctx, w, 224, f, false);
      }
    },
    {
      id: 'S18', start: '00:44.08', end: '00:46.92', type: 'MS', singer: '李荣浩(独唱)',
      role: '④奶绿正面接雨', lyric: '能躲雨的屋檐出于本性留恋', transFx: 'bayer', transDur: 0.24,
      render(ctx, w, h, t, f) {
        // C05 LOCKED EAVES: 1.5x front hero under eaves extending right hand into drip line (x=232) catching droplets!
        E.bgVillageMeadow(ctx, w, h, { mode: 'eaves', frame: f });
        const catching = t < 0.65;
        drawHeroMedium(ctx, { x: 194, y: 224, outfit: 'sage_green_tie', expression: blinkExpr('sad', f), action: catching ? 'catch_rain' : 'idle', prop: 'guitar_back', lighting: 'warm_dawn', frame: 0 });
        if (catching) {
          // Physical eaves droplets splashing off outstretched sculpted hand at x=234!
          E.px(ctx, 232, 160, PAL.WHITE);
          if (f % 2 === 0) { E.px(ctx, 229, 157, PAL.MIST); E.px(ctx, 236, 157, PAL.WHITE); }
        }
      }
    },
    {
      id: 'S19', start: '00:46.92', end: '00:49.68', type: 'MS', singer: '李荣浩(独唱)',
      role: '④奶绿步入雨幕', lyric: '不问前程或许能走更远', transFx: 'mist_roll', mistCol: PAL.SLATE_D,
      render(ctx, w, h, t, f) {
        E.bgVillageMeadow(ctx, w, h, { mode: 'eaves', frame: f });
        const hx = Math.round(196 + t * 108);
        const lit = hx < 234 ? 'warm_dawn' : 'cold_rain';
        const hy = hx < 234 ? 224 : 228;
        if (hx >= 234) E.drawFloorReflection(ctx, hx, hy, PAL.BLUE_D, PAL.RED_D, 18);
        drawHeroMedium(ctx, { x: hx, y: hy, outfit: 'sage_green_tie', expression: 'calm', action: 'walk_3q_right', prop: 'guitar_back', lighting: lit, frame: f });
        if (hx >= 234 && f % 2 === 0) {
          E.px(ctx, hx - 5, hy - 96, PAL.WHITE); E.px(ctx, hx + 8, hy - 66, PAL.MIST);
        }
      }
    },
    {
      id: 'S20', start: '00:49.68', end: '00:52.56', type: 'LS', singer: '李荣浩(独唱)',
      role: '②黑战甲正面立崖', lyric: '最好无路可退自然心无杂念', transFx: 'iris', transDur: 0.26,
      render(ctx, w, h, t, f) {
        E.bgCliffDawn(ctx, w, h, { mode: 'storm_cliff', frame: f, showVillage: false, cliffRight: true });
        drawHeroMedium(ctx, { x: 214, y: 218, outfit: 'black_armor', expression: 'fierce', action: 'play_guitar_stand', prop: 'guitar_tele_western', lighting: 'stage_red', frame: 0 });
      }
    },
    {
      id: 'S21', start: '00:52.56', end: '00:54.80', type: 'MCU', singer: '李荣浩(主+厚)',
      role: '②黑战甲正面特写', lyric: '造旷世免不了（暗红逆光架琴）', transFx: 'light_sweep', sweepCol: PAL.RED_L,
      render(ctx, w, h, t, f) {
        E.ditherVGrad(ctx, 0, 0, w, h, [PAL.INK, PAL.RED_D, PAL.DARK]);
        drawCloseUp(ctx, { x: 240, y: 266, outfit: 'black_armor', facing: 'front', expression: 'fierce', action: 'play_guitar_stand', prop: 'guitar_tele_western', lighting: 'stage_red', frame: t < 0.5 ? 0 : 1 });
      }
    },
    {
      id: 'S22', start: '00:54.80', end: '00:56.95', type: 'CU', singer: '李荣浩(主+厚)',
      role: '②黑战甲正面扫弦', lyric: '自己挥的鞭（猛劈扫弦蓄满临界）', transType: 'T5', transFx: 'none',
      render(ctx, w, h, t, f, mode) {
        if (mode !== 'storyboard' && t >= 0.80) {
          E.bgCliffDawn(ctx, w, h, { mode: 'storm_cliff', frame: f, showVillage: false, cliffRight: true });
          drawCharacter(ctx, { id: 'heima_horse', x: 264, y: 186, scale: 1, facing: 'right', action: 'jump', lighting: 'stage_red', frame: 1 });
          return;
        }
        // 100% FRONT HD rock strum — NO side face!
        E.ditherVGrad(ctx, 0, 0, w, h, [PAL.INK, PAL.RED_D, PAL.RED_M]);
        drawCloseUp(ctx, { x: 240, y: 266, outfit: 'black_armor', facing: 'front', expression: 'fierce', action: 'play_guitar_rock', prop: 'guitar_tele_western', lighting: 'stage_red', frame: t < 0.45 ? 0 : 1 });
        if (t >= 0.40) {
          E.line(ctx, 194, 188, 286, 232, PAL.GOLD_HI, 3);
          E.line(ctx, 194, 188, 286, 232, PAL.WHITE, 1);
        }
      }
    },
    {
      id: 'S23', start: '00:56.95', end: '00:57.17', type: 'ECU', singer: '无声急停',
      role: '纯黑+金火种', lyric: '⚠️ 急停1前静默(-53.0dB)：1px金光火种', transType: 'T5', transFx: 'none',
      render(ctx, w, h) {
        E.rect(ctx, 0, 0, w, h, PAL.INK);
        E.rect(ctx, 239, 126, 3, 3, PAL.WHITE);
        E.px(ctx, 237, 127, PAL.GOLD_HI); E.px(ctx, 243, 127, PAL.GOLD_HI);
        E.px(ctx, 240, 124, PAL.GOLD); E.px(ctx, 240, 130, PAL.GOLD);
      }
    },
    {
      id: 'S24', start: '00:57.17', end: '00:57.64', type: 'ECU', singer: '鞭响音效',
      role: '金红鞭影', lyric: '⚠️ 00:57.19 刮弦鞭响：斜向光裂劈屏', transType: 'T5', transFx: 'none',
      shakeAt: [0.02],
      render(ctx, w, h) { E.drawMacroWhipSlash(ctx, w, h, false); }
    },
    {
      id: 'S25', start: '00:57.64', end: '00:58.21', type: 'LS', singer: '绝对静默',
      role: '③剪影(零位移)', lyric: '⚠️ 0.57s绝对真空(-65.8dB)：黑马镇剪影', transType: 'T5', transFx: 'none',
      render(ctx, w, h) {
        E.bgConcertStage(ctx, w, h, { theme: 'silhouette', view: 'tour_main_tstage', frame: 0 });
        drawHeroSilhouette(ctx, 240, 218, PAL.GOLD, false);
      }
    },

    // ======================= ACT 4: CHORUS 1 — 5 机位「黑马镇」巡演舞美 (S26 – S35) =======================
    {
      id: 'S26', start: '00:58.21', end: '01:00.80', type: 'LS', singer: '李荣浩(主+和)',
      role: '③白衫+巨型黑马雕塑', lyric: '你骄傲的存在（00:58.58 黑马镇主台首亮！）', transFx: 'light_sweep', sweepCol: PAL.GOLD_HI,
      shakeAt: [0.37],
      render(ctx, w, h, t, f, mode) {
        if (mode !== 'storyboard' && t < 0.14) {
          E.bgConcertStage(ctx, w, h, { theme: 'silhouette', view: 'tour_main_tstage', frame: 0 });
          drawHeroSilhouette(ctx, 240, 218, PAL.GOLD_HI, true);
          return;
        }
        const lift = Math.round(easeOut(t) * 14);
        E.bgConcertStage(ctx, w, h, { theme: 'warm_gold', view: 'tour_main_tstage', liftPx: lift, frame: f });
        E.drawFloorReflection(ctx, 240, 218 - lift, PAL.RED_M, PAL.WHITE, 18);
        drawHeroMedium(ctx, { x: 240, y: 218 - lift, outfit: 'white_shirt_red', expression: 'singing', action: 'play_guitar_stand', prop: 'guitar_white_prs', lighting: 'warm_dawn', frame: f });
        E.drawDryIceMist(ctx, w, h, 224, f, PAL.GOLD_HI);
      }
    },
    {
      id: 'S27', start: '01:00.80', end: '01:03.46', type: 'MCU', singer: '李荣浩(主+和)',
      role: '③白衫低角仰拍', lyric: '在百年之外也醒着', transFx: 'whip_right',
      render(ctx, w, h, t, f) {
        // VIEW 2: Low-angle heroic up-shot behind wedge monitors & towering Giant Black Horse!
        E.bgConcertStage(ctx, w, h, { theme: 'warm_gold', view: 'tour_low_hero', frame: f });
        drawCloseUp(ctx, { x: 224, y: 266, outfit: 'white_shirt_red', facing: 'front', expression: 'singing', action: 'play_guitar_rock', prop: 'guitar_white_prs', lighting: 'warm_dawn', frame: f });
      }
    },
    {
      id: 'S28', start: '01:03.46', end: '01:06.10', type: 'MS', singer: '李荣浩(主+和)',
      role: '黑马图腾', lyric: '你骄傲的存在（暖金荒原悬崖跃步）', transFx: 'light_sweep', sweepCol: PAL.GOLD_HI,
      render(ctx, w, h, t, f) {
        E.bgCliffDawn(ctx, w, h, { mode: 'golden_meadow', frame: f, scrollX: Math.round(t * 140), showVillage: false });
        const arc = Math.round(Math.sin(t * Math.PI) * 16);
        drawCharacter(ctx, { id: 'heima_horse', x: Math.round(196 + t * 114), y: 218 - arc, scale: 1, facing: 'right', action: t > 0.25 && t < 0.75 ? 'jump' : 'run', lighting: 'warm_dawn', frame: f });
        E.drawDust(ctx, w, h, f, 48, PAL.GOLD_HI, 280);
      }
    },
    {
      id: 'S29', start: '01:06.10', end: '01:09.04', type: 'CU', singer: '李荣浩(主+和)',
      role: '③白衫45°斜角舞台', lyric: '在败了也值得（斜角乐队与动态音波屏）', transFx: 'split', transDir: 'lr_open_from_right', transDur: 0.28,
      render(ctx, w, h, t, f) {
        // VIEW 3: 45° diagonal concert stage + 100% FRONT HD close-up!
        E.bgConcertStage(ctx, w, h, { theme: 'warm_gold', view: 'tour_diag_band', frame: f });
        drawCloseUp(ctx, { x: 224, y: 266, outfit: 'white_shirt_red', facing: 'front', expression: 'singing', action: 'play_guitar_stand', prop: 'guitar_white_prs', lighting: 'warm_dawn', frame: f });
        E.drawDust(ctx, w, h, f, 30, PAL.GOLD_HI, 290);
      }
    },
    {
      id: 'S30', start: '01:09.04', end: '01:11.60', type: 'SPLIT', singer: '李荣浩(主+和)',
      role: '灰卫衣 / ③白衫', lyric: '你骄傲的存在（空荡旧台×黑马镇主台）', transFx: 'mist_roll', mistCol: PAL.GOLD_HI,
      render(ctx, w, h, t, f) {
        E.drawSplitLR(ctx,
          (l, lw, lh) => {
            E.bgConcertStage(l, lw, lh, { theme: 'old_empty', view: 'tour_main_tstage', frame: f });
            E.drawFloorReflection(l, 120, 222, PAL.SLATE_M, PAL.RED_D, 16);
            drawHeroMedium(l, { x: 120, y: 222, outfit: 'grey_sweatshirt', expression: 'singing', action: 'play_guitar_stand', prop: 'guitar_acoustic', lighting: 'cold_rain', frame: f });
          },
          (r, rw, rh) => {
            E.bgConcertStage(r, rw, rh, { theme: 'warm_gold', view: 'tour_main_tstage', liftPx: 10, frame: f });
            E.drawFloorReflection(r, 360, 214, PAL.RED_M, PAL.WHITE, 18);
            drawHeroMedium(r, { x: 360, y: 214, outfit: 'white_shirt_red', expression: 'singing', action: 'play_guitar_stand', prop: 'guitar_white_prs', lighting: 'warm_dawn', frame: f });
          },
          240, PAL.GOLD_HI
        );
      }
    },
    {
      id: 'S31', start: '01:11.60', end: '01:14.62', type: 'LS', singer: '李荣浩(主+和)',
      role: '③白衫+观众灯海', lyric: '在百年之外也活着（穿过干冰与灯牌海）', transFx: 'light_sweep', sweepCol: PAL.GOLD_HI,
      render(ctx, w, h, t, f) {
        // VIEW 4: Crowd lightsticks + fan signs + dry ice mist rolling across extended T-stage!
        E.bgConcertStage(ctx, w, h, { theme: 'warm_gold', view: 'tour_crowd_mist', liftPx: 14, frame: f });
        drawHeroMedium(ctx, { x: 240, y: 204, outfit: 'white_shirt_red', expression: 'singing', action: 'play_guitar_stand', prop: 'guitar_white_prs', lighting: 'warm_dawn', frame: f });
        E.drawDryIceMist(ctx, w, h, 212, f, PAL.GOLD_HI);
      }
    },
    {
      id: 'S32', start: '01:14.62', end: '01:17.40', type: 'MS', singer: '李荣浩(主+和)',
      role: '③白衫低角指天', lyric: '你骄傲的存在（指天+音箱旁红绸彩蛋）', transFx: 'iris', transDur: 0.28,
      render(ctx, w, h, t, f) {
        E.bgConcertStage(ctx, w, h, { theme: 'warm_gold', view: 'tour_low_hero', redRibbon: true, frame: f });
        drawHeroMedium(ctx, { x: 224, y: 218, outfit: 'white_shirt_red', expression: 'fierce', action: t < 0.25 ? 'stand_proud' : 'point_sky', prop: 'none', lighting: 'warm_dawn', frame: 0 });
      }
    },
    {
      id: 'S33', start: '01:17.40', end: '01:20.50', type: 'MCU', singer: '李荣浩(主+和)',
      role: '③暗场单束顶光', lyric: '再来已是伯乐（单束暖光圆环望星灯）', transFx: 'bayer', transDur: 0.65,
      render(ctx, w, h, t, f) {
        // VIEW 5: Solo overhead spotlight cylinder + distant stadium phone lights!
        E.bgConcertStage(ctx, w, h, { theme: 'warm_gold', view: 'tour_solo_spot', frame: f });
        drawCloseUp(ctx, { x: 240, y: 274, outfit: 'white_shirt_red', facing: 'front', expression: blinkExpr(t < 0.35 ? 'calm' : 'happy', f), action: 'idle', prop: 'none', lighting: 'warm_dawn', frame: 0 });
      }
    },
    {
      id: 'S34', start: '01:20.50', end: '01:23.80', type: 'LS', singer: '李荣浩(抒情)',
      role: '黑马图腾', lyric: '每当黑马抬起头遥望着星河（前半）', transFx: 'bayer', transDur: 0.35,
      render(ctx, w, h, t, f) {
        E.bgStarryNight(ctx, w, h, { mode: 'hill', frame: f });
        drawCharacter(ctx, { id: 'heima_horse', x: 228, y: 216, scale: 1, facing: 'right', action: 'idle', lighting: 'stage_blue', frame: 0 });
      }
    },
    {
      id: 'S35', start: '01:23.80', end: '01:26.95', type: 'LS', singer: '李荣浩+尾音',
      role: '④奶绿正面+黑马', lyric: '每当黑马抬起头遥望着星河（流星划过）', transFx: 'light_sweep', sweepCol: PAL.WHITE,
      render(ctx, w, h, t, f, mode) {
        const tiltY = mode === 'storyboard' ? 0 : Math.round(Math.max(0, (t - 0.35) / 0.65) * 28);
        E.bgStarryNight(ctx, w, h, { mode: 'hill', frame: f, shootingStar: false });
        if (mode === 'storyboard' || t > 0.40) {
          const st = mode === 'storyboard' ? 0.75 : clamp01((t - 0.40) / 0.52);
          const sx = Math.round(120 + st * 236), sy = Math.round(38 + st * 42);
          E.line(ctx, sx - 42, sy - 9, sx, sy, PAL.BLUE_HI, 2);
          E.line(ctx, sx - 18, sy - 4, sx, sy, PAL.WHITE, 3);
        }
        drawCharacter(ctx, { id: 'heima_horse', x: 196, y: 216 + tiltY, scale: 1, facing: 'right', action: 'idle', lighting: 'stage_blue', frame: 0 });
        drawHeroMedium(ctx, { x: 288, y: 222 + tiltY, outfit: 'sage_green_tie', expression: blinkExpr('calm', f), action: 'idle', prop: 'none', lighting: 'stage_blue', frame: 0 });
      }
    },

    // ======================= ACT 5: INTERLUDE 1 + VERSE 2A (S36 – S47) =======================
    {
      id: 'S36', start: '01:26.95', end: '01:30.40', type: 'MS', singer: '李荣浩(Hey!)',
      role: '①蓝条纹无袖正面', lyric: '间奏1：「Hey!」阳光天台银麦登场', transFx: 'whip_right',
      shakeAt: [0.05],
      render(ctx, w, h, t, f) {
        E.bgSunlitRooftop(ctx, w, h, { frame: f, scrollX: 0 });
        drawHeroMedium(ctx, { x: 240, y: 224, outfit: 'blue_sleeveless', expression: t < 0.45 ? 'fierce' : 'happy', action: 'hold_mic_sing', prop: 'mic_silver', lighting: 'warm_dawn', frame: f });
      }
    },
    {
      id: 'S37', start: '01:30.40', end: '01:34.00', type: 'MS', singer: '纯器乐',
      role: '①蓝条纹天台阔步', lyric: '间奏1：天台正面大步流星行走打拍', transFx: 'iris', transDur: 0.26,
      render(ctx, w, h, t, f) {
        E.bgSunlitRooftop(ctx, w, h, { frame: f, scrollX: Math.round(t * 92) });
        drawHeroMedium(ctx, { x: Math.round(192 + t * 52), y: 224, outfit: 'blue_sleeveless', expression: 'happy', action: 'walk_3q_right', prop: 'mic_silver', lighting: 'warm_dawn', frame: f });
      }
    },
    {
      id: 'S38', start: '01:34.00', end: '01:37.40', type: 'CU', singer: '纯器乐',
      role: '柔边雕塑手握银麦', lyric: '间奏1：栏杆红丝带残角 → 柔边分指握银麦', transFx: 'whip_left',
      render(ctx, w, h, t, f) {
        E.drawMacroSilverMic(ctx, w, h, f);
      }
    },
    {
      id: 'S39', start: '01:37.40', end: '01:39.86', type: 'MCU', singer: '李荣浩(独唱)',
      role: '①蓝条纹高清特写', lyric: '黑马奔向那个事外桃源', transFx: 'light_sweep', sweepCol: PAL.GOLD_HI,
      render(ctx, w, h, t, f) {
        E.bgSunlitRooftop(ctx, w, h, { frame: f, scrollX: 18 });
        drawCloseUp(ctx, { x: 240, y: 270, outfit: 'blue_sleeveless', facing: 'front', expression: 'singing', action: 'hold_mic_sing', prop: 'mic_silver', lighting: 'warm_dawn', frame: f });
      }
    },
    {
      id: 'S40', start: '01:39.86', end: '01:42.74', type: 'MS', singer: '李荣浩(独唱)',
      role: '①蓝条纹指天', lyric: '说它命不由天不要再蒙着眼', transFx: 'mist_roll', mistCol: PAL.SLATE_D,
      render(ctx, w, h, t, f) {
        E.bgSunlitRooftop(ctx, w, h, { frame: f, scrollX: 24 });
        drawHeroMedium(ctx, { x: 240, y: 224, outfit: 'blue_sleeveless', expression: 'fierce', action: t < 0.25 ? 'hold_mic_sing' : 'point_sky', prop: 'mic_silver', lighting: 'warm_dawn', frame: 0 });
      }
    },
    {
      id: 'S41', start: '01:42.74', end: '01:45.50', type: 'MS', singer: '李荣浩(独唱)',
      role: '④奶绿站台长椅', lyric: '孤独向来都是雪上加盐（前景伞客穿行）', transFx: 'bayer', transDur: 0.26,
      render(ctx, w, h, t, f) {
        E.bgRainStation(ctx, w, h, { frame: f });
        drawHeroMedium(ctx, { x: 234, y: 224, outfit: 'sage_green_tie', expression: blinkExpr('sad', f), action: 'sit_chair', prop: 'none', lighting: 'cold_rain', frame: 0 });
        E.drawForegroundCommuters(ctx, w, h, Math.round(t * 140), true);
      }
    },
    {
      id: 'S42', start: '01:45.50', end: '01:48.30', type: 'MCU', singer: '李荣浩(独唱)',
      role: '④奶绿正面持黑麦', lyric: '若能视而不见方可攻其不备', transFx: 'whip_right',
      render(ctx, w, h, t, f) {
        // 100% FRONT HD close-up rising from bench — NO ugly side profile!
        E.bgRainStation(ctx, w, h, { frame: f });
        const riseY = Math.round(284 - easeOut(Math.min(1, t / 0.30)) * 14);
        drawCloseUp(ctx, { x: 240, y: riseY, outfit: 'sage_green_tie', facing: 'front', expression: 'fierce', action: 'hold_mic_sing', prop: 'mic_black', lighting: 'cold_rain', frame: 0 });
        E.drawRain(ctx, w, h, f, 48, PAL.MIST);
      }
    },
    {
      id: 'S43', start: '01:48.30', end: '01:51.00', type: 'MS', singer: '李荣浩(主+垫)',
      role: '①蓝条纹灰网格', lyric: '缰绳总会言之有理的出现（3D网格包裹）', transFx: 'iris', transDur: 0.24,
      render(ctx, w, h, t, f) {
        E.bgSunlitRooftop(ctx, w, h, { frame: f, gridMode: 'cage' });
        drawHeroMedium(ctx, { x: 240, y: 224, outfit: 'blue_sleeveless', expression: 'calm', action: 'hold_mic_sing', prop: 'mic_silver', lighting: 'cold_rain', frame: 0 });
        for (const gx of [170, 212, 268, 310]) E.line(ctx, gx, 0, gx, 238, PAL.DARK, 2);
      }
    },
    {
      id: 'S44', start: '01:51.00', end: '01:53.42', type: 'CU', singer: '李荣浩(主+和)',
      role: '①蓝条纹痞笑蓄力', lyric: '用各种大众语言（自信痞笑蓄力）', transType: 'T5', transFx: 'none',
      render(ctx, w, h, t, f) {
        E.bgSunlitRooftop(ctx, w, h, { frame: f, gridMode: 'cage' });
        drawCloseUp(ctx, { x: 240, y: 274, outfit: 'blue_sleeveless', facing: 'front', expression: t < 0.45 ? 'happy' : 'fierce', action: 'hold_mic_sing', prop: 'mic_silver', lighting: 'warm_dawn', frame: 0 });
        E.line(ctx, 180, 0, 180, 240, PAL.DARK, 2); E.line(ctx, 300, 0, 300, 240, PAL.DARK, 2);
      }
    },
    {
      id: 'S45', start: '01:53.42', end: '01:56.20', type: 'FS', singer: '李荣浩(主+和)',
      role: '①蓝条纹腾空破网', lyric: '用各种大众语言（01:53.42 腾空震碎网格！）', transFx: 'light_sweep', sweepCol: PAL.GOLD_HI,
      shakeAt: [0.0],
      render(ctx, w, h, t, f) {
        E.bgSunlitRooftop(ctx, w, h, { frame: f, gridMode: 'shatter' });
        const jumpY = Math.round(224 - easeOut(Math.min(1, t * 2.2)) * 38);
        E.ellipse(ctx, 240, 224, 14, 3, PAL.DARK);
        drawHeroMedium(ctx, { x: 240, y: jumpY, outfit: 'blue_sleeveless', expression: 'fierce', action: 'jump_peak', prop: 'mic_silver', lighting: 'warm_dawn', frame: f });
        for (let a = 0; a < 10; a++) {
          const ang = (a / 10) * Math.PI * 2;
          const dist = Math.round(32 + t * 90);
          E.rect(ctx, 240 + Math.cos(ang) * dist, (jumpY - 48) + Math.sin(ang) * dist * 0.65, 4, 3, PAL.GOLD_HI);
        }
      }
    },
    {
      id: 'S46', start: '01:56.20', end: '01:57.95', type: 'MS', singer: '纯器乐',
      role: '①蓝条纹落地缓冲', lyric: '过门2：稳健落地缓冲 · 尘埃滚散', transFx: 'mist_roll', mistCol: PAL.OCHRE,
      render(ctx, w, h, t, f) {
        E.bgSunlitRooftop(ctx, w, h, { frame: f, gridMode: 'shatter' });
        const landY = Math.round(192 + easeOut(Math.min(1, t * 3.0)) * 32);
        drawHeroMedium(ctx, { x: 240, y: landY, outfit: 'blue_sleeveless', expression: 'calm', action: t < 0.65 ? 'land' : 'stand_proud', prop: 'mic_silver', lighting: 'warm_dawn', frame: 0 });
        const puff = Math.round(t * 48);
        E.rect(ctx, 196 - puff, 222, 14, 3, PAL.MIST); E.rect(ctx, 270 + puff, 222, 14, 3, PAL.MIST);
      }
    },
    {
      id: 'S47', start: '01:57.95', end: '01:59.70', type: 'LS', singer: '纯器乐',
      role: '黑马图腾', lyric: '过门2：黄昏金红草原大道狂奔', transFx: 'whip_right',
      render(ctx, w, h, t, f) {
        E.bgCliffDawn(ctx, w, h, { mode: 'dusk_road', frame: f, scrollX: Math.round(t * 150) });
        drawCharacter(ctx, { id: 'heima_horse', x: Math.round(176 + t * 162), y: 218, scale: 1, facing: 'right', action: 'run', lighting: 'warm_dawn', frame: f });
      }
    },

    // ======================= ACT 6: VERSE 2B + DROP 2 + CHORUS 2 (S48 – S62) =======================
    {
      id: 'S48', start: '01:59.70', end: '02:02.22', type: 'MS', singer: '李荣浩(独唱)',
      role: '日常灰卫衣正面', lyric: '黑马路过村庄路过草原', transFx: 'mist_roll', mistCol: PAL.GOLD,
      render(ctx, w, h, t, f) {
        E.bgVillageMeadow(ctx, w, h, { mode: 'fence_dusk', frame: f, scrollX: Math.round(t * 58) });
        drawHeroMedium(ctx, { x: Math.round(188 + t * 42), y: 226, outfit: 'grey_sweatshirt', expression: 'calm', action: 'walk_3q_right', prop: 'guitar_back', lighting: 'warm_dawn', frame: f });
      }
    },
    {
      id: 'S49', start: '02:02.22', end: '02:05.08', type: 'MCU', singer: '李荣浩(独唱)',
      role: '日常灰卫衣触雨窗', lyric: '能躲雨的屋檐出于本性留恋', transFx: 'bayer', transDur: 0.32,
      render(ctx, w, h, t, f) {
        E.ditherVGrad(ctx, 0, 0, w, h, [PAL.INK, PAL.DARK, PAL.SLATE_D]);
        E.rect(ctx, 0, 0, 316, h, PAL.LEATH_D);
        for (let wy = 16; wy < h; wy += 18) E.line(ctx, 0, wy, 316, wy, PAL.INK, 1);
        E.rect(ctx, 26, 26, 256, 190, PAL.INK);
        E.ditherVGrad(ctx, 32, 32, 244, 178, [PAL.OCHRE, PAL.GOLD, PAL.GOLD_HI, PAL.GOLD]);
        E.rect(ctx, 32, 170, 244, 40, PAL.LEATH_M);
        E.line(ctx, 32, 170, 276, 170, PAL.WHITE, 1);
        E.rect(ctx, 64, 161, 50, 9, PAL.WHITE); E.line(ctx, 89, 161, 89, 170, PAL.SLATE_M, 1);
        drawCharacter(ctx, { id: 'bear_buddy', x: 168, y: 170, scale: 1, lighting: 'warm_dawn' });
        E.fillPoly(ctx, [[72, 62], [112, 62], [102, 48], [82, 48]], PAL.LEATH_L);
        E.rect(ctx, 82, 62, 20, 4, PAL.WHITE);
        E.rect(ctx, 152, 32, 6, 178, PAL.LEATH_D); E.rect(ctx, 32, 118, 244, 6, PAL.LEATH_D);
        // 1.5x FRONT hero outside rainy window pressing left palm directly against wet glass!
        if (t < 0.72) {
          E.ditherPoly(ctx, [[260, 144], [278, 144], [278, 166], [260, 166]], PAL.GOLD_HI, 0.30);
          drawHeroMedium(ctx, { x: 310, y: 228, outfit: 'grey_sweatshirt', expression: blinkExpr('sad', f), action: 'touch_glass', prop: 'none', lighting: 'cold_rain', frame: 0 });
        } else {
          drawHeroMedium(ctx, { x: Math.round(310 + ((t - 0.72) / 0.28) * 32), y: 228, outfit: 'grey_sweatshirt', expression: 'calm', action: 'walk_3q_right', prop: 'none', lighting: 'cold_rain', frame: f });
        }
        E.drawRain(ctx, w, h, f, 64, PAL.MIST);
      }
    },
    {
      id: 'S50', start: '02:05.08', end: '02:07.82', type: 'LS', singer: '李荣浩(独唱)',
      role: '⑥皮衣远行背影', lyric: '不问前程或许能走更远', transFx: 'light_sweep', sweepCol: PAL.RED_L,
      render(ctx, w, h, t, f) {
        // One of only 2 kept distant back-silhouette narrative shots (Decision 1)!
        E.bgHighwayStorm(ctx, w, h, { frame: f });
        drawCharacter(ctx, { x: 240, y: Math.round(230 - t * 20), outfit: 'dark_leather', facing: 'back', expression: 'calm', action: 'walk_away', prop: 'guitar_back', lighting: 'warm_dawn', frame: f });
      }
    },
    {
      id: 'S51', start: '02:07.82', end: '02:10.64', type: 'MCU', singer: '李荣浩(独唱)',
      role: '②黑战甲单光特写', lyric: '最好无路可退自然心无杂念', transFx: 'light_sweep', sweepCol: PAL.RED_L,
      render(ctx, w, h, t, f) {
        // 100% FRONT HD in dark crimson solo spotlight ring — NO ugly side profile!
        E.bgConcertStage(ctx, w, h, { theme: 'red_rock', view: 'tour_solo_spot', frame: f });
        drawCloseUp(ctx, { x: 240, y: 266, outfit: 'black_armor', facing: 'front', expression: 'fierce', action: 'play_guitar_stand', prop: 'guitar_tele_western', lighting: 'stage_red', frame: f });
      }
    },
    {
      id: 'S52', start: '02:10.64', end: '02:15.07', type: 'MS', singer: '李荣浩(主+厚)',
      role: '②黑战甲斜角喷火', lyric: '造旷世免不了 自己挥的鞭', transType: 'T5', transFx: 'none',
      render(ctx, w, h, t, f) {
        // VIEW 3: 45° diagonal rock stage + raging PYRO FLAME PILLARS!
        E.bgConcertStage(ctx, w, h, { theme: 'red_rock', view: 'tour_diag_band', pyro: true, frame: f });
        E.drawFloorReflection(ctx, 210, 220, PAL.DARK, PAL.RED_M, 20);
        drawHeroMedium(ctx, { x: 210, y: 220, outfit: 'black_armor', expression: 'fierce', action: 'play_guitar_rock', prop: 'guitar_tele_western', lighting: 'stage_red', frame: f });
      }
    },
    {
      id: 'S53', start: '02:15.07', end: '02:16.35', type: 'LS', singer: '急停2+鞭响',
      role: '双鞭+②剪影', lyric: '⚠️ 镜像急停2：双鞭光裂 + 0.58s绝对真空', transType: 'T5', transFx: 'none',
      shakeAt: [0.27],
      render(ctx, w, h, t, f, mode) {
        if (mode !== 'storyboard') {
          if (t < 0.21) { E.rect(ctx, 0, 0, w, h, PAL.INK); E.rect(ctx, 239, 126, 3, 3, PAL.RED_HI); return; }
          if (t >= 0.55) { E.bgConcertStage(ctx, w, h, { theme: 'silhouette', view: 'tour_main_tstage', frame: 0 }); drawHeroSilhouette(ctx, 240, 218, PAL.RED_L, false); return; }
        }
        E.drawMacroWhipSlash(ctx, w, h, true);
        E.rect(ctx, 0, 0, w, 20, PAL.DARK); E.line(ctx, 0, 20, w, 20, PAL.RED_D, 2);
      }
    },
    {
      id: 'S54', start: '02:16.35', end: '02:19.00', type: 'LS', singer: '李荣浩(主+和)',
      role: '②黑甲+黑马镇喷火', lyric: '你骄傲的存在（02:16.72 暗红主台喷火全亮！）', transFx: 'light_sweep', sweepCol: PAL.RED_L,
      shakeAt: [0.37],
      render(ctx, w, h, t, f, mode) {
        if (mode !== 'storyboard' && t < 0.14) {
          E.bgConcertStage(ctx, w, h, { theme: 'silhouette', view: 'tour_main_tstage', frame: 0 });
          drawHeroSilhouette(ctx, 240, 218, PAL.RED_HI, true);
          return;
        }
        const lift = Math.round(easeOut(t) * 16);
        E.bgConcertStage(ctx, w, h, { theme: 'red_rock', view: 'tour_main_tstage', liftPx: lift, pyro: true, frame: f });
        E.drawFloorReflection(ctx, 240, 218 - lift, PAL.DARK, PAL.RED_L, 18);
        drawHeroMedium(ctx, { x: 240, y: 218 - lift, outfit: 'black_armor', expression: 'fierce', action: 'play_guitar_rock', prop: 'guitar_tele_western', lighting: 'stage_red', frame: f });
        E.drawDryIceMist(ctx, w, h, 224, f, PAL.RED_M);
      }
    },
    {
      id: 'S55', start: '02:19.00', end: '02:21.70', type: 'MCU', singer: '李荣浩(主+和)',
      role: '②黑甲低角正面飙琴', lyric: '在百年之外也醒着（低角正面摇滚扫弦）', transFx: 'whip_right',
      render(ctx, w, h, t, f) {
        // VIEW 2: Low-angle heroic up-shot + 100% FRONT HD guitar hands!
        E.bgConcertStage(ctx, w, h, { theme: 'red_rock', view: 'tour_low_hero', pyro: true, frame: f });
        drawCloseUp(ctx, { x: 224, y: 266, outfit: 'black_armor', facing: 'front', expression: 'singing', action: 'play_guitar_rock', prop: 'guitar_tele_western', lighting: 'stage_red', frame: f });
      }
    },
    {
      id: 'S56', start: '02:21.70', end: '02:24.50', type: 'MS', singer: '李荣浩(主+和)',
      role: '黑马图腾', lyric: '你骄傲的存在（雷雨荒原飞跃断崖）', transFx: 'light_sweep', sweepCol: PAL.RED_L,
      render(ctx, w, h, t, f) {
        E.bgCliffDawn(ctx, w, h, { mode: 'storm_cliff', frame: f, showVillage: false, cliffRight: true });
        const arc = Math.round(Math.sin(t * Math.PI) * 30);
        drawCharacter(ctx, { id: 'heima_horse', x: Math.round(212 + t * 138), y: 206 - arc, scale: 1, facing: 'right', action: 'jump', lighting: 'stage_red', frame: f });
        if (f % 5 === 0 || f % 5 === 1) {
          E.line(ctx, 376, 18, 354, 68, PAL.WHITE, 3); E.line(ctx, 354, 68, 372, 108, PAL.GOLD_HI, 2);
        }
      }
    },
    {
      id: 'S57', start: '02:24.50', end: '02:27.28', type: 'MS', singer: '李荣浩(主+和)',
      role: '②黑甲跪地+干冰', lyric: '在败了也值得（延伸台单膝跪地飙琴）', transFx: 'split', transDir: 'quad_open', transDur: 0.28,
      render(ctx, w, h, t, f) {
        E.bgConcertStage(ctx, w, h, { theme: 'red_rock', view: 'tour_main_tstage', liftPx: 12, frame: f });
        E.ellipse(ctx, 240, 210, 26, 5, PAL.RED_D, PAL.RED_L);
        drawHeroMedium(ctx, { x: 240, y: 208, outfit: 'black_armor', expression: 'fierce', action: 'kneel_solo', prop: 'guitar_tele_western', lighting: 'stage_red', frame: f });
        E.drawDryIceMist(ctx, w, h, 218, f, PAL.MIST);
      }
    },
    {
      id: 'S58', start: '02:27.28', end: '02:30.20', type: 'SPLIT', singer: '李荣浩(多轨和声)',
      role: '4套妆造正面合唱', lyric: '你骄傲的存在（四格多轨和声群感！）', transFx: 'split', transDir: 'quad_close', transDur: 0.26,
      render(ctx, w, h, t, f) {
        const quads = [
          { x: 0,   y: 0,   bg: PAL.RED_D,   outfit: 'black_armor',     action: 'play_guitar_rock',  prop: 'guitar_tele_western', light: 'stage_red' },
          { x: 240, y: 0,   bg: PAL.BLUE_D,  outfit: 'blue_sleeveless', action: 'hold_mic_sing',     prop: 'mic_silver',          light: 'stage_blue' },
          { x: 0,   y: 135, bg: PAL.LEATH_D, outfit: 'white_shirt_red', action: 'play_guitar_stand', prop: 'guitar_white_prs',    light: 'warm_dawn' },
          { x: 240, y: 135, bg: PAL.DARK,    outfit: 'sage_green_tie',  action: 'hold_mic_sing',     prop: 'mic_black',           light: 'warm_dawn' }
        ];
        quads.forEach((q, qi) => {
          ctx.save();
          ctx.beginPath(); ctx.rect(q.x, q.y, 240, 135); ctx.clip();
          E.ditherVGrad(ctx, q.x, q.y, 240, 135, [PAL.INK, q.bg, PAL.DARK]);
          drawHeroMedium(ctx, { x: q.x + 120, y: qi < 2 ? q.y + 126 : q.y + 106, outfit: q.outfit, expression: 'singing', action: q.action, prop: q.prop, lighting: q.light, frame: f });
          ctx.restore();
        });
        E.rect(ctx, 238, 0, 4, h, PAL.INK); E.rect(ctx, 239, 0, 2, h, PAL.GOLD_HI);
        E.rect(ctx, 0, 133, w, 4, PAL.INK); E.rect(ctx, 0, 134, w, 2, PAL.GOLD_HI);
      }
    },
    {
      id: 'S59', start: '02:30.20', end: '02:32.86', type: 'LS', singer: '李荣浩(主+和)',
      role: '②黑甲45°乐队喷火', lyric: '在百年之外也活着（斜角乐队+喷火柱大景！）', transFx: 'light_sweep', sweepCol: PAL.GOLD_HI,
      render(ctx, w, h, t, f) {
        // COMPLETELY REPLACES old rough back-view S59 with dramatic 45° band/amp/pyro front rock shot!
        E.bgConcertStage(ctx, w, h, { theme: 'red_rock', view: 'tour_diag_band', pyro: true, frame: f });
        E.drawFloorReflection(ctx, 198, 220, PAL.DARK, PAL.RED_L, 18);
        drawHeroMedium(ctx, { x: 198, y: 220, outfit: 'black_armor', expression: 'singing', action: 'play_guitar_rock', prop: 'guitar_tele_western', lighting: 'stage_red', frame: f });
      }
    },
    {
      id: 'S60', start: '02:32.86', end: '02:35.80', type: 'MCU', singer: '李荣浩(主+和)',
      role: '④奶绿单光圆环', lyric: '你骄傲的存在（冷金柔光顶光圆环）', transFx: 'bayer', transDur: 0.24,
      render(ctx, w, h, t, f) {
        E.bgConcertStage(ctx, w, h, { theme: 'soft_gold', view: 'tour_solo_spot', frame: f });
        drawCloseUp(ctx, { x: 240, y: 270, outfit: 'sage_green_tie', facing: 'front', expression: 'singing', action: 'hold_mic_sing', prop: 'mic_black', lighting: 'warm_dawn', frame: 0 });
      }
    },
    {
      id: 'S61', start: '02:35.80', end: '02:38.46', type: 'CU', singer: '李荣浩(主+和)',
      role: '④奶绿挥手合唱', lyric: '再来已是伯乐（向星海递麦挥手合唱）', transFx: 'bayer', transDur: 0.65,
      render(ctx, w, h, t, f) {
        E.bgConcertStage(ctx, w, h, { theme: 'soft_gold', view: 'tour_crowd_mist', frame: f });
        drawCloseUp(ctx, { x: 240, y: 270, outfit: 'sage_green_tie', facing: 'front', expression: 'happy', action: 'wave', prop: 'mic_black', lighting: 'warm_dawn', frame: 0 });
      }
    },
    {
      id: 'S62', start: '02:38.46', end: '02:45.10', type: 'MS', singer: '李荣浩(抒情)',
      role: '灰卫衣绿藤秋千', lyric: '每当黑马抬起头遥望着星河（图12名场面）', transFx: 'light_sweep', sweepCol: PAL.GOLD_HI,
      render(ctx, w, h, t, f) {
        // Unified green-vine swing + 1.5x front hero gripping BOTH ropes cleanly with sculpted hands!
        E.bgStarryNight(ctx, w, h, { mode: 'swing', frame: f, shootingStar: false });
        drawHeroMedium(ctx, { x: 240, y: 224, outfit: 'grey_sweatshirt', expression: blinkExpr('calm', f), action: 'sit_swing', prop: 'none', lighting: 'stage_blue', frame: 0 });
        E.rect(ctx, 215, 174, 6, 4, PAL.GREEN_L); E.rect(ctx, 260, 176, 6, 4, PAL.GREEN_L);
      }
    },

    // ======================= ACT 7: BRIDGE + CHORUS 3-4 + DUAL ENDING POSES (S63 – S76) =======================
    {
      id: 'S63', start: '02:45.10', end: '02:49.00', type: 'MS', singer: '纯器乐(Funk)',
      role: '⑥皮衣铜管舞台', lyric: '间奏2：铜管 Funk 爆发 · 全黑金桥琴炫技', transFx: 'mist_roll', mistCol: PAL.DARK,
      shakeAt: [0.0],
      render(ctx, w, h, t, f) {
        E.bgConcertStage(ctx, w, h, { theme: 'funk_brass', view: 'tour_diag_band', frame: f });
        E.drawFloorReflection(ctx, 206, 220, PAL.LEATH_D, PAL.RED_D, 20);
        drawHeroMedium(ctx, { x: 206, y: 220, outfit: 'dark_leather', expression: 'fierce', action: 'play_guitar_rock', prop: 'guitar_black_strat', lighting: 'warm_dawn', frame: f });
      }
    },
    {
      id: 'S64', start: '02:49.00', end: '02:53.21', type: 'MS', singer: '纯器乐',
      role: '⑤亮片登台背影', lyric: '间奏2：后台走廊踏向蓝白强光登台出口', transFx: 'light_sweep', sweepCol: PAL.BLUE_HI,
      render(ctx, w, h, t, f) {
        // Second & final kept narrative back-silhouette shot walking into bright stage doorway!
        E.bgBackstageCorridor(ctx, w, h, { frame: f });
        const hy = Math.round(234 - t * 20);
        E.drawFloorReflection(ctx, 240, hy, PAL.BLUE_M, PAL.RED_D, 16);
        drawCharacter(ctx, { x: 240, y: hy, outfit: 'blue_sequin', facing: 'back', expression: 'calm', action: 'walk_away', prop: 'guitar_back', lighting: 'stage_blue', frame: f });
      }
    },
    {
      id: 'S65', start: '02:53.21', end: '02:55.43', type: 'MCU', singer: '军鼓滚奏',
      role: '⑤剪影→正面光爆亮相', lyric: '⚠️ 桥段急停→滚奏：银蓝追光扫亮正面王者登场！', transType: 'T5', transFx: 'none',
      shakeAt: [0.50],
      render(ctx, w, h, t, f, mode) {
        // Decision 1: Vacuum back-silhouette -> sweeping ice-blue light flash -> direct FRONT heroic reveal (ZERO ugly side frame!)
        if (mode !== 'storyboard' && t < 0.25) {
          E.bgConcertStage(ctx, w, h, { theme: 'silhouette', view: 'tour_main_tstage', redRibbon: true, frame: 0 });
          drawHeroSilhouette(ctx, 240, 218, PAL.BLUE_HI, false);
          return;
        }
        const lift = Math.round(easeOut(Math.max(0, (t - 0.25) / 0.75)) * 14);
        E.bgConcertStage(ctx, w, h, { theme: 'galaxy_blue', view: 'tour_solo_spot', frame: f });
        drawCloseUp(ctx, { x: 240, y: 266 - Math.round(lift * 0.4), outfit: 'blue_sequin', facing: 'front', expression: 'fierce', action: 'play_guitar_stand', prop: 'guitar_pink_strat', lighting: 'stage_blue', frame: f });
      }
    },
    {
      id: 'S66', start: '02:55.43', end: '03:00.90', type: 'LS', singer: '李荣浩(主+和+Ad)',
      role: '⑤星河黑马镇升降台', lyric: '你骄傲的存在 在百年之外也醒着（星河主台！）', transFx: 'light_sweep', sweepCol: PAL.BLUE_HI,
      shakeAt: [0.36],
      render(ctx, w, h, t, f) {
        // Hydraulic T-stage elevates smoothly upward right in front of Giant Black Horse Sculpture!
        const lift = Math.round(easeOut(t) * 20);
        E.bgConcertStage(ctx, w, h, { theme: 'galaxy_blue', view: 'tour_main_tstage', liftPx: lift, frame: f });
        E.drawFloorReflection(ctx, 240, 218 - lift, PAL.BLUE_M, PAL.RED_M, 18);
        drawHeroMedium(ctx, { x: 240, y: 218 - lift, outfit: 'blue_sequin', expression: 'singing', action: 'play_guitar_stand', prop: 'guitar_pink_strat', lighting: 'stage_blue', frame: f });
        E.drawDryIceMist(ctx, w, h, 224, f, PAL.BLUE_HI);
      }
    },
    {
      id: 'S67', start: '03:00.90', end: '03:06.30', type: 'MS', singer: '李荣浩(主+假声)',
      role: '⑤亮片低角摇滚', lyric: '你骄傲的存在 在败了也值得', transFx: 'split', transDir: 'tb_open', transDur: 0.28,
      render(ctx, w, h, t, f) {
        // VIEW 2: Low-angle heroic up-shot + 100% FRONT rock guitar!
        E.bgConcertStage(ctx, w, h, { theme: 'galaxy_blue', view: 'tour_low_hero', frame: f });
        drawHeroMedium(ctx, { x: 220, y: 218, outfit: 'blue_sequin', expression: 'fierce', action: 'play_guitar_rock', prop: 'guitar_pink_strat', lighting: 'stage_blue', frame: f });
      }
    },
    {
      id: 'S68', start: '03:06.30', end: '03:11.90', type: 'SPLIT', singer: '李荣浩(主+假声)',
      role: '⑤图8指天 / 黑马', lyric: '你骄傲的存在 在百年之外也活着', transFx: 'split', transDir: 'tb_close', transDur: 0.26,
      render(ctx, w, h, t, f) {
        E.drawSplitTB(ctx,
          (top, tw, th) => {
            E.bgConcertStage(top, tw, th, { theme: 'galaxy_blue', view: 'tour_solo_spot', frame: f });
            drawHeroMedium(top, { x: 240, y: 130, outfit: 'blue_sequin', expression: 'singing', action: 'point_sky', prop: 'none', lighting: 'stage_blue', frame: f });
          },
          (bot, bw, bh) => {
            E.bgCliffDawn(bot, bw, bh, { mode: 'golden_meadow', frame: f, scrollX: Math.round(t * 210) });
            drawCharacter(bot, { id: 'heima_horse', x: Math.round(186 + t * 138), y: 222, scale: 1, facing: 'right', action: 'run', lighting: 'warm_dawn', frame: f });
          },
          135, PAL.GOLD_HI
        );
      }
    },
    {
      id: 'S69', start: '03:11.90', end: '03:17.34', type: 'MCU', singer: '李荣浩(主+滑音)',
      role: '⑤星河聚光蓄峰', lyric: '你骄傲的存在 再来已是伯乐（粒子汇聚蓄峰）', transFx: 'light_sweep', sweepCol: PAL.WHITE,
      render(ctx, w, h, t, f) {
        E.bgConcertStage(ctx, w, h, { theme: 'galaxy_blue', view: 'tour_solo_spot', frame: f });
        const pull = Math.round(t * 34);
        for (let a = 0; a < 12; a++) {
          const ang = (a / 12) * Math.PI * 2 + 0.12;
          const r1 = 156 - pull, r2 = Math.max(46, 86 - pull);
          E.line(ctx, 240 + Math.cos(ang) * r1, 130 + Math.sin(ang) * (r1 * 0.55), 240 + Math.cos(ang) * r2, 130 + Math.sin(ang) * (r2 * 0.55), PAL.GOLD_HI, 2);
          E.px(ctx, 240 + Math.cos(ang) * (r2 - 3), 130 + Math.sin(ang) * ((r2 - 3) * 0.55), PAL.WHITE);
        }
        drawCloseUp(ctx, { x: 240, y: 266, outfit: 'blue_sequin', facing: 'front', expression: 'fierce', action: 'play_guitar_rock', prop: 'guitar_pink_strat', lighting: 'stage_blue', frame: f });
      }
    },
    {
      id: 'S70', start: '03:17.34', end: '03:22.94', type: 'LS', singer: '李荣浩(全编呐喊)',
      role: '⑤高空台+喷火+礼花', lyric: '🔥 03:18.26 全曲最高峰！升降台+喷火+礼花齐爆', transFx: 'light_sweep', sweepCol: PAL.GOLD_HI,
      shakeAt: [0.92],
      render(ctx, w, h, t, f) {
        E.bgConcertStage(ctx, w, h, { theme: 'galaxy_blue', view: 'tour_main_tstage', liftPx: 22, pyro: true, confetti: true, frame: f });
        E.drawFloorReflection(ctx, 240, 196, PAL.BLUE_M, PAL.RED_M, 16);
        drawHeroMedium(ctx, { x: 240, y: 196, outfit: 'blue_sequin', expression: 'fierce', action: t < 0.25 ? 'play_guitar_rock' : 'point_sky', prop: 'none', lighting: 'warm_dawn', frame: f });
        E.drawDryIceMist(ctx, w, h, 224, f, PAL.GOLD_HI);
      }
    },
    {
      id: 'S71', start: '03:22.94', end: '03:28.50', type: 'MCU', singer: '李荣浩(全编叠录)',
      role: '全部6套高清正面变装', lyric: '你骄傲的存在 在败了也值得（8拍6妆造变装！）', transFx: 'light_sweep', sweepCol: PAL.BLUE_HI,
      render(ctx, w, h, t, f) {
        const order = [
          { outfit: 'blue_sleeveless', prop: 'mic_silver',          action: 'hold_mic_sing' },
          { outfit: 'black_armor',     prop: 'guitar_tele_western', action: 'play_guitar_rock' },
          { outfit: 'white_shirt_red', prop: 'guitar_white_prs',    action: 'play_guitar_stand' },
          { outfit: 'sage_green_tie',  prop: 'mic_black',           action: 'hold_mic_sing' },
          { outfit: 'dark_leather',    prop: 'guitar_black_strat',  action: 'play_guitar_rock' },
          { outfit: 'blue_sequin',     prop: 'guitar_pink_strat',   action: 'play_guitar_stand' }
        ];
        const beat = t * 8;
        const idx = beat < 4 ? Math.floor(beat) : (beat < 6 ? 4 : 5);
        const cur = order[Math.min(5, idx)];
        E.bgConcertStage(ctx, w, h, { theme: 'galaxy_blue', view: 'tour_low_hero', confetti: true, frame: f });
        drawCloseUp(ctx, { x: 240, y: 266, outfit: cur.outfit, facing: 'front', expression: 'singing', action: cur.action, prop: cur.prop, lighting: 'stage_blue', frame: f });
      }
    },
    {
      id: 'S72', start: '03:28.50', end: '03:34.20', type: 'MS', singer: '李荣浩(全编叠录)',
      role: '⑤亮片拾起小白熊', lyric: '你骄傲的存在 在百年之外也活着（高举小白熊！）', transFx: 'light_sweep', sweepCol: PAL.GOLD_HI,
      render(ctx, w, h, t, f) {
        E.bgConcertStage(ctx, w, h, { theme: 'galaxy_blue', view: 'tour_crowd_mist', liftPx: 14, confetti: true, frame: f });
        if (t < 0.30) {
          const wx = Math.round(202 + (t / 0.30) * 38);
          drawHeroMedium(ctx, { x: wx, y: 204, outfit: 'blue_sequin', expression: 'happy', action: 'walk_3q_right', prop: 'none', lighting: 'warm_dawn', frame: f });
          drawCharacter(ctx, { id: 'bear_buddy', x: 274, y: 208, scale: 1, lighting: 'warm_dawn' });
        } else {
          drawHeroMedium(ctx, { x: 240, y: 204, outfit: 'blue_sequin', expression: 'happy', action: 'hold_bear', prop: 'bear_plush', lighting: 'warm_dawn', frame: 0 });
        }
        E.drawDryIceMist(ctx, w, h, 218, f, PAL.BLUE_HI);
      }
    },
    {
      id: 'S73', start: '03:34.20', end: '03:38.24', type: 'LS', singer: '李荣浩(全编叠录)',
      role: '👑 Ending Pose 1', lyric: '再来已是伯乐（03:36.80 抱小白熊+指天王者定格！）', transFx: 'bayer', transDur: 0.95,
      render(ctx, w, h, t, f) {
        // ENDING POSE 1: Hydraulic T-stage at peak, Giant Black Horse Sculpture & golden confetti rain!
        // Hero holds bear_buddy in left arm & points high to the stars with right hand (Photo 8 + Photo 10!)
        E.bgConcertStage(ctx, w, h, { theme: 'warm_gold', view: 'tour_main_tstage', liftPx: 22, confetti: true, frame: t < 0.65 ? f : 0 });
        E.drawFloorReflection(ctx, 240, 196, PAL.BLUE_M, PAL.GOLD_HI, 16);
        drawHeroMedium(ctx, { x: 240, y: 196, outfit: 'blue_sequin', expression: 'happy', action: 'ending_king_pose', prop: 'bear_plush', lighting: 'warm_dawn', frame: 0 });
        E.drawDryIceMist(ctx, w, h, 224, f, PAL.GOLD_HI);
      }
    },
    {
      id: 'S74', start: '03:38.24', end: '03:45.10', type: 'LS', singer: '李荣浩(渐弱1)',
      role: '④奶绿正面抚马颈', lyric: '尾声淡出1：重回S01悬崖 · 乌云散尽亲手抚马颈', transFx: 'mist_roll', mistCol: PAL.GOLD_HI,
      render(ctx, w, h, t, f) {
        E.bgCliffDawn(ctx, w, h, { mode: 'clear_dawn', frame: f, showVillage: false });
        drawCharacter(ctx, { id: 'heima_horse', x: 266, y: 216, scale: 1, facing: 'right', action: 'idle', lighting: 'warm_dawn', frame: 0 });
        drawHeroMedium(ctx, { x: 212, y: 222, outfit: 'sage_green_tie', expression: blinkExpr('happy', f), action: t < 0.60 ? 'pat_horse' : 'idle', prop: 'guitar_back', lighting: 'warm_dawn', frame: 0 });
        E.drawForegroundGrass(ctx, w, 220, f, true);
      }
    },
    {
      id: 'S75', start: '03:45.10', end: '03:51.63', type: 'LS', singer: '李荣浩(渐弱2)',
      role: '黑马图腾', lyric: '尾声淡出2：黑马回眸远去 · 断缰化金星', transFx: 'bayer', transDur: 0.45,
      render(ctx, w, h, t, f) {
        E.bgCliffDawn(ctx, w, h, { mode: 'clear_dawn', frame: f, showVillage: false });
        const hx = t < 0.24 ? 266 : Math.round(266 + ((t - 0.24) / 0.76) * 218);
        const hAct = t < 0.24 ? 'idle' : 'run';
        drawCharacter(ctx, { id: 'heima_horse', x: hx, y: 216 - Math.round(t * 12), scale: 1, facing: 'right', action: hAct, lighting: 'warm_dawn', frame: hAct === 'run' ? f : 0 });
        const rise = Math.round(t * 64);
        for (let i = 0; i < 18; i++) E.px(ctx, 290 - i * 5, 178 - i * 5 - rise, i % 2 ? PAL.GOLD_HI : PAL.WHITE);
        E.drawForegroundGrass(ctx, w, 218, f, true);
      }
    },
    {
      id: 'S76', start: '03:51.63', end: '03:58.70', type: 'LS', singer: '渐弱→静音',
      role: '👑 Ending Pose 2', lyric: '终极 Ending Pose：破晓星河正面背琴 + 黑马并立 + 像素落款', transType: 'T6', transFx: 'none',
      render(ctx, w, h, t, f, mode) {
        // ENDING POSE 2: Epic dawn-cliff + Milky Way starry sky!
        // Front-facing proud hero (guitar strapped across back, calm confident smile) + Black Horse side-by-side + 《黑马》 pixel title plate!
        E.bgCliffDawn(ctx, w, h, { mode: 'clear_dawn', frame: f, showVillage: false });
        // Rich starry dawn sky band overhead + drifting shooting star
        E.drawStars(ctx, w, 128, 62, 760);
        const st = mode === 'storyboard' ? 0.65 : clamp01(t / 0.55);
        const sx = Math.round(80 + st * 290), sy = Math.round(28 + st * 24);
        E.line(ctx, sx - 38, sy - 4, sx, sy, PAL.BLUE_HI, 2);
        E.line(ctx, sx - 16, sy - 2, sx, sy, PAL.WHITE, 3);
        // Heroic front Ending Pose beside the proud Black Horse!
        drawCharacter(ctx, { id: 'heima_horse', x: 294, y: 214, scale: 1, facing: 'right', action: 'idle', lighting: 'warm_dawn', frame: 0 });
        drawHeroMedium(ctx, { x: 204, y: 222, outfit: 'sage_green_tie', expression: blinkExpr('happy', f), action: 'ending_dawn_pose', prop: 'guitar_back', lighting: 'warm_dawn', frame: 0 });
        E.drawForegroundGrass(ctx, w, 220, f, true);
        // Minimalist pixel-art title plate 《黑马 · 李荣浩 / THE DARK HORSE》 in open top-left sky!
        E.drawEndingTitleCard(ctx, w, h);
        // 03:54.81 -> 03:55.59 (t = 0.45..0.56): 12-step Bayer 4×4 pixel dither fade to pure black,
        // handing off cleanly to the 3.11s Extended Black-Curtain 12-Photo Polaroid Memory Wall!
        if (mode !== 'storyboard' && t > 0.45) {
          const fade = clamp01((t - 0.45) / 0.11);
          E.applyBayerFade(ctx, w, h, Math.ceil(fade * 12) / 12);
        }
      }
    }
  ];

  SHOTS.forEach(s => {
    s.startSec = parseSec(s.start);
    s.endSec = parseSec(s.end);
    s.dur = s.endSec - s.startSec;
  });

  global.MV_SHOTS = SHOTS;
})(window);
