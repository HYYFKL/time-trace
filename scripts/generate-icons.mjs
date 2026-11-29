// 从 public/icon.svg 的设计生成 PWA 所需的 PNG 图标（192/512）。
// 不依赖第三方图像库，直接把 SVG 渲染为 PNG：这里用纯色圆角方块 + 时钟图案，
// 与 icon.svg 视觉一致。运行：node scripts/generate-icons.mjs
import { writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

function crc32(buf) {
  let crc = 0xffffffff
  for (const byte of buf) {
    crc ^= byte
    for (let i = 0; i < 8; i++) crc = (crc & 1) ? ((crc >>> 1) ^ 0xedb88320) : (crc >>> 1)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const typeBuf = Buffer.from(type, 'ascii')
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])))
  return Buffer.concat([len, typeBuf, data, crcBuf])
}

// 生成一个 RGBA PNG。像素由回调 (x, y) => [r, g, b, a] 提供
function makePng(size, pixel) {
  const raw = Buffer.alloc((size * 4 + 1) * size)
  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1)
    raw[rowStart] = 0 // filter: none
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = pixel(x, y, size)
      const p = rowStart + 1 + x * 4
      raw[p] = r; raw[p + 1] = g; raw[p + 2] = b; raw[p + 3] = a
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8  // bit depth
  ihdr[9] = 6  // color type RGBA
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

// 与 icon.svg 一致的时钟图标：青色圆角方块 + 白色圆环 + 指针
function iconPixel(x, y, size) {
  const s = size / 512
  const px = x / s, py = y / s
  // 圆角矩形：背景色
  const rx = 118, edge = 512
  const inRounded = (() => {
    const cx = Math.min(Math.max(px, rx), edge - rx)
    const cy = Math.min(Math.max(py, rx), edge - rx)
    return (px - cx) ** 2 + (py - cy) ** 2 <= rx ** 2
  })()
  if (!inRounded) return [0, 0, 0, 0]
  let color = [7, 134, 154] // #07869a

  const cx = 256, cy = 256
  const dist = Math.hypot(px - cx, py - cy)
  // 外圈圆环 r=158, 线宽 24
  if (Math.abs(dist - 158) <= 12) color = [223, 247, 248] // #dff7f8
  // 时针/分针：从中心向上再向右上
  const onSegment = (ax, ay, bx, by, w) => {
    const dx = bx - ax, dy = by - ay
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy)) <= w
  }
  if (onSegment(cx, cy, cx, 158, 17) || onSegment(cx, cy, 332, 210, 17)) color = [255, 255, 255]
  // 中心点 r=24
  if (dist <= 24) color = [255, 255, 255]
  return [...color, 255]
}

for (const size of [192, 512]) {
  const out = `public/icon-${size}.png`
  writeFileSync(out, makePng(size, iconPixel))
  console.log('generated', out)
}
