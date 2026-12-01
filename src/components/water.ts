/**
 * Two small WebGL2 layers for the About hero droplet.
 *
 *  · "ripples" sits inside the hero background, over the photograph: one droplet impact (ring packets that spread and fade) bends and
 *    lights the picture beneath it like a water surface. It is transparent wherever the water is calm, so the photograph shows as it is.
 *  · "disc" sits around the picture card, above the hero's shading: a drop of water grows out of the impact point, its outline turns from a
 *    circle into the card's rounded rectangle, and the water inside resolves, centre first, into the photograph.
 *
 * All lengths are CSS pixels of the layer; colours are premultiplied.
 */

export interface WaterFrame {
  /** circle centre and the reference radius (half the card width) in layer CSS px, y down */
  cx: number; cy: number; r: number;
  /** seconds since the droplet hit (negative before it) */
  t: number;
  /** 0 → 1 while the water becomes the picture */
  form: number;
  /** 0 → 1 while the real picture takes over; at 1 the disc is no longer drawn */
  hand: number;
  /** disc only: half size of the finished card and its corner radius */
  hx: number; hy: number; rad: number;
  /** size of one design pixel on this screen (the page scales with the root font size) */
  u: number;
}

export type TexSource = ImageBitmap | HTMLImageElement;

export interface WaterLayer {
  resize(cssW: number, cssH: number, scale: number): void;
  setTexture(img: TexSource): void;
  draw(f: WaterFrame): void;
  dispose(): void;
}

const VERT = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const PRELUDE = `#version 300 es
precision highp float;
precision highp sampler2D;

uniform vec2 uSize;        // layer, css px
uniform float uScale;      // device px per css px
uniform vec2 uC;           // impact point, css px (y down)
uniform float uR;          // reference radius, css px
uniform float uT;         // seconds since impact
uniform float uForm;       // 0..1
uniform float uHand;       // 0..1
uniform sampler2D uTex;    // the backdrop photograph (ripples) or the picture (disc)
uniform vec2 uTexSize;     // its size in pixels
uniform vec2 uHalf;        // disc: half size of the finished card
uniform float uRad;        // disc: its corner radius
uniform float uU;          // one design pixel in css px (1 at the base size, larger on big screens)
out vec4 outColor;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
vec2 fragQ() { return vec2(gl_FragCoord.x, uSize.y * uScale - gl_FragCoord.y) / uScale; }
// object-fit: cover, centred
vec2 coverCrop(float boxAspect) { float ia = uTexSize.x / uTexSize.y; return vec2(min(1.0, boxAspect / ia), min(1.0, ia / boxAspect)); }

// ── the droplet's rings: two packets that run outward and fade (heights in px) ──────────────────────────────────────
float packetH(float d, float W, float lam, float L, float A) {
  float front = 1.0 - smoothstep(W - 0.45 * lam, W + 0.45 * lam, d);
  float env = exp(-max(W - d, 0.0) / L);
  return A * front * env * cos(6.2831853 * (W - d) / lam);
}
float hRipple(vec2 q) {
  float t = uT;
  if (t <= 0.0) return 0.0;
  float d = length(q - uC);
  float W1 = 2.3 * uR * (1.0 - exp(-t / 1.4));
  float lam1 = 0.115 * uR;
  float A = 1.55 * uU * exp(-t / 2.5) * sqrt(0.28 * uR / (W1 + 0.28 * uR));
  float h = packetH(d, W1, lam1, 2.7 * lam1, A);
  float W2 = 0.62 * W1;
  float lam2 = 0.25 * uR;
  h += packetH(d, W2, lam2, 1.7 * lam2, A * 0.8);
  return h;
}
vec2 rippleGrad(vec2 q) {
  float e = 1.2 * uU;
  float h0 = hRipple(q);
  return vec2(hRipple(q + vec2(e, 0.0)) - h0, hRipple(q + vec2(0.0, e)) - h0) / e;
}
float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - (b - r);
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}
`;

