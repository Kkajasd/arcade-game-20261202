# Emberflight

A phoenix ember climbs the night storm. An original arcade game for the
make.fun "best arcade game" bounty — built from static files, no network, no
build step, no library.

## The game

You are a small ember of phoenix fire, climbing through a hailstorm under the
aurora. Falling ice shards will snuff you out; golden sparks feed your flame.

- **Fly** with Arrow keys / WASD, or steer with the mouse — the ember chases
  the pointer.
- **Dash** with Space or Shift: a burst of speed that shatters any shard it
  touches, with a short cooldown shown as a ring around the ember.
- **Gather sparks** to score. Sparks caught one after another build a combo
  multiplier (up to x8); a sunburst is worth 50 × the combo; a heart restores
  a lost life.
- **Graze** a shard — let it whip past without touching you — for a bonus.
- **Waves** arrive every 18 seconds: the storm falls faster and thicker.
  Three lives. The game ends when the ember fades; the final score, the best
  score and the wave reached are shown on the game-over screen.

Sound is synthesised live with WebAudio (pickup chimes that climb with the
combo, shatters, hits, wave horns) — no audio files.

## Play it

Serve `game/` with any static server and open it in desktop Chrome:

```sh
python3 -m http.server --directory game 8080
# then open http://localhost:8080
```

`?seed=N` fixes the storm's pattern; `?shot=start|play|storm|end` stages a
screenshot scene instead of running the loop.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` (`MAKEFUN_OUTPUT_DIR` outside the grader) and writes
  `/output/dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the kit's library, unchanged.
- `game/index.html` — the page; `game/src/` holds one file per job:
  `config.js` (tuning and palette), `random.js` (seeded chance), `audio.js`
  (synthesised effects), `input.js` (keyboard and mouse), `world.js` (the
  storm, scoring and waves), `render.js` (sky, sprites, HUD and screens),
  `shots.js` (screenshot scenes and their autopilot), `main.js` (boot and
  the one loop).
- `screenshots/` — real renders of this game's own code in a browser; the
  first by name is the cover.

## License

MIT — see `LICENSE`.
