import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/*
  FluidBackground: a GPU fluid simulation (stable fluids: advection, curl and vorticity,
  pressure projection) drawn behind the app. Dye in the theme's fluid colours drifts on its
  own and swirls where the pointer moves or clicks.

  - intensity "vivid": the sign-in screens. Strong colour, slow fade, stronger swirls.
  - intensity "calm": behind the CRM. Low opacity and quick fading, so text over it stays legible.

  The canvas never takes pointer events (it listens on window), pauses while the tab is
  hidden, shows a still frame under reduced motion, and leaves the CSS .ambient ground in
  place when WebGL2 or float render targets are unavailable.
*/

type Intensity = "vivid" | "bold" | "calm";

const PRESETS = {
  vivid: {
    opacity: 1,
    simRes: 128,
    dyeRes: 768,
    dyeFade: 0.55,
    velFade: 0.18,
    curl: 26,
    splatForce: 5200,
    radius: 0.0032,
    dyeAmount: 0.6,
    drift: 1,
    emitters: 2,
    ceiling: 1,
    relief: 1,
    saturation: 1.15,
    parallax: 14,
    pressureIters: 18,
    canvasScale: 0.75,
  },
  // Behind the CRM: bold, colourful and always moving, but its brightness is capped so the
  // white text on the translucent glass above it keeps 4.5:1.
  bold: {
    opacity: 1,
    simRes: 96,
    dyeRes: 448,
    dyeFade: 1.05,
    velFade: 0.2,
    curl: 30,
    splatForce: 4600,
    radius: 0.0042,
    dyeAmount: 0.8,
    drift: 1.5,
    emitters: 3,
    ceiling: 0.75,
    relief: 0.3,
    saturation: 1.6,
    parallax: 18,
    pressureIters: 12,
    canvasScale: 0.5,
  },
  calm: {
    opacity: 0.28,
    simRes: 96,
    dyeRes: 384,
    dyeFade: 1.25,
    velFade: 0.35,
    curl: 18,
    splatForce: 2600,
    radius: 0.0045,
    dyeAmount: 0.55,
    drift: 0.6,
    emitters: 2,
    ceiling: 1,
    relief: 1,
    saturation: 1,
    parallax: 0,
    pressureIters: 16,
    canvasScale: 0.5,
  },
} as const;

const VERT = `#version 300 es
in vec2 aPos;
uniform vec2 texel;
out vec2 vUv, vL, vR, vT, vB;
void main() {
  vUv = aPos * 0.5 + 0.5;
  vL = vUv - vec2(texel.x, 0.0);
  vR = vUv + vec2(texel.x, 0.0);
  vT = vUv + vec2(0.0, texel.y);
  vB = vUv - vec2(0.0, texel.y);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv, vL, vR, vT, vB;
out vec4 o;
`;

