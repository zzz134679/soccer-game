// 截图模式：?shot=start|play|goal|end 把比赛摆成固定造型，
// 截图是游戏自己在浏览器里实时渲染的同一帧；?clock=N 可改开局倒计时（秒）。
// 正常游玩不带参数，什么都不会变。
import { FORMATION, GOAL_DEPTH, MATCH_SECONDS, PITCH } from './config.js';

export function parseShotParams() {
  const q = new URLSearchParams(window.location.search);
  return {
    shot: q.get('shot'),
    clock: q.has('clock') ? Math.max(5, Number(q.get('clock')) || MATCH_SECONDS) : MATCH_SECONDS,
    frame: q.has('frame'), // ?frame=1：画布固定 1280×720 居中（元素截图用，窗口尺寸调不了时）
  };
}

// 按阵型把两队摆回开球位置；kickingTeam 的前锋站在中圈准备开球。
export function placeFormation(game, kickingTeam) {
  for (let team = 0; team < 2; team++) {
    for (let i = 0; i < 5; i++) {
      const p = game.players[team][i];
      const [fx, fy] = FORMATION[team][i];
      p.x = PITCH.x + PITCH.w * fx;
      p.y = PITCH.y + PITCH.h * fy;
      p.vx = 0;
      p.vy = 0;
      p.faceX = team === 0 ? 1 : -1;
      p.faceY = 0;
      p.stamina = 100;
      p.hasBall = false;
      p.kickCooldown = 0;
      p.diveT = 0;
    }
  }
  const kicker = game.players[kickingTeam][4];
  kicker.x = PITCH.x + PITCH.w / 2 - (kickingTeam === 0 ? 24 : -24);
  kicker.y = PITCH.y + PITCH.h / 2;
}

// 给定 shot 名，摆好整局状态。返回 true 表示已进入截图模式。
export function applyShot(game, shot) {
  if (!shot) return false;
  const blue = game.players[0];
  const red = game.players[1];
  if (shot === 'start') {
    placeFormation(game, 0);
    game.ball.x = PITCH.x + PITCH.w / 2;
    game.ball.y = PITCH.y + PITCH.h / 2;
    game.ball.vx = 0; game.ball.vy = 0; game.ball.z = 0; game.ball.vz = 0;
    game.ball.owner = null;
    game.score = [0, 0];
    game.clock = MATCH_SECONDS;
    game.state = 'kickoff';
  } else if (shot === 'play') {
    placeFormation(game, 0);
    // 队长带球突破到右路：身后红队 5 号正追上来（还有 110 像素才贴住），
    // 侧面红队 2 号补位，前方蓝队 4 号跑出了接应空当。
    const cap = blue[1];
    cap.x = PITCH.x + PITCH.w * 0.62;
    cap.y = PITCH.y + PITCH.h * 0.42;
    cap.faceX = 1; cap.faceY = 0.2;
    game.ball.owner = cap;
    cap.hasBall = true;
    game.ball.x = cap.x + 20;
    game.ball.y = cap.y + 4;
    game.ball.vx = 0; game.ball.vy = 0;
    red[4].x = cap.x - 110; red[4].y = cap.y + 40;
    red[1].x = cap.x + 130; red[1].y = cap.y - 90;
    blue[4].x = cap.x + 180; blue[4].y = cap.y + 110;
    blue[2].x = cap.x - 80; blue[2].y = cap.y - 130;
    game.score = [0, 0];
    game.clock = 87; // 1:27，比赛进行中
    game.state = 'play';
  } else if (shot === 'goal') {
    placeFormation(game, 0);
    // 球已进右门网窝，红队门将扑倒在地，蓝队前锋举手庆祝。
    game.ball.x = PITCH.x + PITCH.w + GOAL_DEPTH - 8;
    game.ball.y = PITCH.y + PITCH.h / 2 - 20;
    game.ball.vx = 0; game.ball.vy = 0; game.ball.z = 0;
    game.ball.owner = null;
    red[0].x = PITCH.x + PITCH.w - 30;
    red[0].y = PITCH.y + PITCH.h / 2 + 60;
    red[0].diveT = 0.4;
    blue[4].x = PITCH.x + PITCH.w - 190;
    blue[4].y = PITCH.y + PITCH.h / 2 - 90;
    blue[1].x = PITCH.x + PITCH.w - 260;
    blue[1].y = PITCH.y + PITCH.h / 2 + 40;
    game.score = [1, 0];
    game.clock = 64; // 1:04
    game.state = 'goal';
    game.goalT = 2.2;
    game.lastGoal = 0;
    for (const person of game.crowd) person.jump = 0.5;
  } else if (shot === 'end') {
    placeFormation(game, 0);
    game.ball.x = PITCH.x + PITCH.w / 2;
    game.ball.y = PITCH.y + PITCH.h / 2;
    game.ball.vx = 0; game.ball.vy = 0;
    game.ball.owner = null;
    game.score = [2, 1];
    game.clock = 0;
    game.state = 'fulltime';
  } else {
    return false;
  }
  return true;
}
