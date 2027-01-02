# Desktop development

Crown & Cinder is a single-player Windows x64 game built with Electron and chess.js. The interface, artwork, music, fonts, engine and coaching are local. Start with the [player guide](Start-Here.txt).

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
- `npm run test:endings` plays both takes of all 12 scenes through the preview and a completed rated match on the packaged Linux test app. It checks the scheduled sound at contact, the saved game and replay isolation. Use `CAPTURE_ENDINGS=1 npm run test:endings` to save frames in `../work/checks`. For a shorter pass, `node tests/endings.mjs 1 4 10` selects the Squire, Paladin and Varkos. The indexes are 0–6 for player ranks, 7–10 for rivals and 11 for the draw.
- `node tests/poses.mjs` checks 16 poses per action with the packaged desktop game. Run it after `npm run package:linux -- --dir` or `npm run package` on Windows.
- `node tests/ending-audio.mjs` holds back a decoded result cue across two takes and suspends Web Audio during a replay and a rated result. It checks for delayed playback, scoring and review access.
- `node tests/ending-frames.mjs` samples the renderer at 30 and 60 fps. It compares pixels at every shared instant, and checks the grip and tip against the joint transforms at every sample. The default canvas is 836 pixels wide. Use `FRAME_WIDTH=1672 node tests/ending-frames.mjs` for full resolution or append the same scene indexes as above. This test checks rendering consistency and does not measure real-time performance.
- `node tests/release.mjs` independently unpacks the Windows ZIP and checks its checksum, launcher, included licenses and unmodified Stockfish files.
- `npm run test:desktop` exercises the packaged desktop app with temporary profiles. This harness is intended for Linux x64 with a display or an Xvfb session. It checks the startup credit, music playback, graphics fallback, shaders, award queue, silhouettes, sheets, review dialogue, keyboard controls and scripted games with a real engine. For example, use `xvfb-run -a -s "-screen 0 2304x1380x24" npm run test:desktop`. Test screenshots stay in the ignored `../work/checks` directory.

The Linux test-only launch arguments are confined to the test harness. The distributed game enables renderer sandboxing, context isolation and a restricted preload bridge. External requests from the renderer are blocked. Only explicit help actions can open the fixed project URLs in a system browser.

## How the game fits together

| Location | Contents |
| --- | --- |
| `build/prepare.mjs` | Pinned official releases and SHA-256 verification for the archives |
| `build/assemble.mjs` | Local fonts, notices, game UI and the shared rendering code |
| `build/package.mjs` | Portable desktop bundle, launcher resources and ZIP |
| `desktop/` | Window, IPC, profile recovery and one local engine process |
| `domain/` | Rules, rating, history, coaching, grades and exercises |
| `domain/courses/` | Preset positions, authored lines, feedback and course bookmarks |
| `ui/` | Board controls, library dialogue, character sheets, award notifications and settings |
| `ui/cast/` | Sprite masks, joint positions, animation timing, held items and result effects |
| `score/` | Five local Ogg Vorbis loops and three short result cues |
| `world/` | Shared WebGL renderer and the Kingdom of Ash and Moonlit Library effects |
| `art/` | Title, icon, environments, character atlas and seven original character sheets |
| `tests/` | Synthetic local fixtures, chess tests and desktop interaction checks |

The game sends legal positions to the separate engine over UCI pipes. A game move takes priority over queued review requests. A search is time-, depth- and node-limited. Only one engine thread is used, with 64 MiB of hash memory. There is no pondering. During review, results are cached by search request. Closing the app terminates its own engine process.

The four opponents share Stockfish 19. Gentle and Balanced use lower Skill Level settings, shorter searches and occasional random legal moves. Expert uses UCI limit strength. Hell uses full skill with a three-second cap. Exact values are in [kingdoms.mjs](domain/kingdoms.mjs).

## Preset courses

[The course index](domain/courses/index.mjs) groups lessons by topic. [The shelf](ui/curriculum.mjs) renders one selected course and one exercise by default. The outline is optional. The active match, the personal retry queue and guided games stay separate from [course play](ui/course-play.mjs).

To add a lesson, give it a stable, unique ID and add it to a topic file under `domain/courses/`. Use [the Italian Game](domain/courses/openings.mjs) as an example.

