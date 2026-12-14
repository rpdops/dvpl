/**
 * Point-cloud shaders.
 *
 * Cursor dispersion runs entirely on the GPU in screen space:
 *  1. each rest position is projected to clip space,
 *  2. its NDC is compared to the cursor's stroke: a polyline from the live
 *     (spring-smoothed) cursor back through its recent path (uniforms),
 *     measured as distance to each segment, so the stroke is one continuous
 *     capsule rather than a chain of separate rings,
 *  3. points part away from the stroke and are dragged a little along it,
 *     like a hand drawn through water, and the push is added back in clip
 *     space.
 * The path is anchored in world space on the CPU (engine.ts), so when the
 * camera flies on scroll the wake travels with the building instead of
 * staying on the glass. Strengths only ever fade (no elastic overshoot), so
 * points glide back without ringing. Rest positions are never modified.
 */

export const TRAIL = 16;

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
  uniform vec4 uTrail[TRAIL]; // [0] live cursor, then its path, newest first: xy = NDC, z = strength, w = radius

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

    // ── screen-space dispersion: distance to the cursor's stroke ──
    // Strongest segment wins (max, not sum), so joints between segments do
    // not double up into beads.
    vec2 p = vec2(ndc.x * uAspect, ndc.y);
    float best = 0.0;
    vec2 away = vec2(0.0);
    vec2 along = vec2(0.0);
    for (int i = 0; i < TRAIL - 1; i++) {
      vec4 A = uTrail[i];
      vec4 B = uTrail[i + 1];
      if (A.z + B.z < 0.001) continue;
      vec2 a = vec2(A.x * uAspect, A.y);
      vec2 b = vec2(B.x * uAspect, B.y);
      vec2 ab = b - a;
      float l2 = dot(ab, ab);
      float h = l2 > 1e-8 ? clamp(dot(p - a, ab) / l2, 0.0, 1.0) : 0.0;
      vec2 q = p - (a + ab * h);
      float d = length(q);
      float r = mix(A.w, B.w, h);
      float st = mix(A.z, B.z, h);
      float f = 1.0 - smoothstep(0.0, r, d);
      float w = st * f * f;
      if (w > best) {
        best = w;
        away = d > 1e-5 ? q / d : vec2(cos(seed * 40.0), sin(seed * 40.0));
        // newer end is a: the stroke moves from b towards a
        along = l2 > 1e-8 ? -ab / sqrt(l2) : vec2(0.0);
      }
    }
    float energy = best;
    // part away from the stroke, drift with it, and a little per-particle
    // spread so the field breaks up like spray rather than sliding as a sheet
    vec2 disp = (away * (0.75 + 0.5 * seed) + along * 0.45) * best;
    float a = seed * 6.2831853 * 7.0;
    disp += vec2(cos(a), sin(a)) * best * 0.18;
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
