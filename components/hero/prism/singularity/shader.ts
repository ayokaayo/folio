/**
 * Singularity v2 shader: a fork of the [B2] Singularity mode in ../shader.ts, kept separate so
 * the shipped hero is untouched while this one is previewed in the lab.
 *
 * What changes from v1:
 * - The hole's centre and radius come from the component (uHole), so the layout can move it:
 *   above the copy on phones and tablets, right of the copy on desktop.
 * - Far-field lensing can be tapered (uLensTaper) so a small hole on a tall phone doesn't bend
 *   the whole lattice into long vertical streaks.
 * - Trail points are particles that fall into the hole: each carries a spread and an energy,
 *   and is drawn stretched along the line to the hole as tidal forces take it apart.
 * - uFeed brightens the photon ring for a moment whenever the trail crosses the horizon.
 * - uBurst draws an occasional small discharge of glyphs and glow from a random point on the horizon,
 *   each with its own direction, length and width.
 */

export const TRAIL_LEN = 40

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
uniform float uCell;        // glyph cell height, CSS px
uniform vec2 uOrigin;       // lattice left x, top y (CSS px)
uniform float uAscii;       // ASCII intensity multiplier
uniform float uGlow;        // prismatic bloom intensity
uniform float uBacklight;   // atmospheric backlight intensity
uniform vec3 uHole;         // centre x, y and horizon radius (CSS px)
uniform float uLensTaper;   // 0 = full far-field lensing, 1 = lensing confined near the hole
uniform vec2 uMist;         // backlight centre (CSS px)
uniform float uGrain;
uniform float uGrid;
uniform float uWake;
uniform int uPalette;       // 0=prism, 1=sage, 2=ghost, 3=sage-prism
uniform int uEdge;          // 0=clean, 1=dither to paper, 2=soft fade
uniform vec2 uPointer;      // smoothed pointer normalized [-1, 1]
uniform vec4 uTrail[${TRAIL_LEN}]; // x, y (CSS px), spread 0..1, energy 0..1.4
uniform float uFeed;        // recent energy swallowed by the horizon, decays
uniform vec4 uBurst;        // origin angle on the horizon (rad), age 0..1, strength, reach (radii)
uniform vec4 uBurstShape;   // tilt (rad), width multiplier, counter-jet strength, flash spread (rad)
uniform sampler2D uAtlas;   // 16-glyph horizontal monospace strip
uniform float uReduced;

out vec4 outColor;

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

