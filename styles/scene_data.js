// Shared opening-scene geometry v2 — Refined Equine Anatomy, Organic Clouds & Staggered Village
// Scene: 《黑马》Opening Shot (00:00-00:19) - 1920x1080

(function (global) {
  function createRNG(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createNoise(seed) {
    const rng = createRNG(seed);
    const perm = new Uint8Array(512);
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = p[i]; p[i] = p[j]; p[j] = tmp;
    }
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];

    function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
    function lerp(a, b, t) { return a + (b - a) * t; }
    function hash(x, y) { return perm[(perm[x & 255] + (y & 255)) & 255] / 255; }

    function noise2D(x, y) {
      const xi = Math.floor(x), yi = Math.floor(y);
      const xf = x - xi, yf = y - yi;
      const u = fade(xf), v = fade(yf);
      const n00 = hash(xi, yi), n10 = hash(xi + 1, yi);
      const n01 = hash(xi, yi + 1), n11 = hash(xi + 1, yi + 1);
      return lerp(lerp(n00, n10, u), lerp(n01, n11, u), v);
    }

    function fbm(x, y, octaves = 4) {
      let val = 0, amp = 0.5, freq = 1, norm = 0;
      for (let i = 0; i < octaves; i++) {
        val += amp * noise2D(x * freq, y * freq);
        norm += amp;
        amp *= 0.5;
        freq *= 2.02;
      }
      return val / norm;
    }
    return { noise2D, fbm };
  }

  // Hero Black Horse placement: noble rearing/surging stallion on right-center cliff crest
  const HORSE_TX = { ox: 755, oy: 220, s: 0.86 };
  function hp(x, y) {
    return [HORSE_TX.ox + x * HORSE_TX.s, HORSE_TX.oy + y * HORSE_TX.s];
  }

  function traceSmoothClosed(ctx, pts, scaleFn) {
    const P = scaleFn ? pts.map(p => scaleFn(p[0], p[1])) : pts;
    const n = P.length;
    ctx.beginPath();
    const mid0x = (P[n - 1][0] + P[0][0]) * 0.5;
    const mid0y = (P[n - 1][1] + P[0][1]) * 0.5;
    ctx.moveTo(mid0x, mid0y);
    for (let i = 0; i < n; i++) {
      const p1 = P[i];
      const p2 = P[(i + 1) % n];
      const mx = (p1[0] + p2[0]) * 0.5;
      const my = (p1[1] + p2[1]) * 0.5;
      ctx.quadraticCurveTo(p1[0], p1[1], mx, my);
    }
    ctx.closePath();
  }

  function traceSmoothOpen(ctx, pts, scaleFn) {
    const P = scaleFn ? pts.map(p => scaleFn(p[0], p[1])) : pts;
    ctx.beginPath();
    ctx.moveTo(P[0][0], P[0][1]);
    for (let i = 1; i < P.length - 1; i++) {
      const mx = (P[i][0] + P[i + 1][0]) * 0.5;
      const my = (P[i][1] + P[i + 1][1]) * 0.5;
      ctx.quadraticCurveTo(P[i][0], P[i][1], mx, my);
    }
    ctx.lineTo(P[P.length - 1][0], P[P.length - 1][1]);
  }

  // Refined Anatomical Equine Silhouette (unified body + near foreleg seamlessly merged, dynamic upward arch!)
  const HORSE = {
    // Far hindleg (planted slightly forward-right on ridge)
    farHindLeg: [
      [284, 442], [336, 466], [344, 532], [326, 586], [356, 650], [374, 696],
      [392, 720], [412, 740], [372, 745], [358, 722], [344, 695], [312, 628],
      [284, 592], [294, 542], [268, 482]
    ],
    // Far foreleg (reaching boldly forward & upward into dawn light)
    farForeLeg: [
      [608, 392], [656, 408], [696, 456], [744, 496], [794, 530], [834, 558],
      [860, 580], [862, 602], [836, 606], [812, 584], [782, 560], [726, 528],
      [678, 502], [622, 466], [592, 434]
    ],
    // Unified Main Body + Head + Neck + Near Foreleg + Near Hindleg (ZERO detached shoulder seam!)
    body: [
      // Poll behind ear
      [698, 108],
      // Alert pointed near ear
      [716, 52], [732, 98],
      // Sculpted forehead, nasal bridge, flared nostril
      [756, 112], [790, 140], [828, 184], [858, 222],
      // Muzzle & firm jawline
      [862, 238], [852, 253], [832, 257], [812, 249],
      [776, 228], [738, 218], [714, 218],
      // Throatlatch -> proud muscular chest
      [694, 246], [672, 294], [656, 354], [662, 408], [642, 448],
      // Seamlessly flowing into lifted, sharply-bent NEAR FORELEG!
      [656, 492], [674, 534], [664, 560], [634, 616], [614, 654], [610, 682],
      [576, 684], [572, 654], [590, 612], [614, 554], [588, 512], [552, 478],
      // Girth -> athletic sloped barrel -> tucked flank
      [482, 480], [404, 476], [344, 460],
      // Stifle -> powerfully braced NEAR HINDLEG!
      [304, 486], [276, 538], [242, 588], [240, 640], [254, 694], [274, 728],
      [278, 748], [228, 750], [216, 728], [210, 694], [190, 626],
      // Athletic hock -> sweeping thigh -> dynamic angled croup -> rising withers
      [158, 582], [184, 528], [178, 456], [174, 394], [198, 336],
      [252, 298], [326, 296], [406, 306], [486, 278],
      // Powerful arched stallion neck crest up to poll
      [548, 224], [608, 162], [664, 122]
    ],
    // Subtle far ear peeking slightly forward
    farEar: [
      [734, 102], [752, 64], [758, 108]
    ],
    // Unified thick, wild windswept MANE silhouette (flows continuously from poll down to withers, no detached spikes!)
    maneMass: [
      [702, 106], [662, 82], [602, 74], [534, 86], [478, 106],
      [536, 114], [474, 136], [416, 162], [476, 166], [420, 198],
      [378, 232], [446, 224], [408, 266], [468, 258], [504, 276],
      [554, 234], [612, 174], [666, 130]
    ],
    // Forelock sweeping dramatically across brow
    forelock: [
      [714, 98], [756, 84], [794, 94], [754, 108], [730, 118]
    ],
    // Magnificent LONG flowing horse tail (streaming far behind in dawn gale!)
    tailMain: [
      [198, 340], [150, 322], [88, 326], [26, 354], [-34, 398], [-64, 434],
      [-12, 424], [28, 418], [-22, 466], [-48, 514], [12, 488], [58, 466],
      [24, 522], [72, 496], [124, 454], [166, 408], [196, 372]
    ],
    tailWisps: [
      [[168, 332], [96, 304], [22, 324], [-42, 368]],
      [[146, 366], [70, 388], [4, 444], [-52, 492]],
      [[154, 404], [96, 456], [46, 518], [16, 558]]
    ],
    // Subtle anatomical inner crease lines (shoulder & rib muscle accents for cel/crayon)
    innerCreases: [
      [[554, 476], [568, 432], [596, 396]],
      [[302, 484], [278, 444], [250, 412]],
      [[736, 216], [748, 192], [738, 172]]
    ],
    // Snapped hemp bridle & trailing broken rein
    bridleNose: [[824, 190], [798, 234]],
    bridleCheek: [[718, 118], [770, 184], [810, 214]],
    snappedRein: [
      [798, 234], [744, 254], [674, 238], [602, 186], [526, 162], [448, 184], [386, 162]
    ],
    reinFrays: [
      [[386, 162], [358, 150]],
      [[386, 162], [354, 168]],
      [[386, 162], [364, 184]]
    ],
    // Sun-facing golden rim-light curves
    rimLightCurves: [
      [[718, 56], [746, 110], [790, 140], [828, 186], [858, 224], [854, 246]],
      [[694, 248], [672, 296], [656, 354], [662, 408], [642, 448]],
      [[654, 412], [696, 456], [746, 498], [798, 534], [858, 582]],
      [[642, 452], [658, 494], [672, 536], [660, 564]],
      [[252, 298], [328, 296], [408, 306], [488, 278], [552, 224], [614, 162], [672, 118]],
      [[696, 104], [656, 82], [598, 74], [534, 86], [484, 104]],
      [[196, 340], [148, 322], [86, 326], [24, 354], [-30, 396]]
    ],
    // Deep shadow muscle planes
    shadowPlanes: [
      [[564, 466], [482, 474], [404, 472], [342, 454], [302, 480], [254, 524], [218, 580],
       [174, 578], [196, 522], [202, 446], [244, 402], [332, 424], [434, 438], [536, 440]],
      [[690, 222], [646, 268], [612, 336], [584, 398], [548, 396], [574, 318], [618, 242], [662, 196]],
      [[756, 172], [792, 206], [776, 228], [736, 218], [718, 196]]
    ],
    eye: { x: 778, y: 162, r: 7 }
  };

  // Unified Landscape Geometry (seam-free across full 1920 width!)
  const SCENE = {
    sun: { x: 1520, y: 245, r: 96 },
    stars: [
      [165, 92, 2.3], [335, 142, 1.6], [515, 68, 2.5], [750, 112, 1.9],
      [975, 62, 2.4], [1160, 104, 1.7], [1315, 56, 2.1], [1745, 88, 1.8],
      [1845, 152, 1.5], [635, 168, 1.4], [885, 156, 1.6]
    ],
    farRidge: [
      [0, 646], [170, 624], [350, 642], [540, 612], [760, 630],
      [980, 606], [1220, 618], [1460, 590], [1700, 608], [1920, 584],
      [1920, 1080], [0, 1080]
    ],
    // Seamless full-width valley & rolling hills (no vertical x=720 seam!)
    midHillCold: [
      [0, 692], [160, 680], [340, 698], [540, 686], [760, 718],
      [1020, 742], [1260, 760], [1260, 1080], [0, 1080]
    ],
    midHillWarm: [
      [0, 768], [260, 756], [560, 744], [840, 718], [1120, 684],
      [1420, 656], [1680, 670], [1920, 646], [1920, 1080], [0, 1080]
    ],
    steppeMid: [
      [0, 796], [260, 778], [540, 788], [840, 762], [1160, 738],
      [1480, 716], [1750, 730], [1920, 712], [1920, 1080], [0, 1080]
    ],
    heroRidge: [
      [0, 945], [190, 922], [380, 938], [560, 908], [730, 880],
      [865, 856], [980, 846], [1120, 850], [1265, 868], [1400, 898],
      [1540, 945], [1700, 974], [1920, 954], [1920, 1080], [0, 1080]
    ],
    fgBank: [
      [0, 1018], [260, 994], [540, 1024], [840, 988], [1160, 1012],
      [1480, 996], [1740, 1020], [1920, 992], [1920, 1080], [0, 1080]
    ],
    // Organic staggered rain-veiled village ("能躲雨的屋檐") with varied heights, roofs & trees
    village: [
      { x: 66,  y: 706, w: 46, h: 30, roofH: 18, type: 'gable', lit: false, chimney: false },
      { x: 108, y: 688, w: 72, h: 46, roofH: 28, type: 'hip',   lit: true,  chimney: true  },
      { x: 176, y: 702, w: 54, h: 34, roofH: 20, type: 'gable', lit: false, chimney: false },
      { x: 222, y: 676, w: 62, h: 56, roofH: 32, type: 'gable', lit: true,  chimney: true  },
      { x: 280, y: 694, w: 84, h: 40, roofH: 24, type: 'hip',   lit: false, chimney: false },
      { x: 356, y: 686, w: 58, h: 46, roofH: 27, type: 'gable', lit: true,  chimney: false },
      { x: 412, y: 704, w: 52, h: 30, roofH: 19, type: 'gable', lit: false, chimney: false },
      { x: 462, y: 712, w: 42, h: 24, roofH: 15, type: 'hip',   lit: false, chimney: false }
    ],
    villageTrees: [
      { x: 52, y: 710, r: 18 }, { x: 214, y: 700, r: 22 }, { x: 350, y: 704, r: 19 },
      { x: 512, y: 716, r: 21 }, { x: 540, y: 722, r: 15 }
    ],
    // Sculpted asymmetric cloud banks (each composed of organic multi-puff clusters!)
    leftClouds: [
      { x: 160, y: 265, rx: 270, ry: 88, seed: 1 },
      { x: 440, y: 228, rx: 290, ry: 102, seed: 2 },
      { x: 720, y: 278, rx: 250, ry: 80, seed: 3 },
      { x: 280, y: 348, rx: 300, ry: 74, seed: 4 },
      { x: 590, y: 352, rx: 255, ry: 68, seed: 5 }
    ],
    rightClouds: [
      { x: 1185, y: 218, rx: 225, ry: 64, seed: 6 },
      { x: 1385, y: 158, rx: 205, ry: 54, seed: 7 },
      { x: 1745, y: 210, rx: 250, ry: 70, seed: 8 },
      { x: 1690, y: 335, rx: 255, ry: 60, seed: 9 },
      { x: 1215, y: 355, rx: 195, ry: 48, seed: 10 }
    ],
    sunbeams: [
      [[1520, 245], [1070, 920], [1230, 920]],
      [[1520, 245], [1285, 960], [1485, 960]],
      [[1520, 245], [1535, 980], [1760, 980]],
      [[1520, 245], [835, 860], [955, 860]]
    ]
  };

  global.HEIMA = {
    createRNG,
    createNoise,
    HORSE_TX,
    hp,
    traceSmoothClosed,
    traceSmoothOpen,
    HORSE,
    SCENE
  };
})(window);
