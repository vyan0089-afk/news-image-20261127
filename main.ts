// THE TWENTY-SEVENTH -- one image summing up Friday 27 November 2026.
// Node 22, standard library only, no network, deterministic.
// Writes $MAKEFUN_OUTPUT_DIR/entry.png (default /output/entry.png).
// A pure-JS rasterizer + hand-built 5x7 bitmap font. Every line written
// in this session; no external assets, fonts or images.
// 40 stories, 10 regions, 3 hero illustrations + 10 card illustrations,
// world map with numbered pins, UTC timeline, numbers strip, DATE CHECK
// listing the specific stories left out with their dates.
// [OFFICIAL]/[REPORTED]/[CLAIM] badges on every card + HOW SURE legend.
// No make.fun story, no forecast, no invented numbers.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

// ---------------------------------------------------------------- PNG out
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

function encodePNG(w: number, h: number, rgb: Uint8Array): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(h * (1 + w * 3));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 3)] = 0; // filter none
    raw.set(rgb.subarray(y * w * 3, (y + 1) * w * 3), y * (1 + w * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

// ---------------------------------------------------------------- 5x7 font
// Each glyph: 7 rows, 5 bits each (MSB = left pixel). Lowercase maps to
// uppercase; en/em dashes map to '-'; curly quotes map to '\''.
const FONT: Record<string, number[]> = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x15, 0x0a],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  '0': [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  '1': [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  '2': [0x0e, 0x11, 0x01, 0x06, 0x08, 0x10, 0x1f],
  '3': [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  '4': [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  '5': [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  '6': [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  '7': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  '8': [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  '9': [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  ' ': [0, 0, 0, 0, 0, 0, 0],
  '!': [0x04, 0x04, 0x04, 0x04, 0x04, 0x00, 0x04],
  '"': [0x0a, 0x0a, 0x00, 0x00, 0x00, 0x00, 0x00],
  "'": [0x04, 0x04, 0x08, 0x00, 0x00, 0x00, 0x00],
  '(': [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ')': [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  ',': [0x00, 0x00, 0x00, 0x00, 0x04, 0x04, 0x08],
  '-': [0x00, 0x00, 0x00, 0x0e, 0x00, 0x00, 0x00],
  '.': [0x00, 0x00, 0x00, 0x00, 0x00, 0x0c, 0x0c],
  '/': [0x01, 0x02, 0x02, 0x04, 0x08, 0x08, 0x10],
  ':': [0x00, 0x0c, 0x0c, 0x00, 0x0c, 0x0c, 0x00],
  ';': [0x00, 0x0c, 0x0c, 0x00, 0x0c, 0x04, 0x08],
  '?': [0x0e, 0x11, 0x01, 0x06, 0x04, 0x00, 0x04],
  '%': [0x19, 0x1a, 0x02, 0x04, 0x08, 0x0b, 0x13],
  $: [0x04, 0x0f, 0x14, 0x0e, 0x05, 0x1e, 0x04],
  '\u20ac': [0x06, 0x09, 0x10, 0x1e, 0x10, 0x09, 0x06],
  '\u00a3': [0x06, 0x08, 0x08, 0x0e, 0x08, 0x08, 0x1f],
  '+': [0x00, 0x04, 0x04, 0x0e, 0x04, 0x04, 0x00],
  '=': [0x00, 0x00, 0x1f, 0x00, 0x1f, 0x00, 0x00],
  '&': [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  '\u00d7': [0x00, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x00],
  '\u00b7': [0x00, 0x00, 0x00, 0x0c, 0x0c, 0x00, 0x00],
  '\u2022': [0x00, 0x0e, 0x1f, 0x1f, 0x0e, 0x00, 0x00],
  '\u2192': [0x00, 0x04, 0x02, 0x1f, 0x02, 0x04, 0x00],
  _: [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x1f],
  '[': [0x0e, 0x08, 0x08, 0x08, 0x08, 0x08, 0x0e],
  ']': [0x0e, 0x02, 0x02, 0x02, 0x02, 0x02, 0x0e],
};

function normChar(ch: string): string {
  if (ch >= 'a' && ch <= 'z') return ch.toUpperCase();
  if (ch === '\u2019' || ch === '\u2018') return "'";
  if (ch === '\u2013' || ch === '\u2014') return '-';
  if (ch === '\u00e9' || ch === '\u00c9') return 'E';
  if (ch === '\u00ed' || ch === '\u00cd') return 'I';
  return ch;
}

function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}

// ---------------------------------------------------------------- raster
const W = 1024;
const H = 1024;
const buf = new Uint8Array(W * H * 3);

// Palette
const PAPER: [number, number, number] = [246, 241, 229];
const CARD: [number, number, number] = [255, 253, 246];
const INK: [number, number, number] = [20, 20, 20];
const RED: [number, number, number] = [168, 30, 34];
const NAVY: [number, number, number] = [28, 47, 87];
const NAVY_D: [number, number, number] = [18, 32, 60];
const GOLD: [number, number, number] = [176, 141, 38];
const GREY: [number, number, number] = [110, 104, 90];
const LINE: [number, number, number] = [200, 188, 160];
const GREEN: [number, number, number] = [30, 107, 52];
const AMBER: [number, number, number] = [176, 116, 20];
const TEAL: [number, number, number] = [14, 110, 105];
const LAND: [number, number, number] = [232, 220, 192];
const WHITE: [number, number, number] = [255, 255, 255];
const SKY: [number, number, number] = [142, 178, 205];
const SKY_D: [number, number, number] = [70, 95, 130];

type RGB = [number, number, number];

function px(x: number, y: number, c: RGB): void {
  x = Math.floor(x); y = Math.floor(y);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2];
}

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  x = Math.floor(x); y = Math.floor(y); w = Math.floor(w); h = Math.floor(h);
  const x0 = Math.max(0, x), y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w), y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    let i = (yy * W + x0) * 3;
    for (let xx = x0; xx < x1; xx++) {
      buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2];
      i += 3;
    }
  }
}

function rect(x: number, y: number, w: number, h: number, c: RGB, t = 1): void {
  fillRect(x, y, w, t, c);
  fillRect(x, y + h - t, w, t, c);
  fillRect(x, y, t, h, c);
  fillRect(x + w - t, y, t, h, c);
}

function hline(x: number, y: number, w: number, c: RGB, t = 1): void {
  fillRect(x, y, w, t, c);
}

function vline(x: number, y: number, h: number, c: RGB, t = 1): void {
  fillRect(x, y, t, h, c);
}

function line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  x0 = Math.floor(x0); y0 = Math.floor(y0); x1 = Math.floor(x1); y1 = Math.floor(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0, y = y0;
  for (;;) {
    px(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
}

function circle(cx: number, cy: number, r: number, c: RGB): void {
  cx = Math.floor(cx); cy = Math.floor(cy); r = Math.floor(r);
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      if (x * x + y * y <= r * r) px(cx + x, cy + y, c);
    }
  }
}

function circleOutline(cx: number, cy: number, r: number, c: RGB): void {
  cx = Math.floor(cx); cy = Math.floor(cy); r = Math.floor(r);
  for (let a = 0; a < 360; a += 2) {
    const rad = (a * Math.PI) / 180;
    px(Math.round(cx + r * Math.cos(rad)), Math.round(cy + r * Math.sin(rad)), c);
  }
}

function triangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  x0 = Math.floor(x0); y0 = Math.floor(y0); x1 = Math.floor(x1);
  y1 = Math.floor(y1); x2 = Math.floor(x2); y2 = Math.floor(y2);
  const minX = Math.max(0, Math.min(x0, x1, x2));
  const maxX = Math.min(W - 1, Math.max(x0, x1, x2));
  const minY = Math.max(0, Math.min(y0, y1, y2));
  const maxY = Math.min(H - 1, Math.max(y0, y1, y2));
  const d = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
  if (d === 0) return;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const a = ((x1 - x) * (y2 - y) - (y1 - y) * (x2 - x)) / d;
      const b = ((x2 - x) * (y0 - y) - (y2 - y) * (x0 - x)) / d;
      const cc = 1 - a - b;
      if (a >= 0 && b >= 0 && cc >= 0) px(x, y, c);
    }
  }
}

function polygon(pts: [number, number][], c: RGB): void {
  // Scanline fill for a simple polygon.
  let minY = H, maxY = 0;
  for (const [, y] of pts) { if (y < minY) minY = y; if (y > maxY) maxY = y; }
  for (let y = Math.max(0, minY); y <= Math.min(H - 1, maxY); y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[(i + 1) % pts.length];
      if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) {
        xs.push(Math.round(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0)));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = Math.max(0, xs[k]); x <= Math.min(W - 1, xs[k + 1]); x++) px(x, y, c);
    }
  }
}

