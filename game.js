import * as THREE from 'three';
import { AssetManager, AUDIO_INVENTORY } from './assetManager.js';
import { AudioManager } from './audioManager.js';
import { CharacterController, CHARACTER_DEFS } from './character.js';
import { EffectsManager } from './effects.js';
import { ObstacleManager, OBSTACLE_LABELS } from './obstacleManager.js';

/* ============================================================================
 * VIRAL RUNNER – MAIN GAME ENGINE
 * Multi-theme Indian Environment, Character Turntable, Slow-Mo Death Sequence
 * ========================================================================== */

const GAME_STATE = {
  MENU: 'MENU',
  CHARACTER_SELECT: 'CHARACTER_SELECT',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  DYING: 'DYING',
  GAMEOVER: 'GAMEOVER',
};

const THEME_CONFIG = {
  city: {
    id: 'city',
    label: 'INDIAN CITY',
    sky: 0x8fd3f8,
    fog: 0x9cd8f7,
    sunColor: 0xfff4d6,
    sunIntensity: 1.55,
    hemiSky: 0xfff8e7,
    hemiGround: 0x4f6d3a,
  },
  rally: {
    id: 'rally',
    label: 'RALLY ROAD',
    sky: 0xf4a261,
    fog: 0xf2b578,
    sunColor: 0xffd28a,
    sunIntensity: 1.65,
    hemiSky: 0xffe4b8,
    hemiGround: 0x6b5636,
  },
  village: {
    id: 'village',
    label: 'VILLAGE DUSK',
    sky: 0x6b89b5,
    fog: 0x7c97bd,
    sunColor: 0xffc88c,
    sunIntensity: 1.25,
    hemiSky: 0xcbe0ff,
    hemiGround: 0x3b592d,
  },
};

const THEME_ORDER = ['city', 'rally', 'village'];

const STORAGE_KEYS = {
  BEST: 'viral_runner_best_score',
  CHAR: 'viral_runner_character',
};

class MultiThemeEnvironment {
  constructor(scene, assetManager) {
    this.scene = scene;
    this.assets = assetManager;
    this.segmentLength = 20;
    this.segmentCount = 9;
    this.segments = [];
    this.crowdActors = [];
    this.currentTheme = 'city';
    this.buildMaterials();
    this.initSegments();
  }

