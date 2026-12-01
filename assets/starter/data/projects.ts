import type { Category, CategoryId, Localized, Project } from "@/lib/types";

const L = (zh: string, en: string): Localized => ({ zh, en });
const frame = (src: string, zh: string, en: string) => ({ src, caption: L(zh, en) });

export const CATEGORIES: Category[] = [
  {
    id: "character", index: "01", name: L("角色与动作", "Character & Motion"),
    subtitle: L("形态与动作", "Shape and movement"),
    description: L("研究简化形态如何通过动作表达性格。", "How simplified shapes express character through movement."),
  },
  {
    id: "ai-animation", index: "02", name: L("生成式影像", "Generative Imagery"),
    subtitle: L("图像生成", "Image generation"),
    description: L("围绕统一的构图和色彩约束，探索生成图像。", "Generated images explored within a shared composition and palette."),
  },
  {
    id: "blender-worlds", index: "03", name: L("三维场景", "3D Environments"),
    subtitle: L("空间与光线", "Space and light"),
    description: L("用材质、光线和机位塑造虚构空间。", "Imagined places shaped by materials, lighting, and viewpoint."),
  },
  {
    id: "experimental", index: "04", name: L("视觉实验", "Visual Experiments"),
    subtitle: L("构图与材质", "Composition and material"),
    description: L("从简单的构图或材质规则出发，尝试不同的图像效果。", "Small image studies built around a single compositional or material rule."),
  },
  {
    id: "social", index: "05", name: L("社媒视觉", "Social Visuals"),
    subtitle: L("屏幕版式", "Screen layouts"),
    description: L("以手机屏幕为主要阅读场景的版式设计。", "Graphic layouts designed to be read on a phone screen."),
  },
];

export const selectedWorkIds = ["pivot-pause", "room-of-intervals", "vertical-drift"];

