/** Prompts tuned for Gemini image editing (photo enhancement, not restyling). */
export const ENHANCE_STYLES = [
  {
    id: "brighter",
    name: "Brighter & Clean",
    description: "Fix exposure, lift shadows, and boost clarity for a bright, polished look",
    prompt:
      "Enhance this photo to look clean and bright: balanced whites, crisp details, natural skin tones, subtle clarity boost. iPhone-style polished look. Keep composition and subjects identical.",
  },
  {
    id: "lowlight",
    name: "Low Light Fix",
    description: "Reduce noise, recover shadow details, and balance night-time exposure",
    prompt:
      "Enhance this low-light or night photo: reduce noise, recover detail in shadows, balance exposure, keep natural colors. Do not change composition or add elements.",
  },
];

export const GEMINI_MODEL =
  process.env.NEXT_PUBLIC_GEMINI_IMAGE_MODEL || "gemini-2.5-flash-image";
