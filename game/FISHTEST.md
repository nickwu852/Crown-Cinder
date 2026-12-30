# Helping Stockfish through Fishtest

## What is included

Crown & Cinder gives players an optional invitation after the first game. Select **How it works** or **Settings → Support Stockfish** to read the requirements. Choose **Open official guide** to open [Stockfish’s contribution page](https://stockfishchess.org/get-involved/#fishtest) in your default browser. The actual decision to install and start testing happens in the separate worker.

The first-game invitation never blocks review. Declining has no effect on your game, badges, rating or lessons. The profile stores only whether the invitation has already appeared. There is no worker, sign-in form, token store, installer, auto-start entry, background testing or result submission in the game.

## What the worker does

[Fishtest](https://github.com/official-stockfish/fishtest) measures proposed engine changes by having computers play games between versions and report results to a server. It is separate from training Stockfish’s neural network and from analysing a player’s own games. Your local games, coaching and chat stay in Crown & Cinder.

[Stockfish’s contribution page](https://stockfishchess.org/get-involved/) links to the [Windows GUI](https://github.com/dav1312/fishtest-worker-gui), a separate community project. At the time of this assessment the site labels it an unsigned beta. The [v2.0.0 release notes](https://github.com/dav1312/fishtest-worker-gui/releases/tag/v2.0.0) describe MSYS2 setup, account configuration, CPU limits, progress and stopping a worker. Requirements and releases can change.

- Use only a machine you have permission to use. Check the current publisher, code and release information before installing. If Windows shows a security warning and you cannot verify the software, stop.
- A [Fishtest account](https://github.com/official-stockfish/fishtest/wiki/Running-the-Worker) and internet access are required. MSYS2 installation and updates may require an administrator. Configure credentials only in the separate tool.
- The worker downloads, compiles and runs code. It uses CPU, memory, storage, bandwidth and electricity. It communicates with Fishtest, including sending test results. Read the current service documentation before joining.
- Start with one CPU core on a PC with spare capacity. Keep resources free for other work. Check temperature and power consumption. Avoid running on battery if you want to conserve charge.
- Set limits and stop testing in the worker. The GUI supports stopping after a batch. An immediate stop may discard unfinished results. Closing Crown & Cinder does not stop a separate worker.

## Feasibility

An optional companion is technically possible. This release uses a browser handoff so the worker’s installation, updates, account and resource controls stay with the project that maintains them. A page visit never constitutes permission to start computing.

Bundling the GUI would introduce privileged dependency setup, externally downloaded executable code, account handling, ongoing updates and separate distribution obligations. The GUI identifies itself as GPLv3. Anyone redistributing a binary would need to review its exact license, provide the corresponding source as required and check the other components it distributes.

A future integration should start with upstream coordination on a supported interface. It would need verified releases, independent and reversible consent, no game-side credential storage, conservative CPU and power defaults, visible running status, accessible stop and uninstall controls, and a defined response to crashes, sleep and game exit. The game must remain fully functional without Fishtest.