1. Supply a short principle, a starting FEN or space-separated opening moves, and a line in standard algebraic notation. Start with the learner’s move and alternate with a prepared reply. End on the learner’s move.
2. Use `step` for the first decision, then `follow` for each later one. Start `follow` with one sentence explaining the opponent’s last move. Give the question, a reminder for an off-topic attempt, a hint, the explanation, one or two legal alternative moves, the diagram and any feedback for particular choices. A mate-in-one step may use `null` for the reminder because it has its own escape check.
3. Use square pairs for arrows. For example, `d6e8/threat d6b7/threat` shows a knight fork. Use `control` for a defended square, `line` for a continuation of a ray and `plan` for a move. Diagrams appear after an attempt. The move history ends at the current decision.
4. Run `node --test tests/courses.test.mjs`, rebuild the desktop package and run `node tests/courses.mjs`. Check that a legal move from another opening is described fairly. The tests check legal moves, board links, immediate mates, the lesson path, persistence, help and profile isolation.

Chess.js compiles each exercise on first use. Preset exercises teach a specific line. An equivalent immediate mate also succeeds in a mating step. A course run needs no engine search. The original ten IDs in `db.drills` retain stars and past calendar credits. `db.courses` is optional on older profiles. It stores the next lesson, the last lesson for each course, and a checkpoint per unfinished exercise with the step, use of help and whether a reply is pending. A relaunch reconstructs the board from the authored line. Only the last correct decision calls the existing completion logic. Browsing the index never changes a checkpoint.

### Exporting Merlin’s lesson script

From `game/`, run `npm run voice-script` for counts. Add `-- ../work/merlin.csv` for the authored recording sheet. Run `npm run voice-script -- --all-moves ../work/merlin-complete.csv` to include the complete response to every legal attempt at each preset decision. The two sheets overlap. Choose one for a recording project.

Add `--spoken` for a second column of English narration and its word and character counts. For example, `npm run voice-script -- --spoken --all-moves ../work/merlin-voiced.csv` keeps the original caption and its clip ID. The **Say** column reads `d6` as “D six” and `→` as “to”. The hyphen after the letter A helps English speech engines distinguish a square from an article. Audition the output on the chosen voice before a full recording run.

The exporter reads the course definitions, uses the same chess rules as the Lessons screen and never reads a save. It groups identical text, hashes the text for a stable clip ID and lists the first use and number of references. The authored sheet contains retry fragments. The full sheet replaces these with complete responses. Player-specific reviews, practice conversations, menu labels and board notation are outside both counts. This tool produces text only. Merlin’s in-game captions remain silent.

## Guided games

The review dialogue and personal challenges open an independent board in the Moonlit Library. A guided line starts at a decision in a completed game, keeps the player's original side and reconstructs the full legal prefix. The source game, PGN, active match and rating stay untouched.

- [guided.mjs](domain/guided.mjs) compares the two candidate moves with full history, follows one legal Stockfish variation for each and stops an example at a draw, mate or eight steps. A step is a single move by either side. Once the player takes over, there is no eight-step limit.
- [insights.mjs](domain/insights.mjs) uses the positions themselves to explain threats, pins, forks, replies and recaptures. The point totals describe pieces gained and lost over the illustrated steps. They exclude positional evaluation and Elo. A reply test replays the same threat only when legal.
- [guidance.mjs](ui/guidance.mjs) owns the review and play transitions. A turn token prevents an abandoned search from applying to a later position. The optional `guided` array in the version 1 profile stores one line per source game and starting index. It can resume before the engine reply or after a finished game. Hints are off on entry and after each move.
- [sequence.mjs](domain/sequence.mjs) pairs each caption with a position before or after the move, board squares and arrows. [tactics.mjs](domain/tactics.mjs) separates squares a piece controls from captures that would leave its own king in check.
- [spotlight.mjs](ui/spotlight.mjs) renders the cues on a read-only board, including Black’s orientation. It cancels playback on navigation and pauses for dialogs or a hidden window. The optional `settings.autoExplain` preference defaults to true. Turning off animation or requesting reduced motion selects manual stepping.
- [mentor.mjs](ui/mentor.mjs) opens in Focus. Details (D) shows the full text, outcome cards, optional prediction questions and replay controls. After a mistake, **Compare moves** starts another comparison from the current game. Use **Remember** to see the original position and takeaway. **What changed** connects a concrete defence or trade in the saved line to the original tactic, independent of the final result.

