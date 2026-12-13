/**
 * Performance tiers. Detection is a first guess; engine.ts then measures
 * real frame times and steps quality down if needed (never back up, to
 * avoid oscillation).
 *
 * Override for testing: ?tier=high|standard|mobile|low
 */

export type Tier = "high" | "standard" | "mobile" | "low";

export interface TierConfig {
  tier: Tier;
  /** sampler density (see docs: ~62k / ~45k / ~34k points before drawRange) */
  density: number;
  /** fraction of the shuffled cloud actually drawn */
  drawFraction: number;
  /** device pixel ratio cap */
  dpr: number;
  /** pointer dispersion enabled */
  interactive: boolean;
}

export const TIERS: Record<Tier, Omit<TierConfig, "tier">> = {
  high: { density: 0.42, drawFraction: 1, dpr: 1.75, interactive: true },
  standard: { density: 0.3, drawFraction: 0.85, dpr: 1.5, interactive: true },
  mobile: { density: 0.18, drawFraction: 0.55, dpr: 1.5, interactive: true },
  low: { density: 0.18, drawFraction: 0.35, dpr: 1, interactive: false },
};

export function detectTier(): TierConfig {
  if (typeof window === "undefined") return { tier: "standard", ...TIERS.standard };

  const forced = new URLSearchParams(window.location.search).get("tier") as Tier | null;
  if (forced && forced in TIERS) return { tier: forced, ...TIERS[forced] };

  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency ?? 4;
  const mem = nav.deviceMemory ?? 8;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const narrow = window.innerWidth < 820;

  let tier: Tier;
  if (coarse || narrow) tier = cores <= 4 || mem <= 2 ? "low" : "mobile";
  else if (cores >= 8 && mem >= 8 && window.innerWidth >= 1200) tier = "high";
  else if (cores <= 2 || mem <= 2) tier = "low";
  else tier = "standard";

  return { tier, ...TIERS[tier] };
}

/** Software rasterisers make the hologram a slideshow: drop to low. */
export function isSoftwareRenderer(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "";
    return /swiftshader|llvmpipe|software|basic render/i.test(name);
  } catch {
    return false;
  }
}
