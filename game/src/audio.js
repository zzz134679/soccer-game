// 全部音效都用 WebAudio 现场合成，不带任何音频文件：
// 踢球是短促的低频敲击，哨声是两声高频，进球是观众的欢呼噪声。
export function createAudio() {
  let ctx = null;
  const audio = { enabled: true };

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type, gainValue, slideTo) {
    const c = ensure();
    if (!c || !audio.enabled) return;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    gain.gain.setValueAtTime(gainValue, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    osc.connect(gain).connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + dur);
  }

  function noise(dur, gainValue, lowpass) {
    const c = ensure();
    if (!c || !audio.enabled) return;
    const len = Math.floor(c.sampleRate * dur);
    const buffer = c.createBuffer(1, len, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = c.createGain();
    gain.gain.value = gainValue;
    src.connect(filter).connect(gain).connect(c.destination);
    src.start();
  }

  audio.kick = (hard) => tone(hard ? 150 : 110, 0.09, 'sine', hard ? 0.5 : 0.3, 60);
  audio.whistle = (long) => {
    tone(2350, long ? 0.5 : 0.18, 'square', 0.12);
    if (long) setTimeout(() => tone(2350, 0.5, 'square', 0.12), 550);
  };
  audio.goal = () => {
    noise(1.4, 0.35, 900);
    tone(523, 0.35, 'triangle', 0.18, 784);
  };
  audio.click = () => tone(700, 0.05, 'sine', 0.15);
  audio.unlock = ensure; // 第一次用户交互时建好上下文，之后才有声
  return audio;
}
