import { computeLayoutCells } from "./layouts";

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  if (radius === 0) {
    ctx.rect(x, y, w, h);
  } else if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, w, h, radius);
  } else {
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
  }
  ctx.closePath();
}

/**
 * Draw an image into a target cell using mathematical object-cover cropping
 * honoring focal point (focalX, focalY in 0..1).
 */
function drawImageCover(ctx, img, x, y, w, h, focalX = 0.5, focalY = 0.5) {
  const natW = img.naturalWidth || img.width;
  const natH = img.naturalHeight || img.height;
  if (!natW || !natH || w <= 0 || h <= 0) return;

  const imgRatio = natW / natH;
  const cellRatio = w / h;

  let sx = 0;
  let sy = 0;
  let sw = natW;
  let sh = natH;

  if (imgRatio > cellRatio) {
    // Image is wider than cell — crop left/right
    sw = natH * cellRatio;
    sx = (natW - sw) * Math.max(0, Math.min(1, focalX));
  } else {
    // Image is taller than cell — crop top/bottom
    sh = natW / cellRatio;
    sy = (natH - sh) * Math.max(0, Math.min(1, focalY));
  }

  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

/**
 * Convert normalized [0..1] cell rectangles into pixel rectangles,
 * respecting outer `padding` and interior `gap` with zero sub-pixel seam artifacts.
 */
export function computePixelRects(cells, canvasW, canvasH, gap = 0, padding = 0) {
  const innerX = padding;
  const innerY = padding;
  const innerW = Math.max(1, canvasW - padding * 2);
  const innerH = Math.max(1, canvasH - padding * 2);
  const eps = 0.0005;

  return cells.map((cell) => {
    const rawLeft = innerX + cell.x * innerW + (cell.x > eps ? gap / 2 : 0);
    const rawRight =
      innerX + (cell.x + cell.w) * innerW - (cell.x + cell.w < 1 - eps ? gap / 2 : 0);
    const rawTop = innerY + cell.y * innerH + (cell.y > eps ? gap / 2 : 0);
    const rawBottom =
      innerY + (cell.y + cell.h) * innerH - (cell.y + cell.h < 1 - eps ? gap / 2 : 0);

    const left = Math.round(rawLeft);
    const top = Math.round(rawTop);
    const right = Math.round(rawRight);
    const bottom = Math.round(rawBottom);

    return {
      x: left,
      y: top,
      w: Math.max(1, right - left),
      h: Math.max(1, bottom - top),
    };
  });
}

/**
 * Render the grid onto an offscreen HTML5 Canvas and return a Data URL + metadata.
 * Completely independent of html2canvas — immune to Tailwind v4 oklch() errors.
 */
export async function renderGridToDataUrl({
  photos,
  layoutId,
  aspectRatio,
  gap = 8,
  padding = 0,
  radius = 0,
  bgColor = "#000000",
  format = "image/png",
  quality = 0.95,
  scale = 1,
}) {
  if (!photos || photos.length === 0) {
    throw new Error("Add at least one photo to render a grid.");
  }

  const width = Math.round(aspectRatio.width * scale);
  const height = Math.round(aspectRatio.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("Canvas 2D context is not available in this browser.");
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const isTransparent = bgColor === "transparent";

  // Fill background (leave clear for transparent PNG; JPEG has no alpha channel)
  if (isTransparent && format === "image/png") {
    ctx.clearRect(0, 0, width, height);
  } else {
    ctx.fillStyle = isTransparent ? "#000000" : bgColor || "#000000";
    ctx.fillRect(0, 0, width, height);
  }

  // Scale visual gap/padding/radius proportionally to a 1080px reference short edge
  const refScale = Math.min(width, height) / 540;
  const scaledGap = gap * refScale;
  const scaledPadding = padding * refScale;
  const scaledRadius = radius * refScale;

  const normalizedCells = computeLayoutCells(layoutId, photos.length, aspectRatio.ratio);
  const pixelRects = computePixelRects(
    normalizedCells,
    width,
    height,
    scaledGap,
    scaledPadding
  );

  // Load all images in parallel safely
  const loadedImages = await Promise.all(
    photos.map((p) =>
      loadImage(p.url).catch(() => null)
    )
  );

  for (let i = 0; i < pixelRects.length; i++) {
    const rect = pixelRects[i];
    const photo = photos[i];
    const img = loadedImages[i];
    if (!photo) continue;

    ctx.save();
    drawRoundedRectPath(ctx, rect.x, rect.y, rect.w, rect.h, scaledRadius);
    ctx.clip();

    if (img) {
      drawImageCover(
        ctx,
        img,
        rect.x,
        rect.y,
        rect.w,
        rect.h,
        photo.focalX ?? 0.5,
        photo.focalY ?? 0.5
      );
    } else {
      ctx.fillStyle = "#27272a";
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    }

    ctx.restore();
  }

  const dataUrl =
    format === "image/jpeg"
      ? canvas.toDataURL("image/jpeg", quality)
      : canvas.toDataURL("image/png");

  return {
    dataUrl,
    width,
    height,
    ext: format === "image/jpeg" ? "jpg" : "png",
    isTransparent: isTransparent && format === "image/png",
  };
}
