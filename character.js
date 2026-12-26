// ============================================================================
// 《黑马》MV 独立像素角色绘制引擎 — character.js
// Style 1 (Pixel Art): 严格整数像素栅格、32色大师色板、零混像素(Zero Mixels)
// 支持：主角李荣浩（6套舞台妆造 + 1套日常past造型）、黑马图腾、小白熊伙伴
// 覆盖：front/left/right/back + 3D连续转身(back->side->front)、7种表情、38+动作、
//       精确右撇子吉他(5款)/手麦/书桌写字/红丝带蒙眼/小白熊道具、5种环境光影模式
// ============================================================================

(function (global) {
  'use strict';

  // 32-Color Master Palette (strictly <= 32 colors, harmonious across all 7 outfits & scenes)
  const PAL = {
    INK:      '#10141A', // 0  深炭黑描边 / 黑鞋 / 墨镜
    DARK:     '#1F2630', // 1  黑裤 / 暗甲 / 黑吉他底 / 深阴影
    SLATE_D:  '#354150', // 2  深灰 / 碳纤甲中灰 / 阴影衣褶
    SLATE_M:  '#596A7B', // 3  中灰 / 灰卫衣暗部 / 牛仔阴影
    SLATE_L:  '#8698A8', // 4  浅灰 / 灰卫衣主色 / 银麦中调
    MIST:     '#C7D3DC', // 5  银白 / 白衬衫阴影 / 眼镜金属
    WHITE:    '#F4F0E8', // 6  象牙白 / 白衬衫 / 白吉他 / 高光
    RED_D:    '#7A161A', // 7  暗红发影 / 酒红皮领带暗部
    RED_M:    '#B82228', // 8  深红发中调 / 红工装裤 / 酒红领带
    RED_L:    '#E83B35', // 9  标志烈焰红发主色
    RED_HI:   '#FF7B66', // 10 红发高光反光
    SKIN_D:   '#C68B6B', // 11 肤色深影 / 颈影
    SKIN_M:   '#E3AC8A', // 12 肤色中影 / 轮廓过渡
    SKIN_L:   '#F5CCA9', // 13 肤色主调
    SKIN_HI:  '#FFE5CB', // 14 肤色高光
    LEATH_D:  '#2F1F18', // 15 暗棕皮风衣深影
    LEATH_M:  '#52372A', // 16 暗棕皮风衣中调 / 吉他指板
    LEATH_L:  '#7C563E', // 17 棕皮高光 / 木吉他箱体
    OCHRE:    '#B37E4C', // 18 赭石 / 原木琴颈暗部 / 书桌木
    GOLD:     '#DEAA64', // 19 琥珀金 / 枫木琴颈 / 金琴桥 / 领扣
    GOLD_HI:  '#F7D68B', // 20 破晓暖金轮廓光 / 亮片反光
    BLUE_D:   '#234B7A', // 21 冰蓝亮片暗部 / 深蓝牛仔裤
    BLUE_M:   '#3D75B0', // 22 冰蓝亮片主色 / 牛仔翻领
    BLUE_L:   '#6DA4DC', // 23 水蓝无袖衬衫主色 / 亮片中亮
    BLUE_HI:  '#A9D2F5', // 24 冰蓝亮片高光 / 水蓝衬衫高光
    GREEN_D:  '#1E3E2D', // 25 墨绿皮领带暗 / 迷彩深绿
    GREEN_M:  '#386948', // 26 墨绿皮领带主色 / 迷彩中绿
    GREEN_L:  '#6B9468', // 27 迷彩浅绿 / 绿藤叶
    SAGE:     '#D9E2CE', // 28 浅奶绿衬衫主色
    PINK:     '#F0C4B8', // 29 贝壳粉吉他(图8) / 害羞腮红
    LIP:      '#B86B62', // 30 自然柔唇色
    TORTOISE: '#9A302B'  // 31 龟甲护板(图8) / 红蒙眼丝带(图7)
  };

  // ==========================================================================
  // 7 OUTFIT PROFILES (Faithfully extracted from User's 14 Reference Photos!)
  // ==========================================================================
  const OUTFITS = {
    // 1. 图1/13：水蓝细条纹无袖衬衫 + 红斜条纹领带 + 绿色迷彩裤
    blue_sleeveless: {
      name: '水蓝无袖衬衫',
      short: '① 蓝条纹无袖',
      tag: 'stage',
      sleeveless: true,
      shirtMain: PAL.BLUE_L, shirtHi: PAL.BLUE_HI, shirtShade: PAL.BLUE_M,
      striped: true,
      tie: PAL.RED_M, tieStripe: PAL.GOLD_HI,
      pantsMain: PAL.GREEN_M, pantsShade: PAL.GREEN_D, camo: true,
      shoes: PAL.DARK,
      glasses: 'none',
      gloves: false,
      armor: false,
      coat: false,
      sequin: false,
      defaultProp: 'mic_silver'
    },
    // 2. 图2/14：暗黑无袖背心 + 碳纤机甲护肩 + 纹身 + 黑长裤 + 西部雕花 Tele
    black_armor: {
      name: '暗黑战甲背心',
      short: '② 黑战甲护肩',
      tag: 'stage',
      sleeveless: true,
      shirtMain: PAL.DARK, shirtHi: PAL.SLATE_D, shirtShade: PAL.INK,
      armor: true,
      tattoo: true,
      tie: null,
      pantsMain: PAL.DARK, pantsShade: PAL.INK,
      shoes: PAL.INK,
      glasses: 'none',
      gloves: false,
      coat: false,
      sequin: false,
      defaultProp: 'guitar_tele_western'
    },
    // 3. 图4/6：挽袖白衬衫 + 酒红皮领带 + 银边眼镜 + 露指黑皮手套 + 大红工装裤 + 白PRS
    white_shirt_red: {
      name: '白衬衫红裤',
      short: '③ 白衫酒红带',
      tag: 'stage',
      sleeveless: false, rolledSleeves: true,
      shirtMain: PAL.WHITE, shirtHi: PAL.WHITE, shirtShade: PAL.MIST,
      tie: PAL.RED_D, tieHi: PAL.RED_M, tieClip: PAL.MIST,
      pantsMain: PAL.RED_M, pantsShade: PAL.RED_D, pantChain: true,
      shoes: PAL.DARK,
      glasses: 'silver_rim',
      gloves: true,
      armor: false,
      coat: false,
      sequin: false,
      defaultProp: 'guitar_white_prs'
    },
    // 4. 图5：浅奶绿衬衫 + 金领扣 + 墨绿皮领带 + 蓝牛仔裤 + 银手镯
    sage_green_tie: {
      name: '奶绿衫墨绿带',
      short: '④ 奶绿墨绿带',
      tag: 'stage',
      sleeveless: false, rolledSleeves: true,
      shirtMain: PAL.SAGE, shirtHi: PAL.WHITE, shirtShade: PAL.SLATE_L,
      collarPin: PAL.GOLD,
      tie: PAL.GREEN_M, tieHi: PAL.GREEN_L, tieClip: PAL.RED_L,
      pantsMain: PAL.BLUE_D, pantsShade: PAL.SLATE_D,
      shoes: PAL.DARK,
      glasses: 'none',
      gloves: false,
      bracelet: PAL.MIST,
      armor: false,
      coat: false,
      sequin: false,
      defaultProp: 'mic_black'
    },
    // 5. 图8/9：冰蓝亮片西装套装 + 白内搭 + 窄墨镜 + 贝壳粉红护板 Strat
    blue_sequin: {
      name: '冰蓝亮片西装',
      short: '⑤ 冰蓝亮片装',
      tag: 'stage',
      sleeveless: false,
      shirtMain: PAL.BLUE_M, shirtHi: PAL.BLUE_HI, shirtShade: PAL.BLUE_D,
      innerTee: PAL.WHITE,
      jacket: true, sequin: true,
      tie: null,
      pantsMain: PAL.BLUE_M, pantsShade: PAL.BLUE_D, sequinPants: true,
      shoes: PAL.DARK,
      glasses: 'sunglasses',
      gloves: false,
      armor: false,
      coat: false,
      defaultProp: 'guitar_pink_strat'
    },
    // 6. 图11：暗棕双排扣亮面皮风衣 + 阔腿皮裤 + 墨镜 + 全黑金桥 Strat
    dark_leather: {
      name: '暗棕皮风衣',
      short: '⑥ 暗棕皮风衣',
      tag: 'stage',
      sleeveless: false,
      shirtMain: PAL.LEATH_M, shirtHi: PAL.LEATH_L, shirtShade: PAL.LEATH_D,
      coat: true, doubleBreasted: true,
      tie: null,
      pantsMain: PAL.LEATH_D, pantsShade: PAL.INK, widePants: true,
      shoes: PAL.INK,
      glasses: 'sunglasses',
      gloves: false,
      armor: false,
      sequin: false,
      defaultProp: 'guitar_black_strat'
    },
    // 7. 图12（Past 日常服）：灰拼接牛仔翻领徽章卫衣 + 黑框眼镜 + 米白阔腿裤
    grey_sweatshirt: {
      name: '日常灰卫衣',
      short: '日常 灰卫衣',
      tag: 'past',
      sleeveless: false,
      shirtMain: PAL.SLATE_L, shirtHi: PAL.MIST, shirtShade: PAL.SLATE_M,
      denimCollar: PAL.BLUE_M, patches: true,
      tie: null,
      pantsMain: PAL.WHITE, pantsShade: PAL.MIST, widePants: true,
      shoes: PAL.DARK, sneakerWhite: true,
      glasses: 'black_frame',
      gloves: false,
      armor: false,
      coat: false,
      sequin: false,
      defaultProp: 'mic_silver'
    }
  };

  // ==========================================================================
  // 38+ NAMED ACTIONS CATALOG (rich motion presets for MV choreography!)
  // ==========================================================================
  const ACTIONS = [
    'idle', 'stand_proud', 'walk', 'run', 'sprint', 'jump', 'jump_peak', 'land',
    'sit_chair', 'sit_swing', 'sit_floor', 'desk_write',
    'play_guitar_stand', 'play_guitar_rock', 'play_guitar_sit', 'guitar_back_walk',
    'hold_mic_sing', 'mic_stand_sing', 'point_sky', 'wave', 'high_five',
    'hug_open', 'hug_close', 'bow_stage', 'look_up_stars',
    'blindfold_stand', 'remove_blindfold', 'lean_forward_rock', 'kneel_solo',
    'head_turn_glance', 'hands_in_pockets', 'hold_bear', 'adjust_glasses',
    'clap', 'stretch', 'crouch_rain', 'turn_back_to_front', 'walk_away'
  ];

  const EXPRESSIONS = ['calm', 'happy', 'shy', 'sad', 'singing', 'fierce', 'eyes_closed'];

  // ==========================================================================
  // LOW-LEVEL STRICT INTEGER PIXEL DRAWING HELPERS (ZERO ANTI-ALIASING!)
  // ==========================================================================
  function createPixelPen(ctx, ox, oy, scale = 1, lighting = 'neutral') {
    const S = Math.max(1, Math.round(scale));
    const OX = Math.round(ox);
    const OY = Math.round(oy);

    function px(x, y, col) {
      if (!col) return;
      ctx.fillStyle = col;
      ctx.fillRect(OX + Math.round(x) * S, OY + Math.round(y) * S, S, S);
    }

    function rect(x, y, w, h, col) {
      if (!col || w <= 0 || h <= 0) return;
      ctx.fillStyle = col;
      ctx.fillRect(OX + Math.round(x) * S, OY + Math.round(y) * S, Math.round(w) * S, Math.round(h) * S);
    }

    // Strict integer Bresenham line
    function line(x0, y0, x1, y1, col, thick = 1) {
      if (!col) return;
      x0 = Math.round(x0); y0 = Math.round(y0);
      x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
      const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx - dy;
      while (true) {
        if (thick <= 1) px(x0, y0, col);
        else rect(x0 - Math.floor(thick / 2), y0 - Math.floor(thick / 2), thick, thick, col);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 > -dy) { err -= dy; x0 += sx; }
        if (e2 < dx) { err += dx; y0 += sy; }
      }
    }

    // Strict integer capsule / thick limb segment with 1px dark outline
    function limb(x0, y0, x1, y1, r, fillCol, shadeCol, outlineCol = PAL.INK) {
      x0 = Math.round(x0); y0 = Math.round(y0);
      x1 = Math.round(x1); y1 = Math.round(y1);
      const minX = Math.min(x0, x1) - r - 1, maxX = Math.max(x0, x1) + r + 1;
      const minY = Math.min(y0, y1) - r - 1, maxY = Math.max(y0, y1) + r + 1;
      const vx = x1 - x0, vy = y1 - y0;
      const len2 = vx * vx + vy * vy || 1;
      const rOut = (r + 1) * (r + 1);
      const rIn = r * r;
      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          const t = Math.max(0, Math.min(1, ((x - x0) * vx + (y - y0) * vy) / len2));
          const cx = x0 + t * vx, cy = y0 + t * vy;
          const d2 = (x - cx) * (x - cx) + (y - cy) * (y - cy);
          if (d2 <= rOut) {
            if (d2 <= rIn) {
              // Directional shading (left-bottom slightly darker, right-top brighter)
              const isShade = shadeCol && ((x - cx) < -r * 0.25 || (y - cy) > r * 0.35);
              px(x, y, isShade ? shadeCol : fillCol);
            } else if (outlineCol) {
              px(x, y, outlineCol);
            }
          }
        }
      }
    }

    // Seamless multi-segment continuous pixel limb (ZERO black puppet knee/elbow rings!)
    // pts: [[x0,y0], [x1,y1], ...], rList: [r0, r1, ...], segColors: [{fill, shade, outline}, ...]
    function chainLimb(pts, rList, segColors) {
      if (!pts || pts.length < 2) return;
      const nSeg = pts.length - 1;
      let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
      for (let i = 0; i < pts.length; i++) {
        const rr = Math.ceil((rList[i] !== undefined ? rList[i] : rList[0]) + 1.5);
        minX = Math.min(minX, Math.round(pts[i][0]) - rr);
        maxX = Math.max(maxX, Math.round(pts[i][0]) + rr);
        minY = Math.min(minY, Math.round(pts[i][1]) - rr);
        maxY = Math.max(maxY, Math.round(pts[i][1]) + rr);
      }
      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          let bestNorm = 1e9;
          let bestSeg = 0;
          let bestCx = 0, bestCy = 0, bestR = 1;
          for (let i = 0; i < nSeg; i++) {
            const ax = pts[i][0], ay = pts[i][1];
            const bx = pts[i + 1][0], by = pts[i + 1][1];
            const vx = bx - ax, vy = by - ay;
            const len2 = vx * vx + vy * vy || 1;
            const t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / len2));
            const cx = ax + t * vx, cy = ay + t * vy;
            const ra = rList[i] !== undefined ? rList[i] : rList[0];
            const rb = rList[i + 1] !== undefined ? rList[i + 1] : ra;
            const r = ra + (rb - ra) * t;
            const d = Math.hypot(x - cx, y - cy);
            const norm = d - r; // <= 0 inside, (0, 1.05] outline!
            if (norm < bestNorm) {
              bestNorm = norm;
              bestSeg = i;
              bestCx = cx; bestCy = cy; bestR = r;
            }
          }
          if (bestNorm <= 1.02) {
            const sc = segColors[Math.min(bestSeg, segColors.length - 1)];
            if (bestNorm <= 0) {
              const isShade = sc.shade && ((x - bestCx) < -bestR * 0.28 || (y - bestCy) > bestR * 0.42);
              px(x, y, isShade ? sc.shade : sc.fill);
            } else if (sc.outline) {
              px(x, y, sc.outline);
            }
          }
        }
      }
    }

    // Strict integer scanline filled polygon (zero anti-aliasing!)
    function poly(pts, fillCol, outlineCol = null) {
      if (!pts || pts.length < 3) return;
      let minY = 1e9, maxY = -1e9;
      for (const p of pts) {
        if (p[1] < minY) minY = p[1];
        if (p[1] > maxY) maxY = p[1];
      }
      minY = Math.floor(minY); maxY = Math.ceil(maxY);
      for (let y = minY; y <= maxY; y++) {
        const xs = [];
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const yi = pts[i][1], yj = pts[j][1];
          const xi = pts[i][0], xj = pts[j][0];
          if ((yi <= y && yj > y) || (yj <= y && yi > y)) {
            xs.push(xi + ((y - yi) / (yj - yi)) * (xj - xi));
          }
        }
        xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2) {
          const x0 = Math.round(xs[k]), x1 = Math.round(xs[k + 1]);
          if (x1 >= x0) rect(x0, y, x1 - x0 + 1, 1, fillCol);
        }
      }
      if (outlineCol) {
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i], b = pts[(i + 1) % pts.length];
          line(a[0], a[1], b[0], b[1], outlineCol, 1);
        }
      }
    }

    // Integer filled ellipse
    function ellipse(cx, cy, rx, ry, col, outlineCol = null) {
      cx = Math.round(cx); cy = Math.round(cy);
      for (let y = -ry - 1; y <= ry + 1; y++) {
        for (let x = -rx - 1; x <= rx + 1; x++) {
          const d = (x * x) / (rx * rx) + (y * y) / (ry * ry);
          if (d <= 1.0) px(cx + x, cy + y, col);
          else if (outlineCol && d <= ((rx + 1.1) / rx) * ((rx + 1.1) / rx)) px(cx + x, cy + y, outlineCol);
        }
      }
    }

    // Rim-light color based on environmental lighting
    function rimColor() {
      if (lighting === 'warm_dawn') return PAL.GOLD_HI;
      if (lighting === 'cold_rain') return PAL.BLUE_HI;
      if (lighting === 'stage_red') return PAL.RED_HI;
      if (lighting === 'stage_blue') return PAL.BLUE_HI;
      return null;
    }

    return { px, rect, line, limb, chainLimb, poly, ellipse, rimColor, S };
  }

  // ==========================================================================
  // POSE KINEMATICS SOLVER (Returns exact integer joint coordinates per action)
  // Character height: ~66 logical pixels (origin (0,0) = ground center between feet)
  // Head center: y = -53, Shoulder y = -41, Pelvis y = -23, Ground y = 0
  // ==========================================================================
  function computePose(facing, action, frame) {
    const f = Math.floor(frame || 0);
    const isSide = (facing === 'left' || facing === 'right');
    const dir = (facing === 'left') ? -1 : 1;

    // Default neutral standing pose (local coords: origin = ground midpoint)
    const p = {
      hipX: 0, hipY: -24,
      torsoLean: 0,      // px horizontal shift of shoulder relative to hip
      headBob: 0, headTilt: 0,
      // Legs (front view: L=viewer-left/char-right, R=viewer-right/char-left; side view: near/far)
      lHip: [-4, -24], lKnee: [-4, -12], lFoot: [-4, -1],
      rHip: [4, -24],  rKnee: [4, -12],  rFoot: [4, -1],
      // Arms (viewer-left = char's RIGHT arm, viewer-right = char's LEFT arm in front view!)
      // NOTE: In front view, character faces viewer -> Character's RIGHT hand is on VIEWER LEFT (-x)!
      //       Character's LEFT hand is on VIEWER RIGHT (+x)!
      //       So RIGHT-HANDED GUITAR in front view has BODY on viewer-left (-x, strummed by char right hand)
      //       and NECK extending to viewer-upper-right (+x, fretted by char left hand)!
      lSh: [-8, -41], lElb: [-10, -32], lHand: [-9, -23], // char's RIGHT arm (viewer left)
      rSh: [8, -41],  rElb: [10, -32],  rHand: [9, -23],  // char's LEFT arm (viewer right)
      // Side view joints (dir = +1 facing right, -1 facing left)
      sideBackHip: [-1 * dir, -24], sideBackKnee: [0, -12], sideBackFoot: [-1 * dir, -1],
      sideNearHip: [1 * dir, -24],  sideNearKnee: [1 * dir, -12], sideNearFoot: [1 * dir, -1],
      sideBackSh: [2 * dir, -41],   sideBackElb: [3 * dir, -32],  sideBackHand: [4 * dir, -23],
      sideNearSh: [-2 * dir, -41],  sideNearElb: [-2 * dir, -32], sideNearHand: [-1 * dir, -23],
      sitting: false,
      kneeling: false,
      deskMode: false,
      swingMode: false,
      guitarMode: 'none', // 'stand' | 'rock' | 'sit' | 'back'
      micMode: 'none',    // 'hand' | 'stand'
      blindfoldMode: 'none' // 'on' | 'removing'
    };

    const cyc8 = ((f % 8) + 8) % 8;
    const cyc6 = ((f % 6) + 6) % 6;
    const cyc4 = ((f % 4) + 4) % 4;

    switch (action) {
      case 'idle':
      case 'stand_proud': {
        const b = (cyc4 === 1 || cyc4 === 2) ? 1 : 0;
        p.hipY = -24 + b;
        if (action === 'stand_proud') {
          p.lFoot = [-6, -1]; p.rFoot = [6, -1];
          p.lElb = [-11, -33]; p.lHand = [-8, -26];
          p.rElb = [11, -33];  p.rHand = [8, -26];
        }
        break;
      }

      // AUTHENTIC 8-FRAME WALK CYCLE (Support foot planted firmly on y=-1, swing knee naturally bent, opposite elbows bent!)
      case 'walk':
      case 'guitar_back_walk':
      case 'walk_away': {
        if (action === 'guitar_back_walk') p.guitarMode = 'back';
        // 8-frame gait tables (in side coordinates, multiplied by dir):
        // Phase 0: Near heel strike (front), Back push-off (rear)
        // Phase 1: Down (Near flat support, Back lifting)
        // Phase 2: Passing (Near straight planted at 0, Back knee bent passing!)
        // Phase 3: Up (Near pushing, Back knee high swinging forward)
        // Phase 4-7: Exact symmetric half-cycle (Back planted, Near swinging!)
        const gait = [
          // [bob, nKneeX, nKneeY, nFootX, nFootY,  bKneeX, bKneeY, bFootX, bFootY,  nArmX, nArmY, nElbX, nElbY,  bArmX, bArmY]
          [ 1,  4, -12,  7, -1,  -4, -12, -7, -2,  -6, -24, -4, -32,   6, -25], // 0 Contact
          [ 2,  2, -11,  3, -1,  -3, -13, -7, -4,  -5, -24, -4, -31,   5, -25], // 1 Down
          [ 0,  0, -12,  0, -1,   3, -15, -2, -5,  -1, -24, -2, -32,   1, -24], // 2 Passing (back knee bent!)
          [-1, -2, -12, -4, -1,   6, -14,  4, -4,   4, -25,  1, -32,  -4, -24], // 3 Up
          [ 1, -4, -12, -7, -2,   4, -12,  7, -1,   7, -25,  3, -32,  -6, -24], // 4 Contact opp
          [ 2, -3, -13, -7, -4,   2, -11,  3, -1,   5, -25,  2, -31,  -5, -24], // 5 Down opp
          [ 0,  3, -15, -2, -5,   0, -12,  0, -1,   1, -24, -1, -32,  -1, -24], // 6 Passing opp (near knee bent!)
          [-1,  6, -14,  4, -4,  -2, -12, -4, -1,  -4, -24, -3, -32,   4, -25]  // 7 Up opp
        ];
        const g = gait[cyc8];
        p.hipY = -24 + g[0];
        p.torsoLean = 1 * dir;
        // Side joints
        p.sideNearKnee = [g[1] * dir, g[2]]; p.sideNearFoot = [g[3] * dir, g[4]];
        p.sideBackKnee = [g[5] * dir, g[6]]; p.sideBackFoot = [g[7] * dir, g[8]];
        p.sideNearElb  = [g[11] * dir, g[12]]; p.sideNearHand = [g[9] * dir, g[10]];
        p.sideBackElb  = [(g[13] * 0.45) * dir, -32]; p.sideBackHand = [g[13] * dir, g[14]];
        // Front/Back view walk alternation
        const stride = [2, 1, 0, -2, -2, -1, 0, 2][cyc8];
        p.lFoot = [-4, -1 - Math.max(0, stride)];
        p.rFoot = [4, -1 - Math.max(0, -stride)];
        p.lKnee = [-4, -12 - Math.max(0, stride)];
        p.rKnee = [4, -12 - Math.max(0, -stride)];
        p.lHand = [-9, -23 + stride];
        p.rHand = [9, -23 - stride];
        break;
      }

      case 'run':
      case 'sprint': {
        const fast = action === 'sprint' ? 1.25 : 1.0;
        const runGait = [
          [-2,  7, -15,  9, -5,  -6, -13, -10, -5,  -8, -28, -5, -34,  9, -30],
          [ 1,  3, -12,  4, -1,  -2, -15,  -8, -8,  -5, -27, -4, -33,  7, -29],
          [-1, -3, -12, -6, -2,   6, -16,   2, -7,   4, -28,  1, -34, -4, -27],
          [-2, -6, -13,-10, -5,   7, -15,   9, -5,   9, -30,  4, -34, -8, -28],
          [ 1, -2, -15, -8, -8,   3, -12,   4, -1,   7, -29,  3, -33, -5, -27],
          [-1,  6, -16,  2, -7,  -3, -12,  -6, -2,  -4, -27, -3, -34,  4, -28]
        ];
        const g = runGait[cyc6];
        p.hipY = -24 + g[0];
        p.torsoLean = Math.round(3 * fast) * dir;
        p.sideNearKnee = [Math.round(g[1] * fast) * dir, g[2]]; p.sideNearFoot = [Math.round(g[3] * fast) * dir, g[4]];
        p.sideBackKnee = [Math.round(g[5] * fast) * dir, g[6]]; p.sideBackFoot = [Math.round(g[7] * fast) * dir, g[8]];
        p.sideNearElb  = [g[11] * dir, g[12]]; p.sideNearHand = [g[9] * dir, g[10]];
        p.sideBackElb  = [(g[13] * 0.4) * dir, -34]; p.sideBackHand = [g[13] * dir, g[14]];
        p.lFoot = [-5, -3 - (cyc6 % 2) * 3]; p.rFoot = [5, -6 + (cyc6 % 2) * 3];
        p.lElb = [-11, -33]; p.lHand = [-8, -29]; p.rElb = [11, -33]; p.rHand = [8, -29];
        break;
      }

      case 'jump':
      case 'jump_peak': {
        const lift = action === 'jump_peak' ? -10 : -7;
        p.hipY = -24 + lift;
        p.lKnee = [-6, -14 + lift]; p.lFoot = [-5, -6 + lift];
        p.rKnee = [6, -16 + lift];  p.rFoot = [5, -8 + lift];
        p.lElb = [-12, -42 + lift]; p.lHand = [-14, -50 + lift];
        p.rElb = [12, -42 + lift];  p.rHand = [14, -50 + lift];
        p.sideNearKnee = [5 * dir, -16 + lift]; p.sideNearFoot = [2 * dir, -7 + lift];
        p.sideBackKnee = [-3 * dir, -14 + lift]; p.sideBackFoot = [-6 * dir, -6 + lift];
        p.sideNearElb = [-4 * dir, -43 + lift]; p.sideNearHand = [-2 * dir, -52 + lift];
        p.sideBackElb = [6 * dir, -44 + lift];  p.sideBackHand = [10 * dir, -53 + lift];
        break;
      }

      case 'land':
      case 'crouch_rain': {
        p.hipY = -17; p.torsoLean = 2 * dir;
        p.lKnee = [-7, -10]; p.lFoot = [-6, -1];
        p.rKnee = [7, -10];  p.rFoot = [6, -1];
        p.sideNearKnee = [6 * dir, -11]; p.sideNearFoot = [2 * dir, -1];
        p.sideBackKnee = [3 * dir, -11]; p.sideBackFoot = [-2 * dir, -1];
        p.lElb = [-10, -25]; p.lHand = [-6, -20];
        p.rElb = [10, -25];  p.rHand = [6, -20];
        p.sideNearElb = [3 * dir, -25]; p.sideNearHand = [6 * dir, -22];
        break;
      }

      // RIGHT-HANDED GUITAR POSES (Front: body viewer-left, neck viewer-upper-right; Side: neck toward facing!)
      case 'play_guitar_stand':
      case 'play_guitar_rock':
      case 'play_guitar_sit': {
        const rock = action === 'play_guitar_rock';
        const sit = action === 'play_guitar_sit';
        p.guitarMode = rock ? 'rock' : (sit ? 'sit' : 'stand');
        p.sitting = sit;
        const strum = (cyc6 % 2 === 0) ? 2 : -1;
        p.hipY = sit ? -18 : (rock ? -22 : -24);
        p.torsoLean = rock ? 3 * dir : (sit ? 1 * dir : 0);
        if (rock) {
          p.lFoot = [-8, -1]; p.rFoot = [8, -1];
          p.lKnee = [-7, -12]; p.rKnee = [7, -12];
          p.sideNearKnee = [6 * dir, -12]; p.sideNearFoot = [7 * dir, -1];
          p.sideBackKnee = [-4 * dir, -12]; p.sideBackFoot = [-6 * dir, -1];
        } else if (sit) {
          p.lKnee = [-6, -16]; p.lFoot = [-6, -1];
          p.rKnee = [6, -16];  p.rFoot = [6, -1];
          p.sideNearKnee = [9 * dir, -17]; p.sideNearFoot = [9 * dir, -1];
          p.sideBackKnee = [7 * dir, -17]; p.sideBackFoot = [7 * dir, -1];
        } else {
          p.lFoot = [-5, -1]; p.rFoot = [5, -1];
        }
        // Front view: char RIGHT hand (-x, viewer left) strums body; char LEFT hand (+x, viewer right) frets upper-right neck!
        p.lElb = [-11, p.hipY - 9]; p.lHand = [-5, p.hipY - 6 + strum];
        p.rElb = [11, p.hipY - 10]; p.rHand = [13, p.hipY - 14];
        // Side view: near hand strums body in front of waist; far hand reaches forward-up to fret neck!
        p.sideNearElb = [1 * dir, p.hipY - 9];  p.sideNearHand = [7 * dir, p.hipY - 6 + strum];
        p.sideBackElb = [8 * dir, p.hipY - 11]; p.sideBackHand = [16 * dir, p.hipY - 15];
        break;
      }

      case 'hold_mic_sing':
      case 'mic_stand_sing': {
        p.micMode = action === 'mic_stand_sing' ? 'stand' : 'hand';
        const bob = (cyc4 === 1) ? -1 : 0;
        p.hipY = -24 + bob;
        if (action === 'hold_mic_sing') {
          // Char RIGHT hand (viewer left) holds mic below & beside chin (ZERO face/mouth occlusion!)
          p.lElb = [-11, -32]; p.lHand = [-7, -40];
          p.rElb = [10, -32];  p.rHand = [9, -24];
          p.sideNearElb = [5 * dir, -32]; p.sideNearHand = [9 * dir, -40];
          p.sideBackElb = [2 * dir, -32]; p.sideBackHand = [4 * dir, -24];
        } else {
          // Singing into mic stand (Photo 11: right hand on stand/hip, left hand pointing skyward!)
          p.lElb = [-10, -32]; p.lHand = [-7, -39];
          p.rElb = [12, -41];  p.rHand = [13, -53];
          p.sideNearElb = [5 * dir, -32]; p.sideNearHand = [9 * dir, -39];
          p.sideBackElb = [5 * dir, -43]; p.sideBackHand = [8 * dir, -54];
        }
        break;
      }

      case 'point_sky': {
        // Iconic Photo 1 / Photo 8 / Photo 11 pose: one hand pointing skyward!
        p.lElb = [-12, -43]; p.lHand = [-13, -57];
        p.rElb = [10, -32];  p.rHand = [9, -23];
        p.sideNearElb = [4 * dir, -43]; p.sideNearHand = [6 * dir, -57];
        break;
      }

      case 'wave': {
        const wv = (cyc4 % 2 === 0) ? -2 : 2;
        p.rElb = [12, -41]; p.rHand = [13 + wv, -53];
        p.sideNearElb = [6 * dir, -41]; p.sideNearHand = [(9 + wv) * dir, -52];
        break;
      }

      case 'high_five': {
        p.rElb = [11, -40]; p.rHand = [14, -50];
        p.sideNearElb = [7 * dir, -40]; p.sideNearHand = [13 * dir, -50];
        break;
      }

      case 'hug_open': {
        p.lElb = [-13, -37]; p.lHand = [-18, -36];
        p.rElb = [13, -37];  p.rHand = [18, -36];
        p.sideNearElb = [6 * dir, -37]; p.sideNearHand = [13 * dir, -38];
        p.sideBackElb = [7 * dir, -38]; p.sideBackHand = [14 * dir, -39];
        break;
      }

      case 'hug_close': {
        p.lElb = [-10, -35]; p.lHand = [-2, -36];
        p.rElb = [10, -35];  p.rHand = [2, -36];
        p.sideNearElb = [6 * dir, -35]; p.sideNearHand = [11 * dir, -36];
        break;
      }

      case 'sit_chair':
      case 'sit_swing':
      case 'sit_floor': {
        p.sitting = true;
        p.swingMode = (action === 'sit_swing');
        p.hipY = action === 'sit_floor' ? -7 : -17;
        if (action === 'sit_floor') {
          p.lKnee = [-8, -6]; p.lFoot = [-3, -1];
          p.rKnee = [8, -6];  p.rFoot = [3, -1];
          p.sideNearKnee = [8 * dir, -8]; p.sideNearFoot = [13 * dir, -1];
          p.sideBackKnee = [6 * dir, -7]; p.sideBackFoot = [11 * dir, -1];
        } else {
          p.lKnee = [-5, -16]; p.lFoot = [-5, -1];
          p.rKnee = [5, -16];  p.rFoot = [5, -1];
          p.sideNearKnee = [9 * dir, -16]; p.sideNearFoot = [8 * dir, -1];
          p.sideBackKnee = [7 * dir, -16]; p.sideBackFoot = [6 * dir, -1];
        }
        p.lElb = [-10, p.hipY - 9]; p.lHand = [-6, p.hipY - 2];
        p.rElb = [10, p.hipY - 9];  p.rHand = [5, p.hipY - 2];
        p.sideNearElb = [2 * dir, p.hipY - 9]; p.sideNearHand = [8 * dir, p.hipY - 3];
        break;
      }

      case 'desk_write': {
        p.sitting = true;
        p.deskMode = true;
        p.hipY = -17;
        p.torsoLean = 2 * dir;
        p.headTilt = 1;
        const scribble = (cyc4 % 2 === 0) ? 1 : -1;
        p.lKnee = [-5, -16]; p.lFoot = [-5, -1];
        p.rKnee = [5, -16];  p.rFoot = [5, -1];
        p.sideNearKnee = [8 * dir, -16]; p.sideNearFoot = [7 * dir, -1];
        p.sideBackKnee = [6 * dir, -16]; p.sideBackFoot = [5 * dir, -1];
        // Right hand writing with pen, left hand steadying notebook on desk (desk top at y = -22)
        p.lElb = [-10, -26]; p.lHand = [-3 + scribble, -23];
        p.rElb = [10, -26];  p.rHand = [4, -23];
        p.sideNearElb = [4 * dir, -27]; p.sideNearHand = [(11 + scribble) * dir, -23];
        p.sideBackElb = [5 * dir, -27]; p.sideBackHand = [10 * dir, -23];
        break;
      }

      case 'blindfold_stand':
      case 'remove_blindfold': {
        // Photo 7 iconic red ribbon blindfold ("不要再蒙着眼")!
        p.blindfoldMode = action === 'remove_blindfold' ? 'removing' : 'on';
        if (action === 'remove_blindfold') {
          p.lElb = [-11, -43]; p.lHand = [-8, -53];
          p.rElb = [11, -43];  p.rHand = [8, -53];
          p.sideNearElb = [4 * dir, -43]; p.sideNearHand = [6 * dir, -52];
          p.sideBackElb = [5 * dir, -43]; p.sideBackHand = [7 * dir, -52];
        }
        break;
      }

      case 'look_up_stars': {
        p.headTilt = -2;
        p.lFoot = [-5, -1]; p.rFoot = [5, -1];
        p.lElb = [-10, -32]; p.lHand = [-8, -24];
        p.rElb = [10, -32];  p.rHand = [8, -24];
        break;
      }

      case 'bow_stage':
      case 'lean_forward_rock': {
        p.torsoLean = 4 * dir;
        p.hipY = -22;
        p.lFoot = [-6, -1]; p.rFoot = [6, -1];
        p.sideNearElb = [4 * dir, -31]; p.sideNearHand = [6 * dir, -21];
        break;
      }

      case 'kneel_solo': {
        p.kneeling = true; p.hipY = -14;
        p.lKnee = [-5, -2]; p.lFoot = [-7, -1];
        p.rKnee = [6, -10]; p.rFoot = [6, -1];
        p.sideNearKnee = [6 * dir, -10]; p.sideNearFoot = [7 * dir, -1];
        p.sideBackKnee = [-3 * dir, -2]; p.sideBackFoot = [-8 * dir, -1];
        p.guitarMode = 'rock';
        p.lElb = [-11, -24]; p.lHand = [-5, -20];
        p.rElb = [11, -24];  p.rHand = [13, -28];
        p.sideNearElb = [1 * dir, -24]; p.sideNearHand = [7 * dir, -20];
        p.sideBackElb = [8 * dir, -26]; p.sideBackHand = [15 * dir, -29];
        break;
      }

      case 'hold_bear': {
        // Photo 10: Holding cute white bear plushie up near cheek!
        p.lElb = [-12, -37]; p.lHand = [-9, -46];
        p.rElb = [10, -32];  p.rHand = [9, -23];
        p.sideNearElb = [5 * dir, -37]; p.sideNearHand = [9 * dir, -46];
        break;
      }

      case 'adjust_glasses': {
        p.rElb = [11, -41]; p.rHand = [5, -52];
        p.sideNearElb = [5 * dir, -41]; p.sideNearHand = [7 * dir, -52];
        break;
      }

      case 'hands_in_pockets': {
        p.lElb = [-10, -33]; p.lHand = [-6, -24];
        p.rElb = [10, -33];  p.rHand = [6, -24];
        p.sideNearElb = [-3 * dir, -33]; p.sideNearHand = [0, -24];
        break;
      }

      case 'clap': {
        const cl = (cyc4 % 2 === 0) ? 1 : 3;
        p.lElb = [-10, -35]; p.lHand = [-cl, -38];
        p.rElb = [10, -35];  p.rHand = [cl, -38];
        p.sideNearElb = [4 * dir, -35]; p.sideNearHand = [9 * dir, -38];
        break;
      }

      case 'stretch': {
        p.lElb = [-11, -45]; p.lHand = [-7, -58];
        p.rElb = [11, -45];  p.rHand = [7, -58];
        p.sideNearElb = [2 * dir, -46]; p.sideNearHand = [3 * dir, -59];
        break;
      }

      case 'head_turn_glance':
      default:
        break;
    }
    return p;
  }

  // ==========================================================================
  // GUITAR RENDERER (STRICT RIGHT-HANDED ANATOMY! ZERO REVERSE GUITARS!)
  // ==========================================================================
  function drawGuitar(pen, cx, cy, facing, guitarType, mode) {
    // Guitar palettes matching the user's reference photos!
    const styles = {
      guitar_tele_western: { body: PAL.WHITE, trim: PAL.INK, guard: PAL.DARK, neck: PAL.GOLD, head: PAL.GOLD, bridge: PAL.SLATE_L },
      guitar_white_prs:    { body: PAL.WHITE, trim: PAL.MIST, guard: PAL.WHITE, neck: PAL.LEATH_M, head: PAL.DARK, bridge: PAL.GOLD },
      guitar_pink_strat:   { body: PAL.PINK,  trim: PAL.SKIN_M, guard: PAL.TORTOISE, neck: PAL.LEATH_M, head: PAL.GOLD, bridge: PAL.MIST },
      guitar_black_strat:  { body: PAL.INK,   trim: PAL.SLATE_D, guard: PAL.DARK, neck: PAL.LEATH_M, head: PAL.INK, bridge: PAL.GOLD },
      guitar_acoustic:     { body: PAL.OCHRE, trim: PAL.LEATH_M, guard: PAL.LEATH_D, neck: PAL.LEATH_M, head: PAL.LEATH_D, bridge: PAL.LEATH_D }
    };
    const st = styles[guitarType] || styles.guitar_white_prs;

    if (mode === 'back') {
      // Strapped tightly to torso back matrix!
      // Front/Back view: body lower-left, neck rising behind right shoulder
      // Side view: body squarely behind back (-6*dir), neck angling upward-backward (-11*dir) -> ZERO face collision!
      const isSide = (facing === 'left' || facing === 'right');
      const dir = facing === 'left' ? -1 : 1;
      const bx = isSide ? (cx - 6 * dir) : (cx - 3);
      const by = cy + 5;
      const nx = isSide ? (cx - 11 * dir) : (cx + 9);
      const ny = cy - 16;
      pen.line(bx, by, nx, ny, PAL.INK, 4);
      pen.line(bx, by, nx, ny, st.neck, 2);
      pen.rect(nx - 1, ny - 3, 4, 4, PAL.INK);
      pen.rect(nx, ny - 2, 2, 2, st.head);
      pen.ellipse(bx, by, isSide ? 4 : 6, 7, st.body, PAL.INK);
      pen.ellipse(bx - (isSide ? 0 : 1), by - 3, isSide ? 3 : 4, 4, st.body, PAL.INK);
      if (guitarType === 'guitar_acoustic') pen.ellipse(bx, by - 1, 2, 2, PAL.INK);
      else pen.rect(bx - 2, by + 1, 4, 2, st.bridge);
      // Shoulder strap crossing torso in side view
      if (isSide) pen.line(cx - 4 * dir, cy - 8, cx + 4 * dir, cy + 5, PAL.DARK, 2);
      return;
    }

    // Playing guitar:
    // Front view: Body on VIEWER LEFT (cx - 6, cy + 2), Neck extends to VIEWER UPPER-RIGHT (cx + 18, cy - 10)!
    // Side view: Body at waist front (cx + 4*dir, cy + 2), Neck extends forward-UP in facing direction (cx + 22*dir, cy - 10)!
    const dir = facing === 'left' ? -1 : 1;
    const isFront = (facing === 'front');
    const bx = isFront ? (cx - 6) : (cx + 4 * dir);
    const by = cy + 2;
    const nx = isFront ? (cx + 18) : (cx + 23 * dir);
    const ny = cy - 9;

    // 1. Guitar Neck + Headstock (extends UP-RIGHT in front view, UP-FACING in side view!)
    pen.line(bx + (isFront ? 4 : 2 * dir), by - 1, nx, ny, PAL.INK, 4);
    pen.line(bx + (isFront ? 4 : 2 * dir), by - 1, nx, ny, st.neck, 2);
    // Fret dots
    pen.px(Math.round((bx + nx) * 0.52), Math.round((by + ny) * 0.52), PAL.WHITE);
    pen.px(Math.round(bx * 0.3 + nx * 0.7), Math.round(by * 0.3 + ny * 0.7), PAL.WHITE);
    // Headstock & tuning pegs
    const hx = nx + (isFront ? 2 : 2 * dir), hy = ny - 1;
    pen.rect(hx - 2, hy - 2, 5, 4, PAL.INK);
    pen.rect(hx - 1, hy - 1, 3, 2, st.head);
    pen.px(hx, hy - 2, PAL.GOLD_HI);
    pen.px(hx + (isFront ? 2 : 2 * dir), hy - 2, PAL.GOLD_HI);

    // 2. Guitar Body (sculpted double-cut / Tele / Acoustic silhouette)
    pen.ellipse(bx, by, 7, 5, st.body, PAL.INK);
    pen.ellipse(bx + (isFront ? 4 : 3 * dir), by - 2, 5, 4, st.body, PAL.INK);
    // Western ornate border / pickguard / bridge details
    if (guitarType === 'guitar_tele_western') {
      pen.px(bx - 3, by - 1, PAL.INK); pen.px(bx - 2, by + 2, PAL.INK);
      pen.px(bx + 1, by - 3, PAL.INK); pen.rect(bx + 1, by - 2, 3, 3, PAL.SLATE_L);
      pen.rect(bx - 2, by, 3, 2, st.bridge);
    } else if (guitarType === 'guitar_acoustic') {
      pen.ellipse(bx + (isFront ? 2 : 1 * dir), by - 1, 2, 2, PAL.INK);
      pen.rect(bx - 3, by + 1, 3, 2, st.bridge);
    } else {
      pen.rect(bx + (isFront ? 1 : 0), by - 3, 4, 4, st.guard);
      pen.rect(bx - 2, by, 3, 2, st.bridge);
    }
    // Guitar strap over shoulder
    pen.line(bx - (isFront ? 4 : 2 * dir), by - 3, cx + (isFront ? 6 : -1 * dir), cy - 16, guitarType === 'guitar_white_prs' ? PAL.WHITE : PAL.DARK, 2);
  }

  // ==========================================================================
  // CUTE WHITE BEAR PLUSHIE (Photo 10 Easter Egg Prop / Companion!)
  // ==========================================================================
  function drawBearPlush(pen, cx, cy) {
    // Ears
    pen.ellipse(cx - 3, cy - 7, 2, 2, PAL.WHITE, PAL.INK);
    pen.ellipse(cx + 3, cy - 7, 2, 2, PAL.WHITE, PAL.INK);
    // Little red hair tuft matching Li Ronghao!
    pen.rect(cx - 3, cy - 8, 7, 2, PAL.RED_L);
    // Head
    pen.ellipse(cx, cy - 4, 4, 4, PAL.WHITE, PAL.INK);
    pen.px(cx - 2, cy - 5, PAL.INK); pen.px(cx + 2, cy - 5, PAL.INK); // eyes
    pen.px(cx, cy - 3, PAL.INK); // nose
    // Denim overalls body with tiny rhinestone sparkles!
    pen.rect(cx - 4, cy, 9, 8, PAL.INK);
    pen.rect(cx - 3, cy + 1, 7, 6, PAL.BLUE_D);
    pen.px(cx - 2, cy + 2, PAL.GOLD_HI); pen.px(cx + 2, cy + 4, PAL.MIST); pen.px(cx, cy + 5, PAL.GOLD_HI);
    // Tiny arms & black shoes
    pen.rect(cx - 5, cy + 1, 2, 3, PAL.WHITE);
    pen.rect(cx + 4, cy + 1, 2, 3, PAL.WHITE);
    pen.rect(cx - 3, cy + 7, 3, 2, PAL.INK);
    pen.rect(cx + 1, cy + 7, 3, 2, PAL.INK);
  }

  // ==========================================================================
  // HEAD & FACE RENDERER v2 — Refined Handsome Li Ronghao Likeness!
  // Faithful to Reference Photos 1, 3, 5, 6, 10:
  //   - Slender V-tapered sculpted jawline with soft warm colored contour (NO boxy black brick!)
  //   - Sleek charismatic single-eyelid eyes & refined straight nose bridge
  //   - Fluffy layered crimson wolf-cut hair with asymmetric feathered bangs & tapered nape
  //   - Smooth Photo-5-inspired aristocratic side profile (ZERO weird beak nose or hair clipping!)
  // ==========================================================================
  function drawHead(pen, hx, hy, facing, outfit, expression, blindfoldMode) {
    const isSide = (facing === 'left' || facing === 'right');
    const isBack = (facing === 'back');
    const dir = (facing === 'left') ? -1 : 1;
    const rim = pen.rimColor();
    const lipCol = PAL.LIP;
    const jawLine = PAL.SKIN_D; // soft warm contour instead of harsh pitch-black brick!

    // 1. Slender Neck with natural chin shadow
    pen.rect(hx - 2, hy + 5, 5, 6, PAL.SKIN_L);
    pen.line(hx - 3, hy + 5, hx - 3, hy + 10, jawLine);
    pen.line(hx + 3, hy + 5, hx + 3, hy + 10, jawLine);
    pen.rect(hx - 2, hy + 5, 5, 2, PAL.SKIN_M);
    pen.rect(hx - 1, hy + 5, 3, 1, PAL.SKIN_D);

    if (isBack) {
      // BACK VIEW: Fluffy layered crimson wolf-cut + peeking ears with black IEMs
      pen.rect(hx - 8, hy - 1, 2, 4, PAL.SKIN_M); pen.px(hx - 8, hy + 1, PAL.INK);
      pen.rect(hx + 7, hy - 1, 2, 4, PAL.SKIN_M); pen.px(hx + 8, hy + 1, PAL.INK);
      // Rounded voluminous crown (natural soft top curve, NO flat black lid!)
      pen.ellipse(hx, hy - 4, 8, 8, PAL.RED_M, PAL.RED_D);
      pen.ellipse(hx, hy - 6, 7, 5, PAL.RED_L);
      pen.rect(hx - 4, hy - 11, 8, 2, PAL.RED_HI);
      pen.px(hx - 2, hy - 12, PAL.RED_L); pen.px(hx + 1, hy - 12, PAL.RED_HI);
      // Feathered layered wolf-cut nape tapering naturally onto collar!
      pen.rect(hx - 6, hy + 2, 13, 4, PAL.RED_D);
      pen.rect(hx - 5, hy + 1, 11, 4, PAL.RED_M);
      pen.rect(hx - 6, hy + 5, 2, 3, PAL.RED_D);
      pen.rect(hx - 3, hy + 5, 3, 4, PAL.RED_M);
      pen.rect(hx + 1, hy + 5, 3, 4, PAL.RED_M);
      pen.rect(hx + 5, hy + 5, 2, 3, PAL.RED_D);
      pen.px(hx - 2, hy + 9, PAL.RED_D); pen.px(hx + 2, hy + 9, PAL.RED_D);
      if (rim) pen.line(hx + 4, hy - 11, hx + 8, hy - 5, rim);
      return;
    }

    if (isSide) {
      // =====================================================================
      // SIDE PROFILE VIEW (Faithful to Photo 3 & Photo 5 — Handsome & Balanced!)
      // =====================================================================
      pen.rect(hx - 4, hy - 6, 9, 10, PAL.SKIN_L);
      pen.rect(hx - 3, hy + 4, 7, 2, PAL.SKIN_L);
      pen.rect(hx + (dir > 0 ? 1 : -4), hy - 3, 4, 5, PAL.SKIN_HI);
      pen.line(hx - 2 * dir, hy + 5, hx + 3 * dir, hy + 5, jawLine);
      pen.px(hx - 3 * dir, hy + 4, jawLine);
      pen.rect(hx + (dir > 0 ? -1 : -1), hy + 3, 3, 2, PAL.SKIN_M);

      // Sculpted Profile Contour on facing edge (clean straight nose & balanced chin!)
      pen.px(hx + 5 * dir, hy - 5, PAL.SKIN_L);
      pen.px(hx + 5 * dir, hy - 4, PAL.SKIN_L);
      pen.px(hx + 5 * dir, hy - 3, PAL.SKIN_HI);
      pen.px(hx + 6 * dir, hy - 2, PAL.SKIN_HI);
      pen.px(hx + 6 * dir, hy - 1, PAL.SKIN_HI);
      pen.px(hx + 7 * dir, hy - 1, PAL.SKIN_L);  // refined nose tip
      pen.px(hx + 7 * dir, hy,     jawLine);     // soft shadow under nose tip
      pen.px(hx + 6 * dir, hy + 1, PAL.SKIN_L);  // upper lip
      pen.px(hx + 5 * dir, hy + 2, lipCol);      // natural lip
      pen.px(hx + 6 * dir, hy + 2, jawLine);
      pen.px(hx + 5 * dir, hy + 3, PAL.SKIN_L);  // lower lip / chin
      pen.px(hx + 6 * dir, hy + 3, jawLine);
      pen.px(hx + 5 * dir, hy + 4, jawLine);     // clean chin curve
      pen.px(hx + 4 * dir, hy + 5, jawLine);

      // SIDE EXPRESSION
      const ex = hx + 3 * dir, ey = hy - 2;
      if (expression === 'eyes_closed') {
        pen.line(ex - 1 * dir, ey, ex + 1 * dir, ey, PAL.DARK);
      } else if (expression === 'happy') {
        pen.px(ex - 1 * dir, ey, PAL.DARK); pen.px(ex, ey - 1, PAL.INK); pen.px(ex + 1 * dir, ey, PAL.DARK);
      } else {
        pen.line(ex - 1 * dir, ey - 1, ex + 1 * dir, ey - 1, PAL.DARK);
        pen.px(ex + 1 * dir, ey, PAL.INK);
      }
      pen.line(ex - 1 * dir, ey - 3 + (expression === 'sad' ? 1 : 0), ex + 1 * dir, ey - 3, PAL.RED_D);
      if (expression === 'shy') pen.rect(hx + (dir > 0 ? 1 : -3), hy + 1, 3, 1, PAL.PINK);
      if (expression === 'singing' || expression === 'fierce') {
        pen.rect(hx + (dir > 0 ? 4 : -5), hy + 2, 2, 2, PAL.RED_D);
        pen.px(hx + 5 * dir, hy + 2, PAL.WHITE);
      } else if (expression === 'happy') {
        pen.px(hx + 4 * dir, hy + 2, lipCol);
      }

      // SIDE FLUFFY WOLF-CUT HAIR (Fuller, sculptural Photo-2/3/5 layered silhouette!)
      pen.ellipse(hx - 2 * dir, hy - 8, 8, 5, PAL.RED_L, PAL.RED_D);
      pen.ellipse(hx - 1 * dir, hy - 10, 6, 3, PAL.RED_HI);
      pen.px(hx - 2 * dir, hy - 13, PAL.RED_L); pen.px(hx + 2 * dir, hy - 12, PAL.RED_HI);
      // Light airy side bangs curving softly at forehead (never covering eye/nose!)
      pen.rect(hx + (dir > 0 ? 1 : -7), hy - 9, 7, 4, PAL.RED_L);
      pen.px(hx + 6 * dir, hy - 6, PAL.RED_L);
      pen.px(hx + 5 * dir, hy - 5, PAL.RED_M);
      pen.px(hx + 2 * dir, hy - 5, PAL.RED_M);
      // Fuller rounded back cranium behind ear (rich volume!)
      pen.ellipse(hx - 5 * dir, hy - 3, 6, 7, PAL.RED_M, PAL.RED_D);
      pen.ellipse(hx - 5 * dir, hy - 5, 5, 5, PAL.RED_L);
      pen.line(hx - 8 * dir, hy - 7, hx - 9 * dir, hy - 2, PAL.RED_HI);
      // Feathered layered wolf-cut nape locks flowing naturally behind neck & collar
      const nX = dir > 0 ? (hx - 9) : (hx + 3);
      pen.rect(nX, hy + 2, 7, 5, PAL.RED_D);
      pen.rect(nX + (dir > 0 ? 1 : 0), hy + 1, 5, 5, PAL.RED_M);
      pen.rect(nX + (dir > 0 ? 1 : 2), hy + 6, 2, 3, PAL.RED_M);
      pen.rect(nX + (dir > 0 ? 4 : 0), hy + 6, 2, 2, PAL.RED_D);
      pen.px(nX + (dir > 0 ? 0 : 6), hy + 8, PAL.RED_D);
      pen.px(nX + (dir > 0 ? 3 : 3), hy + 9, PAL.RED_D);
      const earX = hx - 2 * dir;
      pen.line(earX + 1 * dir, hy - 5, earX + 1 * dir, hy - 1, PAL.RED_D);
      pen.rect(earX - 1, hy - 2, 3, 5, PAL.SKIN_M);
      pen.px(earX, hy, PAL.INK);
      pen.px(earX, hy + 2, PAL.WHITE);

      if (blindfoldMode === 'on' || blindfoldMode === 'removing') {
        pen.rect(hx - 6, hy - 4, 13, 3, PAL.TORTOISE);
        pen.line(hx - 6, hy - 4, hx + 6, hy - 4, PAL.RED_D);
        pen.line(hx - 6 * dir, hy - 2, hx - 13 * dir, hy + 1, PAL.TORTOISE, 2);
        pen.line(hx - 6 * dir, hy - 1, hx - 11 * dir, hy + 4, PAL.RED_M, 1);
      } else if (outfit.glasses === 'sunglasses') {
        pen.rect(hx + (dir > 0 ? 2 : -6), hy - 3, 5, 2, PAL.INK);
        pen.px(hx + 4 * dir, hy - 3, PAL.SLATE_L);
        pen.line(hx + 2 * dir, hy - 3, earX, hy - 2, PAL.INK);
      } else if (outfit.glasses === 'silver_rim' || outfit.glasses === 'black_frame') {
        const gc = outfit.glasses === 'black_frame' ? PAL.DARK : PAL.MIST;
        pen.line(hx + 2 * dir, hy - 4, hx + 6 * dir, hy - 4, gc);
        pen.line(hx + 2 * dir, hy - 1, hx + 6 * dir, hy - 1, gc);
        pen.px(hx + 6 * dir, hy - 3, gc); pen.px(hx + 6 * dir, hy - 2, gc);
        pen.line(hx + 2 * dir, hy - 3, earX, hy - 2, gc);
      }
      if (rim) pen.line(hx + 6 * dir, hy - 5, hx + 7 * dir, hy - 1, rim);
      return;
    }

    // =========================================================================
    // FRONT VIEW (Balanced, Youthful, Handsome Oval-V Li Ronghao Portrait!)
    // =========================================================================
    // 1. Soft Wolf-Cut Back Nape Peeking Behind Neck
    pen.rect(hx - 7, hy + 2, 2, 3, PAL.RED_D); pen.px(hx - 7, hy + 5, PAL.RED_M);
    pen.rect(hx + 6, hy + 2, 2, 3, PAL.RED_D); pen.px(hx + 7, hy + 5, PAL.RED_M);

    // 2. Ears + Black IEMs + Tiny Silver Ear Stud
    pen.rect(hx - 7, hy - 2, 2, 4, PAL.SKIN_M); pen.px(hx - 7, hy, PAL.INK);
    pen.rect(hx + 6, hy - 2, 2, 4, PAL.SKIN_M); pen.px(hx + 7, hy, PAL.INK); pen.px(hx + 6, hy + 2, PAL.WHITE);

    // 3. Balanced, Proportionally True Handsome Oval-V Face (matching Photos 1 & 10!)
    pen.rect(hx - 6, hy - 6, 13, 8, PAL.SKIN_L); // temples & cheekbones (13px)
    pen.rect(hx - 5, hy + 2, 11, 2, PAL.SKIN_L); // soft cheeks (11px)
    pen.rect(hx - 4, hy + 4, 9,  1, PAL.SKIN_L); // tapered jaw (9px)
    pen.rect(hx - 2, hy + 5, 5,  1, PAL.SKIN_L); // clean sculpted chin (5px)

    // Fair luminous skin highlight (center forehead, nose bridge, cheekbones)
    pen.rect(hx - 3, hy - 4, 7, 2, PAL.SKIN_HI);
    pen.rect(hx - 4, hy,     3, 2, PAL.SKIN_HI);
    pen.rect(hx + 2, hy,     3, 2, PAL.SKIN_HI);
    pen.line(hx, hy - 2, hx, hy + 1, PAL.SKIN_HI);

    // Soft cheek & jaw shading
    pen.line(hx - 6, hy - 2, hx - 6, hy + 1, PAL.SKIN_M);
    pen.line(hx + 6, hy - 2, hx + 6, hy + 1, PAL.SKIN_M);
    pen.px(hx - 5, hy + 2, PAL.SKIN_M); pen.px(hx + 5, hy + 2, PAL.SKIN_M);
    pen.px(hx - 3, hy + 4, PAL.SKIN_M); pen.px(hx + 3, hy + 4, PAL.SKIN_M);
    pen.line(hx - 2, hy + 5, hx + 2, hy + 5, PAL.SKIN_M);

    // Smooth warm contour along lower jaw & chin
    pen.px(hx - 6, hy + 2, jawLine); pen.px(hx + 6, hy + 2, jawLine);
    pen.px(hx - 5, hy + 3, jawLine); pen.px(hx + 5, hy + 3, jawLine);
    pen.px(hx - 4, hy + 4, jawLine); pen.px(hx + 4, hy + 4, jawLine);
    pen.px(hx - 3, hy + 5, jawLine); pen.px(hx + 3, hy + 5, jawLine);
    pen.line(hx - 2, hy + 6, hx + 2, hy + 6, jawLine);

    // Delicate straight nose tip (1-2 soft pixels)
    pen.px(hx, hy + 1, PAL.SKIN_M);
    pen.px(hx + 1, hy + 1, PAL.SKIN_D);

    // 4. SIGNATURE HANDSOME SINGLE-EYELID EYES & EXPRESSIONS (ey = hy - 1)
    const lEx = hx - 3, rEx = hx + 3, ey = hy - 1;
    if (expression === 'eyes_closed') {
      pen.line(lEx - 1, ey, lEx + 1, ey, PAL.DARK);
      pen.line(rEx - 1, ey, rEx + 1, ey, PAL.DARK);
      pen.line(lEx - 1, ey - 2, lEx + 1, ey - 2, PAL.RED_D);
      pen.line(rEx - 1, ey - 2, rEx + 1, ey - 2, PAL.RED_D);
    } else if (expression === 'happy') {
      // Clean warm smiling crescent eyes
      pen.px(lEx - 1, ey, PAL.DARK); pen.px(lEx, ey - 1, PAL.INK); pen.px(lEx + 1, ey, PAL.DARK);
      pen.px(rEx - 1, ey, PAL.DARK); pen.px(rEx, ey - 1, PAL.INK); pen.px(rEx + 1, ey, PAL.DARK);
      pen.line(lEx - 1, ey - 3, lEx + 1, ey - 3, PAL.RED_D);
      pen.line(rEx - 1, ey - 3, rEx + 1, ey - 3, PAL.RED_D);
    } else if (expression === 'sad') {
      pen.line(lEx - 1, ey, lEx + 1, ey, PAL.DARK); pen.px(lEx, ey, PAL.INK);
      pen.line(rEx - 1, ey, rEx + 1, ey, PAL.DARK); pen.px(rEx, ey, PAL.INK);
      pen.px(lEx - 1, ey - 2, PAL.RED_D); pen.px(lEx, ey - 3, PAL.RED_D); pen.px(lEx + 1, ey - 3, PAL.RED_D);
      pen.px(rEx + 1, ey - 2, PAL.RED_D); pen.px(rEx, ey - 3, PAL.RED_D); pen.px(rEx - 1, ey - 3, PAL.RED_D);
    } else if (expression === 'fierce') {
      pen.line(lEx - 1, ey - 3, lEx + 1, ey - 2, PAL.RED_D);
      pen.line(rEx + 1, ey - 3, rEx - 1, ey - 2, PAL.RED_D);
      pen.line(lEx - 1, ey - 1, lEx + 1, ey - 1, PAL.INK);
      pen.px(lEx, ey, PAL.INK); pen.px(lEx - 1, ey, PAL.WHITE);
      pen.line(rEx - 1, ey - 1, rEx + 1, ey - 1, PAL.INK);
      pen.px(rEx, ey, PAL.INK); pen.px(rEx + 1, ey, PAL.WHITE);
    } else {
      pen.line(lEx - 1, ey - 1, lEx + 1, ey - 1, PAL.DARK);
      pen.px(lEx, ey - 1, PAL.INK);
      pen.px(lEx, ey, PAL.INK);
      pen.px(lEx + (expression === 'shy' ? 1 : -1), ey, PAL.WHITE);
      pen.line(rEx - 1, ey - 1, rEx + 1, ey - 1, PAL.DARK);
      pen.px(rEx, ey - 1, PAL.INK);
      pen.px(rEx, ey, PAL.INK);
      pen.px(rEx + (expression === 'shy' ? 1 : -1), ey, PAL.WHITE);
      pen.line(lEx - 1, ey - 3, lEx + 1, ey - 3, PAL.RED_D);
      pen.line(rEx - 1, ey - 3, rEx + 1, ey - 3, PAL.RED_D);
    }

    if (expression === 'shy') {
      pen.rect(hx - 5, hy + 1, 3, 1, PAL.PINK);
      pen.rect(hx + 3, hy + 1, 3, 1, PAL.PINK);
    }

    // 5. NATURAL HANDSOME MOUTH & LIPS (hy + 3 .. hy + 4 — balanced spacing!)
    if (expression === 'happy') {
      // Charming warm natural smile (NO buck-tooth single pixel!)
      pen.px(hx - 2, hy + 3, PAL.SKIN_M);
      pen.line(hx - 1, hy + 4, hx + 1, hy + 4, lipCol);
      pen.px(hx - 2, hy + 3, lipCol); pen.px(hx + 2, hy + 3, lipCol);
    } else if (expression === 'singing') {
      pen.rect(hx - 1, hy + 3, 3, 2, PAL.RED_D);
      pen.line(hx - 1, hy + 3, hx + 1, hy + 3, PAL.WHITE);
      pen.line(hx - 1, hy + 5, hx + 1, hy + 5, lipCol);
    } else if (expression === 'fierce') {
      pen.rect(hx - 2, hy + 3, 5, 2, PAL.RED_D);
      pen.line(hx - 1, hy + 3, hx + 1, hy + 3, PAL.WHITE);
    } else if (expression === 'sad') {
      pen.px(hx - 2, hy + 4, jawLine);
      pen.line(hx - 1, hy + 3, hx + 1, hy + 3, lipCol);
      pen.px(hx + 2, hy + 4, jawLine);
    } else if (expression === 'shy') {
      pen.line(hx - 1, hy + 3, hx + 1, hy + 3, lipCol);
    } else {
      // Calm: Iconic subtle cool gentle lip (Photo 10!)
      pen.line(hx - 1, hy + 3, hx + 1, hy + 3, lipCol);
      pen.px(hx - 2, hy + 3, PAL.SKIN_M); pen.px(hx + 2, hy + 3, PAL.SKIN_M);
    }

    // 6. FLUFFY LAYERED CRIMSON WOLF-CUT HAIR (Airy feathered crown, NO flat black ceiling!)
    pen.ellipse(hx, hy - 8, 8, 5, PAL.RED_M, PAL.RED_D);
    pen.ellipse(hx, hy - 9, 7, 4, PAL.RED_L);
    // Soft organic feathered top wisps (Photo 3 & 10 volume!)
    pen.rect(hx - 4, hy - 12, 8, 2, PAL.RED_HI);
    pen.px(hx - 2, hy - 13, PAL.RED_L); pen.px(hx - 1, hy - 13, PAL.RED_HI);
    pen.px(hx + 2, hy - 13, PAL.RED_L); pen.px(hx + 4, hy - 12, PAL.RED_M);
    pen.px(hx - 5, hy - 11, PAL.RED_HI); pen.px(hx + 5, hy - 11, PAL.RED_HI);
    // Soft bang shadow on forehead
    pen.line(hx - 5, hy - 5, hx + 5, hy - 5, PAL.SKIN_M);
    // Feathered asymmetric wispy bangs framing forehead & cheekbones
    pen.rect(hx - 8, hy - 7, 3, 5, PAL.RED_M); pen.px(hx - 7, hy - 2, PAL.RED_D);
    pen.rect(hx + 6, hy - 7, 3, 5, PAL.RED_M); pen.px(hx + 7, hy - 2, PAL.RED_D);
    pen.rect(hx - 6, hy - 8, 3, 4, PAL.RED_L); pen.px(hx - 5, hy - 4, PAL.RED_M);
    pen.rect(hx - 2, hy - 8, 4, 4, PAL.RED_L); pen.px(hx,     hy - 4, PAL.RED_M);
    pen.rect(hx + 3, hy - 8, 3, 3, PAL.RED_L); pen.px(hx + 4, hy - 5, PAL.RED_M);
    pen.px(hx - 7, hy - 10, PAL.RED_L); pen.px(hx + 7, hy - 10, PAL.RED_L);

    // 7. SLEEK GLASSES / SUNGLASSES / RED BLINDFOLD (Clean & Lightweight, never clunky!)
    if (blindfoldMode === 'on' || blindfoldMode === 'removing') {
      pen.rect(hx - 7, hy - 3, 15, 3, PAL.TORTOISE);
      pen.line(hx - 7, hy - 3, hx + 7, hy - 3, PAL.RED_D);
      pen.line(hx - 5, hy - 2, hx + 4, hy - 2, PAL.RED_M);
      pen.line(hx + 7, hy - 2, hx + 13, hy + 2, PAL.TORTOISE, 2);
      pen.line(hx + 7, hy - 1, hx + 11, hy + 5, PAL.RED_M, 1);
    } else if (outfit.glasses === 'sunglasses') {
      // Sleek narrow rockstar shades (Photo 8 & 11!)
      pen.rect(hx - 6, hy - 3, 5, 2, PAL.INK);
      pen.rect(hx + 2, hy - 3, 5, 2, PAL.INK);
      pen.line(hx - 1, hy - 3, hx + 1, hy - 3, PAL.INK);
      pen.px(hx - 5, hy - 3, PAL.SLATE_L); pen.px(hx + 3, hy - 3, PAL.SLATE_L);
    } else if (outfit.glasses === 'silver_rim') {
      // Ultra-delicate thin rimless/silver wire glasses (Photo 4 & 6!)
      pen.line(hx - 5, hy - 3, hx - 1, hy - 3, PAL.MIST);
      pen.line(hx + 1, hy - 3, hx + 5, hy - 3, PAL.MIST);
      pen.line(hx - 5, hy + 1, hx - 1, hy + 1, PAL.SLATE_L);
      pen.line(hx + 1, hy + 1, hx + 5, hy + 1, PAL.SLATE_L);
      pen.px(hx, hy - 2, PAL.MIST);
      pen.px(hx - 6, hy - 2, PAL.MIST); pen.px(hx + 6, hy - 2, PAL.MIST);
    } else if (outfit.glasses === 'black_frame') {
      // Clean slim rectangular black-frame glasses (Photo 12!)
      pen.line(hx - 5, hy - 3, hx - 1, hy - 3, PAL.DARK);
      pen.line(hx - 5, hy + 1, hx - 1, hy + 1, PAL.DARK);
      pen.line(hx - 6, hy - 2, hx - 6, hy,     PAL.DARK);
      pen.line(hx - 1, hy - 2, hx - 1, hy,     PAL.DARK);
      pen.line(hx + 1, hy - 3, hx + 5, hy - 3, PAL.DARK);
      pen.line(hx + 1, hy + 1, hx + 5, hy + 1, PAL.DARK);
      pen.line(hx + 1, hy - 2, hx + 1, hy,     PAL.DARK);
      pen.line(hx + 6, hy - 2, hx + 6, hy,     PAL.DARK);
      pen.px(hx, hy - 2, PAL.DARK);
    }

    if (rim) {
      pen.line(hx + 6, hy - 10, hx + 8, hy - 4, rim);
      pen.px(hx + 6, hy + 1, rim);
    }
  }

  // ==========================================================================
  // TORSO & OUTFIT DETAILS RENDERER (All 7 Unique Outfits!)
  // ==========================================================================
  function drawTorso(pen, tx, ty, facing, outfit) {
    const isSide = (facing === 'left' || facing === 'right');
    const isBack = (facing === 'back');
    const dir = (facing === 'left') ? -1 : 1;
    const w = isSide ? 14 : 17;
    const x0 = tx - Math.floor(w / 2);
    const y0 = ty - 18; // shoulder top to hip bottom (19px tall)
    const rim = pen.rimColor();

    // Base torso block with 1px ink outline + fuller sculpted side chest/back drape
    pen.rect(x0 - 1, y0 - 1, w + 2, 21, PAL.INK);
    pen.rect(x0, y0, w, 19, outfit.shirtMain);
    if (isSide) {
      // Sculpted front chest fullness & back shoulder taper
      pen.rect(x0 + (dir > 0 ? w - 3 : 0), y0 + 2, 3, 10, outfit.shirtHi);
      pen.rect(x0 + (dir > 0 ? 0 : w - 4), y0, 4, 19, outfit.shirtShade);
      pen.line(x0 + (dir > 0 ? w : -1), y0 + 3, x0 + (dir > 0 ? w : -1), y0 + 11, PAL.INK);
    } else {
      pen.rect(x0, y0, 4, 19, outfit.shirtShade);
      pen.rect(x0 + w - 4, y0 + 1, 3, 17, outfit.shirtHi);
    }

    // 1. Outfit-specific craft details
    if (outfit.striped) {
      // Look 1: Sky blue fine vertical stripes + sleeveless frill trim + rabbit badge!
      for (let sx = x0 + 2; sx < x0 + w; sx += 3) pen.line(sx, y0, sx, y0 + 18, PAL.BLUE_HI);
      if (!isSide) {
        pen.line(x0, y0, x0, y0 + 6, PAL.WHITE); // left sleeveless ruffle
        pen.line(x0 + w - 1, y0, x0 + w - 1, y0 + 6, PAL.WHITE); // right sleeveless ruffle
        if (!isBack) {
          pen.rect(x0 + 2, y0 + 7, 4, 5, PAL.BLUE_M); // left chest pocket
          pen.rect(x0 + w - 6, y0 + 7, 4, 5, PAL.BLUE_M); // right pocket
          pen.px(x0 + w - 4, y0 + 8, PAL.WHITE); pen.px(x0 + w - 4, y0 + 9, PAL.MIST); // bunny badge!
        }
      }
    }

    if (outfit.armor) {
      // Look 2: Carbon-fiber shoulder armor + tactical leather chest straps!
      pen.rect(x0 - 2, y0 - 2, w + 4, 5, PAL.INK);
      pen.rect(x0 - 1, y0 - 1, w + 2, 3, PAL.SLATE_D);
      pen.line(x0, y0 - 1, x0 + w - 1, y0 - 1, PAL.SLATE_L); // carbon armor highlight
      pen.rect(x0, y0 + 6, w, 3, PAL.INK);
      pen.rect(x0 + 1, y0 + 7, w - 2, 1, PAL.SLATE_M); // chest harness strap
      pen.rect(x0 + Math.floor(w / 2) - 1, y0 + 6, 3, 3, PAL.MIST); // metal buckle
    }

    if (outfit.jacket && outfit.sequin) {
      // Look 5: Ice-blue glittering sequin suit jacket + white V-tee underneath!
      if (!isBack) {
        const innerX = isSide ? (dir > 0 ? x0 + w - 4 : x0) : (tx - 3);
        pen.rect(innerX, y0, isSide ? 4 : 7, 17, outfit.innerTee);
        // Silver braided jacket lapel trim
        if (!isSide) {
          pen.line(tx - 4, y0, tx - 4, y0 + 17, PAL.MIST);
          pen.line(tx + 4, y0, tx + 4, y0 + 17, PAL.MIST);
        }
      }
      // Sequins sparkling pixel-by-pixel!
      const sp = [[1,2],[4,5],[2,9],[5,13],[w-2,3],[w-4,8],[w-2,14],[3,15],[w-5,11]];
      for (const [dx, dy] of sp) if (dx >= 0 && dx < w) pen.px(x0 + dx, y0 + dy, PAL.WHITE);
    }

    if (outfit.coat) {
      // Look 6: Dark chocolate double-breasted leather trench coat (extends past waist!)
      pen.rect(x0 - 2, y0 + 17, w + 4, 11, PAL.INK);
      pen.rect(x0 - 1, y0 + 17, w + 2, 10, PAL.LEATH_M);
      pen.rect(x0 - 1, y0 + 17, 3, 10, PAL.LEATH_D);
      pen.line(x0 + w - 1, y0 + 1, x0 + w - 1, y0 + 25, PAL.LEATH_L); // leather sheen!
      if (!isBack && !isSide) {
        // Double-breasted buttons & wide lapel
        pen.line(tx - 3, y0, tx, y0 + 5, PAL.LEATH_L);
        pen.line(tx + 3, y0, tx, y0 + 5, PAL.LEATH_L);
        for (const by of [6, 11, 16]) { pen.px(tx - 3, y0 + by, PAL.INK); pen.px(tx + 3, y0 + by, PAL.INK); }
      }
    }

    if (outfit.denimCollar) {
      // Look 7 (Past): Grey sweatshirt with blue denim collar & colorful patches!
      pen.rect(x0 + 2, y0 - 1, w - 4, 4, PAL.INK);
      pen.rect(x0 + 3, y0, w - 6, 3, outfit.denimCollar);
      if (!isBack && !isSide) {
        pen.rect(x0 + 2, y0 + 5, 4, 2, PAL.WHITE); // patch 1
        pen.rect(x0 + 2, y0 + 8, 4, 2, PAL.INK);   // patch 2
        pen.rect(x0 + w - 6, y0 + 5, 4, 2, PAL.RED_HI); // patch 3
        pen.rect(x0 + w - 6, y0 + 8, 4, 2, PAL.GOLD);   // patch 4
        pen.line(x0 + 4, y0 + 13, x0 + w - 5, y0 + 13, PAL.BLUE_M); // logo print
      }
    }

    // Shirt collar & Tie (Front & Side facing)
    if (!isBack && outfit.tie) {
      const tieX = isSide ? (tx + 3 * dir) : tx;
      // Collar points
      if (!isSide) {
        pen.line(tx - 4, y0, tx - 1, y0 + 3, PAL.INK);
        pen.line(tx + 4, y0, tx + 1, y0 + 3, PAL.INK);
        if (outfit.collarPin) pen.px(tx + 3, y0 + 1, outfit.collarPin);
      }
      // Tie knot & blade
      pen.rect(tieX - 1, y0 + 1, 3, 13, PAL.INK);
      pen.rect(tieX - 1, y0 + 2, 2, 11, outfit.tie);
      pen.px(tieX, y0 + 2, outfit.tieHi || outfit.tie);
      if (outfit.tieStripe) {
        pen.px(tieX - 1, y0 + 5, outfit.tieStripe); pen.px(tieX, y0 + 6, outfit.tieStripe);
        pen.px(tieX - 1, y0 + 9, outfit.tieStripe); pen.px(tieX, y0 + 10, outfit.tieStripe);
      }
      if (outfit.tieClip) {
        pen.line(tieX - 1, y0 + 8, tieX + 1, y0 + 8, outfit.tieClip);
      }
    }

    // Belt & Pant chain
    pen.rect(x0, y0 + 17, w, 2, PAL.INK);
    pen.px(tx, y0 + 17, PAL.MIST); // belt buckle
    if (outfit.pantChain && !isBack) {
      pen.px(tx + 5, y0 + 20, PAL.MIST); pen.px(tx + 6, y0 + 22, PAL.MIST); pen.px(tx + 5, y0 + 24, PAL.MIST);
    }

    if (rim) pen.line(x0 + w, y0, x0 + w, y0 + 17, rim);
  }

  // ==========================================================================
  // ARM & HAND + HANDHELD PROPS (Strictly Anchored to Hand Coordinates!)
  // ==========================================================================
  function drawArm(pen, sh, elb, hand, outfit, isRightCharArm) {
    const sleeveCol = outfit.sleeveless ? PAL.SKIN_L : outfit.shirtMain;
    const sleeveShade = outfit.sleeveless ? PAL.SKIN_M : outfit.shirtShade;
    const foreCol = (outfit.sleeveless || outfit.rolledSleeves) ? PAL.SKIN_L : outfit.shirtMain;
    const foreShade = (outfit.sleeveless || outfit.rolledSleeves) ? PAL.SKIN_M : outfit.shirtShade;
    // Upper arm
    pen.limb(sh[0], sh[1], elb[0], elb[1], 2, sleeveCol, sleeveShade);
    // Tattoo on right bicep (Look 2)
    if (outfit.tattoo && isRightCharArm) {
      const mx = Math.round((sh[0] + elb[0]) * 0.5), my = Math.round((sh[1] + elb[1]) * 0.5);
      pen.rect(mx - 1, my - 1, 2, 2, PAL.SLATE_D);
    }
    // Forearm
    pen.limb(elb[0], elb[1], hand[0], hand[1], 2, foreCol, foreShade);
    if (outfit.bracelet && !isRightCharArm) pen.px(hand[0], hand[1] - 2, outfit.bracelet);
    // Hand (with fingerless black leather gloves for Look 3!)
    if (outfit.gloves) {
      pen.rect(hand[0] - 2, hand[1] - 2, 5, 4, PAL.INK);
      pen.rect(hand[0] - 1, hand[1] - 1, 3, 2, PAL.DARK);
      pen.px(hand[0], hand[1] - 1, PAL.SKIN_L); // knuckle cutout!
      pen.px(hand[0], hand[1] + 1, PAL.SKIN_L); // exposed fingertips
    } else {
      pen.rect(hand[0] - 2, hand[1] - 2, 4, 4, PAL.INK);
      pen.rect(hand[0] - 1, hand[1] - 1, 2, 2, PAL.SKIN_L);
    }
  }

  function drawLeg(pen, hip, knee, foot, outfit) {
    const r = outfit.widePants ? 3 : 2;
    pen.limb(hip[0], hip[1], knee[0], knee[1], r, outfit.pantsMain, outfit.pantsShade);
    pen.limb(knee[0], knee[1], foot[0], foot[1] - 2, r, outfit.pantsMain, outfit.pantsShade);
    // Camo patches (Look 1) or Sequins (Look 5)
    if (outfit.camo) {
      pen.rect(knee[0] - 1, knee[1] - 3, 2, 3, PAL.GREEN_D);
      pen.px(knee[0] + 1, knee[1] + 2, PAL.OCHRE);
      pen.px(hip[0], hip[1] + 3, PAL.GREEN_L);
    } else if (outfit.sequinPants) {
      pen.px(knee[0] + 1, knee[1] - 4, PAL.WHITE);
      pen.px(knee[0], knee[1] + 3, PAL.BLUE_HI);
    }
    // Crisp grounded shoe / sneaker
    pen.rect(foot[0] - 3, foot[1] - 2, 7, 3, PAL.INK);
    pen.rect(foot[0] - 2, foot[1] - 1, 5, 2, outfit.shoes);
    if (outfit.sneakerWhite) pen.line(foot[0] - 2, foot[1], foot[0] + 2, foot[1], PAL.WHITE);
  }

  // ==========================================================================
  // MAIN CHARACTER RENDERER — 李荣浩 (li_ronghao)
  // ==========================================================================
  function drawLiRonghao(ctx, opts) {
    const {
      x = 0, y = 0, scale = 1,
      outfit: outfitKey = 'white_shirt_red',
      facing = 'front',
      expression = 'calm',
      action = 'idle',
      prop = 'auto',
      lighting = 'neutral',
      frame = 0
    } = opts;

    const outfit = OUTFITS[outfitKey] || OUTFITS.white_shirt_red;
    const pen = createPixelPen(ctx, x, y, scale, lighting);
    const pose = computePose(facing, action, frame);
    const isSide = (facing === 'left' || facing === 'right');
    const isBack = (facing === 'back');
    const dir = (facing === 'left') ? -1 : 1;

    // Resolve active prop
    let activeProp = prop;
    if (prop === 'auto') {
      if (pose.guitarMode !== 'none') activeProp = outfit.defaultProp.startsWith('guitar_') ? outfit.defaultProp : 'guitar_white_prs';
      else if (pose.micMode !== 'none') activeProp = outfit.defaultProp.startsWith('mic_') ? outfit.defaultProp : 'mic_silver';
      else if (pose.deskMode) activeProp = 'pen_notebook';
      else if (action === 'hold_bear') activeProp = 'bear_plush';
      else activeProp = 'none';
    }
    const hasGuitarPlay = activeProp.startsWith('guitar_') && activeProp !== 'guitar_back' && pose.guitarMode !== 'back';
    const hasGuitarBack = activeProp === 'guitar_back' || pose.guitarMode === 'back';

    // Ground contact shadow
    if (!pose.swingMode) {
      const shW = pose.sitting ? 14 : 11;
      pen.rect(-shW, 0, shW * 2, 2, PAL.INK);
    }

    // Optional Furniture Prop (Chair / Swing / Writing Desk) — skipped when scene renders own furniture!
    if (!opts.hideFurniture) {
      if (pose.swingMode) {
        pen.line(-11, -68, -11, -15, PAL.INK, 2);
        pen.line(11, -68, 11, -15, PAL.INK, 2);
        for (let vy = -62; vy < -20; vy += 9) {
          pen.rect(-13, vy, 3, 2, PAL.GREEN_M); pen.px(-12, vy, PAL.GREEN_L);
          pen.rect(11, vy + 3, 3, 2, PAL.GREEN_M); pen.px(12, vy + 3, PAL.GREEN_L);
        }
        pen.rect(-14, -15, 29, 4, PAL.INK);
        pen.rect(-13, -14, 27, 2, PAL.OCHRE);
      } else if (pose.sitting && !pose.deskMode && action !== 'sit_floor') {
        pen.rect(-8, -15, 17, 3, PAL.INK); pen.rect(-7, -14, 15, 1, PAL.LEATH_M);
        pen.line(-6, -12, -7, 0, PAL.INK, 2); pen.line(6, -12, 7, 0, PAL.INK, 2);
      }
    }

    const tx = pose.hipX + pose.torsoLean;
    const ty = pose.hipY;
    const hx = tx + (isSide ? 1 * dir : 0);
    const hy = ty - 28 + pose.headBob + pose.headTilt;

    // 1. Back Guitar (when facing front or side, strapped behind torso!)
    if (hasGuitarBack && !isBack) {
      const gType = outfit.defaultProp.startsWith('guitar_') ? outfit.defaultProp : 'guitar_acoustic';
      drawGuitar(pen, tx, ty - 8, facing, gType, 'back');
    }

    // 2. Far Arm (drawn behind torso in side view)
    if (isSide) {
      drawArm(pen, [pose.sideBackSh[0] + pose.torsoLean, ty - 17],
        [pose.sideBackElb[0] + pose.torsoLean, pose.sideBackElb[1]],
        [pose.sideBackHand[0] + pose.torsoLean, pose.sideBackHand[1]], outfit, dir < 0);
    }

    // 3. Legs (Back leg first in side view)
    if (isSide) {
      drawLeg(pen, [pose.sideBackHip[0], ty], pose.sideBackKnee, pose.sideBackFoot, outfit);
      drawLeg(pen, [pose.sideNearHip[0], ty], pose.sideNearKnee, pose.sideNearFoot, outfit);
    } else {
      drawLeg(pen, [pose.lHip[0], ty], pose.lKnee, pose.lFoot, outfit);
      drawLeg(pen, [pose.rHip[0], ty], pose.rKnee, pose.rFoot, outfit);
    }

    // 4. Torso & Coat
    drawTorso(pen, tx, ty, facing, outfit);

    // 5. Back Guitar on top of torso if facing BACK!
    if (hasGuitarBack && isBack) {
      const gType = outfit.defaultProp.startsWith('guitar_') ? outfit.defaultProp : 'guitar_acoustic';
      drawGuitar(pen, tx, ty - 8, facing, gType, 'back');
    }

    // 6. Head & Face
    const headOutfit = opts.hideGlasses ? Object.assign({}, outfit, { glasses: 'none' }) : outfit;
    drawHead(pen, hx, hy, facing, headOutfit, expression, pose.blindfoldMode !== 'none' ? pose.blindfoldMode : (activeProp === 'blindfold_red' ? 'on' : 'none'));

    // 7. Desk surface in front of legs (for desk_write!)
    if (pose.deskMode) {
      const dx = isSide ? (dir > 0 ? 4 : -26) : -17;
      pen.rect(dx, -22, isSide ? 23 : 35, 4, PAL.INK);
      pen.rect(dx + 1, -21, isSide ? 21 : 33, 2, PAL.OCHRE);
      pen.line(dx + 2, -18, dx + 2, 0, PAL.LEATH_D, 2);
      pen.line(dx + (isSide ? 20 : 32), -18, dx + (isSide ? 20 : 32), 0, PAL.LEATH_D, 2);
      // Crisp open lyric notebook on desk
      const nx = isSide ? (dir > 0 ? 8 : -20) : -7;
      pen.rect(nx - 1, -25, 14, 4, PAL.INK);
      pen.rect(nx, -24, 12, 2, PAL.WHITE);
      pen.px(nx + 5, -24, PAL.SLATE_M);
      pen.line(nx + 2, -23, nx + 4, -23, PAL.SLATE_L);
      pen.line(nx + 7, -23, nx + 10, -23, PAL.SLATE_L);
    }

    // 8. Playing Guitar (layered OVER torso, UNDER strumming hand!)
    if (hasGuitarPlay && !isBack) {
      drawGuitar(pen, tx, ty - 8, facing, activeProp, 'play');
    }

    // 9. Front/Near Arms
    if (isSide) {
      drawArm(pen, [pose.sideNearSh[0] + pose.torsoLean, ty - 17],
        [pose.sideNearElb[0] + pose.torsoLean, pose.sideNearElb[1]],
        [pose.sideNearHand[0] + pose.torsoLean, pose.sideNearHand[1]], outfit, dir > 0);
    } else {
      drawArm(pen, [pose.lSh[0] + pose.torsoLean, ty - 17],
        [pose.lElb[0] + pose.torsoLean, pose.lElb[1]],
        [pose.lHand[0] + pose.torsoLean, pose.lHand[1]], outfit, true);
      drawArm(pen, [pose.rSh[0] + pose.torsoLean, ty - 17],
        [pose.rElb[0] + pose.torsoLean, pose.rElb[1]],
        [pose.rHand[0] + pose.torsoLean, pose.rHand[1]], outfit, false);
    }

    // 10. Handheld Props (Strictly anchored to hand coords, NEVER detached or obscuring eyes!)
    const activeHand = isSide
      ? [pose.sideNearHand[0] + pose.torsoLean, pose.sideNearHand[1]]
      : [pose.lHand[0] + pose.torsoLean, pose.lHand[1]];

    if (activeProp === 'mic_silver' || activeProp === 'mic_black') {
      const mCol = activeProp === 'mic_silver' ? PAL.MIST : PAL.DARK;
      const mHi  = activeProp === 'mic_silver' ? PAL.WHITE : PAL.SLATE_M;
      const mx = activeHand[0], my = activeHand[1];
      pen.line(mx, my + 2, mx + (isSide ? 2 * dir : 2), my - 3, PAL.INK, 3);
      pen.line(mx, my + 2, mx + (isSide ? 2 * dir : 2), my - 3, mCol, 1);
      pen.ellipse(mx + (isSide ? 3 * dir : 3), my - 4, 2, 2, mHi, PAL.INK);
    } else if (activeProp === 'mic_stand') {
      const sx = isSide ? (12 * dir) : -7;
      pen.line(sx, 0, sx, -42, PAL.INK, 2);
      pen.line(sx - 5, 0, sx + 5, 0, PAL.INK, 2);
      pen.line(sx, -42, sx + (isSide ? -3 * dir : 3), -44, PAL.DARK, 2);
      pen.ellipse(sx + (isSide ? -4 * dir : 4), -44, 2, 2, PAL.SLATE_L, PAL.INK);
    } else if (activeProp === 'pen_notebook') {
      pen.line(activeHand[0], activeHand[1], activeHand[0] + (isSide ? 4 * dir : 3), activeHand[1] - 5, PAL.INK, 2);
      pen.px(activeHand[0] + (isSide ? 4 * dir : 3), activeHand[1] - 5, PAL.GOLD);
    } else if (activeProp === 'bear_plush') {
      drawBearPlush(pen, activeHand[0] - (isSide ? -3 * dir : 4), activeHand[1] - 2);
    }
  }

  // ==========================================================================
  // CINEMATIC 3D TURN INTERFACE (back -> side-back -> side -> side-front -> front)
  // Zero float rotation / skew! Discrete integer pixel-art turnaround frames!
  // ==========================================================================
  function drawTurn3D(ctx, opts, progress) {
    const t = Math.max(0, Math.min(1, progress));
    const turnDir = opts.turnDir === 'left' ? 'left' : 'right';
    let facing = 'back';
    let headOffset = 0;

    if (t < 0.18) {
      facing = 'back';
    } else if (t < 0.36) {
      // Back 3/4 transition (back body + glancing shoulder)
      facing = 'back';
      headOffset = turnDir === 'right' ? 1 : -1;
    } else if (t < 0.64) {
      facing = turnDir;
    } else if (t < 0.82) {
      // Front 3/4 transition (profile leaning into front)
      facing = turnDir;
      headOffset = turnDir === 'right' ? 1 : -1;
    } else {
      facing = 'front';
    }

    drawLiRonghao(ctx, Object.assign({}, opts, {
      facing,
      x: Math.round((opts.x || 0) + headOffset * (opts.scale || 1))
    }));
  }

  // ==========================================================================
  // BLACK HORSE SPIRIT COMPANION (Pixel-Art Reusable Entity)
  // ==========================================================================
  function drawBlackHorse(ctx, opts) {
    const { x = 0, y = 0, scale = 1, facing = 'right', action = 'idle', lighting = 'warm_dawn', frame = 0 } = opts;
    const pen = createPixelPen(ctx, x, y, scale, lighting);
    const dir = facing === 'left' ? -1 : 1;
    const rim = pen.rimColor() || PAL.GOLD_HI;
    const runStep = (action === 'run' || action === 'jump') ? ((frame % 4) - 1) : 0;

    pen.rect(-18, 0, 36, 2, PAL.INK); // ground shadow
    // Back limbs
    pen.limb(-10 * dir, -18, (-13 - runStep * 2) * dir, -1, 2, PAL.INK, PAL.INK);
    pen.limb(10 * dir, -18, (14 + runStep * 2) * dir, action === 'jump' ? -8 : -1, 2, PAL.INK, PAL.INK);
    // Flowing tail
    pen.limb(-15 * dir, -24, (-25) * dir, -18 + (frame % 2), 3, PAL.DARK, PAL.INK);
    pen.line(-22 * dir, -20, -29 * dir, -15, PAL.DARK, 2);
    // Muscular torso
    pen.ellipse(0, -22, 16, 7, PAL.DARK, PAL.INK);
    // Near limbs
    pen.limb(-8 * dir, -18, (-9 + runStep * 2) * dir, -1, 2, PAL.DARK, PAL.INK);
    pen.limb(9 * dir, -19, (13 - runStep) * dir, -11, 2, PAL.DARK, PAL.INK);
    pen.limb((13 - runStep) * dir, -11, (10 - runStep) * dir, action === 'jump' ? -5 : -1, 2, PAL.DARK, PAL.INK);
    // Arched neck & proud head
    pen.limb(10 * dir, -24, 17 * dir, -36, 4, PAL.DARK, PAL.INK);
    pen.limb(17 * dir, -36, 24 * dir, -32, 3, PAL.DARK, PAL.INK);
    // Ears
    pen.line(16 * dir, -39, 17 * dir, -43, PAL.INK, 2);
    // Flowing mane
    pen.line(15 * dir, -38, 6 * dir, -34, PAL.INK, 3);
    pen.line(12 * dir, -34, 4 * dir, -29, PAL.DARK, 2);
    // Snapped hemp bridle & flying rein
    pen.line(21 * dir, -31, 6 * dir, -33, PAL.GOLD, 1);
    pen.line(6 * dir, -33, 1 * dir, -31, PAL.OCHRE, 1);
    // Golden rim light & eye glint
    pen.line(17 * dir, -38, 24 * dir, -33, rim, 1);
    pen.line(-12 * dir, -29, 10 * dir, -29, rim, 1);
    pen.px(19 * dir, -36, PAL.WHITE);
  }

  // ==========================================================================
  // HIGH-DETAIL NATIVE 480×270 CLOSE-UP / MCU PORTRAIT ENGINE (ZERO MIXELS!)
  // Draws directly at 1px logical resolution on 480×270 (~175px tall chest-up)
  // 4× finer pixel fidelity than 2× zoomed sprite: sculpted face, layered crimson
  // wolf-cut strands, detailed outfits, right-handed guitars, and zero-clip hands!
  // ==========================================================================
  function drawCloseUp(ctx, opts) {
    const {
      x = 240, y = 260,
      outfit: outfitKey = 'white_shirt_red',
      facing = 'front',
      expression = 'calm',
      action = 'idle',
      prop = 'none',
      lighting = 'neutral',
      hideGlasses = false,
      frame = 0
    } = opts || {};

    const outfit = OUTFITS[outfitKey] || OUTFITS.white_shirt_red;
    const pen = createPixelPen(ctx, x, y, 1, lighting);
    const isSide = (facing === 'left' || facing === 'right');
    const dir = (facing === 'left') ? -1 : 1;
    const rim = pen.rimColor();
    const glasses = hideGlasses ? 'none' : outfit.glasses;

    // Anchor: y = bottom waist/hip line (e.g. y = 266 on 480×270)
    // Torso spans y = -114..-2, Head center at (0, -144), Crown at -180!
    const hx = isSide ? 4 * dir : 0;
    const hy = -144;
    const ty = -4;

    // 1. TORSO & SHOULDERS (Athletic sculptural proportions: front 82px wide, side 58px wide!)
    const tw = isSide ? 58 : 82;
    const tx0 = -Math.floor(tw / 2);
    const ty0 = -112;

    // Broad sculpted trapezius & rounded shoulders
    pen.ellipse(0, ty0 + 12, Math.floor(tw / 2) + 5, 17, outfit.shirtMain, PAL.INK);
    pen.rect(tx0 - 1, ty0 + 10, tw + 2, 108, PAL.INK);
    pen.rect(tx0, ty0 + 10, tw, 106, outfit.shirtMain);

    // Directional fabric shading & creases
    if (isSide) {
      pen.rect(dir > 0 ? tx0 : tx0 + tw - 14, ty0 + 8, 14, 102, outfit.shirtShade);
      pen.rect(dir > 0 ? tx0 + tw - 12 : tx0, ty0 + 12, 10, 74, outfit.shirtHi);
      // Sculpted chest line & jacket lapel fold
      pen.line(dir > 0 ? tx0 + tw - 16 : tx0 + 16, ty0 + 16, dir > 0 ? tx0 + tw - 18 : tx0 + 18, ty0 + 88, outfit.shirtShade, 2);
    } else {
      pen.rect(tx0, ty0 + 8, 13, 102, outfit.shirtShade);
      pen.rect(tx0 + tw - 13, ty0 + 10, 11, 98, outfit.shirtHi);
      // Natural vertical shirt drape folds
      pen.line(-14, ty0 + 26, -16, ty0 + 96, outfit.shirtShade, 1);
      pen.line(15, ty0 + 26, 17, ty0 + 96, outfit.shirtShade, 1);
    }

    // Outfit-specific HD craft details
    if (outfit.striped) {
      for (let sx = tx0 + 4; sx < tx0 + tw - 2; sx += 6) pen.line(sx, ty0 + 8, sx, ty0 + 106, PAL.BLUE_HI);
      if (!isSide) {
        pen.rect(tx0 - 2, ty0 + 4, 4, 24, PAL.WHITE);
        pen.rect(tx0 + tw - 2, ty0 + 4, 4, 24, PAL.WHITE);
        pen.rect(tx0 + 8, ty0 + 30, 14, 16, PAL.BLUE_M);
        pen.rect(tx0 + tw - 22, ty0 + 30, 14, 16, PAL.BLUE_M);
        // Bunny badge on right chest pocket!
        pen.rect(tx0 + tw - 16, ty0 + 34, 4, 7, PAL.WHITE);
        pen.px(tx0 + tw - 16, ty0 + 32, PAL.WHITE); pen.px(tx0 + tw - 13, ty0 + 32, PAL.MIST);
      }
    }
    if (outfit.armor) {
      // Sculpted carbon-fiber pauldron shoulder armor + tactical chest harness!
      pen.ellipse(isSide ? -2 * dir : -30, ty0 + 6, isSide ? 22 : 16, 11, PAL.DARK, PAL.INK);
      pen.ellipse(isSide ? -2 * dir : -30, ty0 + 3, isSide ? 18 : 12, 6, PAL.SLATE_D);
      pen.line(isSide ? -14 * dir : -38, ty0 + 1, isSide ? 10 * dir : -22, ty0 + 1, PAL.SLATE_L, 2);
      if (!isSide) {
        pen.ellipse(30, ty0 + 6, 16, 11, PAL.DARK, PAL.INK);
        pen.ellipse(30, ty0 + 3, 12, 6, PAL.SLATE_D);
        pen.line(22, ty0 + 1, 38, ty0 + 1, PAL.SLATE_L, 2);
      }
      pen.rect(tx0, ty0 + 28, tw, 10, PAL.INK);
      pen.rect(tx0 + 2, ty0 + 30, tw - 4, 6, PAL.SLATE_D);
      pen.line(tx0 + 2, ty0 + 31, tx0 + tw - 3, ty0 + 31, PAL.SLATE_M, 1);
      pen.rect(isSide ? 8 * dir : -5, ty0 + 28, 10, 10, PAL.MIST);
      pen.rect(isSide ? 10 * dir : -3, ty0 + 30, 6, 6, PAL.DARK);
    }
    if (outfit.jacket && outfit.sequin) {
      // Ice-blue glittering sequin jacket + crisp white inner V-tee
      const vX = isSide ? (dir > 0 ? tx0 + tw - 14 : tx0) : -12;
      pen.rect(vX, ty0 + 4, isSide ? 14 : 24, 96, PAL.WHITE);
      pen.rect(vX + 2, ty0 + 4, 4, 94, PAL.MIST);
      if (!isSide) {
        pen.line(-13, ty0 + 4, -13, ty0 + 100, PAL.MIST, 2);
        pen.line(13, ty0 + 4, 13, ty0 + 100, PAL.MIST, 2);
      }
      for (let sy = ty0 + 12; sy < ty0 + 96; sy += 9) {
        for (let sx = tx0 + 4; sx < tx0 + tw - 4; sx += 11) {
          if (!isSide && sx > -14 && sx < 14) continue;
          if (((sx + sy + frame * 3) % 5) === 0) pen.rect(sx, sy, 2, 2, PAL.WHITE);
          else if (((sx * 3 + sy) % 4) === 0) pen.px(sx, sy, PAL.BLUE_HI);
        }
      }
    }
    if (outfit.coat) {
      // Dark chocolate leather trench with wide sculpted lapels & specular sheen!
      if (!isSide) {
        pen.line(-16, ty0 + 6, 0, ty0 + 34, PAL.LEATH_L, 3);
        pen.line(16, ty0 + 6, 0, ty0 + 34, PAL.LEATH_L, 3);
        for (const by of [38, 58, 78]) {
          pen.ellipse(-11, ty0 + by, 3, 3, PAL.INK, PAL.LEATH_D);
          pen.ellipse(11, ty0 + by, 3, 3, PAL.INK, PAL.LEATH_D);
        }
      }
      pen.line(tx0 + tw - 6, ty0 + 12, tx0 + tw - 6, ty0 + 96, PAL.LEATH_L, 2);
    }
    if (outfit.tie) {
      const tieX = isSide ? (14 * dir) : 0;
      if (!isSide) {
        // Crisp folded shirt collar
        pen.line(-16, ty0 + 4, -3, ty0 + 16, PAL.INK, 2);
        pen.line(16, ty0 + 4, 3, ty0 + 16, PAL.INK, 2);
        if (outfit.collarPin) pen.ellipse(11, ty0 + 11, 3, 3, outfit.collarPin, PAL.INK);
      }
      // Sculpted leather/silk tie with knot & clip
      pen.rect(tieX - 5, ty0 + 10, 10, 10, PAL.INK);
      pen.rect(tieX - 4, ty0 + 11, 8, 8, outfit.tie);
      pen.rect(tieX - 4, ty0 + 19, 8, 56, PAL.INK);
      pen.rect(tieX - 3, ty0 + 20, 6, 54, outfit.tie);
      pen.line(tieX + 1, ty0 + 21, tieX + 1, ty0 + 70, outfit.tieHi || outfit.tie, 2);
      if (outfit.tieStripe) {
        for (let sy = ty0 + 26; sy < ty0 + 68; sy += 11) pen.line(tieX - 3, sy, tieX + 3, sy + 4, outfit.tieStripe, 1);
      }
      if (outfit.tieClip) {
        pen.rect(tieX - 5, ty0 + 46, 10, 3, PAL.MIST);
        pen.px(tieX + 3, ty0 + 47, outfit.tieClip);
      }
    }

    // 2. NECK & COLLARBONE SHADING (Balanced natural proportions — never giraffe-long!)
    pen.rect(hx - 10, hy + 18, 20, 20, PAL.SKIN_L);
    pen.rect(hx - 10, hy + 18, 5, 20, PAL.SKIN_M);
    pen.rect(hx - 10, hy + 18, 20, 6, PAL.SKIN_M);
    pen.rect(hx - 7, hy + 19, 14, 3, PAL.SKIN_D);
    pen.line(hx - 11, hy + 20, hx - 11, hy + 36, PAL.SKIN_D, 2);
    pen.line(hx + 10, hy + 20, hx + 10, hy + 36, PAL.SKIN_D, 2);

    // 3. HEAD & HANDSOME HD LIKENESS (Front or Fuller Aristocratic Side Profile!)
    if (isSide) {
      // Back wolf-cut hair mass (rich, full cranium matching Photo 2 & Photo 5!)
      pen.ellipse(hx - 16 * dir, hy - 8, 24, 27, PAL.RED_M, PAL.RED_D);
      pen.ellipse(hx - 18 * dir, hy - 14, 20, 19, PAL.RED_L);
      pen.line(hx - 28 * dir, hy - 22, hx - 34 * dir, hy - 6, PAL.RED_HI, 2);
      // Flowing feathered wolf-cut nape locks draping over back collar!
      const nX = dir > 0 ? hx - 32 : hx + 10;
      pen.rect(nX, hy + 10, 22, 20, PAL.RED_D);
      pen.rect(nX + (dir > 0 ? 4 : 2), hy + 8, 16, 18, PAL.RED_M);
      pen.line(nX + (dir > 0 ? 3 : 18), hy + 24, nX + (dir > 0 ? -1 : 22), hy + 38, PAL.RED_D, 4);
      pen.line(nX + (dir > 0 ? 10 : 11), hy + 24, nX + (dir > 0 ? 7 : 14), hy + 40, PAL.RED_M, 4);
      pen.line(nX + (dir > 0 ? 17 : 4), hy + 22, nX + (dir > 0 ? 16 : 5), hy + 34, PAL.RED_D, 3);

      // Sculpted handsome side face & soft jawline (Photo 2/3/5 — balanced, NOT protruding!)
      pen.ellipse(hx + 2 * dir, hy - 2, 18, 22, PAL.SKIN_L, PAL.SKIN_D);
      pen.rect(hx + (dir > 0 ? -4 : -13), hy - 12, 17, 24, PAL.SKIN_L);
      pen.rect(hx + (dir > 0 ? 6 : -13), hy - 9, 7, 15, PAL.SKIN_HI);
      // Delicate straight nose bridge & subtle tip
      pen.line(hx + 17 * dir, hy - 12, hx + 21 * dir, hy - 2, PAL.SKIN_HI, 3);
      pen.px(hx + 22 * dir, hy - 1, PAL.SKIN_L);
      pen.line(hx + 18 * dir, hy + 1, hx + 21 * dir, hy + 1, PAL.SKIN_D, 1);
      // Refined cool lips & smooth tapered chin
      pen.line(hx + 16 * dir, hy + 5, hx + 20 * dir, hy + 5, PAL.SKIN_L, 2);
      if (expression === 'singing' || expression === 'fierce') {
        pen.rect(hx + (dir > 0 ? 15 : -20), hy + 7, 5, 4, PAL.RED_D);
        pen.line(hx + 16 * dir, hy + 7, hx + 19 * dir, hy + 7, PAL.WHITE, 1);
        pen.line(hx + 16 * dir, hy + 11, hx + 19 * dir, hy + 11, PAL.LIP, 2);
      } else {
        pen.line(hx + 15 * dir, hy + 8, hx + 20 * dir, hy + 8, PAL.LIP, 2);
      }
      pen.line(hx + 16 * dir, hy + 13, hx + 19 * dir, hy + 16, PAL.SKIN_L, 3);
      pen.line(hx + 4 * dir, hy + 20, hx + 17 * dir, hy + 18, PAL.SKIN_D, 2);

      // Sleek single-eyelid side eye
      const ex = hx + 11 * dir, ey = hy - 6;
      if (expression === 'eyes_closed') {
        pen.line(ex - 4 * dir, ey, ex + 4 * dir, ey, PAL.DARK, 2);
      } else {
        pen.line(ex - 4 * dir, ey - 2, ex + 4 * dir, ey - 1, PAL.INK, 2);
        pen.rect(ex + (dir > 0 ? 0 : -3), ey, 3, 2, PAL.INK);
        pen.px(ex + 2 * dir, ey, PAL.WHITE);
      }
      pen.line(ex - 5 * dir, ey - 6, ex + 4 * dir, ey - 5, PAL.RED_D, 2);

      // Ear + Black IEM + Silver Stud
      const earX = hx - 6 * dir;
      pen.ellipse(earX, hy + 1, 5, 7, PAL.SKIN_M, PAL.SKIN_D);
      pen.ellipse(earX + 1 * dir, hy + 1, 3, 4, PAL.INK);
      pen.px(earX, hy + 6, PAL.WHITE);

      // Fluffy feathered crimson crown & fuller side bangs (Photo 2 & 5!)
      pen.ellipse(hx - 2 * dir, hy - 23, 26, 14, PAL.RED_M, PAL.RED_D);
      pen.ellipse(hx - 1 * dir, hy - 26, 23, 11, PAL.RED_L);
      pen.ellipse(hx + 2 * dir, hy - 31, 15, 5, PAL.RED_HI);
      pen.line(hx + 10 * dir, hy - 25, hx + 22 * dir, hy - 11, PAL.RED_L, 5);
      pen.line(hx + 5 * dir, hy - 23, hx + 16 * dir, hy - 11, PAL.RED_M, 5);
      pen.line(hx - 1 * dir, hy - 19, hx + 3 * dir, hy - 3, PAL.RED_D, 3);

      if (glasses === 'sunglasses') {
        pen.rect(hx + (dir > 0 ? 8 : -22), hy - 11, 14, 7, PAL.INK);
        pen.line(hx + 10 * dir, hy - 9, hx + 19 * dir, hy - 9, PAL.SLATE_L, 1);
        pen.line(hx + 8 * dir, hy - 9, earX, hy - 5, PAL.INK, 2);
      } else if (glasses === 'silver_rim' || glasses === 'black_frame') {
        const gc = glasses === 'black_frame' ? PAL.DARK : PAL.MIST;
        pen.rect(hx + (dir > 0 ? 8 : -21), hy - 12, 13, 1, gc);
        pen.rect(hx + (dir > 0 ? 8 : -21), hy - 2, 13, 1, gc);
        pen.line(hx + 20 * dir, hy - 12, hx + 20 * dir, hy - 2, gc, 1);
        pen.line(hx + 8 * dir, hy - 9, earX, hy - 5, gc, 1);
      }
    } else {
      // FRONT HD PORTRAIT (Balanced handsome oval-V Li Ronghao face!)
      // Back wolf-cut nape hair peeking beside neck
      pen.rect(hx - 24, hy + 8, 8, 16, PAL.RED_D); pen.rect(hx - 22, hy + 18, 5, 10, PAL.RED_M);
      pen.rect(hx + 16, hy + 8, 8, 16, PAL.RED_D); pen.rect(hx + 17, hy + 18, 5, 10, PAL.RED_M);
      // Ears + IEMs + stud
      pen.ellipse(hx - 22, hy + 1, 5, 8, PAL.SKIN_M, PAL.SKIN_D); pen.ellipse(hx - 21, hy + 1, 3, 4, PAL.INK);
      pen.ellipse(hx + 22, hy + 1, 5, 8, PAL.SKIN_M, PAL.SKIN_D); pen.ellipse(hx + 21, hy + 1, 3, 4, PAL.INK);
      pen.px(hx + 22, hy + 8, PAL.WHITE);

      // Sculpted oval-V face silhouette
      pen.ellipse(hx, hy - 2, 20, 24, PAL.SKIN_L, PAL.SKIN_D);
      pen.ellipse(hx, hy + 8, 16, 16, PAL.SKIN_L);
      // Warm luminous forehead/cheek/nose highlights
      pen.ellipse(hx, hy - 12, 13, 6, PAL.SKIN_HI);
      pen.ellipse(hx - 10, hy + 2, 6, 5, PAL.SKIN_HI);
      pen.ellipse(hx + 10, hy + 2, 6, 5, PAL.SKIN_HI);
      pen.line(hx, hy - 8, hx, hy + 4, PAL.SKIN_HI, 3);
      // Soft cheek & jaw shading (smooth warm SKIN_D contour, ZERO boxy black!)
      pen.line(hx - 19, hy + 4, hx - 12, hy + 18, PAL.SKIN_D, 2);
      pen.line(hx + 19, hy + 4, hx + 12, hy + 18, PAL.SKIN_D, 2);
      pen.line(hx - 12, hy + 18, hx, hy + 24, PAL.SKIN_D, 2);
      pen.line(hx + 12, hy + 18, hx, hy + 24, PAL.SKIN_D, 2);
      // Refined nose tip & subtle shadow
      pen.rect(hx - 2, hy + 4, 4, 2, PAL.SKIN_M);
      pen.px(hx - 3, hy + 5, PAL.SKIN_D); pen.px(hx + 2, hy + 5, PAL.SKIN_D);

      // Signature charismatic single-eyelid eyes (ey = hy - 5)
      const ey = hy - 5;
      for (const s of [-1, 1]) {
        const ex = hx + s * 10;
        if (expression === 'eyes_closed') {
          pen.line(ex - 4, ey + 1, ex + 4, ey + 1, PAL.DARK, 2);
        } else if (expression === 'happy') {
          pen.line(ex - 4, ey + 1, ex, ey - 2, PAL.INK, 2);
          pen.line(ex, ey - 2, ex + 4, ey + 1, PAL.INK, 2);
        } else {
          pen.line(ex - 5, ey - 1, ex + 5, ey - 1, PAL.INK, 2);
          pen.rect(ex - 2, ey, 4, 3, PAL.INK);
          pen.px(ex - s, ey, PAL.WHITE); // bright catchlight!
          pen.line(ex - 4, ey + 3, ex + 4, ey + 3, PAL.SKIN_M, 1);
        }
        // Sculpted eyebrow
        const bTilt = expression === 'fierce' ? s * 2 : (expression === 'sad' ? -s * 1 : 0);
        pen.line(ex - 5, ey - 7 - bTilt, ex + 5, ey - 7 + bTilt, PAL.RED_D, 2);
      }

      // Expressive handsome mouth (hy + 11 — sleek & charismatic, never goofy wide!)
      if (expression === 'singing') {
        pen.ellipse(hx, hy + 12, 5, 3, PAL.RED_D, PAL.LIP);
        pen.line(hx - 3, hy + 10, hx + 3, hy + 10, PAL.WHITE, 1);
      } else if (expression === 'fierce') {
        // Cool resolute tight-lipped rock smirk / half-parted vocal
        pen.line(hx - 6, hy + 11, hx + 6, hy + 11, PAL.LIP, 2);
        pen.line(hx - 3, hy + 12, hx + 4, hy + 12, PAL.RED_D, 1);
        pen.px(hx + 6, hy + 10, PAL.LIP);
      } else if (expression === 'happy') {
        pen.line(hx - 6, hy + 11, hx - 2, hy + 13, PAL.LIP, 2);
        pen.line(hx - 2, hy + 13, hx + 2, hy + 13, PAL.LIP, 2);
        pen.line(hx + 2, hy + 13, hx + 6, hy + 11, PAL.LIP, 2);
      } else if (expression === 'sad') {
        pen.line(hx - 5, hy + 13, hx, hy + 11, PAL.LIP, 2);
        pen.line(hx, hy + 11, hx + 5, hy + 13, PAL.LIP, 2);
      } else {
        pen.line(hx - 5, hy + 12, hx + 5, hy + 12, PAL.LIP, 2);
        pen.line(hx - 3, hy + 13, hx + 3, hy + 13, PAL.SKIN_M, 1);
      }

      // Fluffy layered crimson wolf-cut crown & feathered bangs
      pen.ellipse(hx, hy - 25, 26, 15, PAL.RED_M, PAL.RED_D);
      pen.ellipse(hx, hy - 28, 22, 11, PAL.RED_L);
      pen.ellipse(hx - 4, hy - 33, 14, 5, PAL.RED_HI);
      pen.ellipse(hx + 8, hy - 31, 10, 4, PAL.RED_HI);
      // Side framing hair locks
      pen.rect(hx - 26, hy - 22, 8, 20, PAL.RED_M); pen.line(hx - 22, hy - 6, hx - 20, hy + 2, PAL.RED_D, 3);
      pen.rect(hx + 18, hy - 22, 8, 20, PAL.RED_M); pen.line(hx + 22, hy - 6, hx + 20, hy + 2, PAL.RED_D, 3);
      // Feathered individual bang strands over forehead!
      const bangs = [[-16, 12], [-9, 14], [-2, 13], [6, 15], [13, 11]];
      bangs.forEach(([bx, bl]) => {
        pen.line(hx + bx, hy - 24, hx + bx + (bx < 0 ? -2 : 2), hy - 24 + bl, PAL.RED_L, 4);
        pen.line(hx + bx + (bx < 0 ? -1 : 1), hy - 14, hx + bx + (bx < 0 ? -2 : 2), hy - 24 + bl + 2, PAL.RED_M, 2);
      });

      // Red Blindfold (Photo 7) or Sleek Glasses
      if (prop === 'blindfold_red' || action === 'blindfold_stand' || action === 'remove_blindfold') {
        pen.rect(hx - 23, hy - 11, 46, 11, PAL.TORTOISE);
        pen.line(hx - 23, hy - 11, hx + 23, hy - 11, PAL.RED_D, 2);
        pen.line(hx - 21, hy - 7, hx + 18, hy - 7, PAL.RED_M, 2);
        pen.line(hx - 23, hy, hx + 23, hy, PAL.RED_D, 2);
        // Fluttering tails on right
        pen.line(hx + 23, hy - 7, hx + 46, hy + 2 + (frame % 2) * 2, PAL.TORTOISE, 5);
        pen.line(hx + 23, hy - 4, hx + 40, hy + 12, PAL.RED_M, 3);
        if (action === 'remove_blindfold') {
          // Two sculpted multi-finger hands gripping left & right edges of red blindfold!
          drawSculptedHand(pen, hx - 25, hy - 5, 'pinch_left', outfit);
          drawSculptedHand(pen, hx + 25, hy - 5, 'pinch_right', outfit);
        }
      } else if (glasses === 'sunglasses') {
        pen.rect(hx - 19, hy - 10, 16, 7, PAL.INK);
        pen.rect(hx + 3, hy - 10, 16, 7, PAL.INK);
        pen.rect(hx - 3, hy - 9, 6, 2, PAL.INK);
        pen.line(hx - 17, hy - 8, hx - 7, hy - 8, PAL.SLATE_L, 1);
        pen.line(hx + 5, hy - 8, hx + 15, hy - 8, PAL.SLATE_L, 1);
      } else if (glasses === 'silver_rim' || glasses === 'black_frame') {
        const gc = glasses === 'black_frame' ? PAL.DARK : PAL.MIST;
        for (const gx of [-18, 3]) {
          pen.rect(hx + gx, hy - 11, 15, 1, gc);
          pen.rect(hx + gx, hy + 1, 15, 1, gc);
          pen.rect(hx + gx, hy - 11, 1, 13, gc);
          pen.rect(hx + gx + 14, hy - 11, 1, 13, gc);
        }
        pen.rect(hx - 3, hy - 7, 6, 1, gc);
      }
    }

    // 4. HIGH-DETAIL FOREGROUND PROPS (Seamless tapered arms + graceful curved multi-finger hands!)
    const strumY  = (frame % 2 === 0) ? 3 : -3;
    const cuUpperBare = !!outfit.sleeveless;
    const cuForeBare  = !!(outfit.sleeveless || outfit.rolledSleeves);
    const cuArmSegs = [
      { fill: cuUpperBare ? PAL.SKIN_L : outfit.shirtMain, shade: cuUpperBare ? PAL.SKIN_M : outfit.shirtShade, outline: cuUpperBare ? PAL.SKIN_D : PAL.DARK },
      { fill: cuForeBare  ? PAL.SKIN_L : outfit.shirtMain, shade: cuForeBare  ? PAL.SKIN_M : outfit.shirtShade, outline: cuForeBare  ? PAL.SKIN_D : PAL.DARK }
    ];

    if (action === 'ending_king_pose') {
      // ENDING POSE 1: Right-char arm (-x) raised pointing cleanly skyward; left-char arm (+x) cradling bear_buddy!
      pen.chainLimb([[-36, ty0 + 18], [-48, ty0 - 16], [-44, ty0 - 52]], [6.5, 5.5, 4.5], cuArmSegs);
      drawSculptedHand(pen, -44, ty0 - 56, 'point_sky', outfit);
      pen.chainLimb([[36, ty0 + 20], [44, ty0 + 52], [24, ty0 + 48]], [6.5, 5.5, 4.5], cuArmSegs);
      drawBearPlush(pen, 22, ty0 + 30);
      drawSculptedHand(pen, 24, ty0 + 48, 'mic_grip', outfit);
    } else if (action === 'ending_dawn_pose') {
      // ENDING POSE 2: Acoustic guitar strap diagonally across chest, relaxed DOWNWARD natural arms & hands!
      pen.line(-22, ty0 + 6, 26, ty0 + 96, PAL.LEATH_D, 7);
      pen.line(-22, ty0 + 6, 26, ty0 + 96, PAL.OCHRE, 3);
      pen.chainLimb([[-38, ty0 + 18], [-44, ty0 + 54], [-43, ty0 + 76]], [6.5, 5.5, 4.5], cuArmSegs);
      pen.chainLimb([[38, ty0 + 18], [44, ty0 + 54], [43, ty0 + 76]], [6.5, 5.5, 4.5], cuArmSegs);
      drawSculptedHand(pen, -43, ty0 + 78, 'relax_down_cu', outfit);
      drawSculptedHand(pen, 43, ty0 + 78, 'relax_down_cu', outfit);
    } else if (prop.startsWith('guitar_') && prop !== 'guitar_back') {
      const G = {
        guitar_tele_western: { body: PAL.WHITE, trim: PAL.DARK, guard: PAL.INK, neck: PAL.GOLD, head: PAL.GOLD },
        guitar_white_prs:    { body: PAL.WHITE, trim: PAL.MIST, guard: PAL.WHITE, neck: PAL.LEATH_D, head: PAL.WHITE },
        guitar_pink_strat:   { body: PAL.PINK,  trim: PAL.SKIN_HI, guard: PAL.TORTOISE, neck: PAL.LEATH_M, head: PAL.GOLD },
        guitar_black_strat:  { body: PAL.DARK,  trim: PAL.SLATE_D, guard: PAL.INK, neck: PAL.LEATH_D, head: PAL.DARK },
        guitar_acoustic:     { body: PAL.OCHRE, trim: PAL.GOLD, guard: PAL.LEATH_D, neck: PAL.LEATH_D, head: PAL.LEATH_M }
      }[prop] || { body: PAL.WHITE, trim: PAL.MIST, guard: PAL.DARK, neck: PAL.GOLD, head: PAL.GOLD };

      // Guitar strap over shoulder
      pen.line(20, ty0 + 4, 12, ty0 + 58, PAL.INK, 6);
      pen.line(20, ty0 + 4, 12, ty0 + 58, prop === 'guitar_white_prs' ? PAL.WHITE : PAL.DARK, 3);

      // Right-handed front geometry: curved body viewer-left(-18), neck extending upper-right(+66)
      const bx = -18, by = ty0 + 58;
      const nxEnd = bx + 88, nyEnd = by - 34;

      // Neck, frets & headstock
      pen.line(bx + 14, by - 6, nxEnd, nyEnd, PAL.INK, 11);
      pen.line(bx + 14, by - 6, nxEnd, nyEnd, G.neck, 7);
      for (let fIdx = 0; fIdx < 5; fIdx++) {
        const fx0 = bx + 22 + fIdx * 13, fy0 = by - 9 - fIdx * 5;
        pen.line(fx0, fy0 - 3, fx0 + 2, fy0 + 4, PAL.GOLD_HI, 1);
      }
      // Curved cutaway body
      pen.ellipse(bx - 6, by + 4, 25, 18, G.body, PAL.INK);
      pen.ellipse(bx + 10, by - 3, 17, 13, G.body, PAL.INK);
      pen.ellipse(bx + 2, by + 1, 16, 11, G.guard);
      pen.rect(bx - 12, by - 2, 6, 10, PAL.GOLD);
      pen.rect(bx + 2, by - 4, 5, 10, PAL.MIST);
      pen.rect(bx + 10, by - 6, 5, 10, PAL.MIST);
      if (prop === 'guitar_tele_western') {
        pen.line(bx - 22, by - 2, bx - 14, by + 10, PAL.INK, 2);
        pen.line(bx - 16, by + 12, bx - 4, by + 14, PAL.INK, 2);
      }
      for (let s = -2; s <= 2; s += 2) pen.line(bx - 10, by + s, nxEnd, nyEnd + s, PAL.WHITE, 1);

      // Strumming arm & tapered graceful pick hand OVER strings!
      const hX = bx + 2, hY = by + strumY;
      pen.chainLimb([[-36, ty0 + 18], [-46, ty0 + 52], [hX - 6, hY]], [6.5, 5.5, 4.4], cuArmSegs);
      drawSculptedHand(pen, hX, hY, 'strum_pick', outfit);

      // Fretting arm & tapered 4-finger chord hand curling cleanly over fretboard!
      const fx = bx + 54, fy = by - 20;
      pen.chainLimb([[36, ty0 + 18], [46, ty0 + 52], [fx, fy + 8]], [6.5, 5.5, 4.4], cuArmSegs);
      drawSculptedHand(pen, fx, fy, 'fret_chord', outfit);
    } else if (prop === 'mic_silver' || prop === 'mic_black') {
      const mCol = prop === 'mic_silver' ? PAL.MIST : PAL.DARK;
      const mHi  = prop === 'mic_silver' ? PAL.WHITE : PAL.SLATE_L;
      const mx = -24, my = hy + 34;

      pen.chainLimb([[-36, ty0 + 20], [-44, ty0 + 56], [mx - 5, my + 8]], [6.5, 5.5, 4.4], cuArmSegs);

      // Mic shaft cleanly exiting below pinky heel
      pen.line(mx - 4, my + 18, mx + 7, my - 10, PAL.INK, 8);
      pen.line(mx - 4, my + 18, mx + 7, my - 10, mCol, 5);
      pen.line(mx - 2, my + 16, mx + 8, my - 10, mHi, 2);
      pen.ellipse(mx + 9, my - 14, 7, 7, mHi, PAL.INK);
      pen.line(mx + 4, my - 14, mx + 14, my - 14, PAL.SLATE_M, 1);

      // Tapered 4-finger + thumb mic grip
      drawSculptedHand(pen, mx, my + 4, 'mic_grip', outfit);

      if (action === 'wave' || action === 'point_sky') {
        pen.chainLimb([[36, ty0 + 18], [48, ty0 - 8], [46, ty0 - 44]], [6.5, 5.5, 4.4], cuArmSegs);
        drawSculptedHand(pen, 46, ty0 - 48, action === 'point_sky' ? 'point_sky' : 'wave_open', outfit);
      }
    } else if (action === 'point_sky') {
      pen.chainLimb([[-36, ty0 + 18], [-46, ty0 - 14], [-44, ty0 - 48]], [6.5, 5.5, 4.4], cuArmSegs);
      drawSculptedHand(pen, -44, ty0 - 52, 'point_sky', outfit);
    }

    if (rim) {
      pen.line(hx + 21, hy - 26, hx + 25, hy - 10, rim, 2);
    }
  }

  // ==========================================================================
  // CLOSE-UP SCULPTED PIXEL HAND v2 (GRACEFUL TAPERED KNUCKLES, ZERO SQUARE BLOCKS!)
  // Used ONLY for drawCloseUp (large ~44px head scale)
  // ==========================================================================
  function drawSculptedHand(pen, x, y, pose, outfit) {
    const gl = outfit && outfit.gloves;
    const base = gl ? PAL.DARK : PAL.SKIN_L;
    const hi   = gl ? PAL.SLATE_M : PAL.SKIN_HI;
    const mid  = gl ? PAL.DARK : PAL.SKIN_M;
    const line = gl ? PAL.INK : PAL.SKIN_D;
    const tip  = PAL.SKIN_L;

    if (pose === 'relax_down_cu') {
      // Natural downward-hanging relaxed close-up hand (wrist at top, slender tapered fingers downward!)
      pen.poly([[x - 4, y - 2], [x + 4, y - 2], [x + 5, y + 5], [x + 3, y + 9], [x - 3, y + 9], [x - 5, y + 4]], base, line);
      pen.poly([[x - 2, y - 1], [x + 2, y - 1], [x + 3, y + 4], [x - 2, y + 4]], hi);
      pen.line(x - 1, y + 5, x - 1, y + 8, line);
      pen.line(x + 2, y + 5, x + 2, y + 8, line);
      return;
    }

    if (pose === 'strum_pick') {
      // Graceful arched dorsal hand + opposing thumb/index pinching ruby pick + slender tapered lower fingers!
      pen.poly([[x - 7, y - 2], [x - 1, y - 5], [x + 4, y - 3], [x + 3, y + 4], [x - 4, y + 5], [x - 7, y + 2]], base, line);
      pen.poly([[x - 5, y - 2], [x, y - 4], [x + 2, y - 1], [x - 4, y + 1]], hi);
      // Angled ruby pick touching strings cleanly
      pen.poly([[x + 4, y - 3], [x + 9, y - 1], [x + 4, y + 2]], PAL.RED_L);
      pen.px(x + 8, y - 1, PAL.RED_HI);
      // Curved thumb over pick
      pen.poly([[x - 2, y - 5], [x + 5, y - 5], [x + 6, y - 3], [x - 1, y - 2]], hi, line);
      // 3 slender tapered cascading fingers (beveled tips!)
      pen.poly([[x + 2, y - 1], [x + 8, y], [x + 7, y + 2], [x + 1, y + 1]], tip); pen.line(x + 1, y + 2, x + 6, y + 2, line);
      pen.poly([[x + 1, y + 2], [x + 6, y + 3], [x + 5, y + 5], [x, y + 4]], tip); pen.line(x, y + 5, x + 4, y + 5, line);
      pen.poly([[x - 1, y + 4], [x + 4, y + 5], [x + 3, y + 7], [x - 2, y + 6]], mid);
      return;
    }

    if (pose === 'fret_chord') {
      // Slender palm below neck + 4 delicately tapered curved fingertips pressing strings!
      pen.poly([[x - 5, y + 1], [x + 6, y + 1], [x + 5, y + 6], [x - 4, y + 6]], mid, line);
      const fx = [-4, -1, 2, 5];
      fx.forEach((dx, i) => {
        const fh = (i === 1 || i === 2) ? 6 : 5;
        pen.line(x + dx, y - fh + 2, x + dx, y + 2, tip, 2);
        pen.px(x + dx, y - fh + 1, hi); // rounded slender fingertip!
        pen.line(x + dx + 1, y - fh + 3, x + dx + 1, y + 2, line);
      });
      return;
    }

    if (pose === 'mic_grip') {
      // Opposing tapered thumb + 4 slim curved fingers wrapping smoothly over mic shaft!
      pen.poly([[x - 6, y - 4], [x - 2, y - 6], [x, y - 3], [x - 4, y - 1]], hi, line);
      const rows = [
        { dy: -5, w: 8, c: hi },
        { dy: -2, w: 9, c: tip },
        { dy: 1,  w: 8, c: tip },
        { dy: 4,  w: 6, c: mid }
      ];
      rows.forEach(r => {
        pen.rect(x - 1, y + r.dy, r.w - 1, 2, r.c);
        pen.px(x - 1 + r.w - 1, y + r.dy + 1, r.c); // tapered tip!
        pen.line(x - 1, y + r.dy + 2, x - 2 + r.w, y + r.dy + 2, line);
      });
      return;
    }

    if (pose === 'pinch_left' || pose === 'pinch_right') {
      // Refined slim hand pinching red silk blindfold ribbon (zero boxy slab!)
      const s = pose === 'pinch_left' ? -1 : 1;
      pen.poly([[x - 3, y - 5], [x + 3, y - 5], [x + 4, y + 3], [x + 2, y + 6], [x - 2, y + 6], [x - 4, y + 3]], base, line);
      pen.rect(x - 2, y - 3, 4, 4, hi);
      for (const fy of [-3, 0, 3]) {
        pen.line(x + (s > 0 ? -4 : 1), y + fy, x + (s > 0 ? -1 : 4), y + fy, tip, 2);
        pen.line(x + (s > 0 ? -4 : 1), y + fy + 2, x + (s > 0 ? -1 : 4), y + fy + 2, line);
      }
      return;
    }

    if (pose === 'point_sky') {
      // Slender tapered index finger pointing cleanly up + curved tucked fist below!
      pen.poly([[x - 1, y - 11], [x + 1, y - 11], [x + 2, y - 1], [x - 1, y - 1]], hi);
      pen.px(x, y - 12, tip);
      pen.line(x - 2, y - 10, x - 2, y - 1, line);
      pen.line(x + 2, y - 10, x + 2, y - 1, line);
      pen.poly([[x - 4, y - 1], [x + 4, y - 1], [x + 5, y + 4], [x + 2, y + 6], [x - 3, y + 6], [x - 5, y + 3]], base, line);
      pen.line(x + 1, y + 1, x + 4, y + 1, line);
      pen.line(x + 1, y + 3, x + 4, y + 3, line);
      pen.poly([[x - 5, y], [x - 2, y], [x - 2, y + 4], [x - 4, y + 4]], hi);
      return;
    }

    // Refined open waving hand (graceful tapered 5 fingers, pointing up ONLY when waving!)
    pen.poly([[x - 4, y - 1], [x + 4, y - 1], [x + 4, y + 4], [x + 2, y + 6], [x - 3, y + 6], [x - 4, y + 3]], base, line);
    pen.rect(x - 2, y, 4, 3, hi);
    pen.line(x - 5, y + 1, x - 6, y - 1, tip, 2); // thumb
    pen.line(x - 3, y - 1, x - 4, y - 6, tip, 2); // index
    pen.line(x - 1, y - 1, x - 1, y - 7, hi,  2); // middle
    pen.line(x + 2, y - 1, x + 2, y - 6, tip, 2); // ring
    pen.line(x + 4, y,     x + 5, y - 4, mid, 1); // pinky
  }

  // ==========================================================================
  // COMPACT REALISTIC MEDIUM-SCALE PIXEL HAND (~5×6px, SOFT CONTOUR, EXACT ORIENTATION!)
  // Built specifically for drawHeroMedium (~18px head width -> proportional 5px hand!)
  // ZERO oversized slabs, ZERO upside-down fingers, ZERO harsh black circles!
  // ==========================================================================
  function drawMediumHand(pen, x, y, pose, outfit, dir = 1) {
    const gl = outfit && outfit.gloves;
    const base = gl ? PAL.DARK : PAL.SKIN_L;
    const hi   = gl ? PAL.SLATE_M : PAL.SKIN_HI;
    const mid  = gl ? PAL.DARK : PAL.SKIN_M;
    const line = gl ? PAL.INK : PAL.SKIN_D;
    const tip  = PAL.SKIN_L;

    if (pose === 'relax_down') {
      // Natural downward hanging slightly curled hand (4×5px — wrist at top, tapered tip below!)
      pen.rect(x - 2, y, 4, 4, base);
      pen.rect(x - 1, y, 2, 2, hi);
      pen.rect(x - 1, y + 4, 3, 1, mid); // tapered curled fingertips below
      pen.px(x - 2, y + 2, mid);
      pen.line(x - 2, y + 4, x + 1, y + 4, line);
      pen.px(x + 2, y + 1, line);
      return;
    }

    if (pose === 'swing_fwd' || pose === 'swing_back') {
      // Natural swinging 3/4 walking hand following forearm tilt (4×5px)
      const s = dir >= 0 ? 1 : -1;
      pen.rect(x - 2, y, 4, 4, base);
      pen.px(x + (s > 0 ? 0 : -1), y, hi);
      pen.px(x + (s > 0 ? 2 : -2), y + 1, tip); // subtle forward thumb
      pen.rect(x - 1, y + 4, 3, 1, mid);
      pen.line(x - 1, y + 4, x + 1, y + 4, line);
      return;
    }

    if (pose === 'mic_grip_med' || pose === 'grip_rope') {
      // Compact 5×5px curled grip neatly holding mic shaft or swing rope!
      pen.rect(x - 2, y - 2, 5, 5, base);
      pen.rect(x - 1, y - 2, 3, 2, hi);
      pen.line(x - 2, y, x + 2, y, line); // clean finger crease
      pen.line(x - 2, y + 2, x + 1, y + 2, line);
      return;
    }

    if (pose === 'strum_med') {
      // Compact 5×5px strumming hand pinching 2px ruby pick onto strings!
      pen.rect(x - 3, y - 2, 5, 5, base);
      pen.rect(x - 2, y - 2, 3, 2, hi);
      pen.px(x + 2, y - 1, PAL.RED_L); pen.px(x + 3, y, PAL.RED_HI); // ruby pick!
      pen.line(x - 2, y + 3, x + 1, y + 3, line);
      return;
    }

    if (pose === 'fret_med') {
      // Compact 5×4px underside palm with delicate curled fingertips pressing fretboard!
      pen.rect(x - 2, y, 5, 3, mid);
      pen.px(x - 2, y - 1, tip); pen.px(x, y - 2, hi); pen.px(x + 2, y - 1, tip);
      pen.line(x - 2, y + 3, x + 2, y + 3, line);
      return;
    }

    if (pose === 'point_sky_med') {
      // Crisp 4×7px pointing hand: slender index straight up + tucked 4×4px fist below!
      pen.line(x, y - 5, x, y - 1, hi, 1); pen.px(x, y - 6, tip);
      pen.rect(x - 2, y - 1, 5, 4, base);
      pen.px(x - 1, y, hi);
      pen.line(x - 2, y + 3, x + 2, y + 3, line);
      return;
    }

    if (pose === 'reach_right' || pose === 'reach_left') {
      // Graceful horizontal open hand reaching out (catching rain / patting horse / touching glass!)
      const s = pose === 'reach_right' ? 1 : -1;
      pen.rect(x - 2, y - 2, 5, 4, base);
      pen.rect(x - 1, y - 2, 3, 2, hi);
      pen.line(x + s * 2, y - 1, x + s * 4, y - 1, tip, 1); // outstretched fingers
      pen.line(x + s * 2, y + 1, x + s * 3, y + 1, mid, 1);
      pen.line(x - 2, y + 2, x + 2, y + 2, line);
      return;
    }

    // Default compact raised wave (5×6px, upward ONLY when waving!)
    pen.rect(x - 2, y - 1, 5, 4, base);
    pen.px(x - 1, y, hi);
    pen.line(x - 2, y - 2, x - 2, y - 4, tip);
    pen.line(x,     y - 2, x,     y - 5, hi);
    pen.line(x + 2, y - 2, x + 2, y - 4, tip);
    pen.line(x - 2, y + 3, x + 2, y + 3, line);
  }

  // ==========================================================================
  // 1.5× NATIVE FULL-BODY HERO (~104px TALL ON 480×270!) — v5 OVERHAUL!
  // Features:
  //   1) Seamless chainLimb legs & slender arms (ZERO black puppet knee/elbow rings!)
  //   2) Realistic 5×6px proportional drawMediumHand (ZERO upside-down giant blobs!)
  //   3) Authentic 8-frame 3/4 Front-Angled Walk (`walk_3q_right` / `walk_3q_left`)
  //      keeping handsome 3/4 front face (BOTH eyes visible, ZERO ugly pure side profile!)
  //   4) True Frontal Depth Walk (`walk_toward` / `walk_front`) with ZERO crab-sliding!
  //   5) Upgraded sculpted V-jawline face, airy layered crimson hair, soft contact shadow!
  // ==========================================================================
  function drawHeroMedium(ctx, opts) {
    const {
      x = 240, y = 224,
      outfit: outfitKey = 'white_shirt_red',
      expression = 'calm',
      action = 'idle',
      prop = 'auto',
      lighting = 'neutral',
      hideGlasses = false,
      frame = 0
    } = opts || {};

    const outfit = OUTFITS[outfitKey] || OUTFITS.white_shirt_red;
    const pen = createPixelPen(ctx, x, y, 1, lighting);
    const rim = pen.rimColor();
    const glasses = hideGlasses ? 'none' : outfit.glasses;
    const f = Math.floor(frame || 0);

    // Determine orientation mode: 3/4 walk right/left, frontal depth walk, or standing front
    const is3QRight = (action === 'walk_3q_right' || action === 'walk_right');
    const is3QLeft  = (action === 'walk_3q_left'  || action === 'walk_left');
    const is3Q      = is3QRight || is3QLeft;
    const d         = is3QLeft ? -1 : 1; // +1 facing front-right, -1 facing front-left
    const isDepthWalk = (action === 'walk_toward' || action === 'walk_front' || action === 'walk');

    // Resolve prop
    let activeProp = prop;
    if (prop === 'auto') {
      if (action.includes('guitar')) activeProp = outfit.defaultProp.startsWith('guitar_') ? outfit.defaultProp : 'guitar_white_prs';
      else if (action.includes('mic')) activeProp = outfit.defaultProp.startsWith('mic_') ? outfit.defaultProp : 'mic_silver';
      else if (action === 'hold_bear' || action === 'ending_king_pose') activeProp = 'bear_plush';
      else activeProp = 'none';
    }

    const sitting   = (action === 'sit_chair' || action === 'sit_swing');
    const kneeling  = (action === 'kneel_solo');
    const crouching = (action === 'land');
    const jumping   = (action === 'jump_peak');

    // Natural vertical walk bob (real human arc: lowest on down-frame, highest on passing/high!)
    const walkBob = is3Q ? [1, 2, 0, -1, 1, 2, 0, -1][f % 8]
                  : (isDepthWalk ? [0, 1, 0, -1, 0, 1, 0, -1][f % 8] : 0);
    const hipY = (sitting ? -28 : (kneeling ? -22 : (crouching ? -30 : (jumping ? -46 : -38)))) + walkBob;
    const ty0 = hipY - 30;
    const hy = ty0 - 16;

    // Soft harmonized outlines (NO harsh thick jet-black boxes around light garments/skin!)
    const upperBare = !!outfit.sleeveless;
    const foreBare  = !!(outfit.sleeveless || outfit.rolledSleeves);
    const shirtOut  = (outfit.shirtMain === PAL.WHITE || outfit.shirtMain === PAL.SAGE || outfit.shirtMain === PAL.BLUE_L) ? PAL.SLATE_D : PAL.DARK;
    const pantsOut  = (outfit.pantsMain === PAL.WHITE) ? PAL.SLATE_M : PAL.INK;
    const legSegMain = [{ fill: outfit.pantsMain, shade: outfit.pantsShade, outline: pantsOut }];
    const legSegFar  = [{ fill: outfit.pantsShade, shade: PAL.INK, outline: pantsOut }];
    const armSegNear = [
      { fill: upperBare ? PAL.SKIN_L : outfit.shirtMain, shade: upperBare ? PAL.SKIN_M : outfit.shirtShade, outline: upperBare ? PAL.SKIN_D : shirtOut },
      { fill: foreBare  ? PAL.SKIN_L : outfit.shirtMain, shade: foreBare  ? PAL.SKIN_M : outfit.shirtShade, outline: foreBare  ? PAL.SKIN_D : shirtOut }
    ];
    const armSegFar  = [
      { fill: upperBare ? PAL.SKIN_M : outfit.shirtShade, shade: upperBare ? PAL.SKIN_D : PAL.DARK, outline: upperBare ? PAL.SKIN_D : shirtOut },
      { fill: foreBare  ? PAL.SKIN_M : outfit.shirtShade, shade: foreBare  ? PAL.SKIN_D : PAL.DARK, outline: foreBare  ? PAL.SKIN_D : shirtOut }
    ];

    // 0. NATURAL ELLIPTICAL GROUND CONTACT SHADOW (NO sticking-out flat black bar!)
    if (!sitting && !jumping) {
      const shRx = is3Q ? 13 : 12;
      pen.ellipse(0, -1, shRx, 2, PAL.DARK);
      pen.ellipse(0, -1, shRx - 4, 1, PAL.INK);
    }

    // ========================================================================
    // BRANCH A: HANDSOME 3/4 FRONT-ANGLED WALK (`walk_3q_right` / `walk_3q_left`)
    // Natural forward stride, bent passing knee, rear push-off heel, counter-swing arms,
    // AND handsome 3/4 front face (BOTH eyes clearly visible — ZERO ugly side profile!)
    // ========================================================================
    if (is3Q) {
      const step = f % 8;
      // Authentic 8-frame human gait table (coords relative to ground origin, scaled by d = ±1)
      const nearLegTable = [
        [[-2, hipY], [-6, -20], [-11, -3]],  // 0: rear push-off
        [[-2, hipY], [-7, -20], [-12, -5]],  // 1: rear heel lift
        [[-1, hipY], [ 4, -20], [ -2, -6]],  // 2: passing bent knee!
        [[ 0, hipY], [ 9, -20], [  7, -4]],  // 3: forward reach
        [[ 1, hipY], [ 7, -19], [ 11, -2]],  // 4: front heel strike!
        [[ 1, hipY], [ 5, -18], [  6, -2]],  // 5: front weight-bear
        [[ 0, hipY], [ 1, -19], [  0, -2]],  // 6: mid-stance support
        [[-1, hipY], [-3, -19], [ -6, -2]]   // 7: begin push-off
      ];
      const farLegTable = nearLegTable.slice(4).concat(nearLegTable.slice(0, 4));
      const nl = nearLegTable[step].map(([px0, py0]) => [px0 * d, py0]);
      const fl = farLegTable[step].map(([px0, py0]) => [px0 * d, py0]);
      // Opposite arm-leg counter-swing! (When near leg is back at step 0, near arm swings forward +d!)
      const nearArmSwing = [ 7,  9,  4, -3, -7, -9, -4,  3][step];
      const farArmSwing  = -nearArmSwing;

      // 1. Back-strapped guitar neatly tucked behind trailing shoulder (-d)
      if (activeProp === 'guitar_back') {
        pen.line(-7 * d, ty0 + 4, -17 * d, ty0 - 20, PAL.INK, 5);
        pen.line(-7 * d, ty0 + 4, -17 * d, ty0 - 20, PAL.GOLD, 3);
        pen.rect(-19 * d - (d > 0 ? 3 : 0), ty0 - 24, 5, 5, PAL.LEATH_D);
        pen.ellipse(-9 * d, ty0 + 21, 7, 10, PAL.OCHRE, PAL.INK);
      }

      // 2. FAR ARM (behind torso at true far shoulder, subtly shaded for 3D depth)
      const fSh = [11 * d, ty0 + 5];
      const fElb = [Math.round((12 + farArmSwing * 0.45) * d), ty0 + 18];
      const fWri = [Math.round((12 + farArmSwing * 0.85) * d), ty0 + 29 - Math.abs(Math.round(farArmSwing * 0.18))];
      pen.chainLimb([fSh, fElb, fWri], [2.3, 1.9, 1.6], armSegFar);
      drawMediumHand(pen, fWri[0], fWri[1] + 1, farArmSwing >= 0 ? 'swing_fwd' : 'swing_back', outfit, d);

      // 3. FAR LEG & FORWARD-POINTING BOOT (seamless chainLimb — zero black knee ring!)
      const lw = outfit.widePants ? 4.2 : 3.4;
      pen.chainLimb(fl, [lw, lw * 0.9, lw * 0.78], legSegFar);
      const fb = fl[2];
      pen.rect(fb[0] - (d > 0 ? 4 : 6), fb[1] - 1, 10, 4, PAL.INK);
      pen.rect(fb[0] - (d > 0 ? 3 : 5), fb[1], 8, 2, outfit.shoes);
      if (outfit.sneakerWhite) pen.line(fb[0] - 3, fb[1] + 2, fb[0] + 4, fb[1] + 2, PAL.WHITE);

      // 4. NEAR LEG & FORWARD-POINTING BOOT
      pen.chainLimb(nl, [lw, lw * 0.9, lw * 0.78], legSegMain);
      const nb = nl[2];
      pen.rect(nb[0] - (d > 0 ? 4 : 6), nb[1] - 1, 10, 4, PAL.INK);
      pen.rect(nb[0] - (d > 0 ? 3 : 5), nb[1], 8, 2, outfit.shoes);
      if (outfit.sneakerWhite) pen.line(nb[0] - 3, nb[1] + 2, nb[0] + 4, nb[1] + 2, PAL.WHITE);
      if (outfit.camo) pen.rect(nl[1][0] - 1, nl[1][1] - 3, 3, 4, PAL.GREEN_D);

      // 5. SLIGHTLY TURNED 3/4 TORSO (24px wide, collar & tie shifted naturally +2*d!)
      const tw = 24, tx0 = -12;
      pen.rect(tx0 - 1, ty0, tw + 2, 30, shirtOut);
      pen.rect(tx0, ty0, tw, 29, outfit.shirtMain);
      // Trailing side shadow, leading side highlight
      pen.rect(d > 0 ? tx0 : (tx0 + tw - 6), ty0, 6, 29, outfit.shirtShade);
      pen.rect(d > 0 ? (tx0 + tw - 5) : (tx0 + 1), ty0 + 1, 4, 27, outfit.shirtHi);
      const cxT = 2 * d;
      if (outfit.striped) {
        for (let sx = tx0 + 3; sx < tx0 + tw; sx += 4) pen.line(sx, ty0, sx, ty0 + 28, PAL.BLUE_HI);
        pen.rect(tx0 + (d > 0 ? 14 : 4), ty0 + 10, 5, 6, PAL.BLUE_M);
      }
      if (outfit.coat) {
        pen.rect(tx0 - 2, ty0 + 25, tw + 4, 15, PAL.INK);
        pen.rect(tx0 - 1, ty0 + 25, tw + 2, 14, PAL.LEATH_M);
        pen.rect(d > 0 ? (tx0 - 1) : (tx0 + tw - 4), ty0 + 25, 5, 14, PAL.LEATH_D);
        pen.line(cxT - 5, ty0, cxT, ty0 + 9, PAL.LEATH_L, 2);
        pen.line(cxT + 5, ty0, cxT, ty0 + 9, PAL.LEATH_L, 2);
      }
      if (outfit.jacket && outfit.sequin) {
        pen.rect(cxT - 4, ty0, 8, 27, PAL.WHITE);
        for (const [dx, dy] of [[-8,5],[-7,14],[7,6],[8,16]]) pen.px(dx, ty0 + dy, PAL.WHITE);
      }
      if (outfit.denimCollar) {
        pen.rect(-8, ty0 - 1, 17, 5, PAL.DARK); pen.rect(-7, ty0, 15, 4, outfit.denimCollar);
        pen.rect(cxT - 7, ty0 + 9, 5, 3, PAL.WHITE); pen.rect(cxT + 3, ty0 + 9, 5, 3, PAL.RED_HI);
      }
      if (activeProp === 'guitar_back') {
        pen.line(-9 * d, ty0 + 1, 9 * d, ty0 + 26, PAL.LEATH_M, 2); // subtle guitar strap cleanly beneath tie!
      }
      if (outfit.tie) {
        pen.line(cxT - 5, ty0, cxT - 1, ty0 + 5, shirtOut);
        pen.line(cxT + 5, ty0, cxT + 1, ty0 + 5, shirtOut);
        if (outfit.collarPin) pen.px(cxT + 4 * d, ty0 + 2, outfit.collarPin);
        pen.rect(cxT - 2, ty0 + 2, 5, 20, PAL.DARK);
        pen.rect(cxT - 1, ty0 + 3, 3, 18, outfit.tie);
        if (outfit.tieClip) pen.line(cxT - 2, ty0 + 12, cxT + 2, ty0 + 12, outfit.tieClip);
      }
      pen.rect(tx0, ty0 + 26, tw, 3, PAL.INK);
      pen.rect(cxT - 2, ty0 + 26, 4, 2, PAL.MIST);

      // 6. HANDSOME 3/4 FRONT HEAD & LAYERED CRIMSON WOLF-CUT (BOTH EYES VISIBLE!)
      pen.rect(-3, hy + 8, 7, 9, PAL.SKIN_L); pen.rect(-3, hy + 8, 7, 3, PAL.SKIN_M);
      // Feathered wolf-cut nape behind trailing side of neck
      pen.rect(d > 0 ? -11 : 6, hy + 1, 5, 9, PAL.RED_D);
      pen.rect(d > 0 ? -10 : 7, hy + 2, 3, 7, PAL.RED_M);
      // Trailing visible ear + IEM + tiny silver earring
      pen.rect(d > 0 ? -10 : 8, hy - 3, 3, 6, PAL.SKIN_M);
      pen.px(d > 0 ? -9 : 9, hy, PAL.INK);
      pen.px(d > 0 ? -9 : 9, hy + 3, PAL.WHITE);
      // Sculpted V-tapered 3/4 face (warm SKIN_D contour, ZERO ugly black brick!)
      pen.ellipse(d, hy - 1, 9, 11, PAL.SKIN_L, PAL.SKIN_D);
      pen.ellipse(d, hy + 4, 7, 6, PAL.SKIN_L);
      pen.rect(d > 0 ? -6 : 3, hy - 2, 4, 9, PAL.SKIN_M); // trailing cheek soft 3D depth!
      pen.rect(d > 0 ? 1 : -5, hy - 5, 5, 4, PAL.SKIN_HI); // sunlit forehead/cheekbone!
      pen.line(2 * d, hy - 3, 2 * d, hy + 2, PAL.SKIN_HI); // straight refined nose bridge!
      pen.px(2 * d, hy + 3, PAL.SKIN_M); // delicate nose tip shadow
      // BOTH charismatic single-eyelid eyes clearly visible (far eye + near eye!)
      const ey = hy - 2;
      const exNear = -2 * d, exFar = 5 * d;
      for (const [ex, ew] of [[exNear, 2], [exFar, 1]]) {
        if (expression === 'eyes_closed') {
          pen.line(ex - ew, ey, ex + ew, ey, PAL.DARK);
        } else if (expression === 'happy') {
          pen.px(ex - ew, ey, PAL.DARK); pen.px(ex, ey - 1, PAL.INK); pen.px(ex + ew, ey, PAL.DARK);
        } else {
          pen.line(ex - ew, ey - 1, ex + ew, ey - 1, PAL.INK);
          pen.rect(ex - (ew > 1 ? 1 : 0), ey, 2, 2, PAL.INK);
          pen.px(ex + (d > 0 ? 0 : -1), ey, PAL.WHITE);
        }
        pen.line(ex - ew, ey - 3, ex + ew, ey - 3, PAL.RED_D);
      }
      // Natural mouth shifted +1*d
      if (expression === 'singing' || expression === 'fierce') {
        pen.rect(d - 1, hy + 5, 4, 2, PAL.RED_D); pen.line(d, hy + 5, d + 1, hy + 5, PAL.WHITE);
      } else if (expression === 'happy') {
        pen.line(d - 2, hy + 5, d + 2, hy + 5, PAL.LIP); pen.px(d + 2, hy + 4, PAL.LIP);
      } else {
        pen.line(d - 1, hy + 5, d + 2, hy + 5, PAL.LIP);
      }
      // Airy layered 4-tone crimson wolf-cut crown & feathered asymmetric bangs!
      pen.ellipse(0, hy - 11, 12, 7, PAL.RED_M, PAL.RED_D);
      pen.ellipse(d, hy - 13, 10, 5, PAL.RED_L);
      pen.rect(-5 + d, hy - 17, 11, 3, PAL.RED_HI);
      // Trailing hair volume + front framing lock
      pen.rect(d > 0 ? -12 : 7, hy - 10, 5, 11, PAL.RED_M);
      pen.rect(d > 0 ? 8 : -11, hy - 10, 3, 8, PAL.RED_M);
      // Asymmetric feathered bangs letting forehead light peek through
      pen.rect(-7, hy - 11, 4, 5, PAL.RED_L);
      pen.rect(-1 + d, hy - 11, 4, 6, PAL.RED_L);
      pen.rect(4 + d, hy - 11, 4, 5, PAL.RED_L);
      pen.px(-2, hy - 13, PAL.RED_HI); pen.px(3, hy - 13, PAL.RED_HI);
      // Glasses aligned cleanly with 3/4 eyes
      if (glasses === 'sunglasses') {
        pen.rect(exNear - 3, hy - 4, 7, 3, PAL.INK);
        pen.rect(exFar - 2, hy - 4, 6, 3, PAL.INK);
        pen.line(exNear + 3, hy - 4, exFar - 2, hy - 4, PAL.INK);
        pen.line(exNear - 2, hy - 3, exNear + 2, hy - 3, PAL.SLATE_L);
        pen.line(exFar - 1, hy - 3, exFar + 2, hy - 3, PAL.SLATE_L);
      } else if (glasses === 'silver_rim' || glasses === 'black_frame') {
        const gc = glasses === 'black_frame' ? PAL.DARK : PAL.MIST;
        pen.rect(exNear - 3, hy - 5, 6, 1, gc); pen.rect(exNear - 3, hy + 1, 6, 1, gc);
        pen.rect(exNear - 3, hy - 5, 1, 7, gc); pen.rect(exNear + 2, hy - 5, 1, 7, gc);
        pen.rect(exFar - 2, hy - 5, 5, 1, gc);  pen.rect(exFar - 2, hy + 1, 5, 1, gc);
        pen.rect(exFar - 2, hy - 5, 1, 7, gc);  pen.rect(exFar + 2, hy - 5, 1, 7, gc);
      }

      // 7. NEAR ARM (at true outer near shoulder [-11*d] so chest & tie stay 100% clean!)
      const nSh = [-11 * d, ty0 + 5];
      if (activeProp === 'mic_silver' || activeProp === 'mic_black') {
        const mCol = activeProp === 'mic_silver' ? PAL.MIST : PAL.DARK;
        const mHi  = activeProp === 'mic_silver' ? PAL.WHITE : PAL.SLATE_L;
        const nElb = [-10 * d, ty0 + 19];
        const nWri = [ 3 * d, ty0 + 16];
        pen.chainLimb([nSh, nElb, nWri], [2.4, 2.0, 1.7], armSegNear);
        pen.line(nWri[0] - d, nWri[1] + 5, nWri[0] + 4 * d, nWri[1] - 7, PAL.INK, 4);
        pen.line(nWri[0] - d, nWri[1] + 5, nWri[0] + 4 * d, nWri[1] - 7, mCol, 2);
        pen.ellipse(nWri[0] + 5 * d, nWri[1] - 9, 3, 3, mHi, PAL.INK);
        drawMediumHand(pen, nWri[0] + d, nWri[1] - 1, 'mic_grip_med', outfit, d);
      } else {
        const nElb = [Math.round((-11 + nearArmSwing * 0.45) * d), ty0 + 18];
        const nWri = [Math.round((-10 + nearArmSwing * 0.90) * d), ty0 + 29 - Math.abs(Math.round(nearArmSwing * 0.18))];
        pen.chainLimb([nSh, nElb, nWri], [2.4, 2.0, 1.7], armSegNear);
        drawMediumHand(pen, nWri[0], nWri[1] + 1, nearArmSwing >= 0 ? 'swing_fwd' : 'swing_back', outfit, d);
      }
      if (rim) pen.line(11 * d, hy - 12, 13 * d, ty0 + 16, rim);
      return;
    }

    // ========================================================================
    // BRANCH B: FRONT-FACING STANDING / PLAYING / SINGING / DEPTH-WALKING HERO
    // ========================================================================
    // 1. SEAMLESS LEGS & GROUNDED BOOTS (ZERO BLACK PUPPET KNEE RINGS!)
    const lw = outfit.widePants ? 4.4 : 3.6;
    if (kneeling) {
      pen.chainLimb([[-9, hipY], [-11, -3]], [lw, lw * 0.85], legSegMain);
      pen.chainLimb([[9, hipY], [13, -14], [12, -3]], [lw, lw * 0.9, lw * 0.82], legSegMain);
      pen.rect(-15, -4, 10, 4, PAL.INK); pen.rect(-14, -3, 8, 2, outfit.shoes);
      pen.rect(7, -4, 10, 4, PAL.INK);   pen.rect(8, -3, 8, 2, outfit.shoes);
    } else if (sitting) {
      pen.chainLimb([[-8, hipY], [-9, -16], [-9, -3]], [lw, lw * 0.9, lw * 0.82], legSegMain);
      pen.chainLimb([[8, hipY], [9, -16], [9, -3]], [lw, lw * 0.9, lw * 0.82], legSegMain);
      pen.rect(-13, -4, 9, 4, PAL.INK); pen.rect(-12, -3, 7, 2, outfit.shoes);
      pen.rect(4, -4, 9, 4, PAL.INK);   pen.rect(5, -3, 7, 2, outfit.shoes);
    } else {
      // Depth walk: gentle alternating perspective foot shift (NO goofy high vertical knee-marching!)
      const dStep = isDepthWalk ? [0, 1, 2, 1, 0, -1, -2, -1][f % 8] : 0;
      const lBack = Math.max(0, dStep);
      const rBack = Math.max(0, -dStep);
      const stance = (action === 'play_guitar_rock' || action === 'lean_forward_rock') ? 11 : 7;
      pen.chainLimb([[-stance, hipY], [-stance - (lBack ? 0 : 1), Math.round(hipY / 2) - lBack], [-stance, -3 - lBack]], [lw, lw * 0.9, lw * 0.8], lBack > 0 ? legSegFar : legSegMain);
      pen.chainLimb([[stance, hipY], [stance + (rBack ? 0 : 1), Math.round(hipY / 2) - rBack], [stance, -3 - rBack]], [lw, lw * 0.9, lw * 0.8], rBack > 0 ? legSegFar : legSegMain);
      if (outfit.camo) {
        pen.rect(-stance - 2, hipY + 10, 4, 5, PAL.GREEN_D); pen.rect(stance - 1, hipY + 18, 4, 4, PAL.OCHRE);
      } else if (outfit.sequinPants) {
        pen.px(-stance + 1, hipY + 9, PAL.WHITE); pen.px(stance - 1, hipY + 15, PAL.WHITE); pen.px(-stance, hipY + 22, PAL.BLUE_HI);
      }
      pen.rect(-stance - 4, -4 - lBack, 9, 4, PAL.INK); pen.rect(-stance - 3, -3 - lBack, 7, 2, outfit.shoes);
      pen.rect(stance - 4, -4 - rBack, 9, 4, PAL.INK);  pen.rect(stance - 3, -3 - rBack, 7, 2, outfit.shoes);
      if (outfit.sneakerWhite) {
        pen.line(-stance - 3, -1 - lBack, -stance + 3, -1 - lBack, PAL.WHITE);
        pen.line(stance - 3, -1 - rBack, stance + 3, -1 - rBack, PAL.WHITE);
      }
    }

    // Back-strapped guitar tip peeking cleanly behind shoulder (when guitar_back / ending_dawn_pose)
    if (activeProp === 'guitar_back' || action === 'ending_dawn_pose') {
      pen.line(8, ty0 - 2, 21, ty0 - 21, PAL.INK, 5);
      pen.line(8, ty0 - 2, 21, ty0 - 21, PAL.GOLD, 3);
      pen.rect(18, ty0 - 25, 5, 5, PAL.LEATH_D);
      pen.ellipse(-11, ty0 + 21, 9, 11, PAL.OCHRE, PAL.INK);
    }

    // 2. TAILORED TORSO (~30px tall × 26px wide — soft harmonized contour, ZERO harsh black box!)
    const tw = 26, tx0 = -13;
    pen.rect(tx0 - 1, ty0, tw + 2, 30, shirtOut);
    pen.rect(tx0, ty0, tw, 29, outfit.shirtMain);
    pen.rect(tx0, ty0, 5, 29, outfit.shirtShade);
    pen.rect(tx0 + tw - 5, ty0 + 1, 4, 27, outfit.shirtHi);

    if (outfit.striped) {
      for (let sx = tx0 + 3; sx < tx0 + tw; sx += 4) pen.line(sx, ty0, sx, ty0 + 28, PAL.BLUE_HI);
      pen.line(tx0, ty0, tx0, ty0 + 9, PAL.WHITE, 2); pen.line(tx0 + tw - 1, ty0, tx0 + tw - 1, ty0 + 9, PAL.WHITE, 2);
      pen.rect(tx0 + 3, ty0 + 10, 5, 6, PAL.BLUE_M); pen.rect(tx0 + tw - 8, ty0 + 10, 5, 6, PAL.BLUE_M);
      pen.rect(tx0 + tw - 6, ty0 + 11, 2, 4, PAL.WHITE);
    }
    if (outfit.armor) {
      pen.ellipse(-12, ty0 + 2, 7, 5, PAL.DARK, PAL.INK); pen.line(-16, ty0, -8, ty0, PAL.SLATE_L);
      pen.ellipse(12, ty0 + 2, 7, 5, PAL.DARK, PAL.INK);  pen.line(8, ty0, 16, ty0, PAL.SLATE_L);
      pen.rect(tx0, ty0 + 10, tw, 4, PAL.INK); pen.line(tx0 + 1, ty0 + 12, tx0 + tw - 2, ty0 + 12, PAL.SLATE_M);
      pen.rect(-2, ty0 + 10, 5, 4, PAL.MIST);
    }
    if (outfit.jacket && outfit.sequin) {
      pen.rect(-5, ty0, 10, 27, PAL.WHITE);
      pen.line(-6, ty0, -6, ty0 + 27, PAL.MIST); pen.line(6, ty0, 6, ty0 + 27, PAL.MIST);
      for (const [dx, dy] of [[-10,4],[-8,12],[-11,21],[8,5],[10,14],[7,23]]) pen.px(dx, ty0 + dy, PAL.WHITE);
    }
    if (outfit.coat) {
      pen.rect(tx0 - 3, ty0 + 25, tw + 6, 16, PAL.INK);
      pen.rect(tx0 - 2, ty0 + 25, tw + 4, 15, PAL.LEATH_M);
      pen.rect(tx0 - 2, ty0 + 25, 5, 15, PAL.LEATH_D);
      pen.line(-6, ty0, 0, ty0 + 9, PAL.LEATH_L, 2); pen.line(6, ty0, 0, ty0 + 9, PAL.LEATH_L, 2);
      for (const by of [11, 18, 24]) { pen.px(-5, ty0 + by, PAL.INK); pen.px(5, ty0 + by, PAL.INK); }
    }
    if (outfit.denimCollar) {
      pen.rect(-9, ty0 - 1, 18, 5, PAL.DARK); pen.rect(-8, ty0, 16, 4, outfit.denimCollar);
      pen.rect(-10, ty0 + 8, 5, 3, PAL.WHITE); pen.rect(-10, ty0 + 13, 5, 3, PAL.INK);
      pen.rect(5, ty0 + 8, 5, 3, PAL.RED_HI);  pen.rect(5, ty0 + 13, 5, 3, PAL.GOLD);
    }
    if (activeProp === 'guitar_back' || action === 'ending_dawn_pose') {
      pen.line(-10, ty0 + 1, 9, ty0 + 26, PAL.LEATH_M, 2);
    }
    if (outfit.tie) {
      pen.line(-6, ty0, -1, ty0 + 5, shirtOut); pen.line(6, ty0, 1, ty0 + 5, shirtOut);
      if (outfit.collarPin) pen.px(5, ty0 + 2, outfit.collarPin);
      pen.rect(-2, ty0 + 2, 5, 20, PAL.DARK);
      pen.rect(-1, ty0 + 3, 3, 18, outfit.tie);
      if (outfit.tieStripe) { pen.px(-1, ty0 + 8, outfit.tieStripe); pen.px(1, ty0 + 14, outfit.tieStripe); }
      if (outfit.tieClip) pen.line(-2, ty0 + 12, 2, ty0 + 12, outfit.tieClip);
    }
    pen.rect(tx0, ty0 + 26, tw, 3, PAL.INK); pen.rect(-2, ty0 + 26, 4, 2, PAL.MIST);

    // 3. UPGRADED HANDSOME FRONT FACE & AIRY LAYERED CRIMSON WOLF-CUT (~26px head)
    // Slender neck with subtle chin shadow
    pen.rect(-3, hy + 8, 7, 9, PAL.SKIN_L);
    pen.rect(-3, hy + 8, 7, 2, PAL.SKIN_M);
    pen.line(-4, hy + 9, -4, hy + 15, PAL.SKIN_D);
    pen.line(4, hy + 9, 4, hy + 15, PAL.SKIN_D);
    // Feathered wolf-cut nape behind neck
    pen.rect(-11, hy + 2, 4, 7, PAL.RED_D); pen.rect(8, hy + 2, 4, 7, PAL.RED_D);
    // Ears + black IEMs + tiny silver stud
    pen.rect(-10, hy - 3, 3, 6, PAL.SKIN_M); pen.px(-9, hy, PAL.INK);
    pen.rect(8, hy - 3, 3, 6, PAL.SKIN_M);   pen.px(9, hy, PAL.INK); pen.px(9, hy + 3, PAL.WHITE);
    // Sculpted slender V-tapered jawline (warm SKIN_D contour, cheekbone + nose-bridge sculpting!)
    pen.ellipse(0, hy - 2, 9, 10, PAL.SKIN_L, PAL.SKIN_D);
    pen.poly([[-7, hy + 2], [7, hy + 2], [4, hy + 9], [0, hy + 10], [-4, hy + 9]], PAL.SKIN_L);
    pen.line(-7, hy + 2, -4, hy + 9, PAL.SKIN_D); pen.line(-4, hy + 9, 0, hy + 10, PAL.SKIN_D);
    pen.line(7, hy + 2, 4, hy + 9, PAL.SKIN_D);   pen.line(4, hy + 9, 0, hy + 10, PAL.SKIN_D);
    // 3D facial sculpting: left jaw soft shadow + sunlit right cheek & forehead & nose bridge!
    pen.line(-6, hy + 1, -4, hy + 7, PAL.SKIN_M);
    pen.rect(-4, hy - 6, 9, 3, PAL.SKIN_HI);
    pen.rect(2, hy, 4, 3, PAL.SKIN_HI);
    pen.line(0, hy - 4, 0, hy + 2, PAL.SKIN_HI);
    pen.px(0, hy + 3, PAL.SKIN_M);
    // Sleek charismatic single-eyelid eyes
    const ey = hy - 2;
    for (const s of [-1, 1]) {
      const ex = s * 4;
      if (expression === 'eyes_closed') pen.line(ex - 2, ey, ex + 2, ey, PAL.DARK);
      else if (expression === 'happy') { pen.px(ex - 2, ey, PAL.DARK); pen.px(ex, ey - 1, PAL.INK); pen.px(ex + 2, ey, PAL.DARK); }
      else {
        pen.line(ex - 2, ey - 1, ex + 2, ey - 1, PAL.INK);
        pen.rect(ex - 1, ey, 2, 2, PAL.INK); pen.px(ex - s, ey, PAL.WHITE);
      }
      pen.line(ex - 2, ey - 3, ex + 2, ey - 3, PAL.RED_D);
    }
    // Natural sculpted mouth
    if (expression === 'singing' || expression === 'fierce') {
      pen.rect(-2, hy + 5, 5, 2, PAL.RED_D); pen.line(-1, hy + 5, 1, hy + 5, PAL.WHITE);
    } else if (expression === 'happy') {
      pen.line(-2, hy + 5, 2, hy + 5, PAL.LIP); pen.px(-3, hy + 4, PAL.LIP); pen.px(3, hy + 4, PAL.LIP);
    } else {
      pen.line(-2, hy + 5, 2, hy + 5, PAL.LIP);
    }
    // Airy layered 4-tone crimson wolf-cut hair with feathered asymmetric bangs!
    pen.ellipse(0, hy - 11, 12, 7, PAL.RED_M, PAL.RED_D);
    pen.ellipse(0, hy - 13, 10, 5, PAL.RED_L);
    pen.rect(-6, hy - 17, 12, 3, PAL.RED_HI);
    pen.rect(-12, hy - 10, 4, 10, PAL.RED_M); pen.rect(9, hy - 10, 4, 10, PAL.RED_M);
    // Asymmetric parted bangs letting subtle forehead skin show!
    pen.rect(-8, hy - 11, 4, 5, PAL.RED_L);
    pen.rect(-3, hy - 11, 4, 6, PAL.RED_L);
    pen.rect(3, hy - 11, 5, 5, PAL.RED_L);
    pen.px(-5, hy - 13, PAL.RED_HI); pen.px(2, hy - 13, PAL.RED_HI);
    if (glasses === 'sunglasses') {
      pen.rect(-9, hy - 4, 8, 3, PAL.INK); pen.rect(2, hy - 4, 8, 3, PAL.INK); pen.line(-1, hy - 4, 2, hy - 4, PAL.INK);
      pen.line(-7, hy - 3, -3, hy - 3, PAL.SLATE_L); pen.line(4, hy - 3, 8, hy - 3, PAL.SLATE_L);
    } else if (glasses === 'silver_rim' || glasses === 'black_frame') {
      const gc = glasses === 'black_frame' ? PAL.DARK : PAL.MIST;
      pen.rect(-8, hy - 5, 7, 1, gc); pen.rect(-8, hy + 1, 7, 1, gc);
      pen.rect(-8, hy - 5, 1, 7, gc); pen.rect(-2, hy - 5, 1, 7, gc);
      pen.rect(2, hy - 5, 7, 1, gc);  pen.rect(2, hy + 1, 7, 1, gc);
      pen.rect(2, hy - 5, 1, 7, gc);  pen.rect(8, hy - 5, 1, 7, gc);
      pen.px(0, hy - 3, gc);
    }

    // 4. SLENDER SEAMLESS ARMS, PROPS & COMPACT 5×6px PROPORTIONAL HANDS!
    const strum = (f % 2 === 0) ? 2 : -1;

    if (action === 'ending_king_pose') {
      pen.chainLimb([[-14, ty0 + 4], [-21, ty0 - 12], [-20, ty0 - 32]], [2.5, 2.1, 1.8], armSegNear);
      drawMediumHand(pen, -20, ty0 - 34, 'point_sky_med', outfit);
      pen.chainLimb([[14, ty0 + 4], [21, ty0 + 18], [12, ty0 + 16]], [2.5, 2.1, 1.8], armSegNear);
      drawBearPlush(pen, 12, ty0 + 2);
      drawMediumHand(pen, 12, ty0 + 16, 'mic_grip_med', outfit);
    } else if (activeProp.startsWith('guitar_') && activeProp !== 'guitar_back') {
      const G = {
        guitar_tele_western: { body: PAL.WHITE, guard: PAL.INK, neck: PAL.GOLD },
        guitar_white_prs:    { body: PAL.WHITE, guard: PAL.WHITE, neck: PAL.LEATH_D },
        guitar_pink_strat:   { body: PAL.PINK,  guard: PAL.TORTOISE, neck: PAL.LEATH_M },
        guitar_black_strat:  { body: PAL.DARK,  guard: PAL.INK, neck: PAL.LEATH_D },
        guitar_acoustic:     { body: PAL.OCHRE, guard: PAL.LEATH_D, neck: PAL.LEATH_D }
      }[activeProp] || { body: PAL.WHITE, guard: PAL.DARK, neck: PAL.GOLD };
      const bx = -10, by = ty0 + 24;
      pen.line(bx + 6, by - 3, bx + 42, by - 17, PAL.INK, 6);
      pen.line(bx + 6, by - 3, bx + 42, by - 17, G.neck, 4);
      pen.ellipse(bx - 3, by + 2, 13, 9, G.body, PAL.INK);
      pen.ellipse(bx + 5, by - 2, 9, 7, G.body, PAL.INK);
      pen.ellipse(bx + 1, by, 8, 6, G.guard);
      pen.line(bx - 5, by, bx + 42, by - 17, PAL.WHITE, 1);
      // Strumming arm & compact pick hand
      pen.chainLimb([[-14, ty0 + 4], [-21, ty0 + 20], [bx, by + strum]], [2.5, 2.1, 1.8], armSegNear);
      drawMediumHand(pen, bx + 2, by + strum, 'strum_med', outfit);
      // Fretting arm & compact chord hand
      pen.chainLimb([[14, ty0 + 4], [23, ty0 + 18], [bx + 25, by - 9]], [2.5, 2.1, 1.8], armSegNear);
      drawMediumHand(pen, bx + 25, by - 10, 'fret_med', outfit);
    } else if (activeProp === 'mic_silver' || activeProp === 'mic_black') {
      const mCol = activeProp === 'mic_silver' ? PAL.MIST : PAL.DARK;
      const mHi  = activeProp === 'mic_silver' ? PAL.WHITE : PAL.SLATE_L;
      const mx = -14, my = hy + 16;
      pen.chainLimb([[-14, ty0 + 4], [-21, ty0 + 20], [mx - 2, my + 4]], [2.5, 2.1, 1.8], armSegNear);
      pen.line(mx - 2, my + 9, mx + 4, my - 6, PAL.INK, 5);
      pen.line(mx - 2, my + 9, mx + 4, my - 6, mCol, 3);
      pen.ellipse(mx + 5, my - 8, 4, 4, mHi, PAL.INK);
      drawMediumHand(pen, mx, my + 2, 'mic_grip_med', outfit);
      if (action === 'point_sky' || action === 'jump_peak') {
        pen.chainLimb([[14, ty0 + 4], [21, ty0 - 10], [20, ty0 - 28]], [2.5, 2.1, 1.8], armSegNear);
        drawMediumHand(pen, 20, ty0 - 30, 'point_sky_med', outfit);
      } else {
        pen.chainLimb([[14, ty0 + 4], [18, ty0 + 18], [17, ty0 + 29]], [2.5, 2.1, 1.8], armSegNear);
        drawMediumHand(pen, 17, ty0 + 30, 'relax_down', outfit);
      }
    } else if (action === 'hold_bear') {
      pen.chainLimb([[-14, ty0 + 4], [-21, ty0 + 16], [-16, ty0 + 2]], [2.5, 2.1, 1.8], armSegNear);
      drawBearPlush(pen, -16, ty0 - 14);
      drawMediumHand(pen, -16, ty0 + 2, 'mic_grip_med', outfit);
      pen.chainLimb([[14, ty0 + 4], [21, ty0 - 8], [25, ty0 - 22]], [2.5, 2.1, 1.8], armSegNear);
      drawMediumHand(pen, 25, ty0 - 24, 'wave_med', outfit);
    } else if (action === 'catch_rain' || action === 'pat_horse') {
      pen.chainLimb([[-14, ty0 + 4], [-18, ty0 + 18], [-16, ty0 + 29]], [2.5, 2.1, 1.8], armSegNear);
      drawMediumHand(pen, -16, ty0 + 30, 'relax_down', outfit);
      pen.chainLimb([[14, ty0 + 4], [26, ty0 + 10], [36, ty0 + 6]], [2.5, 2.1, 1.8], armSegNear);
      drawMediumHand(pen, 38, ty0 + 6, 'reach_right', outfit);
    } else if (action === 'touch_glass') {
      pen.chainLimb([[-14, ty0 + 4], [-26, ty0 + 8], [-36, ty0 - 2]], [2.5, 2.1, 1.8], armSegNear);
      drawMediumHand(pen, -38, ty0 - 2, 'reach_left', outfit);
      pen.chainLimb([[14, ty0 + 4], [18, ty0 + 18], [16, ty0 + 29]], [2.5, 2.1, 1.8], armSegNear);
      drawMediumHand(pen, 16, ty0 + 30, 'relax_down', outfit);
    } else if (action === 'point_sky') {
      pen.chainLimb([[-14, ty0 + 4], [-21, ty0 - 12], [-20, ty0 - 30]], [2.5, 2.1, 1.8], armSegNear);
      drawMediumHand(pen, -20, ty0 - 32, 'point_sky_med', outfit);
      pen.chainLimb([[14, ty0 + 4], [18, ty0 + 18], [17, ty0 + 29]], [2.5, 2.1, 1.8], armSegNear);
      drawMediumHand(pen, 17, ty0 + 30, 'relax_down', outfit);
    } else if (action === 'sit_swing') {
      pen.chainLimb([[-14, ty0 + 4], [-21, ty0 + 8], [-22, ty0 - 4]], [2.5, 2.1, 1.8], armSegNear);
      pen.chainLimb([[14, ty0 + 4], [21, ty0 + 8], [22, ty0 - 4]], [2.5, 2.1, 1.8], armSegNear);
      drawMediumHand(pen, -22, ty0 - 4, 'grip_rope', outfit);
      drawMediumHand(pen, 22, ty0 - 4, 'grip_rope', outfit);
    } else {
      // Natural relaxed downward-hanging arms (gentle depth counter-swing when walk_toward!)
      const sw = isDepthWalk ? [0, 1, 2, 1, 0, -1, -2, -1][f % 8] : 0;
      pen.chainLimb([[-14, ty0 + 4], [-18, ty0 + 18 + sw], [-16, ty0 + 29 + sw]], [2.5, 2.1, 1.8], armSegNear);
      pen.chainLimb([[14, ty0 + 4], [18, ty0 + 18 - sw], [16, ty0 + 29 - sw]], [2.5, 2.1, 1.8], armSegNear);
      drawMediumHand(pen, -16, ty0 + 30 + sw, 'relax_down', outfit);
      drawMediumHand(pen, 16, ty0 + 30 - sw, 'relax_down', outfit);
    }

    if (rim) pen.line(12, hy - 12, 15, ty0 + 14, rim);
  }

  // ==========================================================================
  // UNIFIED PUBLIC DISPATCH INTERFACE
  // ==========================================================================
  function drawCharacter(ctx, opts) {
    const id = (opts && opts.id) || 'li_ronghao';
    if (id === 'heima_horse') return drawBlackHorse(ctx, opts);
    if (id === 'bear_buddy') {
      const pen = createPixelPen(ctx, opts.x || 0, opts.y || 0, opts.scale || 1, opts.lighting || 'neutral');
      return drawBearPlush(pen, 0, -9);
    }
    if (opts && opts.action === 'turn_back_to_front' && typeof opts.turnProgress === 'number') {
      return drawTurn3D(ctx, opts, opts.turnProgress);
    }
    return drawLiRonghao(ctx, opts || {});
  }

  global.CHARACTER = {
    PAL,
    OUTFITS,
    ACTIONS,
    EXPRESSIONS,
    drawCharacter,
    drawHeroMedium,
    drawCloseUp,
    drawTurn3D,
    drawLiRonghao,
    drawBlackHorse
  };
})(window);
