// Generates the PNG app icons with no dependencies (raw PNG encoding via zlib).
// Run: node scripts/make-icons.mjs
import { deflateSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'

const BG = [0x0b, 0x0d, 0x12], FG = [0x22, 0xc5, 0x5e]

function crc32(buf) {
  let c, crc = 0xffffffff
  for (const b of buf) {
    c = (crc ^ b) & 0xff
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    crc = (crc >>> 8) ^ c
  }
  return (crc ^ 0xffffffff) >>> 0
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}
// distance from point p to segment ab
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(px - ax - t * dx, py - ay - t * dy)
}
function icon(size) {
  const s = size / 64
  const raw = Buffer.alloc(size * (size * 3 + 1))
  const inset = 10 * s, r = 12 * s, stroke = 3.2 * s
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0
    for (let x = 0; x < size; x++) {
      // rounded square (kept inside the maskable safe zone)
      const qx = Math.max(Math.abs(x + 0.5 - size / 2) - (size / 2 - inset - r), 0)
      const qy = Math.max(Math.abs(y + 0.5 - size / 2) - (size / 2 - inset - r), 0)
      let col = Math.hypot(qx, qy) <= r ? FG : BG
      const d = Math.min(
        segDist(x / s, y / s, 21, 33, 28.5, 40.5),
        segDist(x / s, y / s, 28.5, 40.5, 43, 24),
      ) * s
      if (col === FG && d <= stroke) col = BG
      raw.set(col, y * (size * 3 + 1) + 1 + x * 3)
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8; ihdr[9] = 2 // 8-bit RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ])
}
writeFileSync('public/icon-192.png', icon(192))
writeFileSync('public/icon-512.png', icon(512))
writeFileSync('public/apple-touch-icon.png', icon(180))
console.log('icons written')
