# Crown & Cinder

## [⬇ Download the full game for Windows](https://github.com/nickwu852/Crown-Cinder/releases/latest/download/Crown-and-Cinder-Windows-x64.zip)

Windows 10 or 11 (x64) · ZIP, 275 MiB · [Release notes](https://github.com/nickwu852/Crown-Cinder/releases/latest) · [SHA-256 checksum](https://github.com/nickwu852/Crown-Cinder/releases/latest/download/Crown-and-Cinder-Windows-x64.zip.sha256)

Right-click the ZIP and choose **Extract All**. Open the extracted folder and double-click **Crown & Cinder.exe**. Keep the other files alongside it. This portable build is unsigned.

### [⬇ Spell animation update for v1.5.0 → v1.5.1](updates/Crown-and-Cinder-1.5.1-Update-from-1.5.0.zip?raw=true)

If the title screen says **v1.5.0**, download this **994 KiB** update. [Check the SHA-256](updates/Crown-and-Cinder-1.5.1-Update-from-1.5.0.zip.sha256). Close the game, extract the update separately and copy **Start Here.txt** and the **resources** folder next to your existing EXE. Merge the folders, allow matching files to be replaced and check for **v1.5.1** in the game. The launcher keeps its old file version. Your player save lives separately.

Select **Watch endings** to try the new spells. No art tools or online account are needed. For a frame-by-frame comparison, see the [offline motion viewer](game/README.md#review-an-animation).

### [⬇ Animation update for v1.4.0 → v1.5.0](https://github.com/nickwu852/Crown-Cinder/raw/refs/heads/main/updates/Crown-and-Cinder-1.5.0-Update-from-1.4.0.zip)

If the game shows **v1.4.0**, use this [188 KiB update](updates/Crown-and-Cinder-1.5.0-Update-from-1.4.0.zip). [Check its SHA-256](updates/Crown-and-Cinder-1.5.0-Update-from-1.4.0.zip.sha256).

1. Close the game and extract the update separately.
2. Copy **Start Here.txt** and the **resources** folder into the folder with the EXE. Merge the folders and replace the four matching files. Your save lives separately.
3. Open the game and check for **v1.5.0** on the title screen. The launcher’s file properties keep the old version.

Play chess against four fantasy rivals, grow from a wandering apprentice into a champion, and study your games with Merlin. The Windows app works offline and saves your journey on your PC.

![Crown & Cinder in Merlin’s Moonlit Library](preview/Game-opening.webp)

## Build from source

To create the Windows package with Node.js 22 or newer, run these commands from the project root.

```sh
cd game
npm ci
npm run package
```

The build verifies official Stockfish 19 and Electron archives and creates the ZIP and its SHA-256 checksum in `dist/` at the repository root. Building needs internet access the first time. Playing and reviewing games need no internet connection, account, hosting or API key.

See the [player guide](game/Start-Here.txt) for controls and saves, [desktop development guide](game/README.md) for architecture and testing, and [gallery guide](GALLERY.md) for the original three-realm art viewer.

## Choose a rival

![The play hall in Whispering Wood](preview/Game-wood.webp)

| Opponent | Realm | Level | Local rating target |
| --- | --- | --- | ---: |
| Pip, the Forest Guardian | Whispering Wood | Gentle | 700 |
| Ser Aldric, the Silver Knight | Highspire Citadel | Balanced | 1150 |
| Lyra, the Astral Queen | Celestial Observatory | Expert | 1700 |
| Varkos, the Dark Lord | Kingdom of Ash | Hell | 2450 |

All opponents use the full native Stockfish 19 universal engine. Difficulty combines a search budget with skill settings. Pip and Ser Aldric occasionally choose a deliberately weaker move. Varkos gets full skill and up to three seconds per move on one thread. The targets are estimates for the in-game rating system. Strength varies by PC and time budget.

**Rated** is selected when you start the app. You play unassisted and receive a personal Elo update. **Practice** gives you takebacks and access to Merlin while you play. Resuming a game or choosing Rematch keeps its original rules. Both modes include full post-game review and PGN export.

Each fighter reacts to moves, captures and checks. Each realm and the library has its own music. Settings has separate controls for music, sound effects and animation.

![Rated game against Lyra with separate light and dark capture trays](preview/Game-captures.webp)

## Watch a match ending

In the play hall, select a rival and click **Watch endings**. Choose a win, a draw or a loss, then **Other take** to see a second version. The preview uses the armour you have equipped. It leaves your match, Elo, streak and achievements untouched.

Try **Pip wins → Other take** for *Foxfire Trail*. Look for the smaller fox running below the first one.

![Pip and two fox spirits in Whispering Wood](preview/Game-foxfire.webp)

Ser Aldric braces behind his shield as the towers rise. Lyra charges an electric orb on her staff and sends three planets spinning out of orbit. Varkos feeds a black hole with his mace. After it bursts, watch the sky behind the towers for meteors falling from right to left.

![Lyra charging three planets during a 16-pose review](preview/Game-motion.webp)

All seven player ranks have two victories. Watch the Squire catch his shield after its last skip, or follow the Paladin’s sword as it raises a wall of crystals. With the Eternal Champion equipped, choose **You win** to see the crown summon a pillar of light. Both fighters lower their guard and bow in the two draw scenes.

**Esc** skips to the result. **Replay ending** shows the alternate take. To go straight to the result and keep the in-game movement, turn off **Settings → Play endings automatically**. Both options leave the full review with Merlin available.

## Pick up a course

Open **Lessons → Courses**. The next exercise appears on its own. Select a chapter to switch topics, click it again to collapse it, or choose **All lessons** on the card to see that chapter’s outline. Browsing keeps your place. You can start anywhere.

![The next lesson after the original ten exercises, with only Opening moves expanded](preview/Game-courses.webp)

There are 46 lessons with 101 decisions to play. The ten original exercises keep their stars. If you completed them all, your next lesson is **The Italian Game**.

| Course | Lessons | What you practise |
| --- | ---: | --- |
| Chess essentials | 10 | One-move puzzles, castling, en passant and promotion |
| Opening moves | 6 | Italian Game, Queen’s Gambit, London System, Sicilian and Caro-Kann |
| Tactics | 6 | Knight and pawn forks, pins, skewers and discovered checks |
| Defence | 6 | Preventing Scholar’s Mate, creating an escape square, blocking checks and breaking pins |
| Strategy | 6 | Open files, knight outposts, pawn chains, a fianchetto and passed pawns |
| Checkmate patterns | 6 | Rook ladders, a decoy, Anastasia’s mate, smothered mate and Légal’s trap |
| Endgames | 6 | Queen and king, opposition, pawn races and avoiding stalemate |

Each new course ends with a challenge. Play one move at a time, read the feedback under the board and choose **See the reply** when ready. For example, in **The royal fork** you check the king, watch the king move, then take the queen yourself. These are prepared examples. A different move may be good chess and still follow another plan.

- **View setup** or **Replay moves** lets you step through earlier moves where available. It stops at your decision.
- **Hint** starts off on every move. Turn it on for a clue and two or three legal choices. **Show move** demonstrates the move, then you play it yourself.
- A star marks a lesson finished without either kind of help. You can retry after a mistake and still earn it. Completing a lesson counts towards your streak and leaves your rating unchanged.
- **From my games** keeps practice positions from your reviews separate. Your saved match and course progress are independent.

## Learn with Merlin

In the Moonlit Library, click one of the replies under **Merlin** or press its number. The choices follow the game, your current position and your previous answer. There is no typing in review. Ask what you did well, where you could improve or why the game ended. Choose a move for a plain-English explanation with an arrow on the board.

Try another move on the board and choose **How good is my variation?** The original game stays intact. The **Journal** keeps past questions and answers, including conversations saved by earlier versions. Merlin uses Stockfish plus local chess rules and written explanations. Short searches can miss ideas.

### Play it out

Choose **Where could I improve? → Show me why. Let’s play it out.** Merlin replays a decision from a finished game. Switch between **Your move** and **Merlin’s idea** to see how the same position changes. In **Focus**, the default view, the caption sits just below the board. Read one idea at a time. The pieces have labelled squares and the arrows trace the move, threat or defence that Merlin is discussing.

![A pawn on g5 threatens a knight on h4. Merlin shows the original position before moving the knight to g2.](preview/Game-focus.webp)

- **Pause** finishes the current caption. The dots revisit an idea, and the circular arrow replays the explanation. In Settings, switch off **Play Merlin’s captions automatically** to advance by hand. Reduced motion also uses manual captions.
- **Next caption** continues the same explanation. **See the reply** moves the game forward. When it’s your turn, choose **Play from here** to make your own decision. The teaching arrows clear and Hint starts off.
- **Details** (D) opens the full explanation, the quiz and replay controls. Choose **Focus** to return to the same caption.

The arrows account for pins. For instance, a pawn on g5 can usually capture a knight on h4. If a bishop on c1 pins that pawn to a king on h6, taking the knight would be illegal. In a stalemate lesson, Merlin can also show which square the knight has to stop guarding to give the opposing king a move.

#### Looking more closely

![Merlin compares giving up a queen for a pawn with retreating the queen](preview/Game-guided.webp)

In Details, the white queen just took a pawn on e5. Black’s knight on c6 can take the queen. You gain a pawn worth one point and give up a queen worth nine. Select either outcome to see the board after two steps.

- **Quiz me** lets you predict a consequence or ask Merlin to show you.
- **Play from here** hands you your colour. Merlin plays the other side and responds to whatever you choose, all the way to checkmate or a draw. **Face the same reply** lets you practise against the earlier threat when it is still available.
- **Compare moves** revisits a new mistake. **Take back** rewinds a turn. **Hint** starts off each turn. Switch it on for up to three legal previews. The three diamonds track steady decisions you made independently.
- **Details → Remember** revisits the starting problem. If you saved your queen or escaped a mating attack, the recap can take you back to the decision that made the difference, even if you lost later.
- **Games** saves one continuation per starting move, separately from your original match and Elo. Choose **Try again** to start without seeing the answer.

![Merlin explains a rook promotion above four dialogue choices, with an arrow on the board](preview/Game-arrow.webp)

- **Journey** tracks personal Elo, seven armour sets, fifteen badges, a daily calendar and streak freezes. Open an earned knight to view, zoom or equip the character sheet. Locked forms appear in silhouette.
- **Games** holds finished games and review conversations. You can also leave a game mid-turn and resume it later.

## Thank you, Stockfish

Thanks to Tord Romstad, Marco Costalba, Joona Kiiski, Gary Linscott, everyone who contributes to [Stockfish](https://stockfishchess.org/), and the Fishtest volunteers. Crown & Cinder is an independent project. The package includes the original engine, its GPLv3 license, source, scripts and contributor lists.

**Settings → Support Stockfish** explains optional CPU volunteering. Only an explicit click opens the official guide in your browser. The game does not install a worker, use your PC for distributed testing, or submit any game or chat data. See the [Fishtest assessment](game/FISHTEST.md).

The scene and character art was made with OpenAI image tools. The original music and three result cues were created with OpenAI Sound. The game renders the characters, WebGL effects, chess pieces and menus locally. All audio is included in the download.
