// 雨夜街头足球：整局比赛共用的常量。所有数值都按 1280×720 的逻辑画布调过，
// 球场横向，左右各一个球门；蓝队攻右门，红队攻左门。
export const VIEW_W = 1280;
export const VIEW_H = 720;

// 球场（不含记分牌条）：左右留出灯柱与观众席的位置。
export const PITCH = { x: 70, y: 96, w: 1140, h: 540 };
export const GOAL_MOUTH = 150; // 球门开口高度
export const GOAL_DEPTH = 26; // 球门框向外伸出的深度
export const MATCH_SECONDS = 120; // 一局 2 分钟

export const PLAYER_R = 13;
export const BALL_R = 8;
export const WALK_SPEED = 235;
export const SPRINT_MULT = 1.38;
export const STAMINA_MAX = 100;
export const STAMINA_DRAIN = 34; // 每秒冲刺消耗
export const STAMINA_REGEN = 16; // 每秒恢复
export const KICK_SPEED = 560; // 大力射门
export const PASS_SPEED = 400; // 地面传球
export const DRIBBLE_SPEED = 300; // 带球时球跟着脚走的最高速度
export const BALL_FRICTION = 1.55; // 球每秒的速度衰减系数（指数）
export const SHOT_LIFT = 46; // 大力射门时球离地的最高高度（像素）

export const TEAM_BLUE = 0;
export const TEAM_RED = 1;

export const TEAM_STYLE = [
  { name: '蓝队', en: 'BLUE', shirt: '#2f7fe0', shorts: '#123a6e', sock: '#dfe9ff', skin: '#f2c79b' },
  { name: '红队', en: 'RED', shirt: '#e0403a', shorts: '#6e1414', sock: '#ffdfe0', skin: '#c98d5f' },
];

// 两队 5 人制的站位：[x, y] 为相对球场的比例坐标，x=0 左门，x=1 右门。
// 蓝队攻右，红队攻左；每队 1 号是守门员，蓝队 2 号是玩家控制的队长。
export const FORMATION = [
  // 蓝队
  [
    [0.04, 0.50], // 守门员
    [0.32, 0.50], // 队长（玩家）
    [0.30, 0.22],
    [0.30, 0.78],
    [0.48, 0.50],
  ],
  // 红队
  [
    [0.96, 0.50],
    [0.68, 0.50],
    [0.70, 0.22],
    [0.70, 0.78],
    [0.52, 0.50],
  ],
];

export const COLORS = {
  night: '#0a0e14',
  grassA: '#1d5c2e',
  grassB: '#1a5230',
  line: 'rgba(235, 245, 235, 0.9)',
  lampGlow: 'rgba(255, 196, 90, 0.20)',
  lampCore: '#ffd27a',
  ball: '#f4f6f0',
  crowd: ['#e8c33c', '#e06a2f', '#7fb3e0', '#e0e0e0', '#c96ad6', '#69c46a'],
};
