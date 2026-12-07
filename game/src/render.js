// 全部画面都画在这里：雨夜街头球场、灯光、雨丝、观众、球员、球、记分牌与横幅。
// 画布按 1280×720 的逻辑尺寸缩放，任何窗口都铺满。
import {
  BALL_R, COLORS, GOAL_DEPTH, GOAL_MOUTH, PITCH, PLAYER_R, TEAM_BLUE,
  TEAM_STYLE, VIEW_H, VIEW_W,
} from './config.js';

export function createRain(count) {
  const drops = [];
  for (let i = 0; i < count; i++) {
    drops.push({
      x: Math.random() * VIEW_W,
      y: Math.random() * VIEW_H,
      len: 10 + Math.random() * 14,
      speed: 520 + Math.random() * 260,
    });
  }
  return drops;
}

export function createCrowd() {
  const people = [];
  for (let side = 0; side < 2; side++) {
    const y = side === 0 ? 34 : VIEW_H - 26;
    for (let x = 30; x < VIEW_W - 20; x += 17) {
      people.push({
        x: x + Math.random() * 8,
        y: y + Math.random() * 8,
        color: COLORS.crowd[(Math.random() * COLORS.crowd.length) | 0],
        phase: Math.random() * Math.PI * 2,
        jump: 0,
      });
    }
  }
  return people;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPitch(ctx, time) {
  // 夜空与湿草地：深绿相间条纹，雨后反光。
  ctx.fillStyle = COLORS.night;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? COLORS.grassA : COLORS.grassB;
    ctx.fillRect(PITCH.x, PITCH.y + (PITCH.h / 8) * i, PITCH.w, PITCH.h / 8 + 1);
  }
  // 湿地面反光：几处淡淡的暖光晕。
  const sheen = ctx.createRadialGradient(300, 300, 10, 300, 300, 260);
  sheen.addColorStop(0, 'rgba(255, 210, 122, 0.07)');
  sheen.addColorStop(1, 'rgba(255, 210, 122, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);

  // 白线：边线、中线、中圈、禁区。
  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.line;
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(x0, x0 + dir * 120), PITCH.y + PITCH.h / 2 - 110, 120, 220);
    ctx.strokeRect(Math.min(x0, x0 + dir * 52), PITCH.y + PITCH.h / 2 - 58, 52, 116);
  }
}

function drawGoals(ctx) {
  const cy = PITCH.y + PITCH.h / 2;
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x - GOAL_DEPTH : PITCH.x + PITCH.w;
    const x1 = side === 0 ? PITCH.x : PITCH.x + PITCH.w + GOAL_DEPTH;
    // 球网：半透明网格。
    ctx.fillStyle = 'rgba(240, 244, 240, 0.16)';
    ctx.fillRect(Math.min(x0, x1), cy - GOAL_MOUTH / 2, GOAL_DEPTH, GOAL_MOUTH);
    ctx.strokeStyle = 'rgba(240, 244, 240, 0.45)';
    ctx.lineWidth = 1;
    for (let gx = Math.min(x0, x1); gx <= Math.max(x0, x1); gx += 8) {
      ctx.beginPath(); ctx.moveTo(gx, cy - GOAL_MOUTH / 2); ctx.lineTo(gx, cy + GOAL_MOUTH / 2); ctx.stroke();
    }
    for (let gy = cy - GOAL_MOUTH / 2; gy <= cy + GOAL_MOUTH / 2; gy += 8) {
      ctx.beginPath(); ctx.moveTo(Math.min(x0, x1), gy); ctx.lineTo(Math.max(x0, x1), gy); ctx.stroke();
    }
    // 门柱：红白相间。
    ctx.lineWidth = 6;
    for (const gy of [cy - GOAL_MOUTH / 2, cy + GOAL_MOUTH / 2]) {
      ctx.strokeStyle = '#f4f6f0';
      ctx.beginPath();
      ctx.moveTo(Math.min(x0, x1), gy);
      ctx.lineTo(Math.max(x0, x1), gy);
      ctx.stroke();
    }
    ctx.strokeStyle = '#e0403a';
    ctx.beginPath();
    ctx.moveTo(side === 0 ? PITCH.x : PITCH.x + PITCH.w, cy - GOAL_MOUTH / 2);
    ctx.lineTo(side === 0 ? PITCH.x : PITCH.x + PITCH.w, cy + GOAL_MOUTH / 2);
    ctx.stroke();
  }
}

