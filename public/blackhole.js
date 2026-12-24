/* Real-time WebGL black hole: Schwarzschild lensing + Doppler-beamed accretion disk.
   Renders at a low internal resolution and adapts quality to keep the page smooth. */
(function initBlackHole() {
  const canvas = document.getElementById("blackHoleCanvas");
  if (!canvas) return;
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "high-performance"
  });
  if (!gl) {
    canvas.parentElement.classList.add("fallback");
    return;
  }

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const VERT = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }";
  const FRAG = `
    precision highp float;
    uniform vec2 uRes;
    uniform vec2 uCenter;
    uniform float uTime;
    uniform int uSteps;

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 345.45));
      p += dot(p, p + 34.345);
      return fract(p.x * p.y);
    }
    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }
    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p = p * 2.03 + 11.7;
        a *= 0.5;
      }
      return v;
    }
    vec3 starfield(vec3 d) {
      float u = atan(d.z, d.x);
      float v = asin(clamp(d.y, -1.0, 1.0));

      float bv = (v - 0.16 + 0.24 * sin(u * 1.3 + 0.6)) * 2.6;
      float band = exp(-bv * bv);
      float neb = fbm(vec2(u * 1.8, v * 2.6) + vec2(3.1, 1.7));
      float neb2 = fbm(vec2(u * 4.2 + 1.7, v * 5.1 - 0.8));

      vec3 base = vec3(0.024, 0.028, 0.082);
      base += vec3(0.16, 0.10, 0.38) * smoothstep(0.42, 0.86, neb) * 0.55;
      base += vec3(0.34, 0.12, 0.42) * smoothstep(0.50, 0.92, neb2) * 0.36;
      base += vec3(0.10, 0.07, 0.26) * band * (0.35 + 0.65 * neb);

      vec2 g = vec2(u * 46.0, v * 70.0);
      vec2 id = floor(g);
      vec2 f = fract(g) - 0.5;
      float h = hash21(id + 3.1);
      vec2 off = (vec2(hash21(id + 7.7), hash21(id + 1.3)) - 0.5) * 0.72;
      float s = smoothstep(0.085, 0.0, length(f - off)) * step(0.915, h);
      s *= 0.70 + 0.30 * sin(uTime * (1.0 + h * 2.5) + h * 40.0);
      vec3 scol = mix(vec3(0.72, 0.82, 1.0), vec3(1.0, 0.86, 0.95), hash21(id + 5.5));
      base += scol * s * 2.2;

      vec2 g2 = g * 1.85 + 4.2;
      vec2 id2 = floor(g2);
      vec2 f2 = fract(g2) - 0.5;
      vec2 off2 = (vec2(hash21(id2 + 2.4), hash21(id2 + 6.8)) - 0.5) * 0.6;
      float hs = hash21(id2 + 9.4);
      float s2 = smoothstep(0.055, 0.0, length(f2 - off2)) * step(0.945, hs);
      s2 *= 0.65 + 0.35 * sin(uTime * (0.8 + hs * 2.0) + hs * 55.0);
      base += vec3(0.86, 0.84, 1.0) * s2 * 1.3;

      return base;
    }

    void main() {
      float mres = min(uRes.x, uRes.y);
      vec2 uv = (gl_FragCoord.xy - uCenter) / mres;

      float st = uTime;
      float ang = 0.12 * sin(st * 0.05);
      float R = 11.5;
      vec3 ro = vec3(sin(ang) * R, 1.15 + 0.22 * sin(st * 0.041 + 1.3), cos(ang) * R);
      vec3 ww = normalize(-ro);
      vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
      vec3 vv = cross(uu, ww);
      vec3 dir = normalize(uv.x * uu + uv.y * vv + 0.55 * ww);

      vec3 pos = ro;
      vec3 vel = dir;
      vec3 hv = cross(pos, vel);
      float h2 = dot(hv, hv);
      vec3 col = vec3(0.0);
      float minR = 100.0;
      bool captured = false;
      float flow = st * 0.55;

      for (int i = 0; i < 120; i++) {
        if (i >= uSteps) break;
        float r2 = dot(pos, pos);
        float r = sqrt(r2);
        minR = min(minR, r);
        if (r < 1.0) { captured = true; break; }
        if (r > 24.0 && dot(pos, vel) > 0.0) break;

        float dt = clamp(0.105 * r, 0.04, 0.42);
        vec3 acc = -1.5 * h2 * pos / (r2 * r2 * r);
        vec3 npos = pos + vel * dt + 0.5 * acc * dt * dt;
        vec3 nvel = vel + acc * dt;

        if (pos.y * npos.y < 0.0) {
          float k = pos.y / (pos.y - npos.y);
          vec3 hit = mix(pos, npos, k);
          float hr = length(hit.xz);
          if (hr > 1.5 && hr < 5.7) {
            float omega = 5.5 / pow(hr, 1.5);
            float ca = cos(flow * omega);
            float sa = sin(flow * omega);
            vec2 q = vec2(hit.x * ca - hit.z * sa, hit.x * sa + hit.z * ca);
            float tw = 1.7 * log(hr);
            float ct = cos(tw);
            float sn = sin(tw);
            vec2 rq = vec2(q.x * ct - q.y * sn, q.x * sn + q.y * ct);

            float n1 = fbm(q * 1.55 + vec2(0.0, hr * 0.55));
            float n2 = fbm(rq * 3.1 + vec2(flow * 0.25, -hr * 0.4));
            float n3 = fbm(rq * 6.5 + vec2(7.3, flow * 0.18));

            float radial = smoothstep(1.5, 1.95, hr) * (1.0 - smoothstep(3.6, 5.7, hr));
            float clumps = n1 * 0.85 + n2 * n2 * 0.9;
            float rings = 0.55 + 0.45 * sin(hr * 9.0 + n1 * 6.0 - flow * 0.8);
            float density = radial * (0.35 + 2.2 * clumps + 0.55 * n3 * rings);

            float heat = clamp(1.0 - (hr - 1.5) / 4.2, 0.0, 1.0);
            vec3 cool = vec3(0.36, 0.13, 0.42);
            vec3 mid = vec3(1.0, 0.48, 0.16);
            vec3 hot = vec3(1.0, 0.94, 0.84);
            vec3 dcol = mix(cool, mid, smoothstep(0.0, 0.55, heat));
            dcol = mix(dcol, hot, smoothstep(0.5, 1.0, heat));

            vec3 tang = normalize(vec3(-hit.z, 0.0, hit.x));
            float beta = min(0.62, sqrt(0.5 / max(hr, 1.5)));
            vec3 toCam = -normalize(nvel);
            float gamma = inversesqrt(1.0 - beta * beta);
            float dopp = 1.0 / (gamma * (1.0 - dot(tang * beta, toCam)));
            dopp *= sqrt(max(0.4, 1.0 - 1.0 / max(hr, 1.5)));
            float boost = clamp(dopp * dopp * dopp, 0.18, 4.2);
            vec3 shift = mix(vec3(1.0, 0.60, 0.36), vec3(1.0, 0.97, 1.0), clamp((dopp - 0.72) * 1.5, 0.0, 1.0));

            col += dcol * shift * density * boost * 1.05;
          }
        }

        pos = npos;
        vel = nvel;
      }

      if (!captured) {
        col += starfield(normalize(vel));
      }
      float pd = (minR - 1.56) * 6.0;
      float ring = exp(-pd * pd);
      col += vec3(1.0, 0.84, 0.64) * ring * (captured ? 0.5 : 0.75);

      float rr = length(uv);
      col += vec3(0.34, 0.20, 0.62) * 0.03 / (0.06 + rr * rr * 7.0) * smoothstep(0.10, 0.32, rr);

      col = vec3(1.0) - exp(-col * 1.35);
      col = pow(max(col, 0.0), vec3(0.94));
      col += (hash21(gl_FragCoord.xy + fract(uTime) * 17.0) - 0.5) / 255.0;
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `;

  function compile(type, src) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn("Black hole shader error:", gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  const vs = compile(gl.VERTEX_SHADER, VERT);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) {
    canvas.parentElement.classList.add("fallback");
    return;
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn("Black hole program error:", gl.getProgramInfoLog(prog));
    canvas.parentElement.classList.add("fallback");
    return;
  }
  gl.useProgram(prog);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(prog, "uRes");
  const uCenter = gl.getUniformLocation(prog, "uCenter");
  const uTime = gl.getUniformLocation(prog, "uTime");
  const uSteps = gl.getUniformLocation(prog, "uSteps");

  document.documentElement.classList.add("bh-webgl");

  const isMobile = () => window.innerWidth <= 700;
  let quality = 1;
  let rafId = 0;
  let lastRender = 0;
  let lastFrameTime = 0;
  let acc = 0;
  let samples = 0;
  let lastAdapt = 0;
  let startedAt = performance.now();
  let contextLost = false;

  function resize() {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const mobile = w <= 700;
    const targetShort = (mobile ? 196 : 328) * quality;
    const scale = targetShort / Math.min(w, h);
    const iw = Math.max(96, Math.round(w * scale));
    const ih = Math.max(96, Math.round(h * scale));
    if (canvas.width !== iw || canvas.height !== ih) {
      canvas.width = iw;
      canvas.height = ih;
    }
    gl.viewport(0, 0, iw, ih);
    const cyFromTop = mobile ? 0.42 : 0.45;
    gl.uniform2f(uRes, iw, ih);
    gl.uniform2f(uCenter, iw * 0.5, ih * (1 - cyFromTop));
    const maxSteps = mobile ? 74 : 108;
    const steps = Math.max(44, Math.round(maxSteps * (0.6 + 0.4 * quality)));
    gl.uniform1i(uSteps, steps);
  }

  function render(now) {
    gl.uniform1f(uTime, reduceMotion ? 0 : (now - startedAt) * 0.001);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function frame(now) {
    rafId = requestAnimationFrame(frame);
    if (contextLost || document.hidden) {
      lastFrameTime = 0;
      return;
    }
    const body = document.body;
    if (body && (body.classList.contains("absorbing") || body.classList.contains("revealing"))) {
      // The absorption overlay covers the screen; skip the heavy shader work.
      lastFrameTime = 0;
      return;
    }
    const mobile = isMobile();
    // ~30 fps is plenty for a slow drifting background and keeps glass/blur UI at 60 fps.
    if (now - lastRender < 32) return;

    if (lastFrameTime) {
      const dt = now - lastFrameTime;
      if (dt > 0 && dt < 260) {
        acc += dt;
        samples++;
      }
    }
    lastFrameTime = now;
    lastRender = now;

    if (samples >= 18) {
      const avg = acc / samples;
      acc = 0;
      samples = 0;
      if (now - lastAdapt > 1000) {
        const slowCut = mobile ? 48 : 44;
        const fastCut = mobile ? 37 : 36;
        if (avg > slowCut && quality > 0.45) {
          quality = Math.max(0.45, quality * 0.84);
          resize();
          lastAdapt = now;
        } else if (avg < fastCut && quality < 1 && now - lastAdapt > 4500) {
          quality = Math.min(1, quality + 0.08);
          resize();
          lastAdapt = now;
        }
      }
    }

    render(now);
  }

  let resizeRaf = 0;
  window.addEventListener("resize", () => {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(resize);
  });
  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    contextLost = true;
    cancelAnimationFrame(rafId);
  });
  canvas.addEventListener("webglcontextrestored", () => {
    contextLost = false;
    lastFrameTime = 0;
    rafId = requestAnimationFrame(frame);
  });
  let hiddenAt = 0;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      hiddenAt = performance.now();
    } else {
      if (hiddenAt) startedAt += performance.now() - hiddenAt;
      hiddenAt = 0;
      lastFrameTime = 0;
    }
  });

  resize();
  if (reduceMotion) {
    render(performance.now());
  } else {
    rafId = requestAnimationFrame(frame);
  }
})();