// ---------------------------------------------------------------- text
function drawChar(x: number, y: number, ch: string, scale: number, c: RGB): void {
  const g = FONT[normChar(ch)];
  if (!g) return;
  for (let r = 0; r < 7; r++) {
    const row = g[r];
    for (let col = 0; col < 5; col++) {
      if (row & (1 << (4 - col))) {
        fillRect(x + col * scale, y + r * scale, scale, scale, c);
      }
    }
  }
}

function drawText(x: number, y: number, s: string, scale: number, c: RGB, bold = false): number {
  x = Math.floor(x); y = Math.floor(y);
  let cx = x;
  for (const ch of s) {
    drawChar(cx, y, ch, scale, c);
    if (bold) drawChar(cx + 1, y, ch, scale, c);
    cx += 6 * scale;
  }
  return cx;
}

function drawTextCentered(cx: number, y: number, s: string, scale: number, c: RGB, bold = false): void {
  drawText(cx - Math.floor(textWidth(s, scale) / 2), y, s, scale, c, bold);
}

function drawTextRight(x: number, y: number, s: string, scale: number, c: RGB, bold = false): void {
  drawText(x - textWidth(s, scale), y, s, scale, c, bold);
}

function wrapText(s: string, maxW: number, scale: number): string[] {
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (textWidth(t, scale) <= maxW) {
      cur = t;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function badge(x: number, y: number, label: string, c: RGB): number {
  const w = textWidth(label, 1) + 8;
  fillRect(x, y, w, 11, c);
  drawText(x + 4, y + 2, label, 1, WHITE, true);
  return w;
}

const BADGE_COLORS: Record<string, RGB> = { OFFICIAL: GREEN, REPORTED: AMBER, CLAIM: RED };

// ---------------------------------------------------------------- scenes
// Hero illustrations: 320x104. Card illustrations: 188x46.
const CLOUD: RGB = [226, 232, 236];
const DARK: RGB = [38, 48, 66];
const SUN: RGB = [232, 178, 60];
const GRASS: RGB = [96, 140, 70];
const BRICK: RGB = [178, 92, 66];
const STEEL: RGB = [120, 128, 138];

function heroNZ(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, [214, 226, 232]); // pale sky
  circle(x + 268, y + 26, 16, SUN);
  fillRect(x, y + 78, w, h - 78, GRASS); // hills
  fillRect(x + 30, y + 84, 120, 6, [74, 110, 54]);
  // Beehive (parliament): stepped cylinder + dome
  fillRect(x + 120, y + 34, 80, 52, [236, 230, 214]);
  fillRect(x + 114, y + 44, 92, 8, [200, 192, 168]);
  fillRect(x + 114, y + 58, 92, 6, [200, 192, 168]);
  fillRect(x + 114, y + 72, 92, 6, [200, 192, 168]);
  triangle(x + 120, y + 34, x + 200, y + 34, x + 160, y + 14, [196, 52, 44]);
  // ballot box with tick
  fillRect(x + 226, y + 52, 62, 34, [28, 47, 87]);
  fillRect(x + 232, y + 44, 50, 8, [28, 47, 87]);
  line(x + 240, y + 70, x + 250, y + 80, WHITE);
  line(x + 250, y + 80, x + 272, y + 58, WHITE);
  line(x + 241, y + 70, x + 251, y + 80, WHITE);
  line(x + 251, y + 80, x + 273, y + 58, WHITE);
  // flag pole
  vline(x + 52, y + 18, 66, INK, 2);
  triangle(x + 54, y + 18, x + 54, y + 30, x + 76, y + 24, RED);
}

function heroAmazon(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, [233, 224, 200]); // warm ground
  fillRect(x, y, w, 62, [196, 206, 214]); // sky
  circle(x + 40, y + 22, 12, SUN);
  // warehouse
  fillRect(x + 96, y + 30, 150, 56, [150, 158, 168]);
  triangle(x + 88, y + 30, x + 254, y + 30, x + 171, y + 10, [90, 98, 110]);
  fillRect(x + 150, y + 56, 42, 30, [60, 66, 76]);
  fillRect(x + 104, y + 40, 26, 18, [232, 178, 60]);
  fillRect(x + 212, y + 40, 26, 18, [232, 178, 60]);
  // boxes on the ground
  fillRect(x + 20, y + 66, 26, 20, [196, 120, 50]);
  fillRect(x + 50, y + 72, 20, 14, [150, 96, 52]);
  fillRect(x + 252, y + 64, 30, 22, [196, 120, 50]);
  // picket sign
  vline(x + 292, y + 34, 52, INK, 2);
  fillRect(x + 272, y + 22, 44, 22, WHITE);
  rect(x + 272, y + 22, 44, 22, INK, 1);
  drawText(x + 277, y + 28, 'PAY', 1, RED, true);
  drawText(x + 277, y + 36, 'FAIR', 1, INK, true);
}