export const projects: Project[] = [
  {
    id: "pivot-pause", index: "01", title: L("转身与停顿", "Pivot and Pause"),
    category: "character", year: "—", orientation: "landscape",
    cover: "/demo/project-01.webp", preview: "/demo/reel.mp4",
    videos: [{ src: "/demo/reel.mp4", poster: "/demo/project-01.webp", label: L("示例短片", "Sample film") }],
    summary: L("一组抽象形体的转向与停顿练习。", "An abstract motion study built around turns and pauses."),
    role: L("示例职责 · 动态设计与合成", "Sample role · Motion design and compositing"),
    description: L("短片围绕一个简单的转向动作展开，通过改变停顿的长短，观察同一动作如何带来不同的节奏。", "The film repeats a simple turn with pauses of different lengths. The timing gives the same action a different rhythm each time."),
    concept: L("固定形体和镜头，把注意力留给动作间的停顿。", "Keep the shapes and viewpoint steady so the pauses carry the sequence."),
    process: [L("绘制动作节拍", "Sketch the beats"), L("调整关键帧与停顿", "Adjust keyframes and holds"), L("合成画面", "Composite the sequence")],
    images: [frame("/demo/frame-01.webp", "辅助图 · 形态练习", "Companion image · Form study"), frame("/demo/frame-02.webp", "辅助图 · 色彩变体", "Companion image · Palette variation")],
    featured: true, isPlaceholder: true, span: "wide",
  },
  {
    id: "room-of-intervals", index: "02", title: L("间距之室", "Room of Intervals"),
    category: "blender-worlds", year: "—", orientation: "landscape",
    cover: "/demo/project-02.webp", videos: [], stillOnly: true,
    summary: L("用重复体块和间距建立空间尺度。", "Repeating volumes establish a sense of scale through spacing."),
    role: L("示例职责 · 场景搭建与灯光", "Sample role · Set building and lighting"),
    description: L("一间虚构的展室由重复体块组成。固定观察角度后，通过调整间距和阴影，找到清晰的空间层次。", "Repeated volumes form an imagined exhibition room. With a fixed viewpoint, spacing and shadow give the scene depth."),
    concept: L("只改变体块之间的距离，观察这一变化如何影响空间感。", "Vary the distances between volumes to see how spacing changes the room."),
    process: [L("搭建基础体块", "Block out the volumes"), L("比较间距和光照", "Compare spacing and lighting")],
    images: [frame("/demo/project-02.webp", "展室构图", "Room composition"), frame("/demo/frame-03.webp", "辅助图 · 空间练习", "Companion image · Spatial study")],
    featured: true, isPlaceholder: true, span: "normal",
  },
  {
    id: "vertical-drift", index: "03", title: L("纵向漂移", "Vertical Drift"),
    category: "ai-animation", year: "—", orientation: "portrait",
    cover: "/demo/project-03.webp", videos: [], stillOnly: true,
    summary: L("以竖幅构图研究形体之间的留白。", "A vertical image study of the gaps between forms."),
    role: L("示例职责 · 影像构图与选图", "Sample role · Image composition and selection"),
    description: L("在窄幅画面中排列多个视觉重心，再通过留白引导视线从上往下移动。", "Several points of interest are arranged in a narrow frame. The gaps guide the eye down the composition."),
    concept: L("让留白决定视线的移动节奏。", "Use negative space to set the pace of the composition."),
    process: [L("确定竖幅和重心分布", "Set the portrait crop and visual anchors"), L("筛选轮廓清晰的方案", "Select compositions with distinct silhouettes")],
    images: [frame("/demo/project-03.webp", "竖幅图像", "Portrait composition")],
    featured: true, isPlaceholder: true, span: "tall",
  },
  {
    id: "soft-registration", index: "04", title: L("柔边套印", "Soft Registration"),
    category: "experimental", year: "—", orientation: "landscape",
    cover: "/demo/project-04.webp", videos: [], stillOnly: true,
    summary: L("通过图层偏移研究边缘与色彩重叠。", "An exercise in edges and overlapping colors using offset layers."),
    description: L("同一组形状以不同透明度叠放，微小的错位在边缘产生新的颜色与轮廓。", "Layers of the same shapes overlap at different opacities. Small shifts reveal new colors and edges."),
    concept: L("用微小偏移产生新的形态。", "Use a small shift to reveal a new form."),
    process: [L("建立图层", "Create the layers"), L("比较偏移和透明度", "Compare offsets and opacities")],
    images: [frame("/demo/project-04.webp", "重叠构图", "Overlapping composition")],
    featured: false, isPlaceholder: true,
  },
  {
    id: "small-screen-series", index: "05", title: L("小屏系列", "Small Screen Series"),
    category: "social", year: "—", orientation: "landscape",
    cover: "/demo/project-05.webp", videos: [], stillOnly: true,
    summary: L("面向移动端浏览的一组图形版式。", "A set of graphic layouts for mobile browsing."),
    description: L("用固定的边距和图形比例统一系列，每一张都保留一个清晰的阅读重心。", "Shared margins and proportions tie the layouts together. Each one has a clear focal point at phone size."),
    concept: L("建立可复用的版式，适应不同长度的内容。", "Make a reusable layout that can hold different amounts of content."),
    process: [L("定义网格", "Define the grid"), L("以手机尺寸检查识别度", "Check legibility at phone size")],
    images: [frame("/demo/project-05.webp", "系列版式", "Series layout")],
    featured: false, isPlaceholder: true,
  },
  {
    id: "low-angle-light", index: "06", title: L("低角度光线", "Low-Angle Light"),
    category: "blender-worlds", year: "—", orientation: "landscape",
    cover: "/demo/project-06.webp", videos: [], stillOnly: true,
    summary: L("将低角度光线投向简化场景，观察明暗分布。", "A simplified set illuminated by a low-angle light source."),
    description: L("简化场景中的构件和材质，以低角度光线勾勒表面和远近关系。", "A low light source describes surfaces and depth across a set with simple geometry and materials."),
    concept: L("用一束光建立多个明暗层次。", "Build several tonal layers from a single light source."),
    process: [L("搭建场景轮廓", "Block out the space"), L("比较光源角度", "Compare light angles")],
    images: [frame("/demo/project-06.webp", "场景灯光", "Environment lighting")],
    featured: false, isPlaceholder: true,
  },
];

export const featuredProjects = projects.filter((project) => project.featured);

export function projectsByCategory(id: CategoryId): Project[] {
  return projects.filter((project) => project.category === id);
}

export function getProject(id: string | null | undefined): Project | undefined {
  return id ? projects.find((project) => project.id === id) : undefined;
}

export function categoryById(id: CategoryId): Category {
  return CATEGORIES.find((category) => category.id === id) ?? CATEGORIES[0];
}
