# G0090: Battle Puzzle

A browser-based tactical match-three game. Match tiles to deploy units, protect
your base, and survive two enemy waves.

## Run locally

Serve this directory with any static HTTP server, then open its URL in a modern
browser. For example, with Python installed:

```sh
python3 -m http.server 8000
```

Visit `http://localhost:8000`. The game uses JavaScript modules, so opening
`index.html` directly as a `file://` URL may not work in every browser.

## Controls

- Drag a tile to an adjacent tile, or click two adjacent tiles, to swap them.
- Focus the game board, then use the arrow keys to navigate tiles. Press Enter
  or Space to select a tile and again after moving to an adjacent tile to swap.
- Press Escape or P to pause/resume, and R to restart the current mission.
- Match three or more tiles to deploy the corresponding unit.
- Match four or more tiles to deploy a Veteran with boosted stats.
- Match Cogs to repair your base and stun enemies in the threatened lane.
- The game pauses automatically when its browser tab is hidden. Use the
  on-screen Pause and Restart controls as an alternative to keyboard shortcuts.

Level 2 adds telegraphed hazard zones that damage units standing in them.
Your best score is saved in this browser.
