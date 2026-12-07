// 雨夜街头足球的主循环：标题 → 开球 → 比赛 → 进球庆祝 → 终场。
// 玩家是蓝队 2 号队长（金色光环），其余 9 人全是 AI；2 分钟倒计时走完即终场。
import {
  BALL_R, DRIBBLE_SPEED, FORMATION, KICK_SPEED, MATCH_SECONDS,
  PASS_SPEED, PITCH, PLAYER_R, SPRINT_MULT, STAMINA_DRAIN, STAMINA_REGEN,
  TEAM_BLUE, TEAM_RED, VIEW_H, VIEW_W, WALK_SPEED,
} from './config.js';
import { createInput } from './input.js';
import { aiStep, bestPassTarget, createPlayer, moveToward } from './ai.js';
import { ballSpeed, createBall, dribbleBall, kickBall, resetBall, updateBall } from './physics.js';
import { createAudio } from './audio.js';
import { createCrowd, createRain, render } from './render.js';
import { applyShot, parseShotParams, placeFormation } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const input = createInput(canvas);
const audio = createAudio();

const game = {
  state: 'title', // title | kickoff | play | goal | fulltime
  players: [[], []],
  ball: createBall(),
  score: [0, 0],
  clock: MATCH_SECONDS,
  goalT: 0,
  lastGoal: 0,
  kickoffTeam: TEAM_BLUE,
  rain: createRain(130),
  crowd: createCrowd(),
  captain: null,
  shotMode: false,
  time: 0,
};

function buildTeams() {
  for (let team = 0; team < 2; team++) {
    game.players[team] = [];
    for (let i = 0; i < 5; i++) {
      const [fx, fy] = FORMATION[team][i];
      game.players[team].push(createPlayer(team, i, PITCH.x + PITCH.w * fx, PITCH.y + PITCH.h * fy));
    }
  }
  game.captain = game.players[TEAM_BLUE][1];
}

function startMatch() {
  game.score = [0, 0];
  game.clock = MATCH_SECONDS;
  game.kickoffTeam = TEAM_BLUE;
  placeFormation(game, TEAM_BLUE);
  resetBall(game.ball, TEAM_BLUE);
  game.state = 'kickoff';
  audio.unlock();
  audio.whistle(false);
  statusEl.textContent = '比赛开始，蓝队开球。';
}

function kickoff() {
  // 开球：把球交给开球队的前锋，比赛正式开始。
  const kicker = game.players[game.kickoffTeam][4];
  game.ball.owner = kicker;
  kicker.hasBall = true;
  dribbleBall(game.ball, kicker);
  game.state = 'play';
}

// 玩家踢球：离球近才有效。朝对方球门方向是射门（大力腾空），
// 否则传给身前空当最大的队友；鼠标点击则朝点击点踢。
function playerKick() {
  const cap = game.captain;
  const ball = game.ball;
  if (ball.owner !== cap || cap.kickCooldown > 0) return;
  const foeGoalX = PITCH.x + PITCH.w;
  const goalY = PITCH.y + PITCH.h / 2;
  let tx;
  let ty;
  let speed;
  let hard;
  if (input.clickX !== null && Math.hypot(input.clickX - cap.x, input.clickY - cap.y) > 40) {
    tx = input.clickX;
    ty = input.clickY;
    speed = KICK_SPEED;
    hard = Math.abs(tx - cap.x) > 300;
  } else if (cap.x > PITCH.x + PITCH.w * 0.62) {
    // 进入进攻三区：瞄远角射门。
    tx = foeGoalX;
    ty = goalY + (cap.y > goalY ? -42 : 42);
    speed = KICK_SPEED;
    hard = true;
  } else {
    const target = bestPassTarget([...game.players[0], ...game.players[1]], cap);
    if (!target) return;
    tx = target.x;
    ty = target.y;
    speed = PASS_SPEED;
    hard = false;
  }
  kickBall(ball, tx, ty, speed, hard);
  ball.lastTouch = TEAM_BLUE;
  cap.hasBall = false;
  cap.kickCooldown = 0.45;
  audio.kick(hard);
}

