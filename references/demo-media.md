# Demo media provenance

The bundled demo artwork, avatar, robot, motion reel and chapter-transition textures were created for the starter by [the demo media generator](../assets/starter/scripts/generate-demo-assets.mjs). The generator starts from geometric shapes, mathematical curves, deterministic noise, and a manually chosen color palette. It builds the robot from basic meshes with small procedural texture maps and animates original demo stills for the silent reel. It uses Sharp, Three.js and FFmpeg as production tools. The generated files contain no third-party media, photographs, typefaces, model downloads, sample audio, or materials from the originating portfolio. The tools and their source files are separate from the generated media.

To regenerate, install FFmpeg with the H.264 encoder in addition to the locked app dependencies, then run from `assets/starter/`:

```sh
node scripts/generate-demo-assets.mjs
```

To use an existing dependency installation, set `PORTFOLIO_MEDIA_NODE_MODULES` to that `node_modules` directory. To use an installed FFmpeg binary, set `PORTFOLIO_MEDIA_FFMPEG` to its executable path. The generator writes its named demo and water assets and leaves any other public files in place.
