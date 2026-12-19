# Jinglianshan 3D

[Download the standalone gallery](https://github.com/fengie/jinglianshan_3d/releases/latest/download/Jinglianshan3D.html) and open it in a desktop browser with WebGL. No installer, accounts, remote assets or network connection are needed to play.

Change the entrance with E. Browse the river market, select a piece and rotate it. Press T once for dusk, then visit for a closer view. Travel to the lake and press K to return to the gate. Browse again to recover your selection, angle and light. Drag to look around. Reload restores the original entrance if graphics fail.

The light button names the next setting. The scene label shows the current one. T cycles through dusk, night, dawn and noon. The gallery-v2 comparison uses dusk. The older gallery-v1 download used night.

This is a small second interpretation of the Kunlun gallery. It tests whether the same choices survive different engines. It deliberately omits free movement, multiplayer, persistence and the rest of the catalogue. The scenery is original procedural geometry. The display redraws on input and resize, with a 1.6 million pixel ceiling.

## Reproduce

From a clean checkout use Node 22 and Python 3.11 or later. Run `python -B verify.py`, `node test.cjs`, then `npm ci --ignore-scripts` and `npx --no-install playwright install chromium`. From an empty output directory run `python -B PATH/package.py` and `node PATH/playtest.cjs Jinglianshan3D.html REVISION` with the checkout path and exact Git revision. The release workflow verifies the downloaded bytes. Browser checks cover input, image changes, detour recovery, narrow layout and a simulated graphics loss. They cannot establish artistic quality or performance on a player device.

The old runner was retired when the project changed purpose. Use [the archived version](https://github.com/fengie/jinglianshan_3d/tree/7fca19e6b387c4c6cfe5a04c49b26eebfc79b421) only to recover its source or reproduce historical receipts. Never score a gallery run with the old jump test.
