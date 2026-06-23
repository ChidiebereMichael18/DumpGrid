export function getHistory() {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem("dumpgrid_history") || "[]");
  } catch (e) {
    console.error("Failed to read history", e);
    return [];
  }
}

export function saveHistory(history) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem("dumpgrid_history", JSON.stringify(history));
  } catch (e) {
    console.error("Failed to write history", e);
  }
}

export async function addToHistory(imageBase64, type, label) {
  if (typeof window === "undefined") return null;

  try {
    const res = await fetch("/api/share", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageBase64 }),
    });
    if (!res.ok) throw new Error("Failed to save to server");
    const data = await res.json();

    const history = getHistory();
    const newItem = {
      id: Math.random().toString(36).substring(2, 11),
      type, // 'enhance' or 'collage'
      label, // e.g. 'Brighter & Clean'
      url: data.url, // e.g. '/shared/xxxx.png'
      timestamp: Date.now(),
    };

    // Keep up to 30 items
    const updated = [newItem, ...history].slice(0, 30);
    saveHistory(updated);

    // Dispatch custom event to refresh UI components
    window.dispatchEvent(new Event("dumpgrid_history_updated"));

    return newItem;
  } catch (err) {
    console.error("Failed to add to history:", err);
    return null;
  }
}

export function deleteFromHistory(id) {
  if (typeof window === "undefined") return [];
  const history = getHistory();
  const updated = history.filter((item) => item.id !== id);
  saveHistory(updated);
  window.dispatchEvent(new Event("dumpgrid_history_updated"));
  return updated;
}
