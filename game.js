// ============================================================================
// ATTENTION ZERO 3D — Premium Cinematic 3D Adventure Game (Three.js)
// Complete 5-Zone Campaign: Cyberpunk City -> Social Maze -> Dark Castle ->
// Focus Arena -> Boss Fight: INFINITE SCROLL
// ============================================================================
(function () {
  "use strict";

  // --------------------------------------------------------------------------
  // DOM Cache
  // --------------------------------------------------------------------------
  const $ = (id) => document.getElementById(id);
  const dom = {
    shell: $("game-shell"),
    canvas: $("game-canvas"),
    fxDamage: $("fx-damage"),
    fxLowHp: $("fx-lowhp"),
    fxFocus: $("fx-focus"),
    fxSlowmo: $("fx-slowmo"),
    fxFlash: $("fx-flash"),
    fxPopups: $("fx-popups"),
    waypoint: $("waypoint"),
    wpDist: $("wp-dist"),
    crosshair: $("crosshair"),
    zoneBanner: $("zone-banner"),
    zbKicker: $("zb-kicker"),
    zbTitle: $("zb-title"),
    zbSub: $("zb-sub"),
    toast: $("game-toast"),
    curtain: $("transition-curtain"),

    hud: $("hud"),
    healthVal: $("hud-health-val"),
    healthBar: $("hud-health-bar"),
    focusVal: $("hud-focus-val"),
    focusBar: $("hud-focus-bar"),
    shieldRing: $("shield-ring-progress"),
    shieldStatus: $("shield-status"),
    zoneBadge: $("zone-badge"),
    zoneName: $("zone-name"),
    objectiveText: $("objective-text"),
    missionFill: $("mission-progress-fill"),
    bossHud: $("boss-hud"),
    bossTitle: $("boss-title"),
    bossHpText: $("boss-hp-text"),
    bossHpBar: $("boss-hp-bar"),
    crystals: $("hud-crystals"),
    score: $("hud-score"),
    comboChip: $("combo-chip"),
    comboVal: $("hud-combo"),
    timer: $("hud-timer"),
    btnMuteHud: $("btn-mute-hud"),
    btnPause: $("btn-pause"),
    interactPrompt: $("interact-prompt"),
    interactText: $("interact-text"),

    touchControls: $("touch-controls"),
    touchJoystick: $("touch-joystick"),
    touchStick: $("touch-stick"),
    touchPulse: $("touch-pulse"),
    touchDodge: $("touch-dodge"),
    touchFocus: $("touch-focus"),
    touchJump: $("touch-jump"),

    screenStart: $("screen-start"),
    zoneChips: Array.from(document.querySelectorAll(".zone-chip")),
    btnPlay: $("btn-play"),
    btnControls: $("btn-controls"),
    btnMuteStart: $("btn-mute-start"),
    bestScoreStart: $("best-score-start"),

    screenControls: $("screen-controls"),
    btnControlsBack: $("btn-controls-back"),
    btnControlsPlay: $("btn-controls-play"),

    screenPause: $("screen-pause"),
    pauseZone: $("pause-zone"),
    pauseScore: $("pause-score"),
    pauseTime: $("pause-time"),
    btnResume: $("btn-resume"),
    btnRestartZone: $("btn-restart-zone"),
    btnPauseMenu: $("btn-pause-menu"),

    screenGameover: $("screen-gameover"),
    gameoverSub: $("gameover-sub"),
    gameoverZone: $("gameover-zone"),
    gameoverScore: $("gameover-score"),
    gameoverCrystals: $("gameover-crystals"),
    btnRetry: $("btn-retry"),
    btnGameoverRestart: $("btn-gameover-restart"),
    btnGameoverMenu: $("btn-gameover-menu"),

    screenVictory: $("screen-victory"),
    victoryScore: $("victory-score"),
    victoryTime: $("victory-time"),
    victoryCrystals: $("victory-crystals"),
    victoryRank: $("victory-rank"),
    victoryBest: $("victory-best"),
    btnPlayAgain: $("btn-play-again"),
    btnVictoryMenu: $("btn-victory-menu"),
  };

  // --------------------------------------------------------------------------
  // Constants & Utilities
  // --------------------------------------------------------------------------
  const BEST_KEY = "az3d_best_score";
  const SHIELD_CIRCUMFERENCE = 113.1;
  const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));
  const rand = (min, max) => min + Math.random() * (max - min);
  const formatTime = (sec) => {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  };

  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function dampAngle(a, b, lambda, dt) {
    const diff = wrapAngle(b - a);
    return a + diff * (1 - Math.exp(-lambda * dt));
  }

  function getBestScore() {
    try {
      return parseInt(localStorage.getItem(BEST_KEY) || "0", 10) || 0;
    } catch (_) {
      return 0;
    }
  }

  function setBestScore(val) {
    const best = Math.max(getBestScore(), Math.floor(val));
    try {
      localStorage.setItem(BEST_KEY, String(best));
    } catch (_) {}
    return best;
  }

  // --------------------------------------------------------------------------
  // Shared Scratch Vectors (avoid per-frame allocations)
  // --------------------------------------------------------------------------
  const _v1 = new THREE.Vector3();
  const _v2 = new THREE.Vector3();
  const _v3 = new THREE.Vector3();
  const _dir = new THREE.Vector3();
  const _right = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);

  // --------------------------------------------------------------------------
  // Game State
  // --------------------------------------------------------------------------
  const ZONE_META = [
    {
      name: "CYBERPUNK CITY",
      title: "NEON CYBERPUNK CITY",
      sub: "Activate 2 Focus Terminals & reach the Warp Portal",
      skyTop: 0x050818,
      skyMid: 0x1b1048,
      skyHorizon: 0x006f9e,
      aurora: 0xb44cff,
      fogColor: 0x0a0d26,
      fogDensity: 0.0115,
      gridPrimary: 0x00e5ff,
      gridSecondary: 0xa855f7,
      gridBase: 0x090d22,
      rain: true,
      bounds: { minX: -54, maxX: 54, minZ: -54, maxZ: 54 },
    },
    {
      name: "SOCIAL MAZE",
      title: "SOCIAL MEDIA MAZE",
      sub: "Shatter the distraction loop & unlock 3 Signal Nodes",
      skyTop: 0x0b041c,
      skyMid: 0x2b0e4c,
      skyHorizon: 0x7c1d6f,
      aurora: 0xff2e93,
      fogColor: 0x140826,
      fogDensity: 0.0155,
      gridPrimary: 0xff2e93,
      gridSecondary: 0xa855f7,
      gridBase: 0x0e061d,
      rain: false,
      bounds: { minX: -48, maxX: 48, minZ: -48, maxZ: 48 },
    },
    {
      name: "DARK CASTLE",
      title: "DARK FUTURISTIC CASTLE",
      sub: "Cross the storm bridge & ignite the 3 Citadel Beacons",
      skyTop: 0x040610,
      skyMid: 0x111530,
      skyHorizon: 0x2d1b69,
      aurora: 0x5c7cfa,
      fogColor: 0x080a1c,
      fogDensity: 0.013,
      gridPrimary: 0x5c7cfa,
      gridSecondary: 0x9333ea,
      gridBase: 0x070917,
      rain: true,
      bounds: { minX: -46, maxX: 46, minZ: -58, maxZ: 52 },
    },
    {
      name: "FOCUS ARENA",
      title: "GLOWING FOCUS ARENA",
      sub: "Survive the distraction wave & charge the Core",
      skyTop: 0x051428,
      skyMid: 0x0e2a55,
      skyHorizon: 0x00a8c6,
      aurora: 0x22f59d,
      fogColor: 0x081a34,
      fogDensity: 0.0095,
      gridPrimary: 0x00e5ff,
      gridSecondary: 0x22f59d,
      gridBase: 0x061529,
      rain: false,
      bounds: { minX: -38, maxX: 38, minZ: -38, maxZ: 38 },
    },
    {
      name: "BOSS ARENA",
      title: "INFINITE SCROLL",
      sub: "Collect crystals & press F to fire Focus Beams at the Boss!",
      skyTop: 0x0b0214,
      skyMid: 0x280736,
      skyHorizon: 0x7a0b4c,
      aurora: 0xff2e93,
      fogColor: 0x12041f,
      fogDensity: 0.0085,
      gridPrimary: 0xff2e93,
      gridSecondary: 0x00e5ff,
      gridBase: 0x0c0318,
      rain: true,
      bounds: { minX: -36, maxX: 36, minZ: -36, maxZ: 36 },
    },
  ];

  const state = {
    mode: "menu", // menu | playing | paused | transition | gameover | victory | cutscene
    selectedZone: 0,
    zoneIdx: 0,
    runTime: 0,
    score: 0,
    crystals: 0,
    combo: 0,
    comboTimer: 0,
    rawTime: 0,
    simTime: 0,
    timeScale: 1,
    targetTimeScale: 1,
    slowmoTimer: 0,
    shakeMag: 0,
    damageFlash: 0,
    focusFlash: 0,
    screenFlash: 0,
    bannerTimer: 0,
    toastTimer: 0,
    cutsceneTimer: 0,
    cutsceneType: null,
    missionDone: false,
    missionCurrent: 0,
    missionGoal: 2,
    boss: null,
    victoryPhase: 0,
    zoneStartScore: 0,
    zoneStartCrystals: 0,
    zoneTimeLimit: 0, // optional soft urgency
  };

  // Input state
  const input = {
    keys: Object.create(null),
    yaw: 0, // camera behind player (+Z), looking straight north toward -Z vista!
    pitch: 0.28,
    pointerLocked: false,
    dragging: false,
    lastMouseX: 0,
    lastMouseY: 0,
    jumpBuffer: 0,
    dashPressed: false,
    interactPressed: false,
    touchMoveX: 0,
    touchMoveY: 0,
    isTouch: false,
  };

  // --------------------------------------------------------------------------
  // Three.js Renderer, Scene & Camera
  // --------------------------------------------------------------------------
  let renderer, scene, camera, worldGroup, fxGroup;
  let skyMesh, skyMat, hemiLight, dirLight, fillLight, playerLight, ambientLight;
  let neonLightA, neonLightB;
  let floorMat, rainPoints, motePoints;
  let zoneObj = null;

  // Dynamic entity arrays (cleared on zone load)
  let colliders = []; // { minX, maxX, minZ, maxZ, minY, maxY, isPlatform }
  let crystals = [];
  let terminals = [];
  let enemies = [];
  let projectiles = [];
  let shockwaves = [];
  let beams = [];
  let lightningArcs = [];
  let particles = [];
  let afterimages = [];
  let popups = [];
  let telegraphs = [];
  let envAnimators = [];
  let portal = null;
  let ambientLightningTimer = 2.5;
  const _projVec = new THREE.Vector3();

  // Cached geometries & textures for optimal performance
  const shared = {};

  function initRenderer() {
    renderer = new THREE.WebGLRenderer({
      canvas: dom.canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    if (renderer.outputEncoding !== undefined) {
      renderer.outputEncoding = THREE.sRGBEncoding;
    }

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0a0d26, 0.0115);

    camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.2, 360);
    camera.position.set(0, 8, 22);

    // Sky dome
    skyMat = window.AZShaders.createSkyDomeMaterial();
    skyMesh = new THREE.Mesh(new THREE.SphereGeometry(240, 28, 18), skyMat);
    scene.add(skyMesh);

    // Core lights (kept lean for 60fps)
    ambientLight = new THREE.AmbientLight(0x28346e, 0.65);
    scene.add(ambientLight);

    hemiLight = new THREE.HemisphereLight(0x6bd4ff, 0x261248, 0.9);
    scene.add(hemiLight);

    dirLight = new THREE.DirectionalLight(0xc8e8ff, 1.45);
    dirLight.position.set(32, 56, 26);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 5;
    dirLight.shadow.camera.far = 150;
    const d = 48;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    dirLight.shadow.bias = -0.0007;
    scene.add(dirLight);
    scene.add(dirLight.target);

    // Opposite neon rim fill
    fillLight = new THREE.DirectionalLight(0xa855f7, 0.85);
    fillLight.position.set(-40, 22, -32);
    scene.add(fillLight);

    playerLight = new THREE.PointLight(0x00e5ff, 2.2, 18, 1.8);
    playerLight.position.set(0, 3, 0);
    scene.add(playerLight);

    // Dynamic neon blue & purple sweeping accent lights
    neonLightA = new THREE.PointLight(0x00e5ff, 3.0, 48, 1.5);
    neonLightA.position.set(-16, 8, 8);
    scene.add(neonLightA);

    neonLightB = new THREE.PointLight(0xa855f7, 3.0, 48, 1.5);
    neonLightB.position.set(16, 8, -10);
    scene.add(neonLightB);

    worldGroup = new THREE.Group();
    fxGroup = new THREE.Group();
    scene.add(worldGroup);
    scene.add(fxGroup);

    // Shared geometries
    shared.box = new THREE.BoxGeometry(1, 1, 1);
    shared.crystalGeo = new THREE.OctahedronGeometry(0.55, 0);
    shared.particleGeo = new THREE.OctahedronGeometry(0.18, 0);
    shared.ringGeo = new THREE.PlaneGeometry(1, 1);
    shared.ringGeo.rotateX(-Math.PI / 2);
    shared.orbGeo = new THREE.SphereGeometry(0.42, 12, 10);
    shared.beamGeo = new THREE.CylinderGeometry(1, 1.5, 1, 14, 1, true);

    // Shared procedural textures
    shared.bldgTexA = window.AZShaders.makeBuildingTexture("#00e5ff", "#a855f7");
    shared.bldgTexB = window.AZShaders.makeBuildingTexture("#ff2e93", "#00e5ff");
    shared.bldgTexC = window.AZShaders.makeBuildingTexture("#5c7cfa", "#22f59d");
    shared.badge99 = window.AZShaders.makeBadgeTexture("99+", "#ff1e56", "#ffd166");
    shared.badgeBang = window.AZShaders.makeBadgeTexture("!", "#ff2e63", "#ffffff");
    shared.badgeLive = window.AZShaders.makeBadgeTexture("LIVE", "#a855f7", "#00e5ff");
    shared.badgeHeart = window.AZShaders.makeBadgeTexture("♥", "#ff2e93", "#ffffff");
    shared.glowTex = window.AZShaders.makeGlowTexture(0x00e5ff);

    // Build atmospheric rain & floating motes
    buildWeatherSystems();
    // Build player character
    buildPlayer();
  }

  // --------------------------------------------------------------------------
  // Atmospheric Rain & Floating Glowing Motes
  // --------------------------------------------------------------------------
  const RAIN_COUNT = 750;
  let rainPositions;
  const MOTE_COUNT = 220;
  let motePositions, moteSpeeds;

  function buildWeatherSystems() {
    // Rain streaks using LineSegments for crisp cinematic speed
    rainPositions = new Float32Array(RAIN_COUNT * 2 * 3);
    for (let i = 0; i < RAIN_COUNT; i++) {
      const x = rand(-48, 48);
      const y = rand(0, 38);
      const z = rand(-48, 48);
      const len = rand(1.1, 2.2);
      const idx = i * 6;
      rainPositions[idx] = x;
      rainPositions[idx + 1] = y;
      rainPositions[idx + 2] = z;
      rainPositions[idx + 3] = x - 0.14;
      rainPositions[idx + 4] = y - len;
      rainPositions[idx + 5] = z;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0x7ce8ff,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    rainPoints = new THREE.LineSegments(rainGeo, rainMat);
    rainPoints.frustumCulled = false;
    scene.add(rainPoints);

    // Floating ambient glowing motes
    motePositions = new Float32Array(MOTE_COUNT * 3);
    moteSpeeds = new Float32Array(MOTE_COUNT);
    const moteColors = new Float32Array(MOTE_COUNT * 3);
    const c1 = new THREE.Color(0x00e5ff);
    const c2 = new THREE.Color(0xa855f7);
    const c3 = new THREE.Color(0xff2e93);
    for (let i = 0; i < MOTE_COUNT; i++) {
      motePositions[i * 3] = rand(-55, 55);
      motePositions[i * 3 + 1] = rand(0.6, 20);
      motePositions[i * 3 + 2] = rand(-55, 55);
      moteSpeeds[i] = rand(0.35, 1.3);
      const c = i % 3 === 0 ? c1 : i % 3 === 1 ? c2 : c3;
      moteColors[i * 3] = c.r;
      moteColors[i * 3 + 1] = c.g;
      moteColors[i * 3 + 2] = c.b;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute("position", new THREE.BufferAttribute(motePositions, 3));
    moteGeo.setAttribute("color", new THREE.BufferAttribute(moteColors, 3));
    const moteMat = new THREE.PointsMaterial({
      size: 0.62,
      map: shared.glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    motePoints = new THREE.Points(moteGeo, moteMat);
    motePoints.frustumCulled = false;
    scene.add(motePoints);
  }

  function updateWeather(dt, focusCenter) {
    const showRain = ZONE_META[state.zoneIdx] ? ZONE_META[state.zoneIdx].rain : true;
    rainPoints.visible = showRain;
    if (showRain) {
      const cx = focusCenter.x;
      const cz = focusCenter.z;
      const fall = 38 * dt;
      for (let i = 0; i < RAIN_COUNT; i++) {
        const idx = i * 6;
        let x = rainPositions[idx] - 2.4 * dt;
        let y = rainPositions[idx + 1] - fall;
        let z = rainPositions[idx + 2];
        if (y < 0) {
          y += 38;
          x = cx + rand(-44, 44);
          z = cz + rand(-44, 44);
        }
        if (x < cx - 48) x += 96;
        if (x > cx + 48) x -= 96;
        if (z < cz - 48) z += 96;
        if (z > cz + 48) z -= 96;
        rainPositions[idx] = x;
        rainPositions[idx + 1] = y;
        rainPositions[idx + 2] = z;
        rainPositions[idx + 3] = x - 0.14;
        rainPositions[idx + 4] = y - 1.55;
        rainPositions[idx + 5] = z;
      }
      rainPoints.geometry.attributes.position.needsUpdate = true;
    }

    // Floating glowing motes
    const t = state.rawTime;
    for (let i = 0; i < MOTE_COUNT; i++) {
      const idx = i * 3;
      motePositions[idx] += Math.sin(t * 0.7 + i) * 0.45 * dt;
      motePositions[idx + 1] += moteSpeeds[i] * dt;
      motePositions[idx + 2] += Math.cos(t * 0.6 + i * 1.3) * 0.45 * dt;
      if (motePositions[idx + 1] > 21) {
        motePositions[idx + 1] = 0.5;
        motePositions[idx] = focusCenter.x + rand(-50, 50);
        motePositions[idx + 2] = focusCenter.z + rand(-50, 50);
      }
    }
    motePoints.geometry.attributes.position.needsUpdate = true;
  }

  // --------------------------------------------------------------------------
  // Detailed 3D Student Character
  // --------------------------------------------------------------------------
  const player = {
    group: null,
    bodyGroup: null,
    head: null,
    leftArm: null,
    rightArm: null,
    leftLeg: null,
    rightLeg: null,
    scarfSegs: [],
    packCore: null,
    shieldMesh: null,
    shieldMat: null,
    blobShadow: null,
    hitMaterials: [],
    pos: new THREE.Vector3(0, 0, 26),
    vel: new THREE.Vector3(0, 0, 0),
    radius: 0.55,
    height: 2.05,
    yaw: Math.PI,
    grounded: true,
    coyoteTimer: 0,
    jumpsLeft: 2,
    health: 100,
    maxHealth: 100,
    focus: 65,
    maxFocus: 100,
    invulnTimer: 0,
    hitStagger: 0,
    dashTimer: 0,
    dashCooldown: 0,
    pulseCooldown: 0,
    dashDir: new THREE.Vector3(),
    shieldTimer: 0,
    shieldCooldown: 0,
    shieldPulse: 0,
    walkCycle: 0,
    flipAngle: 0,
    isFlipping: false,
    speedRatio: 0,
    sprinting: false,
    castTimer: 0,
  };

  function buildPlayer() {
    const g = new THREE.Group();
    const body = new THREE.Group();
    g.add(body);

    const matSkin = new THREE.MeshStandardMaterial({ color: 0xf4c7a1, roughness: 0.6 });
    const matHoodie = new THREE.MeshStandardMaterial({
      color: 0x1e2c5c,
      roughness: 0.45,
      metalness: 0.25,
    });
    const matTrim = new THREE.MeshStandardMaterial({
      color: 0x00e5ff,
      emissive: 0x00d9ff,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });
    const matPants = new THREE.MeshStandardMaterial({ color: 0x13172b, roughness: 0.72 });
    const matShoe = new THREE.MeshStandardMaterial({ color: 0xedf6ff, roughness: 0.35 });
    const matHair = new THREE.MeshStandardMaterial({ color: 0x1a1432, roughness: 0.8 });
    const matVisor = new THREE.MeshStandardMaterial({
      color: 0x00e5ff,
      emissive: 0x00e5ff,
      emissiveIntensity: 1.8,
      roughness: 0.1,
      metalness: 0.8,
    });
    const matPack = new THREE.MeshStandardMaterial({
      color: 0x2a1f4f,
      roughness: 0.4,
      metalness: 0.4,
    });
    const matPackCore = new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0xa855f7,
      emissiveIntensity: 2.2,
    });

    player.hitMaterials = [matHoodie, matPants, matPack];

    // Torso (hoodie)
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.88, 0.48), matHoodie);
    torso.position.y = 1.18;
    torso.castShadow = true;
    torso.receiveShadow = true;
    body.add(torso);

    // Neon chest stripe & collar hood
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.08, 0.5), matTrim);
    stripe.position.y = 1.05;
    body.add(stripe);

    const vStripe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.06), matTrim);
    vStripe.position.set(0, 1.32, 0.24);
    body.add(vStripe);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.26, 0.56), matHoodie);
    hood.position.set(0, 1.56, -0.06);
    hood.castShadow = true;
    body.add(hood);

    // Backpack with glowing focus energy core
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.64, 0.28), matPack);
    pack.position.set(0, 1.24, -0.35);
    pack.castShadow = true;
    body.add(pack);

    const packCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), matPackCore);
    packCore.position.set(0, 1.28, -0.5);
    body.add(packCore);
    player.packCore = packCore;

    // Trailing glowing scarf segments for cinematic motion
    player.scarfSegs = [];
    const matScarf = new THREE.MeshStandardMaterial({
      color: 0x00e5ff,
      emissive: 0x00b8ff,
      emissiveIntensity: 1.0,
      roughness: 0.3,
    });
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.24 - i * 0.035, 0.06, 0.24), matScarf);
      seg.position.set(0, 1.5 - i * 0.05, -0.28 - i * 0.22);
      body.add(seg);
      player.scarfSegs.push(seg);
    }

    // Head group
    const head = new THREE.Group();
    head.position.set(0, 1.88, 0);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.52, 0.5), matSkin);
    skull.castShadow = true;
    head.add(skull);

    // Stylized hair + swept crest
    const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.22, 0.56), matHair);
    hairTop.position.set(0, 0.23, -0.02);
    head.add(hairTop);
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.34, 0.16), matHair);
    hairBack.position.set(0, 0.08, -0.24);
    head.add(hairBack);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.36), matHair);
    crest.position.set(0, 0.33, 0.12);
    crest.rotation.x = -0.32;
    head.add(crest);

    // Glowing tech visor/glasses
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.08), matVisor);
    visor.position.set(0, 0.03, 0.24);
    head.add(visor);

    // Glowing headphones
    const hpBand = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 8, 18, Math.PI), matPack);
    hpBand.position.set(0, 0.08, 0);
    head.add(hpBand);
    [-0.31, 0.31].forEach((x) => {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 12), matTrim);
      ear.rotation.z = Math.PI / 2;
      ear.position.set(x, 0.04, 0);
      head.add(ear);
    });

    body.add(head);
    player.head = head;

    // Articulated Arms
    function makeArm(x) {
      const pivot = new THREE.Group();
      pivot.position.set(x, 1.5, 0);
      const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.54, 0.24), matHoodie);
      sleeve.position.y = -0.24;
      sleeve.castShadow = true;
      pivot.add(sleeve);
      const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.26), matTrim);
      cuff.position.y = -0.49;
      pivot.add(cuff);
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), matSkin);
      hand.position.y = -0.6;
      pivot.add(hand);
      body.add(pivot);
      return pivot;
    }
    player.leftArm = makeArm(-0.52);
    player.rightArm = makeArm(0.52);

    // Articulated Legs
    function makeLeg(x) {
      const pivot = new THREE.Group();
      pivot.position.set(x, 0.78, 0);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.62, 0.3), matPants);
      leg.position.y = -0.3;
      leg.castShadow = true;
      pivot.add(leg);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.18, 0.44), matShoe);
      shoe.position.set(0, -0.68, 0.07);
      shoe.castShadow = true;
      pivot.add(shoe);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.46), matTrim);
      sole.position.set(0, -0.75, 0.07);
      pivot.add(sole);
      body.add(pivot);
      return pivot;
    }
    player.leftLeg = makeLeg(-0.2);
    player.rightLeg = makeLeg(0.2);

    // Real-time Fresnel+Hex Energy Shield Dome
    player.shieldMat = window.AZShaders.createEnergyShieldMaterial();
    player.shieldMesh = new THREE.Mesh(new THREE.SphereGeometry(1.75, 24, 18), player.shieldMat);
    player.shieldMesh.position.y = 1.1;
    player.shieldMesh.visible = false;
    g.add(player.shieldMesh);

    // Contact shadow disc (stays on ground underneath player even when jumping)
    const shCanvas = document.createElement("canvas");
    shCanvas.width = 64;
    shCanvas.height = 64;
    const shCtx = shCanvas.getContext("2d");
    const shG = shCtx.createRadialGradient(32, 32, 4, 32, 32, 30);
    shG.addColorStop(0, "rgba(0,0,0,0.62)");
    shG.addColorStop(1, "rgba(0,0,0,0)");
    shCtx.fillStyle = shG;
    shCtx.fillRect(0, 0, 64, 64);
    const blobMat = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(shCanvas),
      transparent: true,
      depthWrite: false,
    });
    const blob = new THREE.Mesh(shared.ringGeo, blobMat);
    blob.scale.set(1.7, 1, 1.7);
    blob.position.y = 0.03;
    scene.add(blob);
    player.blobShadow = blob;

    player.group = g;
    player.bodyGroup = body;
    scene.add(g);
  }

  function resetPlayerAt(x, y, z, yaw) {
    player.pos.set(x, y, z);
    player.vel.set(0, 0, 0);
    player.yaw = yaw !== undefined ? yaw : Math.PI;
    player.grounded = true;
    player.coyoteTimer = 0;
    player.jumpsLeft = 2;
    player.health = player.maxHealth;
    player.focus = Math.max(player.focus, 65);
    player.invulnTimer = 0.6;
    player.hitStagger = 0;
    player.dashTimer = 0;
    player.dashCooldown = 0;
    player.shieldTimer = 0;
    player.shieldCooldown = 0;
    player.shieldPulse = 0;
    player.isFlipping = false;
    player.flipAngle = 0;
    player.castTimer = 0;
    player.bodyGroup.rotation.set(0, 0, 0);
    player.group.position.copy(player.pos);
    player.group.rotation.y = player.yaw;
    // Camera sits at +Z looking toward -Z when yaw=0 (player's visor faces -Z when player.yaw=PI)
    input.yaw = wrapAngle(player.yaw - Math.PI);
    input.pitch = state.zoneIdx === 4 ? 0.22 : 0.28;
    // Snap camera immediately behind player so there's zero spin on zone load
    const snapDist = state.zoneIdx === 4 ? 12.0 : 8.8;
    camera.position.set(
      player.pos.x + Math.sin(input.yaw) * Math.cos(input.pitch) * snapDist,
      Math.max(1.5, player.pos.y + Math.sin(input.pitch) * snapDist + 1.8),
      player.pos.z + Math.cos(input.yaw) * Math.cos(input.pitch) * snapDist
    );
  }

  // --------------------------------------------------------------------------
  // VFX Spawners (Particles, Lightning, Shockwaves, Beams)
  // --------------------------------------------------------------------------
  function spawnBurst(pos, colorHex, count, speed, life, size) {
    const cnt = Math.min(count || 16, 40);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (let i = 0; i < cnt; i++) {
      const m = new THREE.Mesh(shared.particleGeo, mat);
      m.position.copy(pos);
      const s = (size || 1) * rand(0.55, 1.35);
      m.scale.set(s, s, s);
      const theta = Math.random() * Math.PI * 2;
      const phi = rand(-0.35, 1.15);
      const sp = (speed || 7) * rand(0.45, 1.3);
      const vx = Math.cos(theta) * Math.cos(phi) * sp;
      const vy = Math.sin(phi) * sp + 2.2;
      const vz = Math.sin(theta) * Math.cos(phi) * sp;
      fxGroup.add(m);
      particles.push({
        mesh: m,
        mat: i === 0 ? mat : null, // dispose shared mat once via owner
        vx,
        vy,
        vz,
        life: (life || 0.65) * rand(0.65, 1.25),
        maxLife: life || 0.65,
        gravity: 11,
        spin: rand(4, 11),
      });
    }
  }

  function spawnLightningArc(from, to, colorHex, life, jitter) {
    const segs = 10;
    const pts = new Float32Array((segs + 1) * 3);
    const j = jitter !== undefined ? jitter : 0.65;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x = lerp(from.x, to.x, t);
      const y = lerp(from.y, to.y, t);
      const z = lerp(from.z, to.z, t);
      const amp = i === 0 || i === segs ? 0 : Math.sin(t * Math.PI) * j;
      pts[i * 3] = x + rand(-amp, amp);
      pts[i * 3 + 1] = y + rand(-amp, amp);
      pts[i * 3 + 2] = z + rand(-amp, amp);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pts, 3));
    const mat = new THREE.LineBasicMaterial({
      color: colorHex || 0x00e5ff,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const line = new THREE.Line(geo, mat);
    fxGroup.add(line);
    lightningArcs.push({
      line,
      from: from.clone(),
      to: to.clone(),
      jitter: j,
      life: life || 0.28,
      maxLife: life || 0.28,
      segs,
    });
  }

  function spawnShockwave(pos, colorHex, maxRadius, duration, hostile, damage) {
    const mat = window.AZShaders.createShockwaveRingMaterial(colorHex);
    const mesh = new THREE.Mesh(shared.ringGeo, mat);
    mesh.position.set(pos.x, Math.max(0.08, pos.y), pos.z);
    mesh.scale.set(1, 1, 1);
    fxGroup.add(mesh);
    shockwaves.push({
      mesh,
      mat,
      origin: pos.clone(),
      radius: 1.0,
      maxRadius: maxRadius || 16,
      elapsed: 0,
      duration: duration || 1.1,
      hostile: !!hostile,
      damage: damage || 18,
      hitPlayer: false,
    });
  }

  function spawnBeam(from, to, colorHex, radius, life) {
    const dist = from.distanceTo(to);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex || 0x00e5ff,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const geo = new THREE.CylinderGeometry(radius || 0.32, (radius || 0.32) * 1.4, dist, 10, 1, true);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(from).lerp(to, 0.5);
    const dir = _v1.copy(to).sub(from).normalize();
    mesh.quaternion.setFromUnitVectors(_up, dir);
    fxGroup.add(mesh);
    beams.push({ mesh, life: life || 0.38, maxLife: life || 0.38 });
  }

  function triggerShake(amount) {
    state.shakeMag = Math.max(state.shakeMag, amount);
  }

  function triggerSlowMo(duration, scale) {
    state.slowmoTimer = Math.max(state.slowmoTimer, duration || 0.9);
    state.targetTimeScale = scale || 0.28;
    window.AZAudio.slowmo();
  }

  // Projected 3D floating text popup ("+500", "ZAP!", "BLOCKED!")
  function spawnPopup(worldPos, text, colorHex) {
    if (!dom.fxPopups || popups.length > 14) return;
    const el = document.createElement("div");
    el.className = "float-popup";
    el.textContent = text;
    el.style.color = colorHex || "#00e5ff";
    dom.fxPopups.appendChild(el);
    popups.push({
      el,
      pos: worldPos.clone(),
      life: 1.15,
      maxLife: 1.15,
      vy: 2.2,
    });
  }

  // Translucent neon dash afterimage silhouette
  function spawnAfterimage() {
    const mat = new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ghost = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.75, 0.46), mat);
    ghost.position.set(player.pos.x, player.pos.y + 1.0, player.pos.z);
    ghost.rotation.y = player.yaw;
    fxGroup.add(ghost);
    afterimages.push({ mesh: ghost, mat, life: 0.28, maxLife: 0.28 });
  }

  // Ground telegraph warning ring (for lightning strikes)
  function spawnTelegraph(x, z, radius, delay, damage) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.35, radius || 2.8, 28), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.08, z);
    fxGroup.add(ring);
    telegraphs.push({ mesh: ring, mat, pos: new THREE.Vector3(x, 0, z), radius: radius || 2.8, timer: delay || 1.05, maxTimer: delay || 1.05, damage: damage || 18 });
  }

  // Floor glowing guide ribbon leading player sightlines
  function addGuideStrip(parent, x1, z1, x2, z2, colorHex) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex || 0x00e5ff,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.42, len), mat);
    strip.rotation.x = -Math.PI / 2;
    strip.rotation.z = -Math.atan2(dx, dz);
    strip.position.set((x1 + x2) * 0.5, 0.045, (z1 + z2) * 0.5);
    parent.add(strip);
    const phase = Math.random() * Math.PI * 2;
    envAnimators.push((t) => {
      mat.opacity = 0.2 + Math.sin(t * 3.0 + phase) * 0.14;
    });
    return strip;
  }

  // Hovering futuristic neon sky traffic car
  function addHoverCar(parent, y, z, dir, speed, colorHex) {
    const g = new THREE.Group();
    g.position.set(dir > 0 ? -70 : 70, y, z);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.72, 1.5),
      new THREE.MeshBasicMaterial({ color: 0x0f1632 })
    );
    g.add(body);
    const lightMat = new THREE.MeshBasicMaterial({ color: colorHex });
    const strip = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.22, 1.6), lightMat);
    strip.position.y = -0.18;
    g.add(strip);
    const trail = new THREE.Mesh(
      new THREE.PlaneGeometry(8.5, 0.45),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    trail.position.x = -dir * 5.2;
    g.add(trail);
    parent.add(g);
    const offset = rand(0, 140);
    envAnimators.push((t) => {
      const span = 150;
      const x = ((t * speed + offset) % span) - span * 0.5;
      g.position.x = dir > 0 ? x : -x;
      g.position.y = y + Math.sin(t * 2.2 + offset) * 0.25;
    });
  }

  // --------------------------------------------------------------------------
  // Colliders & World Helper Builders
  // --------------------------------------------------------------------------
  function addColliderBox(cx, cy, cz, w, h, d, isPlatform) {
    colliders.push({
      minX: cx - w * 0.5,
      maxX: cx + w * 0.5,
      minY: cy - h * 0.5,
      maxY: cy + h * 0.5,
      minZ: cz - d * 0.5,
      maxZ: cz + d * 0.5,
      isPlatform: !!isPlatform,
    });
  }

  function addSolidBox(parent, x, y, z, w, h, d, mat, castShadow, isPlatform) {
    const m = new THREE.Mesh(shared.box, mat);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    m.castShadow = !!castShadow;
    m.receiveShadow = true;
    parent.add(m);
    addColliderBox(x, y, z, w, h, d, isPlatform);
    return m;
  }

  function addNeonTrim(parent, x, y, z, w, h, d, colorHex) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    const m = new THREE.Mesh(shared.box, mat);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }

  function addVolumetricCone(parent, x, y, z, topR, botR, h, colorHex, opacity) {
    const geo = new THREE.CylinderGeometry(topR, botR, h, 16, 1, true);
    const mat = window.AZShaders.createVolumetricBeamMaterial(colorHex, opacity || 0.14);
    const cone = new THREE.Mesh(geo, mat);
    cone.position.set(x, y, z);
    parent.add(cone);
    envAnimators.push((t) => {
      mat.uniforms.uTime.value = t;
    });
    return cone;
  }

  // Glowing Focus Crystal Collectible
  function spawnCrystal(parent, x, y, z, value) {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const mat = new THREE.MeshStandardMaterial({
      color: 0x7ff9ff,
      emissive: 0x00e5ff,
      emissiveIntensity: 1.9,
      roughness: 0.1,
      metalness: 0.5,
    });
    const core = new THREE.Mesh(shared.crystalGeo, mat);
    g.add(core);

    // Orbiting glow ring
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.045, 6, 20), ringMat);
    ring.rotation.x = Math.PI * 0.35;
    g.add(ring);

    // Soft sprite halo
    const spMat = new THREE.SpriteMaterial({
      map: shared.glowTex,
      color: 0x00e5ff,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(spMat);
    sprite.scale.set(2.3, 2.3, 1);
    g.add(sprite);

    // Orbiting mini-sparkles
    const orbiters = [];
    for (let i = 0; i < 3; i++) {
      const o = new THREE.Mesh(
        shared.particleGeo,
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0x00e5ff : 0xd58aff,
          blending: THREE.AdditiveBlending,
        })
      );
      o.scale.setScalar(0.55);
      g.add(o);
      orbiters.push(o);
    }

    parent.add(g);
    crystals.push({
      group: g,
      core,
      ring,
      orbiters,
      baseY: y,
      phase: Math.random() * Math.PI * 2,
      collected: false,
      value: value || 100,
    });
  }

  // Interactive Focus Terminal
  function spawnTerminal(parent, x, y, z, label) {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x1a2040,
      roughness: 0.4,
      metalness: 0.6,
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.45, 0.5, 8), baseMat);
    base.position.y = 0.25;
    base.receiveShadow = true;
    g.add(base);

    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.2, 0.6), baseMat);
    pillar.position.y = 1.4;
    pillar.castShadow = true;
    g.add(pillar);

    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xff2e93,
      emissive: 0xff2e93,
      emissiveIntensity: 2.2,
      roughness: 0.15,
    });
    const holo = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), coreMat);
    holo.position.y = 3.25;
    g.add(holo);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xff2e93,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.06, 8, 28), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.16;
    g.add(ring);

    const beamMat = window.AZShaders.createVolumetricBeamMaterial(0xff2e93, 0.2);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 1.15, 18, 12, 1, true), beamMat);
    beam.position.y = 9.2;
    g.add(beam);

    parent.add(g);
    addColliderBox(x, y + 1.2, z, 1.1, 2.4, 0.9, false);

    terminals.push({
      group: g,
      holo,
      coreMat,
      ring,
      ringMat,
      beamMat,
      pos: new THREE.Vector3(x, y, z),
      activated: false,
      label: label || "ACTIVATE FOCUS TERMINAL",
    });
  }

  // Glowing Warp Portal
  function spawnPortal(parent, x, y, z) {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const archMat = new THREE.MeshStandardMaterial({
      color: 0x161c3a,
      roughness: 0.35,
      metalness: 0.7,
    });
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.42, 12, 32), archMat);
    outerRing.position.y = 3.6;
    outerRing.castShadow = true;
    g.add(outerRing);

    const trimMat = new THREE.MeshBasicMaterial({ color: 0x4b5563 });
    const trim = new THREE.Mesh(new THREE.TorusGeometry(3.05, 0.1, 8, 32), trimMat);
    trim.position.y = 3.6;
    g.add(trim);

    const swirlMat = window.AZShaders.createPortalMaterial(0x00e5ff, 0xa855f7);
    swirlMat.uniforms.uActive.value = 0.08;
    const swirl = new THREE.Mesh(new THREE.CircleGeometry(3.0, 28), swirlMat);
    swirl.position.y = 3.6;
    g.add(swirl);

    const ped = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 0.4, 16), archMat);
    ped.position.y = 0.2;
    ped.receiveShadow = true;
    g.add(ped);

    const beaconMat = window.AZShaders.createVolumetricBeamMaterial(0x00e5ff, 0.0);
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 3.2, 32, 16, 1, true), beaconMat);
    beacon.position.y = 16;
    g.add(beacon);

    parent.add(g);
    portal = {
      group: g,
      pos: new THREE.Vector3(x, y, z),
      swirlMat,
      trimMat,
      beaconMat,
      outerRing,
      active: false,
      radius: 3.1,
    };
  }

  // Animated 3D Enemies: Notification Monster ("notif") & Social Media Creature ("social")
  function spawnEnemy(parent, type, x, z, patrolRadius, baseY) {
    const g = new THREE.Group();
    const y0 = (baseY || 0) + (type === "social" ? 2.2 : 1.3);
    g.position.set(x, y0, z);

    let bodyMat, eyeMat;
    if (type === "notif") {
      // Aggressive red-pink floating notification cube with glowing "!" badge & horns
      bodyMat = new THREE.MeshStandardMaterial({
        color: 0xff2e63,
        emissive: 0xaa0033,
        emissiveIntensity: 0.9,
        roughness: 0.25,
        metalness: 0.4,
      });
      eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const cube = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.45, 1.25), bodyMat);
      cube.castShadow = true;
      g.add(cube);

      // Badge horn/ping bubble
      const badge = new THREE.Mesh(
        new THREE.SphereGeometry(0.38, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0xffd166 })
      );
      badge.position.set(0.68, 0.68, 0.52);
      g.add(badge);

      // Exclamation eyes
      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.1), eyeMat);
      eyeL.position.set(-0.32, 0.14, 0.65);
      eyeL.rotation.z = -0.25;
      g.add(eyeL);
      const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.1), eyeMat);
      eyeR.position.set(0.32, 0.14, 0.65);
      eyeR.rotation.z = 0.25;
      g.add(eyeR);

      // Orbiting zap spikes
      for (let i = 0; i < 4; i++) {
        const sp = new THREE.Mesh(
          new THREE.ConeGeometry(0.18, 0.58, 5),
          new THREE.MeshBasicMaterial({ color: 0xff5e99 })
        );
        const a = (i / 4) * Math.PI * 2;
        sp.position.set(Math.cos(a) * 1.05, 0, Math.sin(a) * 1.05);
        sp.rotation.z = -Math.cos(a) * 1.2;
        sp.rotation.x = Math.sin(a) * 1.2;
        g.add(sp);
      }
    } else {
      // Social Media Creature: purple swirling eye-orb with flapping holographic feed wings
      bodyMat = new THREE.MeshStandardMaterial({
        color: 0x9333ea,
        emissive: 0x6b21a8,
        emissiveIntensity: 1.0,
        roughness: 0.22,
        metalness: 0.55,
      });
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 1), bodyMat);
      core.castShadow = true;
      g.add(core);

      const iris = new THREE.Mesh(
        new THREE.SphereGeometry(0.34, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0x00e5ff })
      );
      iris.position.z = 0.72;
      g.add(iris);

      const wingMat = new THREE.MeshBasicMaterial({
        color: 0xff2e93,
        transparent: true,
        opacity: 0.7,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const wL = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.72), wingMat);
      wL.position.set(-1.35, 0.15, 0);
      wL.name = "wingL";
      g.add(wL);
      const wR = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.72), wingMat);
      wR.position.set(1.35, 0.15, 0);
      wR.name = "wingR";
      g.add(wR);
    }

    // Floating notification badge sprite ("99+", "!", "LIVE", "♥")
    const badgeTex =
      type === "notif"
        ? Math.random() > 0.45 ? shared.badge99 : shared.badgeBang
        : Math.random() > 0.5 ? shared.badgeLive : shared.badgeHeart;
    const badgeSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: badgeTex, transparent: true, depthWrite: false })
    );
    badgeSprite.scale.set(1.5, 0.75, 1);
    badgeSprite.position.set(0, 1.55, 0);
    g.add(badgeSprite);

    // Floating energy ring underneath
    const aura = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.05, 6, 20),
      new THREE.MeshBasicMaterial({
        color: type === "notif" ? 0xff2e63 : 0xa855f7,
        transparent: true,
        opacity: 0.7,
        blending: THREE.AdditiveBlending,
      })
    );
    aura.rotation.x = Math.PI / 2;
    aura.position.y = -0.85;
    g.add(aura);

    parent.add(g);
    enemies.push({
      type,
      group: g,
      bodyMat,
      home: new THREE.Vector3(x, y0, z),
      pos: g.position,
      patrolRadius: patrolRadius || 7,
      phase: Math.random() * Math.PI * 2,
      hp: type === "social" ? 2 : 1,
      maxHp: type === "social" ? 2 : 1,
      stunTimer: 0,
      shootTimer: rand(1.4, 3.2),
      alerted: false,
      dead: false,
      hitFlash: 0,
      wingL: g.getObjectByName("wingL"),
      wingR: g.getObjectByName("wingR"),
    });
  }

  function spawnProjectile(origin, dir, speed, colorHex, damage, radius, friendly) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex || 0xff2e93,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(shared.orbGeo, mat);
    mesh.position.copy(origin);
    const r = radius || 0.42;
    mesh.scale.setScalar(r / 0.42);
    fxGroup.add(mesh);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: shared.glowTex,
        color: colorHex || 0xff2e93,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.scale.setScalar(r * 4.2);
    mesh.add(halo);

    projectiles.push({
      mesh,
      vel: dir.clone().normalize().multiplyScalar(speed || 15),
      life: 4.5,
      damage: damage || 14,
      radius: r,
      colorHex: colorHex || 0xff2e93,
      friendly: !!friendly,
    });
  }

  // --------------------------------------------------------------------------
  // Zone Clear & Sky/Atmosphere Application
  // --------------------------------------------------------------------------
  function clearGroup(group) {
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
  }

  function applyZoneAtmosphere(meta) {
    skyMat.uniforms.uTopColor.value.setHex(meta.skyTop);
    skyMat.uniforms.uMidColor.value.setHex(meta.skyMid);
    skyMat.uniforms.uHorizonColor.value.setHex(meta.skyHorizon);
    skyMat.uniforms.uAuroraColor.value.setHex(meta.aurora);
    scene.fog.color.setHex(meta.fogColor);
    scene.fog.density = meta.fogDensity;
    fillLight.color.setHex(meta.aurora);
    if (floorMat) {
      floorMat.uniforms.uPrimary.value.setHex(meta.gridPrimary);
      floorMat.uniforms.uSecondary.value.setHex(meta.gridSecondary);
      floorMat.uniforms.uBase.value.setHex(meta.gridBase);
      floorMat.uniforms.uFogColor.value.setHex(meta.fogColor);
    }
  }

  function createFloor(parent, meta, size) {
    floorMat = window.AZShaders.createNeonGridFloorMaterial(
      meta.gridPrimary,
      meta.gridSecondary,
      meta.gridBase
    );
    floorMat.uniforms.uFogColor.value.setHex(meta.fogColor);
    floorMat.uniforms.uFogNear.value = 28;
    floorMat.uniforms.uFogFar.value = 128;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(size || 240, size || 240), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    parent.add(floor);
    return floor;
  }

  // --------------------------------------------------------------------------
  // ZONE 1: NEON CYBERPUNK CITY (Full Polished Playable Level)
  // --------------------------------------------------------------------------
  function buildZoneCyberpunkCity(parent) {
    const meta = ZONE_META[0];
    createFloor(parent, meta, 260);

    // Glowing main avenue lane strips leading from spawn toward terminals & portal
    const laneMat = new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
    });
    const laneL = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 86), laneMat);
    laneL.rotation.x = -Math.PI / 2;
    laneL.position.set(-5.2, 0.04, -6);
    parent.add(laneL);
    const laneR = laneL.clone();
    laneR.position.x = 5.2;
    parent.add(laneR);

    // Center glowing purple divider dashes
    const dashMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
    });
    for (let z = 30; z >= -42; z -= 6.5) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 3.0), dashMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(0, 0.045, z);
      parent.add(dash);
    }

    // Perimeter Neon Skyscrapers (cinematic cyberpunk skyline!)
    const bMats = [shared.bldgTexA, shared.bldgTexB, shared.bldgTexC].map(
      (tex) =>
        new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.42,
          metalness: 0.45,
          emissive: 0x161238,
          emissiveMap: tex,
          emissiveIntensity: 0.72,
        })
    );

    const bldgConfigs = [
      // Left skyline wall
      [-60, -40, 12, 46, 14, 0],
      [-60, -18, 14, 62, 16, 1],
      [-62, 6, 15, 38, 14, 2],
      [-60, 28, 13, 52, 15, 0],
      // Right skyline wall
      [60, -40, 14, 58, 14, 1],
      [60, -16, 13, 44, 15, 0],
      [62, 8, 15, 66, 16, 2],
      [60, 30, 12, 42, 14, 1],
      // Back skyline behind portal
      [-36, -64, 18, 56, 14, 2],
      [-14, -68, 16, 74, 14, 0],
      [14, -68, 16, 68, 14, 1],
      [36, -64, 18, 52, 14, 0],
      // Playable street-side towers (forming awesome neon alleys)
      [-26, 12, 10, 26, 10, 0],
      [26, 12, 10, 30, 10, 1],
      [-28, -22, 12, 34, 12, 2],
      [28, -22, 12, 32, 12, 0],
    ];

    bldgConfigs.forEach(([x, z, w, h, d, ti], idx) => {
      const m = new THREE.Mesh(shared.box, bMats[ti]);
      m.scale.set(w, h, d);
      m.position.set(x, h * 0.5, z);
      m.castShadow = idx >= 12;
      m.receiveShadow = true;
      parent.add(m);
      if (Math.abs(x) < 55 && Math.abs(z) < 56) {
        addColliderBox(x, h * 0.5, z, w, h, d, false);
      }
      // Rooftop neon crown
      const crownColor = ti === 0 ? 0x00e5ff : ti === 1 ? 0xff2e93 : 0xa855f7;
      addNeonTrim(parent, x, h + 0.15, z, w + 0.35, 0.32, d + 0.35, crownColor);
    });

    // Holographic Billboards floating on street towers
    const bb1Tex = window.AZShaders.makeBillboardTexture(
      "ATTENTION",
      "RECLAIM YOUR MIND",
      "#0a153a",
      "#2e0f54",
      "#00e5ff"
    );
    const bb2Tex = window.AZShaders.makeBillboardTexture(
      "99+ PINGS",
      "RESIST THE SCROLL",
      "#360824",
      "#1c0a38",
      "#ff2e93"
    );
    const bb3Tex = window.AZShaders.makeBillboardTexture(
      "FOCUS MODE",
      "ACTIVATE TERMINALS",
      "#0b2338",
      "#120b3d",
      "#22f59d"
    );

    const billboards = [
      { tex: bb1Tex, x: -20.5, y: 12, z: 12, ry: Math.PI / 2 },
      { tex: bb2Tex, x: 20.5, y: 14, z: 12, ry: -Math.PI / 2 },
      { tex: bb3Tex, x: 0, y: 17, z: -56, ry: 0 },
    ];
    billboards.forEach((b, i) => {
      const mat = new THREE.MeshBasicMaterial({
        map: b.tex,
        transparent: true,
        opacity: 0.92,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(13, 6.5), mat);
      mesh.position.set(b.x, b.y, b.z);
      mesh.rotation.y = b.ry;
      parent.add(mesh);
      const baseY = b.y;
      envAnimators.push((t) => {
        mesh.position.y = baseY + Math.sin(t * 1.4 + i * 2) * 0.35;
      });
    });

    // Neon Street Lamps with Volumetric Light Cones!
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0x1e2544,
      roughness: 0.3,
      metalness: 0.8,
    });
    const lampCoords = [
      [-10.5, 22, 0x00e5ff],
      [10.5, 22, 0xa855f7],
      [-10.5, 4, 0xa855f7],
      [10.5, 4, 0x00e5ff],
      [-10.5, -14, 0x00e5ff],
      [10.5, -14, 0xff2e93],
      [-10.5, -32, 0xa855f7],
      [10.5, -32, 0x00e5ff],
    ];
    lampCoords.forEach(([x, z, col]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 8.2, 8), lampMat);
      pole.position.set(x, 4.1, z);
      parent.add(pole);
      const armDir = x < 0 ? 1 : -1;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 0.16), lampMat);
      arm.position.set(x + armDir * 1.0, 8.1, z);
      parent.add(arm);
      const bulb = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 0.14, 0.36),
        new THREE.MeshBasicMaterial({ color: col })
      );
      bulb.position.set(x + armDir * 1.85, 7.98, z);
      parent.add(bulb);
      // Volumetric down-cone
      addVolumetricCone(parent, x + armDir * 1.85, 4.0, z, 0.28, 3.1, 8.0, col, 0.14);
    });

    // Two grand overhead skybeams framing the city skyline
    addVolumetricCone(parent, -26, 26, -34, 0.9, 6.5, 52, 0x00e5ff, 0.08);
    addVolumetricCone(parent, 26, 26, -34, 0.9, 6.5, 52, 0xa855f7, 0.08);

    // Playable Jump Platforms & Neon Bridges
    const platMat = new THREE.MeshStandardMaterial({
      color: 0x161d40,
      roughness: 0.35,
      metalness: 0.6,
    });
    // Left flank platform deck (near Terminal 1)
    addSolidBox(parent, -17, 1.0, -4, 7, 2.0, 7, platMat, true, true);
    addNeonTrim(parent, -17, 2.04, -4, 7.1, 0.12, 7.1, 0x00e5ff);
    // Stepping stones up
    addSolidBox(parent, -11.5, 0.55, 2, 3.2, 1.1, 3.2, platMat, true, true);
    addNeonTrim(parent, -11.5, 1.12, 2, 3.28, 0.08, 3.28, 0xa855f7);

    // Right flank platform deck (near Terminal 2)
    addSolidBox(parent, 17, 1.0, -4, 7, 2.0, 7, platMat, true, true);
    addNeonTrim(parent, 17, 2.04, -4, 7.1, 0.12, 7.1, 0xff2e93);
    addSolidBox(parent, 11.5, 0.55, 2, 3.2, 1.1, 3.2, platMat, true, true);
    addNeonTrim(parent, 11.5, 1.12, 2, 3.28, 0.08, 3.28, 0x00e5ff);

    // Central raised plaza barrier (jumpable low walls & cover pillars)
    addSolidBox(parent, -4.5, 0.85, 6, 3.2, 1.7, 1.2, platMat, true, true);
    addNeonTrim(parent, -4.5, 1.73, 6, 3.26, 0.08, 1.26, 0x00e5ff);
    addSolidBox(parent, 4.5, 0.85, 6, 3.2, 1.7, 1.2, platMat, true, true);
    addNeonTrim(parent, 4.5, 1.73, 6, 3.26, 0.08, 1.26, 0xa855f7);

    // Overhead Neon Gate Arch near Portal
    const archMat = new THREE.MeshStandardMaterial({ color: 0x1a1e3e, metalness: 0.7, roughness: 0.3 });
    addSolidBox(parent, -12, 5.5, -34, 1.6, 11, 1.6, archMat, true, false);
    addSolidBox(parent, 12, 5.5, -34, 1.6, 11, 1.6, archMat, true, false);
    const cross = new THREE.Mesh(new THREE.BoxGeometry(26, 1.2, 1.8), archMat);
    cross.position.set(0, 11.2, -34);
    parent.add(cross);
    addNeonTrim(parent, 0, 10.55, -34, 24.4, 0.18, 1.9, 0x00e5ff);

    // 2 Focus Terminals (primary mission objective!)
    spawnTerminal(parent, -37, 0, -4, "ACTIVATE WEST FOCUS TERMINAL");
    spawnTerminal(parent, 37, 0, -4, "ACTIVATE EAST FOCUS TERMINAL");

    // Glowing floor guide ribbons leading from spawn -> terminals -> portal
    addGuideStrip(parent, 0, 26, -37, -4, 0x00e5ff);
    addGuideStrip(parent, 0, 26, 37, -4, 0xa855f7);
    addGuideStrip(parent, -37, -4, 0, -45, 0x00e5ff);
    addGuideStrip(parent, 37, -4, 0, -45, 0xa855f7);

    // Flying neon sky traffic hover-cars for living cyberpunk atmosphere!
    addHoverCar(parent, 18, -22, 1, 22, 0x00e5ff);
    addHoverCar(parent, 22, -30, -1, 28, 0xff2e93);
    addHoverCar(parent, 16, 4, -1, 20, 0xa855f7);
    addHoverCar(parent, 25, -10, 1, 32, 0xffd166);

    // Decorative & dynamic lightning pylons near center
    const pylonCoords = [
      [-17, 25],
      [17, 25],
    ];
    pylonCoords.forEach(([x, z]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.55, 6.2, 6), archMat);
      p.position.set(x, 3.1, z);
      parent.add(p);
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55, 0),
        new THREE.MeshBasicMaterial({ color: 0x00e5ff })
      );
      orb.position.set(x, 6.7, z);
      parent.add(orb);
      envAnimators.push((t) => {
        orb.rotation.y = t * 2.2;
      });
    });

    // Floating holographic rings in the sky
    for (let i = 0; i < 3; i++) {
      const hr = new THREE.Mesh(
        new THREE.TorusGeometry(8 + i * 3.5, 0.14, 8, 42),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0x00e5ff : 0xa855f7,
          transparent: true,
          opacity: 0.25,
          blending: THREE.AdditiveBlending,
        })
      );
      hr.rotation.x = Math.PI / 2;
      hr.position.set(0, 26 + i * 6, -30);
      parent.add(hr);
      envAnimators.push((t) => {
        hr.rotation.z = t * (0.2 + i * 0.08);
        hr.position.y = 26 + i * 6 + Math.sin(t + i) * 0.8;
      });
    }

    // Collectible Focus Crystals (guiding sightlines from spawn → terminals → portal!)
    const crystalCoords = [
      [0, 1.5, 20],
      [0, 1.5, 13],
      [-7, 1.5, 6],
      [7, 1.5, 6],
      [-17, 3.5, -4],
      [17, 3.5, -4],
      [-28, 1.6, -4],
      [28, 1.6, -4],
      [-15, 1.6, -24],
      [15, 1.6, -24],
      [0, 1.6, -16],
      [0, 1.6, -28],
    ];
    crystalCoords.forEach(([x, y, z]) => spawnCrystal(parent, x, y, z, 100));

    // Enemies: Notification Monsters & Social Media Creatures
    spawnEnemy(parent, "notif", -6, 10, 6, 0);
    spawnEnemy(parent, "notif", -29, -10, 7, 0);
    spawnEnemy(parent, "notif", 29, -10, 7, 0);
    spawnEnemy(parent, "social", 0, -8, 10, 0);
    spawnEnemy(parent, "social", -12, -26, 8, 0);
    spawnEnemy(parent, "social", 12, -26, 8, 0);

    // Warp Portal at North Avenue
    spawnPortal(parent, 0, 0, -45);

    state.missionCurrent = 0;
    state.missionGoal = terminals.length;
    state.missionDone = false;
    resetPlayerAt(0, 0, 30, Math.PI);
  }

  // --------------------------------------------------------------------------
  // ZONE 2: ATMOSPHERIC SOCIAL MEDIA MAZE
  // --------------------------------------------------------------------------
  function buildZoneSocialMaze(parent) {
    const meta = ZONE_META[1];
    createFloor(parent, meta, 220);

    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x1e0d3d,
      emissive: 0x581c87,
      emissiveIntensity: 0.42,
      roughness: 0.35,
      metalness: 0.5,
    });
    const trimPink = 0xff2e93;
    const trimCyan = 0x00e5ff;

    function mazeWall(x, z, w, d, col) {
      addSolidBox(parent, x, 3.6, z, w, 7.2, d, wallMat, true, false);
      addNeonTrim(parent, x, 7.28, z, w + 0.14, 0.16, d + 0.14, col || trimPink);
    }

    // Perimeter maze enclosure
    mazeWall(0, 46, 94, 2.2, trimCyan);
    mazeWall(-46, 0, 2.2, 94, trimPink);
    mazeWall(46, 0, 2.2, 94, trimPink);

    // Clean navigable labyrinth walls (generous 8-12 unit corridors!)
    mazeWall(-22, 24, 26, 2.2, trimPink);
    mazeWall(22, 24, 26, 2.2, trimCyan);
    mazeWall(-12, 8, 2.2, 22, trimCyan);
    mazeWall(12, 8, 2.2, 22, trimPink);
    mazeWall(-28, -6, 18, 2.2, trimPink);
    mazeWall(28, -6, 18, 2.2, trimCyan);
    mazeWall(0, -14, 22, 2.2, trimPink);
    mazeWall(-22, -26, 24, 2.2, trimCyan);
    mazeWall(22, -26, 24, 2.2, trimPink);

    // Jumpable low neon pedestals for verticality
    const platMat = new THREE.MeshStandardMaterial({ color: 0x26104a, roughness: 0.35, metalness: 0.6 });
    addSolidBox(parent, 0, 0.85, 8, 5.5, 1.7, 5.5, platMat, true, true);
    addNeonTrim(parent, 0, 1.74, 8, 5.6, 0.1, 5.6, trimCyan);

    // Holographic Feed Billboards hovering over the maze
    const texA = window.AZShaders.makeBillboardTexture("INFINITE", "KEEP SWIPING", "#26052e", "#120a33", "#ff2e93");
    const texB = window.AZShaders.makeBillboardTexture("99+ LIKES", "STAY TRAPPED", "#0e1538", "#320b4f", "#a855f7");
    const texC = window.AZShaders.makeBillboardTexture("BREAK OUT", "CUT 3 RELAYS", "#0b2436", "#180a3d", "#00e5ff");
    [
      { tex: texA, x: -24, y: 12.5, z: 24, ry: 0 },
      { tex: texB, x: 24, y: 12.5, z: -6, ry: 0 },
      { tex: texC, x: 0, y: 14, z: -42, ry: 0 },
    ].forEach((b, i) => {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(14, 6.5),
        new THREE.MeshBasicMaterial({ map: b.tex, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
      );
      mesh.position.set(b.x, b.y, b.z);
      mesh.rotation.y = b.ry;
      parent.add(mesh);
      envAnimators.push((t) => { mesh.position.y = b.y + Math.sin(t * 1.4 + i) * 0.4; });
    });

    // Volumetric searchlights
    addVolumetricCone(parent, -30, 18, 12, 0.7, 5.5, 36, 0xff2e93, 0.1);
    addVolumetricCone(parent, 30, 18, 12, 0.7, 5.5, 36, 0xa855f7, 0.1);
    addVolumetricCone(parent, 0, 20, -24, 0.8, 6.5, 40, 0x00e5ff, 0.09);

    // 3 Signal Relays (Terminals)
    spawnTerminal(parent, -34, 0, 10, "CUT SIGNAL RELAY 1");
    spawnTerminal(parent, 34, 0, 10, "CUT SIGNAL RELAY 2");
    spawnTerminal(parent, 0, 0, -2, "CUT CENTRAL SIGNAL RELAY");

    // Floor guide ribbons
    addGuideStrip(parent, 0, 34, -34, 10, 0xff2e93);
    addGuideStrip(parent, 0, 34, 34, 10, 0x00e5ff);
    addGuideStrip(parent, 0, -2, 0, -40, 0x00e5ff);

    // Crystals leading through corridors
    [
      [0, 1.5, 30], [-14, 1.5, 32], [14, 1.5, 32], [-26, 1.5, 16], [26, 1.5, 16],
      [0, 3.1, 8], [-24, 1.5, -16], [24, 1.5, -16], [-10, 1.5, -34], [10, 1.5, -34],
    ].forEach(([x, y, z]) => spawnCrystal(parent, x, y, z, 120));

    // Enemies patrolling the maze
    spawnEnemy(parent, "social", -22, 14, 5, 0);
    spawnEnemy(parent, "social", 22, 14, 5, 0);
    spawnEnemy(parent, "notif", -22, -16, 6, 0);
    spawnEnemy(parent, "notif", 22, -16, 6, 0);
    spawnEnemy(parent, "social", 0, -28, 7, 0);

    spawnPortal(parent, 0, 0, -40);
    state.missionCurrent = 0;
    state.missionGoal = terminals.length;
    state.missionDone = false;
    resetPlayerAt(0, 0, 38, Math.PI);
  }

  // --------------------------------------------------------------------------
  // ZONE 3: DARK FUTURISTIC CASTLE
  // --------------------------------------------------------------------------
  function buildZoneDarkCastle(parent) {
    const meta = ZONE_META[2];
    createFloor(parent, meta, 240);

    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x121329,
      roughness: 0.55,
      metalness: 0.6,
    });
    const spireMat = new THREE.MeshStandardMaterial({
      color: 0x181736,
      emissive: 0x2e1065,
      emissiveIntensity: 0.45,
      roughness: 0.4,
      metalness: 0.72,
    });

    // Grand gothic-cyber causeway pillars & overhead arches
    for (let z = 36; z >= -48; z -= 14) {
      addSolidBox(parent, -20, 13, z, 3.2, 26, 3.2, stoneMat, true, false);
      addSolidBox(parent, 20, 13, z, 3.2, 26, 3.2, stoneMat, true, false);
      addNeonTrim(parent, -18.3, 12, z, 0.25, 22, 0.25, 0x7c3aed);
      addNeonTrim(parent, 18.3, 12, z, 0.25, 22, 0.25, 0x00e5ff);

      // Overhead gothic arch bridge
      const arch = new THREE.Mesh(new THREE.BoxGeometry(43, 2.0, 2.6), spireMat);
      arch.position.set(0, 25, z);
      parent.add(arch);

      // Glowing energy braziers flanking the bridge
      [-13, 13].forEach((bx) => {
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 2.2, 6), stoneMat);
        ped.position.set(bx, 1.1, z);
        parent.add(ped);
        const flameCol = bx < 0 ? 0x7c3aed : 0x00e5ff;
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), new THREE.MeshBasicMaterial({ color: flameCol }));
        orb.position.set(bx, 3.0, z);
        parent.add(orb);
        envAnimators.push((t) => { orb.rotation.y = t * 2.5; orb.position.y = 3.0 + Math.sin(t * 3.5 + z) * 0.2; });
        addVolumetricCone(parent, bx, 10, z, 0.4, 3.6, 16, flameCol, 0.08);
      });
    }

    // Towering Twin Fortress Citadel Gates framing the North Portal
    addSolidBox(parent, -24, 22, -54, 14, 44, 10, spireMat, true, false);
    addSolidBox(parent, 24, 22, -54, 14, 44, 10, spireMat, true, false);
    addNeonTrim(parent, -24, 44.3, -54, 14.5, 0.5, 10.5, 0x5c7cfa);
    addNeonTrim(parent, 24, 44.3, -54, 14.5, 0.5, 10.5, 0x5c7cfa);

    const gateBeam = new THREE.Mesh(new THREE.BoxGeometry(36, 4, 8), stoneMat);
    gateBeam.position.set(0, 34, -54);
    parent.add(gateBeam);

    // Bridge jump platforms
    const platMat = new THREE.MeshStandardMaterial({ color: 0x1a1c3d, roughness: 0.38, metalness: 0.65 });
    addSolidBox(parent, 0, 1.1, 14, 8, 2.2, 7, platMat, true, true);
    addNeonTrim(parent, 0, 2.24, 14, 8.1, 0.1, 7.1, 0x00e5ff);
    addSolidBox(parent, -9, 1.5, -14, 6.5, 3.0, 6.5, platMat, true, true);
    addNeonTrim(parent, -9, 3.04, -14, 6.6, 0.1, 6.6, 0x7c3aed);
    addSolidBox(parent, 9, 1.5, -14, 6.5, 3.0, 6.5, platMat, true, true);
    addNeonTrim(parent, 9, 3.04, -14, 6.6, 0.1, 6.6, 0x00e5ff);

    // 3 Citadel Beacons
    spawnTerminal(parent, -14, 0, 2, "IGNITE CITADEL BEACON 1");
    spawnTerminal(parent, 14, 0, 2, "IGNITE CITADEL BEACON 2");
    spawnTerminal(parent, 0, 0, -28, "IGNITE HIGH CITADEL BEACON");

    // Floor guide strips
    addGuideStrip(parent, 0, 42, 0, -48, 0x5c7cfa);
    addGuideStrip(parent, 0, 14, -14, 2, 0x7c3aed);
    addGuideStrip(parent, 0, 14, 14, 2, 0x00e5ff);

    // Crystals
    [
      [0, 1.5, 34], [0, 1.5, 24], [0, 3.5, 14], [-9, 4.3, -14], [9, 4.3, -14],
      [-6, 1.5, -20], [6, 1.5, -20], [0, 1.5, -36], [-8, 1.5, -42], [8, 1.5, -42],
    ].forEach(([x, y, z]) => spawnCrystal(parent, x, y, z, 140));

    // Castle Guardians
    spawnEnemy(parent, "notif", -6, 20, 6, 0);
    spawnEnemy(parent, "social", 6, 8, 7, 0);
    spawnEnemy(parent, "notif", -10, -8, 6, 0);
    spawnEnemy(parent, "social", 10, -20, 7, 0);
    spawnEnemy(parent, "notif", 0, -34, 8, 0);

    spawnPortal(parent, 0, 0, -48);
    state.missionCurrent = 0;
    state.missionGoal = terminals.length;
    state.missionDone = false;
    resetPlayerAt(0, 0, 44, Math.PI);
  }

  // --------------------------------------------------------------------------
  // ZONE 4: GLOWING FOCUS ARENA
  // --------------------------------------------------------------------------
  function buildZoneFocusArena(parent) {
    const meta = ZONE_META[3];
    createFloor(parent, meta, 200);

    // Custom GLSL Glowing Sanctuary Dome enclosing the arena!
    const domeMat = window.AZShaders.createDomeMaterial(0x00e5ff, 0.24);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(42, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52), domeMat);
    parent.add(dome);
    envAnimators.push((t) => { domeMat.uniforms.uTime.value = t; });

    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x0c2444,
      emissive: 0x0088aa,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.72,
    });

    // 8 Radiant Monoliths forming the circular sanctuary (rotated by PI/8 so no pillar blocks spawn sightline)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const px = Math.cos(a) * 37;
      const pz = Math.sin(a) * 37;
      const col = i % 2 === 0 ? 0x00e5ff : 0x22f59d;
      addSolidBox(parent, px, 10, pz, 2.8, 20, 2.8, pillarMat, true, false);
      addNeonTrim(parent, px, 20.3, pz, 3.0, 0.35, 3.0, col);
      addVolumetricCone(parent, Math.cos(a) * 33, 11, Math.sin(a) * 33, 0.5, 4.2, 22, col, 0.1);
    }

    // Center raised sanctuary dais + spinning radiant crystal rings
    addSolidBox(parent, 0, 0.85, 0, 10, 1.7, 10, pillarMat, true, true);
    addNeonTrim(parent, 0, 1.74, 0, 10.2, 0.14, 10.2, 0x22f59d);

    for (let i = 0; i < 2; i++) {
      const hr = new THREE.Mesh(
        new THREE.TorusGeometry(9 + i * 4, 0.16, 8, 42),
        new THREE.MeshBasicMaterial({
          color: i === 0 ? 0x00e5ff : 0x22f59d,
          transparent: true,
          opacity: 0.45,
          blending: THREE.AdditiveBlending,
        })
      );
      hr.position.set(0, 14 + i * 4, 0);
      parent.add(hr);
      envAnimators.push((t) => {
        hr.rotation.x = t * (0.45 + i * 0.2);
        hr.rotation.y = t * 0.3;
      });
    }

    // 3 Sanctuary Beacons
    spawnTerminal(parent, -20, 0, -4, "CHARGE FOCUS CORE 1");
    spawnTerminal(parent, 20, 0, -4, "CHARGE FOCUS CORE 2");
    spawnTerminal(parent, 0, 0, -24, "CHARGE SANCTUARY CORE 3");

    addGuideStrip(parent, 0, 24, -20, -4, 0x00e5ff);
    addGuideStrip(parent, 0, 24, 20, -4, 0x22f59d);
    addGuideStrip(parent, 0, 0, 0, -24, 0x22f59d);

    // Ring of glowing crystals
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      spawnCrystal(parent, Math.cos(a) * 14, 1.5, Math.sin(a) * 14, 150);
    }

    // Distraction Wave Enemies
    spawnEnemy(parent, "notif", -12, 8, 7, 0);
    spawnEnemy(parent, "notif", 12, 8, 7, 0);
    spawnEnemy(parent, "social", -12, -14, 7, 0);
    spawnEnemy(parent, "social", 12, -14, 7, 0);
    spawnEnemy(parent, "social", 0, -18, 9, 0);

    // Portal sits on top of the central radiant dais
    spawnPortal(parent, 0, 1.7, 0);
    state.missionCurrent = 0;
    state.missionGoal = terminals.length;
    state.missionDone = false;
    resetPlayerAt(0, 0, 22, Math.PI);
  }

  // --------------------------------------------------------------------------
  // ZONE 5: CINEMATIC FINAL BOSS ARENA — INFINITE SCROLL
  // --------------------------------------------------------------------------
  function buildInfiniteScrollBoss(parent) {
    const g = new THREE.Group();
    g.position.set(0, 6.8, -14);

    const chassisMat = new THREE.MeshStandardMaterial({
      color: 0x160b2e,
      roughness: 0.22,
      metalness: 0.85,
    });
    const trimMat = new THREE.MeshBasicMaterial({ color: 0xff2e93 });
    const screenObj = window.AZShaders.createBossScreen();

    // Colossal monolith smartphone-titan body
    const body = new THREE.Mesh(new THREE.BoxGeometry(7.8, 12.2, 2.4), chassisMat);
    body.castShadow = true;
    g.add(body);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(8.3, 12.7, 2.0), trimMat);
    frame.position.z = -0.25;
    g.add(frame);

    const screenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 11.0),
      new THREE.MeshBasicMaterial({ map: screenObj.texture })
    );
    screenMesh.position.z = 1.24;
    g.add(screenMesh);

    // Glowing menacing visor eyes & crown
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.78, 0.5), eyeMat);
    eyeL.position.set(-1.7, 7.1, 1.0);
    g.add(eyeL);
    const eyeR = eyeL.clone();
    eyeR.position.x = 1.7;
    g.add(eyeR);

    const crown = new THREE.Mesh(
      new THREE.TorusGeometry(4.8, 0.24, 10, 32),
      new THREE.MeshBasicMaterial({ color: 0xa855f7 })
    );
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 6.6;
    g.add(crown);

    // Giant rotating gyroscope energy rings
    const gyro1 = new THREE.Mesh(
      new THREE.TorusGeometry(8.4, 0.18, 10, 48),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
    );
    g.add(gyro1);

    const gyro2 = new THREE.Mesh(
      new THREE.TorusGeometry(9.8, 0.15, 10, 48),
      new THREE.MeshBasicMaterial({ color: 0xff2e93, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending })
    );
    gyro2.rotation.y = Math.PI / 3;
    g.add(gyro2);

    // Articulated floating reel-claw arms
    function makeBossArm(side) {
      const arm = new THREE.Group();
      arm.position.set(side * 7.2, 0.8, 1.2);
      const wheel = new THREE.Mesh(
        new THREE.TorusGeometry(2.0, 0.5, 10, 20),
        new THREE.MeshStandardMaterial({
          color: 0x26124d,
          emissive: side < 0 ? 0x00e5ff : 0xff2e93,
          emissiveIntensity: 0.8,
          metalness: 0.78,
        })
      );
      arm.add(wheel);
      const fist = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.45, 0),
        new THREE.MeshBasicMaterial({ color: side < 0 ? 0x00e5ff : 0xff2e93 })
      );
      fist.position.set(0, -1.9, 1.3);
      arm.add(fist);
      g.add(arm);
      return arm;
    }
    const armL = makeBossArm(-1);
    const armR = makeBossArm(1);

    // Boss core point light + soft glow halo sprite
    const coreLight = new THREE.PointLight(0xff2e93, 5.0, 46, 1.3);
    coreLight.position.set(0, 0, 6);
    g.add(coreLight);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: shared.glowTex,
        color: 0xff2e93,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.scale.set(22, 22, 1);
    halo.position.z = -1.2;
    g.add(halo);

    parent.add(g);
    state.boss = {
      group: g,
      screenObj,
      trimMat,
      eyeMat,
      gyro1,
      gyro2,
      armL,
      armR,
      coreLight,
      hp: 100,
      maxHp: 100,
      phase: 1,
      attackTimer: 2.4,
      attackIndex: 0,
      slamAnim: 0,
      hurtFlash: 0,
      crystalSpawnTimer: 4.5,
      defeated: false,
    };
  }

  function buildZoneBossArena(parent) {
    const meta = ZONE_META[4];
    createFloor(parent, meta, 200);

    const colMat = new THREE.MeshStandardMaterial({
      color: 0x1b0d30,
      emissive: 0x7e22ce,
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.8,
    });

    // 10 Colossal Monolith Pillars ringing the Final Arena
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const px = Math.cos(a) * 38;
      const pz = Math.sin(a) * 38;
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 28, 3.2), colMat);
      pillar.position.set(px, 14, pz);
      parent.add(pillar);
      const col = i % 2 === 0 ? 0xff2e93 : 0x00e5ff;
      addNeonTrim(parent, px, 28.3, pz, 3.4, 0.35, 3.4, col);
      if (i % 2 === 0) addVolumetricCone(parent, Math.cos(a) * 34, 14, Math.sin(a) * 34, 0.8, 5.2, 28, col, 0.1);
    }

    // Starting Focus Energy Crystals to blast INFINITE SCROLL
    spawnCrystal(parent, -14, 1.5, 12, 200);
    spawnCrystal(parent, 14, 1.5, 12, 200);
    spawnCrystal(parent, 0, 1.5, 6, 200);

    buildInfiniteScrollBoss(parent);
    state.missionCurrent = 0;
    state.missionGoal = 1;
    state.missionDone = false;
    state.victoryPhase = 0;
    resetPlayerAt(0, 0, 26, Math.PI);
    dom.bossHud.classList.remove("hidden");
  }

  // --------------------------------------------------------------------------
  // Load Zone
  // --------------------------------------------------------------------------
  function loadZone(idx, resetScore) {
    state.zoneIdx = clamp(idx, 0, ZONE_META.length - 1);
    const meta = ZONE_META[state.zoneIdx];

    if (resetScore) {
      state.score = 0;
      state.crystals = 0;
      state.runTime = 0;
      state.combo = 0;
      state.comboTimer = 0;
    }
    state.zoneStartScore = state.score;
    state.zoneStartCrystals = state.crystals;

    clearGroup(worldGroup);
    clearGroup(fxGroup);
    popups.forEach((p) => p.el.remove());
    popups = [];
    afterimages = [];
    telegraphs = [];
    colliders = [];
    crystals = [];
    terminals = [];
    enemies = [];
    projectiles = [];
    shockwaves = [];
    beams = [];
    lightningArcs = [];
    particles = [];
    envAnimators = [];
    portal = null;
    state.boss = null;
    state.missionDone = false;

    applyZoneAtmosphere(meta);

    if (state.zoneIdx === 0) buildZoneCyberpunkCity(worldGroup);
    else if (state.zoneIdx === 1) buildZoneSocialMaze(worldGroup);
    else if (state.zoneIdx === 2) buildZoneDarkCastle(worldGroup);
    else if (state.zoneIdx === 3) buildZoneFocusArena(worldGroup);
    else buildZoneBossArena(worldGroup);

    dom.zoneBadge.textContent = `ZONE ${state.zoneIdx + 1}`;
    dom.zoneName.textContent = meta.name;
    dom.bossHud.classList.toggle("hidden", state.zoneIdx !== 4);
    const objBox = $("objective-box");
    if (objBox) objBox.classList.toggle("hidden", state.zoneIdx === 4);
    updateHUD();
    if (state.mode === "playing") {
      showZoneBanner(`ZONE 0${state.zoneIdx + 1}`, meta.title, meta.sub);
      window.AZAudio.startMusic(state.zoneIdx);
    } else {
      dom.zoneBanner.classList.remove("show");
      state.bannerTimer = 0;
    }
  }

  // --------------------------------------------------------------------------
  // UI Helpers
  // --------------------------------------------------------------------------
  function showScreen(active) {
    [
      dom.screenStart,
      dom.screenControls,
      dom.screenPause,
      dom.screenGameover,
      dom.screenVictory,
    ].forEach((s) => s.classList.add("hidden"));
    if (active) active.classList.remove("hidden");
  }

  function showZoneBanner(kicker, title, sub) {
    dom.zbKicker.textContent = kicker;
    dom.zbTitle.textContent = title;
    dom.zbSub.textContent = sub;
    dom.zoneBanner.classList.add("show");
    state.bannerTimer = 3.2;
  }

  function showToast(msg) {
    dom.toast.textContent = msg;
    dom.toast.classList.add("show");
    state.toastTimer = 2.4;
  }

  function setCinema(on) {
    dom.shell.classList.toggle("cinema-active", !!on);
  }

  function updateMuteLabels() {
    const muted = window.AZAudio.isMuted();
    dom.btnMuteHud.textContent = muted ? "🔇" : "🔊";
    dom.btnMuteStart.textContent = muted ? "🔇 SOUND: OFF" : "🔊 SOUND: ON";
  }

  function updateHUD() {
    const hpPct = clamp((player.health / player.maxHealth) * 100, 0, 100);
    const fPct = clamp((player.focus / player.maxFocus) * 100, 0, 100);
    dom.healthVal.textContent = Math.ceil(player.health);
    dom.healthBar.style.width = `${hpPct}%`;
    dom.focusVal.textContent = `${Math.round(fPct)}%`;
    dom.focusBar.style.width = `${fPct}%`;

    // Shield ring radial cooldown
    const maxCd = 3.4;
    const readyRatio =
      player.shieldTimer > 0
        ? 1
        : player.shieldCooldown > 0
        ? clamp(1 - player.shieldCooldown / maxCd, 0, 1)
        : 1;
    dom.shieldRing.style.strokeDashoffset = String(SHIELD_CIRCUMFERENCE * (1 - readyRatio));
    if (player.shieldTimer > 0) {
      dom.shieldStatus.textContent = "ACTIVE!";
      dom.shieldStatus.style.color = "#00e5ff";
      dom.shieldRing.style.stroke = "#00e5ff";
    } else if (player.shieldCooldown > 0) {
      dom.shieldStatus.textContent = `${player.shieldCooldown.toFixed(1)}s`;
      dom.shieldStatus.style.color = "#a855f7";
      dom.shieldRing.style.stroke = "#a855f7";
    } else {
      dom.shieldStatus.textContent = state.zoneIdx === 4 && player.focus >= 25 ? "BEAM!" : "READY";
      dom.shieldStatus.style.color = state.zoneIdx === 4 && player.focus >= 25 ? "#ffd166" : "#22f59d";
      dom.shieldRing.style.stroke = state.zoneIdx === 4 && player.focus >= 25 ? "#ffd166" : "#00e5ff";
    }

    dom.crystals.textContent = `◆ ${state.crystals}`;
    dom.score.textContent = Math.floor(state.score).toLocaleString();
    dom.timer.textContent = formatTime(state.runTime);
    if (dom.comboChip && dom.comboVal) {
      dom.comboChip.classList.toggle("hidden", state.combo < 2);
      dom.comboVal.textContent = `x${state.combo}`;
    }

    if (state.missionDone) {
      dom.objectiveText.textContent = "✨ Enter the glowing WARP PORTAL!";
      dom.missionFill.style.width = "100%";
    } else {
      dom.objectiveText.textContent = `Activate Focus Terminals (${state.missionCurrent}/${state.missionGoal})`;
      dom.missionFill.style.width = `${(state.missionCurrent / Math.max(1, state.missionGoal)) * 100}%`;
    }
  }

  // --------------------------------------------------------------------------
  // Player Actions: Jump, Dodge, Interact / Energy Shield & Lightning Surge
  // --------------------------------------------------------------------------
  function tryJump() {
    if (state.mode !== "playing") return;
    if (player.grounded || player.coyoteTimer > 0) {
      player.vel.y = 13.6;
      player.grounded = false;
      player.coyoteTimer = 0;
      player.jumpsLeft = 1;
      spawnBurst(player.pos, 0x00e5ff, 8, 4.2, 0.35, 0.65);
      window.AZAudio.jump(false);
    } else if (player.jumpsLeft > 0) {
      player.vel.y = 12.8;
      player.jumpsLeft = 0;
      player.isFlipping = true;
      player.flipAngle = 0;
      spawnShockwave(new THREE.Vector3(player.pos.x, player.pos.y + 0.15, player.pos.z), 0x00e5ff, 3.6, 0.36, false, 0);
      spawnBurst(player.pos, 0xa855f7, 12, 5.5, 0.42, 0.72);
      window.AZAudio.jump(true);
    }
  }

  function tryDash() {
    if (state.mode !== "playing") return;
    if (player.dashCooldown > 0 || player.dashTimer > 0) return;

    const move = getMoveVector();
    if (move.lengthSq() > 0.01) {
      player.dashDir.copy(move).normalize();
    } else {
      player.dashDir.set(Math.sin(player.yaw), 0, Math.cos(player.yaw));
    }
    player.yaw = Math.atan2(player.dashDir.x, player.dashDir.z);
    player.dashTimer = 0.22;
    player.dashCooldown = 0.85;
    player.invulnTimer = Math.max(player.invulnTimer, 0.32);
    spawnAfterimage();
    spawnBurst(
      new THREE.Vector3(player.pos.x, player.pos.y + 1.0, player.pos.z),
      0x00e5ff,
      14,
      6.5,
      0.38,
      0.75
    );
    window.AZAudio.dash();
  }

  // Active Ranged Combat: Auto-aimed Focus Pulse Bolt (E / LMB / Touch BOLT)
  function tryFocusPulse() {
    if (state.mode !== "playing" || player.pulseCooldown > 0) return;
    player.pulseCooldown = 0.28;
    player.castTimer = 0.22;

    const origin = new THREE.Vector3(player.pos.x, player.pos.y + 1.35, player.pos.z);
    const camFwd = _v1.set(-Math.sin(input.yaw), -0.06, -Math.cos(input.yaw)).normalize();
    let bestTarget = null;
    let bestScore = Infinity;

    for (const e of enemies) {
      if (e.dead) continue;
      const d = e.pos.distanceTo(origin);
      if (d > 34) continue;
      const toE = _v2.copy(e.pos).sub(origin).normalize();
      const align = toE.dot(camFwd);
      if (align > 0.25 || d < 12) {
        const sc = d - align * 12;
        if (sc < bestScore) {
          bestScore = sc;
          bestTarget = e.pos;
        }
      }
    }
    if (!bestTarget && state.boss && !state.boss.defeated) {
      bestTarget = state.boss.group.position;
    }

    const dir = bestTarget
      ? _v3.copy(bestTarget).sub(origin).normalize()
      : camFwd.clone();
    if (bestTarget) {
      player.yaw = Math.atan2(dir.x, dir.z);
    }
    spawnProjectile(origin, dir, 34, 0x00f0ff, 1, 0.36, true);
    spawnBurst(origin, 0x00e5ff, 6, 4.5, 0.22, 0.48);
    window.AZAudio.pulse();
  }

  function findNearbyTerminal() {
    for (const term of terminals) {
      if (term.activated) continue;
      if (term.pos.distanceTo(player.pos) < 4.4) return term;
    }
    return null;
  }

  function triggerInteractOrShield() {
    if (state.mode !== "playing") return;

    // 1. Check nearby unactivated Focus Terminal first
    const term = findNearbyTerminal();
    if (term) {
      term.activated = true;
      term.coreMat.color.setHex(0x00e5ff);
      term.coreMat.emissive.setHex(0x00e5ff);
      term.ringMat.color.setHex(0x00e5ff);
      term.beamMat.uniforms.uColor.value.setHex(0x00e5ff);
      state.missionCurrent++;
      state.score += 500;
      player.focus = clamp(player.focus + 35, 0, player.maxFocus);
      player.health = clamp(player.health + 20, 0, player.maxHealth);
      state.focusFlash = 0.85;
      player.castTimer = 0.4;

      const top = new THREE.Vector3(term.pos.x, term.pos.y + 3.2, term.pos.z);
      spawnBurst(top, 0x00e5ff, 26, 9.5, 0.8, 1.15);
      spawnShockwave(term.pos, 0x00e5ff, 14, 0.75, false, 0);
      spawnLightningArc(new THREE.Vector3(player.pos.x, player.pos.y + 1.3, player.pos.z), top, 0x00e5ff, 0.38, 0.55);
      spawnPopup(top, "+500 FOCUS!", "#00e5ff");
      state.screenFlash = 0.5;
      triggerShake(0.32);
      triggerSlowMo(0.55, 0.36);
      window.AZAudio.terminal();

      if (state.missionCurrent >= state.missionGoal) {
        state.missionDone = true;
        activatePortal();
      } else {
        showToast(`TERMINAL ACTIVATED (${state.missionCurrent}/${state.missionGoal}) +500`);
      }
      updateHUD();
      return;
    }

    // 2. Boss Arena Focus Beam Strike (F with >=25 Focus)
    if (state.zoneIdx === 4 && state.boss && !state.boss.defeated && player.focus >= 25) {
      player.focus = clamp(player.focus - 25, 0, player.maxFocus);
      player.shieldTimer = Math.max(player.shieldTimer, 1.8);
      player.castTimer = 0.4;
      fireFocusBeamAtBoss(15, false);
      showToast("⚡ FOCUS BEAM STRIKE!");
      return;
    }

    // 3. Otherwise trigger Energy Shield + Lightning Surge!
    if (player.shieldCooldown > 0) {
      showToast("SHIELD RECHARGING...");
      return;
    }
    player.shieldTimer = 2.1;
    player.shieldCooldown = 3.4;
    player.shieldPulse = 1.0;
    player.castTimer = 0.35;
    player.focus = clamp(player.focus - 14, 0, player.maxFocus);
    player.shieldMesh.visible = true;
    state.focusFlash = 0.7;

    const pCenter = new THREE.Vector3(player.pos.x, player.pos.y + 1.15, player.pos.z);
    spawnShockwave(player.pos, 0x00e5ff, 10.5, 0.55, false, 0);
    spawnBurst(pCenter, 0x00e5ff, 18, 7.5, 0.52, 0.85);
    window.AZAudio.shield();

    // Electric arcs shock nearby enemies!
    let hits = 0;
    for (const e of enemies) {
      if (e.dead) continue;
      if (e.pos.distanceTo(pCenter) < 11.5) {
        hits++;
        spawnLightningArc(pCenter, e.pos, 0x00e5ff, 0.42, 0.85);
        damageEnemy(e, 1);
      }
    }
    // Destroy incoming projectiles within shield radius
    for (let i = projectiles.length - 1; i >= 0; i--) {
      if (projectiles[i].mesh.position.distanceTo(pCenter) < 10.5) {
        spawnBurst(projectiles[i].mesh.position, 0x00e5ff, 8, 5, 0.35, 0.6);
        fxGroup.remove(projectiles[i].mesh);
        projectiles.splice(i, 1);
        state.score += 35;
      }
    }
    if (hits > 0) {
      window.AZAudio.lightning();
      triggerShake(0.3);
      if (hits >= 2) triggerSlowMo(0.45, 0.4);
      showToast(`LIGHTNING SURGE! x${hits}`);
    } else {
      showToast("ENERGY SHIELD DEPLOYED");
    }
  }

  function activatePortal() {
    if (!portal || portal.active) return;
    portal.active = true;
    portal.swirlMat.uniforms.uActive.value = 1.0;
    portal.trimMat.color.setHex(0x00e5ff);
    portal.beaconMat.uniforms.uOpacity.value = 0.24;
    spawnShockwave(portal.pos, 0xa855f7, 18, 1.0, false, 0);
    spawnBurst(new THREE.Vector3(portal.pos.x, 3.6, portal.pos.z), 0x00e5ff, 30, 10, 0.9, 1.2);
    triggerSlowMo(0.85, 0.3);
    window.AZAudio.portal();
    showZoneBanner("PORTAL UNLOCKED", "WARP GATE OPEN", "Sprint into the glowing portal to advance!");
  }

  function damageEnemy(e, amt) {
    if (e.dead) return;
    e.hp -= amt;
    e.stunTimer = 0.6;
    e.hitFlash = 0.25;
    spawnBurst(e.pos, 0xa855f7, 14, 7.2, 0.48, 0.85);
    if (e.hp <= 0) {
      e.dead = true;
      state.score += e.type === "social" ? 250 : 150;
      player.focus = clamp(player.focus + 15, 0, player.maxFocus);
      spawnBurst(e.pos, e.type === "notif" ? 0xff2e63 : 0xa855f7, 26, 9.5, 0.72, 1.05);
      spawnShockwave(new THREE.Vector3(e.pos.x, 0.12, e.pos.z), e.type === "notif" ? 0xff2e63 : 0xa855f7, 6, 0.45, false, 0);
      e.group.visible = false;
      window.AZAudio.explosion();
    }
  }

  function damagePlayer(amount, knockFrom) {
    if (state.mode !== "playing") return;
    if (player.shieldTimer > 0) {
      // Deflect with glowing shield ripple!
      player.shieldPulse = 1.0;
      spawnBurst(
        new THREE.Vector3(player.pos.x, player.pos.y + 1.15, player.pos.z),
        0x00e5ff,
        12,
        6.5,
        0.35,
        0.75
      );
      window.AZAudio.lightning();
      state.score += 50;
      return;
    }
    if (player.invulnTimer > 0) return;

    player.health = Math.max(0, player.health - amount);
    player.invulnTimer = 0.95;
    player.hitStagger = 0.3;
    state.damageFlash = 0.9;
    triggerShake(0.65);
    window.AZAudio.hit();

    if (knockFrom) {
      _v1.copy(player.pos).sub(knockFrom);
      _v1.y = 0;
      if (_v1.lengthSq() > 0.001) {
        _v1.normalize();
        player.vel.x = _v1.x * 11;
        player.vel.z = _v1.z * 11;
        player.vel.y = 5.5;
        player.grounded = false;
      }
    }

    if (player.health <= 0) {
      triggerGameOver("The notification storm overwhelmed your focus shield.");
    }
  }

  function triggerGameOver(msg) {
    state.mode = "gameover";
    setCinema(false);
    exitPointerLock();
    dom.hud.classList.add("hidden");
    dom.crosshair.classList.add("hidden");
    dom.touchControls.classList.add("hidden");
    dom.gameoverSub.textContent = msg;
    dom.gameoverZone.textContent = String(state.zoneIdx + 1);
    dom.gameoverScore.textContent = Math.floor(state.score).toLocaleString();
    dom.gameoverCrystals.textContent = String(state.crystals);
    setBestScore(state.score);
    showScreen(dom.screenGameover);
    window.AZAudio.defeat();
  }

  function completeZone() {
    if (state.zoneIdx < ZONE_META.length - 1) {
      window.AZAudio.portal();
      state.score += 600;
      state.mode = "transition";
      dom.curtain.classList.add("active");
      setTimeout(() => {
        state.mode = "playing";
        loadZone(state.zoneIdx + 1, false);
        setTimeout(() => dom.curtain.classList.remove("active"), 180);
      }, 380);
      return;
    }
    triggerFinalVictory();
  }

  function triggerFinalVictory() {
    state.score += 2500;
    const best = setBestScore(state.score);
    state.mode = "victory";
    setCinema(false);
    exitPointerLock();
    dom.hud.classList.add("hidden");
    dom.crosshair.classList.add("hidden");
    dom.touchControls.classList.add("hidden");
    dom.victoryScore.textContent = Math.floor(state.score).toLocaleString();
    dom.victoryTime.textContent = formatTime(state.runTime);
    dom.victoryCrystals.textContent = String(state.crystals);
    dom.victoryRank.textContent = state.score >= 6000 ? "S+" : state.score >= 4200 ? "S" : state.score >= 2500 ? "A" : "B";
    dom.victoryBest.textContent = best.toLocaleString();
    showScreen(dom.screenVictory);
    window.AZAudio.victory();
  }

  // --------------------------------------------------------------------------
  // Input & Movement Physics
  // --------------------------------------------------------------------------
  function getMoveVector() {
    let ix = input.touchMoveX;
    let iz = input.touchMoveY;
    if (input.keys["KeyW"] || input.keys["ArrowUp"]) iz += 1;
    if (input.keys["KeyS"] || input.keys["ArrowDown"]) iz -= 1;
    if (input.keys["KeyD"] || input.keys["ArrowRight"]) ix += 1;
    if (input.keys["KeyA"] || input.keys["ArrowLeft"]) ix -= 1;

    _dir.set(0, 0, 0);
    if (ix === 0 && iz === 0) return _dir;

    // Camera-relative horizontal forward & right
    const fwdX = -Math.sin(input.yaw);
    const fwdZ = -Math.cos(input.yaw);
    const rightX = Math.cos(input.yaw);
    const rightZ = -Math.sin(input.yaw);

    _dir.set(fwdX * iz + rightX * ix, 0, fwdZ * iz + rightZ * ix);
    if (_dir.lengthSq() > 1) _dir.normalize();
    return _dir;
  }

  function resolveCollisions(prevY) {
    const r = player.radius;
    const h = player.height;
    let onPlatformTop = false;

    for (const c of colliders) {
      const overlapX = player.pos.x + r > c.minX && player.pos.x - r < c.maxX;
      const overlapZ = player.pos.z + r > c.minZ && player.pos.z - r < c.maxZ;
      if (!overlapX || !overlapZ) continue;

      // Landing on top of platform
      if (c.isPlatform && prevY >= c.maxY - 0.35 && player.pos.y <= c.maxY && player.vel.y <= 0) {
        player.pos.y = c.maxY;
        player.vel.y = 0;
        player.grounded = true;
        player.jumpsLeft = 2;
        onPlatformTop = true;
        continue;
      }

      // Skip horizontal push if above or below box
      if (player.pos.y >= c.maxY - 0.08 || player.pos.y + h <= c.minY + 0.08) continue;

      const penLeft = player.pos.x + r - c.minX;
      const penRight = c.maxX - (player.pos.x - r);
      const penFront = player.pos.z + r - c.minZ;
      const penBack = c.maxZ - (player.pos.z - r);
      const minPen = Math.min(penLeft, penRight, penFront, penBack);

      if (minPen === penLeft) player.pos.x = c.minX - r;
      else if (minPen === penRight) player.pos.x = c.maxX + r;
      else if (minPen === penFront) player.pos.z = c.minZ - r;
      else player.pos.z = c.maxZ + r;
    }

    // Main ground plane
    if (player.pos.y <= 0) {
      player.pos.y = 0;
      if (player.vel.y < 0) player.vel.y = 0;
      player.grounded = true;
      player.jumpsLeft = 2;
    } else if (!onPlatformTop) {
      player.grounded = false;
    }

    // Zone world bounds
    const b = ZONE_META[state.zoneIdx].bounds;
    player.pos.x = clamp(player.pos.x, b.minX, b.maxX);
    player.pos.z = clamp(player.pos.z, b.minZ, b.maxZ);
  }

  function updatePlayer(dt) {
    if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    if (player.hitStagger > 0) player.hitStagger = Math.max(0, player.hitStagger - dt);
    if (player.dashCooldown > 0) player.dashCooldown = Math.max(0, player.dashCooldown - dt);
    if (player.pulseCooldown > 0) player.pulseCooldown = Math.max(0, player.pulseCooldown - dt);
    if (player.shieldCooldown > 0) player.shieldCooldown = Math.max(0, player.shieldCooldown - dt);
    if (player.shieldPulse > 0) player.shieldPulse = Math.max(0, player.shieldPulse - dt * 2.5);
    if (player.castTimer > 0) player.castTimer = Math.max(0, player.castTimer - dt);
    if (input.jumpBuffer > 0) {
      input.jumpBuffer -= dt;
      if (player.grounded || player.coyoteTimer > 0) {
        input.jumpBuffer = 0;
        tryJump();
      }
    }

    if (player.shieldTimer > 0) {
      player.shieldTimer = Math.max(0, player.shieldTimer - dt);
      player.shieldMesh.visible = true;
      player.shieldMat.uniforms.uTime.value = state.rawTime;
      player.shieldMat.uniforms.uOpacity.value = clamp(player.shieldTimer * 1.4, 0, 0.85);
      player.shieldMat.uniforms.uPulse.value = player.shieldPulse;
      if (player.shieldTimer <= 0) {
        player.shieldMesh.visible = false;
      }
    }

    if (player.grounded) player.coyoteTimer = 0.12;
    else if (player.coyoteTimer > 0) player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);

    // Passive focus trickle
    player.focus = clamp(player.focus + dt * 3.2, 0, player.maxFocus);

    const prevY = player.pos.y;
    const move = getMoveVector();
    player.sprinting = !!(input.keys["ShiftLeft"] || input.keys["ShiftRight"]) && move.lengthSq() > 0.05;

    if (player.dashTimer > 0) {
      player.dashTimer = Math.max(0, player.dashTimer - dt);
      player.vel.x = player.dashDir.x * 26;
      player.vel.z = player.dashDir.z * 26;
      player.vel.y = Math.max(player.vel.y, 0.5);
      if (Math.random() < 0.45) spawnAfterimage();
      if (Math.random() < 0.6) {
        spawnBurst(new THREE.Vector3(player.pos.x, player.pos.y + 1.0, player.pos.z), 0x00e5ff, 2, 2.2, 0.25, 0.5);
      }
    } else if (player.hitStagger <= 0) {
      const targetSpeed = player.sprinting ? 14.2 : 9.2;
      const accel = player.grounded ? 14 : 7.5;
      player.vel.x = damp(player.vel.x, move.x * targetSpeed, accel, dt);
      player.vel.z = damp(player.vel.z, move.z * targetSpeed, accel, dt);
      if (move.lengthSq() > 0.04) {
        const targetYaw = Math.atan2(move.x, move.z);
        player.yaw = dampAngle(player.yaw, targetYaw, 14, dt);
      }
    } else {
      player.vel.x = damp(player.vel.x, 0, 4, dt);
      player.vel.z = damp(player.vel.z, 0, 4, dt);
    }

    // Gravity
    player.vel.y -= 32 * dt;

    // Integrate
    player.pos.x += player.vel.x * dt;
    player.pos.y += player.vel.y * dt;
    player.pos.z += player.vel.z * dt;

    resolveCollisions(prevY);

    // Character transforms & rich procedural animations
    player.group.position.copy(player.pos);
    player.group.rotation.y = player.yaw;

    const horizSpeed = Math.hypot(player.vel.x, player.vel.z);
    player.speedRatio = clamp(horizSpeed / 14.2, 0, 1);

    if (player.isFlipping) {
      player.flipAngle += dt * 13.5;
      player.bodyGroup.rotation.x = player.flipAngle;
      if (player.flipAngle >= Math.PI * 2) {
        player.isFlipping = false;
        player.flipAngle = 0;
        player.bodyGroup.rotation.x = 0;
      }
    } else {
      const lean = player.dashTimer > 0 ? 0.52 : player.hitStagger > 0 ? -0.35 : player.speedRatio * 0.24;
      player.bodyGroup.rotation.x = damp(player.bodyGroup.rotation.x, lean, 12, dt);
    }

    const t = state.simTime;
    if (player.grounded) {
      if (horizSpeed > 0.6) {
        const freq = player.sprinting ? 14.5 : 10.5;
        player.walkCycle += dt * freq;
        const swing = Math.sin(player.walkCycle) * (player.sprinting ? 0.92 : 0.64);
        player.leftLeg.rotation.x = swing;
        player.rightLeg.rotation.x = -swing;
        player.leftArm.rotation.x = -swing * 0.85;
        player.rightArm.rotation.x = player.castTimer > 0 ? -1.45 : swing * 0.85;
        player.bodyGroup.position.y = Math.abs(Math.sin(player.walkCycle)) * (player.sprinting ? 0.14 : 0.08);
      } else {
        player.leftLeg.rotation.x = damp(player.leftLeg.rotation.x, 0, 12, dt);
        player.rightLeg.rotation.x = damp(player.rightLeg.rotation.x, 0, 12, dt);
        player.leftArm.rotation.x = damp(player.leftArm.rotation.x, Math.sin(t * 2.2) * 0.06, 10, dt);
        player.rightArm.rotation.x = damp(
          player.rightArm.rotation.x,
          player.castTimer > 0 ? -1.45 : -Math.sin(t * 2.2) * 0.06,
          10,
          dt
        );
        player.bodyGroup.position.y = Math.sin(t * 2.8) * 0.04;
      }
    } else {
      // Dynamic mid-air jump pose
      player.leftLeg.rotation.x = damp(player.leftLeg.rotation.x, 0.45, 10, dt);
      player.rightLeg.rotation.x = damp(player.rightLeg.rotation.x, -0.35, 10, dt);
      player.leftArm.rotation.x = damp(player.leftArm.rotation.x, -0.75, 10, dt);
      player.rightArm.rotation.x = damp(player.rightArm.rotation.x, -0.75, 10, dt);
      player.bodyGroup.position.y = damp(player.bodyGroup.position.y, 0.05, 10, dt);
    }

    // Backpack focus core spins faster when focus is high
    player.packCore.rotation.y += dt * (2 + (player.focus / 100) * 6);
    player.packCore.rotation.x += dt * 1.4;

    // Flowing scarf physics wave trailing behind movement
    for (let i = 0; i < player.scarfSegs.length; i++) {
      const seg = player.scarfSegs[i];
      const waveAmp = 0.04 + i * 0.035 + player.speedRatio * 0.08;
      seg.position.x = Math.sin(t * (7 + player.speedRatio * 8) - i * 0.9) * waveAmp;
      seg.position.y = 1.5 - i * 0.05 + Math.cos(t * 6 - i) * 0.04 + player.speedRatio * 0.08;
      seg.rotation.y = Math.sin(t * 6 - i * 0.8) * 0.22;
    }

    // Damage blink feedback
    const blink = player.invulnTimer > 0 && player.shieldTimer <= 0 && Math.floor(state.rawTime * 18) % 2 === 0;
    for (const m of player.hitMaterials) {
      m.emissive.setHex(blink ? 0xff2e63 : 0x000000);
      m.emissiveIntensity = blink ? 0.9 : 0;
    }

    // Grounded contact shadow follows X/Z and fades with height
    player.blobShadow.position.set(player.pos.x, 0.03, player.pos.z);
    const shScale = clamp(1.75 - player.pos.y * 0.08, 0.65, 1.75);
    player.blobShadow.scale.set(shScale, 1, shScale);
    player.blobShadow.material.opacity = clamp(0.82 - player.pos.y * 0.06, 0.15, 0.82);

    // Follow player light
    playerLight.position.set(player.pos.x, player.pos.y + 2.6, player.pos.z);
    playerLight.color.setHex(player.shieldTimer > 0 ? 0x00f6ff : player.hitStagger > 0 ? 0xff2e63 : 0x00e5ff);
    playerLight.intensity = player.shieldTimer > 0 ? 4.2 : 2.1;

    // Update interactive terminal prompt
    const nearTerm = findNearbyTerminal();
    if (nearTerm) {
      dom.interactPrompt.classList.remove("hidden");
      dom.interactText.textContent = nearTerm.label;
    } else {
      dom.interactPrompt.classList.add("hidden");
    }

    // Check Warp Portal completion
    if (portal && portal.active) {
      const distP = Math.hypot(player.pos.x - portal.pos.x, player.pos.z - portal.pos.z);
      if (distP < portal.radius && player.pos.y < 5.5) {
        completeZone();
      }
    }
  }

  // --------------------------------------------------------------------------
  // Update World Entities & VFX
  // --------------------------------------------------------------------------
  function updateEntities(dt) {
    const t = state.simTime;

    if (floorMat) floorMat.uniforms.uTime.value = state.rawTime;
    skyMat.uniforms.uTime.value = state.rawTime;
    skyMesh.position.copy(camera.position);

    // Environmental animations (billboards, volumetric cones, sky rings, hover-cars)
    for (const fn of envAnimators) fn(state.rawTime);

    // Dynamic neon blue & purple sweeping point lights
    if (neonLightA && neonLightB) {
      const rt = state.rawTime;
      neonLightA.position.set(player.pos.x + Math.cos(rt * 0.7) * 18, 9 + Math.sin(rt * 1.3) * 2, player.pos.z + Math.sin(rt * 0.7) * 18);
      neonLightB.position.set(player.pos.x - Math.cos(rt * 0.65) * 18, 9 + Math.cos(rt * 1.1) * 2, player.pos.z - Math.sin(rt * 0.65) * 18);
      neonLightA.intensity = 2.6 + Math.sin(rt * 2.8) * 0.7;
      neonLightB.intensity = 2.6 + Math.cos(rt * 2.5) * 0.7;
    }

    // Ambient lightning bolts across the skyline!
    ambientLightningTimer -= dt;
    if (ambientLightningTimer <= 0) {
      ambientLightningTimer = rand(2.2, 5.2);
      const sx = rand(-36, 36);
      const sz = rand(-46, 12);
      spawnLightningArc(
        new THREE.Vector3(sx, 36, sz),
        new THREE.Vector3(sx + rand(-5, 5), 0.5, sz + rand(-5, 5)),
        Math.random() > 0.45 ? 0x00e5ff : 0xa855f7,
        0.26,
        2.1
      );
    }

    // Crystals
    for (const c of crystals) {
      if (c.collected) continue;
      c.core.rotation.y += dt * 2.4;
      c.core.rotation.x = Math.sin(t * 1.8 + c.phase) * 0.35;
      c.ring.rotation.z -= dt * 2.2;
      c.group.position.y = c.baseY + Math.sin(t * 2.6 + c.phase) * 0.34;
      for (let i = 0; i < c.orbiters.length; i++) {
        const a = t * 3.1 + c.phase + (i * Math.PI * 2) / c.orbiters.length;
        c.orbiters[i].position.set(Math.cos(a) * 0.9, Math.sin(a * 1.5) * 0.35, Math.sin(a) * 0.9);
      }
      if (c.group.position.distanceTo(player.pos) < 2.25) {
        c.collected = true;
        c.group.visible = false;
        state.crystals++;
        state.combo++;
        state.comboTimer = 4.0;
        const bonus = c.value + Math.min(state.combo - 1, 5) * 20;
        state.score += bonus;
        player.focus = clamp(player.focus + 18, 0, player.maxFocus);
        player.health = clamp(player.health + 4, 0, player.maxHealth);
        spawnBurst(c.group.position, 0x00e5ff, 16, 6.8, 0.55, 0.78);
        spawnPopup(c.group.position, state.combo > 1 ? `+${bonus} x${state.combo}` : `+${bonus}`, "#7ff9ff");
        window.AZAudio.crystal(state.combo);
        if (state.zoneIdx === 4 && state.boss && !state.boss.defeated) {
          fireFocusBeamAtBoss(10, true);
        }
      }
    }

    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }

    // Terminals
    for (const term of terminals) {
      term.holo.rotation.y += dt * (term.activated ? 4.2 : 1.8);
      term.holo.position.y = 3.25 + Math.sin(t * 3 + term.pos.x) * 0.22;
      term.ring.scale.setScalar(1 + Math.sin(t * 4.5) * 0.08);
      term.beamMat.uniforms.uTime.value = state.rawTime;
    }

    // Portal
    if (portal) {
      portal.swirlMat.uniforms.uTime.value = state.rawTime;
      portal.beaconMat.uniforms.uTime.value = state.rawTime;
      if (portal.active) {
        portal.outerRing.rotation.z += dt * 0.9;
      }
    }

    // Enemies
    const pCenter = _v2.set(player.pos.x, player.pos.y + 1.15, player.pos.z);
    for (const e of enemies) {
      if (e.dead) continue;

      if (e.hitFlash > 0) {
        e.hitFlash -= dt;
        e.bodyMat.emissiveIntensity = 3.2;
      } else {
        e.bodyMat.emissiveIntensity = e.type === "notif" ? 0.95 : 1.1;
      }

      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
        e.group.rotation.y += dt * 12;
        continue;
      }

      const distToPlayer = e.pos.distanceTo(pCenter);
      e.alerted = state.mode === "playing" && distToPlayer < 19;

      if (e.wingL && e.wingR) {
        const flap = Math.sin(t * 9.5 + e.phase) * 0.45;
        e.wingL.rotation.y = flap;
        e.wingR.rotation.y = -flap;
      }

      if (e.alerted) {
        // Turn toward player
        const toP = _v3.copy(pCenter).sub(e.pos);
        const angle = Math.atan2(toP.x, toP.z);
        e.group.rotation.y = dampAngle(e.group.rotation.y, angle, 6, dt);

        if (e.type === "notif") {
          // Chase aggressively
          if (distToPlayer > 1.8) {
            toP.y = 0;
            toP.normalize();
            e.pos.x += toP.x * 5.2 * dt;
            e.pos.z += toP.z * 5.2 * dt;
          }
          e.pos.y = e.home.y + Math.sin(t * 4.2 + e.phase) * 0.35;
        } else {
          // Social creature hovers and fires pink distraction orbs
          const orbitSpeed = 0.85;
          const ox = Math.sin(t * orbitSpeed + e.phase) * 1.8;
          e.pos.x += ox * dt;
          e.pos.y = e.home.y + Math.sin(t * 3.0 + e.phase) * 0.6;
          e.shootTimer -= dt;
          if (e.shootTimer <= 0) {
            e.shootTimer = rand(2.3, 3.6);
            const aim = _v3.copy(pCenter).sub(e.pos).normalize();
            spawnProjectile(e.pos, aim, 13.5, 0xff2e93, 12, 0.42);
            spawnBurst(e.pos, 0xff2e93, 6, 3.5, 0.28, 0.55);
          }
        }

        // Contact damage
        if (distToPlayer < 1.65) {
          damagePlayer(e.type === "notif" ? 15 : 12, e.pos);
        }
      } else {
        // Smooth patrol around home
        const a = t * 0.65 + e.phase;
        e.pos.x = lerp(e.pos.x, e.home.x + Math.cos(a) * e.patrolRadius, dt * 1.6);
        e.pos.z = lerp(e.pos.z, e.home.z + Math.sin(a) * e.patrolRadius, dt * 1.6);
        e.pos.y = e.home.y + Math.sin(t * 2.5 + e.phase) * 0.4;
        e.group.rotation.y += dt * 1.1;
      }
    }

    // Projectiles (both hostile enemy orbs & friendly Focus Pulse Bolts!)
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const pr = projectiles[i];
      pr.life -= dt;
      pr.mesh.position.addScaledVector(pr.vel, dt);
      let remove = pr.life <= 0 || pr.mesh.position.y < 0.1;

      if (!remove && pr.friendly) {
        // Check hit on enemies
        for (const e of enemies) {
          if (e.dead) continue;
          if (pr.mesh.position.distanceTo(e.pos) < pr.radius + 1.35) {
            damageEnemy(e, pr.damage);
            spawnPopup(e.pos, e.dead ? "+250 ZAP!" : "HIT!", "#00f0ff");
            spawnBurst(pr.mesh.position, 0x00f0ff, 10, 6, 0.35, 0.65);
            remove = true;
            break;
          }
        }
        // Check hit on Boss
        if (!remove && state.boss && !state.boss.defeated) {
          if (pr.mesh.position.distanceTo(state.boss.group.position) < pr.radius + 4.8) {
            damageBoss(pr.damage * 3.5);
            spawnBurst(pr.mesh.position, 0x00f0ff, 12, 7.5, 0.42, 0.85);
            remove = true;
          }
        }
      } else if (!remove && pr.mesh.position.distanceTo(pCenter) < pr.radius + 0.95) {
        damagePlayer(pr.damage, pr.mesh.position);
        spawnBurst(pr.mesh.position, pr.colorHex, 12, 6, 0.4, 0.72);
        remove = true;
      }

      if (remove) {
        if (pr.life <= 0 || pr.mesh.position.y < 0.1) {
          spawnBurst(pr.mesh.position, pr.colorHex, 6, 3.5, 0.3, 0.5);
        }
        fxGroup.remove(pr.mesh);
        projectiles.splice(i, 1);
      }
    }

    // Afterimages
    for (let i = afterimages.length - 1; i >= 0; i--) {
      const a = afterimages[i];
      a.life -= dt;
      a.mat.opacity = clamp((a.life / a.maxLife) * 0.5, 0, 0.5);
      if (a.life <= 0) {
        fxGroup.remove(a.mesh);
        a.mesh.geometry.dispose();
        a.mat.dispose();
        afterimages.splice(i, 1);
      }
    }

    // Ground Telegraphs (lightning strikes)
    for (let i = telegraphs.length - 1; i >= 0; i--) {
      const tg = telegraphs[i];
      tg.timer -= dt;
      const p = 1 - clamp(tg.timer / tg.maxTimer, 0, 1);
      tg.mesh.scale.setScalar(0.85 + Math.sin(state.rawTime * 22) * 0.12 + p * 0.25);
      tg.mat.opacity = 0.45 + p * 0.5;
      if (tg.timer <= 0) {
        spawnLightningArc(new THREE.Vector3(tg.pos.x, 30, tg.pos.z), tg.pos, 0xffd166, 0.36, 1.8);
        spawnBurst(tg.pos, 0xffd166, 18, 9.5, 0.55, 0.9);
        window.AZAudio.lightning();
        triggerShake(0.38);
        if (Math.hypot(player.pos.x - tg.pos.x, player.pos.z - tg.pos.z) < tg.radius) {
          damagePlayer(tg.damage, tg.pos);
        }
        fxGroup.remove(tg.mesh);
        tg.mesh.geometry.dispose();
        tg.mat.dispose();
        telegraphs.splice(i, 1);
      }
    }

    // Shockwaves (check jumpable hostile boss shockwaves!)
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.elapsed += dt;
      const p = clamp(sw.elapsed / sw.duration, 0, 1);
      sw.radius = lerp(1.0, sw.maxRadius, 1 - Math.pow(1 - p, 2));
      sw.mesh.scale.set(sw.radius * 2, 1, sw.radius * 2);
      sw.mat.uniforms.uAlpha.value = 1 - p;

      if (sw.hostile && !sw.hitPlayer && state.mode === "playing" && player.pos.y < 1.35) {
        const d = Math.hypot(player.pos.x - sw.origin.x, player.pos.z - sw.origin.z);
        if (Math.abs(d - sw.radius) < 1.35) {
          sw.hitPlayer = true;
          damagePlayer(sw.damage || 18, sw.origin);
        }
      }
      if (p >= 1) {
        fxGroup.remove(sw.mesh);
        sw.mat.dispose();
        shockwaves.splice(i, 1);
      }
    }

    // Beams
    for (let i = beams.length - 1; i >= 0; i--) {
      const b = beams[i];
      b.life -= dt;
      b.mesh.material.opacity = clamp(b.life / b.maxLife, 0, 1);
      if (b.life <= 0) {
        fxGroup.remove(b.mesh);
        b.mesh.geometry.dispose();
        b.mesh.material.dispose();
        beams.splice(i, 1);
      }
    }

    // Lightning arcs (jitter each frame for crackling electricity!)
    for (let i = lightningArcs.length - 1; i >= 0; i--) {
      const arc = lightningArcs[i];
      arc.life -= dt;
      arc.line.material.opacity = clamp(arc.life / arc.maxLife, 0, 1);
      const attr = arc.line.geometry.attributes.position;
      for (let s = 1; s < arc.segs; s++) {
        const u = s / arc.segs;
        const amp = Math.sin(u * Math.PI) * arc.jitter;
        attr.setXYZ(
          s,
          lerp(arc.from.x, arc.to.x, u) + rand(-amp, amp),
          lerp(arc.from.y, arc.to.y, u) + rand(-amp, amp),
          lerp(arc.from.z, arc.to.z, u) + rand(-amp, amp)
        );
      }
      attr.needsUpdate = true;
      if (arc.life <= 0) {
        fxGroup.remove(arc.line);
        arc.line.geometry.dispose();
        arc.line.material.dispose();
        lightningArcs.splice(i, 1);
      }
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      pt.vy -= pt.gravity * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      pt.mesh.rotation.x += pt.spin * dt;
      pt.mesh.rotation.y += pt.spin * dt;
      const a = clamp(pt.life / pt.maxLife, 0, 1);
      if (pt.mat) pt.mat.opacity = a;
      if (pt.mesh.position.y < 0.08 && pt.vy < 0) pt.vy *= -0.35;
      if (pt.life <= 0) {
        fxGroup.remove(pt.mesh);
        if (pt.mat) pt.mat.dispose();
        particles.splice(i, 1);
      }
    }
  }

  // --------------------------------------------------------------------------
  // Camera Controller (Smooth Third-Person + Menu Orbit + Screen Shake + Zoom)
  // --------------------------------------------------------------------------
  const camTargetPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();

  function updateCamera(rawDt) {
    if (state.mode === "menu" || state.mode === "victory") {
      const a = state.rawTime * 0.16;
      const dist = state.mode === "victory" ? 13 : 24;
      const h = state.mode === "victory" ? 5.2 : 10.5;
      camera.position.set(
        player.pos.x + Math.sin(a) * dist,
        player.pos.y + h + Math.sin(state.rawTime * 0.45) * 1.1,
        player.pos.z + Math.cos(a) * dist
      );
      camera.lookAt(player.pos.x, player.pos.y + 3.2, player.pos.z - 6);
      camera.fov = damp(camera.fov, 58, 5, rawDt);
      camera.updateProjectionMatrix();
      return;
    }

    // Dynamic FOV & distance zoom when sprinting / dashing / slow-mo
    const targetFov = player.dashTimer > 0 ? 74 : player.sprinting ? 69 : state.slowmoTimer > 0 ? 54 : 62;
    camera.fov = damp(camera.fov, targetFov, 7, rawDt);
    camera.updateProjectionMatrix();

    const baseDist = state.zoneIdx === 4 ? 12.2 : 8.8;
    const dist = player.dashTimer > 0 ? baseDist + 1.6 : player.sprinting ? baseDist + 1.0 : baseDist;
    const lookY = player.pos.y + 2.15;
    const offX = Math.sin(input.yaw) * Math.cos(input.pitch) * dist;
    const offY = Math.sin(input.pitch) * dist + 1.8;
    const offZ = Math.cos(input.yaw) * Math.cos(input.pitch) * dist;

    camTargetPos.set(player.pos.x + offX, Math.max(1.3, player.pos.y + offY), player.pos.z + offZ);
    camera.position.lerp(camTargetPos, 1 - Math.exp(-10.5 * rawDt));

    // Apply decaying screen shake
    if (state.shakeMag > 0.005) {
      camera.position.x += (Math.random() - 0.5) * state.shakeMag;
      camera.position.y += (Math.random() - 0.5) * state.shakeMag * 0.7;
      state.shakeMag = damp(state.shakeMag, 0, 9, rawDt);
    } else {
      state.shakeMag = 0;
    }

    camLookAt.set(player.pos.x, lookY, player.pos.z);
    if (state.zoneIdx === 4 && state.boss && !state.boss.defeated) {
      camLookAt.lerp(state.boss.group.position, 0.35);
    }
    camera.lookAt(camLookAt);
  }

  function updatePopups(rawDt) {
    if (!dom.fxPopups || popups.length === 0) return;
    const hw = window.innerWidth * 0.5;
    const hh = window.innerHeight * 0.5;
    for (let i = popups.length - 1; i >= 0; i--) {
      const p = popups[i];
      p.life -= rawDt;
      p.pos.y += p.vy * rawDt;
      _projVec.copy(p.pos).project(camera);
      if (_projVec.z > 1 || p.life <= 0) {
        if (p.life <= 0) {
          p.el.remove();
          popups.splice(i, 1);
        } else {
          p.el.style.opacity = "0";
        }
        continue;
      }
      p.el.style.left = `${_projVec.x * hw + hw}px`;
      p.el.style.top = `${-_projVec.y * hh + hh}px`;
      p.el.style.opacity = String(clamp(p.life / p.maxLife, 0, 1));
    }
  }

  function updateWaypoint() {
    if (!dom.waypoint) return;
    if (state.mode !== "playing") {
      dom.waypoint.classList.add("hidden");
      return;
    }
    let targetPos = null;
    let kind = "";
    if (state.boss && !state.boss.defeated) {
      targetPos = _v1.set(state.boss.group.position.x, state.boss.group.position.y + 6.5, state.boss.group.position.z);
      kind = "wp-boss";
    } else if (state.missionDone && portal) {
      targetPos = _v1.set(portal.pos.x, portal.pos.y + 6.5, portal.pos.z);
      kind = "wp-portal";
    } else {
      let bestD = Infinity;
      for (const term of terminals) {
        if (term.activated) continue;
        const d = term.pos.distanceTo(player.pos);
        if (d < bestD) {
          bestD = d;
          targetPos = _v1.set(term.pos.x, term.pos.y + 5.2, term.pos.z);
        }
      }
    }
    if (!targetPos) {
      dom.waypoint.classList.add("hidden");
      return;
    }
    const dist = Math.round(Math.hypot(targetPos.x - player.pos.x, targetPos.z - player.pos.z));
    _projVec.copy(targetPos).project(camera);
    const hw = window.innerWidth * 0.5;
    const hh = window.innerHeight * 0.5;
    let sx = _projVec.x * hw + hw;
    let sy = -_projVec.y * hh + hh;
    if (_projVec.z > 1) {
      sx = window.innerWidth - sx;
      sy = window.innerHeight - 80;
    }
    sx = clamp(sx, 38, window.innerWidth - 38);
    sy = clamp(sy, 96, window.innerHeight - 96);
    dom.waypoint.className = `waypoint ${kind}`;
    dom.waypoint.style.left = `${sx}px`;
    dom.waypoint.style.top = `${sy}px`;
    dom.wpDist.textContent = `${dist}m`;
  }

  function fireFocusBeamAtBoss(powerDmg, isAuto) {
    const b = state.boss;
    if (!b || b.defeated) return;
    const start = new THREE.Vector3(player.pos.x, player.pos.y + 1.5, player.pos.z);
    const end = new THREE.Vector3(
      b.group.position.x + rand(-1.6, 1.6),
      b.group.position.y + rand(-1.5, 2.2),
      b.group.position.z + 1.4
    );
    spawnBeam(start, end, isAuto ? 0xffd166 : 0x00f0ff, isAuto ? 0.34 : 0.62, 0.44);
    spawnLightningArc(start, end, 0xffffff, 0.32, 1.0);
    spawnLightningArc(start, end, 0x00e5ff, 0.42, 1.4);
    spawnBurst(end, isAuto ? 0xffd166 : 0x00e5ff, 22, 10, 0.68, 1.0);
    window.AZAudio.beam();
    triggerShake(isAuto ? 0.36 : 0.68);
    state.focusFlash = 0.65;
    damageBoss(powerDmg);
  }

  function damageBoss(amount) {
    const b = state.boss;
    if (!b || b.defeated) return;
    b.hp = Math.max(0, b.hp - amount);
    b.hurtFlash = 0.28;
    state.score += Math.round(amount * 35);
    spawnPopup(
      new THREE.Vector3(b.group.position.x, b.group.position.y + 5.5, b.group.position.z + 1.5),
      `-${Math.round(amount)}`,
      "#ffd166"
    );

    const pct = b.hp / b.maxHp;
    if (b.phase === 1 && pct <= 0.66 && b.hp > 0) {
      b.phase = 2;
      b.trimMat.color.setHex(0xa855f7);
      b.eyeMat.color.setHex(0xff2e93);
      triggerSlowMo(0.75, 0.28);
      state.screenFlash = 0.55;
      spawnShockwave(new THREE.Vector3(b.group.position.x, 0.12, b.group.position.z), 0xa855f7, 36, 1.1, false, 0);
      showZoneBanner("PHASE 2", "SCROLL OVERDRIVE", "The Boss accelerates! Watch for sky lightning!");
    } else if (b.phase === 2 && pct <= 0.33 && b.hp > 0) {
      b.phase = 3;
      b.trimMat.color.setHex(0xff1e56);
      b.eyeMat.color.setHex(0xffd166);
      triggerSlowMo(0.85, 0.26);
      state.screenFlash = 0.65;
      spawnShockwave(new THREE.Vector3(b.group.position.x, 0.12, b.group.position.z), 0xff1e56, 42, 1.2, false, 0);
      showZoneBanner("FINAL PHASE", "MAXIMUM DISTRACTION", "Finish INFINITE SCROLL now!");
    }

    if (b.hp <= 0 && !b.defeated) {
      b.defeated = true;
      state.victoryPhase = 4.2;
      projectiles.forEach((pr) => fxGroup.remove(pr.mesh));
      projectiles = [];
      shockwaves.forEach((sw) => fxGroup.remove(sw.mesh));
      shockwaves = [];
      telegraphs.forEach((tg) => fxGroup.remove(tg.mesh));
      telegraphs = [];
      player.invulnTimer = 99;
      setCinema(true);
      triggerSlowMo(2.0, 0.28);
      triggerShake(1.2);
      state.screenFlash = 0.8;
      window.AZAudio.explosion();
      showZoneBanner("BOSS DEFEATED", "INFINITE SCROLL SHATTERED", "Focus restored!");
    }
  }

  function updateBoss(dt) {
    const b = state.boss;
    if (!b || b.defeated) return;
    const t = state.rawTime;
    b.screenObj.update(t, b.phase);

    // Hovering monolith motion
    b.group.position.x = Math.sin(t * (0.45 + b.phase * 0.16)) * 12;
    b.group.position.y = 6.8 + Math.sin(t * 1.45) * 0.7;
    b.gyro1.rotation.z += dt * (0.8 + b.phase * 0.45);
    b.gyro1.rotation.x += dt * 0.35;
    b.gyro2.rotation.y -= dt * (0.9 + b.phase * 0.5);
    b.gyro2.rotation.z += dt * 0.25;

    if (b.hurtFlash > 0) {
      b.hurtFlash -= dt;
      b.group.scale.setScalar(1 + Math.sin(b.hurtFlash * 38) * 0.06);
      b.coreLight.intensity = 9.5;
    } else {
      b.group.scale.setScalar(1);
      b.coreLight.intensity = 4.8 + Math.sin(t * 5) * 1.1;
    }

    // Articulated reel-claw arms slam animation
    if (b.slamAnim > 0) {
      b.slamAnim = Math.max(0, b.slamAnim - dt * 1.8);
      b.armL.position.y = 0.8 + Math.sin(b.slamAnim * Math.PI) * 3.8;
      b.armR.position.y = 0.8 + Math.sin(b.slamAnim * Math.PI) * 3.8;
    } else {
      b.armL.position.y = 0.8 + Math.sin(t * 2.2) * 0.65;
      b.armR.position.y = 0.8 + Math.cos(t * 2.2) * 0.65;
    }
    b.armL.rotation.z += dt * 1.8;
    b.armR.rotation.z -= dt * 1.8;

    // Spawn Focus Crystals continuously around arena
    b.crystalSpawnTimer -= dt;
    if (b.crystalSpawnTimer <= 0) {
      b.crystalSpawnTimer = b.phase === 3 ? 3.8 : 4.8;
      const activeCrystals = crystals.filter((c) => !c.collected).length;
      if (activeCrystals < 4) {
        spawnCrystal(worldGroup, rand(-20, 20), 1.5, rand(0, 24), 200);
      }
    }

    // Attack patterns
    b.attackTimer -= dt;
    if (b.attackTimer <= 0 && state.mode === "playing") {
      const pattern = b.attackIndex % 3;
      b.attackIndex++;
      b.attackTimer = b.phase === 1 ? 3.1 : b.phase === 2 ? 2.3 : 1.8;

      if (pattern === 0) {
        // Notification Orb Fan Volley
        const count = b.phase === 1 ? 3 : b.phase === 2 ? 5 : 7;
        for (let i = 0; i < count; i++) {
          const origin = new THREE.Vector3(
            b.group.position.x + (i - (count - 1) / 2) * 2.0,
            b.group.position.y - 0.5,
            b.group.position.z + 2.6
          );
          const target = new THREE.Vector3(player.pos.x + rand(-2.2, 2.2), player.pos.y + 1.2, player.pos.z + rand(-1.5, 1.5));
          const dir = target.sub(origin).normalize();
          spawnProjectile(origin, dir, 15 + b.phase * 3, 0xff2e93, 14, 0.5, false);
        }
        window.AZAudio.lightning();
        triggerShake(0.28);
      } else if (pattern === 1) {
        // Expanding Ground Shockwave Slam (jump over!)
        b.slamAnim = 1.0;
        const slamPos = new THREE.Vector3(b.group.position.x, 0.14, b.group.position.z + 4);
        spawnShockwave(slamPos, 0xff2e93, 48, 2.2 - b.phase * 0.28, true, 18);
        spawnBurst(slamPos, 0xff2e93, 24, 11, 0.68, 1.0);
        window.AZAudio.shockwave();
        triggerShake(0.58);
      } else {
        // Telegraphed Sky Lightning Strikes
        for (let k = 0; k < b.phase + 1; k++) {
          const tx = clamp(player.pos.x + (k === 0 ? 0 : rand(-9, 9)), -26, 26);
          const tz = clamp(player.pos.z + (k === 0 ? 0 : rand(-9, 9)), -6, 26);
          spawnTelegraph(tx, tz, 3.0, 1.05, 18);
        }
      }
    }

    // Update Boss HUD bar
    const hpPct = Math.ceil((b.hp / b.maxHp) * 100);
    dom.bossTitle.textContent = `INFINITE SCROLL — PHASE ${b.phase}`;
    dom.bossHpText.textContent = `${hpPct}%`;
    dom.bossHpBar.style.width = `${hpPct}%`;
  }

  // --------------------------------------------------------------------------
  // Pointer Lock & Event Listeners
  // --------------------------------------------------------------------------
  function requestPointerLockSafe() {
    if (input.isTouch) return;
    try {
      if (dom.canvas.requestPointerLock) {
        dom.canvas.requestPointerLock();
      }
    } catch (_) {}
  }

  function exitPointerLock() {
    try {
      if (document.pointerLockElement && document.exitPointerLock) {
        document.exitPointerLock();
      }
    } catch (_) {}
  }

  function bindEvents() {
    window.addEventListener("resize", () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    window.addEventListener("keydown", (e) => {
      input.keys[e.code] = true;
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === "KeyP" || e.code === "Escape") {
        if (state.mode === "playing") pauseGame();
        else if (state.mode === "paused") resumeGame();
        return;
      }
      if (state.mode !== "playing") return;
      if (e.code === "Space") {
        input.jumpBuffer = 0.12;
        tryJump();
      } else if (e.code === "KeyC") {
        tryDash();
      } else if (e.code === "KeyE") {
        tryFocusPulse();
      } else if (e.code === "KeyF") {
        triggerInteractOrShield();
      }
    });

    window.addEventListener("keyup", (e) => {
      input.keys[e.code] = false;
    });

    document.addEventListener("pointerlockchange", () => {
      input.pointerLocked = document.pointerLockElement === dom.canvas;
      dom.crosshair.classList.toggle("hidden", !input.pointerLocked || state.mode !== "playing");
    });

    dom.canvas.addEventListener("mousedown", (e) => {
      window.AZAudio.unlock();
      if (state.mode !== "playing") return;
      if (e.button === 2) {
        tryDash();
        return;
      }
      input.dragging = true;
      input.lastMouseX = e.clientX;
      input.lastMouseY = e.clientY;
      if (input.pointerLocked) {
        tryFocusPulse();
      } else {
        requestPointerLockSafe();
      }
    });

    window.addEventListener("mouseup", () => {
      input.dragging = false;
    });

    window.addEventListener("mousemove", (e) => {
      if (state.mode !== "playing") return;
      let dx = 0;
      let dy = 0;
      if (input.pointerLocked) {
        dx = e.movementX || 0;
        dy = e.movementY || 0;
      } else if (input.dragging) {
        dx = e.clientX - input.lastMouseX;
        dy = e.clientY - input.lastMouseY;
        input.lastMouseX = e.clientX;
        input.lastMouseY = e.clientY;
      } else {
        return;
      }
      input.yaw -= dx * 0.0032;
      input.pitch = clamp(input.pitch + dy * 0.0026, 0.08, 1.15);
    });

    dom.canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    // Zone selector chips
    dom.zoneChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        dom.zoneChips.forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        state.selectedZone = parseInt(chip.dataset.zone || "0", 10) || 0;
      });
    });

    // Buttons
    dom.btnPlay.addEventListener("click", () => startGame(state.selectedZone));
    dom.btnControls.addEventListener("click", () => showScreen(dom.screenControls));
    dom.btnControlsBack.addEventListener("click", () => showScreen(dom.screenStart));
    dom.btnControlsPlay.addEventListener("click", () => startGame(state.selectedZone));

    dom.btnMuteStart.addEventListener("click", () => {
      window.AZAudio.toggleMute();
      updateMuteLabels();
    });
    dom.btnMuteHud.addEventListener("click", () => {
      window.AZAudio.toggleMute();
      updateMuteLabels();
    });

    dom.btnPause.addEventListener("click", pauseGame);
    dom.btnResume.addEventListener("click", resumeGame);
    dom.btnRestartZone.addEventListener("click", () => startGame(state.zoneIdx, false));
    dom.btnPauseMenu.addEventListener("click", goToMenu);

    dom.btnRetry.addEventListener("click", () => startGame(state.zoneIdx, false));
    dom.btnGameoverRestart.addEventListener("click", () => startGame(0, true));
    dom.btnGameoverMenu.addEventListener("click", goToMenu);

    dom.btnPlayAgain.addEventListener("click", () => startGame(0, true));
    dom.btnVictoryMenu.addEventListener("click", goToMenu);

    // Touch controls setup
    if ("ontouchstart" in window || navigator.maxTouchPoints > 0) {
      input.isTouch = true;
      let joyId = null;
      let joyCenter = { x: 0, y: 0 };
      dom.touchJoystick.addEventListener("touchstart", (e) => {
        const t = e.changedTouches[0];
        joyId = t.identifier;
        const rect = dom.touchJoystick.getBoundingClientRect();
        joyCenter = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      });
      dom.touchJoystick.addEventListener("touchmove", (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier !== joyId) continue;
          const dx = clamp((t.clientX - joyCenter.x) / 38, -1, 1);
          const dy = clamp((t.clientY - joyCenter.y) / 38, -1, 1);
          input.touchMoveX = dx;
          input.touchMoveY = -dy;
          dom.touchStick.style.transform = `translate(${dx * 24}px, ${dy * 24}px)`;
        }
      });
      const resetJoy = () => {
        joyId = null;
        input.touchMoveX = 0;
        input.touchMoveY = 0;
        dom.touchStick.style.transform = "";
      };
      dom.touchJoystick.addEventListener("touchend", resetJoy);
      dom.touchJoystick.addEventListener("touchcancel", resetJoy);
      dom.touchJump.addEventListener("touchstart", (e) => {
        e.preventDefault();
        tryJump();
      });
      dom.touchFocus.addEventListener("touchstart", (e) => {
        e.preventDefault();
        triggerInteractOrShield();
      });
      dom.touchDodge.addEventListener("touchstart", (e) => {
        e.preventDefault();
        tryDash();
      });
      if (dom.touchPulse) {
        dom.touchPulse.addEventListener("touchstart", (e) => {
          e.preventDefault();
          tryFocusPulse();
        });
      }
    }
  }

  // --------------------------------------------------------------------------
  // Flow Control
  // --------------------------------------------------------------------------
  function startGame(zoneIdx, resetScore) {
    window.AZAudio.unlock();
    showScreen(null);
    dom.hud.classList.remove("hidden");
    if (input.isTouch) dom.touchControls.classList.remove("hidden");
    state.mode = "playing";
    state.timeScale = 1;
    state.targetTimeScale = 1;
    state.slowmoTimer = 0;
    setCinema(false);
    loadZone(zoneIdx, resetScore !== false);
  }

  function pauseGame() {
    state.mode = "paused";
    exitPointerLock();
    dom.pauseZone.textContent = `${state.zoneIdx + 1}/${ZONE_META.length}`;
    dom.pauseScore.textContent = Math.floor(state.score).toLocaleString();
    dom.pauseTime.textContent = formatTime(state.runTime);
    showScreen(dom.screenPause);
  }

  function resumeGame() {
    showScreen(null);
    state.mode = "playing";
  }

  function goToMenu() {
    exitPointerLock();
    dom.hud.classList.add("hidden");
    dom.crosshair.classList.add("hidden");
    dom.touchControls.classList.add("hidden");
    dom.bestScoreStart.textContent = getBestScore().toLocaleString();
    state.mode = "menu";
    setCinema(false);
    dom.zoneBanner.classList.remove("show");
    state.bannerTimer = 0;
    loadZone(0, true);
    showScreen(dom.screenStart);
    window.AZAudio.stopMusic();
  }

  // --------------------------------------------------------------------------
  // Main Loop
  // --------------------------------------------------------------------------
  let lastFrame = performance.now();
  let hudAccum = 0;

  function tick(now) {
    requestAnimationFrame(tick);
    const rawDt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;
    state.rawTime += rawDt;

    // Slow-motion easing
    if (state.slowmoTimer > 0) {
      state.slowmoTimer = Math.max(0, state.slowmoTimer - rawDt);
      if (state.slowmoTimer <= 0) state.targetTimeScale = 1;
    }
    state.timeScale = damp(state.timeScale, state.targetTimeScale, 8, rawDt);
    const dt = state.mode === "paused" ? 0 : rawDt * state.timeScale;

    if (state.mode !== "paused") {
      state.simTime += dt;
      if (state.mode === "playing") {
        state.runTime += rawDt;
        if (state.victoryPhase > 0) {
          state.victoryPhase -= rawDt;
          const b = state.boss;
          if (b && Math.random() < rawDt * 12) {
            const ep = b.group.position.clone().add(new THREE.Vector3(rand(-4.5, 4.5), rand(-5.5, 5.5), rand(-2, 2)));
            spawnBurst(ep, Math.random() > 0.5 ? 0xffd166 : 0x00e5ff, 14, 12, 0.85, 1.0);
            spawnLightningArc(ep, ep.clone().add(new THREE.Vector3(rand(-6, 6), rand(-6, 6), rand(-4, 4))), 0x00e5ff, 0.3, 1.4);
            window.AZAudio.explosion();
          }
          if (b) {
            b.group.position.y -= rawDt * 1.45;
            b.group.rotation.z += rawDt * 0.28;
          }
          if (state.victoryPhase <= 0) {
            triggerFinalVictory();
          }
        } else {
          // Keyboard camera orbit support (Q / R)
          if (input.keys["KeyQ"]) input.yaw += rawDt * 2.1;
          if (input.keys["KeyR"]) input.yaw -= rawDt * 2.1;
          updatePlayer(dt);
          if (state.boss) updateBoss(dt);
        }
      }
      updateEntities(dt);
      updateWeather(dt, player.pos);
    }

    if (state.victoryPhase > 0 && state.boss) {
      const a = state.rawTime * 0.72;
      const bp = state.boss.group.position;
      camera.position.set(bp.x + Math.sin(a) * 26, 10 + Math.sin(a * 0.7) * 3, bp.z + Math.cos(a) * 26);
      camera.lookAt(bp.x, Math.max(2, bp.y), bp.z);
    } else {
      updateCamera(rawDt);
    }
    updatePopups(rawDt);
    updateWaypoint();

    // Overlays
    if (state.damageFlash > 0) state.damageFlash = Math.max(0, state.damageFlash - rawDt * 2.5);
    if (state.focusFlash > 0) state.focusFlash = Math.max(0, state.focusFlash - rawDt * 2.0);
    if (state.screenFlash > 0) state.screenFlash = Math.max(0, state.screenFlash - rawDt * 2.8);
    dom.fxDamage.style.opacity = String(state.damageFlash);
    dom.fxFocus.style.opacity = String(state.focusFlash);
    dom.fxSlowmo.style.opacity = String(state.slowmoTimer > 0 ? 0.72 : 0);
    if (dom.fxFlash) dom.fxFlash.style.opacity = String(state.screenFlash);
    if (dom.fxLowHp) {
      const lowRatio = state.mode === "playing" && player.health < 35 ? clamp((35 - player.health) / 35, 0, 1) * 0.85 : 0;
      dom.fxLowHp.style.opacity = String(lowRatio);
    }

    if (state.bannerTimer > 0) {
      state.bannerTimer -= rawDt;
      if (state.bannerTimer <= 0) dom.zoneBanner.classList.remove("show");
    }
    if (state.toastTimer > 0) {
      state.toastTimer -= rawDt;
      if (state.toastTimer <= 0) dom.toast.classList.remove("show");
    }

    hudAccum += rawDt;
    if (hudAccum >= 0.08 && state.mode === "playing") {
      hudAccum = 0;
      updateHUD();
    }

    renderer.render(scene, camera);
  }

  // --------------------------------------------------------------------------
  // Boot
  // --------------------------------------------------------------------------
  function boot() {
    initRenderer();
    bindEvents();
    updateMuteLabels();
    dom.bestScoreStart.textContent = getBestScore().toLocaleString();
    const params = new URLSearchParams(window.location.search);
    const qZone = parseInt(params.get("zone") || "0", 10);
    if (params.get("play") === "1" && qZone >= 0 && qZone < ZONE_META.length) {
      startGame(qZone, true);
    } else {
      loadZone(0, true);
      window.AZAudio.stopMusic(); // wait for user gesture to start music
    }
    // Expose lightweight debug hook for automated smoke tests (optional)
    window.__AZ = {
      state,
      player,
      getTerminals: () => terminals,
      getEnemies: () => enemies,
      getCrystals: () => crystals,
      getPortal: () => portal,
      getProjectiles: () => projectiles,
      getBoss: () => state.boss,
    };
    requestAnimationFrame(tick);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
