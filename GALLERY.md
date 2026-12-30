# Crown & Cinder · Three realms gallery

A fantasy chess scene gallery for Windows and modern desktop browsers. Visit three realms, choose a knight and switch between the empty landscape, an encounter and a chess position. The gallery runs locally and needs no account, server or network connection.

![Whispering Wood in the offline scene gallery](preview/Gallery.webp)

## Open the gallery

Download the source or clone the repository. With a recent version of [Node.js](https://nodejs.org/) installed, run the following command from the project folder.

```sh
node tools/build.cjs
```

Open **dist/Crown-and-Cinder-Three-Realms.html** in Edge, Chrome or Firefox. The build uses only Node’s built-in modules. After building, you can copy just the HTML file to another computer.

## Explore the realms

| Realm | Opponent | Motion |
| --- | --- | --- |
| [Whispering Wood](preview/01-Whispering-Wood.webp) | Pip · Gentle | Waterfalls, a turning waterwheel, tumbling oak leaves, sunbeams and lanterns |
| [Highspire Citadel](preview/02-Highspire-Citadel.webp) | Ser Aldric · Balanced | Wind-blown banners, drifting clouds, waterfalls, swallows and glints of sunlight |
| [Celestial Observatory](preview/03-Celestial-Observatory.webp) | Lyra · Expert | A rotating armillary sphere, auroras, meteors and starlight |

**Scenery** shows the environment alone. **Encounter** brings both characters onto their platforms. **Match** adds an illustrated position with White to move. The diagrams preview the Italian Game, the Queen’s Gambit Declined and the Sicilian Defence. The gallery is an art preview. For playable chess and coaching, see the [desktop game](game/README.md).

Use **Your evolution** to try the Apprentice, Squire, Knight, Royal Knight, Paladin, Celestial Knight or Eternal Champion. Once you choose a rank it follows you across realms. Each realm remembers its own motion switches until you close the file. Choose Scenery or Encounter for an unobstructed view of the centre of the scene.

- Press **1**, **2** or **3** to change realms and **F** for full screen.
- Use the playback control or press **Space** with the scene focused. Drag the timeline to pause at any point in the 24-second loop.
- Select the download icon to save the displayed frame as a 1672 × 941 PNG.

WebGL 2 provides animation. Reduced-motion preferences start the gallery paused. If graphics acceleration is unavailable, a still view retains the rank picker, view selection and PNG export.

## Artwork and motion

The scene plates and transparent character atlases were generated with OpenAI image tools from the project’s original art direction and character sheets. The animated layers are drawn in code. The cast and chess interface stay still.

| Location | Contents |
| --- | --- |
| [assets/realms](assets/realms) | Three unoccupied, full-resolution environment plates |
| [assets/cast](assets/cast) | Three transparent atlases with seven player evolutions and three opponents |
| [assets/ui](assets/ui) | Detached chessboards, nameplates and the embroidered banner texture |
| [src/realms.js](src/realms.js) | Character crop rectangles, foot anchors, stage positions and scene metadata |
| [src](src) and [shaders](shaders) | Gallery controls, geometry, sky and waterfall masks, WebGL 2 materials and effects |
| [tools](tools) | Build, verification, vector artwork and offline recording tools |

The renderer uses the same time and geometry for the viewer and recording tools. A cloth mesh hangs from each fixed rail. The armillary sphere uses projected brass rings and gemstone facets. Leaves turn in three dimensions as they fall. The moving layers render behind the actors, and the chessboard draws last.

## Development

Run `node tools/check.cjs` for the dependency-free tests. They check texture dimensions, character placements, drawing order and the loop phase.

The following optional tools use the development packages in `package.json`. Install them with `npm install` for these workflows.

- Run `npx playwright install chromium`, then `node tools/verify-browser.cjs` after building. You can set `CHROMIUM` to an existing Chromium executable. The tests disable networking and exercise the gallery at desktop, tablet and phone sizes.
- Run `node tools/draw-ui.cjs` to regenerate the boards and flag. The diagrams use the project's own SVG chess pieces. The supplied PNGs already contain the typography.
- To record all nine loops on Linux, install Bash, FFmpeg with libx264, g++ and Mesa EGL/OpenGL. Run `bash tools/record.sh`, then `bash tools/showcase.sh` to make the 54-second reel. The title cards use P052 and DejaVu fonts.
- Run `node tools/verify-video.cjs` to check every loop in `work/loops`. Recordings use silent H.264 at 30 fps and crop the bottom pixel to produce an even 1672 × 940 frame for YUV 4:2:0 playback.

Generated files go in `dist/` and `work/`. Both directories are ignored by Git.
