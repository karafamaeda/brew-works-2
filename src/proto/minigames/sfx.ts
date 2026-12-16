// 効果音（WebAudio で全部合成。録音ファイルなし）。sound.md の方針：作業の音は本物っぽく、ご褒美は派手に。
let ac: AudioContext | null = null;
let out: GainNode;
let nbuf: AudioBuffer;
export let muted = false;
export function setMuted(m: boolean) { muted = m; if (out) out.gain.value = m ? 0 : 0.8; }

const mtof = (m: number) => 440 * 2 ** ((m - 69) / 12);

/** 最初のタップで呼ぶ（ブラウザの決まり） */
export function unlock() {
  if (!ac) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ac = new AC();
    const comp = ac.createDynamicsCompressor();
    out = ac.createGain();
    out.gain.value = muted ? 0 : 0.8;
    out.connect(comp); comp.connect(ac.destination);
    nbuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = nbuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state === 'suspended') ac.resume();
}
const now = () => (ac ? ac.currentTime + 0.01 : 0);

function env(g: GainNode, t: number, v: number, a: number, d: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}
type TO = { to?: number; st?: number; lp?: number; lpTo?: number; a?: number };
function tone(t: number, f: number, d: number, v = 0.2, type: OscillatorType = 'sine', o: TO = {}) {
  if (!ac) return;
  const s = ac.createOscillator(), g = ac.createGain();
  s.type = type; s.frequency.setValueAtTime(f, t);
  if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + (o.st || d));
  let n: AudioNode = s;
  if (o.lp) { const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(o.lp, t); if (o.lpTo) fl.frequency.exponentialRampToValueAtTime(o.lpTo, t + d); s.connect(fl); n = fl; }
  n.connect(g); g.connect(out); env(g, t, v, o.a || 0.005, d); s.start(t); s.stop(t + d + 0.05);
}
function noise(t: number, d: number, v = 0.2, ft: BiquadFilterType = 'bandpass', f = 1000, o: { to?: number; q?: number; a?: number } = {}) {
  if (!ac) return;
  const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = nbuf; s.loop = true; fl.type = ft; fl.frequency.setValueAtTime(f, t);
  if (o.to) fl.frequency.exponentialRampToValueAtTime(o.to, t + d);
  fl.Q.value = o.q || 1; s.connect(fl); fl.connect(g); g.connect(out);
  env(g, t, v, o.a || 0.005, d); s.start(t, Math.random()); s.stop(t + d + 0.05);
}
const metal = (t: number, f: number, d: number, v = 0.12) => [1, 2.76, 5.4, 8.93].forEach((r, i) => tone(t, f * r, d / (1 + i * 0.6), v / (1 + i)));
const sparkle = (t: number, n = 6, v = 0.05) => { for (let i = 0; i < n; i++) tone(t + i * 0.05 + Math.random() * 0.03, mtof(96 + [0, 4, 7, 11, 12, 16][i % 6]), 0.25, v); };

// 同じ音は短い間に重ねない
const last: Record<string, number> = {};
function gate(name: string, ms: number) {
  const n = performance.now();
  if (last[name] && n - last[name] < ms) return false;
  last[name] = n; return true;
}

