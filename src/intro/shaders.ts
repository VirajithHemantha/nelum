export const SCENE_VERT = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

export const SCENE_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uLakeTex, uFrameTex, uGardenTex, uPondTex, uMirrorSim, uLakeSim;
uniform vec2 uView;       // CSS px
uniform float uScale;     // device px per CSS px
uniform vec4 uLake, uFrame, uGarden, uOpen;  // x, y, w, h  /  cx, cy, a, b
uniform vec2 uTouch;      // last touch, in mirror space (-1..1)
uniform vec2 uSun;        // fraction of lake image
uniform float uHorizon, uTime, uReveal, uGlow, uZoom;
out vec4 outColor;

float hash(vec2 p) { return fract(sin(dot(p, vec2(41.31, 289.17))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float inBox(vec2 uv) {
  vec2 s = step(vec2(0.0), uv) * step(uv, vec2(1.0));
  return s.x * s.y;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x / uScale, uView.y - gl_FragCoord.y / uScale);
  float rest = 1.0 - uZoom;

  // ---- Lotus lake ----
  vec2 luv = (p - uLake.xy) / uLake.zw;
  float depth = smoothstep(uHorizon, 1.0, luv.y);
  float water = smoothstep(uHorizon, uHorizon + 0.05, luv.y);
  vec2 ls = texture(uLakeSim, p / uView).xy;
  float swell = sin(luv.y * 190.0 / (0.35 + depth) - uTime * 1.3 + sin(luv.x * 9.0) * 1.5);
  vec2 lpx = vec2(swell * (0.5 + depth * 0.9), swell * 0.4) + ls * vec2(34.0, 22.0);
  vec3 col = texture(uLakeTex, luv + lpx * water / uLake.zw).rgb;
  // petals and leaves lie on top of the water: no reflections or glints there
  float petal = smoothstep(0.08, 0.24, col.r - col.g) * smoothstep(-0.03, 0.06, col.b - col.g);
  float leaf = smoothstep(0.03, 0.13, col.g - col.b) * smoothstep(-0.06, 0.03, col.g - col.r);
  float surface = water * (1.0 - max(petal, leaf));
  col += vec3(1.0, 0.86, 0.6) * clamp(-ls.x * 0.6 - ls.y * 1.1, 0.0, 0.5) * surface;
  // light dancing on the sun's path
  float path = exp(-pow((luv.x - uSun.x) * 9.0, 2.0)) * surface;
  float glint = noise(vec2(p.x * 0.10, p.y * 0.55 - uTime * 0.9)) * noise(vec2(p.x * 0.07 + 9.0, p.y * 0.4 + uTime * 0.7));
  col += vec3(1.0, 0.78, 0.42) * smoothstep(0.42, 0.75, glint) * path * 0.55;

  // ---- Sunlight ----
  vec2 sunPx = uLake.xy + uSun * uLake.zw;
  vec2 sd = p - sunPx;
  float ang = atan(sd.y, sd.x);
  float ray = noise(vec2(ang * 7.0, uTime * 0.10)) * noise(vec2(ang * 13.0 + 4.0, 3.0 - uTime * 0.07));
  float reach = exp(-length(sd) / (uView.y * 0.42));
  float breathe = 0.85 + 0.15 * sin(uTime * 0.6);
  vec3 light = vec3(1.0, 0.76, 0.42) * (ray * 0.75 + 0.08) * reach * breathe;
  col = 1.0 - (1.0 - col) * (1.0 - light); // screen blend keeps the sun from clipping

  // a little depth towards the edges so the mirror and the text stay clear
  float low = smoothstep(0.66, 1.0, p.y / uView.y);
  col = mix(col, col * vec3(0.16, 0.30, 0.25), low * 0.74 * rest);

  // ---- Frame reflected in the lake ----
  float baseY = uFrame.y + uFrame.w * 0.99;
  float below = p.y - baseY;
  float wobble = sin(p.y * 0.32 - uTime * 1.6) * (1.0 + max(below, 0.0) * 0.03) + ls.x * 30.0;
  vec2 ruv = vec2((p.x + wobble - uFrame.x) / uFrame.z, (baseY - below * 1.35 - uFrame.y) / uFrame.w);
  vec4 refl = texture(uFrameTex, ruv) * inBox(ruv) * step(0.0, below);
  float rf = 0.42 * exp(-below / (uFrame.w * 0.16)) * rest * surface;
  col = mix(col, col * 0.6, exp(-abs(below) / 9.0) * smoothstep(uFrame.z * 0.46, uFrame.z * 0.36, abs(p.x - uOpen.x)) * 0.6 * rest);
  col = col * (1.0 - refl.a * rf) + refl.rgb * vec3(0.95, 0.85, 0.7) * rf;

  // ---- Mirror ----
  vec2 q = (p - uOpen.xy) / uOpen.zw;
  float d = length(q);
  float aa = fwidth(d);

  // golden light around the frame
  float halo = exp(-max(d - 1.15, 0.0) * 2.6) * uGlow;
  col += vec3(1.0, 0.72, 0.30) * halo * 0.50;

  if (d < 1.03) {
    vec4 s = texture(uMirrorSim, q / 2.08 + 0.5);
    float calm = 1.0 - smoothstep(0.55, 1.0, uZoom);
    vec2 bend = s.xy / (1.0 + length(s.xy) * 3.2) * calm; // soft limit: a fast swipe bends the image without tearing it

    // the garden behind the glass
    vec2 guv = (p + bend * uOpen.z * 0.42 - uGarden.xy) / uGarden.zw;
    vec3 garden = texture(uGardenTex, guv).rgb;

    // the liquid surface
    float slow = uTime * 0.05;
    mat2 r = mat2(cos(slow), -sin(slow), sin(slow), cos(slow));
    vec2 flow = vec2(noise(q * 2.4 + uTime * 0.16), noise(q * 2.4 + 7.0 - uTime * 0.13)) - 0.5;
    vec2 puv = r * (q * vec2(0.60, 0.46)) + vec2(0.5, 0.47) + flow * 0.10 + bend * 0.55;
    vec3 pond = texture(uPondTex, puv).rgb;
    vec2 sky = vec2(0.5 - q.x * 0.42, 0.34 + q.y * 0.26) + flow * 0.06 + bend * 0.5;
    vec3 liquid = mix(pond, texture(uLakeTex, sky).rgb, 0.34);
    liquid += (garden - 0.5) * 0.10;                       // a whisper of what lies behind
    liquid += vec3(1.0, 0.93, 0.80) * clamp(-(bend.x + bend.y) * 1.6, -0.25, 0.75);
    float sheen = smoothstep(0.10, 0.0, abs(q.x * 0.8 + q.y * 0.5 - (fract(uTime * 0.085) * 5.0 - 2.5)));
    liquid += vec3(1.0, 0.92, 0.76) * sheen * 0.14;

    // dissolve: follows the finger, then spreads from the last touch
    float grain = noise(q * 5.0 + flow * 2.0) * 0.65 + noise(q * 13.0 - flow) * 0.35;
    float open = max(s.w, uReveal * 2.1 - distance(q, uTouch) * 0.5);
    float m = smoothstep(0.30, 0.70, open + (grain - 0.5) * 0.42);
    float edge = m * (1.0 - m) * 4.0;
    vec3 inside = garden + vec3(1.0, 0.92, 0.78) * clamp(-(bend.x + bend.y) * 0.8, -0.12, 0.45);
    vec3 glass = mix(liquid, inside, m) + vec3(1.0, 0.76, 0.36) * edge * 0.34;

    // the frame casts a soft shadow into the glass
    glass *= 1.0 - 0.5 * smoothstep(0.80, 1.02, d) * (1.0 - smoothstep(0.35, 0.95, uZoom));
    col = mix(glass, col, smoothstep(1.015 - aa, 1.015 + aa, d));
  }

  // ---- Golden frame ----
  vec2 fuv = (p - uFrame.xy) / uFrame.zw;
  vec4 frame = texture(uFrameTex, fuv) * inBox(fuv);
  float sweep = smoothstep(0.22, 0.0, abs(fract((q.x + q.y) * 0.16 - uTime * 0.07) - 0.5));
  float gold = clamp((frame.r - frame.b) * 1.6, 0.0, 1.0);
  frame.rgb *= 1.0 + gold * (sweep * 0.22 + uGlow * 0.38);
  col = col * (1.0 - frame.a) + frame.rgb;

  outColor = vec4(col, 1.0);
}`;

export const DUST_VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aSeed;
uniform vec2 uView;
uniform float uScale, uTime, uZoom, uGlow;
out float vAlpha;
void main() {
  float speed = 0.010 + aSeed.z * 0.018;
  float y = fract(aSeed.y - uTime * speed);
  float x = aSeed.x + sin(uTime * (0.2 + aSeed.w * 0.3) + aSeed.z * 40.0) * 0.035;
  vec2 pos = (vec2(x, y) - 0.5) * (1.0 + uZoom * (0.6 + aSeed.w * 2.2)) + 0.5;
  gl_Position = vec4(pos.x * 2.0 - 1.0, 1.0 - pos.y * 2.0, 0.0, 1.0);
  gl_PointSize = (3.0 + aSeed.w * aSeed.w * 11.0) * uScale * (1.0 + uZoom);
  float twinkle = 0.55 + 0.45 * sin(uTime * (0.8 + aSeed.z * 1.6) + aSeed.x * 50.0);
  vAlpha = twinkle * smoothstep(0.0, 0.12, y) * smoothstep(1.0, 0.85, y) * (1.0 - smoothstep(0.6, 0.97, uZoom)) * (0.65 + uGlow * 0.35);
}`;

export const DUST_FRAG = `#version 300 es
precision mediump float;
in float vAlpha;
out vec4 outColor;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = (exp(-d * d * 14.0) + exp(-d * d * 3.5) * 0.28) * smoothstep(1.0, 0.7, d) * vAlpha;
  outColor = vec4(vec3(1.0, 0.82, 0.46) * a, 0.0);
}`;
