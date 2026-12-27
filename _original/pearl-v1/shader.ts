export const PEARL_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uLakeTex, uPedTex, uPearlTex, uGlassTex, uGardenTex, uSim;
uniform vec2 uView;
uniform float uScale;
uniform vec4 uLake, uPed, uGarden;   // x, y, w, h in CSS px
uniform vec3 uSphere;                // x, y, radius
uniform vec2 uSun;
uniform float uHorizon, uTime, uYaw, uTilt, uReveal, uGlow, uZoom;
out vec4 outColor;

float hash(vec2 p) { return fract(sin(dot(p, vec2(41.31, 289.17))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float hash3(vec3 p) { return fract(sin(dot(p, vec3(41.31, 289.17, 113.5))) * 43758.5453); }
float noise3(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 o = vec2(0, 1);
  return mix(
    mix(mix(hash3(i), hash3(i + o.yxx), f.x), mix(hash3(i + o.xyx), hash3(i + o.yyx), f.x), f.y),
    mix(mix(hash3(i + o.xxy), hash3(i + o.yxy), f.x), mix(hash3(i + o.xyy), hash3(i + o.yyy), f.x), f.y), f.z);
}
float inBox(vec2 uv) { vec2 s = step(vec2(0.0), uv) * step(uv, vec2(1.0)); return s.x * s.y; }
vec3 rotX(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(v.x, c * v.y - s * v.z, s * v.y + c * v.z); }
vec3 rotY(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(c * v.x + s * v.z, v.y, -s * v.x + c * v.z); }

/** Mother-of-pearl wrapped around the whole ball: the supplied front view, mirrored on around the sides. */
vec3 nacre(vec3 n) {
  float lon = atan(n.x, n.z);
  const float seg = 2.0943951;                         // a third of a turn, mirrored
  float f = abs(mod(lon + seg * 0.5, seg * 2.0) - seg) - seg * 0.5;
  float lat = asin(clamp(n.y, -1.0, 1.0)) * 0.86;
  vec2 d = vec2(cos(lat) * sin(f), sin(lat));
  return texture(uPearlTex, d * 0.5 + 0.5).rgb;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x / uScale, uView.y - gl_FragCoord.y / uScale);
  float rest = 1.0 - uZoom;
  float baseY = uPed.y + uPed.w * 0.985;
  float cx = uPed.x + uPed.z * 0.5;

  // ---- lake ----
  vec2 luv = (p - uLake.xy) / uLake.zw;
  float depth = smoothstep(uHorizon, 1.0, luv.y);
  float water = smoothstep(uHorizon, uHorizon + 0.04, luv.y);
  vec2 sl = texture(uSim, p / uView).xy;
  // rings spreading from the pedestal, seen at a low angle
  vec2 rp = vec2(p.x - cx, (p.y - baseY) * 3.6);
  float rd = length(rp) / uPed.z;
  float ring = sin(rd * 46.0 - uTime * 2.6) * exp(-rd * 3.4) * smoothstep(0.30, 0.46, rd);
  float swell = sin(luv.y * 180.0 / (0.35 + depth) - uTime * 1.2 + sin(luv.x * 8.0) * 1.5);
  vec2 off = vec2(swell * (0.5 + depth * 0.8), swell * 0.35) + sl * vec2(32.0, 20.0) + vec2(0.0, ring * 4.0 * rest);
  vec3 col = texture(uLakeTex, luv + off * water / uLake.zw).rgb;
  float petal = smoothstep(0.10, 0.26, col.r - col.g) * smoothstep(0.0, 0.10, col.b - col.g);
  float leaf = smoothstep(0.03, 0.13, col.g - col.b) * smoothstep(-0.04, 0.05, col.g - col.r);
  float surface = water * (1.0 - max(petal, leaf));
  col += vec3(1.0, 0.86, 0.60) * (clamp(-sl.x * 0.6 - sl.y, 0.0, 0.5) + max(ring, 0.0) * 0.16 * rest) * surface;
  float glint = noise(vec2(p.x * 0.10, p.y * 0.55 - uTime * 0.9)) * noise(vec2(p.x * 0.07 + 9.0, p.y * 0.4 + uTime * 0.7));
  col += vec3(1.0, 0.78, 0.42) * smoothstep(0.42, 0.75, glint) * exp(-pow((luv.x - uSun.x) * 7.0, 2.0)) * surface * 0.5;

  // ---- sunlight ----
  vec2 sd = p - (uLake.xy + uSun * uLake.zw);
  float ang = atan(sd.y, sd.x);
  float ray = noise(vec2(ang * 7.0, uTime * 0.1)) * noise(vec2(ang * 13.0 + 4.0, 3.0 - uTime * 0.07));
  vec3 light = vec3(1.0, 0.76, 0.42) * (ray * 0.6 + 0.05) * exp(-length(sd) / (uView.y * 0.42)) * rest;
  col = 1.0 - (1.0 - col) * (1.0 - light);
  float low = smoothstep(0.70, 1.0, p.y / uView.y);
  col = mix(col, col * vec3(0.16, 0.30, 0.25), low * 0.72 * rest);

  // ---- reflections of the pedestal and the sphere in the water ----
  float below = p.y - baseY;
  float wob = (sin(p.y * 0.34 - uTime * 1.7) * (1.0 + max(below, 0.0) * 0.04) + sl.x * 28.0 + ring * 3.0);
  vec2 ruv = vec2((p.x + wob - uPed.x) / uPed.z, (baseY - below * 1.3 - uPed.y) / uPed.w);
  vec4 refl = texture(uPedTex, ruv) * inBox(ruv) * step(0.0, below);
  float rf = 0.55 * exp(-below / (uPed.w * 0.30)) * rest * surface;
  col = mix(col, col * 0.5, exp(-abs(below) / 8.0) * smoothstep(uPed.z * 0.40, uPed.z * 0.30, abs(p.x - cx)) * 0.6 * rest * water);
  col = col * (1.0 - refl.a * rf) + refl.rgb * rf;

  // ---- sphere space ----
  vec2 q = (p - uSphere.xy) / uSphere.z;
  float d = length(q);
  float aa = fwidth(d);
  float pulse = 0.92 + 0.08 * sin(uTime * 1.3);
  float halo = exp(-max(d - 1.0, 0.0) * mix(4.2, 2.1, uGlow)) * (0.20 + 0.55 * uGlow) * pulse * rest;
  col = 1.0 - (1.0 - col) * (1.0 - vec3(1.0, 0.74, 0.34) * halo);

  // ---- golden pedestal ----
  vec2 puv = (p - uPed.xy) / uPed.zw;
  vec4 ped = texture(uPedTex, puv) * inBox(puv);
  float gold = clamp((ped.r - ped.b) * 1.6, 0.0, 1.0);
  float sweep = smoothstep(0.16, 0.0, abs(fract(puv.x * 0.5 + puv.y * 0.12 - uTime * 0.06) - 0.5));
  float lit = exp(-max(d - 1.0, 0.0) * 3.0);           // the sphere lights the cup it rests above
  ped.rgb *= 1.0 + gold * sweep * 0.20 + lit * (0.08 + uGlow * 0.26) * rest;
  col = col * (1.0 - ped.a) + ped.rgb;

  if (d < 1.02) {
    float z = sqrt(max(0.0, 1.0 - d * d));
    vec3 n = vec3(q, z);
    float lens = rest * rest;

    // the miniature world, bent a little by the crystal and turning with it
    float bend = 1.0 - 0.10 * lens * (1.0 - z);
    vec2 turn = vec2(sin(uYaw) * 0.055, sin(uTilt) * 0.03) * lens * z;
    vec2 gp = uSphere.xy + (q * bend + turn) * uSphere.z;
    vec3 inside = texture(uGardenTex, (gp - uGarden.xy) / uGarden.zw).rgb;
    inside *= 1.0 - 0.28 * smoothstep(0.72, 1.0, d) * lens;
    inside += vec3(1.0, 0.80, 0.46) * uGlow * 0.10 * lens * z;

    // mother-of-pearl, turning with the hand while the light stays where it is
    vec3 o = rotY(rotX(n, uTilt), -uYaw);
    vec3 shell = nacre(o);
    vec3 still = texture(uPearlTex, q * 0.488 + 0.5).rgb;
    shell = mix(shell, still, smoothstep(0.62, 0.97, d));
    float film = noise3(o * 2.3) * 6.0 + z * 4.0 + uYaw * 1.6;
    vec3 rainbow = 0.5 + 0.5 * cos(film + vec3(0.0, 2.1, 4.2));
    shell += (rainbow - 0.5) * vec3(0.13, 0.09, 0.13) * (0.35 + 0.65 * z);
    vec3 h1 = normalize(vec3(-0.42, -0.62, 0.95)), h2 = normalize(vec3(0.62, 0.30, 0.80));
    float sheen = noise3(o * 3.6 + 4.0);
    shell += vec3(1.0, 0.97, 0.92) * (pow(max(dot(n, h1), 0.0), 26.0) * 0.22 + pow(max(dot(n, h2), 0.0), 9.0) * 0.12 * sheen);
    shell = mix(shell, min(shell, 1.0), 0.6) * 1.03;     // keep the luminous ivory of the real pearl

    // the shell dissolves in veils that belong to its surface, so they turn too
    float veil = (noise3(o * 2.6 + 11.0) * 0.62 + noise3(o * 6.5) * 0.26 + noise3(o * 15.0) * 0.12);
    veil = mix(veil, d * d, 0.30);
    float t0 = clamp((veil - 0.12) * 1.25, 0.0, 1.0) * 0.80;
    float clear = smoothstep(t0, t0 + 0.20, uReveal);
    float edge = clear * (1.0 - clear) * 4.0;
    vec3 ball = mix(shell, inside, clear) + vec3(1.0, 0.78, 0.40) * edge * 0.24;

    // crystal rim and window light
    vec4 glass = texture(uGlassTex, q * 0.494 + 0.5);
    float rim = smoothstep(0.05, 0.7, clear) * (1.0 - smoothstep(0.30, 0.85, uZoom));
    ball = ball * (1.0 - glass.a * rim) + glass.rgb * rim;
    float gleam = pow(max(dot(n, normalize(vec3(-0.5 + sin(uYaw) * 0.25, -0.6, 0.9))), 0.0), 60.0);
    ball += vec3(1.0, 0.97, 0.90) * gleam * 0.35 * clear * lens;

    float mask = 1.0 - smoothstep(1.0 - aa * 1.5, 1.0, d);
    col = mix(col, ball, mask);
  }

  // the pedestal's front petal stands before the sphere
  float front = ped.a * step(abs(puv.x - 0.5026), 0.108 * pow(clamp((puv.y - 0.236) / 0.2, 0.0, 1.0), 0.85)) * step(puv.y, 0.60);
  col = mix(col, ped.rgb / max(ped.a, 0.001), front);

  outColor = vec4(col, 1.0);
}`;