export const sfx = {
  tap() { const t = now(); tone(t, 900, 0.04, 0.08, 'triangle'); },
  coin() { if (!gate('coin', 50)) return; const t = now(); tone(t, 1568, 0.07, 0.07, 'square', { lp: 5000 }); tone(t + 0.07, 2093, 0.3, 0.07, 'square', { lp: 5000 }); },
  perfect() { const t = now(); [72, 76, 79, 84].forEach((m, i) => tone(t + i * 0.06, mtof(m), 0.3, 0.12, 'triangle')); tone(t + 0.24, mtof(88), 0.5, 0.06, 'sine'); sparkle(t + 0.2, 6, 0.05); },
  good() { const t = now(); tone(t, mtof(72), 0.15, 0.12, 'triangle'); tone(t + 0.08, mtof(79), 0.25, 0.12, 'triangle'); },
  miss() { const t = now(); noise(t, 0.25, 0.25, 'lowpass', 400, { to: 150 }); tone(t, 140, 0.25, 0.2, 'sine', { to: 70 }); },
  combo(n: number) { const t = now(); const m = 79 + [0, 2, 4, 7, 9, 12][(n - 1) % 6]; tone(t, mtof(m), 0.18, 0.07, 'square', { lp: 3000 }); if (n % 6 === 0) sparkle(t + 0.05, 8, 0.06); },
  card() { const t = now(); noise(t, 0.12, 0.1, 'highpass', 3000); [84, 88, 91].forEach((m, i) => tone(t + 0.12 + i * 0.07, mtof(m), 0.4, 0.06)); },
  pof() { const t = now(); noise(t, 0.12, 0.3, 'lowpass', 900, { to: 200 }); tone(t, 220, 0.1, 0.12, 'sine', { to: 90 }); },
  splash() { const t = now(); noise(t, 0.25, 0.22, 'bandpass', 1400, { to: 500, q: 0.8 }); for (let i = 0; i < 4; i++) tone(t + i * 0.03, 500 + Math.random() * 500, 0.06, 0.05, 'sine', { to: 1400 }); },
  clank() { metal(now(), 420, 0.35, 0.12); },
  kegDown() { const t = now(); tone(t, 110, 0.2, 0.35, 'sine', { to: 50 }); metal(t + 0.01, 310, 0.5, 0.08); },
  squeak() { if (!gate('sq', 70)) return; const t = now(); noise(t, 0.07, 0.12, 'bandpass', 2500 + Math.random() * 1500, { q: 4 }); },
  ding() { const t = now(); metal(t, 1300, 0.6, 0.06); sparkle(t + 0.05, 4, 0.04); },
  clink() { const t = now(); metal(t, 1900, 0.5, 0.06); metal(t + 0.09, 2300, 0.4, 0.05); },
  hiss() { if (!gate('hiss', 120)) return; noise(now(), 0.5, 0.12, 'highpass', 5000, { a: 0.03 }); },
  fixed() { const t = now(); metal(t, 700, 0.2, 0.1); tone(t + 0.06, mtof(84), 0.2, 0.06, 'triangle'); },
  bubble() { if (!gate('bub', 60)) return; const t = now(); const f = 300 + Math.random() * 300; tone(t, f, 0.06, 0.06, 'sine', { to: f * 2.2 }); },
  jam() { const t = now(); noise(t, 0.4, 0.3, 'lowpass', 300); metal(t, 150, 0.4, 0.15); },
  whoosh() { noise(now(), 0.2, 0.12, 'bandpass', 800, { to: 2500, q: 0.7 }); },
};

function fizz(v: number) {
  if (!ac) return;
  const t = ac.currentTime + Math.random() * 0.03;
  const f = 2500 + Math.random() * 3500;
  tone(t, f, 0.015, 0.012 * v, 'sine', { to: f * 1.3 });
}

