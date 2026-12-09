/**
 * Prism Hero WebGL2 shader supporting five art-directed dark modes:
 *   uMode == 0: Portrait — stationary Miguel portrait (/cv/MAF.jpg), supports `sage` [A1] or `sage-prism` [B1]
 *   uMode == 1: Portrait Eclipse — stationary obsidian silhouette cutout with outward ASCII corona
 *   uMode == 2: Optical Prism [A2] — real glass triangular prism, white beam in left -> prism spectrum out right
 *   uMode == 3: Singularity [B2] — gravitational lensing of spacetime coordinate geodesics + Einstein-ring
 *               chromatic caustic & ASCII condensation around a silent matte-black event horizon
 *   uMode == 4: Bio / Synthetic [B3] — continuous analog organic morphogenesis seamlessly quantizing into
 *               discrete synthetic lattice & shimmering prism ASCII across a living phase frontier
 */

export const TRAIL_LEN = 24

export const vertex = /* glsl */ `#version 300 es
in vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`

export const fragment = /* glsl */ `#version 300 es
precision highp float;
precision highp int;

uniform vec2 uRes;          // section dimensions, CSS px
uniform float uDpr;
uniform float uTime;        // animation clock, s
uniform int uMode;          // 0=portrait, 1=eclipse, 2=optical, 3=singularity, 4=confluence
uniform float uCell;        // glyph cell height, CSS px
uniform vec2 uOrigin;       // lattice left x, top y (CSS px)
uniform float uAscii;       // ASCII intensity multiplier
uniform float uGlow;        // prismatic bloom intensity
uniform float uBacklight;   // atmospheric backlight intensity
uniform float uClarity;     // portrait facial visibility (mode 0)
uniform float uEcho;        // eclipse contour echo strength (mode 1)
uniform float uBeamAngle;   // incident beam angle offset (mode 2)
uniform float uDispersion;  // spectral fan spread (mode 2)
uniform vec3 uSingularity;  // centre x/y and horizon radius in CSS pixels, fitted above mobile copy
uniform float uFrontier;    // bio/synthetic phase boundary horizontal position (mode 4)
uniform float uGrain;       // localized multi-scale film grain strength
uniform float uGrid;        // faint lattice micro-dot opacity
uniform float uWake;        // pointer wake strength
uniform int uPalette;       // 0=prism, 1=sage, 2=ghost, 3=sage-prism (green/teal bg + prism glow/trail)
uniform int uEdge;          // 0=clean, 1=dither to paper, 2=soft fade
uniform vec2 uPointer;      // smoothed pointer normalized [-1, 1]
uniform vec4 uTrail[${TRAIL_LEN}]; // x, y (CSS px), age 0..1, strength
uniform vec4 uSubjectRect;  // x0, y0, width, height of portrait box (CSS px)
uniform sampler2D uMask;    // R: silhouette, G: portrait luminance, B: left rim, A: wide halo
uniform sampler2D uAtlas;   // 16-glyph horizontal monospace strip
uniform float uReduced;     // 1.0 when reduced motion is active

out vec4 outColor;

// --- Hash & Noise ---

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.03 + vec2(13.7, 7.3);
    a *= 0.5;
  }
  return v;
}

float bayer4(vec2 p) {
  ivec2 q = ivec2(mod(floor(p), 4.0));
  int idx = q.y * 4 + q.x;
  const float M[16] = float[16](
     0.0,  8.0,  2.0, 10.0,
    12.0,  4.0, 14.0,  6.0,
     3.0, 11.0,  1.0,  9.0,
    15.0,  7.0, 13.0,  5.0
  );
  return (M[idx] + 0.5) / 16.0;
}

// --- Palettes ---

vec3 prismColour(float phase, float warmth) {
  float t = fract(phase);
  if (uPalette == 1) {
    // Pure Brand Sage Prism
    vec3 c0 = vec3(0.20, 0.62, 0.48);
    vec3 c1 = vec3(0.49, 0.90, 0.72);
    vec3 c2 = vec3(0.95, 0.89, 0.68);
    vec3 c3 = vec3(0.58, 0.82, 0.92);
    vec3 c4 = vec3(0.75, 0.68, 0.96);
    vec3 col;
    if (t < 0.25) col = mix(c0, c1, t * 4.0);
    else if (t < 0.50) col = mix(c1, c2, (t - 0.25) * 4.0);
    else if (t < 0.75) col = mix(c2, c3, (t - 0.50) * 4.0);
    else col = mix(c3, c4, (t - 0.75) * 4.0);
    return mix(col, vec3(0.92, 0.99, 0.95), warmth * 0.3);
  }
  if (uPalette == 2) {
    // Cyber Nocturne
    vec3 c0 = vec3(0.32, 0.92, 0.78);
    vec3 c1 = vec3(0.55, 0.68, 1.00);
    vec3 c2 = vec3(0.78, 0.48, 1.00);
    vec3 c3 = vec3(1.00, 0.74, 0.45);
    vec3 col;
    if (t < 0.33) col = mix(c0, c1, t * 3.0);
    else if (t < 0.66) col = mix(c1, c2, (t - 0.33) * 3.0);
    else col = mix(c2, c3, (t - 0.66) * 3.0);
    return mix(col, vec3(0.94, 0.98, 1.0), warmth * 0.32);
  }
  // uPalette == 0 (prism) AND uPalette == 3 (sage-prism: green/teal bg + vivid prism colours!)
  vec3 c0 = vec3(1.00, 0.86, 0.30); // luminous gold
  vec3 c1 = vec3(1.00, 0.42, 0.56); // coral-rose
  vec3 c2 = vec3(0.76, 0.34, 1.00); // orchid violet
  vec3 c3 = vec3(0.28, 0.78, 1.00); // electric cyan
  vec3 c4 = vec3(0.54, 0.96, 0.48); // sage-mint
  vec3 col;
  if (t < 0.20) col = mix(c0, c1, t * 5.0);
  else if (t < 0.40) col = mix(c1, c2, (t - 0.20) * 5.0);
  else if (t < 0.60) col = mix(c2, c3, (t - 0.40) * 5.0);
  else if (t < 0.80) col = mix(c3, c4, (t - 0.60) * 5.0);
  else col = mix(c4, c0, (t - 0.80) * 5.0);
  return mix(col, vec3(1.0, 0.96, 0.82), warmth * 0.22);
}

vec3 opticalSpectrum(float u) {
  float x = clamp(u, 0.0, 1.0);
  if (uPalette == 1) {
    vec3 s0 = vec3(0.98, 0.90, 0.66);
    vec3 s1 = vec3(0.55, 0.94, 0.74);
    vec3 s2 = vec3(0.26, 0.76, 0.60);
    vec3 s3 = vec3(0.52, 0.82, 0.96);
    vec3 s4 = vec3(0.76, 0.62, 0.98);
    if (x < 0.25) return mix(s0, s1, x * 4.0);
    if (x < 0.50) return mix(s1, s2, (x - 0.25) * 4.0);
    if (x < 0.75) return mix(s2, s3, (x - 0.50) * 4.0);
    return mix(s3, s4, (x - 0.75) * 4.0);
  }
  vec3 s0 = vec3(1.00, 0.42, 0.54); // coral-rose
  vec3 s1 = vec3(1.00, 0.86, 0.30); // gold
  vec3 s2 = vec3(0.50, 0.96, 0.56); // sage-mint
  vec3 s3 = vec3(0.26, 0.78, 1.00); // electric cyan
  vec3 s4 = vec3(0.76, 0.34, 1.00); // orchid violet
  if (x < 0.25) return mix(s0, s1, x * 4.0);
  if (x < 0.50) return mix(s1, s2, (x - 0.25) * 4.0);
  if (x < 0.75) return mix(s2, s3, (x - 0.50) * 4.0);
  return mix(s3, s4, (x - 0.75) * 4.0);
}

// --- Portrait Mask Sampling (modes 0 & 1, completely stationary) ---

vec4 samplePortraitAtUv(vec2 uv) {
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);
  float edgeX = smoothstep(0.0, 0.05, uv.x) * smoothstep(1.0, 0.95, uv.x);
  float edgeY = smoothstep(0.0, 0.04, uv.y);
  return texture(uMask, vec2(uv.x, 1.0 - uv.y)) * edgeX * edgeY;
}

vec4 samplePortrait(vec2 px) {
  vec2 uv = (px - uSubjectRect.xy) / max(uSubjectRect.zw, vec2(1.0));
  return samplePortraitAtUv(uv);
}

vec2 evalEclipseCorona(vec2 px, float t) {
  vec2 uv = (px - uSubjectRect.xy) / max(uSubjectRect.zw, vec2(1.0));
  vec4 base = samplePortraitAtUv(uv);
  float sil = base.r;
  float halo = base.a;

  float outside = 1.0 - smoothstep(0.18, 0.88, sil);
  float corona = pow(clamp(halo * outside * 2.1, 0.0, 1.0), 1.15);

  vec2 center = vec2(0.50, 0.44);
  float p1 = uReduced > 0.5 ? 0.35 : fract(t * 0.18);
  float p2 = uReduced > 0.5 ? 0.72 : fract(t * 0.18 + 0.5);

  float scale1 = 1.0 + p1 * 0.24;
  float scale2 = 1.0 + p2 * 0.24;
  float s1 = samplePortraitAtUv((uv - center) / scale1 + center).r;
  float s2 = samplePortraitAtUv((uv - center) / scale2 + center).r;

  float ring1 = exp(-pow((s1 - 0.5) / 0.14, 2.0)) * (1.0 - p1) * smoothstep(0.0, 0.15, p1);
  float ring2 = exp(-pow((s2 - 0.5) / 0.14, 2.0)) * (1.0 - p2) * smoothstep(0.0, 0.15, p2);
  float echoes = (ring1 + ring2) * outside * uEcho;

  return vec2(corona, echoes);
}

// --- Real Optical Glass Prism (uMode == 2) ---

float sdEquilateralTriangle(vec2 p, float r) {
  const float k = 1.7320508;
  p.x = abs(p.x) - r;
  p.y = p.y + r / k;
  if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0;
  p.x -= clamp(p.x, -2.0 * r, 0.0);
  return -length(p) * sign(p.y);
}

struct OpticalSample {
  float triDist;
  float beamIn;
  float internalGlow;
  float beamOut;
  float specU;
  float hitGlint;
  float alongOut;
};

OpticalSample evalOpticalPrism(vec2 px, float t) {
  OpticalSample o;
  vec2 center = vec2(
    uRes.x >= 1024.0 ? uRes.x * 0.515 : uRes.x * 0.54,
    uRes.y * 0.53
  );
  float scale = uRes.x >= 1024.0
    ? clamp(min(uRes.y * 0.34, uRes.x * 0.175), 145.0, 240.0)
    : clamp(min(uRes.y * 0.24, uRes.x * 0.34), 105.0, 170.0);

  vec2 p = vec2((px.x - center.x) / scale, (center.y - px.y) / scale);
  float R = 0.82;
  o.triDist = sdEquilateralTriangle(p, R) - 0.018;

  float steer = uReduced > 0.5 ? 0.0 : uPointer.y * 0.12;
  float breathAng = uReduced > 0.5 ? 0.0 : sin(t * 0.35) * 0.022;
  float inAngle = uBeamAngle + steer + breathAng;
  vec2 inDir = normalize(vec2(cos(inAngle), sin(inAngle)));

  vec2 entryPt = vec2(-0.37, 0.06);
  vec2 relIn = p - entryPt;
  float alongIn = dot(relIn, inDir);
  float perpIn = abs(relIn.x * (-inDir.y) + relIn.y * inDir.x);

  float preMask = smoothstep(0.05, -0.02, alongIn) * smoothstep(-0.02, 0.03, o.triDist);
  float beamCore = exp(-pow(perpIn / 0.018, 2.0));
  float beamSheath = exp(-pow(perpIn / 0.072, 2.0)) * 0.52;
  float beamMist = exp(-pow(perpIn / 0.22, 2.0)) * 0.20;
  float leftCopyCalm = uRes.x >= 1024.0 ? mix(0.36, 1.0, smoothstep(0.28, 0.42, px.x / max(uRes.x, 1.0))) : 0.45;
  float leftAtten = smoothstep(-4.8, -0.4, alongIn) * leftCopyCalm;
  o.beamIn = (beamCore * 1.2 + beamSheath + beamMist) * preMask * leftAtten;

  o.hitGlint = exp(-dot(relIn, relIn) / 0.007) * 1.15 + exp(-dot(relIn, relIn) / 0.042) * 0.35;

  vec2 exitCenter = vec2(0.37, 0.02 - steer * 0.35);
  vec2 midDir = normalize(exitCenter - entryPt);
  vec2 relMid = p - entryPt;
  float alongMid = dot(relMid, midDir);
  float segLen = length(exitCenter - entryPt);
  float fracMid = clamp(alongMid / max(segLen, 0.01), 0.0, 1.0);
  float perpMid = relMid.x * (-midDir.y) + relMid.y * midDir.x;
  float wedgeHalf = mix(0.028, 0.16 * uDispersion, fracMid);
  float inTri = smoothstep(0.02, -0.02, o.triDist);
  o.internalGlow = exp(-pow(perpMid / max(wedgeHalf, 0.02), 2.0)) * inTri * (0.65 + 0.35 * fracMid);

  float outCenterAng = -0.22 - steer * 0.65 - breathAng * 0.7;
  float halfSpread = (0.21 + 0.02 * sin(t * 0.5)) * uDispersion;

  vec2 fanApex = vec2(0.06, 0.08 - steer * 0.2);
  vec2 relOut = p - fanApex;
  float distOut = length(relOut);
  float rayAng = atan(relOut.y, relOut.x);

  float specU = 0.5 - (rayAng - outCenterAng) / max(2.0 * halfSpread, 0.05);
  o.specU = clamp(specU, 0.0, 1.0);
  o.alongOut = max(0.0, distOut - 0.32);

  float postMask = smoothstep(-0.02, 0.04, o.triDist) * smoothstep(0.02, 0.24, p.x);
  float insideFan = smoothstep(-0.06, 0.12, specU) * smoothstep(1.06, 0.88, specU);
  float causticRibs = 0.84 + 0.16 * sin(specU * 22.0 + fbm(vec2(distOut * 1.4 - t * 0.25, specU * 4.0)) * 3.5);
  float rightCopyCalm = uRes.x >= 1024.0 ? mix(1.0, 0.58, smoothstep(0.71, 0.84, px.x / max(uRes.x, 1.0))) : 0.75;
  float distFade = exp(-max(0.0, distOut - 0.35) * 0.30) * smoothstep(0.15, 0.42, distOut) * rightCopyCalm;
  o.beamOut = insideFan * postMask * distFade * causticRibs * 1.25;

  if (inTri > 0.5) {
    o.specU = clamp(0.5 - perpMid / max(wedgeHalf * 2.2, 0.06), 0.0, 1.0);
  }

  return o;
}

// --- Conceptual Singularity: Gravitational Lensing & Geodesic Caustic (uMode == 3) ---
// Zero sci-fi cliches (no orange Interstellar donut, no tunnel): pure Schwarzschild coordinate bending
// around a completely silent matte-black event horizon, with Einstein-ring chromatic arcs & ASCII
// condensing along the asymptotic photon-sphere compression boundary.

struct SingularitySample {
  float horizonMask;  // 1.0 inside the silent matte-black event horizon
  float geodesic;     // fine bent coordinate lattice lines curving around the metric
  float caustic;      // photon-sphere & asymmetric Einstein-ring caustic brightness
  float specU;        // chromatic dispersion coordinate along the lensed arcs
  float asciiField;   // density of glyphs condensing along the bent photon arcs
};

SingularitySample evalSingularity(vec2 px, float t) {
  SingularitySample s;
  vec2 center = uSingularity.xy;
  float rs = uSingularity.z;

  vec2 d = px - center;
  float r = length(d);
  vec2 dir = d / max(r, 0.001);

  // Silent matte-black event horizon (sharp optical boundary, zero interior glow)
  s.horizonMask = smoothstep(rs * 1.03, rs * 0.96, r);
  float outside = 1.0 - s.horizonMask;

  // Real Einstein gravitational deflection: theta_src = theta - theta_E^2 / theta
  float thetaE = rs * 1.52;
  float deflect = (thetaE * thetaE) / max(r, rs * 0.85);
  vec2 srcPos = center + dir * (r - deflect);

  // Subtle slow geodesic drift + fine architectural spacetime grid lines
  vec2 drift = uReduced > 0.5 ? vec2(0.0) : vec2(t * 5.0, -t * 2.5);
  float stepPx = 38.0;
  vec2 gCoord = (srcPos - uOrigin + drift) / stepPx;
  vec2 gDist = abs(fract(gCoord + 0.5) - 0.5) * stepPx;

  // Compute local metric compression (lines brighten as they pile up toward the photon sphere)
  float radialProx = exp(-pow(max(0.0, r - rs) / (rs * 1.85), 1.35));
  float lineW = mix(1.0, 1.8, radialProx);
  float gx = smoothstep(lineW, 0.25, gDist.x);
  float gy = smoothstep(lineW, 0.25, gDist.y);
  // Subtle fade out under left copy so geodesics frame the hero cleanly while shining across the open right half
  float copyCalm = uRes.x >= 1024.0
    ? smoothstep(0.18, 0.42, px.x / max(uRes.x, 1.0))
    : 0.75;
  s.geodesic = max(gx, gy) * outside * (0.14 + 0.52 * radialProx) * (0.35 + 0.65 * copyCalm);

  // Off-axis distant coherent light field behind the gravitational lens -> generates authentic
  // asymmetric Einstein arcs (bright sweeping primary arc + tight counter-image arc)!
  float orbitAng = uReduced > 0.5 ? 0.6 : t * 0.16;
  vec2 bgSource = center + vec2(
    -rs * 0.52 + cos(orbitAng) * rs * 0.18 + uPointer.x * rs * 0.42,
    -rs * 0.24 + sin(orbitAng * 0.7) * rs * 0.16 + uPointer.y * rs * 0.36
  );

  // Chromatic dispersion across the lens (slightly different Einstein radius per wavelength)
  float dR = length((center + dir * (r - (thetaE * thetaE * 0.96) / max(r, rs * 0.85))) - bgSource);
  float dB = length((center + dir * (r - (thetaE * thetaE * 1.05) / max(r, rs * 0.85))) - bgSource);
  float arcPrimary = exp(-pow(dR / (rs * 0.48), 2.0));
  float arcDispersed = exp(-pow(dB / (rs * 0.52), 2.0));

  // Razor-thin asymptotic photon sphere ring hugging just outside the event horizon
  float photonRing = exp(-pow((r - rs * 1.04) / (rs * 0.085), 2.0)) * 0.92;
  float photonHalo = exp(-pow(max(0.0, r - rs) / (rs * 0.68), 1.45)) * 0.48;

  // Tangential angle for flowing spectral dispersion around the Einstein arcs
  float phi = atan(d.y, d.x);
  float arcBias = 0.55 + 0.45 * cos(phi + 2.35 - orbitAng * 0.4);
  s.caustic = (arcPrimary * 0.88 + arcDispersed * 0.58 + photonRing * (0.55 + 0.55 * arcBias) + photonHalo * arcBias) * outside;

  // Spectral coordinate: chromatic shear between inner/outer lensed shells + tangential sweep
  s.specU = fract(phi / 6.2831853 + 0.38 + (r - rs) / (rs * 2.6) + (uReduced > 0.5 ? 0.0 : t * 0.035));

  // ASCII condenses tightly along the compressed Einstein arcs & geodesic caustics (never inside horizon)
  float tangentialStreak = 0.68 + 0.32 * sin(phi * 10.0 - (uReduced > 0.5 ? 0.0 : t * 1.8) + r * 0.04);
  s.asciiField = clamp(
    (arcPrimary * 1.15 + arcDispersed * 0.75 + photonHalo * 0.78 * arcBias + s.geodesic * 0.55) * tangentialStreak * outside,
    0.0,
    1.5
  );

  return s;
}

// --- Conceptual Analog (Bio) / Digital (Synthetic) Confluence (uMode == 4) ---
// Zero cliches (no DNA icons, no circuit boards): one shared living morphogenesis field enacted
// continuously on the Analog/Bio side (smooth fluid Turing membranes & analog grain) and
// discretized on the Digital/Synthetic side (quantized lattice steps & shimmering prism ASCII),
// with vivid prismatic phase dispersion blooming along the living organic meniscus between them.

float morphField(vec2 p, float t) {
  float tm = uReduced > 0.5 ? 1.4 : t * 0.22;
  // Two coupled domain warps -> living organic cellular ridges & flowing liquid membranes
  vec2 w1 = vec2(
    fbm(p * 1.65 + vec2(tm, -tm * 0.65)),
    fbm(p * 1.65 + vec2(-tm * 0.55 + 4.3, tm * 0.8 + 1.9))
  );
  vec2 q = p + (w1 - 0.5) * 1.15;
  float f = fbm(q * 2.15 + vec2(tm * 0.35, -tm * 0.25));
  // Smooth organic ridge harmonics (like reaction-diffusion / Turing morphogenesis contours)
  float ridge = 1.0 - abs(sin((f * 3.8 + q.x * 0.55 - q.y * 0.35) * 3.14159));
  return clamp(pow(ridge, 1.55) * 0.78 + f * 0.34, 0.0, 1.0);
}

struct ConfluenceSample {
  float phase;        // < 0 analog/bio, > 0 digital/synthetic
  float frontier;     // 1.0 right along the undulating synthesis meniscus
  float bioContinuous;// smooth continuous analog morphogenesis intensity
  float synthQuant;   // discretized stepped synthetic intensity
  float specU;        // spectral hue along the living frontier & synthetic quantization
};

ConfluenceSample evalConfluence(vec2 px, vec2 cellCenter, float t) {
  ConfluenceSample cf;
  vec2 normPx = (px - uRes * 0.5) / max(min(uRes.x, uRes.y) * 0.55, 220.0);
  vec2 normCell = (cellCenter - uRes * 0.5) / max(min(uRes.x, uRes.y) * 0.55, 220.0);

  // Undulating living meniscus separating Bio (left/center-left) and Synthetic (right/center-right)
  float tm = uReduced > 0.5 ? 0.0 : t * 0.28;
  float yNorm = px.y / max(uRes.y, 1.0);
  float curve = sin(yNorm * 4.2 - tm) * 0.065 + (fbm(vec2(yNorm * 3.2, tm * 0.4)) - 0.5) * 0.11;
  float xFront = uFrontier + curve + (uReduced > 0.5 ? 0.0 : uPointer.x * 0.05);
  cf.phase = (px.x / max(uRes.x, 1.0)) - xFront;

  // Soft luminous synthesis frontier band
  cf.frontier = exp(-pow(cf.phase / 0.075, 2.0));

  // Continuous analog field evaluated smoothly per pixel
  float fCont = morphField(normPx, t);
  // Subtle organic focus envelope so copy columns breathe cleanly
  float centerBand = exp(-pow((px.x / max(uRes.x, 1.0) - uFrontier) / 0.38, 2.0));
  cf.bioContinuous = fCont * smoothstep(0.08, -0.10, cf.phase) * (0.35 + 0.85 * centerBand);

  // EXACT SAME morphogenesis field evaluated strictly at discrete cell centers & quantized to 5 levels!
  float fCell = morphField(normCell, t);
  float quantized = floor(fCell * 5.0 + 0.5) / 5.0;
  float rightEdgeSoft = smoothstep(1.02, 0.88, px.x / max(uRes.x, 1.0));
  cf.synthQuant = quantized * smoothstep(-0.08, 0.08, cf.phase) * (0.55 + 0.65 * centerBand) * (0.55 + 0.45 * rightEdgeSoft);

  cf.specU = fract(fCont * 0.85 + yNorm * 0.75 - cf.phase * 0.9 + (uReduced > 0.5 ? 0.0 : t * 0.04));
  return cf;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x / uDpr, uRes.y - gl_FragCoord.y / uDpr);
  vec2 uv = px / uRes;
  float t = uTime;

  // --- 1. Nocturnal Atmospheric Backdrop & Volumetric Backlight ---
  // uPalette == 1 (sage) AND uPalette == 3 (sage-prism) share the signature deep green/teal backdrop!
  bool tealBg = (uPalette == 1 || uPalette == 3);
  vec3 voidDark = tealBg
    ? vec3(0.014, 0.032, 0.035)   // deep forest teal obsidian
    : vec3(0.010, 0.018, 0.044);  // deep midnight navy
  vec3 midSlate = tealBg
    ? vec3(0.052, 0.118, 0.118)   // rich dark teal mist
    : vec3(0.042, 0.078, 0.150);
  vec3 mistLight = tealBg
    ? vec3(0.46, 0.69, 0.66)      // luminous sage-teal mist
    : vec3(0.60, 0.72, 0.84);

  float rightFalloff = smoothstep(0.96, 0.10, uv.x);
  vec3 bg = mix(voidDark, midSlate, rightFalloff * 0.68 + (1.0 - uv.y) * 0.14);

  vec2 lightOrigin = uMode >= 2
    ? vec2(uRes.x * 0.36, uRes.y * 0.58)
    : uSubjectRect.xy + uSubjectRect.zw * vec2(0.24, 0.60);
  vec2 dLight = (px - lightOrigin) / vec2(max(uRes.x * 0.38, 260.0), max(uRes.y * 0.58, 320.0));
  float mistCore = exp(-dot(dLight, dLight) * 1.15);

  vec2 lowerOrigin = vec2(uRes.x * 0.28, uRes.y * 0.84);
  vec2 dLow = (px - lowerOrigin) / vec2(max(uRes.x * 0.34, 220.0), max(uRes.y * 0.42, 240.0));
  float lowerMist = exp(-dot(dLow, dLow) * 1.1);

  float mistDrift = 0.86 + 0.14 * fbm(uv * 3.4 + vec2(t * 0.04, -t * 0.03));
  float mist = clamp((mistCore * 0.78 + lowerMist * 0.46) * mistDrift, 0.0, 1.0) * uBacklight;
  bg = mix(bg, mistLight, mist * 0.60);

  if (uGrid > 0.005) {
    vec2 gPos = mod(px - uOrigin + 8.0, 16.0) - 8.0;
    float gDot = smoothstep(1.35, 0.4, length(gPos));
    bg += vec3(0.55, 0.74, 0.74) * gDot * uGrid * 0.18 * (0.35 + 0.65 * rightFalloff);
  }

  // --- 2. Pointer Wake Field ---
  float wakeEnergy = 0.0;
  vec2 wakeShift = vec2(0.0);
  if (uWake > 0.01) {
    for (int i = 0; i < ${TRAIL_LEN}; i++) {
      vec4 tr = uTrail[i];
      if (tr.w <= 0.001) continue;
      vec2 diff = px - tr.xy;
      float d2 = dot(diff, diff);
      float rad = mix(52.0, 140.0, tr.z);
      float w = exp(-d2 / (rad * rad)) * (1.0 - tr.z) * tr.w;
      wakeEnergy += w;
      wakeShift += normalize(diff + 0.001) * w * 6.0;
    }
    wakeEnergy = clamp(wakeEnergy * uWake, 0.0, 1.35);
  }

  // Shared cell coordinates for ASCII & synthetic quantization
  float cellH = max(8.0, uCell);
  float cellW = cellH * 0.72;
  vec2 cellSize = vec2(cellW, cellH);
  vec2 rel = px - uOrigin;
  vec2 cellId = floor(rel / cellSize);
  vec2 cellUv = fract(rel / cellSize);
  vec2 cellCenter = uOrigin + (cellId + 0.5) * cellSize;

  // --- 3. Mode-Specific Subject & Optical Composition ---
  vec3 col = bg;
  float softBloom = 0.0;

  if (uMode == 0 || uMode == 1) {
    // Portrait (0) & Eclipse (1) — completely stationary
    vec4 subj = samplePortrait(px);
    float sil = subj.r;
    float detail = subj.g;
    float rim = subj.b;
    float halo = subj.a;

    float backAura = halo * (1.0 - sil * 0.88) * uBacklight;
    col += mistLight * backAura * (uMode == 1 ? 0.36 : 0.24);

    vec3 silColor = tealBg ? vec3(0.010, 0.020, 0.022) : vec3(0.009, 0.014, 0.032);

    if (uMode == 0 && uClarity > 0.005) {
      float tone = smoothstep(0.06, 0.92, detail);
      float hi = pow(tone, 1.55);
      vec3 shadowCol = tealBg ? vec3(0.028, 0.056, 0.062) : vec3(0.035, 0.052, 0.085);
      vec3 midCol = tealBg ? vec3(0.24, 0.38, 0.38) : vec3(0.28, 0.36, 0.45);
      vec3 lightCol = vec3(0.86, 0.92, 0.92);
      vec3 portraitCol = mix(shadowCol, midCol, smoothstep(0.0, 0.55, tone));
      portraitCol = mix(portraitCol, lightCol, hi * 0.78);
      vec2 pUv = (px - uSubjectRect.xy) / max(uSubjectRect.zw, vec2(1.0));
      float sideFade = smoothstep(0.82, 0.26, pUv.x);
      silColor = mix(silColor, portraitCol, clamp(uClarity * sil * (0.58 + 0.42 * sideFade), 0.0, 0.94));
    }

    vec3 rimTint = mix(mistLight, vec3(0.90, 0.96, 0.97), 0.38);
    if (uMode == 1) {
      float razorRim = smoothstep(0.55, 0.96, sil) * smoothstep(1.0, 0.72, sil);
      silColor += rimTint * razorRim * 0.18 * uBacklight;
    } else {
      silColor += rimTint * pow(rim, 1.7) * 0.24 * uBacklight;
    }

    col = mix(col, silColor, smoothstep(0.03, 0.92, sil));

    vec2 prismUv = (px - uSubjectRect.xy) / max(uSubjectRect.zw, vec2(1.0));
    float flowA = fbm(prismUv * 4.2 + vec2(t * 0.14, -t * 0.11) + wakeShift * 0.01);
    float flowB = fbm(prismUv * 6.4 + vec2(-t * 0.18, t * 0.13) + vec2(flowA * 1.6));
    float huePhase = flowA * 0.75 + flowB * 0.45 + prismUv.y * 1.45 - prismUv.x * 1.15 + t * 0.055;

    float bloomMask = 0.0;
    if (uMode == 0) {
      float faceWindow = exp(-pow((prismUv.x - 0.51) / 0.11, 2.0) - pow((prismUv.y - 0.29) / 0.10, 2.0));
      float rimEnv = exp(-pow((prismUv.y - 0.34) / 0.32, 2.0));
      bloomMask = clamp(
        rim * (0.95 + 0.45 * rimEnv) * (1.0 - faceWindow * smoothstep(0.15, 0.65, uClarity) * 0.50)
        + halo * (1.0 - sil * 0.7) * 0.42,
        0.0,
        1.25
      );
    } else {
      vec2 ec = evalEclipseCorona(px, t);
      bloomMask = clamp(ec.x * 1.15 + ec.y * 0.95, 0.0, 1.35);
    }

    vec3 prismCol = prismColour(huePhase, clamp(bloomMask * 0.45, 0.0, 1.0));
    softBloom = smoothstep(0.06, 0.95, bloomMask) * (0.52 + 0.18 * flowB) * uGlow;
    col = col + prismCol * softBloom * (1.0 - col * 0.68);

    // Saturated prismatic wake trail (uses screen-like ceiling so scrubbing never blows out to white!)
    if (wakeEnergy > 0.01) {
      vec3 trailCol = prismColour(uv.y * 1.4 + uv.x * 0.9 + t * 0.12, 0.18);
      float trailBloom = clamp(wakeEnergy * 0.34 * uGlow, 0.0, 0.55);
      col = mix(col, max(col, trailCol * 0.92), trailBloom * (1.0 - softBloom * 0.55));
      col += trailCol * trailBloom * 0.16 * (1.0 - col);
      softBloom = max(softBloom, trailBloom);
    }
  } else if (uMode == 2) {
    // [A2] REAL OPTICAL GLASS PRISM
    OpticalSample op = evalOpticalPrism(px, t);
    float inGlass = smoothstep(0.018, -0.018, op.triDist);

    vec3 glassDark = vec3(0.014, 0.022, 0.044);
    float facetSheen = smoothstep(-0.35, 0.55, (px.x - uRes.x * 0.515) / 220.0 - (px.y - uRes.y * 0.53) / 260.0);
    vec3 glassInterior = mix(glassDark, col * 0.42 + vec3(0.06, 0.09, 0.14), 0.22 + 0.22 * facetSheen);
    col = mix(col, glassInterior, inGlass * 0.88);

    vec3 whiteBeamCol = vec3(0.92, 0.96, 1.00);
    col += whiteBeamCol * op.beamIn * 0.82 * uGlow;
    col += vec3(1.0, 0.98, 0.94) * op.hitGlint * 0.65 * uGlow;

    vec3 intSpec = mix(vec3(0.95, 0.97, 1.0), opticalSpectrum(op.specU), 0.68);
    col += intSpec * op.internalGlow * 0.72 * uGlow;

    float baseDim = mix(0.45, 1.0, smoothstep(uRes.y * 0.66, uRes.y * 0.46, px.y));
    float hairline = exp(-pow(op.triDist / 0.007, 2.0)) * baseDim;
    float softEdge = exp(-pow(op.triDist / 0.034, 2.0)) * 0.22 * baseDim;
    vec3 edgeTint = mix(vec3(0.76, 0.87, 0.98), opticalSpectrum(op.specU), smoothstep(-0.05, 0.4, (px.x - uRes.x * 0.515) / 200.0) * 0.55);
    col += edgeTint * (hairline * 0.76 + softEdge);

    vec3 specCol = opticalSpectrum(op.specU);
    float outBloom = op.beamOut * (0.78 + 0.18 * fbm(uv * 5.0 - vec2(t * 0.22, 0.0))) * uGlow;
    softBloom = clamp(outBloom + op.beamIn * 0.5 + op.internalGlow * 0.5, 0.0, 1.2);
    col = col + specCol * outBloom * (1.0 - col * 0.35);

    if (wakeEnergy > 0.01) {
      vec3 wakeCol = opticalSpectrum(fract(uv.y * 1.4 + t * 0.08));
      col += wakeCol * wakeEnergy * 0.28 * uGlow;
    }
  } else if (uMode == 3) {
    // [B2] CONCEPTUAL SINGULARITY: Gravitational Lensing & Geodesic Caustic
    SingularitySample sg = evalSingularity(px, t);

    // Fine lensed spacetime coordinate lines curving gracefully around the metric
    vec3 geoCol = mix(mistLight, vec3(0.86, 0.94, 0.96), 0.45);
    col += geoCol * sg.geodesic * 0.62;

    // Chromatic Einstein arcs & asymptotic photon-sphere caustic
    vec3 arcCol = prismColour(sg.specU, clamp(sg.caustic * 0.45, 0.0, 1.0));
    float arcBloom = sg.caustic * 0.78 * uGlow;
    softBloom = clamp(arcBloom, 0.0, 1.25);
    col = col + arcCol * arcBloom * (1.0 - col * 0.42);

    // Pointer wake leaves a prismatic gravitational ripple outside the horizon
    if (wakeEnergy > 0.01) {
      vec3 wCol = prismColour(sg.specU + 0.2, 0.3);
      col += wCol * wakeEnergy * (1.0 - sg.horizonMask) * 0.36 * uGlow;
    }

    // Pure silent matte-black event horizon — absolute absence of light inside
    vec3 horizonVoid = vec3(0.005, 0.009, 0.012);
    col = mix(col, horizonVoid, sg.horizonMask);
  } else {
    // [B3] CONCEPTUAL ANALOG (BIO) / DIGITAL (SYNTHETIC) CONFLUENCE
    ConfluenceSample cf = evalConfluence(px, cellCenter, t);

    // Left (Analog / Bio): warm, continuous, velvety fluid morphogenesis membranes (zero grid!)
    vec3 bioWarm = mix(vec3(0.18, 0.42, 0.38), vec3(0.95, 0.84, 0.64), pow(cf.bioContinuous, 1.25));
    bioWarm = mix(bioWarm, vec3(0.96, 0.64, 0.56), smoothstep(0.55, 0.95, cf.bioContinuous) * 0.42);
    col += bioWarm * cf.bioContinuous * 0.56 * uGlow;

    // Subtle continuous wake ripple on the bio side
    if (wakeEnergy > 0.01 && cf.phase < 0.05) {
      col += vec3(0.95, 0.88, 0.72) * wakeEnergy * smoothstep(0.06, -0.06, cf.phase) * 0.32 * uGlow;
    }

    // Right (Digital / Synthetic): discrete stepped quantized lattice cells (exact same field!)
    vec3 synthCol = prismColour(cf.specU, 0.25);
    // Faint quantized cell boundary tick on the synthetic side only
    vec2 boxEdge = min(cellUv, 1.0 - cellUv);
    float cellHair = smoothstep(0.06, 0.0, min(boxEdge.x, boxEdge.y)) * smoothstep(0.0, 0.14, cf.phase);
    col += synthCol * cf.synthQuant * 0.34 * uGlow;
    col += vec3(0.55, 0.85, 0.82) * cellHair * cf.synthQuant * 0.22;

    // Living Synthesis Meniscus: iridescent chromatic phase-transition glow where Bio crystallizes into Synthetic
    vec3 frontierCol = prismColour(cf.specU + 0.15, 0.5);
    float frontBloom = cf.frontier * (0.48 + 0.45 * (cf.bioContinuous + cf.synthQuant)) * uGlow;
    softBloom = clamp(frontBloom + cf.bioContinuous * 0.45 + cf.synthQuant * 0.45, 0.0, 1.25);
    col = col + frontierCol * frontBloom * (1.0 - col * 0.42);

    if (wakeEnergy > 0.01 && cf.phase > -0.05) {
      col += prismColour(cf.specU, 0.35) * wakeEnergy * smoothstep(-0.06, 0.06, cf.phase) * 0.34 * uGlow;
    }
  }

  // --- 4. Shimmering Lattice-Aligned ASCII Glyph Matrix ---
  float cWake = 0.0;
  if (uWake > 0.01) {
    for (int i = 0; i < ${TRAIL_LEN}; i++) {
      vec4 tr = uTrail[i];
      if (tr.w <= 0.001) continue;
      vec2 d = cellCenter - tr.xy;
      float rad = mix(42.0, 125.0, tr.z);
      cWake += exp(-dot(d, d) / (rad * rad)) * (1.0 - tr.z) * tr.w;
    }
    cWake = clamp(cWake * uWake, 0.0, 1.2);
  }

  float cellRand = hash12(cellId);
  float waveA = 0.5 + 0.5 * sin(cellId.x * 0.22 - cellId.y * 0.14 + t * 1.9 + cellRand * 2.4);
  float waveB = 0.5 + 0.5 * cos(cellId.x * 0.11 + cellId.y * 0.29 - t * 1.35 + fbm(cellId * 0.12) * 5.0);

  float tickRate = mix(2.8, 7.0, cellRand);
  float tick = uReduced > 0.5 ? 0.0 : floor(t * tickRate + cellRand * 19.0);
  float flurryNoise = hash12(cellId + vec2(tick * 17.3, tick * 31.7));

  float fieldEnergy = 0.0;
  vec3 gCol = vec3(0.9);
  float hotCore = 0.0;

  if (uMode == 0 || uMode == 1) {
    vec4 cSubj = samplePortrait(cellCenter);
    float cSil = cSubj.r;
    float cRim = cSubj.b;
    float cHalo = cSubj.a;
    vec2 cPrismUv = (cellCenter - uSubjectRect.xy) / max(uSubjectRect.zw, vec2(1.0));

    if (uMode == 0) {
      float cFaceClear = exp(-pow((cPrismUv.x - 0.51) / 0.12, 2.0) - pow((cPrismUv.y - 0.295) / 0.11, 2.0));
      float rimTrail = smoothstep(0.14, 0.88, cPrismUv.y) * smoothstep(1.04, 0.84, cPrismUv.y)
        * exp(-pow((cPrismUv.x - (0.34 - (cPrismUv.y - 0.35) * 0.12)) / 0.11, 2.0));
      float raw = cRim * 1.15 + rimTrail * 0.62 + cHalo * (1.0 - cSil * 0.8) * 0.55 + cWake * 0.82;
      fieldEnergy = raw * (1.0 - cFaceClear * smoothstep(0.15, 0.65, uClarity) * 0.72);
    } else {
      vec2 cEc = evalEclipseCorona(cellCenter, t);
      float outside = 1.0 - smoothstep(0.32, 0.82, cSil);
      float colSpeed = 1.4 + 2.0 * hash12(vec2(cellId.x, 9.2));
      float colPhase = fract(cellId.y * 0.055 - t * 0.12 * colSpeed + hash12(vec2(cellId.x, 4.1)));
      float stream = smoothstep(0.78, 0.99, colPhase) * cEc.x * (uReduced > 0.5 ? 0.4 : 1.0);
      fieldEnergy = (cEc.x * 1.18 + cEc.y * 1.15 + stream * 0.45 + cWake * 0.82) * outside;
    }

    float cFlow = fbm(cPrismUv * 4.2 + vec2(t * 0.14, -t * 0.11));
    float cHue = cFlow * 0.75 + cPrismUv.y * 1.45 - cPrismUv.x * 1.15 + t * 0.055 + (cellRand - 0.5) * 0.08;
    hotCore = smoothstep(0.68, 1.35, fieldEnergy * uAscii);
    gCol = prismColour(cHue, hotCore * 0.65);
    vec3 coolSilver = vec3(0.84, 0.90, 0.98);
    float coolMix = smoothstep(0.58, 0.94, cPrismUv.y) * (1.0 - hotCore * 0.5) * (1.0 - clamp(cWake, 0.0, 1.0));
    gCol = mix(gCol, coolSilver, coolMix * (uPalette == 3 ? 0.42 : 0.68));
  } else if (uMode == 2) {
    OpticalSample cop = evalOpticalPrism(cellCenter, t);
    float travelIn = 0.65 + 0.35 * sin(cellId.x * 0.42 - (uReduced > 0.5 ? 0.0 : t * 4.2) + cellRand * 3.0);
    float travelOut = 0.65 + 0.35 * sin(cop.alongOut * 9.5 - (uReduced > 0.5 ? 0.0 : t * 3.4) + cellRand * 2.5);
    float inEnergy = cop.beamIn * 0.78 * travelIn;
    float outEnergy = cop.beamOut * 1.18 * travelOut + cop.internalGlow * 0.62;
    fieldEnergy = inEnergy + outEnergy + cWake * 0.68;

    hotCore = smoothstep(0.72, 1.45, fieldEnergy * uAscii);
    vec3 specCol = opticalSpectrum(cop.specU + (cellRand - 0.5) * 0.04);
    vec3 inCol = vec3(0.88, 0.94, 1.0);
    float outWeight = smoothstep(0.05, 0.35, outEnergy / max(inEnergy + outEnergy, 0.001));
    gCol = mix(inCol, specCol, outWeight);
    gCol = mix(gCol, opticalSpectrum(fract(cellCenter.y / max(uRes.y, 1.0) + t * 0.06)), clamp(cWake * 0.6, 0.0, 0.8));
  } else if (uMode == 3) {
    // Singularity ASCII: condenses along the compressed Einstein arcs & geodesic caustics, zero inside horizon!
    SingularitySample csg = evalSingularity(cellCenter, t);
    fieldEnergy = (csg.asciiField + cWake * 0.72) * (1.0 - csg.horizonMask);
    hotCore = smoothstep(0.70, 1.40, fieldEnergy * uAscii);
    gCol = prismColour(csg.specU + (cellRand - 0.5) * 0.05, hotCore * 0.55);
  } else {
    // Bio / Synthetic ASCII: ZERO discrete glyphs in the pure analog/bio region; glyphs crystallize
    // right at the living synthesis frontier and populate the quantized digital side!
    ConfluenceSample ccf = evalConfluence(cellCenter, cellCenter, t);
    float synthZone = smoothstep(-0.07, 0.06, ccf.phase);
    fieldEnergy = (ccf.synthQuant * 1.18 + ccf.frontier * 0.82 + cWake * 0.78) * synthZone;
    hotCore = smoothstep(0.68, 1.38, fieldEnergy * uAscii);
    gCol = prismColour(ccf.specU + (cellRand - 0.5) * 0.05, hotCore * 0.55);
  }

  float shimmer = mix(0.70, 1.16, waveA * 0.6 + waveB * 0.4);
  fieldEnergy *= shimmer * uAscii;

  float gate = smoothstep(0.20, 0.38, fieldEnergy + (cellRand - 0.5) * 0.14);

  if (gate > 0.01) {
    float density = clamp((fieldEnergy - 0.16) * 0.90 + (flurryNoise - 0.5) * 0.26, 0.0, 1.0);
    int gIdx = int(clamp(floor(1.0 + density * 14.99), 1.0, 15.0));

    vec2 atlasUv = vec2((float(gIdx) + cellUv.x) / 16.0, 1.0 - cellUv.y);
    float glyphAlpha = texture(uAtlas, atlasUv).a;

    gCol = mix(gCol, vec3(1.0, 0.98, 0.92), pow(hotCore, 2.2) * 0.45);
    float intensity = gate * glyphAlpha * clamp(0.45 + fieldEnergy * 0.68, 0.0, 1.25);
    col = mix(col, max(col, gCol), clamp(intensity, 0.0, 1.0));
    col += gCol * intensity * 0.22 * uGlow;
  }

  // --- 5. Vignette & Multi-Scale Localized Photographic Film Grain ---
  float vig = 1.0 - dot((uv - 0.5) * vec2(0.85, 0.95), (uv - 0.5) * vec2(0.85, 0.95)) * 0.42;
  col *= clamp(vig, 0.68, 1.0);

  float grainTime = uReduced > 0.5 ? 0.0 : floor(t * 20.0) * 0.19;
  float fineGrain = hash12(floor(gl_FragCoord.xy) + vec2(grainTime * 193.0, grainTime * 71.0)) - 0.5;
  float coarseGrain = hash12(floor(gl_FragCoord.xy * 0.5) + vec2(grainTime * 89.0, grainTime * 137.0)) - 0.5;
  float texturePatch = smoothstep(0.28, 0.78, fbm(uv * 5.2 + vec2(1.7, 3.1)));
  float luma = dot(col, vec3(0.299, 0.587, 0.114));
  float midWeight = smoothstep(0.015, 0.18, luma) * (1.15 - luma * 0.35);
  float zoneBoost = 0.45 + 1.15 * mist + 0.65 * texturePatch + 0.45 * softBloom;
  // In Bio/Synthetic mode, lean slightly heavier tactile analog film grain on the Analog/Bio left side
  if (uMode == 4) {
    zoneBoost *= mix(1.28, 0.85, smoothstep(0.35, 0.65, uv.x));
  }
  float combinedGrain = fineGrain * 0.68 + coarseGrain * 0.52 * (0.4 + 0.6 * texturePatch);
  if (uMode == 3) {
    // Singularity's lower-left mist used to amplify coarse speckles. Keep its
    // lighting intact, but make the surface texture fine and evenly restrained.
    zoneBoost = min(zoneBoost, 0.65);
    combinedGrain = fineGrain * 0.55 + coarseGrain * 0.12;
  }
  col += vec3(combinedGrain) * uGrain * zoneBoost * midWeight;

  // --- 6. Bottom Transition into Warm Paper (#F7F5F0) ---
  vec3 warmPaper = vec3(247.0 / 255.0, 245.0 / 255.0, 240.0 / 255.0);
  if (uEdge == 1) {
    float band = smoothstep(uRes.y - 44.0, uRes.y - 2.0, px.y);
    if (band > bayer4(px / 3.0)) {
      col = warmPaper;
    }
  } else if (uEdge == 2) {
    float band = smoothstep(uRes.y - 68.0, uRes.y, px.y);
    col = mix(col, warmPaper, band * band);
  }

  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`
