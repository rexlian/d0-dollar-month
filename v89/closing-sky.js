/* Closing screen backdrop: a slow spiral of light turning behind the Donut, with rays, orbit rings, stars and the odd
   shooting star. It fades in with the Donut (window.__v89DonutProgress) and draws nothing before that.
   Without WebGL2 the plain gradient in fx-look.css stays. Test hook: __closingSky.seek(seconds | null). */
(() => {
  "use strict";
  const canvas = document.getElementById("closingSky");
  const gl = canvas && canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" });
  if (!gl) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const VS = `#version 300 es
in vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }`;
  const FS = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uT; uniform float uIn; uniform vec2 uCore; uniform float uR; uniform vec3 uCopy;
out vec4 o;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float fbm(vec2 p) { float v = 0.0, w = 0.5; for (int i = 0; i < 5; i++) { v += w * noise(p); p = rot(0.63) * p * 2.03 + 7.1; w *= 0.5; } return v; }

// one tilted orbit: a hair-thin line, a soft halo, and a glint running along it
vec3 orbit(vec2 p, float tilt, vec2 rad, float speed, float phase, vec3 tint) {
  p = rot(tilt) * p;
  float k = length(p / rad), g = length(p / (rad * rad)) / max(k, 1e-4);
  float d = abs(k - 1.0) / max(g, 1e-4);
  float a = atan(p.y / rad.y, p.x / rad.x);
  float run = fract((a / 6.2831853) - uT * speed + phase);
  float trail = pow(run, 9.0) * smoothstep(1.0, 0.992, run), px = 1.0 / uRes.y;
  float ha = (uT * speed - phase) * 6.2831853;
  float head = length(p - vec2(cos(ha), sin(ha)) * rad);
  float line = smoothstep(px * 1.6, 0.0, d);
  float halo = exp(-d * 95.0);
  return tint * (line * (0.13 + 1.5 * trail) + halo * (0.03 + 0.55 * trail)) + vec3(1.0, 0.95, 1.0) * (exp(-head * head * 60000.0) * 1.8 + exp(-head * 85.0) * 0.55);
}
vec3 stars(vec2 p, float scale, float cut) {
  vec2 g = p * scale, id = floor(g), f = fract(g) - 0.5;
  float h = hash(id);
  if (h < cut) return vec3(0.0);
  vec2 off = (vec2(hash(id + 3.1), hash(id + 9.7)) - 0.5) * 0.7;
  float d = length(f - off), tw = 0.55 + 0.45 * sin(uT * (0.8 + 2.6 * hash(id + 5.0)) + h * 90.0);
  float s = exp(-d * d * 1500.0) + 0.05 * exp(-d * 18.0);
  return mix(vec3(0.72, 0.68, 1.0), vec3(1.0, 0.86, 0.76), hash(id + 1.7)) * s * tw * ((h - cut) / (1.0 - cut) * 0.8 + 0.3);
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes, p = (gl_FragCoord.xy - uCore * uRes) / uRes.y;
  float r = length(p), R = r / uR;

  // spiral nebula: the field is wound around the Donut, tighter towards the middle
  float wind = 1.5 / (R + 0.42) + (1.0 - uIn) * 1.4;
  vec2 q = rot(wind - uT * 0.045) * p;
  q = q * 2.5 + vec2(3.7, 1.3);
  vec2 warp = vec2(fbm(q + uT * 0.035), fbm(q + vec2(5.2, 1.3) - uT * 0.028));
  float n = fbm(q + warp * 1.9), m = fbm(q * 1.7 - warp * 1.3 + 4.0);
  float cloud = smoothstep(0.34, 0.86, n), wisp = pow(1.0 - abs(2.0 * m - 1.0), 5.0);
  float reach = exp(-R * 0.62) * 1.5 + exp(-R * R * 0.16) * 0.25;

  vec3 blue = vec3(0.16, 0.20, 0.98), violet = vec3(0.42, 0.13, 0.98), pink = vec3(0.98, 0.20, 0.66), amber = vec3(1.0, 0.55, 0.22);
  vec3 hue = mix(blue, violet, smoothstep(0.30, 0.52, warp.x));
  hue = mix(hue, pink, smoothstep(0.46, 0.68, warp.y) * 0.92);
  hue = mix(hue, amber, smoothstep(0.54, 0.74, n) * smoothstep(2.3, 0.9, R) * smoothstep(0.45, 0.8, R) * 0.8);
  vec3 col = mix(vec3(0.020, 0.008, 0.046), vec3(0.008, 0.004, 0.020), smoothstep(0.9, 0.0, uv.y));
  col += hue * cloud * reach * 0.78;
  col += mix(hue, vec3(1.0, 0.82, 0.95), 0.35) * wisp * cloud * reach * 0.62;

  // light coming through the hole and out past the rim
  float a = atan(p.y, p.x);
  float ray = noise(vec2(a * 5.0 / 3.14159 * 2.0 + 20.0, uT * 0.16)) * noise(vec2(a * 17.0 / 3.14159 + 60.0, -uT * 0.11));
  ray *= smoothstep(3.14159, 2.7, abs(a));
  col += mix(violet, pink, 0.4 + 0.4 * sin(a * 2.0 + uT * 0.1)) * pow(ray, 1.6) * exp(-max(R - 0.7, 0.0) * 0.85) * smoothstep(0.55, 1.1, R) * 1.9;
  col += vec3(0.58, 0.26, 1.0) * exp(-pow((R - 0.98) * 2.1, 2.0)) * 0.30;
  col *= mix(1.0, smoothstep(0.0, 0.62, R), 0.55);
  col += vec3(0.62, 0.22, 1.0) * exp(-R * R * 9.0) * (0.30 + 0.06 * sin(uT * 0.9));

  float open = mix(0.82, 1.0, uIn);
  col += orbit(p, 0.36, vec2(1.72, 0.60) * uR * open, 0.050, 0.10, vec3(0.74, 0.66, 1.0));
  col += orbit(p, -0.22, vec2(2.35, 0.82) * uR * open, -0.034, 0.55, vec3(1.0, 0.60, 0.82));
  col += orbit(p, 0.10, vec2(3.25, 1.16) * uR * open, 0.024, 0.80, vec3(0.62, 0.58, 1.0)) * 0.8;

  vec2 sky = rot(uT * 0.006) * p;
  col += stars(sky, 15.0, 0.82) * 1.15 + stars(sky + 4.0, 32.0, 0.84) * 0.9;

  // a shooting star every seven seconds or so
  float slot = floor(uT / 6.8), life = fract(uT / 6.8) * 6.8 / 1.15;
  if (life < 1.0) {
    float side = hash(vec2(slot, 2.0)) < 0.5 ? -1.0 : 1.0;
    vec2 dir = normalize(vec2(side, -0.34 - 0.2 * hash(vec2(slot, 4.0))));
    vec2 from = vec2(-side * (0.75 + 0.3 * hash(vec2(slot, 7.0))), 0.16 + 0.18 * hash(vec2(slot, 9.0)));
    vec2 v = p - (from + dir * life * 1.25);
    float along = dot(v, -dir), across = abs(dot(v, vec2(-dir.y, dir.x)));
    float tail = along > 0.0 ? exp(-along * 9.0) : exp(-along * along * 90000.0);
    col += vec3(0.92, 0.86, 1.0) * tail * exp(-across * 620.0) * sin(life * 3.14159) * 1.7;
  }

  // the copy keeps a quiet field: everything behind it steps back
  vec2 c = vec2((uv.x - 0.5) * uRes.x / uRes.y / uCopy.z, (uv.y - uCopy.x) / uCopy.y);
  col *= 1.0 - 0.80 * exp(-pow(dot(c, c), 1.5));
  col *= mix(1.0, 0.30, smoothstep(uCopy.x - uCopy.y * 0.4, 0.0, uv.y));

  col = 1.0 - exp(-col * 1.25);
  col += (hash(gl_FragCoord.xy + fract(uT)) - 0.5) / 170.0;
  o = vec4(max(col, 0.0), 1.0);
}`;

  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error("closing-sky shader", gl.getShaderInfoLog(s)); return null; }
    return s;
  };
  const vs = compile(gl.VERTEX_SHADER, VS), fs = compile(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(prog, "a");
  gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  ["uRes", "uT", "uIn", "uCore", "uR", "uCopy"].forEach((k) => { U[k] = gl.getUniformLocation(prog, k); });

  // clouds are soft, so the pixel budget is capped instead of following 4K and retina screens all the way up
  const BUDGET = 1.7e6;
  let W = 0, H = 0;
  function size() {
    W = window.innerWidth; H = window.innerHeight;
    const k = Math.min(window.devicePixelRatio || 1, Math.sqrt(BUDGET / (W * H)));
    canvas.width = Math.max(1, Math.round(W * k)); canvas.height = Math.max(1, Math.round(H * k));
    gl.viewport(0, 0, canvas.width, canvas.height);
    shown = -1;
  }

  const copy = document.querySelector(".v89-cta-container");
  let t = 40, last = 0, held = null, shown = -1;
  function draw(p) {
    const mobile = W < 820;
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform1f(U.uT, t);
    gl.uniform1f(U.uIn, p);
    // matches the Donut's own placement in particles.js
    gl.uniform2f(U.uCore, 0.5, mobile ? 0.722 : 0.655);
    gl.uniform1f(U.uR, mobile ? 0.132 : 0.215);
    const box = copy.getBoundingClientRect();
    gl.uniform3f(U.uCopy, 1 - (box.top + box.height / 2) / H, (box.height * 0.62) / H, Math.min(box.width * 0.62, W * 0.62) / H);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const p = document.documentElement.classList.contains("v89-intro-active") ? 0 : window.__v89DonutProgress || 0;
    if (p < 0.003) { if (shown !== 0) { canvas.style.opacity = "0"; shown = 0; } return; }
    // frozen under a dialog, and one still frame for people who asked for less motion
    const still = reduce || !!document.querySelector(".dlg-scrim:not([hidden])");
    if (held !== null) t = held; else if (!still) t += dt;
    if (still && held === null && p === shown) return;
    canvas.style.opacity = p.toFixed(4);
    draw(p);
    shown = p;
  }
  size();
  window.addEventListener("resize", size, { passive: true });
  requestAnimationFrame(frame);
  window.__closingSky = { seek(v) { held = v; } };
})();
