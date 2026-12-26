# 《黑马》MV 美术风格定调样图档案（卡②）

## 一、统一开场构图与色温规范（对应 `song.md` `00:00–00:19`）

- **画面内容**：低角度 16:9 电影广角。右前景岩石崖坡上，一匹黑马迎风跃步昂首，颈部系着刚刚挣断、随风飘散的麻绳残段；左侧远景为冷雨阴云笼罩的规整灰冷村庄与屋檐（隐喻“能躲雨的屋檐 / 大众语言 / 世俗规训”）；右上方厚云撕开破晓云隙天光，倾泻暖金光束照亮前方辽阔草原（隐喻“事外桃源”），苍穹顶部保留深青暮色与微弱晨星（埋下“遥望着星河”的伏笔）。
- **核心色温对比（避开深黑霓虹与紫色渐变）**：
  - **冷现实（左）**：低饱和石板青灰 `#2B3E4F` / `#526778` / `#8B9AA6` + 阴雨冷雾。
  - **暖桃源（右）**：破晓琥珀金 `#F2B352` / 陶土赭橘 `#DF8843` / 奶油晨光 `#FFF3D1`。
  - **主体锚点**：深炭黑曜石马身 `#1B202A` + 迎光侧高对比熔金轮廓光（Rim Light）`#FFD378`。
- **代码实现**：全部 5 种画风均由纯 HTML5 Canvas 2D 代码基于统一场景骨架 [scene_data.js](file:///C:/Users/%E8%91%A3%E5%B8%85/.gemini/antigravity/scratch/heima-mv/styles/scene_data.js) 生成并输出 `1920×1080` 无损 PNG（零图像生成模型）。

---

## 二、5 种画风样图与技术参数

| 编号 | 画风名称 | 1920×1080 样图 | 源码 | 核心工艺与动画规范 |
| :---: | :--- | :--- | :--- | :--- |
| 1 | 像素游戏风 | [01_pixel_game.png](file:///C:/Users/%E8%91%A3%E5%B8%85/.gemini/antigravity/scratch/heima-mv/styles/01_pixel_game.png) | [01_pixel_game.html](file:///C:/Users/%E8%91%A3%E5%B8%85/.gemini/antigravity/scratch/heima-mv/styles/01_pixel_game.html) | 严格 `320×180` 逻辑画布 ×6 整数倍放大（`imageSmoothingEnabled = false`），实测严格 28 色、零混像素（`zero_mixels_6x6 = True`），Bayer 4×4 点阵抖动；后续动画以 8–12fps 逐帧换画、禁止浮点旋转补间。 |
| 2 | 纸艺拼贴绘本 | [02_paper_collage.png](file:///C:/Users/%E8%91%A3%E5%B8%85/.gemini/antigravity/scratch/heima-mv/styles/02_paper_collage.png) | [02_paper_collage.html](file:///C:/Users/%E8%91%A3%E5%B8%85/.gemini/antigravity/scratch/heima-mv/styles/02_paper_collage.html) | 旧报纸栏线与细纤维色卡纸底纹、手撕毛边与白色剪纸留边、按景深分层的多级定向投影、绘本中缝压痕；后续动画 8–12fps 全局 1–2px 纸片微抖动（Boil）。 |
| 3 | 蜡笔手绘绘本 | [03_crayon_storybook.png](file:///C:/Users/%E8%91%A3%E5%B8%85/.gemini/antigravity/scratch/heima-mv/styles/03_crayon_storybook.png) | [03_crayon_storybook.html](file:///C:/Users/%E8%91%A3%E5%B8%85/.gemini/antigravity/scratch/heima-mv/styles/03_crayon_storybook.html) | 冷压水彩纸颗粒基底、湿画法冷暖天空晕染、带纸纹留白的多向蜡笔/油画棒笔触、柔和手抖炭笔描边与暖色晨光泛晕。 |
| 4 | 赛璐璐手绘动画 | [04_cel_anime.png](file:///C:/Users/%E8%91%A3%E5%B8%85/.gemini/antigravity/scratch/heima-mv/styles/04_cel_anime.png) | [04_cel_anime.html](file:///C:/Users/%E8%91%A3%E5%B8%85/.gemini/antigravity/scratch/heima-mv/styles/04_cel_anime.html) | 厚涂水粉体积感背景云层与冷雨雾景深、清晰墨线与硬边三阶赛璐璐明暗色块、强烈逆光熔金轮廓线、35mm 赛片光晕与微胶片颗粒。 |
| 5 | 混合画风 | [05_mixed_media.png](file:///C:/Users/%E8%91%A3%E5%B8%85/.gemini/antigravity/scratch/heima-mv/styles/05_mixed_media.png) | [05_mixed_media.html](file:///C:/Users/%E8%91%A3%E5%B8%85/.gemini/antigravity/scratch/heima-mv/styles/05_mixed_media.html) | 左侧冷现实采用斜向手撕旧报纸+孔版网点拼贴，右侧旷野爆发粗粝油画棒笔触，主角黑马以高对比赛璐璐锐利孤影+错版白底与枯笔墨痕突出视觉统治力。 |