  buildMaterials() {
    this.mats = {
      roadCity: new THREE.MeshStandardMaterial({ map: this.assets.getTexture('road_city'), roughness: 0.9 }),
      roadRally: new THREE.MeshStandardMaterial({ map: this.assets.getTexture('road_rally'), roughness: 0.9 }),
      roadVillage: new THREE.MeshStandardMaterial({ map: this.assets.getTexture('road_village'), roughness: 0.92 }),
      sidewalk: new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.9 }),
      shoulder: new THREE.MeshStandardMaterial({ color: 0x9c7850, roughness: 0.95 }),
      field: new THREE.MeshStandardMaterial({ map: this.assets.getTexture('field'), roughness: 0.95 }),
      pole: new THREE.MeshStandardMaterial({ color: 0x71717a, roughness: 0.6, metalness: 0.35 }),
      wire: new THREE.LineBasicMaterial({ color: 0x18181b }),
      lampGlow: new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.9 }),
      trunk: new THREE.MeshStandardMaterial({ color: 0x5c3e26, roughness: 0.9 }),
      leaf: new THREE.MeshStandardMaterial({ color: 0x36802d, roughness: 0.85 }),
      saffron: new THREE.MeshStandardMaterial({ color: 0xff8c1a, roughness: 0.6 }),
      white: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }),
      green: new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 }),
      buildingColors: [
        new THREE.MeshStandardMaterial({ color: 0xe6a15c, roughness: 0.85 }),
        new THREE.MeshStandardMaterial({ color: 0x60a5fa, roughness: 0.85 }),
        new THREE.MeshStandardMaterial({ color: 0xf87171, roughness: 0.85 }),
        new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.85 }),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.85 }),
      ],
      signs: [
        new THREE.MeshStandardMaterial({ map: this.assets.getTexture('shop_sign_chai'), roughness: 0.5 }),
        new THREE.MeshStandardMaterial({ map: this.assets.getTexture('shop_sign_kirana'), roughness: 0.5 }),
        new THREE.MeshStandardMaterial({ map: this.assets.getTexture('shop_sign_mobile'), roughness: 0.5 }),
        new THREE.MeshStandardMaterial({ map: this.assets.getTexture('shop_sign_rally'), roughness: 0.5 }),
      ],
      crowdColors: [
        new THREE.MeshStandardMaterial({ color: 0xff7a18, roughness: 0.7 }),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.7 }),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.7 }),
        new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.7 }),
        new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.7 }),
      ],
      skin: new THREE.MeshStandardMaterial({ color: 0xc98a5b, roughness: 0.7 }),
    };
  }

  createCrowdCluster(sideSign, seed) {
    const cluster = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const person = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.82, 0.28),
        this.mats.crowdColors[(seed + i) % this.mats.crowdColors.length]
      );
      body.position.y = 0.7;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), this.mats.skin);
      head.position.y = 1.32;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.14), this.mats.skin);
      arm.position.set(0.3, 1.08, 0);
      arm.rotation.z = -2.4;
      person.add(body, head, arm);
      person.position.set(sideSign * (6.2 + (i % 2) * 0.75), 0, -3 - i * 1.4);
      cluster.add(person);
      this.crowdActors.push({ mesh: person, arm, phase: seed + i * 1.3 });
    }
    return cluster;
  }

  createShopOrBuilding(idx, sideSign, isRally) {
    const g = new THREE.Group();
    const w = 4.6 + (idx % 2) * 1.1;
    const h = 3.5 + (idx % 3) * 1.1;
    const d = 4.5;
    const bMat = this.mats.buildingColors[idx % this.mats.buildingColors.length];
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bMat);
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Colorful shop signboard facing road
    const signMat = isRally ? this.mats.signs[3] : this.mats.signs[idx % 3];
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 3.6), signMat);
    sign.position.set(-sideSign * (w / 2 + 0.08), 2.55, 0);
    g.add(sign);

    g.position.set(sideSign * 12.6, 0, -9);
    return g;
  }

  createRallyArch() {
    const arch = new THREE.Group();
    [-5.8, 5.8].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 6.2, 8), this.mats.pole);
      post.position.set(px, 3.1, -6);
      post.castShadow = true;
      arch.add(post);
    });
    // Overhead tricolor bunting flags
    const banner = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.45, 0.14), this.mats.saffron);
    banner.position.set(0, 6.0, -6);
    const banner2 = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.35, 0.14), this.mats.white);
    banner2.position.set(0, 5.6, -6);
    const banner3 = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.35, 0.14), this.mats.green);
    banner3.position.set(0, 5.25, -6);
    arch.add(banner, banner2, banner3);
    return arch;
  }

  createElectricPoleAndWire(sideSign) {
    const g = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 7.6, 8), this.mats.pole);
    post.position.y = 3.8;
    post.castShadow = true;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 0.12), this.mats.pole);
    bar.position.y = 7.1;
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), this.mats.lampGlow);
    lamp.position.set(-sideSign * 0.7, 6.85, 0);
    g.add(post, bar, lamp);

    [-0.7, 0.7].forEach((ox) => {
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(ox, 7.14, 0),
        new THREE.Vector3(ox, 6.5, -this.segmentLength / 2),
        new THREE.Vector3(ox, 7.14, -this.segmentLength)
      );
      const wire = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(8)), this.mats.wire);
      g.add(wire);
    });
    g.position.set(sideSign * 7.2, 0, 0);
    return g;
  }

  createTree(scale = 1) {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.28 * scale, 2.6 * scale, 7), this.mats.trunk);
    trunk.position.y = 1.3 * scale;
    trunk.castShadow = true;
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35 * scale, 0), this.mats.leaf);
    crown.position.y = 3.1 * scale;
    crown.castShadow = true;
    tree.add(trunk, crown);
    return tree;
  }

  buildSegment(index, theme) {
    const seg = new THREE.Group();
    const L = this.segmentLength;
    const roadMat =
      theme === 'city' ? this.mats.roadCity : theme === 'rally' ? this.mats.roadRally : this.mats.roadVillage;

    const road = new THREE.Mesh(new THREE.PlaneGeometry(10.8, L), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    seg.add(road);

    [-1, 1].forEach((sign) => {
      const shoulder = new THREE.Mesh(
        new THREE.PlaneGeometry(3.4, L),
        theme === 'village' ? this.mats.shoulder : this.mats.sidewalk
      );
      shoulder.rotation.x = -Math.PI / 2;
      shoulder.position.set(sign * 7.1, -0.01, 0);
      shoulder.receiveShadow = true;
      seg.add(shoulder);

      const field = new THREE.Mesh(new THREE.PlaneGeometry(66, L), this.mats.field);
      field.rotation.x = -Math.PI / 2;
      field.position.set(sign * 41.8, -0.02, 0);
      field.receiveShadow = true;
      seg.add(field);
    });

    seg.add(this.createElectricPoleAndWire(1));

    if (theme === 'city') {
      seg.add(this.createShopOrBuilding(index, -1, false));
      if (index % 2 === 0) seg.add(this.createShopOrBuilding(index + 1, 1, false));
      const tree = this.createTree(0.95);
      tree.position.set(9.4, 0, -13);
      seg.add(tree);
      if (index % 2 === 1) seg.add(this.createCrowdCluster(-1, index));
    } else if (theme === 'rally') {
      if (index % 2 === 0) seg.add(this.createRallyArch());
      seg.add(this.createShopOrBuilding(index, 1, true));
      seg.add(this.createCrowdCluster(-1, index));
      seg.add(this.createCrowdCluster(1, index + 4));
    } else {
      const t1 = this.createTree(1.0);
      t1.position.set(-9.0, 0, -5);
      const t2 = this.createTree(1.1);
      t2.position.set(9.6, 0, -12);
      seg.add(t1, t2);
      if (index % 2 === 0) {
        const house = this.createShopOrBuilding(index, -1, false);
        house.position.x = -14.2;
        seg.add(house);
      }
    }

    return seg;
  }

  initSegments() {
    for (let i = 0; i < this.segmentCount; i++) {
      const seg = this.buildSegment(i, this.currentTheme);
      seg.position.z = -i * this.segmentLength;
      this.scene.add(seg);
      this.segments.push({ group: seg, index: i, theme: this.currentTheme });
    }
  }

  setTheme(theme) {
    if (!THEME_CONFIG[theme] || theme === this.currentTheme) return;
    this.currentTheme = theme;
  }

  rebuildAllSegments(theme) {
    this.currentTheme = theme;
    this.crowdActors = [];
    for (const item of this.segments) {
      const z = item.group.position.z;
      this.scene.remove(item.group);
      const next = this.buildSegment(item.index, theme);
      next.position.z = z;
      this.scene.add(next);
      item.group = next;
      item.theme = theme;
    }
  }

  update(dt, speed) {
    const dz = speed * dt;
    const totalLen = this.segmentCount * this.segmentLength;
    const t = performance.now() * 0.008;

    for (const item of this.segments) {
      item.group.position.z += dz;
      if (item.group.position.z > this.segmentLength) {
        item.group.position.z -= totalLen;
        if (item.theme !== this.currentTheme) {
          const z = item.group.position.z;
          this.scene.remove(item.group);
          item.group = this.buildSegment(item.index, this.currentTheme);
          item.group.position.z = z;
          item.theme = this.currentTheme;
          this.scene.add(item.group);
        }
      }
    }

    // Animate background cheering crowds
    for (const actor of this.crowdActors) {
      actor.mesh.position.y = Math.abs(Math.sin(t + actor.phase)) * 0.14;
      actor.arm.rotation.z = -2.3 + Math.sin(t * 1.4 + actor.phase) * 0.35;
    }
  }
}

