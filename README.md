[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![make.fun rank](https://make.fun/badge/best-soccer-game-20261207-1600/zzz134679/soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![make.fun reward](https://make.fun/badge/best-soccer-game-20261207-1600/zzz134679/soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# 雨夜街头足球 — Rainy Night Street Soccer

An original 5-a-side street soccer game for the make.fun bounty
[Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600).
One rainy night on a small street pitch under warm lamps: you are the blue
team's captain (gold ring). Dribble past the red press, pass to a teammate in
space, and shoot into the right-hand goal — a shot rises off the wet grass
while the crowd along the touchlines jumps. Two minutes on the clock, most
goals wins.

## How to play

Serve `game/` with any static HTTP server and open `game/index.html` in a
desktop browser — the game runs fully offline, no network requests:

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

- **Move:** WASD or arrow keys (Shift to sprint — sprinting drains stamina)
- **Kick:** Space shoots when you are in the attacking third, otherwise passes
  to the best-placed teammate; click anywhere to kick toward that point
- **Start / restart:** Enter, or click 开始比赛
- **Match:** 2-minute countdown; at 0:00 the full-time screen shows the
  result — press R or click to play again

## What's inside

- `game/index.html` + `game/src/*.js` — the whole game, plain canvas, no
  libraries, no assets: `config.js` (pitch, teams, tuning), `input.js`
  (keyboard + mouse), `physics.js` (ball roll, bounce, rising shots),
  `ai.js` (teammate runs, red press, keeper dives), `render.js` (rainy
  night pitch, lamps, crowd, scoreboard), `audio.js` (synthesized kicks,
  whistles and crowd noise), `shots.js` (`?shot=` states for screenshots),
  `main.js` (match state machine)
- `screenshots/` — four real renders of the game in a browser: kickoff,
  dribble, goal, full-time
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the kit's `vendor/makefun-game.ts`

## License

MIT — see [LICENSE](LICENSE).
