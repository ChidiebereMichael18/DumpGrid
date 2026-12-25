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
 * Determine whether a hex color is light (for automatic stamp text contrast).
 */
export function isLightColor(color) {
  if (!color || color === "transparent") return false;
  let hex = color.trim().replace("#", "");
  if (hex.length === 3) {
    hex = hex
      .split("")
      .map((c) => c + c)
      .join("");
  }
  if (hex.length !== 6) return false;
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.62;
}

/**
 * Shared stamp band geometry used by both GridCanvas and renderGridToDataUrl
 * so preview and exported image match pixel-for-pixel.
 */
export function getStampBandHeight(canvasW, canvasH, stamp) {
  if (!stamp?.enabled || !stamp?.text?.trim()) return 0;
  const refScale = Math.min(canvasW, canvasH) / 540;
  return Math.round(34 * refScale);
}

/**
 * Draw an image into a target cell using mathematical object-cover cropping
 * honoring focal point (focalX, focalY in 0..1) and zoom (>= 1).
 * Matches CSS object-fit:cover + object-position + transform:scale(zoom) with transform-origin.
 */
function drawImageCover(
  ctx,
  img,
  x,
  y,
  w,
  h,
  focalX = 0.5,
  focalY = 0.5,
  zoom = 1
) {
  const natW = img.naturalWidth || img.width;
  const natH = img.naturalHeight || img.height;
  if (!natW || !natH || w <= 0 || h <= 0) return;

  const safeZoom = Math.max(1, Math.min(3, zoom || 1));
  const fx = Math.max(0, Math.min(1, focalX));
  const fy = Math.max(0, Math.min(1, focalY));

  const imgRatio = natW / natH;
  const cellRatio = w / h;

  let baseW = natW;
  let baseH = natH;

  if (imgRatio > cellRatio) {
    baseH = natH;
    baseW = natH * cellRatio;
  } else {
    baseW = natW;
    baseH = natW / cellRatio;
  }

  const sw = baseW / safeZoom;
  const sh = baseH / safeZoom;
  const sx = (natW - sw) * fx;
  const sy = (natH - sh) * fy;

  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

/**
 * Convert normalized [0..1] cell rectangles into pixel rectangles,
 * respecting outer `padding`, optional `bottomReserve` (for stamp), and interior `gap`.
 */
export function computePixelRects(
  cells,
  canvasW,
  canvasH,
  gap = 0,
  padding = 0,
  bottomReserve = 0
) {
  const innerX = padding;
  const innerY = padding;
  const innerW = Math.max(1, canvasW - padding * 2);
  const innerH = Math.max(1, canvasH - padding * 2 - bottomReserve);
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
  stamp = null,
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

  // Scale visual gap/padding/radius proportionally to a 540px reference short edge
  const refScale = Math.min(width, height) / 540;
  const scaledGap = gap * refScale;
  const scaledPadding = padding * refScale;
  const scaledRadius = radius * refScale;
  const stampBandH = getStampBandHeight(width, height, stamp);

  const gridAreaRatio =
    (width - scaledPadding * 2) /
    Math.max(1, height - scaledPadding * 2 - stampBandH);

  const normalizedCells = computeLayoutCells(
    layoutId,
    photos.length,
    stampBandH > 0 ? gridAreaRatio : aspectRatio.ratio
  );
  const pixelRects = computePixelRects(
    normalizedCells,
    width,
    height,
    scaledGap,
    scaledPadding,
    stampBandH
  );

  // Load all images in parallel safely
  const loadedImages = await Promise.all(
    photos.map((p) => loadImage(p.url).catch(() => null))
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
        photo.focalY ?? 0.5,
        photo.zoom ?? 1
      );
    } else {
      ctx.fillStyle = "#27272a";
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    }

    ctx.restore();
  }

  // Draw optional 1-line Dump Stamp at the bottom
  if (stampBandH > 0 && stamp?.text?.trim()) {
    const label = stamp.text.trim();
    const isMono = stamp.style === "mono";
    const fontSize = Math.round((isMono ? 12.5 : 13) * refScale);
    const fontFamily = isMono
      ? "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
      : "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif";
    const fontWeight = isMono ? "600" : "700";

    ctx.save();
    ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    ctx.textBaseline = "middle";
    if ("letterSpacing" in ctx) {
      ctx.letterSpacing = `${Math.round((isMono ? 2.2 : 2.6) * refScale)}px`;
    }

    const sideInset = Math.max(scaledPadding, Math.round(14 * refScale));
    const centerY = height - scaledPadding - stampBandH / 2 + Math.round(1 * refScale);
    const align = stamp.align || "center";

    let textX = width / 2;
    if (align === "left") {
      ctx.textAlign = "left";
      textX = sideInset;
    } else if (align === "right") {
      ctx.textAlign = "right";
      textX = width - sideInset;
    } else {
      ctx.textAlign = "center";
      textX = width / 2;
    }

    // On transparent PNG, add a clean dark backdrop pill behind the text so it stays readable
    if (isTransparent && format === "image/png") {
      const measured = ctx.measureText(label);
      const padX = Math.round(12 * refScale);
      const pillH = Math.round(22 * refScale);
      const pillW = measured.width + padX * 2;
      let pillX = textX - pillW / 2;
      if (align === "left") pillX = textX - padX;
      if (align === "right") pillX = textX - pillW + padX;
      ctx.fillStyle = "rgba(12, 12, 14, 0.78)";
      drawRoundedRectPath(ctx, pillX, centerY - pillH / 2, pillW, pillH, pillH / 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
    } else {
      const lightBg = isLightColor(bgColor);
      ctx.fillStyle = lightBg ? "rgba(15, 15, 18, 0.84)" : "rgba(255, 255, 255, 0.86)";
    }

    ctx.fillText(label, textX, centerY);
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