const FRAG_RIPPLES = `${PRELUDE}
void main() {
  vec2 q = fragQ();
  float W1 = 2.3 * uR * (1.0 - exp(-max(uT, 0.0) / 1.4));
  if (uT <= 0.0 || uT > 7.5 || length(q - uC) > W1 + 0.12 * uR) { outColor = vec4(0.0); return; }

  vec2 g = rippleGrad(q);
  float a = smoothstep(0.004, 0.03, length(g)) * (1.0 - smoothstep(4.5, 7.0, uT));
  vec3 n = normalize(vec3(-g, 1.0));

  // the photograph, seen through the moving water
  vec2 crop = coverCrop(uSize.x / uSize.y);
  vec2 uv = q / uSize - g * (34.0 * uU) / uSize;
  float lod = max(0.0, log2(max(uTexSize.x * crop.x / (uSize.x * uScale), 1.0)));
  vec3 col = textureLod(uTex, clamp((uv - 0.5) * crop + 0.5, 0.0, 1.0), lod).rgb;

  // the rings read as bright / dark pairs, with a few thin glints
  col *= 1.0 + 1.1 * dot(n.xy, normalize(vec2(0.5, -0.8)));
  vec3 H = normalize(normalize(vec3(0.12, -0.18, 0.98)) + vec3(0.0, 0.0, 1.0));
  float nh = max(dot(n, H), 0.0);
  col += vec3(0.80, 1.0, 0.90) * (pow(nh, 260.0) + pow(nh, 50.0) * 0.06);
  outColor = vec4(col * a, a);
}`;

const FRAG_DISC = `${PRELUDE}
void main() {
  vec2 q = fragQ();
  vec2 dv = q - uC;

  // the outline: a circle that grows, then squares off into the card
  float grow = 1.0 - pow(1.0 - uForm, 2.4);
  float on = smoothstep(0.0, 0.03, grow);
  float k = smoothstep(0.30, 0.98, uForm);
  float rc = max(grow * min(uHalf.x, uHalf.y), 0.5);
  vec2 b = mix(vec2(rc), uHalf, k);
  float rr = mix(rc, uRad, k);
  float th = atan(dv.y, dv.x);
  float wob = 0.12 * pow(1.0 - uForm, 1.3) * (0.55 * sin(3.0 * th + 2.1 * uT) + 0.30 * sin(5.0 * th - 3.0 * uT + 1.3) + 0.15 * sin(8.0 * th + 4.7 * uT));
  float sd = sdRoundBox(dv / (1.0 + wob), b, rr) * (1.0 + wob);
  float feather = mix(5.0, 0.8, uForm) * uU;
  float m = (1.0 - smoothstep(-feather, feather, sd)) * on * (1.0 - uHand);

  // the soft shadow it casts (20 %, like the finished card's own); once the real card takes over its shadow does the same
  float sh = (1.0 - smoothstep(-34.0 * uU, 34.0 * uU, sdRoundBox(dv - vec2(0.0, 26.0 * uU), b, rr))) * 0.20 * smoothstep(0.0, 0.1, grow) * (uHand > 0.0 ? 0.0 : 1.0);
  if (m < 0.001) { outColor = vec4(0.0, 0.0, 0.0, sh); return; }

  // colour and focus arrive from the centre outwards
  float pe = smoothstep(0.0, 1.0, clamp((uForm - 0.06) / 0.86, 0.0, 1.0));
  float res = clamp(pe * 2.2 - length(dv / max(b, vec2(1.0))) * 0.8, 0.0, 1.0);
  vec2 g = rippleGrad(q);
  vec2 melt = (vec2(vnoise(q / (48.0 * uU) + uT * 0.8), vnoise(q / (48.0 * uU) + 17.0 - uT * 0.7)) - 0.5) * 0.12 * pow(1.0 - uForm, 1.5);
  vec2 puv = dv / (2.0 * uHalf) + 0.5 + melt - g * (24.0 / (2.0 * uHalf.x)) * (1.0 - pe);
  vec2 crop = coverCrop(uHalf.x / uHalf.y);
  vec2 tuv = (clamp(puv, 0.0, 1.0) - 0.5) * crop + 0.5;
  float lod0 = max(0.0, log2(max(uTexSize.x * crop.x / (2.0 * uHalf.x * uScale), 1.0)));
  vec3 ph = textureLod(uTex, tuv, lod0 + (1.0 - res) * 5.5).rgb;

  float lum = dot(ph, vec3(0.299, 0.587, 0.114));
  vec3 wph = mix(vec3(lum) * vec3(0.75, 1.0, 0.95) + vec3(0.02, 0.09, 0.08), ph, res);
  vec3 glass = vec3(0.30, 0.62, 0.60) + vec3(0.20, 0.25, 0.25) * (0.5 + 0.5 * dot(dv / max(length(dv), 0.001), normalize(vec2(-0.5, -0.8))));
  vec3 inside = mix(glass, wph, clamp(res * 1.6, 0.0, 1.0));
  float aIn = mix(0.62, 1.0, clamp(res * 2.0, 0.0, 1.0));

  // the bright meniscus of the spreading water
  float rim = exp(-pow(sd / ((2.0 + 5.0 * (1.0 - uForm)) * uU), 2.0)) * (1.0 - smoothstep(0.55, 1.0, uForm));
  float lit = 0.55 + 0.45 * dot(dv / max(length(dv), 0.001), normalize(vec2(0.45, -0.85)));
  inside += vec3(0.65, 0.95, 0.88) * rim * lit * 0.55;

  float aD = m * aIn;
  outColor = vec4(inside * aD, aD + (1.0 - aD) * sh);
}`;

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { gl.deleteShader(s); return null; }
  return s;
}

