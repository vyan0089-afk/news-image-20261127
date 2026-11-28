// THE TWENTY-SEVENTH v2 — Friday 27 November 2026 in one image.
// A fresh, from-scratch rebuild of the News-27 entry: denser drawn
// illustrations on every card, a status letter on every one of the 40
// stories, and a DATE CHECK with a "Not yet" line. Node 22, stdlib only,
// no network, fully deterministic (seeded noise, no clock, no random).
// Writes $MAKEFUN_OUTPUT_DIR/entry.png (default /output/entry.png).
// 40 stories / 10 regions, UTC timeline, numbered-pin map, numbers strip.
// No make.fun story, no forecast, no invented number, no invented time.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

// ------------------------------------------------------------ PNG writer
function crcTable(): number[] {
  const t: number[] = new Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
}
const CRC = crcTable();
function crcOf(b: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(kind: string, data: Buffer): Buffer {
  const head = Buffer.alloc(4);
  head.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(kind, 'ascii'), data]);
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crcOf(body), 0);
  return Buffer.concat([head, body, tail]);
}
function toPNG(w: number, h: number, px: Uint8Array): Buffer {
  const ih = Buffer.alloc(13);
  ih.writeUInt32BE(w, 0);
  ih.writeUInt32BE(h, 4);
  ih[8] = 8; ih[9] = 2; ih[10] = 0; ih[11] = 0; ih[12] = 0;
  const raw = Buffer.alloc(h * (1 + w * 3));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 3)] = 0;
    raw.set(px.subarray(y * w * 3, (y + 1) * w * 3), y * (1 + w * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', ih),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------ seeded noise
let seed = 20261127;
function rnd(): number {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}

// ------------------------------------------------------------ canvas
const W = 1024, H = 1024;
const img = new Uint8Array(W * H * 3);
type RGB = [number, number, number];
function put(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  img[i] = c[0]; img[i + 1] = c[1]; img[i + 2] = c[2];
}
function blend(x: number, y: number, c: RGB, a: number): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  img[i] = Math.round(img[i] * (1 - a) + c[0] * a);
  img[i + 1] = Math.round(img[i + 1] * (1 - a) + c[1] * a);
  img[i + 2] = Math.round(img[i + 2] * (1 - a) + c[2] * a);
}
function box(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++)
    for (let xx = x; xx < x + w; xx++) put(xx, yy, c);
}
function frame(x: number, y: number, w: number, h: number, c: RGB, t = 1): void {
  box(x, y, w, t, c); box(x, y + h - t, w, t, c);
  box(x, y, t, h, c); box(x + w - t, y, t, h, c);
}
function hline(x0: number, x1: number, y: number, c: RGB, t = 1): void {
  for (let t2 = 0; t2 < t; t2++) for (let x = x0; x <= x1; x++) put(x, y + t2, c);
}
function vline(x: number, y0: number, y1: number, c: RGB, t = 1): void {
  for (let t2 = 0; t2 < t; t2++) for (let y = y0; y <= y1; y++) put(x + t2, y, c);
}
function seg(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 1): void {
  const dx = x1 - x0, dy = y1 - y0;
  const n = Math.max(Math.abs(dx), Math.abs(dy), 1);
  for (let i = 0; i <= n; i++) {
    const x = Math.round(x0 + (dx * i) / n), y = Math.round(y0 + (dy * i) / n);
    for (let a = 0; a < t; a++) for (let b = 0; b < t; b++) put(x + a, y + b, c);
  }
}
function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++)
      if (x * x + y * y <= r * r) put(cx + x, cy + y, c);
}
function ring(cx: number, cy: number, r: number, c: RGB, t = 2): void {
  for (let a = 0; a < 360; a += 2) {
    const rad = (a * Math.PI) / 180;
    for (let k = 0; k < t; k++)
      put(Math.round(cx + (r + k) * Math.cos(rad)), Math.round(cy + (r + k) * Math.sin(rad)), c);
  }
}
function poly(pts: [number, number][], c: RGB): void {
  let minY = 1e9, maxY = -1e9;
  for (const [, y] of pts) { if (y < minY) minY = y; if (y > maxY) maxY = y; }
  for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
      if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) {
        xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2)
      for (let x = Math.ceil(xs[k]); x <= Math.floor(xs[k + 1]); x++) put(x, y, c);
  }
}
function polyLine(pts: [number, number][], c: RGB, t = 1): void {
  for (let i = 0; i + 1 < pts.length; i++) seg(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], c, t);
}
// vertical gradient with deterministic dither (adds visual richness)
function vgrad(x: number, y: number, w: number, h: number, top: RGB, bot: RGB): void {
  for (let yy = 0; yy < h; yy++) {
    const f = h <= 1 ? 0 : yy / (h - 1);
    const d = (rnd() - 0.5) * 5;
    const c: RGB = [
      Math.max(0, Math.min(255, Math.round(top[0] + (bot[0] - top[0]) * f + d))),
      Math.max(0, Math.min(255, Math.round(top[1] + (bot[1] - top[1]) * f + d))),
      Math.max(0, Math.min(255, Math.round(top[2] + (bot[2] - top[2]) * f + d))),
    ];
    for (let xx = 0; xx < w; xx++) put(x + xx, y + yy, c);
  }
}
// paper grain over a region (deterministic speckle, subtle)
function grain(x: number, y: number, w: number, h: number, amp: number, dens: number): void {
  for (let yy = y; yy < y + h; yy++)
    for (let xx = x; xx < x + w; xx++) {
      if (rnd() > dens) continue;
      const d = Math.round((rnd() - 0.5) * 2 * amp);
      const i = (yy * W + xx) * 3;
      img[i] = Math.max(0, Math.min(255, img[i] + d));
      img[i + 1] = Math.max(0, Math.min(255, img[i + 1] + d));
      img[i + 2] = Math.max(0, Math.min(255, img[i + 2] + d));
    }
}

