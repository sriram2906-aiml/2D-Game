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
- Match three or more tiles to deploy the corresponding unit.
- Match four or more tiles to deploy a Veteran with boosted stats.
- Match Cogs to repair your base and stun enemies in the threatened lane.
- Use the on-screen Pause and Restart controls during a mission.

Level 2 adds telegraphed hazard zones that damage units standing in them.