const FRAG = {
  splat: `${HEAD}
uniform sampler2D uTarget;
uniform float aspect, radius;
uniform vec3 color;
uniform vec2 point;
void main() {
  vec2 p = vUv - point;
  p.x *= aspect;
  vec3 s = exp(-dot(p, p) / radius) * color;
  o = vec4(texture(uTarget, vUv).xyz + s, 1.0);
}`,
  advect: `${HEAD}
uniform sampler2D uVelocity, uSource;
uniform vec2 velTexel;
uniform float dt, fade;
void main() {
  vec2 coord = vUv - dt * texture(uVelocity, vUv).xy * velTexel;
  o = texture(uSource, coord) / (1.0 + fade * dt);
  o.a = 1.0;
}`,
  divergence: `${HEAD}
uniform sampler2D uVelocity;
void main() {
  float L = texture(uVelocity, vL).x;
  float R = texture(uVelocity, vR).x;
  float T = texture(uVelocity, vT).y;
  float B = texture(uVelocity, vB).y;
  vec2 C = texture(uVelocity, vUv).xy;
  if (vL.x < 0.0) L = -C.x;
  if (vR.x > 1.0) R = -C.x;
  if (vT.y > 1.0) T = -C.y;
  if (vB.y < 0.0) B = -C.y;
  o = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
}`,
  curl: `${HEAD}
uniform sampler2D uVelocity;
void main() {
  float L = texture(uVelocity, vL).y;
  float R = texture(uVelocity, vR).y;
  float T = texture(uVelocity, vT).x;
  float B = texture(uVelocity, vB).x;
  o = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0);
}`,
  vorticity: `${HEAD}
uniform sampler2D uVelocity, uCurl;
uniform float curl, dt;
void main() {
  float L = texture(uCurl, vL).x;
  float R = texture(uCurl, vR).x;
  float T = texture(uCurl, vT).x;
  float B = texture(uCurl, vB).x;
  float C = texture(uCurl, vUv).x;
  vec2 f = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
  f /= length(f) + 0.0001;
  f *= curl * C;
  f.y *= -1.0;
  vec2 v = texture(uVelocity, vUv).xy + f * dt;
  o = vec4(clamp(v, -1000.0, 1000.0), 0.0, 1.0);
}`,
  pressure: `${HEAD}
uniform sampler2D uPressure, uDivergence;
void main() {
  float L = texture(uPressure, vL).x;
  float R = texture(uPressure, vR).x;
  float T = texture(uPressure, vT).x;
  float B = texture(uPressure, vB).x;
  float d = texture(uDivergence, vUv).x;
  o = vec4((L + R + B + T - d) * 0.25, 0.0, 0.0, 1.0);
}`,
  gradient: `${HEAD}
uniform sampler2D uPressure, uVelocity;
void main() {
  float L = texture(uPressure, vL).x;
  float R = texture(uPressure, vR).x;
  float T = texture(uPressure, vT).x;
  float B = texture(uPressure, vB).x;
  vec2 v = texture(uVelocity, vUv).xy - vec2(R - L, T - B);
  o = vec4(v, 0.0, 1.0);
}`,
  scale: `${HEAD}
uniform sampler2D uTexture;
uniform float value;
void main() { o = value * texture(uTexture, vUv); }`,
  // Tone-mapped dye with a soft relief light from its gradient: the "smoke" sheen.
  display: `${HEAD}
uniform sampler2D uDye;
uniform float alpha, ceiling, relief, saturation;
void main() {
  vec3 c = texture(uDye, vUv).rgb;
  float dx = length(texture(uDye, vR).rgb) - length(texture(uDye, vL).rgb);
  float dy = length(texture(uDye, vT).rgb) - length(texture(uDye, vB).rgb);
  vec3 n = normalize(vec3(dx, dy, 0.35));
  float light = mix(1.0, clamp(dot(n, normalize(vec3(-0.4, 0.6, 1.0))) + 0.25, 0.75, 1.15), relief);
  c = 1.0 - exp(-c * 1.5);
  // Restore the colour that tone mapping washes out, around constant brightness.
  float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = clamp(mix(vec3(luma), c, saturation), 0.0, 1.0) * ceiling;
  c *= light;
  float a = clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0);
  o = vec4(c, a) * alpha;
}`,
};

type FBO = { tex: WebGLTexture; fbo: WebGLFramebuffer; w: number; h: number };
type DoubleFBO = { read: FBO; write: FBO; w: number; h: number; swap: () => void };