// ------------------------------------------------------------ 5x7 font
// Glyphs written fresh for this entry: 7 rows of 5 bits each.
// Rows read top to bottom; '1' = ink.
const GLYPHS: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  a: ['00000', '00000', '01110', '00001', '01111', '10001', '01111'],
  b: ['10000', '10000', '11110', '10001', '10001', '10001', '11110'],
  c: ['00000', '00000', '01110', '10001', '10000', '10001', '01110'],
  d: ['00001', '00001', '01111', '10001', '10001', '10001', '01111'],
  e: ['00000', '00000', '01110', '10001', '11111', '10000', '01110'],
  f: ['00110', '01001', '01000', '11110', '01000', '01000', '01000'],
  g: ['00000', '01111', '10001', '10001', '01111', '00001', '01110'],
  h: ['10000', '10000', '11110', '10001', '10001', '10001', '10001'],
  i: ['00100', '00000', '01100', '00100', '00100', '00100', '01110'],
  j: ['00010', '00000', '00110', '00010', '00010', '10010', '01100'],
  k: ['10000', '10000', '10010', '10100', '11000', '10100', '10010'],
  l: ['01100', '00100', '00100', '00100', '00100', '00100', '01110'],
  m: ['00000', '00000', '11010', '10101', '10101', '10101', '10101'],
  n: ['00000', '00000', '11110', '10001', '10001', '10001', '10001'],
  o: ['00000', '00000', '01110', '10001', '10001', '10001', '01110'],
  p: ['00000', '00000', '11110', '10001', '11110', '10000', '10000'],
  q: ['00000', '00000', '01111', '10001', '01111', '00001', '00001'],
  r: ['00000', '00000', '10110', '11001', '10000', '10000', '10000'],
  s: ['00000', '00000', '01111', '10000', '01110', '00001', '11110'],
  t: ['01000', '01000', '11100', '01000', '01000', '01000', '00110'],
  u: ['00000', '00000', '10001', '10001', '10001', '10001', '01111'],
  v: ['00000', '00000', '10001', '10001', '10001', '01010', '00100'],
  w: ['00000', '00000', '10001', '10101', '10101', '10101', '01010'],
  x: ['00000', '00000', '10001', '01010', '00100', '01010', '10001'],
  y: ['00000', '00000', '10001', '10001', '01111', '00001', '01110'],
  z: ['00000', '00000', '11111', '00010', '00100', '01000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '01100', '00100', '01000'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  ';': ['00000', '01100', '01100', '00000', '01100', '00100', '01000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
  '-': ['00000', '00000', '00000', '01110', '00000', '00000', '00000'],
  '—': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
  '"': ['01010', '01010', '00000', '00000', '00000', '00000', '00000'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  '+': ['00000', '00100', '00100', '01110', '00100', '00100', '00000'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
  '·': ['00000', '00000', '00000', '01100', '01100', '00000', '00000'],
  '$': ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
  '€': ['00110', '01001', '10000', '11110', '10000', '11110', '01110'],
  '=': ['00000', '00000', '11111', '00000', '11111', '00000', '00000'],
  '>': ['01000', '00100', '00010', '00001', '00010', '00100', '01000'],
  '<': ['00010', '00100', '01000', '10000', '01000', '00100', '00010'],
};
function adv(s: number): number {
  return s === 1 ? 5 : 6 * s;
}
function textW(s: string, sc: number): number {
  let w = 0;
  for (const ch of s) w += adv(sc);
  return w === 0 ? 0 : w - (sc === 1 ? 0 : sc);
}
function drawText(x: number, y: number, s: string, sc: number, c: RGB): void {
  let cx = x;
  for (const ch of s) {
    const g = GLYPHS[ch] ?? GLYPHS['?'];
    for (let r = 0; r < 7; r++)
      for (let col = 0; col < 5; col++)
        if (g[r][col] === '1')
          box(cx + col * sc, y + r * sc, sc, sc, c);
    cx += adv(sc);
  }
}
function drawCentered(cx: number, y: number, s: string, sc: number, c: RGB): void {
  drawText(cx - Math.floor(textW(s, sc) / 2), y, s, sc, c);
}
// greedy word wrap; returns lines (never splits a word unless it is too long)
function wrap(s: string, maxW: number, sc: number): string[] {
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur === '' ? w : cur + ' ' + w;
    if (textW(test, sc) <= maxW || cur === '') cur = test;
    else { lines.push(cur); cur = w; }
  }
  if (cur !== '') lines.push(cur);
  return lines;
}
function para(x: number, y: number, s: string, maxW: number, sc: number, c: RGB, lh: number): number {
  const lines = wrap(s, maxW, sc);
  for (let i = 0; i < lines.length; i++) drawText(x, y + i * lh, lines[i], sc, c);
  return lines.length;
}

// ------------------------------------------------------------ palette
const INK: RGB = [24, 22, 20];
const PAPER: RGB = [250, 246, 236];
const PAPER2: RGB = [244, 238, 226];
const RED: RGB = [178, 34, 28];
const NAVY: RGB = [26, 42, 92];
const GOLD: RGB = [176, 128, 28];
const TEAL: RGB = [16, 110, 108];
const GREEN: RGB = [34, 120, 52];
const GREY: RGB = [96, 92, 86];
const LINE: RGB = [58, 54, 48];
const SKY: RGB = [168, 205, 226];
const SEA: RGB = [198, 220, 232];
const LAND: RGB = [232, 216, 178];

// Status system (one letter per story, explained in the legend):
// C confirmed by 2+ named sources · O official record · R reported by
// one outlet · CL one side's claim. Badge word matches the letter.
type St = 'C' | 'O' | 'R' | 'CL';
const ST_WORD: Record<St, string> = { C: 'CONFIRMED', O: 'OFFICIAL', R: 'REPORTED', CL: 'CLAIM' };
const ST_COL: Record<St, RGB> = { C: GREEN, O: NAVY, R: GOLD, CL: RED };

// ------------------------------------------------------------ the 40 stories
// All verified as Friday 27 November 2026 events or developments (see
// research brief). No forecast, no make.fun story, no invented number.
interface Story {
  n: number; place: string; beat: string; head: string; body: string;
  src: string; st: St;
}
const HEROES: Story[] = [
  { n: 1, place: 'WELLINGTON', beat: 'POLITICS',
    head: 'NZ FINAL COUNT: HUNG PARLIAMENT',
    body: '484,865 votes: right bloc 65/130, one short.',
    src: 'ELECTORAL COMMISSION · AP · WSJ', st: 'C' },
  { n: 2, place: 'GERMANY', beat: 'LABOUR',
    head: 'AMAZON WORKERS STRIKE IN 20+ COUNTRIES',
    body: '11 German sites struck; walkouts in 20+ countries.',
    src: 'UNI GLOBAL UNION · ENGADGET', st: 'C' },
  { n: 3, place: 'NEW YORK', beat: 'WEATHER',
    head: 'THANKSGIVING STORM: 900,000 STILL DARK',
    body: 'Peak near 1m out; 900,000 dark; 400+ flights axed.',
    src: 'POWEROUTAGE.US · THE TIMES', st: 'C' },
];
const CARDS: Story[] = [
  { n: 4, place: 'LONDON', beat: 'TRANSPORT',
    head: 'TUBE DRIVERS STRIKE',
    body: 'Walkouts hit the Underground from Friday; 8 days of strikes ahead.',
    src: 'TFL · BBC', st: 'C' },
  { n: 5, place: 'BRUSSELS', beat: 'EUROPE',
    head: 'EU SPLIT OVER €45BN LOAN',
    body: '24 backers, no decision: leaders split over the €45bn loan.',
    src: 'EU COUNCIL · REUTERS', st: 'C' },
  { n: 6, place: 'LONDON', beat: 'MIGRATION',
    head: 'UK MIGRATION HITS 1997 LOW',
    body: 'Net migration falls to its lowest since 1997, down 90%+ from peak.',
    src: 'ONS', st: 'O' },
  { n: 7, place: 'WASHINGTON', beat: 'DIPLOMACY',
    head: 'TRUMP TO PUTIN: PULL BACK',
    body: 'Trump presses Putin to pull back; Kremlin rejects NATO guarantees.',
    src: 'REUTERS · RBC-UKRAINE', st: 'C' },
  { n: 8, place: 'LONDON', beat: 'DEFENCE',
    head: 'UK CALLS UP 100,000',
    body: 'Britain calls up 100,000 reservists in its biggest mobilisation.',
    src: 'UK MOD · THE TIMES', st: 'C' },
  { n: 9, place: 'PYONGYANG', beat: 'DEFENCE',
    head: 'N. KOREA HALTS AID TO RUSSIA',
    body: 'N. Korea halts military aid to Russia, Kyiv intelligence says.',
    src: 'UKRAINIAN INTELLIGENCE · BRIEV', st: 'CL' },
  { n: 10, place: 'RIYADH', beat: 'CONFLICT',
    head: 'COALITION HITS HOUTHI SITE',
    body: 'Coalition destroys Houthi launch site after the refinery hit.',
    src: 'SAUDI-LED COALITION · AFP', st: 'O' },
  { n: 11, place: 'KARACHI', beat: 'DISASTER',
    head: 'KARACHI TOLL RISES TO 7',
    body: 'Collapse toll rises to 7; building chief sacked after the fall.',
    src: 'DAWN · RESCUE 1122', st: 'C' },
  { n: 12, place: 'NEW YORK', beat: 'ECONOMY',
    head: 'BLACK FRIDAY: SHOPPERS QUEUE',
    body: 'Black Friday opens; shoppers chase deals in stores and online.',
    src: 'REUTERS · ADOBE', st: 'C' },
  { n: 13, place: 'KINSHASA', beat: 'HEALTH',
    head: 'EBOLA CASES PASS 12,000',
    body: 'Ebola cases pass 12,000 in DR Congo, WHO and health ministry say.',
    src: 'WHO · DRC HEALTH MINISTRY', st: 'C' },
];
// In-brief items 14–40: one line each (place, headline, status letter).
// No per-item source is named in the research brief, so none is invented:
// the status letter is the per-item marker; sources are listed in the footer.
const BRIEF: { n: number; place: string; line: string; st: St }[] = [
  { n: 14, place: 'PARIS', line: 'Le Pen denounces EU budget drive', st: 'R' },
  { n: 15, place: 'KYIV', line: 'Russian strikes kill at least 3', st: 'R' },
  { n: 16, place: 'BERLIN', line: 'Two Iraqis held over synagogue plot', st: 'R' },
  { n: 17, place: 'WARSAW', line: 'Poland plans eastern border flight ban', st: 'R' },
  { n: 18, place: 'ROME', line: 'Italy caps foreign students in schools', st: 'R' },
  { n: 19, place: 'JERUSALEM', line: 'Israel warns Iran builds chemical weapons', st: 'CL' },
  { n: 20, place: 'BAGHDAD', line: 'Iraq shuts borders with Syria and Iran', st: 'R' },
  { n: 21, place: 'ANKARA', line: 'Turkey rejects EU Libya maritime resolution', st: 'R' },
  { n: 22, place: 'DOHA', line: 'Gulf states condemn Iran Kuwait attack', st: 'R' },
  { n: 23, place: 'BEIJING', line: 'China rejects new US tariff case', st: 'R' },
  { n: 24, place: 'SEOUL', line: 'S. Korea plans larger Gulf naval force', st: 'R' },
  { n: 25, place: 'TAIPEI', line: 'Taiwan candidate targeted by AI image', st: 'R' },
  { n: 26, place: 'INDONESIA', line: 'Illegal gold-mine floods kill 13', st: 'R' },
  { n: 27, place: 'HANOI', line: 'Vietnam races to seal US trade deal', st: 'R' },
  { n: 28, place: 'NAYPYIDAW', line: 'Myanmar rejects genocide ruling', st: 'R' },
  { n: 29, place: 'DHAKA', line: 'Garment workers strike for $240 minimum', st: 'R' },
  { n: 30, place: 'NEW DELHI', line: 'Court: PMLA seizure needs a judge', st: 'R' },
  { n: 31, place: 'ISLAMABAD', line: 'Pakistan hosts Mecca alliance gathering', st: 'R' },
  { n: 32, place: 'KHARTOUM', line: 'Sudanese return to a ruined capital', st: 'R' },
  { n: 33, place: 'BAMAKO', line: '300+ Russians killed backing Mali junta', st: 'R' },
  { n: 34, place: 'CAIRO', line: 'Tanker fire kills 31 on highway', st: 'R' },
  { n: 35, place: 'BRASILIA', line: 'Brazil names bank chief as finance minister', st: 'R' },
  { n: 36, place: 'BOGOTA', line: 'Colombia halts BRICS bank bid', st: 'R' },
  { n: 37, place: 'SAO PAULO', line: 'Amazon workers join global strike', st: 'R' },
  { n: 38, place: 'SAN JOSE', line: 'UN envoy raps Costa Rica entry denial', st: 'R' },
  { n: 39, place: 'CHRISTCHURCH', line: 'India v NZ second Test begins', st: 'R' },
  { n: 40, place: 'GLOBAL', line: 'UN sees zero growth in maritime trade', st: 'O' },
];
const REGIONS: { name: string; n: number; col: RGB }[] = [
  { name: 'EUROPE', n: 9, col: [30, 80, 160] },
  { name: 'MIDDLE EAST', n: 5, col: [150, 60, 40] },
  { name: 'AFRICA', n: 4, col: [190, 130, 30] },
  { name: 'EAST ASIA', n: 4, col: [40, 120, 80] },
  { name: 'SE ASIA', n: 3, col: [200, 90, 140] },
  { name: 'SOUTH ASIA', n: 4, col: [120, 60, 140] },
  { name: 'OCEANIA', n: 2, col: [30, 140, 160] },
  { name: 'N. AMERICA', n: 3, col: [60, 100, 60] },
  { name: 'LATIN AMERICA', n: 4, col: [170, 80, 20] },
  { name: 'WORLD', n: 2, col: [90, 90, 90] },
];
// UTC timeline: the six clock times verified in the research brief.
// (No seventh time is invented: the brief verifies six.)
const TIMELINE: [string, string][] = [
  ['01:00', 'NZ HUNG'],
  ['03:42', 'N. KOREA HALTS AID'],
  ['05:00', 'AMAZON STRIKES'],
  ['07:00', 'TUBE WALKOUT'],
  ['11:00', 'BLACK FRIDAY'],
  ['13:00', 'EU BUDGET'],
];
const NUMBERS: [string, string][] = [
  ['484,865', 'SPECIAL VOTES IN NZ'],
  ['20+', 'COUNTRIES ON STRIKE'],
  ['900,000', 'STILL WITHOUT POWER'],
  ['€45BN', 'UKRAINE LOAN SPLIT'],
  ['12,000', 'EBOLA CASES IN CONGO'],
  ['100,000', 'RESERVISTS CALLED UP'],
];
const DISCARDS: [string, string][] = [
  ['Kuwait drone strike, 2 Italians dead', 'Thu 26 Nov'],
  ['Gaza strikes kill 10', 'Thu 26 Nov'],
  ['Ibiza tanker Med Emre capsizes, 1 dead', 'Thu 26 Nov'],
  ['Depardieu ordered to stand trial', 'Thu 26 Nov'],
  ["Kim vows bigger nuclear arsenal", 'Thu 26 Nov'],
  ['US clears $622m F-16 sale to Ukraine', 'Wed 25 Nov'],
  ['Saudi intercepts 2 Houthi missiles', 'Thu 26 Nov'],
  ["Macy's parade postponed", 'Wed 25 Nov'],
  ['Chess: Gukesh-Sindarov Game 3 drawn', 'Thu 26 Nov'],
  ['ECB picks De Cos as next president', 'Thu 26 Nov'],
  ["Musk's $18bn SpaceX gift for US children", 'Wed 25 Nov'],
  ['EU-Indonesia trade pact signed', 'Sat 21 Nov'],
  ['US tariffs on 14 trading partners proposed', 'Wed 26 Nov'],
];

// ------------------------------------------------------------ illustrations
// Each painter draws one scene inside box (x,y,w,h). All shapes drawn in
// code; no photographs, no copied art.
function scParliament(x: number, y: number, w: number, h: number): void {
  vgrad(x, y, w, h, [186, 214, 232], [238, 228, 200]);
  // Beehive (Wellington) — stepped round tower
  const bx = x + Math.floor(w * 0.42), bw = Math.floor(w * 0.34);
  for (let i = 0; i < 5; i++) {
    const ww = bw - i * Math.floor(bw * 0.13);
    const yy = y + 8 + i * 9;
    box(bx + Math.floor((bw - ww) / 2), yy, ww, 9, i % 2 ? [214, 198, 160] : [226, 212, 178]);
  }
  disc(bx + Math.floor(bw / 2), y + 6, 5, [176, 34, 28]);
  // flag pole + NZ flag (blue, red stars)
  seg(x + 16, y + 8, x + 16, y + h - 46, INK, 2);
  box(x + 18, y + 10, 30, 18, [30, 60, 140]);
  disc(x + 26, y + 16, 2, [220, 40, 40]); disc(x + 40, y + 22, 2, [220, 40, 40]);
  disc(x + 30, y + 24, 2, [220, 40, 40]); disc(x + 38, y + 14, 2, [220, 40, 40]);
  // sun
  disc(x + w - 26, y + 20, 11, [240, 190, 60]);
  // ground + hemicycle of 130 seats (party colours), right bloc 65/130
  box(x, y + h - 40, w, 40, [120, 150, 110]);
  const parties: [number, RGB][] = [
    [40, [40, 80, 170]], [36, [190, 40, 40]], [17, [40, 140, 60]],
    [13, [230, 200, 40]], [12, [60, 60, 60]], [7, [30, 150, 160]], [5, [140, 80, 40]],
  ];
  const cx = x + Math.floor(w / 2), cy = y + h - 2;
  let idx = 0;
  for (const [count, col] of parties)
    for (let i = 0; i < count; i++) {
      const a = Math.PI - (idx / 129) * Math.PI;
      const r = 26 + (idx % 3) * 4;
      disc(Math.round(cx + r * Math.cos(a) * 1.9), Math.round(cy - r * Math.sin(a) * 0.9), 2, col);
      idx++;
    }
  box(x, y + h - 14, w, 14, RED);
  drawText(x + 6, y + h - 12, '65 OF 130 SEATS', 1, [255, 255, 255]);
  drawText(x + w - 62, y + h - 12, 'ONE SHORT', 1, [255, 255, 255]);
}
function scStrike(x: number, y: number, w: number, h: number): void {
  vgrad(x, y, w, h, [210, 196, 170], [238, 228, 200]);
  // warehouse
  box(x + 10, y + 34, w - 20, h - 34, [120, 128, 140]);
  box(x + 10, y + 34, w - 20, 8, [90, 96, 108]);
  for (let i = 0; i < 4; i++) box(x + 22 + i * 34, y + 52, 22, 16, [200, 190, 160]);
  box(x + Math.floor(w / 2) - 34, y + 8, 68, 20, [250, 246, 236]);
  drawText(x + Math.floor(w / 2) - 30, y + 12, 'PAY FAIR', 1, RED);
  // picket line: marchers with signs
  for (let i = 0; i < 5; i++) {
    const px = x + 24 + i * 56;
    seg(px, y + h - 52, px, y + h - 26, INK, 2);
    disc(px, y + h - 56, 5, [60, 50, 44]);
    box(px - 3, y + h - 26, 14, 10, [60, 50, 44]);
    seg(px + 6, y + h - 50, px + 6, y + h - 30, INK, 1);
    box(px - 2, y + h - 66, 22, 12, i % 2 ? [250, 246, 236] : [255, 220, 90]);
  }
  // stacked boxes + "20+" badge
  box(x + w - 58, y + h - 30, 20, 14, [190, 150, 90]);
  box(x + w - 40, y + h - 30, 20, 14, [170, 130, 80]);
  box(x + w - 49, y + h - 46, 20, 14, [200, 165, 100]);
  disc(x + w - 24, y + 22, 16, RED);
  drawText(x + w - 34, y + 17, '20+', 1, [255, 255, 255]);
}
function scStorm(x: number, y: number, w: number, h: number): void {
  vgrad(x, y, w, h, [30, 44, 78], [70, 84, 120]);
  // clouds
  for (const [cx, cy, r] of [[60, 26, 26], [120, 18, 30], [190, 28, 24], [250, 20, 28], [300, 30, 22]] as [number, number, number][]) {
    disc(x + cx, y + cy, r, [44, 56, 92]);
    disc(x + cx - r, y + cy + 6, Math.floor(r * 0.7), [44, 56, 92]);
    disc(x + cx + r, y + cy + 6, Math.floor(r * 0.7), [44, 56, 92]);
  }
  // rain
  for (let i = 0; i < 46; i++) {
    const rx = x + Math.floor(rnd() * w), ry = y + 40 + Math.floor(rnd() * (h - 60));
    seg(rx, ry, rx - 3, ry + 12, [150, 180, 210], 1);
  }
  // lightning
  polyLine([[x + 200, y + 34], [x + 188, y + 62], [x + 198, y + 62], [x + 182, y + 92]], [250, 220, 60], 3);
  // house, dark windows
  box(x + 24, y + h - 44, 64, 44, [150, 120, 90]);
  poly([[x + 18, y + h - 44], [x + 56, y + h - 62], [x + 94, y + h - 44]], [120, 60, 50]);
  box(x + 34, y + h - 34, 14, 12, [20, 24, 40]);
  box(x + 62, y + h - 34, 14, 12, [20, 24, 40]);
  // fallen pole + sagging lines
  seg(x + 250, y + h - 70, x + 262, y + h - 8, [70, 58, 44], 3);
  seg(x + 262, y + h - 8, x + 300, y + h - 30, [70, 58, 44], 2);
  seg(x + 120, y + h - 60, x + 200, y + h - 34, [200, 200, 200], 1);
  seg(x + 200, y + h - 34, x + 262, y + h - 10, [200, 200, 200], 1);
}
function scTube(x: number, y: number, w: number, h: number): void {
  box(x, y, w, h, [40, 38, 44]);
  // tunnel arch
  poly([[x, y + h], [x, y + 26], [x + 30, y + 6], [x + w - 30, y + 6], [x + w, y + 26], [x + w, y + h]], [70, 66, 72]);
  // train front
  box(x + 34, y + 14, w - 68, h - 30, [200, 40, 40]);
  box(x + 34, y + 14, w - 68, 10, [160, 30, 30]);
  box(x + 48, y + 30, 44, 18, [220, 230, 240]);
  box(x + w - 92, y + 30, 44, 18, [220, 230, 240]);
  disc(x + 56, y + h - 22, 4, [250, 220, 90]);
  disc(x + w - 56, y + h - 22, 4, [250, 220, 90]);
  // roundel
  disc(x + Math.floor(w / 2), y + 54, 12, [30, 60, 160]);
  ring(x + Math.floor(w / 2), y + 54, 12, [200, 40, 40], 3);
  box(x + Math.floor(w / 2) - 20, y + 51, 40, 6, [200, 40, 40]);
  // platform
  box(x, y + h - 12, w, 12, [120, 116, 108]);
}
function scEU(x: number, y: number, w: number, h: number): void {
  vgrad(x, y, w, h, [200, 210, 225], [240, 238, 228]);
  // EU flag
  box(x + 12, y + 8, 84, 44, [30, 60, 150]);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    disc(Math.round(x + 54 + 16 * Math.cos(a)), Math.round(y + 30 + 14 * Math.sin(a)), 2, [250, 210, 60]);
  }
  // euro coins
  for (let i = 0; i < 3; i++) {
    disc(x + 130 + i * 22, y + h - 18, 11, [210, 170, 60]);
    ring(x + 130 + i * 22, y + h - 18, 11, [170, 130, 40], 1);
  }
  // split arrows: 24 backers vs no decision
  seg(x + 110, y + 14, x + 150, y + 14, GREEN, 3);
  poly([[x + 150, y + 10], [x + 150, y + 18], [x + 158, y + 14]], GREEN);
  seg(x + 110, y + 30, x + 150, y + 30, RED, 3);
  poly([[x + 150, y + 26], [x + 150, y + 34], [x + 158, y + 30]], RED);
  box(x + 108, y + 40, 74, 16, NAVY);
  drawText(x + 112, y + 44, '24 BACKERS', 1, [255, 255, 255]);
}
function scMigration(x: number, y: number, w: number, h: number): void {
  vgrad(x, y, w, h, [232, 226, 210], [248, 244, 234]);
  // descending bars: peak -> lowest since 1997
  const vals = [52, 46, 40, 30, 22, 12];
  for (let i = 0; i < 6; i++) {
    const bh = vals[i];
    box(x + 14 + i * 28, y + h - 10 - bh, 20, bh, i === 5 ? RED : [70, 110, 170]);
  }
  polyLine([[x + 18, y + h - 62], [x + 46, y + h - 56], [x + 74, y + h - 50], [x + 102, y + h - 40], [x + 130, y + h - 32], [x + 158, y + h - 22]], RED, 2);
  // plane
  poly([[x + 150, y + 8], [x + 178, y + 14], [x + 150, y + 16], [x + 158, y + 12]], [60, 60, 60]);
  box(x + 14, y + 8, 60, 12, NAVY);
  drawText(x + 18, y + 11, '-90% PEAK', 1, [255, 255, 255]);
}
function scFlags(x: number, y: number, w: number, h: number): void {
  vgrad(x, y, w, h, [220, 214, 198], [244, 238, 226]);
  // US flag
  for (let i = 0; i < 7; i++) box(x + 12, y + 10 + i * 5, 76, 3, i % 2 ? [255, 255, 255] : [190, 40, 40]);
  box(x + 12, y + 10, 32, 20, [30, 60, 140]);
  for (let i = 0; i < 6; i++) disc(x + 18 + (i % 3) * 10, y + 15 + Math.floor(i / 3) * 8, 1, [255, 255, 255]);
  // Russian tricolour
  box(x + 104, y + 10, 76, 12, [255, 255, 255]);
  box(x + 104, y + 22, 76, 12, [30, 60, 160]);
  box(x + 104, y + 34, 76, 12, [190, 40, 40]);
  // Kremlin tower silhouette
  box(x + 96, y + h - 26, 10, 26, [120, 40, 40]);
  poly([[x + 94, y + h - 26], [x + 101, y + h - 38], [x + 108, y + h - 26]], [120, 40, 40]);
  disc(x + 101, y + h - 40, 2, [230, 200, 60]);
  box(x + 60, y + h - 18, 80, 18, [200, 190, 170]);
}
function scReservists(x: number, y: number, w: number, h: number): void {
  vgrad(x, y, w, h, [190, 180, 140], [220, 210, 180]);
  // three helmeted silhouettes
  for (let i = 0; i < 3; i++) {
    const cx = x + 40 + i * 58;
    disc(cx, y + 26, 13, [70, 80, 60]);
    box(cx - 16, y + 22, 32, 6, [70, 80, 60]);
    box(cx - 20, y + 40, 40, h - 40, [90, 100, 70]);
  }
  box(x + 10, y + h - 16, w - 20, 12, NAVY);
  drawText(x + 14, y + h - 13, '100,000 CALLED UP', 1, [255, 255, 255]);
  disc(x + w - 24, y + 16, 9, [200, 180, 60]);
}
function scMissile(x: number, y: number, w: number, h: number): void {
  vgrad(x, y, w, h, [200, 205, 215], [235, 230, 220]);
  // launcher + missile, tilted
  seg(x + 40, y + h - 14, x + 120, y + 18, [90, 90, 90], 4);
  seg(x + 120, y + 18, x + 138, y + 8, [200, 40, 40], 5);
  disc(x + 138, y + 8, 4, [200, 40, 40]);
  // smoke puffs
  for (const [sx, sy, r] of [[60, 52, 12], [76, 44, 15], [96, 36, 12]] as [number, number, number][])
    disc(x + sx, y + sy, r, [220, 220, 215]);
  // "HALTED" stamp band
  box(x + w - 84, y + 6, 78, 16, RED);
  drawText(x + w - 80, y + 10, 'HALTED', 1, [255, 255, 255]);
  // crossed-out aid crates
  box(x + 20, y + h - 30, 26, 18, [180, 150, 100]);
  box(x + 52, y + h - 30, 26, 18, [165, 135, 90]);
  seg(x + 18, y + h - 32, x + 80, y + h - 10, RED, 2);
}
function scDesert(x: number, y: number, w: number, h: number): void {
  vgrad(x, y, w, h, [240, 210, 140], [220, 180, 120]);
  // sun + dunes
  disc(x + w - 30, y + 14, 10, [250, 200, 80]);
  poly([[x, y + h], [x, y + h - 18], [x + 80, y + h - 26], [x + 170, y + h - 14], [x + w, y + h - 20], [x + w, y + h]], [210, 170, 110]);
  // launch pad + explosion
  box(x + 30, y + h - 34, 44, 12, [120, 110, 100]);
  seg(x + 52, y + h - 34, x + 52, y + h - 52, [80, 80, 80], 3);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    seg(x + 52, y + h - 56, Math.round(x + 52 + 20 * Math.cos(a)), Math.round(y + h - 56 + 20 * Math.sin(a)), i % 2 ? [255, 180, 40] : [240, 90, 30], 3);
  }
  disc(x + 52, y + h - 56, 9, [255, 220, 90]);
  // smoke column
  disc(x + 150, y + 26, 14, [200, 195, 185]);
  disc(x + 164, y + 16, 11, [210, 205, 195]);
}
function scCollapse(x: number, y: number, w: number, h: number): void {
  vgrad(x, y, w, h, [225, 218, 205], [245, 240, 230]);
  // tilted tower (parallelogram) + cracked windows
  poly([[x + 60, y + 8], [x + 104, y + 8], [x + 88, y + h - 20], [x + 44, y + h - 20]], [150, 140, 125]);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++)
      box(x + 62 + j * 14 - i * 4, y + 16 + i * 12, 8, 7, [90, 85, 75]);
  // rubble
  for (let i = 0; i < 12; i++) {
    const rx = x + 20 + Math.floor(rnd() * 150), ry = y + h - 22 + Math.floor(rnd() * 14);
    box(rx, ry, 8 + Math.floor(rnd() * 8), 5, [130, 120, 105]);
  }
  // crane
  seg(x + 150, y + 6, x + 150, y + h - 10, [60, 60, 60], 2);
  seg(x + 150, y + 8, x + 186, y + 8, [60, 60, 60], 2);
  seg(x + 186, y + 8, x + 186, y + 26, [60, 60, 60], 1);
  box(x + 180, y + 26, 12, 8, [190, 40, 40]);
  box(x + 12, y + h - 14, 60, 10, RED);
  drawText(x + 16, y + h - 11, 'TOLL 7', 1, [255, 255, 255]);
}
function scShopping(x: number, y: number, w: number, h: number): void {
  vgrad(x, y, w, h, [250, 230, 190], [245, 240, 225]);
  // storefront awning
  for (let i = 0; i < 7; i++) box(x + 8 + i * 26, y + 6, 26, 12, i % 2 ? [200, 40, 40] : [255, 255, 255]);
  box(x + 8, y + 18, w - 16, 8, [60, 50, 44]);
  // shopping bags
  const bagCols: RGB[] = [[220, 60, 60], [60, 120, 200], [240, 180, 40], [60, 160, 90]];
  for (let i = 0; i < 4; i++) {
    const bx = x + 22 + i * 42;
    poly([[bx, y + 34], [bx + 30, y + 34], [bx + 26, y + h - 12], [bx + 4, y + h - 12]], bagCols[i]);
    seg(bx + 8, y + 34, bx + 12, y + 26, INK, 1);
    seg(bx + 22, y + 34, bx + 18, y + 26, INK, 1);
  }
  // % tag
  disc(x + w - 28, y + h - 26, 14, GOLD);
  drawText(x + w - 34, y + h - 31, '%', 1, [255, 255, 255]);
}
function scVirus(x: number, y: number, w: number, h: number): void {
  vgrad(x, y, w, h, [245, 235, 225], [250, 245, 238]);
  // virus cells: spiked circles
  const cells: [number, number, number, RGB][] = [
    [40, 26, 12, [200, 40, 40]], [100, 18, 9, [180, 50, 50]],
    [150, 30, 13, [200, 40, 40]], [70, 52, 10, [190, 60, 60]], [130, 54, 8, [170, 50, 50]],
  ];
  for (const [cx, cy, r, col] of cells) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      seg(x + cx, y + cy, Math.round(x + cx + (r + 6) * Math.cos(a)), Math.round(y + cy + (r + 6) * Math.sin(a)), col, 1);
    }
    disc(x + cx, y + cy, r, col);
    disc(x + cx - 3, y + cy - 3, 3, [255, 150, 150]);
  }
  // red cross
  box(x + w - 30, y + 8, 8, 22, RED);
  box(x + w - 37, y + 15, 22, 8, RED);
}

