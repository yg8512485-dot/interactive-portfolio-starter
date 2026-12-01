---
name: interactive-portfolio-starter
description: Build or adapt a bilingual creative portfolio from the bundled Next.js starter. Use for a portfolio with a 3D hero, work details, a spiral and grid archive, interactive water and light-fish transitions, a starfield photo tunnel, and a scroll-driven dock mascot. Use the visitor's own identity and assets when personalizing.
---
# Interactive portfolio starter

Start from [the bundled application](assets/starter/). To use the included GitHub Pages workflow, retain the package layout and edit the app in `assets/starter/`. For a standalone app, copy the directory contents and the root `LICENSE` into the user's project. For an existing site, first inspect its data, routes, and asset ownership and apply only the requested pieces.

## Personalize

1. Set the brand, bilingual text, `seo.shareImage`, hero poster and optional GLB in `data/site.ts`. Replace the icon at `app/icon.svg` and review the public contact note. Use an empty `hero.reel` to hide the showreel button. Leave email, links and QR entries empty until the user supplies public details. Put approved files under `public/` and use root-relative paths such as `/media/cover.webp`.
2. Replace fictional projects in `data/projects.ts`. Set `selectedWorkIds` in display order, keep category keys consistent, and give each case stable IDs and truthful role descriptions. Use the portrait flag for vertical films and a separate poster for each film. Prefer WebP for a single still.
3. Replace `data/life.ts` with the user's approved images, bilingual captions and orientation. Keep at least one image when using the tunnel. Keep a still hero fallback even when a GLB is supplied. For model and motion details, read [the build notes](references/implementation.md).
4. Use the supplied original procedural media for demos. Personal case studies, head models, photos, contact links and QR codes belong in the user's project only. Scan the source and static output if making a shareable template. [Demo media provenance](references/demo-media.md)

## Verify and publish

Run `npm ci --ignore-scripts` and `npm run build:static` in the copied app directory. Use `npm run serve:static` and check the desktop and phone entry, bilingual navigation, project playback and close behavior, archive modes, photo inspection, and the cyclist reaching the end. Confirm the hero shows a still if the model fails to load. With reduced motion, check the paused photo tunnel and static dock pose. See [publication steps](references/deployment.md) for root hosts and GitHub Pages.

Publish to the repository, account and audience the user authorizes. When the user wants both a personal site and an open-source starter, prepare the starter from a new tree containing only the reusable code and demo assets.