function heroStorm(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, [58, 74, 96]); // storm sky
  circle(x + 70, y + 26, 26, [44, 56, 74]);
  circle(x + 110, y + 18, 32, [44, 56, 74]);
  circle(x + 240, y + 22, 28, [44, 56, 74]);
  circle(x + 280, y + 30, 20, [44, 56, 74]);
  // lightning
  polygon([[x + 150, y + 8], [x + 166, y + 8], [x + 154, y + 48], [x + 168, y + 48], [x + 146, y + 96], [x + 156, y + 52], [x + 144, y + 52]], [255, 214, 64]);
  // rain
  for (let i = 0; i < 14; i++) {
    const rx = x + 12 + i * 22;
    line(rx, y + 62, rx - 6, y + 78, [180, 200, 220]);
    line(rx, y + 82, rx - 6, y + 98, [180, 200, 220]);
  }
  // power pole, leaning
  line(x + 30, y + 60, x + 24, y + 104, INK);
  line(x + 24, y + 66, x + 44, y + 62, INK);
  line(x + 24, y + 74, x + 40, y + 71, INK);
  // flooded street
  fillRect(x, y + 88, w, 16, [40, 58, 84]);
  fillRect(x + 200, y + 92, 60, 3, [120, 150, 190]);
  fillRect(x + 60, y + 96, 80, 3, [120, 150, 190]);
}

function cardTube(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, NAVY_D);
  fillRect(x + 14, y + 12, 70, 22, [200, 30, 40]); // train front
  fillRect(x + 22, y + 17, 54, 8, [210, 225, 240]); // window
  fillRect(x + 14, y + 34, 70, 4, [120, 130, 145]);
  circle(x + 150, y + 23, 15, RED); // roundel
  fillRect(x + 132, y + 21, 36, 4, WHITE);
}