// 玩家移动一帧：方向键/WASD，Shift 冲刺耗体力，带球时球跟脚走。
function playerStep(dt) {
  const cap = game.captain;
  if (cap.kickCooldown > 0) cap.kickCooldown -= dt;
  const sprinting = input.sprint && cap.stamina > 8;
  const speed = WALK_SPEED * (sprinting ? SPRINT_MULT : 1);
  let mx = input.moveX;
  let my = input.moveY;
  const len = Math.hypot(mx, my);
  if (len > 0) {
    mx /= len;
    my /= len;
    cap.faceX = mx;
    cap.faceY = my;
  }
  cap.vx = mx * speed;
  cap.vy = my * speed;
  cap.x = Math.min(Math.max(cap.x + cap.vx * dt, PITCH.x + PLAYER_R), PITCH.x + PITCH.w - PLAYER_R);
  cap.y = Math.min(Math.max(cap.y + cap.vy * dt, PITCH.y + PLAYER_R), PITCH.y + PITCH.h - PLAYER_R);
  if (sprinting && len > 0) cap.stamina = Math.max(0, cap.stamina - STAMINA_DRAIN * dt);
  else cap.stamina = Math.min(100, cap.stamina + STAMINA_REGEN * dt);
  // 自由球滚到脚边：停下来带走。
  const ball = game.ball;
  if (!ball.owner && ball.z < 12 && Math.hypot(ball.x - cap.x, ball.y - cap.y) < PLAYER_R + BALL_R + 4) {
    ball.owner = cap;
    cap.hasBall = true;
    ball.lastTouch = TEAM_BLUE;
  }
  if (ball.owner === cap) dribbleBall(ball, cap);
  if (input.kickQueued) playerKick();
}

function onGoal(scoringTeam) {
  game.score[scoringTeam] += 1;
  game.lastGoal = scoringTeam;
  game.state = 'goal';
  game.goalT = 2.6;
  game.ball.vx = 0;
  game.ball.vy = 0;
  audio.goal();
  audio.whistle(false);
  for (const person of game.crowd) person.jump = 1;
  statusEl.textContent = scoringTeam === TEAM_BLUE ? '进球！蓝队得分。' : '红队进球。';
}

function endMatch() {
  game.state = 'fulltime';
  audio.whistle(true);
  const [b, r] = game.score;
  statusEl.textContent = b > r ? `比赛结束，蓝队 ${b} 比 ${r} 获胜。` : b < r ? `比赛结束，红队 ${r} 比 ${b} 获胜。` : `比赛结束，双方 ${b} 比 ${r} 战平。`;
}

function update(dt) {
  game.time += dt;
  for (const person of game.crowd) {
    if (person.jump > 0) person.jump = Math.max(0, person.jump - dt * 0.55);
  }
  if (game.state === 'title') {
    if (input.kickQueued || input.clickQueued) {
      audio.click();
      startMatch();
    }
    return;
  }
  if (game.state === 'fulltime') {
    if (input.kickQueued || input.clickQueued) {
      audio.click();
      startMatch();
    }
    return;
  }
  if (game.state === 'kickoff') {
    if (input.kickQueued || input.clickQueued) kickoff();
    return;
  }
  if (game.state === 'goal') {
    game.goalT -= dt;
    // 庆祝时球留在网里，球员原地不动；时间到重新开球。
    if (game.goalT <= 0) {
      game.kickoffTeam = game.lastGoal === TEAM_BLUE ? TEAM_RED : TEAM_BLUE;
      placeFormation(game, game.kickoffTeam);
      resetBall(game.ball, game.kickoffTeam);
      game.state = 'kickoff';
    }
    return;
  }
  // state === 'play'
  game.clock -= dt;
  if (game.clock <= 0) {
    game.clock = 0;
    endMatch();
    return;
  }
  playerStep(dt);
  const allPlayers = [...game.players[0], ...game.players[1]];
  for (const team of game.players) {
    for (const p of team) {
      if (p === game.captain) continue;
      aiStep(p, game.ball, allPlayers, dt);
    }
  }
  const scorer = updateBall(game.ball, dt);
  if (scorer === 'blue') onGoal(TEAM_BLUE);
  else if (scorer === 'red') onGoal(TEAM_RED);
  // 球出界停死在角落超过 4 秒：判给最后触球队的对手，重新开球。
  if (!game.ball.owner && ballSpeed(game.ball) < 4) {
    game.deadT = (game.deadT ?? 0) + dt;
    if (game.deadT > 4) {
      game.deadT = 0;
      game.kickoffTeam = game.ball.lastTouch === TEAM_BLUE ? TEAM_RED : TEAM_BLUE;
      placeFormation(game, game.kickoffTeam);
      resetBall(game.ball, game.kickoffTeam);
      game.state = 'kickoff';
    }
  } else {
    game.deadT = 0;
  }
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.width = Math.round(VIEW_W * scale * window.devicePixelRatio);
  canvas.height = Math.round(VIEW_H * scale * window.devicePixelRatio);
  ctx.setTransform(canvas.width / VIEW_W, 0, 0, canvas.height / VIEW_H, 0, 0);
}

function frame(now) {
  const dt = Math.min(0.05, (now - frame.last) / 1000 || 0.016);
  frame.last = now;
  update(dt);
  render(ctx, game, dt, game.time);
  input.endFrame();
  requestAnimationFrame(frame);
}
frame.last = performance.now();

buildTeams();
const params = parseShotParams();
game.clock = params.clock;
game.shotMode = applyShot(game, params.shot);
window.addEventListener('resize', fitCanvas);
fitCanvas();
requestAnimationFrame(frame);
