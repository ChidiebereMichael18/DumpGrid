export const ASPECT_RATIOS = [
  {
    id: "9:16",
    label: "9:16",
    tag: "Story / Reels",
    width: 1080,
    height: 1920,
    ratio: 9 / 16,
  },
  {
    id: "4:5",
    label: "4:5",
    tag: "IG Portrait",
    width: 1080,
    height: 1350,
    ratio: 4 / 5,
  },
  {
    id: "1:1",
    label: "1:1",
    tag: "Square",
    width: 1080,
    height: 1080,
    ratio: 1,
  },
  {
    id: "3:4",
    label: "3:4",
    tag: "Portrait",
    width: 1200,
    height: 1600,
    ratio: 3 / 4,
  },
  {
    id: "2:3",
    label: "2:3",
    tag: "Tall Print",
    width: 1200,
    height: 1800,
    ratio: 2 / 3,
  },
  {
    id: "4:3",
    label: "4:3",
    tag: "Landscape",
    width: 1600,
    height: 1200,
    ratio: 4 / 3,
  },
  {
    id: "16:9",
    label: "16:9",
    tag: "Widescreen",
    width: 1920,
    height: 1080,
    ratio: 16 / 9,
  },
];

export const LAYOUT_TYPES = [
  { id: "auto", name: "Auto Grid", description: "Balanced rows & columns" },
  { id: "cols-2", name: "2 Columns", description: "Clean 2-across stack" },
  { id: "cols-3", name: "3 Columns", description: "Classic 3-across dump" },
  { id: "hero-top", name: "Hero Top", description: "Big feature photo on top" },
  { id: "hero-left", name: "Hero Side", description: "Tall feature on the left" },
  { id: "bento", name: "Bento", description: "Asymmetric editorial tiles" },
  { id: "masonry", name: "Staggered", description: "Offset masonry rhythm" },
  { id: "strips-v", name: "Vertical", description: "Side-by-side slices" },
  { id: "strips-h", name: "Film Rows", description: "Stacked widescreen bars" },
];

export const BG_SWATCHES = [
  { id: "none", label: "None (Transparent)", value: "transparent" },
  { id: "black", label: "Black", value: "#000000" },
  { id: "white", label: "White", value: "#ffffff" },
  { id: "charcoal", label: "Charcoal", value: "#141417" },
  { id: "cream", label: "Cream", value: "#f4efe6" },
  { id: "slate", label: "Slate", value: "#1e293b" },
];

/**
 * Partition `count` items into balanced rows inside a bounding box `{ x, y, w, h }`.
 * Every row sums to full width `w`, and all rows sum to full height `h` (zero empty gaps).
 */
function partitionRows(count, rowCount, box = { x: 0, y: 0, w: 1, h: 1 }) {
  if (count <= 0) return [];
  const rows = Math.max(1, Math.min(rowCount, count));
  const basePerRow = Math.floor(count / rows);
  const remainder = count % rows;

  // Put larger rows near the bottom (or balanced) for visual stability
  const countsPerRow = [];
  for (let r = 0; r < rows; r++) {
    const extra = r >= rows - remainder ? 1 : 0;
    countsPerRow.push(basePerRow + extra);
  }

  const cells = [];
  const rowH = box.h / rows;
  for (let r = 0; r < rows; r++) {
    const cols = countsPerRow[r];
    const colW = box.w / cols;
    for (let c = 0; c < cols; c++) {
      cells.push({
        x: box.x + c * colW,
        y: box.y + r * rowH,
        w: colW,
        h: rowH,
      });
    }
  }
  return cells;
}

/**
 * Choose an optimal row count for `count` items in a container with given `containerRatio` (w/h).
 */
function chooseRowCount(count, containerRatio = 1) {
  if (count <= 1) return 1;
  if (count === 2) return containerRatio >= 1 ? 1 : 2;
  if (count === 3) return containerRatio >= 1.15 ? 1 : containerRatio <= 0.72 ? 3 : 2;

  // Try candidate row counts and pick the one whose average cell aspect ratio is closest to 1
  let bestRows = 1;
  let bestScore = Infinity;
  for (let rows = 1; rows <= count; rows++) {
    const avgCols = count / rows;
    const cellRatio = containerRatio * (rows / avgCols);
    // Slight preference for visually balanced grids without tiny slivers
    const ratioPenalty = Math.abs(Math.log(Math.max(cellRatio, 0.05)));
    const unevenness = (count % rows === 0 ? 0 : 0.12);
    const score = ratioPenalty + unevenness;
    if (score < bestScore) {
      bestScore = score;
      bestRows = rows;
    }
  }
  return bestRows;
}