function cardEU(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, [24, 52, 110]);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    circle(Math.round(x + 46 + 26 * Math.cos(a)), Math.round(y + 23 + 16 * Math.sin(a)), 2, [255, 214, 64]);
  }
  drawText(x + 96, y + 12, '\u20ac', 3, [255, 214, 64], true);
  drawText(x + 130, y + 28, '45bn', 2, WHITE, true);
}

function cardMigration(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, [238, 232, 214]);
  fillRect(x + 30, y + 8, 26, 30, [120, 128, 138]); // 2023 bar
  fillRect(x + 70, y + 26, 26, 12, RED); // 2026 bar
  fillRect(x + 110, y + 20, 26, 18, [120, 128, 138]);
  line(x + 24, y + 10, x + 96, y + 30, RED);
  line(x + 96, y + 30, x + 88, y + 30, RED);
  line(x + 96, y + 30, x + 96, y + 22, RED);
  drawText(x + 30, y + 40, '23', 1, INK);
  drawText(x + 70, y + 40, '26', 1, RED, true);
  drawText(x + 148, y + 14, '-90%', 2, RED, true);
}

function cardFlags(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, [226, 228, 232]);
  // US flag
  fillRect(x + 12, y + 8, 62, 30, WHITE);
  for (let i = 0; i < 4; i++) fillRect(x + 12, y + 8 + i * 8, 62, 4, RED);
  fillRect(x + 12, y + 8, 26, 16, NAVY);
  // Russian flag
  fillRect(x + 96, y + 8, 62, 30, WHITE);
  fillRect(x + 96, y + 18, 62, 10, [30, 70, 170]);
  fillRect(x + 96, y + 28, 62, 10, RED);
  line(x + 74, y + 14, x + 96, y + 14, INK);
  line(x + 74, y + 32, x + 96, y + 32, INK);
  drawText(x + 170, y + 18, 'NO', 2, RED, true);
}

function cardReservist(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, [196, 184, 140]);
  circle(x + 60, y + 16, 14, [90, 96, 70]); // helmet
  fillRect(x + 46, y + 16, 28, 6, [90, 96, 70]);
  fillRect(x + 34, y + 28, 52, 18, [74, 82, 58]); // shoulders
  drawText(x + 100, y + 8, '100,000', 2, INK, true);
  drawText(x + 100, y + 26, 'CALLED UP', 1, INK, true);
}

function cardRocket(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, [30, 34, 48]);
  for (let i = 0; i < 12; i++) px(x + 8 + i * 14, y + 6 + ((i * 7) % 10), WHITE);
  // rocket
  triangle(x + 90, y + 6, x + 100, y + 6, x + 95, y + 20, [220, 225, 230]);
  fillRect(x + 90, y + 20, 10, 16, [200, 60, 50]);
  triangle(x + 86, y + 30, x + 90, y + 22, x + 90, y + 34, [200, 60, 50]);
  triangle(x + 100, y + 22, x + 104, y + 30, x + 100, y + 34, [200, 60, 50]);
  // no-symbol
  circleOutline(x + 150, y + 23, 16, RED);
  line(x + 139, y + 12, x + 161, y + 34, RED);
  line(x + 140, y + 12, x + 162, y + 34, RED);
}

function cardMissile(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, [24, 28, 44]);
  // buildings
  fillRect(x + 12, y + 22, 26, 24, [90, 96, 110]);
  fillRect(x + 44, y + 14, 20, 32, [110, 116, 130]);
  fillRect(x + 70, y + 26, 30, 20, [80, 86, 100]);
  // explosion star
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    line(x + 150, y + 16, Math.round(x + 150 + 16 * Math.cos(a)), Math.round(y + 16 + 16 * Math.sin(a)), [255, 200, 60]);
  }
  circle(x + 150, y + 16, 6, [255, 220, 90]);
  // interceptor trail
  line(x + 110, y + 40, x + 138, y + 22, WHITE);
  line(x + 110, y + 42, x + 136, y + 24, WHITE);
}

function cardRubble(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, [222, 214, 196]);
  fillRect(x + 20, y + 10, 34, 26, BRICK);
  fillRect(x + 58, y + 4, 30, 32, [150, 76, 56]);
  fillRect(x + 92, y + 14, 36, 22, [120, 118, 112]);
  line(x + 20, y + 10, x + 54, y + 4, INK);
  fillRect(x + 12, y + 36, 120, 10, [140, 132, 116]); // rubble
  fillRect(x + 140, y + 30, 30, 16, [120, 112, 98]);
  drawText(x + 150, y + 8, '7', 3, RED, true);
}

function cardSale(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, [40, 40, 52]);
  // shopping bags
  fillRect(x + 24, y + 16, 34, 26, RED);
  fillRect(x + 66, y + 20, 30, 22, [240, 200, 60]);
  fillRect(x + 104, y + 14, 32, 28, [40, 120, 160]);
  for (const bx of [24, 66, 104]) {
    line(x + bx + 10, y + 16, x + bx + 10, y + 8, WHITE);
    line(x + bx + 24, y + 16, x + bx + 24, y + 8, WHITE);
    line(x + bx + 10, y + 8, x + bx + 24, y + 8, WHITE);
  }
  drawText(x + 146, y + 12, '%', 3, [255, 220, 90], true);
}

