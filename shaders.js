// ATTENTION ZERO 3D — Lightweight Custom GLSL Shaders & Procedural Textures
window.AZShaders = (function () {
  function createSkyDomeMaterial() {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uTopColor: { value: new THREE.Color(0x050818) },
        uMidColor: { value: new THREE.Color(0x1b1048) },
        uHorizonColor: { value: new THREE.Color(0x006899) },
        uAuroraColor: { value: new THREE.Color(0xb44cff) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uAuroraColor;
        varying vec3 vWorldPos;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash(i);
          float b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0));
          float d = hash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        void main() {
          vec3 d = normalize(vWorldPos);
          float h = clamp(d.y, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.34, h));
          col = mix(col, uTopColor, smoothstep(0.28, 0.92, h));

          // Layered atmospheric nebula clouds
          vec2 nUv = d.xz / (h + 0.45) * 2.2;
          float neb = noise(nUv + vec2(uTime * 0.03, -uTime * 0.02)) * 0.6 +
                      noise(nUv * 2.3 - vec2(uTime * 0.02, uTime * 0.04)) * 0.4;
          col += mix(uHorizonColor, uAuroraColor, neb) * smoothstep(0.05, 0.55, h) * smoothstep(0.95, 0.35, h) * neb * 0.28;

          // Subtle animated aurora ribbons
          float wave = sin(d.x * 6.0 + uTime * 0.38 + neb * 2.0) * cos(d.z * 4.5 - uTime * 0.24);
          float band = smoothstep(0.08, 0.42, h) * smoothstep(0.86, 0.25, h);
          float aurora = smoothstep(0.2, 0.96, wave * 0.5 + 0.5) * band * 0.34;
          col += mix(uAuroraColor, vec3(0.15, 0.9, 1.0), 0.35 * sin(uTime * 0.4 + d.x * 3.0) + 0.35) * aurora;

          // Distant cyber-horizon atmospheric glow along -Z (forward vista)
          vec3 sunDir = normalize(vec3(0.0, 0.14, -1.0));
          float sunDot = max(dot(d, sunDir), 0.0);
          col += uAuroraColor * pow(sunDot, 5.0) * 0.38;
          col += vec3(0.2, 0.92, 1.0) * pow(sunDot, 22.0) * 0.42;

          // Horizon synth ring band
          float horBand = exp(-abs(d.y - 0.02) * 16.0);
          col += mix(uHorizonColor, uAuroraColor, 0.5) * horBand * 0.42;

          // Starfield near zenith
          vec2 starUV = floor((d.xz / (h + 0.32)) * 135.0);
          float st = hash(starUV);
          if (st > 0.996 && h > 0.12) {
            float twinkle = 0.5 + 0.5 * sin(uTime * 3.4 + st * 430.0);
            col += mix(vec3(0.75, 0.92, 1.0), vec3(0.95, 0.78, 1.0), fract(st * 17.0)) * twinkle * smoothstep(0.12, 0.48, h);
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }

  function createEnergyShieldMaterial() {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(0x00e5ff) },
        uColor2: { value: new THREE.Color(0xa855f7) },
        uOpacity: { value: 0.0 },
        uPulse: { value: 0.0 },
      },
      vertexShader: `
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        varying vec3 vLocalPos;
        void main() {
          vLocalPos = position;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vNormalW = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        uniform vec3 uColor2;
        uniform float uOpacity;
        uniform float uPulse;
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        varying vec3 vLocalPos;

        void main() {
          float fresnel = pow(1.0 - abs(dot(normalize(vNormalW), normalize(vViewDir))), 2.4);
          float rings = sin(vLocalPos.y * 18.0 - uTime * 7.0) * 0.5 + 0.5;
          float grid = smoothstep(0.84, 0.98, abs(sin(vLocalPos.x * 11.0 + uTime * 1.5)) * abs(sin(vLocalPos.z * 11.0 - uTime * 1.2)));
          float hex = smoothstep(0.75, 0.98, sin(atan(vLocalPos.z, vLocalPos.x) * 8.0 + vLocalPos.y * 6.0));
          vec3 col = mix(uColor, uColor2, 0.35 + 0.35 * sin(uTime * 3.0 + vLocalPos.y * 2.0));
          float alpha = (fresnel * 1.05 + rings * 0.12 + grid * 0.35 + hex * 0.15 + uPulse * 0.45) * uOpacity;
          gl_FragColor = vec4(col * (1.25 + uPulse * 0.9), clamp(alpha, 0.0, 0.92));
        }
      `,
    });
  }

  function createVolumetricBeamMaterial(colorHex, opacity) {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(colorHex || 0x00e5ff) },
        uOpacity: { value: opacity !== undefined ? opacity : 0.16 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vNormalW = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        void main() {
          float edge = pow(abs(dot(normalize(vNormalW), normalize(vViewDir))), 1.35);
          float vert = smoothstep(0.0, 0.4, vUv.y) * smoothstep(1.0, 0.65, vUv.y);
          float flicker = 0.88 + 0.12 * sin(uTime * 2.4 + vUv.y * 8.0);
          float a = edge * vert * uOpacity * flicker;
          gl_FragColor = vec4(uColor * 1.4, a);
        }
      `,
    });
  }

  function createShockwaveRingMaterial(colorHex) {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color(colorHex || 0xff2e93) },
        uAlpha: { value: 1.0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uAlpha;
        varying vec2 vUv;
        void main() {
          float dist = length(vUv - 0.5) * 2.0;
          float outer = smoothstep(0.76, 0.94, dist) * (1.0 - smoothstep(0.95, 1.0, dist));
          float inner = smoothstep(0.58, 0.88, dist) * (1.0 - smoothstep(0.9, 1.0, dist)) * 0.45;
          vec3 col = mix(uColor, vec3(1.0, 1.0, 1.0), outer * 0.55);
          gl_FragColor = vec4(col * 1.6, (outer + inner) * uAlpha);
        }
      `,
    });
  }

  function createNeonGridFloorMaterial(primaryHex, secondaryHex, baseHex) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPrimary: { value: new THREE.Color(primaryHex || 0x00e5ff) },
        uSecondary: { value: new THREE.Color(secondaryHex || 0xa855f7) },
        uBase: { value: new THREE.Color(baseHex || 0x090b1f) },
        uFogColor: { value: new THREE.Color(0x0b0a24) },
        uFogNear: { value: 30 },
        uFogFar: { value: 145 },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uPrimary;
        uniform vec3 uSecondary;
        uniform vec3 uBase;
        uniform vec3 uFogColor;
        uniform float uFogNear;
        uniform float uFogFar;
        varying vec3 vWorldPos;

        float hash2(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        void main() {
          vec2 p = vWorldPos.xz;
          vec2 grid = abs(fract(p * 0.25 - 0.5) - 0.5) / fwidth(p * 0.25);
          float line = 1.0 - min(min(grid.x, grid.y), 1.0);

          vec2 bigGrid = abs(fract(p * 0.0625 - 0.5) - 0.5) / fwidth(p * 0.0625);
          float bigLine = 1.0 - min(min(bigGrid.x, bigGrid.y), 1.0);

          // Wet reflective puddle shimmer
          float puddle = smoothstep(0.45, 0.85, sin(p.x * 0.17 + 1.2) * cos(p.y * 0.19 - 0.7) * 0.5 + 0.5);
          vec2 cell = floor(p * 0.22);
          float ch = hash2(cell);
          float rt = fract(uTime * (0.45 + ch * 0.35) + ch * 6.28);
          float rippleDist = length(fract(p * 0.22) - 0.5);
          float ripple = smoothstep(0.06, 0.0, abs(rippleDist - rt * 0.42)) * (1.0 - rt) * puddle;

          // Dynamic neon blue/purple wet-asphalt reflection sweep
          float laneGlow = exp(-abs(p.x) * 0.09) * (0.14 + 0.06 * sin(p.y * 0.08 + uTime * 0.9));
          float pulse = 0.65 + 0.35 * sin(length(p) * 0.14 - uTime * 2.4);
          float spec = (0.09 + puddle * 0.12) * (0.5 + 0.5 * sin(p.x * 0.16 + uTime * 0.8) * cos(p.y * 0.16 - uTime * 0.6));

          vec3 col = uBase + spec * mix(uPrimary, uSecondary, 0.5);
          col += uPrimary * laneGlow * 0.55;
          col += uPrimary * line * (0.28 + puddle * 0.18);
          col += uSecondary * bigLine * 0.62 * pulse;
          col += mix(uPrimary, vec3(1.0), 0.35) * ripple * 0.24;

          // Subtle center energy strip highlight on narrow road/bridge
          float strip = smoothstep(0.28, 0.04, abs(p.x)) * (0.55 + 0.45 * sin(p.y * 0.65 + uTime * 4.5));
          col += uPrimary * strip * 0.14;

          float dist = length(cameraPosition - vWorldPos);
          float fogFactor = smoothstep(uFogNear, uFogFar, dist);
          col = mix(col, uFogColor, fogFactor);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      extensions: { derivatives: true },
    });
  }

  function createPortalMaterial(c1, c2) {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uColor1: { value: new THREE.Color(c1 || 0x00e5ff) },
        uColor2: { value: new THREE.Color(c2 || 0xa855f7) },
        uActive: { value: 1.0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor1;
        uniform vec3 uColor2;
        uniform float uActive;
        varying vec2 vUv;
        void main() {
          vec2 uv = vUv * 2.0 - 1.0;
          float r = length(uv);
          float a = atan(uv.y, uv.x);
          float swirl = sin(a * 5.0 + r * 12.0 - uTime * 5.0) * 0.5 + 0.5;
          float ring = smoothstep(0.95, 0.78, r);
          float core = smoothstep(0.65, 0.0, r);
          vec3 col = mix(uColor1, uColor2, swirl);
          col += vec3(1.0) * core * 0.45;
          float alpha = (ring * (0.45 + swirl * 0.55) + core * 0.5) * uActive;
          gl_FragColor = vec4(col * 1.35, clamp(alpha, 0.0, 0.96));
        }
      `,
    });
  }

  // Procedural Building Window Texture
  function makeBuildingTexture(accentHex, secondaryHex) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#0b0e24";
    ctx.fillRect(0, 0, 256, 512);

    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, "rgba(0,0,0,0.0)");
    grad.addColorStop(1, "rgba(0,0,0,0.45)");

    const cols = 8;
    const rows = 20;
    const padX = 8, padY = 7;
    const w = 256 / cols;
    const h = 512 / rows;

    for (let r = 1; r < rows - 1; r++) {
      for (let col = 0; col < cols; col++) {
        const rnd = Math.random();
        if (rnd < 0.34) {
          ctx.fillStyle = rnd < 0.16 ? accentHex : rnd < 0.28 ? secondaryHex : "#d8f6ff";
          ctx.globalAlpha = 0.45 + Math.random() * 0.5;
          ctx.fillRect(col * w + padX * 0.5, r * h + padY * 0.5, w - padX, h - padY);
        } else {
          ctx.fillStyle = "#161d3f";
          ctx.globalAlpha = 0.9;
          ctx.fillRect(col * w + padX * 0.5, r * h + padY * 0.5, w - padX, h - padY);
        }
      }
    }
    ctx.globalAlpha = 1;
    // Neon vertical trim strip
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, 5, 512);
    ctx.fillStyle = secondaryHex;
    ctx.fillRect(251, 0, 5, 512);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 512);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  // Procedural Holographic Billboard Texture
  function makeBillboardTexture(title, subtitle, bg1, bg2, accent) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 512, 256);
    g.addColorStop(0, bg1);
    g.addColorStop(1, bg2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);

    // Subtle scanlines
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    for (let y = 0; y < 256; y += 8) ctx.fillRect(0, y, 512, 2);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 496, 240);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 72px Segoe UI, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = accent;
    ctx.shadowBlur = 24;
    ctx.fillText(title, 256, 108);

    ctx.shadowBlur = 12;
    ctx.fillStyle = accent;
    ctx.font = "800 32px Segoe UI, system-ui, sans-serif";
    ctx.fillText(subtitle, 256, 182);

    const tex = new THREE.CanvasTexture(c);
    return tex;
  }

  // Animated scrolling screen for the giant INFINITE SCROLL boss
  function createBossScreen() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext("2d");
    const tex = new THREE.CanvasTexture(c);

    const cards = [
      { title: "99+ PINGS", color: "#ff2e93" },
      { title: "AUTO-PLAY", color: "#00e5ff" },
      { title: "JUST 1 MORE", color: "#a855f7" },
      { title: "SCROLL ∞", color: "#ffd166" },
      { title: "BREAKING!", color: "#ff3b6b" },
      { title: "WATCH NOW", color: "#22f59d" },
    ];

    function update(t, phase) {
      ctx.fillStyle = phase === 3 ? "#260319" : "#0b0720";
      ctx.fillRect(0, 0, 256, 512);
      const speed = 82 + phase * 58;
      const offset = (t * speed) % 512;
      const cardH = 102;

      for (let i = -1; i < 6; i++) {
        const y = ((i * cardH + offset) % 612) - cardH;
        const card = cards[(Math.abs(i) + phase) % cards.length];
        ctx.fillStyle = "rgba(255,255,255,0.09)";
        ctx.fillRect(16, y + 10, 224, cardH - 18);
        ctx.strokeStyle = card.color;
        ctx.lineWidth = 4;
        ctx.strokeRect(16, y + 10, 224, cardH - 18);
        ctx.fillStyle = card.color;
        ctx.fillRect(28, y + 24, 46, 46);
        // Inner icon pulse
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.fillRect(42, y + 38, 18, 18);
        ctx.fillStyle = "#fff";
        ctx.font = "900 22px Segoe UI, sans-serif";
        ctx.fillText(card.title, 84, y + 48);
        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.fillRect(84, y + 60, 126, 7);
        // Animated progress bar at bottom of feed card
        ctx.fillStyle = card.color;
        const prog = ((t * 0.8 + i * 0.31) % 1) * 204;
        ctx.fillRect(26, y + cardH - 16, prog, 4);
      }

      // Live pulsing badge
      ctx.fillStyle = Math.sin(t * 9) > 0 ? "#ff1e56" : "#ff6b93";
      ctx.fillRect(18, 14, 72, 24);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 13px Segoe UI, sans-serif";
      ctx.fillText("● LIVE ∞", 25, 31);

      // Glitch scanline in phase 2/3
      if (phase >= 2 && Math.sin(t * 23) > 0.65) {
        ctx.fillStyle = "rgba(255,46,147,0.38)";
        ctx.fillRect(0, (t * 430) % 480, 256, 16);
      }
      if (phase === 3 && Math.cos(t * 17) > 0.72) {
        ctx.fillStyle = "rgba(0,229,255,0.32)";
        ctx.fillRect(0, (t * 290 + 120) % 480, 256, 10);
      }
      tex.needsUpdate = true;
    }

    update(0, 1);
    return { texture: tex, update };
  }

  // Reusable soft radial glow texture for pseudo-bloom halos
  const glowCache = {};
  function makeGlowTexture(hexColor) {
    const key = String(hexColor);
    if (glowCache[key]) return glowCache[key];
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    const col = new THREE.Color(hexColor);
    const r = Math.round(col.r * 255);
    const g = Math.round(col.g * 255);
    const b = Math.round(col.b * 255);
    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    grad.addColorStop(0, `rgba(255,255,255,0.95)`);
    grad.addColorStop(0.22, `rgba(${r},${g},${b},0.85)`);
    grad.addColorStop(0.55, `rgba(${r},${g},${b},0.28)`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0.0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    glowCache[key] = tex;
    return tex;
  }

  // Notification badge sprite texture ("99+", "!", "♥", "LIVE")
  function makeBadgeTexture(text, bgHex, borderHex) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 64;
    const ctx = c.getContext("2d");
    ctx.fillStyle = bgHex || "#ff2e5f";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(6, 6, 116, 52, 24);
    else ctx.rect(6, 6, 116, 52);
    ctx.fill();
    ctx.strokeStyle = borderHex || "#ffffff";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 30px Segoe UI, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 64, 34);
    return new THREE.CanvasTexture(c);
  }

  // Glowing translucent sanctuary dome shader
  function createDomeMaterial(colorHex, opacity) {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(colorHex || 0x00e5ff) },
        uOpacity: { value: opacity || 0.22 },
      },
      vertexShader: `
        varying vec3 vLocal;
        void main() {
          vLocal = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec3 vLocal;
        void main() {
          float lat = smoothstep(0.92, 1.0, abs(sin(vLocal.y * 0.65 - uTime * 0.8)));
          float lon = smoothstep(0.94, 1.0, abs(sin(atan(vLocal.z, vLocal.x) * 12.0 + uTime * 0.35)));
          float glow = smoothstep(-2.0, 22.0, vLocal.y) * 0.22;
          float a = (lat * 0.48 + lon * 0.36 + glow) * uOpacity;
          gl_FragColor = vec4(uColor * 1.35, clamp(a, 0.0, 0.65));
        }
      `,
    });
  }

  return {
    createSkyDomeMaterial,
    createEnergyShieldMaterial,
    createVolumetricBeamMaterial,
    createShockwaveRingMaterial,
    createNeonGridFloorMaterial,
    createPortalMaterial,
    createDomeMaterial,
    makeBuildingTexture,
    makeBillboardTexture,
    makeGlowTexture,
    makeBadgeTexture,
    createBossScreen,
  };
})();
