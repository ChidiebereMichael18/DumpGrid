/**
 * Cross-platform image save & share utilities with first-class iOS / iPhone support.
 */

export function isIOSDevice() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const isClassicIOS = /iPad|iPhone|iPod/.test(ua);
  const isIPadOS =
    navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  return isClassicIOS || isIPadOS;
}

/**
 * Convert a base64 Data URL to a Blob synchronously (no fetch/await needed,
 * preserving iOS Safari user-gesture activation for navigator.share).
 */
export function dataUrlToBlob(dataUrl) {
  const parts = dataUrl.split(",");
  const mimeMatch = parts[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : "image/png";
  const binary = atob(parts[1]);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export function createShareableFile(dataUrl, filename) {
  try {
    const blob = dataUrlToBlob(dataUrl);
    if (typeof File === "undefined") return { blob, file: null };
    const file = new File([blob], filename, { type: blob.type });
    return { blob, file };
  } catch {
    return { blob: null, file: null };
  }
}

export function canNativeShareFile(file) {
  if (!file || typeof navigator === "undefined") return false;
  if (typeof navigator.share !== "function") return false;
  if (typeof navigator.canShare === "function") {
    try {
      return navigator.canShare({ files: [file] });
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * Reliable Blob-based file download (handles large 2x PNGs better than data: URLs).
 */
export function downloadBlobUrl(blob, dataUrl, filename) {
  const link = document.createElement("a");
  let objectUrl = null;

  if (blob) {
    objectUrl = URL.createObjectURL(blob);
    link.href = objectUrl;
  } else {
    link.href = dataUrl;
  }

  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  if (objectUrl) {
    setTimeout(() => {
      try {
        URL.revokeObjectURL(objectUrl);
      } catch {
        // ignore
      }
    }, 10000);
  }
}
