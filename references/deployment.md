# 部署静态站点

## 独立域名或根目录托管

在应用根目录运行：

```sh
npm ci --ignore-scripts
NEXT_PUBLIC_SITE_URL=https://example.com npm run build:static
npm run serve:static
```

将 `out/` 作为静态发布目录。使用 Vercel 时把项目 Root Directory 设为应用目录，使用提供的 `vercel.json` 配置。用独立域名时，把 `NEXT_PUBLIC_SITE_URL` 设为域名根地址。网站不依赖服务器接口。静态服务需要支持目录首页和 404，并给 MP4 正确的 MIME 类型及 Range 支持。可对带哈希的资源使用长缓存，入口 HTML 用短缓存。

## GitHub Pages

1. 克隆或 fork 包含 `.github/workflows/pages.yml` 的仓库。到本仓库的 **Settings → Pages**，将 *Source* 设为 **GitHub Actions**。
2. 在 **Actions → Publish demo to GitHub Pages** 选择 **Run workflow**。之后推送默认 `main` 分支会自动运行。
3. 工作流读取 GitHub Pages 的 origin 与 base path，并把构建产物 `assets/starter/out/` 发到 Pages。
4. 在部署记录打开生成网址。直达作品详情和关于区，再检查封面、字体、MP4、GLB 和水下过场请求。

如果已将应用移到新仓库根目录，将本包的 `.github/workflows/pages.yml` 复制到新仓库相同位置。把 `cache-dependency-path` 改成 `package-lock.json`，删除两个 `working-directory: assets/starter`，把上传目录改成 `out`。

手动验证仓库子路径时：

```sh
NEXT_PUBLIC_SITE_URL=https://example.github.io NEXT_PUBLIC_BASE_PATH=/my-portfolio npm run build:static
NEXT_PUBLIC_BASE_PATH=/my-portfolio npm run serve:static
```

打开 `http://127.0.0.1:3112/my-portfolio/`。对自定义域名或账户根站点，通常无需 base path。

[GitHub Pages 发布配置](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
