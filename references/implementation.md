# 实现与定制

## 页面与素材

- 用 `data/site.ts` 配置双语身份、首屏文案、联系方式和可选的二维码。对外链接使用完整 URL。头像的 `portraitPoster` 应使用带透明背景的图片。可用 `mobileModel` 为小屏提供更轻的 GLB。
- `components/CharacterModel.tsx` 选取 GLB 的第一个网格并归一化尺寸。若保留自定义全息材质，建议导出一个合并网格，带 UV 和嵌入式基础色、法线及粗糙度/金属度贴图。用自己的模型后，在真实光照及低性能设备上检查效果。
- `data/projects.ts` 提供项目、分类和精选顺序。每项详情由同一份项目数据渲染，分享地址使用 `?project=<id>`。`stillOnly` 用于纯静帧案例，`orientation: "portrait"` 用于竖版。页面单独区分预览与完整版。单张图片可直接使用 WebP；若使用 JPG/PNG，准备同名 `.webp`、`-sm.webp`、`-lg.webp` 供响应式显示。
- `data/life.ts` 配置照片隧道，`wide` 标识横构图。相同场景接受自动播放、拖拽、方向键和点击放大。当关掉系统动画时，默认暂停自动播放。

新增分类时，同时更新 `lib/types.ts` 中的 `CategoryId` 联合类型和 `data/projects.ts` 中的分类列表。仅修改显示名称时可保留原有 ID。

## 动效位置

| 内容 | 入口 |
| --- | --- |
| 3D 头像与粒子扰动 | `components/Hero.tsx`、`components/HologramSurface.tsx` |
| 精选、环形浏览、分类 | `components/WorkSection.tsx`、`components/CoverRibbon.tsx`、`components/ArchiveOrbit.tsx` |
| 点按涟漪与鱼群 | `components/ChapterPassage.tsx`、`lib/chapterWater.ts`、`lib/lightFish.ts`、`lib/waterOptics.ts` |
| 星空与照片隧道 | `components/LifeSpace.tsx`、`lib/lifeScene.ts`、`lib/lifeStars.ts` |
| 滚动骑行与页底挥手 | `components/Navbar.tsx`、`components/DockCyclist.tsx` |

水下效果的底图与反光图应尽量使用相同画幅。花瓣图集为横向排列的四个透明方形单元。换素材时还要同时检查前景对比度、画面裁切和可点击区域，避免大图压住标题与按钮。

## 发布前走查

桌面从首页走到联系页，检查封面、详情、上一个作品、退出、语言切换、螺旋/网格和骑手挥手。手机检查菜单、详情关闭、视频播放与照片隧道拖拽。用浏览器的减少动态效果设置再走一遍。检查生产响应、封面和 GLB 请求、视频 Range 响应，以及以仓库子路径访问时的媒体加载。