export function createWaterLayer(canvas: HTMLCanvasElement, kind: "ripples" | "disc"): WaterLayer | null {
  let gl: WebGL2RenderingContext | null = null;
  try {
    gl = canvas.getContext("webgl2", { antialias: false, alpha: true, premultipliedAlpha: true, depth: false, stencil: false, powerPreference: "high-performance" });
  } catch { gl = null; }
  if (!gl) return null;

  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, kind === "ripples" ? FRAG_RIPPLES : FRAG_DISC);
  const prog = gl.createProgram();
  if (!vs || !fs || !prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  const g = gl;
  const U = (n: string) => g.getUniformLocation(prog, n);
  const loc = {
    size: U("uSize"), scale: U("uScale"), c: U("uC"), r: U("uR"), t: U("uT"), form: U("uForm"), hand: U("uHand"),
    tex: U("uTex"), texSize: U("uTexSize"), half: U("uHalf"), rad: U("uRad"), u: U("uU"),
  };
  g.uniform1i(loc.tex, 0);
  g.uniform2f(loc.texSize, 1, 1);
  g.uniform2f(loc.half, 1, 1);
  g.uniform1f(loc.rad, 0);
  g.uniform1f(loc.u, 1);

  const tex = g.createTexture();
  g.activeTexture(g.TEXTURE0);
  g.bindTexture(g.TEXTURE_2D, tex);
  g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([8, 40, 30, 255]));
  g.clearColor(0, 0, 0, 0);

  let cssW = 1, cssH = 1, scale = 1;
  return {
    resize(w, h, s) {
      cssW = Math.max(1, w); cssH = Math.max(1, h); scale = s;
      canvas.width = Math.max(1, Math.round(cssW * scale));
      canvas.height = Math.max(1, Math.round(cssH * scale));
      g.viewport(0, 0, canvas.width, canvas.height);
    },
    setTexture(img) {
      g.activeTexture(g.TEXTURE0);
      g.bindTexture(g.TEXTURE_2D, tex);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img);
      g.generateMipmap(g.TEXTURE_2D);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
      const w = ("naturalWidth" in img ? img.naturalWidth : img.width) || 1, h = ("naturalHeight" in img ? img.naturalHeight : img.height) || 1;
      g.uniform2f(loc.texSize, w, h);
    },
    draw(f) {
      g.uniform2f(loc.size, cssW, cssH);
      g.uniform1f(loc.scale, scale);
      g.uniform2f(loc.c, f.cx, f.cy);
      g.uniform1f(loc.r, Math.max(1, f.r));
      g.uniform1f(loc.t, f.t);
      g.uniform1f(loc.form, f.form);
      g.uniform1f(loc.hand, f.hand);
      g.uniform2f(loc.half, Math.max(1, f.hx), Math.max(1, f.hy));
      g.uniform1f(loc.rad, f.rad);
      g.uniform1f(loc.u, Math.max(0.25, f.u));
      g.clear(g.COLOR_BUFFER_BIT);
      g.drawArrays(g.TRIANGLES, 0, 3);
    },
    dispose() {
      if (tex) g.deleteTexture(tex);
      g.deleteShader(vs);
      g.deleteShader(fs);
      g.deleteProgram(prog);
      g.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