function drawLamps(ctx, time) {
  // 四盏街灯：暖黄光晕洒在湿草地上，灯柱立在场角外。
  const lamps = [
    [PITCH.x - 34, PITCH.y - 30], [PITCH.x + PITCH.w + 34, PITCH.y - 30],
    [PITCH.x - 34, PITCH.y + PITCH.h + 30], [PITCH.x + PITCH.w + 34, PITCH.y + PITCH.h + 30],
  ];
  for (const [lx, ly] of lamps) {
    const flicker = 0.9 + Math.sin(time * 2.1 + lx) * 0.05;
    const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 150 * flicker);
    glow.addColorStop(0, COLORS.lampGlow);
    glow.addColorStop(1, 'rgba(255, 196, 90, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 160, ly - 160, 320, 320);
    ctx.strokeStyle = '#3a3f47';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(lx, ly + 46); ctx.lineTo(lx, ly); ctx.stroke();
    ctx.fillStyle = COLORS.lampCore;
    ctx.beginPath(); ctx.arc(lx, ly, 9, 0, Math.PI * 2); ctx.fill();
  }
}

function drawRain(ctx, drops, dt) {
  ctx.strokeStyle = 'rgba(190, 210, 235, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const d of drops) {
    d.y += d.speed * dt;
    d.x += d.speed * dt * 0.18; // 雨斜着落
    if (d.y > VIEW_H) { d.y = -20; d.x = Math.random() * (VIEW_W + 100) - 50; }
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(d.x - d.len * 0.18, d.y - d.len);
  }
  ctx.stroke();
}

