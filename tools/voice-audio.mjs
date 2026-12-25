// Audio helpers for make-voices: decode with ffmpeg, trim, level, cut single sounds, encode MP3.
// Also a small MP3 reader that the tests use to check embedded clips (no packages needed).
import { spawnSync } from 'node:child_process';

export const RATE = 24000;
const FFMPEG = process.env.FFMPEG || 'ffmpeg';

export function hasFfmpeg() {
  const r = spawnSync(FFMPEG, ['-version'], { encoding: 'utf8' });
  return r.status === 0;
}

// Any audio file (wav, mp3, raw PCM with fmt given) -> Float32Array mono at RATE
export function decode(buf, inputArgs = []) {
  const r = spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', ...inputArgs, '-i', 'pipe:0', '-ac', '1', '-ar', String(RATE), '-f', 'f32le', 'pipe:1'],
    { input: buf, maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error('ffmpeg could not read the audio: ' + String(r.stderr).slice(0, 300));
  const b = r.stdout;
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
}

// Float32Array -> MP3 bytes (mono, RATE, constant bitrate)
export function encodeMp3(x, kbps = 40) {
  const pcm = Buffer.from(x.buffer, x.byteOffset, x.byteLength);
  const r = spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', 'pipe:0',
    '-c:a', 'libmp3lame', '-b:a', kbps + 'k', '-ac', '1', '-ar', String(RATE), '-f', 'mp3', 'pipe:1'], { input: pcm, maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error('ffmpeg could not make the MP3: ' + String(r.stderr).slice(0, 300));
  return r.stdout;
}

// ---------- analysis ----------
const HOP = Math.round(RATE * 0.01), WIN = Math.round(RATE * 0.025);

export function frames(x) {
  const out = [];
  for (let s = 0; s + WIN <= x.length || (s === 0 && x.length); s += HOP) {
    const e = Math.min(x.length, s + WIN);
    let sum = 0, zc = 0;
    for (let i = s; i < e; i++) { sum += x[i] * x[i]; if (i > s && (x[i] >= 0) !== (x[i - 1] >= 0)) zc++; }
    const n = Math.max(1, e - s);
    out.push({ start: s, rms: Math.sqrt(sum / n), zcr: zc / n, voiced: voicing(x, s, e) });
    if (e >= x.length) break;
  }
  return out;
}

// Normalised autocorrelation peak for pitch 80-400 Hz. Above ~0.5 means voiced (vocal cords moving).
function voicing(x, s, e) {
  const minLag = Math.floor(RATE / 400), maxLag = Math.floor(RATE / 80);
  if (e - s < maxLag * 1.2) return 0;
  let e0 = 0; for (let i = s; i < e; i++) e0 += x[i] * x[i];
  if (e0 < 1e-7) return 0;
  let best = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let c = 0, e1 = 0;
    for (let i = s; i + lag < e; i++) { c += x[i] * x[i + lag]; e1 += x[i + lag] * x[i + lag]; }
    const v = c / Math.sqrt(e0 * e1 + 1e-12);
    if (v > best) best = v;
  }
  return best;
}

export const peak = (x) => { let p = 0; for (const v of x) { const a = Math.abs(v); if (a > p) p = a; } return p; };

// Where the sound starts and ends: first/last 10 ms frame louder than -45 dB under the peak
export function speechBounds(x, relDb = -45) {
  const f = frames(x), p = Math.max(1e-6, Math.max(...f.map(q => q.rms)));
  const thr = p * Math.pow(10, relDb / 20);
  let a = f.findIndex(q => q.rms > thr), b = f.length - 1 - [...f].reverse().findIndex(q => q.rms > thr);
  if (a < 0) return null;
  return { start: f[a].start, end: Math.min(x.length, f[b].start + WIN) };
}

// Trim silence (keep a few ms), set the peak to -1 dB, 8 ms fades so there is no click
export function finish(x, { marginMs = 15, fadeMs = 8, peakDb = -1 } = {}) {
  const b = speechBounds(x);
  if (!b) return new Float32Array(0);
  const m = Math.round(RATE * marginMs / 1000);
  let y = x.slice(Math.max(0, b.start - m), Math.min(x.length, b.end + m));
  const p = peak(y), g = p > 0 ? Math.pow(10, peakDb / 20) / p : 1;
  y = y.map(v => v * g);
  const f = Math.min(Math.round(RATE * fadeMs / 1000), Math.floor(y.length / 3));
  for (let i = 0; i < f; i++) { const k = i / f; y[i] *= k; y[y.length - 1 - i] *= k; }
  return y;
}

export const seconds = (x) => x.length / RATE;

// Share of 10 ms frames that are voiced
export function voicedShare(x) {
  const f = frames(x).filter(q => q.rms > peak(x) * 0.05);
  return f.length ? f.filter(q => q.voiced > 0.5).length / f.length : 0;
}

