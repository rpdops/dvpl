/**
 * Point-cloud shaders.
 *
 * Cursor dispersion runs entirely on the GPU in screen space:
 *  1. each rest position is projected to clip space,
 *  2. its NDC is compared to a short trail of pointer samples (uniforms),
 *  3. a radial push with smooth falloff is added back in clip space.
 * Rest positions are never modified, so the building cannot lose its form.
 * The trail strengths follow a damped-cosine envelope computed on the CPU
 * (engine.ts), which is what gives the elastic return.
 */

export const TRAIL = 10;

export const vertexShader = /* glsl */ `
  #define TRAIL ${TRAIL}
  uniform float uTime;
  uniform float uReveal;
  uniform float uSize;
  uniform float uMaxPx;
  uniform float uScale;
  uniform float uDpr;
  uniform float uAspect;
  uniform float uPush;
  uniform float uFadeNear;
  uniform float uFadeFar;
  uniform float uMotion;
  uniform vec4 uTrail[TRAIL]; // xy = pointer NDC, z = strength, w = radius

  attribute vec4 aData; // seed, intensity, kind, height01

  varying float vI;
  varying float vKind;
  varying float vAlpha;

  void main() {
    float seed = aData.x;
    float intensity = aData.y;
    float kind = aData.z;

    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vec4 clip = projectionMatrix * mv;
    vec2 ndc = clip.xy / clip.w;

    // ── screen-space dispersion ──────────────────────────────
    vec2 disp = vec2(0.0);
    float energy = 0.0;
    for (int i = 0; i < TRAIL; i++) {
      vec4 t = uTrail[i];
      vec2 d = ndc - t.xy;
      d.x *= uAspect;
      float dist = length(d);
      float f = 1.0 - smoothstep(0.0, t.w, dist);
      f *= f;
      float s = t.z * f * (0.55 + 0.9 * seed);
      disp += (d / max(dist, 1e-4)) * s;
      energy += abs(s);
    }
    // per-particle scatter so the field breaks up rather than sliding as a sheet
    float a = seed * 6.2831853 * 7.0;
    disp += vec2(cos(a), sin(a)) * energy * 0.45;
    disp.x /= uAspect;
    clip.xy += disp * uPush * clip.w;

    gl_Position = clip;

    // ── point size: constant world size, clamped in pixels ───
    float px = uSize * uScale / max(-mv.z, 1.0);
    gl_PointSize = clamp(px, 1.0, uMaxPx) * uDpr * (0.75 + intensity * 0.5);

    // ── intensity ────────────────────────────────────────────
    float xn = clamp((position.x + 260.0) / 520.0, 0.0, 1.0);
    // reveal: a scan front sweeps across the site once on load
    float reveal = smoothstep(0.0, 0.06, uReveal * 1.25 - xn - seed * 0.12);
    // slow survey scan band (very subtle)
    float band = fract(uTime * 0.055) * 1.6 - 0.3;
    float scan = exp(-pow((xn - band) * 16.0, 2.0)) * 0.35 * uMotion;
    float twinkle = 1.0 - 0.12 * uMotion * (0.5 + 0.5 * sin(uTime * 1.3 + seed * 60.0));

    float depthFade = mix(1.0, 0.12, smoothstep(uFadeNear, uFadeFar, -mv.z));

    vI = clamp(intensity * twinkle + scan + energy * 1.4, 0.0, 1.6);
    vKind = kind;
    vAlpha = reveal * depthFade;
  }
`;

export const fragmentShader = /* glsl */ `
  precision mediump float;
  uniform vec3 uDeep;
  uniform vec3 uIce;
  uniform float uGain;

  varying float vI;
  varying float vKind;
  varying float vAlpha;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c);
    if (r > 0.5) discard;
    float soft = smoothstep(0.5, 0.05, r);

    vec3 col = mix(uDeep, uIce, clamp(vI, 0.0, 1.0));
    // site, trees and dust sit back in the hierarchy
    float k = vKind;
    float dim = k > 3.5 ? (k > 5.5 ? 0.55 : 0.7) : 1.0;
    float a = soft * vAlpha * uGain * dim * (0.35 + 0.65 * min(vI, 1.0));
    gl_FragColor = vec4(col * a, a);
  }
`;