function cardVirus(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, [238, 232, 220]);
  circle(x + 46, y + 23, 14, [180, 40, 50]);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    line(x + 46, y + 23, Math.round(x + 46 + 20 * Math.cos(a)), Math.round(y + 23 + 20 * Math.sin(a)), [180, 40, 50]);
  }
  circle(x + 46, y + 23, 14, [180, 40, 50]);
  drawText(x + 84, y + 8, '12,000', 2, INK, true);
  drawText(x + 84, y + 26, 'CASES', 2, RED, true);
}

// ---------------------------------------------------------------- map
function drawMap(ox: number, oy: number, w: number, h: number): void {
  fillRect(ox, oy, w, h, NAVY);
  // continents (stylised, panel-local coordinates, 322x222 box)
  const shift = (pts: [number, number][]): [number, number][] =>
    pts.map(([px, py]) => [ox + Math.round((px * w) / 322), oy + Math.round((py * h) / 222)] as [number, number]);
  polygon(shift([[18, 14], [58, 8], [104, 12], [128, 26], [118, 48], [96, 66], [76, 86], [52, 72], [34, 52], [22, 30]]), LAND); // N America
  polygon(shift([[118, 4], [132, 6], [130, 16], [118, 14]]), LAND); // Greenland
  polygon(shift([[92, 92], [118, 88], [132, 108], [124, 146], [108, 166], [96, 140], [88, 112]]), LAND); // S America
  polygon(shift([[156, 26], [184, 18], [200, 26], [192, 44], [172, 48], [160, 38]]), LAND); // Europe
  polygon(shift([[152, 30], [158, 28], [158, 40], [152, 40]]), LAND); // Britain
  polygon(shift([[158, 58], [196, 54], [210, 70], [204, 108], [188, 128], [172, 106], [160, 80]]), LAND); // Africa
  polygon(shift([[200, 22], [290, 10], [316, 28], [300, 58], [272, 72], [246, 60], [224, 44], [206, 36]]), LAND); // Asia
  polygon(shift([[262, 74], [278, 70], [282, 82], [266, 86]]), LAND); // Indonesia
  polygon(shift([[282, 84], [294, 80], [296, 90], [284, 92]]), LAND); // New Guinea
  polygon(shift([[272, 140], [310, 136], [316, 156], [296, 168], [276, 158]]), LAND); // Australia
  polygon(shift([[314, 168], [321, 166], [321, 176], [314, 176]]), LAND); // NZ
  drawText(ox + 8, oy + h - 12, 'ATLANTIC', 1, [140, 160, 190]);
  drawText(ox + w - 52, oy + h - 12, 'PACIFIC', 1, [140, 160, 190]);
}

function pin(ox: number, oy: number, w: number, h: number, lx: number, ly: number, label: string): void {
  const cx = ox + Math.round((lx * w) / 322);
  const cy = oy + Math.round((ly * h) / 222);
  const pw = textWidth(label, 1) + 10;
  const ph = 15;
  fillRect(cx - Math.floor(pw / 2), cy - Math.floor(ph / 2), pw, ph, RED);
  rect(cx - Math.floor(pw / 2), cy - Math.floor(ph / 2), pw, ph, WHITE, 1);
  drawText(cx - Math.floor(textWidth(label, 1) / 2), cy - 3, label, 1, WHITE, true);
}

// ---------------------------------------------------------------- content
interface Story {
  n: number;
  place: string;
  beat: string;
  head: string;
  body: string;
  src: string;
  badge: 'OFFICIAL' | 'REPORTED' | 'CLAIM';
  scene: (x: number, y: number, w: number, h: number) => void;
}

const HEROES: Story[] = [
  {
    n: 1, place: 'WELLINGTON', beat: 'POLITICS',
    head: 'NZ final count: hung parliament',
    body: 'Special votes strip the right of its majority; Opportunity\u2019s 7 seats decide who governs.',
    src: 'Electoral Commission \u00b7 AP', badge: 'OFFICIAL', scene: heroNZ,
  },
  {
    n: 2, place: 'GERMANY', beat: 'LABOUR',
    head: 'Amazon workers strike in 20+ countries',
    body: 'Walkouts hit warehouses in 20+ countries; ver.di strikes at 11 German sites.',
    src: 'UNI Global Union', badge: 'REPORTED', scene: heroAmazon,
  },
  {
    n: 3, place: 'NEW YORK', beat: 'WEATHER',
    head: 'Thanksgiving storm: 900,000 still dark',
    body: 'Outages peak near one million on Thursday night; the storm clears Friday.',
    src: 'PowerOutage.us \u00b7 The Times', badge: 'REPORTED', scene: heroStorm,
  },
];

