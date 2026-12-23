import fs from "fs";
import zlib from "zlib";

function decodePNG(filePath) {
  const buf = fs.readFileSync(filePath);
  let p = 8;
  const idatChunks = [];
  let width = 0,
    height = 0;
  while (p < buf.length) {
    const len = buf.readUInt32BE(p);
    const type = buf.toString("ascii", p + 4, p + 8);
    if (type === "IHDR") {
      width = buf.readUInt32BE(p + 8);
      height = buf.readUInt32BE(p + 12);
    } else if (type === "IDAT") {
      idatChunks.push(buf.subarray(p + 8, p + 8 + len));
    }
    p += 12 + len;
  }

  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const bpp = 4;
  const stride = 1 + width * bpp;
  const pixels = Buffer.alloc(width * height * bpp);

  function paethPredictor(a, b, c) {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    if (pa <= pb && pa <= pc) return a;
    if (pb <= pc) return b;
    return c;
  }

  for (let y = 0; y < height; y++) {
    const filter = raw[y * stride];
    const prevRow =
      y > 0 ? pixels.subarray((y - 1) * width * bpp, y * width * bpp) : null;
    const rowOffset = y * width * bpp;

    for (let x = 0; x < width * bpp; x++) {
      const byte = raw[y * stride + 1 + x];
      const a = x >= bpp ? pixels[rowOffset + x - bpp] : 0;
      const b = prevRow ? prevRow[x] : 0;
      const c = prevRow && x >= bpp ? prevRow[x - bpp] : 0;

      let val = 0;
      switch (filter) {
        case 0:
          val = byte;
          break;
        case 1:
          val = (byte + a) & 0xff;
          break;
        case 2:
          val = (byte + b) & 0xff;
          break;
        case 3:
          val = (byte + Math.floor((a + b) / 2)) & 0xff;
          break;
        case 4:
          val = (byte + paethPredictor(a, b, c)) & 0xff;
          break;
        default:
          val = byte;
      }
      pixels[rowOffset + x] = val;
    }
  }

  return { width, height, pixels };
}

const { width, height, pixels } = decodePNG(".tmp-test/05-scroll.png");
console.log(`Image: ${width}x${height}`);

// Look for black keyboard pixels: r, g, b around 40-70 near center of table
// And look for hand/skin pixels: r > 200, g in 180-210, b in 160-190
let handMinX = width,
  handMaxX = 0,
  handMinY = height,
  handMaxY = 0;
let kbMinX = width,
  kbMaxX = 0,
  kbMinY = height,
  kbMaxY = 0;

for (let y = 500; y < 800; y++) {
  for (let x = 600; x < 950; x++) {
    const idx = (y * width + x) * 4;
    const r = pixels[idx];
    const g = pixels[idx + 1];
    const b = pixels[idx + 2];
    const a = pixels[idx + 3];

    // Skin color
    if (
      r > 210 &&
      g > 180 &&
      g < 220 &&
      b > 160 &&
      b < 200 &&
      Math.abs(r - g) > 10
    ) {
      if (x < handMinX) handMinX = x;
      if (x > handMaxX) handMaxX = x;
      if (y < handMinY) handMinY = y;
      if (y > handMaxY) handMaxY = y;
    }

    // Keyboard (dark grey/metal, distinct from beige table #eae6df and black monitor)
    // Beige table is r > 200, g > 200, b > 190.
    // Keyboard metal is around 60-120
    if (r > 50 && r < 120 && g > 50 && g < 120 && b > 50 && b < 120) {
      // In table region
      if (y > 550 && y < 730 && x > 550 && x < 1050) {
        if (x < kbMinX) kbMinX = x;
        if (x > kbMaxX) kbMaxX = x;
        if (y < kbMinY) kbMinY = y;
        if (y > kbMaxY) kbMaxY = y;
      }
    }
  }
}

console.log(
  `Hands bounding box: X=[${handMinX}, ${handMaxX}], Y=[${handMinY}, ${handMaxY}]`,
);
console.log(
  `Hands center: X=${((handMinX + handMaxX) / 2).toFixed(1)}, Y=${((handMinY + handMaxY) / 2).toFixed(1)}`,
);
console.log(`KB bounding box: X=[${kbMinX}, ${kbMaxX}], Y=[${kbMinY}, ${kbMaxY}]`);
console.log(
  `KB center: X=${((kbMinX + kbMaxX) / 2).toFixed(1)}, Y=${((kbMinY + kbMaxY) / 2).toFixed(1)}`,
);

