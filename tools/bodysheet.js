'use strict';
/* Paints every creature's body plan to one PNG sheet, for checking the art by eye.
   Each row: the battle picture at 64 pixels (shown 3x), then the 48, 32 and 24 pixel
   pictures (shown 2x). Needs no packages: the PNG is written by hand.
   Usage: node tools/bodysheet.js out.png [id id ...] */
const fs = require('fs');
const zlib = require('zlib');
const BodyPaint = require('../js/bodypaint.js');
const Bodies = require('../js/bodies.js');

const CRC = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC[n] = c;
}
function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 255] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4), crc = Buffer.alloc(4), td = Buffer.concat([Buffer.from(type), data]);
  len.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

function blit(dst, W, pic, ox, oy, scale) {
  for (let y = 0; y < pic.size * scale; y++) {
    for (let x = 0; x < pic.size * scale; x++) {
      const s = (Math.floor(y / scale) * pic.size + Math.floor(x / scale)) * 4, d = ((oy + y) * W + ox + x) * 4;
      if (!pic.data[s + 3]) continue;
      dst[d] = pic.data[s]; dst[d + 1] = pic.data[s + 1]; dst[d + 2] = pic.data[s + 2]; dst[d + 3] = 255;
    }
  }
}

const out = process.argv[2] || 'bodies.png';
const ids = process.argv.length > 3 ? process.argv.slice(3) : Object.keys(Bodies.PLANS);
const ROW = 64 * 3 + 8, W = 64 * 3 + 8 + (48 + 32 + 24) * 2 + 40, H = ids.length * ROW;
const img = Buffer.alloc(W * H * 4);
for (let i = 0; i < W * H; i++) { const band = Math.floor(Math.floor(i / W) / ROW) % 2; img[i * 4] = band ? 200 : 216; img[i * 4 + 1] = band ? 216 : 228; img[i * 4 + 2] = band ? 200 : 208; img[i * 4 + 3] = 255; }
ids.forEach((id, r) => {
  const plan = Bodies.PLANS[id];
  blit(img, W, BodyPaint.paint(plan, 64), 4, r * ROW + 4, 3);
  let x = 64 * 3 + 16;
  [48, 32, 24].forEach((s) => { blit(img, W, BodyPaint.paint(plan, s), x, r * ROW + 4, 2); x += s * 2 + 12; });
  console.log(id, 'colours at 64:', BodyPaint.colours(BodyPaint.paint(plan, 64)));
});
fs.writeFileSync(out, png(W, H, img));
console.log('wrote', out, W + 'x' + H);