vec3 prismColour(float phase, float warmth) {
  float t = fract(phase);
  if (uPalette == 1) {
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
  vec3 c0 = vec3(1.00, 0.86, 0.30);
  vec3 c1 = vec3(1.00, 0.42, 0.56);
  vec3 c2 = vec3(0.76, 0.34, 1.00);
  vec3 c3 = vec3(0.28, 0.78, 1.00);
  vec3 c4 = vec3(0.54, 0.96, 0.48);
  vec3 col;
  if (t < 0.20) col = mix(c0, c1, t * 5.0);
  else if (t < 0.40) col = mix(c1, c2, (t - 0.20) * 5.0);
  else if (t < 0.60) col = mix(c2, c3, (t - 0.40) * 5.0);
  else if (t < 0.80) col = mix(c3, c4, (t - 0.60) * 5.0);
  else col = mix(c4, c0, (t - 0.80) * 5.0);
  return mix(col, vec3(1.0, 0.96, 0.82), warmth * 0.22);
}

struct SingularitySample {
  float horizonMask;
  float geodesic;
  float caustic;
  float specU;
  float asciiField;
  float burst;        // discharge brightness at this point
};

// Discharge: a short glowing jet leaves a random point on the horizon at a random tilt, reach and
// width, sometimes with a weaker counter-jet, trailing scattered glyphs, then fades. Every one is
// different so they never feel scheduled.
float burstAt(vec2 d, float r, float rs) {
  if (uBurst.z <= 0.001) return 0.0;
  float age = uBurst.y;
  float reach = uBurst.w;          // how far the head travels, in horizon radii
  float tilt = uBurstShape.x;      // jet direction relative to the outward normal (rad)
  float widthK = uBurstShape.y;    // jet thickness multiplier
  float counter = uBurstShape.z;   // 0 = single jet, otherwise counter-jet strength
  float flashK = uBurstShape.w;    // angular spread of the edge flash
  vec2 normal = vec2(cos(uBurst.x), sin(uBurst.x));
  vec2 origin = normal * rs * 1.02;
  float jetAng = uBurst.x + tilt;
  vec2 axis = vec2(cos(jetAng), sin(jetAng));
  vec2 q = d - origin;
  float along = dot(q, axis);
  float across = abs(q.x * axis.y - q.y * axis.x);

  float ease = 1.0 - (1.0 - age) * (1.0 - age);
  float front = rs * reach * ease;
  float fade = pow(1.0 - age, 1.6) * smoothstep(0.0, 0.06, age);

  float a = max(along, 0.0);
  float width = rs * widthK * (0.08 + 0.2 * smoothstep(0.0, front + rs * 0.3, a));
  float cone = exp(-pow(across / width, 2.0));
  float head = exp(-pow((along - front) / (rs * 0.22 * widthK), 2.0));
  float tail = smoothstep(0.0, front, a) * step(0.0, along) * step(along, front) * 0.55;
  float jet = (head + tail) * cone;

  if (counter > 0.001) {
    vec2 o2 = -normal * rs * 1.02;
    vec2 q2 = d - o2;
    vec2 ax2 = -axis;
    float al2 = dot(q2, ax2);
    float ac2 = abs(q2.x * ax2.y - q2.y * ax2.x);
    float f2 = front * 0.6;
    float w2 = rs * widthK * (0.07 + 0.14 * smoothstep(0.0, f2 + rs * 0.3, max(al2, 0.0)));
    float c2 = exp(-pow(ac2 / w2, 2.0));
    float h2 = exp(-pow((al2 - f2) / (rs * 0.18 * widthK), 2.0));
    float t2 = smoothstep(0.0, f2, max(al2, 0.0)) * step(0.0, al2) * step(al2, f2) * 0.5;
    jet += (h2 + t2) * c2 * counter;
  }

  // The flash lights only the stretch of edge the jet leaves from.
  float dAng = abs(atan(d.y * normal.x - d.x * normal.y, dot(d, normal)));
  float arc = exp(-pow(dAng / flashK, 2.0));
  float flash = exp(-pow((r - rs * 1.05) / (rs * 0.10), 2.0)) * arc * pow(1.0 - age, 3.0) * 0.6;
  return (jet * fade + flash) * uBurst.z;
}

SingularitySample evalSingularity(vec2 px, float t) {
  SingularitySample s;
  vec2 center = uHole.xy;
  float rs = uHole.z;

  vec2 d = px - center;
  float r = length(d);
  vec2 dir = d / max(r, 0.001);

  s.horizonMask = smoothstep(rs * 1.03, rs * 0.96, r);
  float outside = 1.0 - s.horizonMask;

  // Einstein deflection, optionally confined near the hole so phones don't streak.
  float thetaE = rs * 1.52;
  float taper = mix(1.0, exp(-max(0.0, r - rs * 2.6) / (rs * 3.2)), uLensTaper);
  float deflect = (thetaE * thetaE) / max(r, rs * 0.85) * taper;
  vec2 srcPos = center + dir * (r - deflect);

  vec2 drift = uReduced > 0.5 ? vec2(0.0) : vec2(t * 5.0, -t * 2.5);
  float stepPx = 38.0;
  vec2 gCoord = (srcPos - uOrigin + drift) / stepPx;
  vec2 gDist = abs(fract(gCoord + 0.5) - 0.5) * stepPx;

  float radialProx = exp(-pow(max(0.0, r - rs) / (rs * 1.85), 1.35));
  float lineW = mix(1.0, 1.8, radialProx);
  float gx = smoothstep(lineW, 0.25, gDist.x);
  float gy = smoothstep(lineW, 0.25, gDist.y);
  float copyCalm = uRes.x >= 1024.0 ? smoothstep(0.18, 0.42, px.x / max(uRes.x, 1.0)) : 0.75;
  s.geodesic = max(gx, gy) * outside * (0.14 + 0.52 * radialProx) * (0.35 + 0.65 * copyCalm);

  float orbitAng = uReduced > 0.5 ? 0.6 : t * 0.16;
  vec2 bgSource = center + vec2(
    -rs * 0.52 + cos(orbitAng) * rs * 0.18 + uPointer.x * rs * 0.42,
    -rs * 0.24 + sin(orbitAng * 0.7) * rs * 0.16 + uPointer.y * rs * 0.36
  );

  float dR = length((center + dir * (r - (thetaE * thetaE * 0.96) / max(r, rs * 0.85))) - bgSource);
  float dB = length((center + dir * (r - (thetaE * thetaE * 1.05) / max(r, rs * 0.85))) - bgSource);
  float arcPrimary = exp(-pow(dR / (rs * 0.48), 2.0));
  float arcDispersed = exp(-pow(dB / (rs * 0.52), 2.0));

  // The ring flares briefly as the hole swallows trail energy.
  float feed = clamp(uFeed, 0.0, 1.6);
  float photonRing = exp(-pow((r - rs * 1.04) / (rs * (0.085 + feed * 0.03)), 2.0)) * (0.92 + feed * 0.7);
  float photonHalo = exp(-pow(max(0.0, r - rs) / (rs * 0.68), 1.45)) * (0.48 + feed * 0.22);

  float phi = atan(d.y, d.x);
  float arcBias = 0.55 + 0.45 * cos(phi + 2.35 - orbitAng * 0.4);
  s.burst = burstAt(d, r, rs) * outside;
  s.caustic = (arcPrimary * 0.88 + arcDispersed * 0.58 + photonRing * (0.55 + 0.55 * arcBias) + photonHalo * arcBias) * outside
    + s.burst * 0.85;

  s.specU = fract(phi / 6.2831853 + 0.38 + (r - rs) / (rs * 2.6) + (uReduced > 0.5 ? 0.0 : t * 0.035));

  float tangentialStreak = 0.68 + 0.32 * sin(phi * 10.0 - (uReduced > 0.5 ? 0.0 : t * 1.8) + r * 0.04);
  s.asciiField = clamp(
    (arcPrimary * 1.15 + arcDispersed * 0.75 + photonHalo * 0.78 * arcBias + s.geodesic * 0.55) * tangentialStreak * outside,
    0.0,
    1.5
  );
  return s;
}

// Sum of trail particles at p. Each is a soft blob stretched along the line to the hole and
// squeezed across it as it gets close: the tidal pull taking the trail apart.
float trailField(vec2 p, float radMin, float radMax) {
  float e = 0.0;
  for (int i = 0; i < ${TRAIL_LEN}; i++) {
    vec4 tr = uTrail[i];
    if (tr.w <= 0.001) continue;
    vec2 toHole = uHole.xy - tr.xy;
    float dist = length(toHole);
    vec2 ax = toHole / max(dist, 0.001);
    float near = exp(-max(0.0, dist - uHole.z) / (uHole.z * 0.9));
    vec2 diff = p - tr.xy;
    float along = dot(diff, ax) / (1.0 + near * 1.9);
    float across = (diff.x * ax.y - diff.y * ax.x) * (1.0 + near * 1.4);
    float rad = mix(radMin, radMax, tr.z);
    e += exp(-(along * along + across * across) / (rad * rad)) * tr.w;
  }
  return e;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x / uDpr, uRes.y - gl_FragCoord.y / uDpr);
  vec2 uv = px / uRes;
  float t = uTime;

  bool tealBg = (uPalette == 1 || uPalette == 3);
  vec3 voidDark = tealBg ? vec3(0.014, 0.032, 0.035) : vec3(0.010, 0.018, 0.044);
  vec3 midSlate = tealBg ? vec3(0.052, 0.118, 0.118) : vec3(0.042, 0.078, 0.150);
  vec3 mistLight = tealBg ? vec3(0.46, 0.69, 0.66) : vec3(0.60, 0.72, 0.84);

  float rightFalloff = smoothstep(0.96, 0.10, uv.x);
  vec3 bg = mix(voidDark, midSlate, rightFalloff * 0.68 + (1.0 - uv.y) * 0.14);

  vec2 dLight = (px - uMist) / vec2(max(uRes.x * 0.38, 260.0), max(uRes.y * 0.58, 320.0));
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

  float wakeEnergy = uWake > 0.01 ? clamp(trailField(px, 15.0, 48.0) * uWake, 0.0, 1.35) : 0.0;

  float cellH = max(8.0, uCell);
  float cellW = cellH * 0.72;
  vec2 cellSize = vec2(cellW, cellH);
  vec2 rel = px - uOrigin;
  vec2 cellId = floor(rel / cellSize);
  vec2 cellUv = fract(rel / cellSize);
  vec2 cellCenter = uOrigin + (cellId + 0.5) * cellSize;

  vec3 col = bg;
  SingularitySample sg = evalSingularity(px, t);

  vec3 geoCol = mix(mistLight, vec3(0.86, 0.94, 0.96), 0.45);
  col += geoCol * sg.geodesic * 0.62;

  vec3 arcCol = prismColour(sg.specU, clamp(sg.caustic * 0.45, 0.0, 1.0));
  float arcBloom = sg.caustic * 0.78 * uGlow;
  float softBloom = clamp(arcBloom, 0.0, 1.25);
  col = col + arcCol * arcBloom * (1.0 - col * 0.42);

  // Discharge glow leans white-hot at the head.
  if (sg.burst > 0.01) {
    vec3 hot = mix(prismColour(sg.specU + 0.1, 0.6), vec3(0.96, 1.0, 0.97), 0.45);
    col += hot * sg.burst * 0.62 * uGlow;
  }

  if (wakeEnergy > 0.01) {
    vec3 wCol = prismColour(sg.specU + 0.2, 0.3);
    col += wCol * wakeEnergy * (1.0 - sg.horizonMask) * 0.36 * uGlow;
  }

  vec3 horizonVoid = vec3(0.005, 0.009, 0.012);
  col = mix(col, horizonVoid, sg.horizonMask);

  // --- Lattice-aligned ASCII glyphs ---
  float cWake = uWake > 0.01 ? clamp(trailField(cellCenter, 13.0, 42.0) * uWake, 0.0, 1.2) : 0.0;

  float cellRand = hash12(cellId);
  float waveA = 0.5 + 0.5 * sin(cellId.x * 0.22 - cellId.y * 0.14 + t * 1.9 + cellRand * 2.4);
  float waveB = 0.5 + 0.5 * cos(cellId.x * 0.11 + cellId.y * 0.29 - t * 1.35 + fbm(cellId * 0.12) * 5.0);
  float tickRate = mix(2.8, 7.0, cellRand);
  float tick = uReduced > 0.5 ? 0.0 : floor(t * tickRate + cellRand * 19.0);
  float flurryNoise = hash12(cellId + vec2(tick * 17.3, tick * 31.7));

  SingularitySample csg = evalSingularity(cellCenter, t);
  // Burst glyphs scatter: only some cells in the jet light up, and they flicker.
  float burstGlyphs = csg.burst * (0.5 + 1.1 * step(0.4, flurryNoise));
  float fieldEnergy = (csg.asciiField + cWake * 0.72 + burstGlyphs * 1.7) * (1.0 - csg.horizonMask);
  float hotCore = smoothstep(0.70, 1.40, fieldEnergy * uAscii);
  vec3 gCol = prismColour(csg.specU + (cellRand - 0.5) * 0.05, hotCore * 0.55);
  gCol = mix(gCol, vec3(0.97, 1.0, 0.96), clamp(csg.burst * 0.5, 0.0, 0.6));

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

  float vig = 1.0 - dot((uv - 0.5) * vec2(0.85, 0.95), (uv - 0.5) * vec2(0.85, 0.95)) * 0.42;
  col *= clamp(vig, 0.68, 1.0);

  float grainTime = uReduced > 0.5 ? 0.0 : floor(t * 20.0) * 0.19;
  float fineGrain = hash12(floor(gl_FragCoord.xy) + vec2(grainTime * 193.0, grainTime * 71.0)) - 0.5;
  float coarseGrain = hash12(floor(gl_FragCoord.xy * 0.5) + vec2(grainTime * 89.0, grainTime * 137.0)) - 0.5;
  float texturePatch = smoothstep(0.28, 0.78, fbm(uv * 5.2 + vec2(1.7, 3.1)));
  float luma = dot(col, vec3(0.299, 0.587, 0.114));
  float midWeight = smoothstep(0.015, 0.18, luma) * (1.15 - luma * 0.35);
  float zoneBoost = 0.45 + 1.15 * mist + 0.65 * texturePatch + 0.45 * softBloom;
  float combinedGrain = fineGrain * 0.68 + coarseGrain * 0.52 * (0.4 + 0.6 * texturePatch);
  col += vec3(combinedGrain) * uGrain * zoneBoost * midWeight;

  vec3 warmPaper = vec3(247.0 / 255.0, 245.0 / 255.0, 240.0 / 255.0);
  if (uEdge == 1) {
    float band = smoothstep(uRes.y - 44.0, uRes.y - 2.0, px.y);
    if (band > bayer4(px / 3.0)) col = warmPaper;
  } else if (uEdge == 2) {
    float band = smoothstep(uRes.y - 68.0, uRes.y, px.y);
    col = mix(col, warmPaper, band * band);
  }

  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`