/**
 * Compute normalized layout cells `[{ x, y, w, h }]` in [0..1] space
 * for a given `layoutId`, photo `count`, and `aspectRatio` (w/h).
 */
export function computeLayoutCells(layoutId, count, aspectRatio = 1) {
  const n = Math.max(0, Math.min(count, 16));
  if (n === 0) return [];
  if (n === 1) return [{ x: 0, y: 0, w: 1, h: 1 }];

  switch (layoutId) {
    case "cols-2": {
      const rows = Math.ceil(n / 2);
      return partitionRows(n, rows);
    }

    case "cols-3": {
      const rows = Math.ceil(n / 3);
      return partitionRows(n, rows);
    }

    case "strips-v": {
      const w = 1 / n;
      return Array.from({ length: n }, (_, i) => ({
        x: i * w,
        y: 0,
        w,
        h: 1,
      }));
    }

    case "strips-h": {
      const h = 1 / n;
      return Array.from({ length: n }, (_, i) => ({
        x: 0,
        y: i * h,
        w: 1,
        h,
      }));
    }

    case "hero-top": {
      const heroH = n <= 3 ? 0.56 : n <= 5 ? 0.5 : n <= 9 ? 0.44 : 0.38;
      const rest = n - 1;
      const restBox = { x: 0, y: heroH, w: 1, h: 1 - heroH };
      const restRatio = aspectRatio / (1 - heroH);
      const restRows = rest <= 3 ? 1 : chooseRowCount(rest, restRatio);
      return [
        { x: 0, y: 0, w: 1, h: heroH },
        ...partitionRows(rest, restRows, restBox),
      ];
    }

    case "hero-left": {
      const heroW = n <= 3 ? 0.58 : n <= 6 ? 0.5 : 0.44;
      const rest = n - 1;
      const restBox = { x: heroW, y: 0, w: 1 - heroW, h: 1 };
      const restRatio = aspectRatio * (1 - heroW);
      const restRows = rest <= 3 ? rest : chooseRowCount(rest, restRatio);
      return [
        { x: 0, y: 0, w: heroW, h: 1 },
        ...partitionRows(rest, restRows, restBox),
      ];
    }

    case "bento": {
      return computeBento(n, aspectRatio);
    }

    case "masonry": {
      return computeMasonry(n, aspectRatio);
    }

    case "auto":
    default: {
      const rows = chooseRowCount(n, aspectRatio);
      return partitionRows(n, rows);
    }
  }
}

