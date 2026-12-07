// 两队的 AI：队友跑位接应、对手逼抢射门、守门员封堵扑救。
// 每名球员每帧只算一个目标点，再朝目标点跑；踢球的决定由主循环在触球时做。
import {
  BALL_R, DRIBBLE_SPEED, KICK_SPEED, PASS_SPEED, PITCH, PLAYER_R,
  SPRINT_MULT, TEAM_BLUE, WALK_SPEED,
} from './config.js';
import { ballSpeed, dribbleBall, kickBall } from './physics.js';

export function createPlayer(team, index, x, y) {
  return {
    team,
    index,
    x, y,
    vx: 0, vy: 0,
    faceX: team === TEAM_BLUE ? 1 : -1, // 面朝对方球门
    faceY: 0,
    homeX: x, homeY: y, // 阵型站位
    speed: WALK_SPEED,
    stamina: 100,
    hasBall: false,
    kickCooldown: 0,
    tackleCooldown: 0, // 抢断后的冷却：刚捅出球的后卫 1.3 秒内不能再抢、也不能立刻拿球
    diveT: 0, // 守门员扑救动画计时
    diveX: 0, diveY: 0,
  };
}

// 最近的队友 / 对手。
function nearest(players, x, y, team) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    if (team !== undefined && p.team !== team) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

// 找传球目标：朝进攻方向、离持球人最近且身前有空当的队友。
export function bestPassTarget(players, passer) {
  const dir = passer.team === TEAM_BLUE ? 1 : -1;
  let best = null;
  let bestScore = -Infinity;
  for (const p of players) {
    if (p.team !== passer.team || p === passer) continue;
    const dx = p.x - passer.x;
    const dy = p.y - passer.y;
    const forward = dx * dir;
    if (forward < -30) continue; // 不回传给身后太远的人
    const dist = Math.hypot(dx, dy);
    const nearestFoe = nearest(players, p.x, p.y, 1 - passer.team);
    const foeDist = nearestFoe ? Math.hypot(nearestFoe.x - p.x, nearestFoe.y - p.y) : 999;
    const score = forward * 1.4 + foeDist * 0.9 - dist * 0.35;
    if (score > bestScore) { bestScore = score; best = p; }
  }
  return best;
}

// 守门员：沿门线跟球的 y，球又快又近时纵身扑救。
function keeperThink(p, ball, dt) {
  const goalX = p.team === TEAM_BLUE ? PITCH.x + 14 : PITCH.x + PITCH.w - 14;
  const targetY = PITCH.y + PITCH.h / 2 + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.42;
  const speed = ballSpeed(ball);
  const ballNear = Math.abs(ball.x - goalX) < 260 && speed > 150 && !ball.owner;
  if (ballNear && p.kickCooldown <= 0) {
    p.diveT = 0.45;
    p.diveX = ball.x;
    p.diveY = ball.y;
    p.kickCooldown = 1.2;
    // 扑救就是一脚解围：把球踢向边路。
    if (Math.hypot(ball.x - p.x, ball.y - p.y) < PLAYER_R + BALL_R + 26) {
      kickBall(ball, p.x + (p.team === TEAM_BLUE ? 1 : -1) * 200, p.y + (ball.y > p.y ? 160 : -160), KICK_SPEED * 0.7, false);
      ball.lastTouch = p.team;
    }
  }
  if (p.diveT > 0) {
    p.diveT -= dt;
    return { x: goalX + (ball.x - goalX) * 0.25, y: targetY, sprint: true };
  }
  return { x: goalX, y: targetY, sprint: false };
}