// ------------------------------------------------------------ world map
const CONTINENTS: [number, number][][] = [
  [[-168, 66], [-140, 70], [-120, 72], [-95, 80], [-75, 73], [-55, 60], [-60, 47], [-75, 35], [-80, 25], [-90, 20], [-97, 16], [-105, 20], [-115, 30], [-125, 40], [-125, 50], [-140, 60], [-165, 60]],
  [[-80, 10], [-60, 10], [-50, 0], [-35, -8], [-40, -20], [-50, -30], [-60, -35], [-70, -50], [-75, -40], [-75, -20], [-80, -5]],
  [[-10, 36], [-9, 43], [-2, 48], [0, 50], [5, 53], [8, 57], [10, 59], [18, 56], [21, 55], [28, 59], [30, 60], [25, 65], [20, 70], [12, 70], [5, 60], [-5, 50], [-10, 45]],
  [[-17, 15], [-10, 30], [0, 36], [10, 37], [20, 32], [32, 31], [35, 28], [40, 15], [43, 11], [48, 10], [51, 12], [45, 0], [40, -10], [35, -20], [30, -28], [20, -35], [15, -30], [12, -18], [9, -5], [9, 4], [-8, 5], [-15, 10]],
  [[30, 36], [40, 38], [48, 40], [55, 42], [60, 45], [70, 50], [80, 55], [90, 60], [100, 65], [110, 68], [120, 70], [140, 72], [160, 70], [170, 66], [162, 60], [158, 52], [150, 45], [140, 40], [130, 35], [127, 33], [122, 30], [120, 25], [110, 20], [105, 10], [100, 8], [95, 15], [90, 22], [85, 20], [80, 10], [77, 8], [72, 20], [65, 25], [58, 25], [52, 28], [48, 30], [44, 30], [40, 32], [35, 36]],
  [[113, -22], [114, -30], [120, -34], [130, -32], [140, -38], [150, -37], [153, -27], [146, -19], [142, -11], [135, -12], [130, -13], [122, -17], [115, -20]],
  [[167, -45], [174, -41], [178, -38], [175, -36], [170, -43]],
];
// pins: story number, lon, lat, nudge (px) to separate same-city pins
const PINS: [number, number, number, number, number][] = [
  [1, 174.8, -41.3, 0, 0], [2, 13.4, 52.5, 10, -4], [3, -74, 40.7, -4, -4],
  [4, -0.1, 51.5, -10, -2], [5, 4.35, 50.85, 2, 8], [6, -0.1, 51.5, -2, 6],
  [7, -77, 38.9, -4, 6], [8, -0.1, 51.5, 8, 2], [9, 125.8, 39, 0, 0],
  [10, 46.7, 24.7, 0, 0], [11, 67, 24.9, 6, 6], [12, -74, 40.7, 4, 6],
  [13, 15.3, -4.3, 0, 0],
];
function drawMap(x0: number, y0: number, w: number, h: number): void {
  box(x0, y0, w, h, SEA);
  grain(x0, y0, w, h, 3, 0.35);
  const px = (lon: number): number => Math.round(x0 + ((lon + 180) / 360) * w);
  const py = (lat: number): number => Math.round(y0 + ((75 - lat) / 130) * h);
  for (const c of CONTINENTS) poly(c.map(([lo, la]) => [px(lo), py(la)] as [number, number]), LAND);
  for (const c of CONTINENTS) polyLine(c.map(([lo, la]) => [px(lo), py(la)] as [number, number]), [170, 150, 110], 1);
  drawText(x0 + 8, y0 + h - 12, 'ATLANTIC', 1, [90, 110, 130]);
  drawText(x0 + w - 46, y0 + h - 12, 'PACIFIC', 1, [90, 110, 130]);
  for (const [n, lo, la, dx, dy] of PINS) {
    const cx = px(lo) + dx, cy = py(la) + dy;
    disc(cx, cy, 7, RED);
    ring(cx, cy, 7, [255, 255, 255], 1);
    drawText(cx - (n < 10 ? 2 : 5), cy - 3, String(n), 1, [255, 255, 255]);
  }
}

