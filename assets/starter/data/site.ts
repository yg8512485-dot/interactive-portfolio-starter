import type { SiteConfig } from "@/lib/types";

export const site: SiteConfig = {
  brand: "FORM STUDIES",
  brandFull: "FORM STUDIES · 形态练习",
  seo: {
    shareImage: "/demo/social-card.jpg",
    title: { en: "Form Studies — Visual Portfolio", zh: "形态练习 · 视觉作品集" },
    description: {
      en: "A sample collection of motion, environments, and image studies.",
      zh: "收录动态影像、三维场景和图像实验的示例作品集。",
    },
  },
  hero: {
    eyebrow: "FORM STUDIES",
    titleLines: { en: ["FORM STUDIES"], zh: ["形态练习"] },
    subtitle: { en: "Motion, environments, and visual experiments", zh: "动态影像、三维场景与视觉实验" },
    meta: "Motion · Space · Image",
    video: "",
    backgroundCover: "/demo/hero.webp",
    cover: "/demo/hero.webp",
    reel: "/demo/reel.mp4",
    portraitPoster: "/demo/avatar.webp",
    model: "/demo/robot.glb",
    mobileModel: "/demo/robot.glb",
  },
  about: {
    name: { en: "Form Studies", zh: "形态练习" },
    role: { en: "Visual development and motion design", zh: "视觉开发与动态设计" },
    bio: {
      en: "Form Studies is a sample portfolio of imagined environments, abstract motion, and small image experiments. Each study uses light, scale, or rhythm to explore a single visual idea.",
      zh: "形态练习是一份示例作品集，收录虚构场景、抽象动画和图像实验。每项练习围绕一个视觉想法展开，尝试用光线、尺度或节奏把它表现出来。",
    },
    philosophy: {
      en: "Start with a limited set of shapes. Change one element at a time so its effect on the composition is easy to see.",
      zh: "从几种基本形体出发，每次只调整一个元素，观察它如何改变整体构图。",
    },
    directions: [
      {
        index: "01",
        title: { en: "Motion studies", zh: "动态练习" },
        description: { en: "Use pauses and repetition to give a short sequence a distinct rhythm.", zh: "用停顿与重复，为简短的画面序列建立节奏。" },
      },
      {
        index: "02",
        title: { en: "Spatial studies", zh: "空间练习" },
        description: { en: "Explore how changes in viewpoint and lighting alter the scale of a set.", zh: "观察机位和光线如何改变场景的尺度感。" },
      },
      {
        index: "03",
        title: { en: "Image systems", zh: "图像系统" },
        description: { en: "Build related frames around a shared palette, texture, or shape.", zh: "用统一的色板、质感或形态组织一组画面。" },
      },
    ],
    skills: ["Motion design / 动态设计", "Visual development / 视觉开发", "Lighting / 灯光", "Compositing / 合成"],
  },
  contact: {
    emails: [],
    socials: [],
    qr: [],
    note: {
      en: "This is a demo portfolio. Add a contact email in the site settings before publishing.",
      zh: "这是示例作品集。发布前请在站点配置中填写联系邮箱。",
    },
  },
};
