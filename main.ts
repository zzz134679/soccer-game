// 雨夜街头足球的交卷程序（Node 22，仅标准库）：把仓库里的 game/ 与 screenshots/
// 原样抄到 /output（本地用 MAKEFUN_OUTPUT_DIR 代替），再用套件自带的
// vendor/makefun-game.ts 的 buildDossier 写出 /output/dossier.json。
// 用法：mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// 先把游戏与截图抄过去：dossier 只认已经落在 /output 里的东西。
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// 评分器的上限（与 RULES.txt 的 gate 一致）：截图最多 4 张、每张 ≤256 KiB，
// game/ 最多 993 个文件目录、共 ≤48 MiB，dossier 正文 ≤160 KiB。
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier written: ${join(out, 'dossier.json')}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: buildDossier refused this entry: ${err.message}`);
  console.error(checkOutput(out));
  process.exitCode = 1;
}

// buildDossier 只报第一个拒绝原因；这里把所有能数出来的问题一次列完，
// 方便本地调试（评分器只看 /output 里的文件，不看这段输出）。
function checkOutput(dir: string): string {
  const problems: string[] = [];
  const gameDir = join(dir, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) problems.push('game/index.html missing');
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ missing');
  } else {
    const shots = (awaitList(shotsDir)).filter((n) => !n.startsWith('.')).sort();
    if (shots.length < 3 || shots.length > 4) problems.push(`screenshots/ holds ${shots.length} images (need 3-4)`);
    for (const name of shots) {
      const bytes = statSync(join(shotsDir, name)).size;
      if (bytes > 262144) problems.push(`screenshots/${name} is ${bytes} bytes (max 262144)`);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`screenshots/${name}: bad name`);
    }
  }
  return problems.length > 0 ? problems.map((p) => `  - ${p}`).join('\n') : '  (no further problems found locally)';
}

function awaitList(dir: string): string[] {
  try {
    return readdirSync(dir);
  } catch {
    return [];
  }
}
