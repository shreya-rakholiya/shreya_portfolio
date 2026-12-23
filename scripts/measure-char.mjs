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

const { width, height, pixels } = decodePNG(".tmp-test/01-perch.png");
console.log(`Screenshot size: ${width}x${height}`);

// Character has pink tie / white shirt / hair
// Let's locate the pink tie / white shirt in screen space:
let charMinX = width,
  charMaxX = 0;
for (let y = 500; y < 800; y++) {
  for (let x = 0; x < 800; x++) {
    const idx = (y * width + x) * 4;
    const r = pixels[idx];
    const g = pixels[idx + 1];
    const b = pixels[idx + 2];
    // Pink tie (r high, g low, b medium/high) or white shirt
    if (r > 200 && g > 200 && b > 200) {
      if (x < charMinX) charMinX = x;
      if (x > charMaxX) charMaxX = x;
    }
  }
}
console.log(`Character X range in screenshot: [${charMinX}, ${charMaxX}]`);
console.log(`Character center X: ${(charMinX + charMaxX) / 2}`);

