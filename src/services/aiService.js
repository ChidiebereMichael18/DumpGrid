/**
 * Image enhancement via Gemini (server route) with optional local fallback.
 */

const MAX_EDGE = 2048;
const MAX_BYTES = 4 * 1024 * 1024;

async function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load image."));
    img.src = src;
  });
}

/** Resize large uploads so Gemini stays within limits. */
export async function prepareImageForApi(imageSrc) {
  const img = await loadImage(imageSrc);
  let { width, height } = img;
  const longest = Math.max(width, height);

  if (longest > MAX_EDGE) {
    const scale = MAX_EDGE / longest;
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, width, height);

  let mimeType = "image/jpeg";
  let quality = 0.92;
  let dataUrl = canvas.toDataURL(mimeType, quality);

  while (dataUrl.length > MAX_BYTES * 1.37 && quality > 0.5) {
    quality -= 0.08;
    dataUrl = canvas.toDataURL(mimeType, quality);
  }

  const base64 = dataUrl.split(",")[1];
  return { base64, mimeType, dataUrl };
}

export const aiService = {
  /**
   * Real AI enhancement via Gemini image model (Next.js API route).
   */
  geminiEnhance: async (imageSrc, { prompt, apiKey, model, onStatus } = {}) => {
    onStatus?.("Preparing image…");
    const { base64, mimeType } = await prepareImageForApi(imageSrc);

    onStatus?.("Enhancing…");
    const res = await fetch("/api/enhance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        imageBase64: base64,
        mimeType,
        prompt,
        apiKey: apiKey || undefined,
        model,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Enhancement failed.");
    }

    onStatus?.("Done");
    return data.dataUrl;
  },

  /** Offline quick tune — not AI; honest fallback. */
  quickEnhance: async (imageSrc) => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);

        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imgData.data;

        let min = 255,
          max = 0;
        for (let i = 0; i < data.length; i += 4) {
          const v = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
          if (v < min) min = v;
          if (v > max) max = v;
        }

        const range = Math.max(max - min, 1);
        for (let i = 0; i < data.length; i += 4) {
          let r = ((data[i] - min) / range) * 255;
          let g = ((data[i + 1] - min) / range) * 255;
          let b = ((data[i + 2] - min) / range) * 255;
          const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          if (lum < 100) {
            const factor = 1.25 - lum / 400;
            r *= factor;
            g *= factor;
            b *= factor;
          }
          data[i] = Math.min(255, Math.max(0, r));
          data[i + 1] = Math.min(255, Math.max(0, g));
          data[i + 2] = Math.min(255, Math.max(0, b));
        }

        ctx.putImageData(imgData, 0, 0);
        resolve(canvas.toDataURL("image/png"));
      };
      img.onerror = () => reject(new Error("Could not process image."));
      img.src = imageSrc;
    });
  },
};

export const API_KEY_STORAGE = "dumpgrid_gemini_key";

export function getStoredApiKey() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(API_KEY_STORAGE) || "";
}

export function setStoredApiKey(key) {
  if (typeof window === "undefined") return;
  if (key) localStorage.setItem(API_KEY_STORAGE, key);
  else localStorage.removeItem(API_KEY_STORAGE);
}