class ViralRunnerGame {
  constructor() {
    this.state = GAME_STATE.MENU;
    this.themeMode = 'auto';
    this.activeTheme = 'city';

    this.speed = 18;
    this.baseSpeed = 18;
    this.maxSpeed = 42;
    this.distance = 0;
    this.score = 0;
    this.coins = 0;
    this.bestScore = Number(localStorage.getItem(STORAGE_KEYS.BEST) || 0);

    // Power-up timers
    this.speedBoostTimer = 0;
    this.magnetTimer = 0;
    this.hasShield = false;
    this.nextMilestoneCoins = 25;

    // Death slow-mo sequence
    this.slowMoTimer = 0;
    this.cameraShake = 0;
    this.pendingCrashReason = '';
    this.lastTime = performance.now();

    this.init();
  }

  async init() {
    this.assets = new AssetManager();
    await this.assets.loadConfigs();

    this.bindDOM();
    this.initThree();
    this.initAudio();
    this.buildCharacterCards();
    this.renderMappingList();
    this.bindInputs();

    const savedChar = localStorage.getItem(STORAGE_KEYS.CHAR) || 'modi';
    this.selectCharacter(savedChar, false);
    this.updateBestUI();
    this.startLoop();
  }

  bindDOM() {
    this.container = document.getElementById('game-container');
    this.hud = document.getElementById('hud');
    this.powerupBar = document.getElementById('powerup-bar');
    this.menuScreen = document.getElementById('menu-screen');
    this.characterScreen = document.getElementById('character-screen');
    this.settingsScreen = document.getElementById('settings-screen');
    this.pauseScreen = document.getElementById('pause-screen');
    this.gameoverScreen = document.getElementById('gameover-screen');

    this.hudScore = document.getElementById('hud-score');
    this.hudMultiplier = document.getElementById('hud-multiplier');
    this.hudBest = document.getElementById('hud-best');
    this.hudThemePill = document.getElementById('hud-theme-pill');
    this.hudThemeProgress = document.getElementById('hud-theme-progress');
    this.hudDistance = document.getElementById('hud-distance');
    this.hudSpeed = document.getElementById('hud-speed');
    this.hudCoins = document.getElementById('hud-coins');
    this.menuBestScore = document.getElementById('menu-best-score');
    this.menuCharAvatar = document.getElementById('menu-char-avatar');
    this.menuCharName = document.getElementById('menu-char-name');
    this.menuCharStyle = document.getElementById('menu-char-style');
    this.menuCharStrip = document.getElementById('menu-char-strip');
    this.btnMenuHearVoice = document.getElementById('btn-menu-hear-voice');
    this.btnCharHearVoice = document.getElementById('btn-char-hear-voice');

    this.badgeSpeed = document.getElementById('badge-speed');
    this.timerSpeed = document.getElementById('timer-speed');
    this.badgeMagnet = document.getElementById('badge-magnet');
    this.timerMagnet = document.getElementById('timer-magnet');
    this.badgeShield = document.getElementById('badge-shield');

    this.voiceCaption = document.getElementById('voice-caption');
    this.voiceCaptionText = document.getElementById('voice-caption-text');
    this.eventToast = document.getElementById('event-toast');
    this.audioStatusText = document.getElementById('audio-status-text');

    this.charCardsContainer = document.getElementById('char-cards');
    this.charPreviewName = document.getElementById('char-preview-name');
    this.charPreviewTagline = document.getElementById('char-preview-tagline');
    this.charPreviewTrait = document.getElementById('char-preview-trait');

    this.bgmSlider = document.getElementById('bgm-volume-slider');
    this.bgmVal = document.getElementById('bgm-volume-val');
    this.voiceSlider = document.getElementById('voice-volume-slider');
    this.voiceVal = document.getElementById('voice-volume-val');
    this.cooldownSlider = document.getElementById('cooldown-slider');
    this.cooldownVal = document.getElementById('cooldown-val');
    this.themeSelect = document.getElementById('theme-select');
    this.mappingList = document.getElementById('audio-mapping-list');

    this.goScore = document.getElementById('go-score');
    this.goDistance = document.getElementById('go-distance');
    this.goCoins = document.getElementById('go-coins');
    this.goBest = document.getElementById('go-best');
    this.crashReason = document.getElementById('crash-reason');
    this.gameoverCharLine = document.getElementById('gameover-char-line');
    this.newBestBanner = document.getElementById('new-best-banner');

    this.btnPlay = document.getElementById('btn-play');
    this.btnOpenChars = document.getElementById('btn-open-chars');
    this.btnOpenSettings = document.getElementById('btn-open-settings');
    this.btnCharBack = document.getElementById('btn-char-back');
    this.btnCharPlay = document.getElementById('btn-char-play');
    this.btnSettingsClose = document.getElementById('btn-settings-close');
    this.btnPause = document.getElementById('btn-pause');
    this.btnResume = document.getElementById('btn-resume');
    this.btnRestartPause = document.getElementById('btn-restart-pause');
    this.btnMenuPause = document.getElementById('btn-menu-pause');
    this.btnRestart = document.getElementById('btn-restart');
    this.btnGoChars = document.getElementById('btn-go-chars');
    this.btnMenuGameover = document.getElementById('btn-menu-gameover');

    this.soundButtons = [
      document.getElementById('btn-sound-hud'),
      document.getElementById('btn-sound-menu'),
      document.getElementById('btn-sound-settings'),
      document.getElementById('btn-sound-pause'),
    ];
  }