const CARDS: Story[] = [
  {
    n: 4, place: 'LONDON', beat: 'TRANSPORT',
    head: 'Tube drivers begin 8-day strike',
    body: '', src: 'TfL \u00b7 BBC', badge: 'REPORTED', scene: cardTube,
  },
  {
    n: 5, place: 'BRUSSELS', beat: 'EUROPE',
    head: 'EU split over \u20ac45bn Ukraine loan',
    body: '', src: 'EU Council', badge: 'REPORTED', scene: cardEU,
  },
  {
    n: 6, place: 'LONDON', beat: 'MIGRATION',
    head: 'UK migration lowest since 1997',
    body: '', src: 'ONS', badge: 'OFFICIAL', scene: cardMigration,
  },
  {
    n: 7, place: 'WASHINGTON', beat: 'DIPLOMACY',
    head: 'Trump presses Putin to pull back',
    body: '', src: 'Reuters', badge: 'REPORTED', scene: cardFlags,
  },
  {
    n: 8, place: 'LONDON', beat: 'DEFENCE',
    head: 'UK calls up 100,000 reservists',
    body: '', src: 'UK MoD \u00b7 The Times', badge: 'REPORTED', scene: cardReservist,
  },
  {
    n: 9, place: 'PYONGYANG', beat: 'DEFENCE',
    head: 'N. Korea halts Russia aid, Kyiv says',
    body: '', src: 'Ukrainian intelligence', badge: 'CLAIM', scene: cardRocket,
  },
  {
    n: 10, place: 'RIYADH', beat: 'CONFLICT',
    head: 'Coalition hits Houthi launch site',
    body: '', src: 'Coalition \u00b7 AFP', badge: 'OFFICIAL', scene: cardMissile,
  },
  {
    n: 11, place: 'KARACHI', beat: 'DISASTER',
    head: 'Karachi toll rises to 7; chief sacked',
    body: '', src: 'Dawn \u00b7 Rescue 1122', badge: 'REPORTED', scene: cardRubble,
  },
  {
    n: 12, place: 'NEW YORK', beat: 'ECONOMY',
    head: 'Black Friday opens; shoppers queue',
    body: '', src: 'Reuters', badge: 'REPORTED', scene: cardSale,
  },
  {
    n: 13, place: 'KINSHASA', beat: 'HEALTH',
    head: 'Ebola cases pass 12,000 in Congo',
    body: '', src: 'WHO', badge: 'REPORTED', scene: cardVirus,
  },
];

const BRIEFS: string[] = [
  '14 PARIS \u2014 Le Pen denounces EU budget drive',
  '15 KYIV \u2014 Russian strikes kill at least 3',
  '16 BERLIN \u2014 Two Iraqis held over synagogue plot',
  '17 WARSAW \u2014 Poland plans eastern border flight ban',
  '18 ROME \u2014 Italy caps foreign students in schools',
  '19 JERUSALEM \u2014 Israel warns of Iran chemical weapons',
  '20 BAGHDAD \u2014 Iraq shuts crossings with Syria and Iran',
  '21 ANKARA \u2014 Turkey rejects EU Libya resolution',
  '22 DOHA \u2014 Gulf states condemn Iran\u2019s Kuwait attack',
  '23 BEIJING \u2014 China rejects new US tariff case',
  '24 SEOUL \u2014 S. Korea plans larger Gulf naval force',
  '25 TAIPEI \u2014 Taiwan candidate targeted by AI image',
  '26 INDONESIA \u2014 Illegal gold-mine floods kill 13',
  '27 HANOI \u2014 Vietnam races to seal US trade deal',
  '28 NAYPYIDAW \u2014 Myanmar rejects genocide ruling',
  '29 DHAKA \u2014 Garment workers strike for $240 minimum',
  '30 NEW DELHI \u2014 Court: PMLA seizure needs a judge',
  '31 ISLAMABAD \u2014 Pakistan hosts Mecca alliance gathering',
  '32 KHARTOUM \u2014 Sudanese return to a ruined capital',
  '33 BAMAKO \u2014 300+ Russians killed backing Mali junta',
  '34 CAIRO \u2014 Tanker fire kills 31 on highway',
  '35 BRASILIA \u2014 Brazil names bank chief finance minister',
  '36 BOGOTA \u2014 Colombia halts BRICS bank bid',
  '37 SAO PAULO \u2014 Amazon workers join global strike',
  '38 SAN JOSE \u2014 UN envoy raps Costa Rica entry denial',
  '39 CHRISTCHURCH \u2014 India v NZ second Test begins',
  '40 GLOBAL \u2014 UN sees zero growth in maritime trade',
];

const REGIONS: [string, number, RGB][] = [
  ['EUROPE 9', 9, NAVY],
  ['MIDDLE EAST 5', 5, RED],
  ['EAST ASIA 4', 4, TEAL],
  ['SE ASIA 3', 3, [46, 125, 50]],
  ['SOUTH ASIA 4', 4, [106, 62, 140]],
  ['AFRICA 4', 4, [140, 90, 40]],
  ['N. AMERICA 3', 3, [40, 90, 160]],
  ['LATIN AMERICA 4', 4, [190, 100, 30]],
  ['OCEANIA 2', 2, [20, 90, 110]],
  ['GLOBAL 2', 2, GREY],
];

const NUMBERS: [string, string][] = [
  ['484,865', 'SPECIAL VOTES IN NZ'],
  ['20+', 'COUNTRIES ON STRIKE'],
  ['900,000', 'STILL WITHOUT POWER'],
  ['\u20ac45bn', 'UKRAINE LOAN SPLIT'],
  ['12,000', 'EBOLA CASES IN CONGO'],
  ['100,000', 'RESERVISTS CALLED UP'],
];