// ---------- cutting one sound out of a word ----------
// kind: 'stretch' (s f m n l r v z sh th th2), 'vowel' (a e i o u), 'stop' (t p k), 'vstop' (b d g j),
//       'breath' (h ch), 'glide' (w y qu), 'end' (x ng: the sound after the vowel)
export function cutSound(x, kind) {
  const b = speechBounds(x, -40);
  if (!b) return null;
  const y = x.slice(b.start, b.end);
  const f = frames(y), maxR = Math.max(...f.map(q => q.rms));
  // a stretched m n l r v z is voiced too, but quieter than the vowel after it
  const vowelShare = kind === 'stretch' ? 0.6 : 0.35;
  const loudVoiced = (q) => q.voiced > 0.55 && q.rms > maxR * vowelShare;
  // the vowel: first run of 3+ loud voiced frames
  let v0 = -1;
  for (let i = 0; i + 2 < f.length; i++) if (loudVoiced(f[i]) && loudVoiced(f[i + 1]) && loudVoiced(f[i + 2])) { v0 = i; break; }
  let v1 = v0; if (v0 >= 0) while (v1 + 1 < f.length && f[v1 + 1].voiced > 0.45 && f[v1 + 1].rms > maxR * 0.2) v1++;
  const at = (i) => Math.min(y.length, f[Math.max(0, Math.min(f.length - 1, i))].start);
  const firstVoiced = f.findIndex(q => q.voiced > 0.5 && q.rms > maxR * 0.1);
  const ms = (n) => Math.round(RATE * n / 1000);
  const mid = (s, e, share) => { const len = e - s, keep = Math.round(len * share); const o = s + Math.round((len - keep) / 2); return [o, o + keep]; };
  let s, e;
  switch (kind) {
    case 'stretch': { if (v0 <= 0) return null; [s, e] = mid(0, at(v0), 0.7); break; }
    case 'vowel': { if (v0 < 0) return null; [s, e] = mid(at(v0), at(v1 + 1), 0.6); break; }
    case 'stop': { s = 0; e = firstVoiced > 0 ? at(firstVoiced) : ms(120); e = Math.min(e, ms(200)); break; }
    case 'vstop': { s = 0; e = Math.min(v0 > 0 ? at(v0) : ms(70), ms(70)); break; }
    case 'affricate': { s = 0; e = Math.min(v0 > 0 ? at(v0) : ms(110), ms(110)); break; }
    case 'breath': { s = 0; e = firstVoiced > 0 ? at(firstVoiced) : ms(150); e = Math.min(e, ms(250)); break; }
    case 'glide': { if (v0 <= 0) return null; s = 0; e = Math.min(at(v0), ms(320)); break; }
    case 'end': { if (v1 < 0) return null; s = at(v1 + 1); e = y.length; break; }
    default: return null;
  }
  if (e - s < ms(30)) return null;
  return y.slice(s, e);
}

// ---------- reading MP3 (for checks) ----------
const BITRATES = { 1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], 2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160] };
const RATES = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };

// Returns { frames, seconds } for MPEG-1/2/2.5 Layer III data, or null if it is not valid MP3
export function mp3Info(buf) {
  let i = 0;
  if (buf.length > 10 && buf.toString('latin1', 0, 3) === 'ID3') {
    i = 10 + ((buf[6] & 0x7f) << 21 | (buf[7] & 0x7f) << 14 | (buf[8] & 0x7f) << 7 | (buf[9] & 0x7f));
  }
  let n = 0, sec = 0;
  while (i + 4 <= buf.length) {
    if (buf[i] !== 0xff || (buf[i + 1] & 0xe0) !== 0xe0) { if (n === 0) { i++; if (i > 4096) return null; continue; } break; }
    const ver = (buf[i + 1] >> 3) & 3, layer = (buf[i + 1] >> 1) & 3, br = buf[i + 2] >> 4, sr = (buf[i + 2] >> 2) & 3, pad = (buf[i + 2] >> 1) & 1;
    if (ver === 1 || layer !== 1 || br === 0 || br === 15 || sr === 3) { if (n === 0) return null; break; }
    const rate = RATES[ver][sr], kbps = BITRATES[ver === 3 ? 1 : 2][br];
    const samples = ver === 3 ? 1152 : 576;
    const len = Math.floor((ver === 3 ? 144 : 72) * kbps * 1000 / rate) + pad;
    if (len < 4) return null;
    n++; sec += samples / rate; i += len;
  }
  return n ? { frames: n, seconds: sec } : null;
}

export const dataUrl = (mp3) => 'data:audio/mpeg;base64,' + Buffer.from(mp3).toString('base64');

// One clip with n words and pauses between them -> n clips, or null if it cannot be cut into exactly n.
export function splitWords(x, n) {
  const f = frames(x), top = Math.max(...f.map(q => q.rms));
  for (const db of [-40, -35, -45, -30]) for (const gapMs of [450, 350, 250, 600, 180, 800, 1000]) {
    const thr = top * Math.pow(10, db / 20), gap = gapMs / 10, runs = [];
    f.forEach((q, i) => { if (q.rms <= thr) return; const r = runs[runs.length - 1]; if (r && i - r[1] <= gap) r[1] = i; else runs.push([i, i]); });
    const real = runs.filter(r => r[1] - r[0] >= 6);
    if (real.length !== n) continue;
    const pad = Math.round(RATE * 0.08);
    return real.map((r, k) => { const a = Math.max(k ? f[real[k - 1][1]].start + WIN : 0, f[r[0]].start - pad), b = Math.min(k + 1 < n ? f[real[k + 1][0]].start : x.length, f[r[1]].start + WIN + pad); return x.slice(a, b); });
  }
  return null;
}