const hexToRgb = (hex: string): [number, number, number] => {
  const m = hex.trim().replace("#", "");
  const n = parseInt(m.length === 3 ? m.replace(/./g, "$&$&") : m, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export function FluidBackground({
  intensity = "calm",
  className,
}: {
  intensity?: Intensity;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const cfg = PRESETS[intensity];
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference: "low-power",
    });
    if (!gl || !gl.getExtension("EXT_color_buffer_float")) {
      canvas.style.display = "none"; // the CSS ambient ground stays visible
      return;
    }
    gl.getExtension("OES_texture_float_linear");

    // ---- programs ----
    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS))
        throw new Error(gl.getShaderInfoLog(sh) ?? "shader");
      return sh;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
    const make = (src: string): Prog => {
      const p = gl.createProgram()!;
      gl.attachShader(p, vs);
      gl.attachShader(p, compile(gl.FRAGMENT_SHADER, src));
      gl.bindAttribLocation(p, 0, "aPos");
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS))
        throw new Error(gl.getProgramInfoLog(p) ?? "link");
      const u: Prog["u"] = {};
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) {
        const name = gl.getActiveUniform(p, i)!.name;
        u[name] = gl.getUniformLocation(p, name);
      }
      return { p, u };
    };
    let P: Record<keyof typeof FRAG, Prog>;
    try {
      P = Object.fromEntries(Object.entries(FRAG).map(([k, src]) => [k, make(src)])) as Record<
        keyof typeof FRAG,
        Prog
      >;
    } catch (e) {
      console.warn("Fluid background disabled:", e);
      canvas.style.display = "none";
      return;
    }

    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    // ---- render targets ----
    const fbo = (w: number, h: number, internal: number, format: number): FBO => {
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, gl.HALF_FLOAT, null);
      const f = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      return { tex, fbo: f, w, h };
    };
    const dfbo = (w: number, h: number, internal: number, format: number): DoubleFBO => {
      const d: DoubleFBO = {
        read: fbo(w, h, internal, format),
        write: fbo(w, h, internal, format),
        w,
        h,
        swap() {
          [d.read, d.write] = [d.write, d.read];
        },
      };
      return d;
    };
    const res = (base: number) => {
      const aspect = gl.drawingBufferWidth / Math.max(1, gl.drawingBufferHeight);
      const lo = Math.round(base);
      const hi = Math.round(base * Math.max(aspect, 1 / aspect));
      return aspect > 1 ? { w: hi, h: lo } : { w: lo, h: hi };
    };

    let velocity: DoubleFBO, dye: DoubleFBO, pressure: DoubleFBO, divergence: FBO, curlT: FBO;
    const small = () => window.innerWidth < 640;
    const build = () => {
      const s = res(cfg.simRes);
      const d = res(small() ? cfg.dyeRes / 2 : cfg.dyeRes);
      velocity = dfbo(s.w, s.h, gl.RG16F, gl.RG);
      pressure = dfbo(s.w, s.h, gl.R16F, gl.RED);
      divergence = fbo(s.w, s.h, gl.R16F, gl.RED);
      curlT = fbo(s.w, s.h, gl.R16F, gl.RED);
      dye = dfbo(d.w, d.h, gl.RGBA16F, gl.RGBA);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.floor(window.innerWidth * dpr * cfg.canvasScale));
      const h = Math.max(1, Math.floor(window.innerHeight * dpr * cfg.canvasScale));
      if (canvas.width === w && canvas.height === h) return false;
      canvas.width = w;
      canvas.height = h;
      return true;
    };
    resize();
    build();

    const draw = (target: FBO | null) => {
      if (target) {
        gl.viewport(0, 0, target.w, target.h);
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
      } else {
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const program = (prog: Prog, texel: [number, number]) => {
      gl.useProgram(prog.p);
      gl.uniform2f(prog.u.texel, texel[0], texel[1]);
      return prog.u;
    };
    const bind = (unit: number, tex: WebGLTexture) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      return unit;
    };

    // ---- colours from the theme ----
    let palette: [number, number, number][] = [];
    const readPalette = () => {
      const cs = getComputedStyle(document.documentElement);
      palette = ["--fluid-1", "--fluid-2", "--fluid-3", "--fluid-4", "--fluid-5"]
        .map((v) => cs.getPropertyValue(v).trim())
        .filter(Boolean)
        .map(hexToRgb);
      if (!palette.length) palette = [hexToRgb("#f0a04b")];
    };
    readPalette();
    const themeWatch = new MutationObserver(readPalette);
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    let colourIndex = 0;
    const nextColour = (amount: number): [number, number, number] => {
      const c = palette[colourIndex++ % palette.length];
      return [c[0] * amount, c[1] * amount, c[2] * amount];
    };

    const splat = (
      x: number,
      y: number,
      dx: number,
      dy: number,
      color: [number, number, number],
      radius: number = cfg.radius,
    ) => {
      const aspect = canvas.width / canvas.height;
      let u = program(P.splat, [1 / velocity.w, 1 / velocity.h]);
      gl.uniform1i(u.uTarget, bind(0, velocity.read.tex));
      gl.uniform1f(u.aspect, aspect);
      gl.uniform2f(u.point, x, y);
      gl.uniform3f(u.color, dx, dy, 0);
      gl.uniform1f(u.radius, radius * (aspect > 1 ? 1 : aspect));
      draw(velocity.write);
      velocity.swap();
      u = program(P.splat, [1 / dye.w, 1 / dye.h]);
      gl.uniform1i(u.uTarget, bind(0, dye.read.tex));
      gl.uniform1f(u.aspect, aspect);
      gl.uniform2f(u.point, x, y);
      gl.uniform3f(u.color, color[0], color[1], color[2]);
      gl.uniform1f(u.radius, radius * (aspect > 1 ? 1 : aspect));
      draw(dye.write);
      dye.swap();
    };

    const step = (dt: number) => {
      const vt: [number, number] = [1 / velocity.w, 1 / velocity.h];
      gl.disable(gl.BLEND);

      let u = program(P.curl, vt);
      gl.uniform1i(u.uVelocity, bind(0, velocity.read.tex));
      draw(curlT);

      u = program(P.vorticity, vt);
      gl.uniform1i(u.uVelocity, bind(0, velocity.read.tex));
      gl.uniform1i(u.uCurl, bind(1, curlT.tex));
      gl.uniform1f(u.curl, cfg.curl);
      gl.uniform1f(u.dt, dt);
      draw(velocity.write);
      velocity.swap();

      u = program(P.divergence, vt);
      gl.uniform1i(u.uVelocity, bind(0, velocity.read.tex));
      draw(divergence);

      u = program(P.scale, vt);
      gl.uniform1i(u.uTexture, bind(0, pressure.read.tex));
      gl.uniform1f(u.value, 0.8);
      draw(pressure.write);
      pressure.swap();

      u = program(P.pressure, vt);
      gl.uniform1i(u.uDivergence, bind(1, divergence.tex));
      for (let i = 0; i < cfg.pressureIters; i++) {
        gl.uniform1i(u.uPressure, bind(0, pressure.read.tex));
        draw(pressure.write);
        pressure.swap();
      }

      u = program(P.gradient, vt);
      gl.uniform1i(u.uPressure, bind(0, pressure.read.tex));
      gl.uniform1i(u.uVelocity, bind(1, velocity.read.tex));
      draw(velocity.write);
      velocity.swap();

      u = program(P.advect, vt);
      gl.uniform2f(u.velTexel, vt[0], vt[1]);
      gl.uniform1i(u.uVelocity, bind(0, velocity.read.tex));
      gl.uniform1i(u.uSource, bind(0, velocity.read.tex));
      gl.uniform1f(u.dt, dt);
      gl.uniform1f(u.fade, cfg.velFade);
      draw(velocity.write);
      velocity.swap();

      u = program(P.advect, [1 / dye.w, 1 / dye.h]);
      gl.uniform2f(u.velTexel, vt[0], vt[1]);
      gl.uniform1i(u.uVelocity, bind(0, velocity.read.tex));
      gl.uniform1i(u.uSource, bind(1, dye.read.tex));
      gl.uniform1f(u.dt, dt);
      gl.uniform1f(u.fade, cfg.dyeFade);
      draw(dye.write);
      dye.swap();
    };

    const render = () => {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const u = program(P.display, [1 / dye.w, 1 / dye.h]);
      gl.uniform1i(u.uDye, bind(0, dye.read.tex));
      gl.uniform1f(u.alpha, 1);
      // Phones show the ribbons larger relative to the text, so they get a lower cap.
      gl.uniform1f(u.ceiling, small() ? cfg.ceiling * 0.8 : cfg.ceiling);
      gl.uniform1f(u.relief, cfg.relief);
      gl.uniform1f(u.saturation, cfg.saturation);
      draw(null);
    };

    // ---- ambient drift: two slow emitters on Lissajous paths keep the fluid moving ----
    let t = Math.random() * 100;
    const emitters = [
      { ax: 0.32, ay: 0.26, fx: 0.11, fy: 0.07, ph: 0 },
      { ax: 0.28, ay: 0.3, fx: 0.08, fy: 0.13, ph: 2.1 },
      { ax: 0.38, ay: 0.22, fx: 0.06, fy: 0.09, ph: 4.2 },
    ].slice(0, cfg.emitters);
    const pos = (e: (typeof emitters)[number], time: number) => [
      0.5 + e.ax * Math.sin(time * e.fx * 6.283 + e.ph),
      0.5 + e.ay * Math.sin(time * e.fy * 6.283 + e.ph * 1.7),
    ];
    let burstIn = 1.5;
    const drift = (dt: number) => {
      t += dt;
      for (const e of emitters) {
        const [x, y] = pos(e, t);
        const [px, py] = pos(e, t - dt);
        const k = cfg.splatForce * 0.9 * cfg.drift;
        splat(
          x,
          y,
          (x - px) * k,
          (y - py) * k,
          nextColour(cfg.dyeAmount * (intensity === "bold" ? 0.08 : 0.045)),
          cfg.radius * 1.6,
        );
      }
      burstIn -= dt;
      if (burstIn <= 0) {
        burstIn = intensity === "calm" ? 4 + Math.random() * 3 : 1.8 + Math.random() * 1.4;
        const x = 0.15 + Math.random() * 0.7;
        const y = 0.15 + Math.random() * 0.7;
        const a = Math.random() * 6.283;
        const f = cfg.splatForce * 0.16 * cfg.drift;
        splat(
          x,
          y,
          Math.cos(a) * f,
          Math.sin(a) * f,
          nextColour(cfg.dyeAmount * 0.6),
          cfg.radius * 2.2,
        );
      }
    };

    // ---- pointer: swirls and colour trails where the pointer moves; a burst on click ----
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Still when the system asks for less motion, or when Settings → Animated background is off.
    const reduce = {
      get matches() {
        return reduceQuery.matches || document.documentElement.dataset.bgMotion === "off";
      },
    };
    const pending: {
      x: number;
      y: number;
      dx: number;
      dy: number;
      c: [number, number, number];
      r: number;
    }[] = [];
    let last: { x: number; y: number } | null = null;
    const toUv = (e: PointerEvent) => ({
      x: e.clientX / window.innerWidth,
      y: 1 - e.clientY / window.innerHeight,
    });
    let tx = 0,
      ty = 0,
      cx = 0,
      cy = 0;
    const onMove = (e: PointerEvent) => {
      tx = (0.5 - e.clientX / window.innerWidth) * cfg.parallax;
      ty = (0.5 - e.clientY / window.innerHeight) * cfg.parallax;
      if (reduce.matches) return;
      const p = toUv(e);
      if (last) {
        const dx = p.x - last.x;
        const dy = p.y - last.y;
        if (Math.abs(dx) + Math.abs(dy) > 0.0005 && pending.length < 24)
          pending.push({
            x: p.x,
            y: p.y,
            dx: dx * cfg.splatForce,
            dy: dy * cfg.splatForce,
            c: nextColour(cfg.dyeAmount * 0.18),
            r: cfg.radius,
          });
      }
      last = p;
    };
    const onDown = (e: PointerEvent) => {
      if (reduce.matches) return;
      const p = toUv(e);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * 6.283;
        const f = cfg.splatForce * 0.12;
        pending.push({
          x: p.x,
          y: p.y,
          dx: Math.cos(a) * f,
          dy: Math.sin(a) * f,
          c: nextColour(cfg.dyeAmount * 0.35),
          r: cfg.radius * 1.4,
        });
      }
      last = p;
    };
    const onLeave = () => (last = null);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("pointerleave", onLeave);

    // ---- loop ----
    let raf = 0;
    let prev = performance.now();
    let running = false;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - prev) / 1000, 1 / 30);
      prev = now;
      if (resize()) build();
      drift(dt);
      while (pending.length) {
        const s = pending.shift()!;
        splat(s.x, s.y, s.dx, s.dy, s.c, s.r);
      }
      step(dt);
      render();
      if (cfg.parallax) {
        const sy = Math.max(-cfg.parallax, Math.min(cfg.parallax, -window.scrollY * 0.04));
        const nx = cx + (tx - cx) * 0.06;
        const ny = cy + (ty + sy - cy) * 0.06;
        // Only touch the style while the layer is still moving.
        if (Math.abs(nx - cx) + Math.abs(ny - cy) > 0.02) {
          cx = nx;
          cy = ny;
          canvas.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0) scale(1.05)`;
        }
      }
    };
    const start = () => {
      if (running || document.hidden) return;
      running = true;
      canvas.dataset.fluid = "running";
      prev = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    // Reduced motion: settle a few seconds of drift into one still frame and stop.
    const still = () => {
      stop();
      canvas.dataset.fluid = "still";
      for (let i = 0; i < 150; i++) {
        drift(1 / 60);
        step(1 / 60);
      }
      render();
    };
    const onVisibility = () => (document.hidden ? stop() : reduce.matches ? null : start());
    const onReduce = () => (reduce.matches ? still() : start());
    document.addEventListener("visibilitychange", onVisibility);
    reduceQuery.addEventListener("change", onReduce);
    const motionWatch = new MutationObserver(onReduce);
    motionWatch.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-bg-motion"],
    });
    const onResize = () => {
      if (reduce.matches && resize()) {
        build();
        still();
      }
    };
    window.addEventListener("resize", onResize);
    if (reduce.matches) still();
    else start();

    return () => {
      stop();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      reduceQuery.removeEventListener("change", onReduce);
      motionWatch.disconnect();
      window.removeEventListener("resize", onResize);
      themeWatch.disconnect();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [intensity]);

  return (
    <canvas
      ref={ref}
      aria-hidden
      data-intensity={intensity}
      className={cn("pointer-events-none fixed inset-0 -z-[1] h-full w-full", className)}
      style={{ opacity: PRESETS[intensity].opacity }}
    />
  );
}