const TIMELINE: [string, string][] = [
  ['01:00', 'NZ hung'],
  ['03:42', 'N. Korea halts aid'],
  ['05:00', 'Amazon strikes'],
  ['07:00', 'Tube walkout'],
  ['11:00', 'Black Friday'],
  ['13:00', 'EU budget'],
];

const DISCARDS =
  'Kuwait strike, 2 Italians dead (26 Nov) \u00b7 Gaza strikes kill 10 (26 Nov) \u00b7 ' +
  'Ibiza tanker sinks (26 Nov) \u00b7 Depardieu trial ordered (26 Nov) \u00b7 ' +
  'Kim\u2019s nuclear vow (26 Nov) \u00b7 F-16 sale $622m (25 Nov) \u00b7 ' +
  'Musk\u2019s $18bn gift (25 Nov) \u00b7 Chess Game 3 drawn (26 Nov) \u00b7 ' +
  'De Cos to head ECB (26 Nov) \u00b7 EU\u2013Indonesia pact signed (21 Nov) \u00b7 ' +
  'Macy\u2019s parade postponed (25 Nov) \u00b7 US tariffs on 14 partners (26 Nov) \u00b7 ' +
  'Saudi intercepts over Riyadh (26 Nov)';

// ---------------------------------------------------------------- layout
function drawHero(s: Story, x: number, y: number, w: number): void {
  fillRect(x, y, w, 185, CARD);
  rect(x, y, w, 185, LINE, 1);
  s.scene(x + 1, y + 1, w - 2, 104);
  // place line: red number, ink place + beat
  const py = y + 112;
  circle(x + 10, py + 4, 8, RED);
  drawTextCentered(x + 10, py + 1, String(s.n), 1, WHITE, true);
  drawText(x + 22, py, `${s.place} \u00b7 ${s.beat}`, 1, INK, true);
  const headLines = wrapText(s.head, w - 16, 2);
  let hy = y + 122;
  for (const ln of headLines) {
    drawText(x + 8, hy, ln, 2, INK, true);
    hy += 15;
  }
  const bodyLines = wrapText(s.body, w - 16, 1);
  let by = hy + 2;
  for (const ln of bodyLines) {
    drawText(x + 8, by, ln, 1, INK);
    by += 9;
  }
  const sy = y + 174;
  drawText(x + 8, sy, s.src, 1, GREY);
  const bw = textWidth(s.badge, 1) + 8;
  badge(x + w - 8 - bw, sy - 1, s.badge, BADGE_COLORS[s.badge]);
}

function drawCard(s: Story, x: number, y: number, w: number): void {
  fillRect(x, y, w, 120, CARD);
  rect(x, y, w, 120, LINE, 1);
  s.scene(x + 1, y + 1, w - 2, 46);
  const py = y + 51;
  circle(x + 9, py + 4, 7, RED);
  drawTextCentered(x + 9, py + 1, String(s.n), 1, WHITE, true);
  drawText(x + 20, py, `${s.place} \u00b7 ${s.beat}`, 1, INK, true);
  const headLines = wrapText(s.head, w - 12, 2);
  let hy = y + 62;
  for (const ln of headLines.slice(0, 3)) {
    drawText(x + 6, hy, ln, 2, INK, true);
    hy += 15;
  }
  const sy = y + 108;
  drawText(x + 6, sy, s.src, 1, GREY);
  const bw = textWidth(s.badge, 1) + 8;
  badge(x + w - 6 - bw, sy - 1, s.badge, BADGE_COLORS[s.badge]);
}