//  outfield 球员的跑位：按球权分三种角色。
function fieldThink(p, ball, players, dt) {
  const attackDir = p.team === TEAM_BLUE ? 1 : -1;
  const myGoalX = p.team === TEAM_BLUE ? PITCH.x : PITCH.x + PITCH.w;
  const foeGoalX = p.team === TEAM_BLUE ? PITCH.x + PITCH.w : PITCH.x;
  const ballFree = !ball.owner;
  const closestMate = nearest(players, ball.x, ball.y, p.team);
  const iAmClosestMate = closestMate === p;
  const ballMine = ball.owner === p;
  const mateHasBall = ball.owner && ball.owner.team === p.team;
  const foeHasBall = ball.owner && ball.owner.team !== p.team;

  // 我带球：朝对方球门推进，离门 260 内就起脚。
  if (ballMine) {
    const distGoal = Math.abs(foeGoalX - p.x);
    if (distGoal < 270 && p.kickCooldown <= 0) {
      const goalY = PITCH.y + PITCH.h / 2 + (p.y > PITCH.y + PITCH.h / 2 ? -38 : 38);
      kickBall(ball, foeGoalX, goalY, KICK_SPEED, true);
      ball.lastTouch = p.team;
      p.kickCooldown = 0.8;
      p.hasBall = false;
      return { x: p.x, y: p.y, sprint: false };
    }
    return { x: foeGoalX, y: PITCH.y + PITCH.h / 2, sprint: true };
  }

  // 自由球：离球最近的队友去抢，其他人回位。
  if (ballFree) {
    if (iAmClosestMate) return { x: ball.x, y: ball.y, sprint: true };
    return { x: p.homeX, y: p.homeY, sprint: false };
  }

  // 队友带球：向前跑位接应，拉开空当。
  if (mateHasBall) {
    const supportX = ball.x + attackDir * 150;
    const laneY = p.homeY + (ball.y - p.homeY) * 0.25;
    return { x: Math.min(Math.max(supportX, PITCH.x + 40), PITCH.x + PITCH.w - 40), y: laneY, sprint: false };
  }

  // 对手带球：最近的人逼抢，其余人退守本方半场。
  if (foeHasBall) {
    if (iAmClosestMate) return { x: ball.owner.x, y: ball.owner.y, sprint: true };
    const guardX = p.homeX * 0.6 + myGoalX * 0.4;
    return { x: guardX, y: p.homeY, sprint: false };
  }
  return { x: p.homeX, y: p.homeY, sprint: false };
}

// 朝目标点移动一帧；返回是否到达（用于接球判定）。
export function moveToward(p, target, dt, wantSprint) {
  const dx = target.x - p.x;
  const dy = target.y - p.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) {
    p.vx *= 0.8;
    p.vy *= 0.8;
    return true;
  }
  const sprinting = wantSprint && p.stamina > 8;
  const speed = p.speed * (sprinting ? SPRINT_MULT : 1);
  p.vx = (dx / dist) * speed;
  p.vy = (dy / dist) * speed;
  p.faceX = dx / dist;
  p.faceY = dy / dist;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (sprinting) p.stamina = Math.max(0, p.stamina - 34 * dt);
  else p.stamina = Math.min(100, p.stamina + 16 * dt);
  // 锁在球场内（留半个身位）。
  p.x = Math.min(Math.max(p.x, PITCH.x + PLAYER_R), PITCH.x + PITCH.w - PLAYER_R);
  p.y = Math.min(Math.max(p.y, PITCH.y + PLAYER_R), PITCH.y + PITCH.h - PLAYER_R);
  return false;
}

// AI 球员的一帧：算目标、移动、触球处理（抢断 / 接球 / 射门已在 think 内）。
// now 是比赛时钟，用于抢断后的拿球保护期。
export function aiStep(p, ball, players, dt, now) {
  if (p.kickCooldown > 0) p.kickCooldown -= dt;
  if (p.tackleCooldown > 0) p.tackleCooldown -= dt;
  const target = p.index === 0 ? keeperThink(p, ball, dt) : fieldThink(p, ball, players, dt);
  moveToward(p, target, dt, target.sprint);
  // 抢断：后卫贴住对方带球人时把球捅向身前，而不是直接把球变到自己脚下；
  // 捅出后 0.45 秒内谁都拿不住球，免得同一帧又被拿回去。
  const carrier = ball.owner;
  if (carrier && carrier.team !== p.team && p.index !== 0 && p.tackleCooldown <= 0) {
    const d = Math.hypot(ball.x - p.x, ball.y - p.y);
    if (d < PLAYER_R + BALL_R + 6) {
      kickBall(ball, p.x + p.faceX * 160, p.y + p.faceY * 160, 280, false);
      ball.lastTouch = p.team;
      ball.noTrapBefore = now + 0.45;
      carrier.hasBall = false;
      p.tackleCooldown = 1.3;
      p.kickCooldown = 0.8;
    }
  }
  // 自由球滚到脚边：AI 停下球，变成带球（刚被捅出的球有保护期）。
  if (!ball.owner && ball.z < 12 && now >= (ball.noTrapBefore ?? 0)
    && p.kickCooldown <= 0 && Math.hypot(ball.x - p.x, ball.y - p.y) < PLAYER_R + BALL_R + 4) {
    if (ballSpeed(ball) < DRIBBLE_SPEED + 60 || p.index === 0) {
      ball.owner = p;
      p.hasBall = true;
      ball.lastTouch = p.team;
      dribbleBall(ball, p);
    }
  }
  if (ball.owner === p) dribbleBall(ball, p);
}
