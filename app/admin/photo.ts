/**
 * Photos for the site, made ready in the browser before upload.
 *
 * - A photo that is already the right size and format goes up as it is: no second round of compression.
 * - A large photo is scaled down to MAX on its long edge and saved as high-quality WebP.
 * - A small photo is scaled up to MIN on its long edge with the browser's best resampling, then lightly sharpened
 *   (unsharp mask), which looks clearly crisper on tablet and desktop screens than letting the browser stretch it.
 *   No detail is invented: a bigger source photo is always better, and the panel says so.
 */
export const MIN = 1600;   // long edge a photo should reach: sharp on a 2x tablet or laptop screen
export const MAX = 2400;   // long edge above which a photo is scaled down
export const GOOD = 1200;  // below this long edge a stored photo counts as low resolution
const KEEP_BYTES = 2.5 * 1024 * 1024;

export type Prepared = { blob: Blob; type: string; ext: string; from: [number, number]; to: [number, number]; upscaled: boolean };

export async function preparePhoto(src: Blob): Promise<Prepared> {
  const bmp = await createImageBitmap(src);
  const w = bmp.width, h = bmp.height, long = Math.max(w, h);
  const okType = /^image\/(jpeg|webp)$/.test(src.type);
  if (long >= MIN && long <= MAX && okType && src.size <= KEEP_BYTES) {
    bmp.close();
    return { blob: src, type: src.type, ext: src.type === "image/jpeg" ? "jpg" : "webp", from: [w, h], to: [w, h], upscaled: false };
  }
  const k = long < MIN ? MIN / long : long > MAX ? MAX / long : 1;
  const tw = Math.round(w * k), th = Math.round(h * k);
  const c = document.createElement("canvas"); c.width = tw; c.height = th;
  const ctx = c.getContext("2d", { willReadFrequently: k > 1 })!;
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
  if (k < 0.5) {
    // Big reductions in halves first, which keeps fine lines from aliasing.
    let cur: CanvasImageSource = bmp, cw = w, ch = h;
    while (cw * 0.5 > tw) {
      const t = document.createElement("canvas"); t.width = Math.round(cw * 0.5); t.height = Math.round(ch * 0.5);
      const tc = t.getContext("2d")!; tc.imageSmoothingQuality = "high"; tc.drawImage(cur, 0, 0, t.width, t.height);
      cur = t; cw = t.width; ch = t.height;
    }
    ctx.drawImage(cur, 0, 0, tw, th);
  } else {
    ctx.drawImage(bmp, 0, 0, tw, th);
  }
  bmp.close();
  if (k > 1) sharpen(ctx, tw, th, Math.min(0.9, 0.35 + (k - 1) * 0.3));
  const blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/webp", 0.92));
  return { blob, type: "image/webp", ext: "webp", from: [w, h], to: [tw, th], upscaled: k > 1 };
}

/** Unsharp mask: the photo plus `amount` times its difference from a blurred copy; flat areas (noise) are left alone. */
function sharpen(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number) {
  const img = ctx.getImageData(0, 0, w, h), px = img.data;
  const blur = boxBlur(px, w, h, 2);
  for (let i = 0; i < px.length; i += 4) {
    for (let ch = 0; ch < 3; ch++) {
      const d = px[i + ch] - blur[i + ch];
      if (d > 3 || d < -3) px[i + ch] = Math.max(0, Math.min(255, px[i + ch] + d * amount));
    }
  }
  ctx.putImageData(img, 0, 0);
}

/** Two passes of a separable box blur: close to a small Gaussian, and fast on large photos. */
function boxBlur(src: Uint8ClampedArray, w: number, h: number, r: number) {
  const a = Float32Array.from(src), b = new Float32Array(src.length);
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++) blurLine(a, b, y * w * 4, 4, w, r);
    for (let x = 0; x < w; x++) blurLine(b, a, x * 4, w * 4, h, r);
  }
  return a;
  function blurLine(from: Float32Array, to: Float32Array, start: number, step: number, n: number, rad: number) {
    for (let ch = 0; ch < 3; ch++) {
      let sum = 0;
      for (let i = -rad; i <= rad; i++) sum += from[start + Math.min(n - 1, Math.max(0, i)) * step + ch];
      for (let i = 0; i < n; i++) {
        to[start + i * step + ch] = sum / (2 * rad + 1);
        sum += from[start + Math.min(n - 1, i + rad + 1) * step + ch] - from[start + Math.max(0, i - rad) * step + ch];
      }
    }
  }
}

/** The pixel size of a stored photo, read in the browser. */
export function photoSize(url: string): Promise<[number, number]> {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res([i.naturalWidth, i.naturalHeight]); i.onerror = rej; i.src = url; });
}
