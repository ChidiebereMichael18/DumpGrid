/**
 * Pixel-grade photo grading — same family of techniques as VSCO / Lightroom Mobile.
 * Bakes the full look into the image (not CSS overlays).
 */

import { LOOKS } from "../config/looks";

const clamp = (v, lo = 0, hi = 255) => Math.min(hi, Math.max(lo, v));

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load image."));
    img.src = src;
  });
}

/** Analyze image to pick a strong default look */
export function suggestLook(imageData) {
  const { data, width, height } = imageData;
  let lumSum = 0;
  let satSum = 0;
  const step = Math.max(4, Math.floor((width * height) / 12000));

  for (let i = 0; i < data.length; i += 4 * step) {
    const r = data[i] / 255;
    const g = data[i + 1] / 255;
    const b = data[i + 2] / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    lumSum += (0.2126 * r + 0.7152 * g + 0.0722 * b);
    satSum += max - min;
  }
  const n = Math.ceil((width * height) / step);
  const avgLum = lumSum / n;
  const avgSat = satSum / n;

  if (avgLum < 0.35) return "night";
  if (avgSat < 0.12) return "vivid";
  if (avgLum > 0.55 && avgSat > 0.2) return "golden";
  if (avgLum < 0.45) return "moody";
  return "sunkissed";
}

function applyLookToPixels(data, width, height, look) {
  const {
    exposure = 0,
    contrast = 1,
    saturation = 1,
    vibrance = 0,
    warmth = 0,
    tint = 0,
    shadowLift = 0,
    highlightRoll = 0,
    fade = 0,
    splitShadow = null,
    splitHighlight = null,
    splitAmount = 0,
    clarity = 0,
    sharpen = 0,
    vignette = 0,
    grain = 0,
  } = look;

  const expMul = Math.pow(2, exposure);
  const cx = width / 2;
  const cy = height / 2;
  const maxR = Math.hypot(cx, cy);

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i] / 255;
    let g = data[i + 1] / 255;
    let b = data[i + 2] / 255;

    // Exposure
    r *= expMul;
    g *= expMul;
    b *= expMul;

    // Temperature / tint
    r += warmth / 255;
    b -= warmth / 255;
    g += tint / 255;

    // Contrast (pivot 0.5)
    r = (r - 0.5) * contrast + 0.5;
    g = (g - 0.5) * contrast + 0.5;
    b = (b - 0.5) * contrast + 0.5;

    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;

    // Shadow lift & highlight roll-off
    if (lum < 0.5) {
      const t = 1 - lum * 2;
      const lift = shadowLift * t * t;
      r += lift;
      g += lift;
      b += lift;
    } else {
      const t = (lum - 0.5) * 2;
      const roll = highlightRoll * t;
      r += roll;
      g += roll;
      b += roll;
    }

    // Saturation + vibrance (protect skin-ish mids)
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let sat = max - min;
    const satMul = saturation + vibrance * (1 - sat);
    const gray = lum;
    r = gray + (r - gray) * satMul;
    g = gray + (g - gray) * satMul;
    b = gray + (b - gray) * satMul;

    // Split tone
    if (splitAmount > 0 && splitShadow && splitHighlight) {
      const w = lum < 0.5 ? (1 - lum * 2) * splitAmount : 0;
      const w2 = lum >= 0.5 ? (lum - 0.5) * 2 * splitAmount : 0;
      if (w > 0) {
        r = r * (1 - w) + (splitShadow[0] / 255) * w;
        g = g * (1 - w) + (splitShadow[1] / 255) * w;
        b = b * (1 - w) + (splitShadow[2] / 255) * w;
      }
      if (w2 > 0) {
        r = r * (1 - w2) + (splitHighlight[0] / 255) * w2;
        g = g * (1 - w2) + (splitHighlight[1] / 255) * w2;
        b = b * (1 - w2) + (splitHighlight[2] / 255) * w2;
      }
    }

    // Fade blacks
    if (fade > 0) {
      r = r * (1 - fade) + fade;
      g = g * (1 - fade) + fade;
      b = b * (1 - fade) + fade;
    }

    // Clarity (midtone contrast punch)
    if (clarity > 0) {
      const m = lum - 0.5;
      const punch = m * clarity * 0.5;
      r += punch;
      g += punch;
      b += punch;
    }

    data[i] = clamp(r * 255);
    data[i + 1] = clamp(g * 255);
    data[i + 2] = clamp(b * 255);
  }

  // Sharpen (unsharp-lite, single pass on copy)
  if (sharpen > 0) {
    const copy = new Uint8ClampedArray(data);
    const s = sharpen * 0.6;
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = (y * width + x) * 4;
        for (let c = 0; c < 3; c++) {
          const center = copy[idx + c];
          const avg =
            (copy[idx - 4 + c] +
              copy[idx + 4 + c] +
              copy[idx - width * 4 + c] +
              copy[idx + width * 4 + c]) /
            4;
          data[idx + c] = clamp(center + (center - avg) * s);
        }
      }
    }
  }

  // Vignette + grain (second pass needs x,y)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      let r = data[idx];
      let g = data[idx + 1];
      let b = data[idx + 2];

      if (vignette > 0) {
        const dist = Math.hypot(x - cx, y - cy) / maxR;
        const vig = 1 - vignette * dist * dist;
        r *= vig;
        g *= vig;
        b *= vig;
      }

      if (grain > 0) {
        const n = (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
        const gn = (n - 0.5) * grain * 255;
        r += gn;
        g += gn;
        b += gn;
      }

      data[idx] = clamp(r);
      data[idx + 1] = clamp(g);
      data[idx + 2] = clamp(b);
    }
  }
}

export async function applyLook(imageSrc, lookId) {
  if (!lookId || lookId === "none") return imageSrc;

  const look = LOOKS.find((l) => l.id === lookId);
  if (!look) return imageSrc;

  const img = await loadImage(imageSrc);
  const canvas = document.createElement("canvas");
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);

  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  applyLookToPixels(imgData.data, canvas.width, canvas.height, look);
  ctx.putImageData(imgData, 0, 0);

  return canvas.toDataURL("image/jpeg", 0.94);
}

/** One-tap smart grade: auto levels + best-matching preset */
export async function autoGrade(imageSrc, onStatus) {
  onStatus?.("Analyzing…");
  const img = await loadImage(imageSrc);
  const canvas = document.createElement("canvas");
  const maxEdge = 1600;
  const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  const sample = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const lookId = suggestLook(sample);

  onStatus?.(`Applying ${LOOKS.find((l) => l.id === lookId)?.name || lookId}…`);
  return { dataUrl: await applyLook(imageSrc, lookId), lookId };
}

export { LOOKS };