  initThree() {
    const theme = THEME_CONFIG[this.activeTheme];
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(theme.sky);
    this.scene.fog = new THREE.Fog(theme.fog, 54, 136);

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 185);
    this.camera.position.set(0, 3.6, 6.9);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.container.appendChild(this.renderer.domElement);

    this.hemiLight = new THREE.HemisphereLight(theme.hemiSky, theme.hemiGround, 0.88);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(theme.sunColor, theme.sunIntensity);
    this.sunLight.position.set(16, 28, 12);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 90;
    this.sunLight.shadow.camera.left = -20;
    this.sunLight.shadow.camera.right = 20;
    this.sunLight.shadow.camera.top = 25;
    this.sunLight.shadow.camera.bottom = -45;
    this.scene.add(this.sunLight);

    // Front spotlight for Character Selection turntable & Menu clarity
    this.showcaseLight = new THREE.PointLight(0xfff5e0, 0, 16);
    this.showcaseLight.position.set(-1.5, 2.8, -3.4);
    this.scene.add(this.showcaseLight);

    this.environment = new MultiThemeEnvironment(this.scene, this.assets);
    this.player = new CharacterController();
    this.scene.add(this.player.group);
    this.obstacleManager = new ObstacleManager(this.scene);
    this.obstacleManager.approachTriggerDistance = this.assets.audioMapping.approachTriggerDistance || 22;
    this.effects = new EffectsManager(this.scene, this.assets.vfxConfig);

