/** The green silk of the opening: one cloth that parts in the middle and gathers into curtains. */

const VERT = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = p * vec2(.5, -.5) + .5; gl_Position = vec4(p, 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D silk;
uniform vec2 size;   // of the screen, in CSS pixels
uniform float open;  // 0 closed .. 1 gathered at the sides
uniform float time;
const float RATIO = 941. / 1672.;

vec2 cover(vec2 p) {
  float r = size.x / size.y;
  return r < RATIO ? vec2((p.x - .5) * r / RATIO + .5, p.y) : vec2(p.x, (p.y - .5) * RATIO / r + .5);
}
void main() {
  bool left = v.x < .5;
  float d = left ? v.x : 1. - v.x;
  // the middle of the cloth is drawn aside first, where a cord would hold it
  float t = smoothstep(0., 1., clamp(open * 1.35 - .35 * (sqrt((v.y - .6) * (v.y - .6) + .02) - .14), 0., 1.));
  float held = .035 + .16 * (sqrt((v.y - .62) * (v.y - .62) * 2.2 + .03) - .17);
  float edge = mix(.503, held, t);
  edge += .006 * sin(v.y * 9. + time * 1.4) * t * (1. - t) * 4.;
  float gone = edge - d;
  float px = 1. / size.x;
  if (gone < 0.) { // a soft shadow falls on the garden behind
    float a = .42 * exp(gone * 26.) * smoothstep(0., .12, t) * (1. - smoothstep(.85, 1., open));
    o = vec4(0., 0., 0., a);
    return;
  }
  float u = d / edge;
  float x = u * .5;
  vec2 q = cover(vec2(left ? x : 1. - x, v.y));
  q += .0035 * vec2(sin(q.y * 7. + time * .7), cos(q.x * 6. + time * .55));
  vec3 c = texture(silk, q).rgb;
  c *= 1. + .10 * sin(q.x * 5. - q.y * 3.5 + time * .6);
  // folds deepen as the cloth is gathered
  float k = 1. - edge / .503;
  float fold = sin(u * 34. + v.y * 2.4 + sin(v.y * 5.) * .5);
  c *= 1. + k * (.62 * fold - .12);
  c += vec3(.55, .44, .18) * k * .16 * pow(max(fold, 0.), 6.);
  // golden hem
  float hem = smoothstep(9. * px, 7. * px, gone) * smoothstep(0., .04, t);
  float thread = .86 + .14 * sin(v.y * size.y * 1.9 + gone * size.x * .9);
  c = mix(c, vec3(.88, .68, .31) * thread, hem);
  float a = smoothstep(0., 1.5 * px, gone) * (1. - smoothstep(.86, 1., open));
  o = vec4(c * a, a);
}`;

export class Curtain {
  open = 0;
  private gl: WebGL2RenderingContext;
  private at: Record<string, WebGLUniformLocation | null> = {};
  ready = false;

  /** Throws when WebGL is not available; the caller then keeps the still picture. */
  constructor(private canvas: HTMLCanvasElement, image: HTMLImageElement) {
    const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) throw new Error("no webgl");
    this.gl = gl;
    const prog = gl.createProgram()!;
    for (const [type, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, code);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
    for (const n of ["size", "open", "time"]) this.at[n] = gl.getUniformLocation(prog, n);
    this.resize();
    this.ready = true;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const { clientWidth: w, clientHeight: h } = this.canvas;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.gl.uniform2f(this.at.size, w, h);
  }

  draw(time: number) {
    this.gl.uniform1f(this.at.open, this.open);
    this.gl.uniform1f(this.at.time, time);
    this.gl.drawArrays(this.gl.TRIANGLES, 0, 3);
  }

  dispose() {
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