The first reply can follow the demonstrated line. Afterwards Merlin checks each player move using bounded local searches. If the estimated chances drop significantly or a mating opportunity changes, Merlin shows a strong reply. Otherwise he uses the source difficulty, taking immediate mate when available. Short searches vary by position and hardware. The three diamonds are a practice goal. Forced decisions and example moves earn no credit. A hinted decision or mistake breaks the current run. Takebacks rewind its history.

For focused checks run `node --test tests/guided.test.mjs tests/engine.test.mjs tests/sequence.test.mjs` and, with a packaged desktop build and display, `node tests/mentor.mjs` and `node tests/spotlight.mjs`. These cover both colours, promotions, repetition, retries, caption timing, attack and stalemate examples, live handoff and resuming saved lines with a separate active game.

## Review an animation

From `game/`, run `npm run review:poses` after `npm ci`. Open `../work/motion/Crown-and-Cinder-Motion.html` in a modern browser. Everything the viewer needs is in that file, including every character, even locked forms. It uses the game's renderer on still scenery and has no save access. To add a **Before** switch, use a separate checkout of a compatible earlier version and run `npm run review:poses -- --before /path/to/previous/game/ui`. Use a trusted checkout since this bundles its renderer code.

1. Pick a character, action, opponent and take. The left and right arrows step through 16 review times. The slider can stop anywhere between poses.
2. Switch **Effects** off and enable **Close-up**. Check the silhouette, shoulder and wrist timing, planted feet, cloth overlap and return to rest. Check both takes. A held pose is deliberate when the secondary movement still makes sense.
3. Switch the effects back on. Check that release follows the weapon, the target reacts on contact and the effects leave the board readable. **Save sheet** exports a 4 × 4 PNG of the current selection.

[pose-book.mjs](tools/pose-book.mjs) samples important beats such as the two mace contacts exactly. The 16 samples do not limit playback. The packaged `tests/poses.mjs` pass checks 110 character actions and 168 scenes, covering seven ranks, four rivals, three outcomes and two takes. It checks board crops, visible figures and weapon placement. Human review still matters for weight, timing and expression.

### Local effect art

