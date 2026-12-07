// 键盘与鼠标输入：方向键 / WASD 移动，空格踢球，Shift 冲刺，
// 鼠标点击：开球按钮、朝着点击点踢球、终场后重开。点击位置换算回逻辑坐标。
import { VIEW_W, VIEW_H } from './config.js';

export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    moveX: 0,
    moveY: 0,
    sprint: false,
    kickQueued: false,
    clickX: null,
    clickY: null,
    clickQueued: false,
    pointerX: VIEW_W / 2,
    pointerY: VIEW_H / 2,
  };

  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
  };

  function refreshMove() {
    const left = keys.has('left') ? 1 : 0;
    const right = keys.has('right') ? 1 : 0;
    const up = keys.has('up') ? 1 : 0;
    const down = keys.has('down') ? 1 : 0;
    input.moveX = right - left;
    input.moveY = down - up;
    input.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
  }

  window.addEventListener('keydown', (event) => {
    if (KEYMAP[event.code]) {
      keys.add(KEYMAP[event.code]);
      refreshMove();
      event.preventDefault();
    } else if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
      keys.add(event.code);
      refreshMove();
    } else if (event.code === 'Space') {
      input.kickQueued = true;
      event.preventDefault();
    } else if (event.code === 'Enter' || event.code === 'KeyR') {
      input.kickQueued = true; // 开始 / 重开也走同一条确认通道
    }
  });
  window.addEventListener('keyup', (event) => {
    if (KEYMAP[event.code]) {
      keys.delete(KEYMAP[event.code]);
      refreshMove();
    } else if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
      keys.delete(event.code);
      refreshMove();
    }
  });
  window.addEventListener('blur', () => {
    keys.clear();
    refreshMove();
  });

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (VIEW_W / rect.width),
      y: (event.clientY - rect.top) * (VIEW_H / rect.height),
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event);
    input.pointerX = p.x;
    input.pointerY = p.y;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    input.clickX = p.x;
    input.clickY = p.y;
    input.clickQueued = true;
  });

  // 每帧结束时由主循环调用：只保留本帧的按下事件。
  input.endFrame = () => {
    input.kickQueued = false;
    input.clickQueued = false;
  };

  return input;
}