function drawCrowd(ctx, crowd, time) {
  for (const person of crowd) {
    const bounce = person.jump > 0 ? Math.sin(person.jump * Math.PI) * 12 : Math.sin(time * 2 + person.phase) * 1.2;
    ctx.fillStyle = person.color;
    ctx.beginPath();
    ctx.arc(person.x, person.y - bounce, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer(ctx, p, isCaptain, time) {
  const style = TEAM_STYLE[p.team];
  // 湿地面上的倒影：压扁的半透明椭圆。
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + PLAYER_R + 3, PLAYER_R * 0.9, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // 扑救动画：身体横过来。
  const diving = p.diveT > 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (diving) ctx.rotate(p.team === TEAM_BLUE ? -0.9 : 0.9);
  // 腿（短裤）与身体（球衣）。
  ctx.fillStyle = style.shorts;
  ctx.fillRect(-7, 2, 14, 10);
  ctx.fillStyle = style.shirt;
  ctx.beginPath();
  ctx.arc(0, 0, PLAYER_R, 0, Math.PI * 2);
  ctx.fill();
  // 球衣号码。
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.index + 1), 0, 0);
  // 头与肤色。
  ctx.fillStyle = style.skin;
  ctx.beginPath();
  ctx.arc(p.faceX * 4, -PLAYER_R - 4 + p.faceY * 3, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // 队长光环 + 体力条。
  if (isCaptain) {
    ctx.strokeStyle = '#ffd27a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 6 + Math.sin(time * 4) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(p.x - 18, p.y - PLAYER_R - 22, 36, 5);
    ctx.fillStyle = p.stamina > 25 ? '#7ee787' : '#ff7b72';
    ctx.fillRect(p.x - 18, p.y - PLAYER_R - 22, 36 * (p.stamina / 100), 5);
  }
}

function drawBall(ctx, ball) {
  // 影子留在地面，球腾空时影子不变、球本体上移。
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + BALL_R + 2, BALL_R * (1 - ball.z / 160), 3, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = ball.y - ball.z;
  ctx.fillStyle = COLORS.ball;
  ctx.beginPath();
  ctx.arc(ball.x, by, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // 五边形斑点随滚动旋转，球在高速时也看得清。
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(ball.x + Math.cos(ball.spin) * 3, by + Math.sin(ball.spin) * 3, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x - Math.cos(ball.spin + 1.2) * 4, by - Math.sin(ball.spin + 1.2) * 4, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

function drawScoreboard(ctx, score, clockSeconds, state) {
  const cx = VIEW_W / 2;
  ctx.fillStyle = 'rgba(8, 12, 18, 0.88)';
  roundRect(ctx, cx - 250, 8, 500, 62, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 210, 122, 0.5)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, cx - 250, 8, 500, 62, 10);
  ctx.stroke();
  const mm = Math.floor(Math.max(0, clockSeconds) / 60);
  const ss = Math.floor(Math.max(0, clockSeconds) % 60);
  const clock = `${mm}:${String(ss).padStart(2, '0')}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#2f7fe0';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('蓝队 BLUE', cx - 165, 32);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(`${score[0]}  —  ${score[1]}`, cx, 32);
  ctx.fillStyle = '#e0403a';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('红队 RED', cx + 165, 32);
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(clock, cx, 56);
  // 操作提示放在记分牌下方、球场上方，不与时钟重叠。
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '13px sans-serif';
  ctx.fillText(state === 'play' ? 'WASD/方向键移动 · 空格踢球 · Shift 冲刺 · 鼠标点击朝该点踢' : '雨夜街头足球 · 5 人制 · 2 分钟一局', cx, 86);
}

function drawBanner(ctx, text, sub, color) {
  ctx.fillStyle = 'rgba(8, 12, 18, 0.72)';
  ctx.fillRect(0, VIEW_H / 2 - 78, VIEW_W, 156);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(text, VIEW_W / 2, VIEW_H / 2 - 18);
  ctx.fillStyle = '#ffffff';
  ctx.font = '24px sans-serif';
  ctx.fillText(sub, VIEW_W / 2, VIEW_H / 2 + 38);
}

export function render(ctx, game, dt, time) {
  drawPitch(ctx, time);
  drawLamps(ctx, time);
  drawGoals(ctx);
  drawCrowd(ctx, game.crowd, time);
  const players = [...game.players[0], ...game.players[1]];
  // 按 y 排序再画：下面的球员（离观众更近）盖住上面的，站位重叠时不遮脸。
  players.sort((a, b) => a.y - b.y);
  // 先画没球的，再画带球的，最后画球，保证球在最上层。
  for (const p of players) drawPlayer(ctx, p, p === game.captain, time);
  drawBall(ctx, game.ball);
  drawRain(ctx, game.rain, dt);
  drawScoreboard(ctx, game.score, game.clock, game.state);
  if (game.state === 'title') {
    ctx.fillStyle = 'rgba(8, 12, 18, 0.66)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd27a';
    ctx.font = 'bold 72px sans-serif';
    ctx.fillText('雨夜街头足球', VIEW_W / 2, 250);
    ctx.fillStyle = '#ffffff';
    ctx.font = '26px sans-serif';
    ctx.fillText('RAINY NIGHT STREET SOCCER · 5 人制 · 2 分钟一局', VIEW_W / 2, 310);
    ctx.font = '20px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('你是蓝队队长（金色光环）。带球突破红队防线，把球送进右边的球门。', VIEW_W / 2, 360);
    ctx.fillText('WASD / 方向键移动 · 空格射门或传球 · Shift 冲刺（耗体力）· 鼠标点击朝该点踢球', VIEW_W / 2, 394);
    ctx.fillStyle = '#ffd27a';
    roundRect(ctx, VIEW_W / 2 - 130, 440, 260, 56, 12);
    ctx.fill();
    ctx.fillStyle = '#1a1206';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('开始比赛', VIEW_W / 2, 469);
  } else if (game.state === 'goal') {
    drawBanner(ctx, game.lastGoal === 0 ? '进球！' : '红队进球！', game.lastGoal === 0 ? 'GOAL! 蓝队得分，观众沸腾了' : 'GOAL! 红队扳回一城', game.lastGoal === 0 ? '#ffd27a' : '#ff7b72');
  } else if (game.state === 'fulltime') {
    const [b, r] = game.score;
    const result = b > r ? '蓝队获胜！' : b < r ? '红队获胜' : '平局！';
    const color = b > r ? '#ffd27a' : b < r ? '#ff7b72' : '#ffffff';
    drawBanner(ctx, '比赛结束', `${b} — ${r} · ${result}　按 R 或点击重开`, color);
  } else if (game.state === 'kickoff') {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('开球！按空格或点击开始', VIEW_W / 2, VIEW_H / 2 - 120);
  }
}
