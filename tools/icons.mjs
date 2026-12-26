// Original botanical serum drop & layered ritual icon for Skincare Routine.
// Pure Node PNG generator with smooth 4x supersampled anti-aliasing.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

// Signed distance to a rounded teardrop centered near (0, 0.04)
function dropSDF(x, y) {
  const cy = y - 0.14;
  const r = 0.255;
  // Blend lower circle with tapered upper cone
  if (cy >= -0.02) {
    return Math.hypot(x, cy) - r;
  }
  const h = 0.44;
  const ny = clamp((cy - (-h)) / (h - 0.02), 0, 1);
  const w = r * Math.pow(ny, 0.72) * (0.98 + 0.08 * ny);
  const dx = Math.abs(x) - w;
  const tipDist = cy < -h ? Math.hypot(x, cy + h) : dx;
  return cy < -h ? tipDist : dx;
}

// Sample foreground color ratio (0=bg, 1=light ink, 2=accent ring) at normalized coords [-0.5, 0.5]
function sample(nx, ny) {
  // Subtle rounded-square border margin for maskable/iOS harmony
  const dOuter = Math.hypot(nx, ny);
  const dDrop = dropSDF(nx, ny);
  // Crisp outer minimal arc ring (ritual cycle motif)
  const ringDist = Math.abs(dOuter - 0.375);
  const angle = Math.atan2(ny, nx);
  const inGap1 = Math.abs(angle - (-Math.PI * 0.5)) < 0.24;
  const inGap2 = Math.abs(angle - (Math.PI * 0.5)) < 0.18;
  const ringAlpha = (!inGap1 && !inGap2) ? clamp((0.020 - ringDist) / 0.008, 0, 1) : 0;

  // Inner soft leaf / shimmer crescent inside drop
  const dDropStroke = Math.abs(dDrop + 0.015);
  const dropFill = clamp((-dDrop) / 0.010, 0, 1);
  const shine = (dDrop < -0.045)
    ? clamp(1 - Math.abs(Math.hypot(nx + 0.075, ny - 0.115) - 0.125) / 0.016, 0, 1) * (nx < -0.03 && ny > 0.04 ? 1 : 0)
    : 0;

  // Base sage green #3a5a4a
  let r = 0x3a, g = 0x5a, b = 0x4a;
  // Subtle lighter sage ring #9fb3a6
  if (ringAlpha > 0) {
    r = mix(r, 0xc9, ringAlpha * 0.55);
    g = mix(g, 0xd6, ringAlpha * 0.55);
    b = mix(b, 0xcd, ringAlpha * 0.55);
  }
  // Drop soft cream #f6f4ef
  if (dropFill > 0) {
    r = mix(r, 0xf6, dropFill);
    g = mix(g, 0xf4, dropFill);
    b = mix(b, 0xef, dropFill);
  }
  // Delicate sage cutout inside drop
  if (shine > 0) {
    r = mix(r, 0x3a, shine * 0.75);
    g = mix(g, 0x5a, shine * 0.75);
    b = mix(b, 0x4a, shine * 0.75);
  }
  // Tiny dew dot near top right of ring
  const dot = clamp((0.032 - Math.hypot(nx - 0.265, ny + 0.265)) / 0.008, 0, 1);
  if (dot > 0) {
    r = mix(r, 0xe8, dot * 0.9);
    g = mix(g, 0xdf, dot * 0.9);
    b = mix(b, 0xc8, dot * 0.9);
  }
  // Very subtle outer border crispness guard
  void dDropStroke;
  return [clamp(Math.round(r), 0, 255), clamp(Math.round(g), 0, 255), clamp(Math.round(b), 0, 255)];
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const ss = n >= 512 ? 2 : 3;
  for (let y = 0; y < n; y++) {
    const row = y * (n * 3 + 1);
    data[row] = 0;
    for (let x = 0; x < n; x++) {
      let rr = 0, gg = 0, bb = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const nx = (x + (sx + 0.5) / ss) / n - 0.5;
          const ny = (y + (sy + 0.5) / ss) / n - 0.5;
          const [r, g, b] = sample(nx, ny);
          rr += r; gg += g; bb += b;
        }
      }
      const k = ss * ss;
      const idx = row + 1 + x * 3;
      data[idx] = Math.round(rr / k);
      data[idx + 1] = Math.round(gg / k);
      data[idx + 2] = Math.round(bb / k);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync(`icons/app-${n}.png`, png);
}
console.log('Generated icons: app-180.png, app-192.png, app-512.png');