function computeBento(n, aspectRatio) {
  const isPortrait = aspectRatio < 0.9;

  if (n === 2) {
    return isPortrait
      ? [
          { x: 0, y: 0, w: 1, h: 0.62 },
          { x: 0, y: 0.62, w: 1, h: 0.38 },
        ]
      : [
          { x: 0, y: 0, w: 0.62, h: 1 },
          { x: 0.62, y: 0, w: 0.38, h: 1 },
        ];
  }

  if (n === 3) {
    return isPortrait
      ? [
          { x: 0, y: 0, w: 1, h: 0.56 },
          { x: 0, y: 0.56, w: 0.58, h: 0.44 },
          { x: 0.58, y: 0.56, w: 0.42, h: 0.44 },
        ]
      : [
          { x: 0, y: 0, w: 0.58, h: 1 },
          { x: 0.58, y: 0, w: 0.42, h: 0.56 },
          { x: 0.58, y: 0.56, w: 0.42, h: 0.44 },
        ];
  }

  if (n === 4) {
    // Signature asymmetric 2x2 bento
    return [
      { x: 0, y: 0, w: 0.58, h: 0.58 },
      { x: 0.58, y: 0, w: 0.42, h: 0.42 },
      { x: 0, y: 0.58, w: 0.42, h: 0.42 },
      { x: 0.42, y: 0.42, w: 0.58, h: 0.58 },
    ].map((_, idx) => {
      // Non-overlapping clean two-column staggered bento:
      const colLeft = [
        { x: 0, y: 0, w: 0.52, h: 0.6 },
        { x: 0, y: 0.6, w: 0.52, h: 0.4 },
      ];
      const colRight = [
        { x: 0.52, y: 0, w: 0.48, h: 0.4 },
        { x: 0.52, y: 0.4, w: 0.48, h: 0.6 },
      ];
      return [colLeft[0], colRight[0], colLeft[1], colRight[1]][idx];
    });
  }

  if (n === 5) {
    return isPortrait
      ? [
          { x: 0, y: 0, w: 0.62, h: 0.4 },
          { x: 0.62, y: 0, w: 0.38, h: 0.4 },
          { x: 0, y: 0.4, w: 0.38, h: 0.32 },
          { x: 0.38, y: 0.4, w: 0.62, h: 0.32 },
          { x: 0, y: 0.72, w: 1, h: 0.28 },
        ]
      : [
          { x: 0, y: 0, w: 0.56, h: 0.54 },
          { x: 0.56, y: 0, w: 0.44, h: 0.54 },
          { x: 0, y: 0.54, w: 1 / 3, h: 0.46 },
          { x: 1 / 3, y: 0.54, w: 1 / 3, h: 0.46 },
          { x: 2 / 3, y: 0.54, w: 1 / 3, h: 0.46 },
        ];
  }

  if (n === 6) {
    return [
      { x: 0, y: 0, w: 0.6, h: 0.54 },
      { x: 0.6, y: 0, w: 0.4, h: 0.27 },
      { x: 0.6, y: 0.27, w: 0.4, h: 0.27 },
      { x: 0, y: 0.54, w: 1 / 3, h: 0.46 },
      { x: 1 / 3, y: 0.54, w: 1 / 3, h: 0.46 },
      { x: 2 / 3, y: 0.54, w: 1 / 3, h: 0.46 },
    ];
  }

  // 7..16: Dynamic editorial bands alternating 2-item weighted rows & 3-item rows
  const bands = [];
  let remaining = n;
  let bandIndex = 0;

  while (remaining > 0) {
    if (remaining === 1) {
      bands.push([1]);
      remaining -= 1;
    } else if (remaining === 2) {
      bands.push(bandIndex % 2 === 0 ? [0.62, 0.38] : [0.38, 0.62]);
      remaining -= 2;
    } else if (remaining === 4) {
      bands.push(bandIndex % 2 === 0 ? [0.6, 0.4] : [0.4, 0.6]);
      remaining -= 2;
    } else if (bandIndex % 2 === 0) {
      bands.push(bandIndex % 4 === 0 ? [0.6, 0.4] : [0.4, 0.6]);
      remaining -= 2;
    } else {
      bands.push([1 / 3, 1 / 3, 1 / 3]);
      remaining -= 3;
    }
    bandIndex++;
  }

  // Give 2-tile hero bands slightly taller height than 3-tile bands
  const weights = bands.map((b) => (b.length <= 2 ? 1.2 : 0.92));
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  const cells = [];
  let y = 0;
  bands.forEach((rowWidths, rIdx) => {
    const h = weights[rIdx] / totalWeight;
    let x = 0;
    rowWidths.forEach((w) => {
      cells.push({ x, y, w, h });
      x += w;
    });
    y += h;
  });

  return cells;
}

function computeMasonry(n, aspectRatio) {
  const cols = n <= 3 ? 2 : aspectRatio >= 1.25 && n >= 6 ? 3 : n >= 7 ? 3 : 2;
  const colItems = Array.from({ length: cols }, () => []);

  // Round-robin distribute items into columns
  for (let i = 0; i < n; i++) {
    colItems[i % cols].push(i);
  }

  // Deterministic staggered height patterns per column so seams never line up
  const patterns = [
    [1.35, 0.85, 1.15, 0.9, 1.2, 0.8],
    [0.82, 1.32, 0.9, 1.25, 0.85, 1.15],
    [1.1, 0.88, 1.3, 0.82, 1.18, 0.92],
  ];

  const colW = 1 / cols;
  const ordered = new Array(n);

  for (let c = 0; c < cols; c++) {
    const indices = colItems[c];
    const pat = patterns[c % patterns.length];
    const weights = indices.map((_, k) => pat[k % pat.length]);
    const total = weights.reduce((a, b) => a + b, 0);

    let y = 0;
    indices.forEach((photoIndex, k) => {
      const h = weights[k] / total;
      ordered[photoIndex] = {
        x: c * colW,
        y,
        w: colW,
        h,
      };
      y += h;
    });
  }

  return ordered;
}