/** 押している間ずっと鳴る音。set(0..1) で高さ・強さを変える */
export interface Loop { set(x: number): void; stop(): void }
export function loop(kind: 'grind' | 'heat' | 'pour' | 'fill' | 'gurgle' | 'scrub' | 'sanitize'): Loop {
  if (!ac) return { set() { }, stop() { } };
  const a = ac;
  const t = a.currentTime;
  const g = a.createGain(); g.gain.setValueAtTime(0.0001, t); g.connect(out);
  const nodes: AudioScheduledSourceNode[] = [];
  const src = a.createBufferSource(); src.buffer = nbuf; src.loop = true; nodes.push(src);
  const fl = a.createBiquadFilter();
  src.connect(fl); fl.connect(g);
  let osc: OscillatorNode | null = null; let og: GainNode | null = null;
  let level = 0.15;
  let timer = 0;
  let resF: BiquadFilterNode | null = null;
  let fillLv = 0;
  if (kind === 'grind') {
    fl.type = 'bandpass'; fl.frequency.value = 500; fl.Q.value = 1.5; level = 0.35;
    const lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = 22; lg.gain.value = 0.15;
    lfo.connect(lg); lg.connect(g.gain); lfo.start(); nodes.push(lfo);
  } else if (kind === 'heat') {
    fl.type = 'lowpass'; fl.frequency.value = 350; level = 0.4;
  } else if (kind === 'pour' || kind === 'fill') {
    // 注ぐ音：①水流のシャー（広い帯域、ゆらぐ） ②器の中の共鳴（満ちるほど高くなる「トクトク」） ③細かい泡のはじける音
    const vol = kind === 'pour' ? 1 : 0.7;
    fl.type = 'bandpass'; fl.frequency.value = 2600; fl.Q.value = 0.6; level = 0.2 * vol;
    const res = a.createBiquadFilter(); res.type = 'bandpass'; res.frequency.value = 420; res.Q.value = 9;
    const rg = a.createGain(); rg.gain.value = 0.9 * vol;
    src.connect(res); res.connect(rg); rg.connect(g);
    const low = a.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 260;
    const lg = a.createGain(); lg.gain.value = 0.5 * vol; src.connect(low); low.connect(lg); lg.connect(g);
    resF = res;
    // 流れのゆらぎ
    timer = window.setInterval(() => {
      const n = a.currentTime;
      g.gain.setTargetAtTime(level * (0.7 + Math.random() * 0.5), n, 0.02);
      rg.gain.setTargetAtTime((0.6 + Math.random() * 0.6) * vol, n, 0.015);
      if (Math.random() < 0.5) fizz(vol * (0.4 + fillLv));
    }, 45);
  } else if (kind === 'gurgle') {
    fl.type = 'lowpass'; fl.frequency.value = 400; level = 0.12;
    timer = window.setInterval(() => sfx.bubble(), 90);
  } else if (kind === 'scrub') {
    fl.type = 'bandpass'; fl.frequency.value = 3000; fl.Q.value = 1; level = 0.0001;
  } else if (kind === 'sanitize') {
    fl.type = 'highpass'; fl.frequency.value = 4000; level = 0.08;
    osc = a.createOscillator(); osc.type = 'triangle'; osc.frequency.value = 200;
    og = a.createGain(); og.gain.value = 0.03; osc.connect(og); og.connect(g); osc.start(); nodes.push(osc);
  }
  src.start();
  g.gain.exponentialRampToValueAtTime(Math.max(level, 0.0001), t + 0.05);
  return {
    set(x: number) {
      const n = a.currentTime;
      if (kind === 'grind') fl.frequency.setTargetAtTime(400 + x * 900, n, 0.05);
      if (kind === 'heat') fl.frequency.setTargetAtTime(250 + x * 500, n, 0.1);
      if ((kind === 'pour' || kind === 'fill') && resF) { fillLv = x; resF.frequency.setTargetAtTime(380 * 2 ** (x * 1.9), n, 0.05); fl.frequency.setTargetAtTime(2400 + x * 1200, n, 0.1); }
      if (kind === 'gurgle') fl.frequency.setTargetAtTime(300 + x * 1500, n, 0.05);
      if (kind === 'scrub') g.gain.setTargetAtTime(0.0001 + Math.min(x, 1) * 0.25, n, 0.03);
      if (kind === 'sanitize' && osc) osc.frequency.setTargetAtTime(180 + x * 500, n, 0.05);
    },
    stop() {
      const n = a.currentTime;
      g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0.0001, n, 0.04);
      nodes.forEach((s) => s.stop(n + 0.2));
      if (timer) clearInterval(timer);
    },
  };
}

export function buzz(ms: number | number[]) {
  try { if (!muted) navigator.vibrate?.(ms); } catch { /* 対応していない端末 */ }
}
