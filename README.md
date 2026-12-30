# Crown & Cinder

Play chess against four fantasy rivals, rise from Apprentice to Eternal Champion and learn from your own games with Merlin. The Windows app works offline and keeps your progress and conversations on your PC.

![Crown & Cinder on the opening screen with a credit to Stockfish](preview/Game-opening.webp)

## Play on Windows

On a Windows 10 or 11 x64 PC, extract the entire **Crown-and-Cinder-Windows-x64.zip** package and open **Crown & Cinder.exe** inside the extracted folder. Keep the other files next to it. The portable build is unsigned. Only use packages from a source you trust.

The source repository contains the game code, assets, tests and build instructions. To create the Windows package with Node.js 22 or newer, run these commands from the project root.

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

**Practice** gives you takebacks and Merlin during the game. **Rated** locks coaching and takebacks until the result is final. Both include post-game review and PGN export.

![Rated game against Lyra with separate light and dark capture trays](preview/Game-captures.webp)

## Learn with Merlin

The Moonlit Library offers replay, a chat about your moves, alternative lines and interactive challenges. Merlin uses Stockfish plus local chess rules and written explanations. Try “What did I do well?”, “Explain move 12” or “What if e4?” in a suitable position. Short searches can miss ideas.

![Merlin explains a rook promotion with an inline diagram and an arrow on the replay board](preview/Game-arrow.webp)

- **Lessons** includes ten starter positions and practice from your own reviews. Hint starts off. Switch it on for a nudge and two or three options. Show solution is always available.
- **Journey** tracks an estimated personal Elo, seven armour sets, fifteen badges, a daily activity calendar and streak freezes.
- **Games** holds finished games and review conversations. You can also leave a game mid-turn and resume it later.

## Thank you, Stockfish

Thanks to Tord Romstad, Marco Costalba, Joona Kiiski, Gary Linscott, everyone who contributes to [Stockfish](https://stockfishchess.org/), and the Fishtest volunteers. Crown & Cinder is an independent project. The package includes the original engine, its GPLv3 license, source, scripts and contributor lists.

**Settings → Support Stockfish** explains optional CPU volunteering. Only an explicit click opens the official guide in your browser. The game does not install a worker, use your PC for distributed testing, or submit any game or chat data. See the [Fishtest assessment](game/FISHTEST.md).

The new artwork and the original gallery use OpenAI image tools for the scene and character assets. WebGL effects, chess pieces, menus and gameplay are rendered locally.
