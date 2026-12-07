// 球的物理：滚动减速、边线反弹、球门判定、带球粘脚、射门腾空。
// 球带一个高度 z：大力射门时球离地腾起，影子留在地面，落地前守门员碰不到。
import { BALL_R, BALL_FRICTION, GOAL_MOUTH, PITCH } from './config.js';

export function createBall() {
  return {
    x: PITCH.x + PITCH.w / 2,
    y: PITCH.y + PITCH.h / 2,
    vx: 0,
    vy: 0,
    z: 0, // 离地高度
    vz: 0,
    spin: 0,
    owner: null, // 带球的球员对象，null 为自由球
    lastTouch: -1, // 最后触球的队伍，0 蓝 / 1 红
    noTrapBefore: 0, // 抢断捅出球后的保护期结束时间：此前谁都拿不住球
  };
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

// 把球踢向 (tx, ty) 方向，speed 为初速；hard 为真时球腾空而起。
export function kickBall(ball, tx, ty, speed, hard) {
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const len = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / len) * speed;
  ball.vy = (dy / len) * speed;
  ball.owner = null;
  if (hard) {
    ball.vz = 210;
    ball.z = 1;
  }
}

// 球员带球：球粘在球员身前一步，速度跟上球员。
export function dribbleBall(ball, player) {
  const dx = player.faceX;
  const dy = player.faceY;
  ball.x = player.x + dx * 20;
  ball.y = player.y + dy * 20;
  ball.vx = player.vx * 0.9;
  ball.vy = player.vy * 0.9;
  ball.owner = player;
}

export function resetBall(ball, kickoffTeam) {
  ball.x = PITCH.x + PITCH.w / 2;
  ball.y = PITCH.y + PITCH.h / 2;
  ball.vx = 0;
  ball.vy = 0;
  ball.z = 0;
  ball.vz = 0;
  ball.owner = null;
  ball.lastTouch = kickoffTeam;
}

// 返回 'blue' | 'red' | null：球进了哪边的门（球越过门线且在门洞内）。
export function updateBall(ball, dt) {
  if (ball.owner) return null;
  const damp = Math.exp(-BALL_FRICTION * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  if (ballSpeed(ball) < 6) {
    ball.vx = 0;
    ball.vy = 0;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.spin += ballSpeed(ball) * dt * 0.02;

  // 腾空的球：重力把它拉回地面。
  if (ball.z > 0 || ball.vz !== 0) {
    ball.vz -= 620 * dt;
    ball.z += ball.vz * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }

  const top = PITCH.y + BALL_R;
  const bottom = PITCH.y + PITCH.h - BALL_R;
  const goalTop = PITCH.y + PITCH.h / 2 - GOAL_MOUTH / 2;
  const goalBottom = PITCH.y + PITCH.h / 2 + GOAL_MOUTH / 2;
  const inMouth = ball.y > goalTop + 2 && ball.y < goalBottom - 2;

  // 上下边线永远反弹。
  if (ball.y < top) { ball.y = top; ball.vy = Math.abs(ball.vy) * 0.72; }
  if (ball.y > bottom) { ball.y = bottom; ball.vy = -Math.abs(ball.vy) * 0.72; }

  // 左右：门洞内进球，门洞外反弹；门柱附近给一点弹性。
  const leftLine = PITCH.x + BALL_R;
  const rightLine = PITCH.x + PITCH.w - BALL_R;
  if (ball.x < leftLine) {
    // 左门属于红队：球进左门，蓝队得分。
    if (inMouth && ball.vx < 0) return 'blue';
    ball.x = leftLine;
    ball.vx = Math.abs(ball.vx) * 0.72;
  }
  if (ball.x > rightLine) {
    if (inMouth && ball.vx > 0) {
      return 'red'; // 右门属于蓝队，球进右门是红队进球
    }
    ball.x = rightLine;
    ball.vx = -Math.abs(ball.vx) * 0.72;
  }
  return null;
}