// ------------------------------------------------------------ badges & chips
function badge(x: number, y: number, st: St): number {
  const word = ST_WORD[st];
  const w = textW(word, 1) + 8;
  box(x, y, w, 11, ST_COL[st]);
  drawText(x + 4, y + 2, word, 1, [255, 255, 255]);
  return w;
}
function letterChip(x: number, y: number, st: St): void {
  box(x, y, 11, 9, ST_COL[st]);
  drawText(x + (st === 'CL' ? 1 : 3), y + 1, st, 1, [255, 255, 255]);
}
function numDisc(x: number, y: number, n: number): void {
  disc(x, y, 8, RED);
  drawText(x - (n < 10 ? 2 : 5), y - 3, String(n), 1, [255, 255, 255]);
}

// ------------------------------------------------------------ layout
function render(): void {
  box(0, 0, W, H, PAPER);
  grain(0, 0, W, H, 3, 0.5);
  // ---- masthead
  drawText(10, 8, 'ONE DAY OF WORLD NEWS', 2, RED);
  const right = '40 STORIES · 10 REGIONS';
  drawText(W - 10 - textW(right, 2), 8, right, 2, INK);
  drawCentered(Math.floor(W / 2), 26, 'Friday 27 November 2026', 6, INK);
  hline(10, W - 10, 74, LINE, 2);
  drawCentered(Math.floor(W / 2), 80, 'NZ hung parliament · Amazon strikes in 20+ countries · 900,000 still dark', 2, INK);
  // ---- date-purity band
  box(10, 98, 1004, 24, NAVY);
  drawCentered(Math.floor(W / 2), 104, 'EVERY STORY HAPPENED OR WAS FIRST REPORTED ON FRIDAY 27 NOVEMBER 2026', 2, [255, 255, 255]);
  // ---- region strip (width measured, then centred)
  let stripW = 0;
  for (const r of REGIONS) stripW += textW(`${r.name} ${r.n}`, 1) + 10 + 6;
  stripW -= 6;
  let rx = Math.floor((W - stripW) / 2);
  for (const r of REGIONS) {
    const label = `${r.name} ${r.n}`;
    const w = textW(label, 1) + 10;
    box(rx, 128, w, 18, r.col);
    drawText(rx + 5, 133, label, 1, [255, 255, 255]);
    rx += w + 6;
  }
  // ---- UTC strip
  box(10, 152, 170, 30, RED);
  drawText(18, 161, 'FRIDAY IN UTC', 2, [255, 255, 255]);
  const cellW = (1004 - 170 - 6) / 6;
  TIMELINE.forEach(([t, label], i) => {
    const cx = 10 + 170 + 6 + Math.floor(i * cellW);
    drawText(cx, 154, t, 2, RED);
    drawText(cx, 170, label, 1, INK);
  });
  hline(10, W - 10, 186, LINE, 1);
  // ---- numbers strip
  drawText(10, 192, 'THE DAY IN NUMBERS', 2, RED);
  const ncell = 1004 / 6;
  NUMBERS.forEach(([num, label], i) => {
    const cx = 10 + Math.floor(i * ncell);
    drawText(cx, 206, num, 3, RED);
    drawText(cx, 228, label, 1, INK);
  });
  hline(10, W - 10, 244, LINE, 2);
  // ---- heroes
  const heroPaint = [scParliament, scStrike, scStorm];
  HEROES.forEach((s, i) => {
    const x = 10 + i * 336;
    frame(x, 250, 328, 200, LINE, 1);
    heroPaint[i](x + 1, 251, 326, 118);
    const ky = 373;
    numDisc(x + 12, ky + 4, s.n);
    drawText(x + 26, ky, `${s.place} · ${s.beat}`, 1, GREY);
    badge(x + 328 - 4 - (textW(ST_WORD[s.st], 1) + 8), ky - 1, s.st);
    para(x + 6, ky + 12, s.head, 316, 2, INK, 14);
    para(x + 6, ky + 12 + 28, s.body, 316, 2, INK, 14);
    drawText(x + 6, 443, s.src, 1, GREY);
  });
  // ---- cards (2 rows x 5)
  const cardPaint = [scTube, scEU, scMigration, scFlags, scReservists, scMissile, scDesert, scCollapse, scShopping, scVirus];
  CARDS.forEach((s, i) => {
    const row = Math.floor(i / 5), col = i % 5;
    const x = 10 + col * 202;
    const y = 456 + row * 132;
    frame(x, y, 196, 128, LINE, 1);
    cardPaint[i](x + 1, y + 1, 194, 56);
    const ky = y + 61;
    numDisc(x + 10, ky + 4, s.n);
    drawText(x + 22, ky, `${s.place} · ${s.beat}`, 1, GREY);
    badge(x + 196 - 4 - (textW(ST_WORD[s.st], 1) + 8), ky - 1, s.st);
    para(x + 6, ky + 12, s.head, 184, 2, INK, 14);
    para(x + 6, ky + 12 + 28, s.body, 184, 1, INK, 9);
    drawText(x + 6, y + 119, s.src, 1, GREY);
  });
  // ---- also-on-friday list + map
  hline(10, W - 10, 722, LINE, 2);
  drawText(10, 728, 'ALSO ON FRIDAY 27 NOVEMBER — STORIES 14–40', 2, RED);
  drawText(676, 728, 'WHERE IT HAPPENED — PINS 1–13', 2, RED);
  BRIEF.forEach((b, i) => {
    const col = Math.floor(i / 14), row = i % 14;
    const x = 10 + col * 332;
    const y = 748 + row * 9;
    drawText(x, y, `${b.n}`, 1, RED);
    drawText(x + 16, y, `${b.place} — ${b.line}`, 1, INK);
    letterChip(x + 308, y, b.st);
  });
  drawMap(676, 748, 338, 138);
  // ---- DATE CHECK
  frame(10, 892, 1004, 72, RED, 2);
  drawText(18, 898, 'DATE CHECK — LEFT OUT: NOT 27 NOVEMBER', 2, RED);
  const dc = DISCARDS.map(([t, d]) => `${t} (${d})`).join(' · ');
  para(18, 914, dc, 988, 1, INK, 9);
  drawText(18, 948, 'NOT YET — Taiwan and Victoria vote (Sat 28 Nov) · Spain votes (Sun 29 Nov)', 1, RED);
  // ---- footer
  drawText(10, 972, 'HOW SURE:  C confirmed by 2+ sources  ·  O official record  ·  R reported by one outlet  ·  CL one side\'s claim', 1, INK);
  drawText(10, 984, 'SOURCES: REUTERS · AP · AFP · BBC · ONS · NZ ELECTORAL COMMISSION · UNI GLOBAL UNION · POWEROUTAGE.US · WHO · DAWN · WSJ · THE TIMES', 1, INK);
  drawText(10, 996, 'EVERY STORY HAPPENED OR WAS FIRST REPORTED ON FRIDAY 27 NOVEMBER 2026 (UTC; LOCAL DATE NOTED) · PICTURES DRAWN IN CODE, NOT PHOTOGRAPHS · NO FORECASTS · NO MAKE.FUN STORY', 1, GREY);
}

// ------------------------------------------------------------ main
import { dirname } from 'node:path';
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output/entry.png';
const outPath = outDir.endsWith('.png') ? outDir : join(outDir, 'entry.png');
render();
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, toPNG(W, H, img));