The three sheets under [art/magic](art/magic) were made with [Wet Pixels v0.3.0-alpha.1](https://github.com/DeadInternetStudios/wet-pixels/releases/tag/v0.3.0-alpha.1), which includes [Sprite Fusion Pixel Art VFX](https://www.spritefusion.com/pixel-art-vfx). Both MIT notices are included in the game. The ordinary build uses the checked-in sheets and needs no generator or online service.

To regenerate the sheets, install Wet Pixels for Python with Pillow, set `PYTHONPATH` to the skill's `scripts` directory, then run `npm run art:spells`. On Linux or macOS you can instead point `WET_PIXELS` to your local executable wrapper. The script uses seed 19, validates the sheet grid and writes the three PNGs and their shared metadata. The game samples those cells from the action clock. [cues.mjs](ui/cast/cues.mjs) holds the release, collapse, rain and impact timing. The arena and meteor mask share [the same skyline](world/dusk/skyline.json).

## Performance and sound

Each fighter uses pivots and independent parts from the original character atlas. The renderer tracks the grip and tip of each weapon after the joints move. Checks and captures light up the item on the character’s own canvas. Full-screen effects use a separate canvas over the same animated terrain.

- [skeletons.mjs](ui/cast/skeletons.mjs) defines the atlas pivots. [joints.mjs](ui/cast/joints.mjs) articulates knees, boots, tails and cloth. [kinematics.mjs](ui/cast/kinematics.mjs) gives a grip, weapon tip and direction at any point in the action. [flight.mjs](ui/cast/flight.mjs) samples them at release, so the projectile path and sword trails survive dropped frames and seeking.
- [artifacts.mjs](ui/cast/artifacts.mjs) reads the shield and blade from the Squire and Paladin sheets once per session. [materials.mjs](ui/cast/materials.mjs) supplies the faceted crystal artwork. To inspect a scene, use `painter(canvas, rigs, mode)` with `'pose'` for the actors, `'unlit'` for the solid art or `'full'` for the normal result. Call the returned function with the same plan and a time in seconds. Canvas dimensions default to 1672 × 941 in the theatre.
- [clock.mjs](ui/cast/clock.mjs) follows the Web Audio clock. If a cue is muted, unavailable or stalled, the picture continues on elapsed time. A hidden window suspends the scene.
- [performance.mjs](ui/cast/performance.mjs) selects a take, poses both fighters and sets impact times. Each player rank and rival has two victories. Draws share two ceremonies. Defeated fighters brace, recoil and settle according to their armour and the incoming attack.
- [scene.mjs](ui/cast/scene.mjs), [heroes.mjs](ui/cast/heroes.mjs), [realms.mjs](ui/cast/realms.mjs) and [ash.mjs](ui/cast/ash.mjs) draw the effects. [foley.mjs](ui/cast/foley.mjs) adds short filtered noise bursts for weapon swings and impacts under the existing sound effects switch.
- [theatre.mjs](ui/cast/theatre.mjs) handles playback and the play hall’s **Watch endings** preview. It receives a hero, realm, outcome and take only. A completed game saves before the scene starts. Analysis can run during playback. The result card appears when the scene finishes or the player skips it, including when a canvas or sprite fails to load.

Wins and losses last 4.2 seconds. Draws last 3.8 seconds. The two takes alternate per realm and outcome. **Play endings automatically** can be switched off independently of **Animation**. The operating system’s reduced motion setting suppresses automatic scenes. Turning **Animation** off also removes manual previews and replays.

The Web Audio mixer reads only named local tracks through the preload bridge. It fades between scenes, softens the score under the result cue and suspends playback while the window is hidden. The loops last 96 seconds and use these tempos.

| Location | Theme | BPM |
| --- | --- | ---: |
| Moonlit Library | By Lanternlight | 90 |
| Whispering Wood | Acorn & Thistle | 90 |
| Highspire Citadel | Above the Clouds | 100 |
| Celestial Observatory | The Queen’s Orrery | 80 |
| Kingdom of Ash | Embers at Rest | 90 |

## Progress and review

The local rating starts at 700. Rated results use `expected = 1 / (1 + 10^((opponent − player)/400))` and a rounded `K × (score − expected)` update. K is 64 for the first ten games, 44 until game thirty and 28 afterwards. Wins and losses change the estimate by at least one point unless the 100-point floor applies. The opponent targets are estimates and have not been calibrated against a human population. A chess engine competition rating cannot be used directly as a human rating.

Ranks unlock permanently at peak ratings of 0, 800, 1000, 1200, 1400, 1650 and 1900. Each local calendar day can count once. Finish a game or solve a lesson to earn an active day. A resignation before eight half-moves counts toward rated results but does not add an active day. You start with one freeze and earn one every seven active days, up to two. Protected days keep the streak intact without increasing it.

A fresh launch selects Rated, except when resuming an active game. Existing profiles keep their saved games, preferences and coaching notes. On upgrade, an earlier decision to mute effects also mutes the new music.

Merlin combines Stockfish position comparisons, chess rules, written explanations and opening recognition. In the Moonlit Library, [dialogue.mjs](domain/dialogue.mjs) selects preset replies for the current position and checks each choice at selection time. The Journal reuses saved questions, move lines and notes. Only the live Practice coach accepts text input. The original game stays unchanged when you explore a variation.

Review grades estimate the impact of a move using short searches. Exercises accept equivalent immediate mates, including underpromotions, and allow comparable alternatives in personal lessons.

## Distribution notes

[Stockfish 19](https://github.com/official-stockfish/Stockfish/releases/tag/sf_19) runs unmodified as a separate executable. The whole official universal distribution is under `resources/stockfish`, including `Copying.txt`, `AUTHORS`, `Top CPU Contributors.txt`, `src`, `scripts` and `wiki`. See the [sf_19 source](https://github.com/official-stockfish/Stockfish/tree/sf_19) and [matching network](https://tests.stockfishchess.org/api/nn/nn-1a298aa575a0.nnue). The network is embedded in the engine and loaded locally. Stockfish is distributed under GNU GPLv3, with the upstream acknowledgement for Leela Chess Zero data under ODbL.

The root of the game folder includes Electron and Chromium license files. `resources/app/Notices.txt` gives the chess.js, Lucide and font licenses. See the [Fishtest assessment](FISHTEST.md) before considering further integration. Build artifacts, downloaded dependencies, test profiles and private game histories are excluded from version control.