function draw(): void {
  fillRect(0, 0, W, H, PAPER);
  const MX = 16;
  const CW = W - 2 * MX; // 992

  // top bar
  drawText(MX, 8, 'THE WORLD IN ONE DAY', 2, RED, true);
  drawTextRight(W - MX, 8, '40 STORIES \u00b7 10 REGIONS', 2, RED, true);
  hline(MX, 26, CW, INK, 2);

  // masthead: the date itself is the biggest headline
  drawTextCentered(W / 2, 32, 'FRIDAY 27 NOVEMBER 2026', 6, INK, true);
  drawTextCentered(W / 2, 80, 'Wellington hung \u00b7 Amazon strikes \u00b7 900,000 still dark', 2, RED, true);

  // claim band
  fillRect(MX, 100, CW, 22, NAVY);
  drawTextCentered(W / 2, 106, '40 STORIES \u00b7 10 REGIONS \u00b7 EVERY ONE DATED FRIDAY 27 NOVEMBER 2026', 2, WHITE, true);

  // region pills
  let pillW = 0;
  for (const [label] of REGIONS) pillW += textWidth(label, 1) + 12;
  pillW += (REGIONS.length - 1) * 6;
  let px0 = Math.floor((W - pillW) / 2);
  for (const [label, , col] of REGIONS) {
    const w = textWidth(label, 1) + 12;
    fillRect(px0, 128, w, 18, col);
    drawText(px0 + 6, 133, label, 1, WHITE, true);
    px0 += w + 6;
  }

  // UTC timeline strip
  hline(MX, 150, CW, LINE, 1);
  drawText(MX, 154, 'FRIDAY IN UTC', 2, RED, true);
  let tx = MX + textWidth('FRIDAY IN UTC', 2) + 18;
  for (let i = 0; i < TIMELINE.length; i++) {
    const [t, what] = TIMELINE[i];
    tx = drawText(tx, 154, t, 1, RED, true);
    tx = drawText(tx + 4, 154, what, 1, INK);
    if (i < TIMELINE.length - 1) tx = drawText(tx + 4, 154, '\u00b7', 1, GREY) + 2;
    else tx += 4;
    tx += 4;
  }
  hline(MX, 170, CW, LINE, 1);

  // numbers strip
  drawText(MX, 178, 'THE DAY IN NUMBERS', 1, RED, true);
  const colW = CW / NUMBERS.length;
  for (let i = 0; i < NUMBERS.length; i++) {
    const [num, lab] = NUMBERS[i];
    const cx = Math.round(MX + colW * i + colW / 2);
    drawTextCentered(cx, 190, num, 3, RED, true);
    drawTextCentered(cx, 214, lab, 1, INK);
    if (i > 0) vline(Math.round(MX + colW * i), 188, 34, LINE, 1);
  }
  hline(MX, 224, CW, INK, 2);

  // heroes
  const heroW = 320;
  const heroXs = [MX, MX + 336, MX + 672];
  for (let i = 0; i < HEROES.length; i++) drawHero(HEROES[i], heroXs[i], 230, heroW);

  // cards 4-13: two rows of five
  const cardW = 188;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 5; c++) {
      const s = CARDS[r * 5 + c];
      drawCard(s, MX + c * (cardW + 12), 421 + r * 126, cardW);
    }
  }

  // map + brief list
  const by = 675;
  // map panel
  fillRect(MX, by, 330, 236, CARD);
  rect(MX, by, 330, 236, LINE, 1);
  drawText(MX + 8, by + 6, 'WHERE IT HAPPENED', 2, INK, true);
  drawMap(MX + 4, by + 26, 322, 202);
  pin(MX + 4, by + 26, 322, 202, 310, 172, '1');
  pin(MX + 4, by + 26, 322, 202, 192, 24, '2');
  pin(MX + 4, by + 26, 322, 202, 56, 56, '3\u00b712');
  pin(MX + 4, by + 26, 322, 202, 152, 34, '4\u00b76\u00b78');
  pin(MX + 4, by + 26, 322, 202, 182, 54, '5');
  pin(MX + 4, by + 26, 322, 202, 44, 76, '7');
  pin(MX + 4, by + 26, 322, 202, 286, 38, '9');
  pin(MX + 4, by + 26, 322, 202, 212, 66, '10');
  pin(MX + 4, by + 26, 322, 202, 240, 58, '11');
  pin(MX + 4, by + 26, 322, 202, 180, 98, '13');

  // brief list
  const bx = 362;
  drawText(bx, by + 6, 'ALSO ON FRIDAY 27 NOVEMBER \u2014 STORIES 14\u201340', 2, INK, true);
  hline(bx, by + 22, 646, INK, 1);
  for (let i = 0; i < BRIEFS.length; i++) {
    const col = i < 14 ? 0 : 1;
    const row = i < 14 ? i : i - 14;
    const x = bx + col * 324;
    const y = by + 30 + row * 15;
    const line = BRIEFS[i];
    const dash = line.indexOf(' \u2014 ');
    drawText(x, y, line.slice(0, dash), 1, RED, true);
    drawText(x + textWidth(line.slice(0, dash), 1) + 6, y, line.slice(dash + 3), 1, INK);
  }

  // DATE CHECK
  const dy = 917;
  fillRect(MX, dy, CW, 70, [255, 244, 238]);
  rect(MX, dy, CW, 70, RED, 2);
  drawText(MX + 8, dy + 6, 'DATE CHECK \u2014 LEFT OUT: NOT 27 NOVEMBER', 2, RED, true);
  const dLines = wrapText(DISCARDS, CW - 16, 1);
  let dyy = dy + 24;
  for (const ln of dLines) {
    drawText(MX + 8, dyy, ln, 1, INK);
    dyy += 10;
  }

  // HOW SURE legend + sources
  drawText(MX, 993, 'HOW SURE \u2014 OFFICIAL = on the record \u00b7 REPORTED = wires and outlets \u00b7 CLAIM = one side\u2019s account, unverified', 1, INK, true);
  drawTextRight(W - MX, 993, 'Compiled after Friday ended in UTC', 1, GREY);
  drawText(MX, 1005, 'Sources: Reuters \u00b7 AP \u00b7 AFP \u00b7 BBC \u00b7 ONS \u00b7 NZ Electoral Commission \u00b7 UNI Global Union \u00b7 PowerOutage.us \u00b7 WHO \u00b7 Dawn \u00b7 WSJ \u00b7 The Times', 1, GREY);
  drawText(MX, 1016, 'Pictures drawn in code, not photographs. Every story happened, or was first reported, on Friday 27 November 2026 (in any time zone).', 1, GREY);
}

// ---------------------------------------------------------------- main
draw();
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'entry.png'), encodePNG(W, H, buf));
