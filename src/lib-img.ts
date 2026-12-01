// Responsive-image helpers shared by Pic.astro and the hero preload in index.astro.
//
// Phones with 3x screens would otherwise download artwork at 3x the CSS size, which is
// ~2.25x the bytes of 2x for no visible gain on a phone. Screens at 2.5x and above get the
// same `sizes` scaled by 2/3, so the browser picks the 2x candidate.
export const HI_DPR = '(-webkit-min-device-pixel-ratio: 2.5), (min-resolution: 2.5dppx)';
export const LO_DPR = '(-webkit-max-device-pixel-ratio: 2.49), (max-resolution: 2.49dppx)';

// split on commas that are not inside parentheses: "min(76vw, 400px)" stays whole
const entries = (sizes: string) => {
  const out: string[] = [];
  let depth = 0, cur = '';
  for (const ch of sizes) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
};

// "(min-width: 640px) 100vw, 135vw" → "(min-width: 640px) calc(100vw * 0.667), calc(135vw * 0.667)"
export const capSizes = (sizes: string) =>
  entries(sizes)
    .map((e) => {
      const m = /^(\([^)]*\))\s+(.+)$/.exec(e);
      return m ? `${m[1]} calc(${m[2]} * 0.667)` : `calc(${e} * 0.667)`;
    })
    .join(', ');

// "min(41vw, 215px)" → "calc(min(41vw, 215px) * 1.5)": ask the browser for an image ~1.5x larger than
// it is drawn, so it downscales a sharp source instead of showing a pre-shrunk, softer one.
export const scaleSizes = (sizes: string, k: number) =>
  entries(sizes)
    .map((e) => {
      const m = /^(\([^)]*\))\s+(.+)$/.exec(e);
      return m ? `${m[1]} calc(${m[2]} * ${k})` : `calc(${e} * ${k})`;
    })
    .join(', ');
