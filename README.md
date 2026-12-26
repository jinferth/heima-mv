# 《黑马》李荣浩 — 纯代码像素游戏风 MV（The Dark Horse Pixel-Art MV）

> 100% 纯代码（HTML5 Canvas 2D + Node.js + Headless Chrome + FFmpeg `image2pipe`）打造的 **1920×1080 @ 30fps** 像素游戏风 MV，献给李荣浩《黑马（The Dark Horse）》。

![v5 照片彩蛋全览](qc_v5_easter_eggs.png)

## ✨ 作品亮点

- **严格像素游戏美学（Style 1）**：统一 `480×270` 逻辑画布 ×4 整数倍最近邻放大（`imageSmoothingEnabled = false`），全片严格限定 **32 色大师色板**，天空/光影/淡出全程采用 Bayer 4×4 抖动点阵，杜绝混像素（Zero Mixels）与浮夸霓虹。
- **独立模块化角色引擎（`character.js`）**：
  - 完整复刻 **6 套演唱会舞台妆造 + 1 套日常灰卫衣造型**，外加「黑马图腾」与「小白熊伙伴」；
  - 连续无缝像素肢体 `chainLimb`（零木偶关节黑缝）、真实头身比例 `5×6px` 中景手与柔边斜角指节特写手；
  - **3/4 微斜顺向 8 帧自然步态**（步幅与背景滚速物理锁死，零螃蟹横移与滑步）+ 立体正脸与蓬松红发层次。
- **76 镜电影级分镜与「黑马」世界巡回演唱会 5 机位舞美（`mv_engine.js` / `mv_shots.js`）**：
  - 还原「黑马镇」建筑剪影、巨型黑马雕塑、升降延伸 T 台、低角返听音箱仰拍、45° 乐队喷火柱、荧光海干冰烟雾与暗场单束追光；
  - 混合方案 4 丝滑像素转场（甩镜速度线、斜角追光扫屏、翻滚干冰云雾、聚光虹膜、10 阶 Bayer 4×4 溶解）。
- **破次元高清照片彩蛋系统（`mv_photos.js`）**：
  - 原生 1080p 图层融合 12 张演唱会与写真彩蛋（自动黄金人像裁切避开水印）：书桌红丝带拍立得、雨夜小屋与星河绿藤秋千、副歌舞台左右 LED 翼屏、**`03:22` 8 拍 6 套变装真人拍立得同框**、**`03:28` 抱小白熊合照**，以及**片尾破晓 Ending Pose 后的 3.1 秒黑幕 12 图拍立得纪念墙**。
- **零磁盘膨胀流式渲染与 FFmpeg 质检（`render_mv.mjs`）**：
  - 6 进程 Headless Chrome + `image2pipe` 直推 FFmpeg（`H.264 High CRF 17 + AAC 320k`），全片 7,161 帧；
  - EBU R128 集成响度实测与原曲完全一致（`-8.20 LUFS`，`|ΔI| = 0.00 LU`），全 43 句歌词严格置顶锁定在底部 `120px` 安全区。

## 🖼️ 视觉预览

| 角色设定三视图与动作表 | v4 步态与手部 2× 放大验图 |
| :---: | :---: |
| ![角色设定图](character_sheet.png) | ![步态与手部放大验图](qc_v4_walk_hands.png) |

| 全片 76 镜分镜总览 | 成片全 43 句歌词 FFmpeg 抽帧终检 |
| :---: | :---: |
| ![分镜总览](storyboard.png) | ![43句歌词终检](qc_lyrics_verify.png) |

## 📁 项目结构

```text
heima-mv/
├── heima_mv.mp4              # 最终导出 1920×1080 @ 30fps 成片（37.7 MB）
├── character.js              # 独立像素角色引擎（6+1 妆造、无缝肢体、中景/特写手、3/4 步态）
├── mv_engine.js              # 480×270 场景舞美与微距道具绘制引擎
├── mv_shots.js               # 全片 76 镜时间轴剧本与动作编排（S01–S76）
├── mv_photos.js              # 1920×1080 原生高清拍立得 & 舞台 LED 照片彩蛋引擎
├── mv_transitions.js         # 统一单画布渲染、像素转场与置顶 120px 字幕层
├── mv_player.html            # 浏览器预览 / 多模式 QC 验图 / Worker 流式渲染页
├── render_mv.mjs             # Node.js 多进程 Headless Chrome + FFmpeg 渲染脚本（支持 --resume）
├── lyrics.srt                # 精校 43 句时间轴歌词字幕
├── song.md                   # 卡① 音乐节拍、结构与能量曲线分析文档
├── storyboard.md             # 卡④ 76 镜分镜剧本与 75 处转场设计文档
├── photos/                   # 12 张去重彩蛋原图（p01.jpg–p12.jpg）
├── styles/                   # 卡② 5 种候选画风样图与风格规范
└── qc_*.png                  # 关键帧、步态、彩蛋与全歌词 FFmpeg 验收拼图
```

## 🚀 本地预览与重新渲染

环境依赖：**Node.js 20+**、**Google Chrome**、**FFmpeg**。

```bash
# 1. 生成多镜头头/中/尾 QC 质检图
node render_mv.mjs --qc

# 2. 生成 v4 步态与手部 2× 放大验图
node render_mv.mjs --qc-v4

# 3. 生成 v5 照片彩蛋全览验图
node render_mv.mjs --qc-v5

# 4. 启动 6 进程 Headless Chrome + FFmpeg image2pipe 导出完整 1080p MP4
# （注意：重新渲染前请在 render_mv.mjs 中配置本地 AUDIO_MP3 与 CHROME 路径）
node render_mv.mjs --render

# 5. 如渲染中断，可复用已完成分片继续断点续渲
node render_mv.mjs --resume
```

## 📊 成片实测参数

- **分辨率 / 帧率**：`1920×1080` @ `30 fps`（`yuv420p`，`H.264 High CRF 17`）
- **时长 / 总帧数**：`03:58.7`（`7,161` 帧）
- **音频规格**：`AAC 320 kbps` · `44.1 kHz` · 立体声
- **响度一致性（EBU R128）**：`-8.20 LUFS`（`|ΔI| = 0.00 LU`）
