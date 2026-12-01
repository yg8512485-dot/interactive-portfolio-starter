# Interactive Portfolio Starter

双语互动作品集模板，以及可以直接复用的 Codex Skill。用你自己的作品和身份资料替换示例后，即可部署为静态网站。

- 首页支持可互动的 3D 模型和静态海报。
- 作品区包含精选卡片、环形浏览、螺旋与网格档案、可深链接的详情。
- 章节间使用点击触发的水波和鱼群，关于页提供带星空背景的照片隧道。
- 桌面底栏的小骑手随滚动前进，在页底挥手。

## 本地运行 · Local preview

Requires Node.js 22 and npm. From a local copy of this repository:

```sh
cd assets/starter
npm ci --ignore-scripts
npm run build:static
npm run serve:static
```

打开 `http://127.0.0.1:3112/`。开发时可用 `npm run dev`，默认端口是 3000。

## 替换内容与部署 · Customize and deploy

| 内容 | 文件 |
| --- | --- |
| 品牌、简介、联系方式、头像 | `assets/starter/data/site.ts` |
| 作品数据、分类、精选顺序 | `assets/starter/data/projects.ts` |
| 关于页图片与标题 | `assets/starter/data/life.ts` |
| 界面文字 | `assets/starter/data/i18n.ts` |
| 调色与排版 | `assets/starter/app/globals.css` |

可以将 `assets/starter/` 的内容和根目录的 `LICENSE` 一起复制到独立项目。静态输出位于应用的 `out/`。使用本仓库结构时，在 **Settings → Pages** 选择 **GitHub Actions**，再运行 **Publish demo to GitHub Pages**。参见[部署步骤](references/deployment.md)。

## 在 Codex 中复用 · Use with Codex

将整个仓库解压或克隆到你的技能目录中，保留文件夹名 `interactive-portfolio-starter`。在 Codex 中调用 `$interactive-portfolio-starter`，说明你要做的作品集，并提供你有权公开的素材。[查看技能](SKILL.md)

## 许可 · License

[MIT](LICENSE) 适用于本仓库的代码、文档和原创演示素材。内置字体保留各自附带的 SIL Open Font License。此仓库的素材是为示例生成的，许可范围仅覆盖本仓库实际包含的文件。[素材来源](references/demo-media.md)