    window.addEventListener('resize', () => this.onResize());
  }

  initAudio() {
    this.audio = new AudioManager(this.assets, {
      onStatusChange: (msg, isFallback) => {
        this.audioStatusText.textContent = msg;
        this.audioStatusText.classList.toggle('fallback', isFallback);
      },
      onVoiceCaption: (eventName, fileName) => {
        this.showVoiceCaption(`${eventName.toUpperCase()}: ${fileName}`);
      },
    });
    this.syncSoundButtons();
  }

  buildCharacterCards() {
    this.charCardsContainer.innerHTML = '';
    this.menuCharStrip.innerHTML = '';

    Object.values(CHARACTER_DEFS).forEach((charDef) => {
      // Full card in 3D Character Selection screen
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'char-card';
      btn.dataset.charId = charDef.id;
      btn.innerHTML = `
        <div class="char-card-top">
          <span class="char-card-avatar" style="background:${charDef.accent}">${charDef.badge || charDef.name.slice(0, 2).toUpperCase()}</span>
          <span class="char-card-name">${charDef.name}</span>
        </div>
        <div class="char-card-sub">${charDef.tagline}</div>
        <div class="char-card-voice">🔊 Tap to Hear Voice</div>
      `;
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.selectCharacter(charDef.id, true);
      });
      this.charCardsContainer.appendChild(btn);

      // Quick character switcher chip on Main Menu
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'quick-char-btn';
      chip.dataset.charId = charDef.id;
      chip.title = `${charDef.name} (${charDef.tagline})`;
      chip.innerHTML = `
        <span class="quick-char-dot" style="background:${charDef.accent}">${charDef.badge || charDef.name.slice(0, 2).toUpperCase()}</span>
        <span class="quick-char-label">${charDef.name.split(' ')[0]}</span>
      `;
      chip.addEventListener('click', () => {
        this.audio.unlock();
        this.selectCharacter(charDef.id, true);
      });
      this.menuCharStrip.appendChild(chip);
    });
  }

  renderMappingList() {
    const map = this.assets.audioMapping;
    const rows = [
      `<strong>BGM:</strong> ${map.bgm.split('/').pop()}`,
      `<strong>Modi:</strong> ${(map.characters.modi?.select || []).map((p) => p.split('/').pop()).join(', ')}`,
      `<strong>Rahul:</strong> ${(map.characters.rahul?.select || []).map((p) => p.split('/').pop()).join(', ')}`,
      `<strong>Trump:</strong> ${(map.characters.trump?.select || []).map((p) => p.split('/').pop()).join(', ')}`,
      `<strong>Gandhi:</strong> ${(map.characters.gandhi?.select || []).map((p) => p.split('/').pop()).join(', ')}`,
      `<strong>Amitabh:</strong> ${(map.characters.amitabh?.select || []).map((p) => p.split('/').pop()).join(', ')}`,
      `<strong>Grout Wale:</strong> ${(map.characters.grout?.select || []).map((p) => p.split('/').pop()).join(', ')}`,
      `<strong>Total Loaded:</strong> ${AUDIO_INVENTORY.length} MP3s`,
    ];
    this.mappingList.innerHTML = rows.map((r) => `<div>${r}</div>`).join('');
  }

  selectCharacter(charId, playGreeting = false) {
    const def = CHARACTER_DEFS[charId] || CHARACTER_DEFS.modi;
    this.player.setCharacter(def.id);
    localStorage.setItem(STORAGE_KEYS.CHAR, def.id);

    this.menuCharAvatar.textContent = def.badge || def.name.slice(0, 2).toUpperCase();
    this.menuCharAvatar.style.background = def.accent;
    this.menuCharName.textContent = def.name;
    this.menuCharStyle.textContent = def.tagline;
    this.charPreviewName.textContent = def.name;
    this.charPreviewTagline.textContent = def.tagline;
    this.charPreviewTrait.textContent = def.speedStyle;

    Array.from(this.charCardsContainer.children).forEach((el) => {
      el.classList.toggle('selected', el.dataset.charId === def.id);
    });
    Array.from(this.menuCharStrip.children).forEach((el) => {
      el.classList.toggle('selected', el.dataset.charId === def.id);
    });

    if (playGreeting) {
      this.audio.triggerEvent(def.id, 'select', { interrupt: true, bypassCooldown: true });
    }
  }

  bindInputs() {
    const unlockOnce = () => this.audio.unlock();
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });

    this.btnPlay.addEventListener('click', () => this.startGame());
    this.btnCharPlay.addEventListener('click', () => this.startGame());
    this.btnRestart.addEventListener('click', () => this.startGame());
    this.btnRestartPause.addEventListener('click', () => this.startGame());

    this.btnOpenChars.addEventListener('click', () => this.openCharacterSelect());
    this.btnGoChars.addEventListener('click', () => this.openCharacterSelect());
    this.btnCharBack.addEventListener('click', () => this.goToMenu());

    const hearActiveVoice = () => {
      this.audio.unlock();
      if (!this.audio.soundEnabled) this.toggleSound();
      this.audio.triggerEvent(this.player.characterId, 'select', {
        interrupt: true,
        bypassCooldown: true,
      });
    };
    this.btnMenuHearVoice.addEventListener('click', hearActiveVoice);
    this.btnCharHearVoice.addEventListener('click', hearActiveVoice);

    this.btnOpenSettings.addEventListener('click', () => {
      this.audio.unlock();
      this.settingsScreen.classList.remove('hidden');
    });
    this.btnSettingsClose.addEventListener('click', () => {
      this.settingsScreen.classList.add('hidden');
    });

    this.btnPause.addEventListener('click', () => this.togglePause());
    this.btnResume.addEventListener('click', () => this.resumeGame());
    this.btnMenuPause.addEventListener('click', () => this.goToMenu());
    this.btnMenuGameover.addEventListener('click', () => this.goToMenu());

    this.soundButtons.forEach((btn) => btn.addEventListener('click', () => this.toggleSound()));

    this.bgmSlider.addEventListener('input', (e) => {
      const pct = Number(e.target.value);
      this.audio.setBgmVolume(pct / 100);
      this.bgmVal.textContent = `${pct}%`;
    });

    this.voiceSlider.addEventListener('input', (e) => {
      const pct = Number(e.target.value);
      this.audio.setVoiceVolume(pct / 100);
      this.voiceVal.textContent = `${pct}%`;
    });

    this.cooldownSlider.addEventListener('input', (e) => {
      const ms = Number(e.target.value);
      this.audio.setCooldownMs(ms);
      this.cooldownVal.textContent = `${(ms / 1000).toFixed(1)} s`;
    });

    this.themeSelect.addEventListener('change', (e) => {
      this.themeMode = e.target.value;
      if (this.themeMode !== 'auto') {
        this.activeTheme = this.themeMode;
        this.environment.rebuildAllSegments(this.activeTheme);
        this.hudThemePill.textContent = THEME_CONFIG[this.activeTheme].label;
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        if (!this.settingsScreen.classList.contains('hidden')) {
          this.settingsScreen.classList.add('hidden');
          return;
        }
        if (this.state === GAME_STATE.PLAYING || this.state === GAME_STATE.PAUSED) {
          e.preventDefault();
          this.togglePause();
        }
        return;
      }

      if (this.state !== GAME_STATE.PLAYING) return;

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        this.player.moveLeft();
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        this.player.moveRight();
      } else if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        if (this.player.jump()) {
          this.audio.playSfx('jump');
          this.effects.emitDust(this.player.x, 0, 0, 5);
          this.audio.triggerEvent(this.player.characterId, 'jump');
        }
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        if (this.player.slide()) {
          this.audio.playSfx('slide');
          this.effects.emitDust(this.player.x, 0, 0, 4);
        }
      }
    });

    // Mobile swipe gestures
    let touchStartX = 0;
    let touchStartY = 0;
    let swipeHandled = false;
    this.container.addEventListener(
      'touchstart',
      (e) => {
        this.audio.unlock();
        if (!e.touches.length) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        swipeHandled = false;
      },
      { passive: true }
    );
    this.container.addEventListener(
      'touchmove',
      (e) => {
        if (this.state !== GAME_STATE.PLAYING || swipeHandled || !e.touches.length) return;
        const dx = e.touches[0].clientX - touchStartX;
        const dy = e.touches[0].clientY - touchStartY;
        if (Math.abs(dx) < 28 && Math.abs(dy) < 28) return;
        swipeHandled = true;
        if (Math.abs(dx) > Math.abs(dy)) {
          if (dx < 0) this.player.moveLeft();
          else this.player.moveRight();
        } else if (dy < 0) {
          if (this.player.jump()) {
            this.audio.playSfx('jump');
            this.audio.triggerEvent(this.player.characterId, 'jump');
          }
        } else if (this.player.slide()) {
          this.audio.playSfx('slide');
        }
      },
      { passive: true }
    );
  }

  onResize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  toggleSound() {
    this.audio.unlock();
    this.audio.setSoundEnabled(!this.audio.soundEnabled);
    this.syncSoundButtons();
  }

  syncSoundButtons() {
    const on = this.audio.soundEnabled;
    this.soundButtons[0].textContent = on ? '🔊' : '🔇';
    this.soundButtons[1].textContent = on ? '🔊 Sound: ON' : '🔇 Sound: OFF';
    this.soundButtons[2].textContent = on ? '🔊 Sound: ON' : '🔇 Sound: OFF';
    this.soundButtons[3].textContent = on ? '🔊 Sound: ON' : '🔇 Sound: OFF';
  }

  showVoiceCaption(text) {
    this.voiceCaptionText.textContent = text;
    this.voiceCaption.classList.toggle(
      'top-edge',
      this.state === GAME_STATE.DYING || this.state === GAME_STATE.GAMEOVER || this.state === GAME_STATE.MENU
    );
    this.voiceCaption.classList.remove('hidden');
    clearTimeout(this.captionTimer);
    this.captionTimer = window.setTimeout(() => {
      this.voiceCaption.classList.add('hidden');
    }, 1800);
  }

  showToast(text) {
    this.eventToast.textContent = text;
    this.eventToast.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.eventToast.classList.add('hidden');
    }, 1500);
  }

  openCharacterSelect() {
    this.audio.unlock();
    this.state = GAME_STATE.CHARACTER_SELECT;
    this.audio.pauseBgm();
    this.player.reset();
    this.obstacleManager.clearAll();
    this.effects.clear();
    this.hud.classList.add('hidden');
    this.powerupBar.classList.add('hidden');
    this.menuScreen.classList.add('hidden');
    this.gameoverScreen.classList.add('hidden');
    this.characterScreen.classList.remove('hidden');
  }

  goToMenu() {
    this.state = GAME_STATE.MENU;
    this.audio.pauseBgm();
    this.player.reset();
    this.obstacleManager.clearAll();
    this.effects.clear();
    this.hud.classList.add('hidden');
    this.powerupBar.classList.add('hidden');
    this.pauseScreen.classList.add('hidden');
    this.characterScreen.classList.add('hidden');
    this.gameoverScreen.classList.add('hidden');
    this.menuScreen.classList.remove('hidden');
    this.updateBestUI();
  }

  startGame() {
    this.audio.unlock();
    this.state = GAME_STATE.PLAYING;
    this.speed = this.baseSpeed;
    this.distance = 0;
    this.score = 0;
    this.coins = 0;
    this.speedBoostTimer = 0;
    this.magnetTimer = 0;
    this.hasShield = false;
    this.nextMilestoneCoins = 25;
    this.slowMoTimer = 0;
    this.cameraShake = 0;

    if (this.themeMode === 'auto') {
      this.activeTheme = 'city';
      this.environment.setTheme('city');
    }

    this.player.reset();
    this.obstacleManager.clearAll();
    this.effects.clear();
    this.audio.startBgm(true);

    this.menuScreen.classList.add('hidden');
    this.characterScreen.classList.add('hidden');
    this.settingsScreen.classList.add('hidden');
    this.pauseScreen.classList.add('hidden');
    this.gameoverScreen.classList.add('hidden');
    this.hud.classList.remove('hidden');
    this.powerupBar.classList.remove('hidden');
    this.updateHUD();
  }

  togglePause() {
    if (this.state === GAME_STATE.PLAYING) {
      this.state = GAME_STATE.PAUSED;
      this.audio.pauseBgm();
      this.pauseScreen.classList.remove('hidden');
    } else if (this.state === GAME_STATE.PAUSED) {
      this.resumeGame();
    }
  }

  resumeGame() {
    if (this.state !== GAME_STATE.PAUSED) return;
    this.state = GAME_STATE.PLAYING;
    this.audio.startBgm(false);
    this.pauseScreen.classList.add('hidden');
    this.lastTime = performance.now();
  }

  handleObstacleCollision(obs) {
    // Turbo Speed Boost smashes safely through obstacles!
    if (this.speedBoostTimer > 0) {
      this.effects.emitExplosion(obs.x, 0.6, obs.z, 'explosion');
      this.cameraShake = 0.28;
      this.score += 50;
      this.showToast('⚡ TURBO SMASH +50!');
      return true;
    }

    // Shield absorbs 1 crash cleanly
    if (this.hasShield) {
      this.hasShield = false;
      this.audio.playSfx('shield_break');
      this.effects.emitExplosion(this.player.x, this.player.y + 0.5, 0, 'shield');
      this.effects.triggerScreenFlash('rgba(56, 189, 248, 0.45)', 200);
      this.cameraShake = 0.42;
      this.showToast('🛡️ SHIELD SAVED YOU!');
      return true;
    }

    // Fatal Crash -> Slow-motion dramatic death sequence!
    this.state = GAME_STATE.DYING;
    this.slowMoTimer = this.assets.vfxConfig.slowMoDurationSec || 1.15;
    this.pendingCrashReason = OBSTACLE_LABELS[obs.type] || 'CRASHED ON THE ROAD!';
    this.cameraShake = this.assets.vfxConfig.cameraShakeCrash || 0.85;

    this.player.triggerDramaticDeath();
    this.effects.emitExplosion(this.player.x, this.player.y + 0.4, 0, 'explosion');
    this.effects.triggerScreenFlash('rgba(255, 55, 35, 0.6)', 280);
    this.effects.updateScreenSpeedVfx(0, false, false);

    this.audio.pauseBgm();
    this.audio.playSfx('crash');
    this.audio.triggerEvent(this.player.characterId, 'death', {
      interrupt: true,
      bypassCooldown: true,
    });
    return false;
  }

  finalizeGameOver() {
    this.state = GAME_STATE.GAMEOVER;
    const finalScore = Math.floor(this.score);
    const isNewBest = finalScore > this.bestScore;
    if (isNewBest) {
      this.bestScore = finalScore;
      localStorage.setItem(STORAGE_KEYS.BEST, String(this.bestScore));
    }
    this.updateBestUI();

    const charName = CHARACTER_DEFS[this.player.characterId]?.name || 'Runner';
    this.crashReason.textContent = this.pendingCrashReason;
    this.gameoverCharLine.textContent = `Runner: ${charName}`;
    this.goScore.textContent = String(finalScore);
    this.goDistance.textContent = `${Math.floor(this.distance)} m`;
    this.goCoins.textContent = String(this.coins);
    this.goBest.textContent = String(this.bestScore);
    this.newBestBanner.classList.toggle('hidden', !isNewBest);
    this.gameoverScreen.classList.remove('hidden');
  }

  updateBestUI() {
    this.hudBest.textContent = String(this.bestScore);
    this.menuBestScore.textContent = String(this.bestScore);
  }

  getMultiplier() {
    return 1 + Math.min(4, Math.floor(this.distance / 200));
  }

  updateHUD() {
    this.hudScore.textContent = String(Math.floor(this.score));
    this.hudMultiplier.textContent = `${this.getMultiplier()}x`;
    this.hudDistance.textContent = `${Math.floor(this.distance)} m`;
    this.hudSpeed.textContent = `${Math.round(this.speed * 3.6)} km/h`;
    this.hudCoins.textContent = String(this.coins);
    this.hudThemePill.textContent = THEME_CONFIG[this.activeTheme].label;

    const themePct = this.themeMode === 'auto' ? ((this.distance % 200) / 200) * 100 : 100;
    this.hudThemeProgress.style.width = `${themePct.toFixed(1)}%`;

    this.badgeSpeed.classList.toggle('hidden', this.speedBoostTimer <= 0);
    this.timerSpeed.textContent = `${Math.ceil(this.speedBoostTimer)}s`;

    this.badgeMagnet.classList.toggle('hidden', this.magnetTimer <= 0);
    this.timerMagnet.textContent = `${Math.ceil(this.magnetTimer)}s`;

    this.badgeShield.classList.toggle('hidden', !this.hasShield);
  }

  updateEnvironmentTheme(dt) {
    if (this.themeMode === 'auto') {
      const idx = Math.floor(this.distance / 200) % THEME_ORDER.length;
      const targetTheme = THEME_ORDER[idx];
      if (targetTheme !== this.activeTheme) {
        this.activeTheme = targetTheme;
        this.environment.setTheme(targetTheme);
        this.showToast(`🌍 ENTERING ${THEME_CONFIG[targetTheme].label}`);
      }
    }

    const cfg = THEME_CONFIG[this.activeTheme];
    const blend = 1 - Math.exp(-1.5 * dt);
    this.scene.background.lerp(new THREE.Color(cfg.sky), blend);
    this.scene.fog.color.lerp(new THREE.Color(cfg.fog), blend);
    this.sunLight.color.lerp(new THREE.Color(cfg.sunColor), blend);
    this.sunLight.intensity = THREE.MathUtils.lerp(this.sunLight.intensity, cfg.sunIntensity, blend);
    this.hemiLight.color.lerp(new THREE.Color(cfg.hemiSky), blend);
    this.hemiLight.groundColor.lerp(new THREE.Color(cfg.hemiGround), blend);
  }

  updateCamera(dt) {
    let shakeX = 0;
    let shakeY = 0;
    if (this.cameraShake > 0) {
      this.cameraShake = Math.max(0, this.cameraShake - dt * 1.6);
      shakeX = (Math.random() - 0.5) * this.cameraShake;
      shakeY = (Math.random() - 0.5) * this.cameraShake;
    }

    if (this.state === GAME_STATE.CHARACTER_SELECT) {
      // Showcase turntable camera facing front of selected 3D character
      this.showcaseLight.intensity = THREE.MathUtils.lerp(this.showcaseLight.intensity, 18, 8 * dt);
      const lerp = 1 - Math.exp(-8 * dt);
      this.camera.position.lerp(new THREE.Vector3(0, 1.9, -4.7), lerp);
      this.camera.lookAt(0, 1.35, 0);
      return;
    }

    this.showcaseLight.intensity = THREE.MathUtils.lerp(this.showcaseLight.intensity, 0, 8 * dt);

    if (this.state === GAME_STATE.DYING || this.state === GAME_STATE.GAMEOVER) {
      // Dramatic zoom-in on fallen character
      const lerp = 1 - Math.exp(-4.5 * dt);
      this.camera.position.lerp(new THREE.Vector3(this.player.x + 1.4, 2.2, 3.6), lerp);
      this.camera.position.x += shakeX;
      this.camera.position.y += shakeY;
      this.camera.lookAt(this.player.x, 0.9, 0);
      return;
    }

    const targetCamX = this.player.x * 0.65;
    const targetCamY = 3.6 + this.player.y * 0.45;
    const lerp = 1 - Math.exp(-9 * dt);
    this.camera.position.x += (targetCamX - this.camera.position.x) * lerp + shakeX;
    this.camera.position.y += (targetCamY - this.camera.position.y) * lerp + shakeY;
    this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, 6.9, lerp);

    const targetFov = this.speedBoostTimer > 0 ? 74 : 62 + ((this.speed - this.baseSpeed) / (this.maxSpeed - this.baseSpeed)) * 8;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, 5 * dt);
      this.camera.updateProjectionMatrix();
    }

    this.camera.lookAt(this.player.x * 0.48, 1.45 + this.player.y * 0.35, -16);
  }

  step(rawDt) {
    if (this.state === GAME_STATE.MENU) {
      this.environment.update(rawDt, 8);
      this.player.update(rawDt, 8, false, false);
      this.updateCamera(rawDt);
      return;
    }

    if (this.state === GAME_STATE.CHARACTER_SELECT) {
      this.environment.update(rawDt, 3.5);
      this.player.update(rawDt, 0, false, true);
      this.updateCamera(rawDt);
      return;
    }

    if (this.state === GAME_STATE.PAUSED) {
      return;
    }

    if (this.state === GAME_STATE.DYING) {
      const slowScale = this.assets.vfxConfig.slowMoTimeScale || 0.24;
      const slowDt = rawDt * slowScale;
      this.slowMoTimer -= rawDt;
      this.player.update(slowDt, 0, false);
      this.effects.update(slowDt, { x: this.player.x, y: this.player.y, isGrounded: false, hasShield: false, hasMagnet: false }, false);
      this.updateCamera(rawDt);
      if (this.slowMoTimer <= 0) {
        this.finalizeGameOver();
      }
      return;
    }

    if (this.state === GAME_STATE.GAMEOVER) {
      this.player.update(rawDt, 0, false);
      this.effects.update(rawDt, { x: this.player.x, y: this.player.y, isGrounded: false, hasShield: false, hasMagnet: false }, false);
      this.updateCamera(rawDt);
      return;
    }

    // Active PLAYING state
    if (this.speedBoostTimer > 0) this.speedBoostTimer = Math.max(0, this.speedBoostTimer - rawDt);
    if (this.magnetTimer > 0) this.magnetTimer = Math.max(0, this.magnetTimer - rawDt);

    this.baseSpeed = Math.min(this.maxSpeed, 18 + this.distance * 0.015);
    this.speed = this.speedBoostTimer > 0 ? this.baseSpeed + 16 : this.baseSpeed;

    const frameDist = this.speed * rawDt;
    this.distance += frameDist;
    this.score += frameDist * this.getMultiplier() * 1.25;

    this.updateEnvironmentTheme(rawDt);
    this.environment.update(rawDt, this.speed);
    this.player.update(rawDt, this.speed, true);

    const playerBox = this.player.getHitbox();
    this.obstacleManager.update(
      rawDt,
      this.speed,
      playerBox,
      this.player.x,
      this.player.y,
      this.magnetTimer > 0,
      {
        onApproach: (obs) => {
          return Boolean(this.audio.triggerEvent(this.player.characterId, 'approach'));
        },
        onNearMiss: () => {
          this.score += 35 * this.getMultiplier();
          this.cameraShake = Math.max(this.cameraShake, this.assets.vfxConfig.cameraShakeNearMiss || 0.24);
          this.showToast('🔥 CLOSE CALL +35!');
          this.audio.triggerEvent(this.player.characterId, 'near_miss');
        },
        onObstacleHit: (obs) => this.handleObstacleCollision(obs),
        onCollectCoin: (coin) => {
          this.coins += 1;
          this.score += 15 * this.getMultiplier();
          this.audio.playSfx('coin');
          this.effects.emitCoinBurst(coin.x, coin.y, 0);
          if (this.coins >= this.nextMilestoneCoins) {
            this.nextMilestoneCoins += 25;
            this.effects.emitConfetti(this.player.x, this.player.y, 0);
            this.showToast(`🎉 ${this.coins} COINS MILESTONE!`);
            this.audio.triggerEvent(this.player.characterId, 'coin_milestone', { bypassCooldown: true });
          }
        },
        onCollectPowerup: (pu) => {
          this.effects.emitConfetti(pu.x, pu.y, 0);
          this.audio.triggerEvent(this.player.characterId, 'powerup', { bypassCooldown: true });
          if (pu.type === 'speed') {
            this.speedBoostTimer = 6.0;
            this.showToast('⚡ TURBO SPEED BOOST!');
          } else if (pu.type === 'magnet') {
            this.magnetTimer = 9.0;
            this.showToast('🧲 COIN MAGNET ACTIVE!');
          } else {
            this.hasShield = true;
            this.showToast('🛡️ SURAKSHA SHIELD READY!');
          }
        },
      }
    );

    // Trigger funny slide clip when sliding under overhead barricade
    if (this.player.isSliding()) {
      for (const obs of this.obstacleManager.obstacles) {
        if (obs.type === 'overhead_barricade' && Math.abs(obs.z) < 0.8 && Math.abs(obs.x - this.player.x) < 1.2) {
          this.audio.triggerEvent(this.player.characterId, 'slide');
        }
      }
    }

    this.effects.update(
      rawDt,
      {
        x: this.player.x,
        y: this.player.y,
        isGrounded: this.player.isGrounded,
        hasShield: this.hasShield,
        hasMagnet: this.magnetTimer > 0,
      },
      true
    );
    this.effects.updateScreenSpeedVfx(this.speed, this.speedBoostTimer > 0, true);

    this.updateCamera(rawDt);
    this.updateHUD();
  }

  startLoop() {
    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.step(dt);
      this.renderer.render(this.scene, this.camera);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}

const game = new ViralRunnerGame();
window.__VIRAL_RUNNER__ = game;
