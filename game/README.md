# Desktop development

Crown & Cinder is a single-player Windows x64 game built with Electron and chess.js. The interface, artwork, fonts, engine and coaching are local. Start with the [player guide](Start-Here.txt).

## Build

Use a full checkout of the repository. The game also reads the gallery art, shaders and scene geometry in the parent directory. Use a recent Node.js 22 or 24 installation with npm. From this directory run the following commands.

```sh
npm ci
npm run package
```

The output is `../dist/Crown-and-Cinder-Windows-x64.zip` and a companion `.sha256` file. Extract the entire ZIP and open **Crown & Cinder.exe**. Use `npm run package -- --dir` to leave an unpacked build only. The compiler works on Windows and Linux without a system installation of Stockfish or Electron. The portable package is unsigned.

- `npm run assets` populates `../work/vendor` for Windows. `node build/prepare.mjs linux` fetches the Linux test runtime and engine.
- `npm run build` emits the renderer and host into `../work/app` for inspection. The UI needs the desktop host to access saves and the engine.
- `npm run package:linux -- --dir` prepares a Linux x64 test app at `../dist/game-linux`.
- `npm test` runs rules, coaching, persistence and engine tests. Prepare the native assets for the current OS first so the real-engine test runs.
- `node tests/release.mjs` independently unpacks the Windows ZIP and checks its checksum, launcher, included licenses and unmodified Stockfish files.
- `npm run test:desktop` exercises the packaged desktop app with temporary profiles. This harness is intended for Linux x64 with a display or an Xvfb session. It includes graphics fallback tests, separate shader checks, scripted move sequences and a real engine. For example, use `xvfb-run -a -s "-screen 0 1920x1080x24" npm run test:desktop`. Test screenshots stay in the ignored `../work/checks` directory.

The Linux test-only launch arguments are confined to the test harness. The distributed game enables renderer sandboxing, context isolation and a restricted preload bridge. External requests from the renderer are blocked. Only explicit help actions can open the fixed project URLs in a system browser.

## How the game fits together

| Location | Contents |
| --- | --- |
| `build/prepare.mjs` | Pinned official releases and SHA-256 verification for the archives |
| `build/assemble.mjs` | Local fonts, notices, game UI and the shared rendering code |
| `build/package.mjs` | Portable desktop bundle, launcher resources and ZIP |
| `desktop/` | Window, IPC, profile recovery and one local engine process |
| `domain/` | Rules, rating, history, coaching, grades and exercises |
| `ui/` | Game views, board controls, diagrams, settings and sound effects |
| `world/` | Shared WebGL renderer and the Kingdom of Ash and Moonlit Library effects |
| `art/` | Title, icon, additional environments and character atlas |
| `tests/` | Synthetic local fixtures, chess tests and desktop interaction checks |

The game sends legal positions to the separate engine over UCI pipes. A game move takes priority over queued review requests. A search is time-, depth- and node-limited. Only one engine thread is used, with 64 MiB of hash memory. There is no pondering. During review, results are cached by search request. Closing the app terminates its own engine process.

The four opponents share Stockfish 19. Gentle and Balanced use lower Skill Level settings, shorter searches and occasional random legal moves. Expert uses UCI limit strength. Hell uses full skill with a three-second cap. Exact values are in [kingdoms.mjs](domain/kingdoms.mjs).

## Progress and review

The local rating starts at 700. Rated results use `expected = 1 / (1 + 10^((opponent − player)/400))` and a rounded `K × (score − expected)` update. K is 64 for the first ten games, 44 until game thirty and 28 afterwards. Wins and losses change the estimate by at least one point unless the 100-point floor applies. The opponent targets are estimates and have not been calibrated against a human population. A chess engine competition rating cannot be used directly as a human rating.

Ranks unlock permanently at peak ratings of 0, 800, 1000, 1200, 1400, 1650 and 1900. Each local calendar day can count once. Finish a game or solve a lesson to earn an active day. A resignation before eight half-moves counts toward rated results but does not add an active day. You start with one freeze and earn one every seven active days, up to two. Protected days keep the streak intact without increasing it.

Merlin combines Stockfish position comparisons with chess-specific rules, templates, opening recognition and a local question parser. It can explain a move by number, evaluate legal ideas and display candidate continuations. It is a limited offline coach. Review grades approximate the impact of a move using short searches. The original game stays unchanged when you explore a variation. Exercises accept equivalent immediate mates, including underpromotions, and allow comparable alternatives in personal lessons.

## Distribution notes

[Stockfish 19](https://github.com/official-stockfish/Stockfish/releases/tag/sf_19) runs unmodified as a separate executable. The whole official universal distribution is under `resources/stockfish`, including `Copying.txt`, `AUTHORS`, `Top CPU Contributors.txt`, `src`, `scripts` and `wiki`. See the [sf_19 source](https://github.com/official-stockfish/Stockfish/tree/sf_19) and [matching network](https://tests.stockfishchess.org/api/nn/nn-1a298aa575a0.nnue). The network is embedded in the engine and loaded locally. Stockfish is distributed under GNU GPLv3, with the upstream acknowledgement for Leela Chess Zero data under ODbL.

The root of the game folder includes Electron and Chromium license files. `resources/app/Notices.txt` gives the chess.js, Lucide and font licenses. See the [Fishtest assessment](FISHTEST.md) before considering further integration. Build artifacts, downloaded dependencies, test profiles and private game histories are excluded from version control.
