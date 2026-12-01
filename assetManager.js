import * as THREE from 'three';

/* ============================================================================
 * ASSET MANAGER
 * Manages audio asset inventory, configurable audio mapping, JSON configs,
 * and cached procedural Three.js textures.
 * ========================================================================== */

export const AUDIO_INVENTORY = [
  { file: 'subway-surfers.mp3', role: 'Background Music (Loop)', durationSec: 11.82 },
  // Modi
  { file: 'modi-sab-changasi.mp3', role: 'Modi Select / Power-up', durationSec: 3.97 },
  { file: 'wah-modiji-wah.mp3', role: 'Modi Select / Jump / Near-Miss', durationSec: 1.72 },
  { file: 'modis-oh-my-god.mp3', role: 'Modi Select / Jump / Approach', durationSec: 1.25 },
  { file: 'is-ka-karan-narendar-modi.mp3', role: 'Modi Approach', durationSec: 3.29 },
  { file: 'lavden-bhojyam.mp3', role: 'Modi Slide / Approach', durationSec: 1.4 },
  { file: 'modi-modi-modi-modi-kids.mp3', role: 'Modi Rally Power-up', durationSec: 7.44 },
  { file: 'modi-ji-rona-band-kijiye.mp3', role: 'Modi Death Reaction', durationSec: 4.13 },
  { file: 'modi-ji-bhojyam.mp3', role: 'Modi Death Reaction', durationSec: 10.58 },
  // Rahul
  { file: 'maja-aaya.mp3', role: 'Rahul Select / Jump / Near-Miss', durationSec: 3.31 },
  { file: 'aloo-machine.mp3', role: 'Rahul Select / Approach / Power-up', durationSec: 6.19 },
  { file: 'rahul-gandhi-khatam-tata-good-bye.mp3', role: 'Rahul Death / Game Over', durationSec: 6.39 },
  // Trump
  { file: 'donald-trump-approves-this.mp3', role: 'Trump Select / Power-up', durationSec: 4.16 },
  { file: 'donald-trump-fake-news-sound-effect.mp3', role: 'Trump Select / Jump / Slide', durationSec: 1.44 },
  { file: 'donald-trump-made-in-china.mp3', role: 'Trump Jump / Slide / Near-Miss', durationSec: 1.36 },
  { file: 'i_will_build_a_great_great_wall_on_our_southern_bo.mp3', role: 'Trump Approach / Death', durationSec: 9.86 },
  { file: 'donald-trump-bye-bye.mp3', role: 'Trump Death', durationSec: 1.49 },
  // Gandhi
  { file: 'gandhi-ji-meme.mp3', role: 'Gandhi Select / Jump / Death', durationSec: 10.75 },
  { file: 'gandhi-ji-funny-speech.mp3', role: 'Gandhi Select / Approach / Death', durationSec: 14.95 },
  // Amitabh
  { file: '7-crore-amitabh-baccan.mp3', role: 'Amitabh Select / Jump / Milestone', durationSec: 3.52 },
  { file: 'itne-paise.mp3', role: 'Amitabh Select / Slide / Milestone', durationSec: 4.47 },
  { file: 'kbc-answer-locked-in.mp3', role: 'Amitabh Power-up', durationSec: 14.61 },
  { file: 'is-sajjan-ko-kya-takleef-hai-bhai.mp3', role: 'Amitabh Approach / Slide', durationSec: 2.27 },
  { file: 'ma-ka-bhosda-aag.mp3', role: 'Amitabh Approach / Death', durationSec: 2.13 },
  { file: 'angry-amitabh.mp3', role: 'Amitabh Death', durationSec: 10.3 },
  // Grout Wale Bhai
  { file: 'grout-bhar-denge.mp3', role: 'Grout Wale Select / Jump / Approach / Death', durationSec: 2.51 },
];

export const DEFAULT_AUDIO_MAPPING = {
  bgm: 'assets/audio/subway-surfers.mp3',
  defaultCooldownMs: 2200,
  approachTriggerDistance: 22,
  events: {
    approach: [
      'assets/audio/is-sajjan-ko-kya-takleef-hai-bhai.mp3',
      'assets/audio/lavden-bhojyam.mp3',
      'assets/audio/donald-trump-made-in-china.mp3',
      'assets/audio/ma-ka-bhosda-aag.mp3',
    ],
    jump: [
      'assets/audio/wah-modiji-wah.mp3',
      'assets/audio/maja-aaya.mp3',
      'assets/audio/donald-trump-made-in-china.mp3',
    ],
    slide: [
      'assets/audio/lavden-bhojyam.mp3',
      'assets/audio/ma-ka-bhosda-aag.mp3',
      'assets/audio/is-sajjan-ko-kya-takleef-hai-bhai.mp3',
    ],
    near_miss: [
      'assets/audio/wah-modiji-wah.mp3',
      'assets/audio/maja-aaya.mp3',
    ],
    powerup: [
      'assets/audio/7-crore-amitabh-baccan.mp3',
      'assets/audio/maja-aaya.mp3',
      'assets/audio/wah-modiji-wah.mp3',
    ],
    coin_milestone: ['assets/audio/7-crore-amitabh-baccan.mp3'],
    crash: [
      'assets/audio/rahul-gandhi-khatam-tata-good-bye.mp3',
      'assets/audio/angry-amitabh.mp3',
      'assets/audio/modi-ji-bhojyam.mp3',
      'assets/audio/gandhi-ji-meme.mp3',
      'assets/audio/i_will_build_a_great_great_wall_on_our_southern_bo.mp3',
    ],
  },
  characters: {
    modi: {
      select: ['assets/audio/modi-sab-changasi.mp3', 'assets/audio/wah-modiji-wah.mp3', 'assets/audio/modis-oh-my-god.mp3'],
      jump: ['assets/audio/wah-modiji-wah.mp3', 'assets/audio/modis-oh-my-god.mp3'],
      slide: ['assets/audio/lavden-bhojyam.mp3', 'assets/audio/modis-oh-my-god.mp3'],
      approach: ['assets/audio/modis-oh-my-god.mp3', 'assets/audio/is-ka-karan-narendar-modi.mp3', 'assets/audio/lavden-bhojyam.mp3'],
      near_miss: ['assets/audio/wah-modiji-wah.mp3', 'assets/audio/modi-sab-changasi.mp3'],
      powerup: ['assets/audio/modi-sab-changasi.mp3', 'assets/audio/modi-modi-modi-modi-kids.mp3'],
      death: ['assets/audio/modi-ji-rona-band-kijiye.mp3', 'assets/audio/modi-ji-bhojyam.mp3'],
    },
    rahul: {
      select: ['assets/audio/maja-aaya.mp3', 'assets/audio/aloo-machine.mp3'],
      jump: ['assets/audio/maja-aaya.mp3'],
      slide: ['assets/audio/maja-aaya.mp3', 'assets/audio/aloo-machine.mp3'],
      approach: ['assets/audio/aloo-machine.mp3', 'assets/audio/maja-aaya.mp3'],
      near_miss: ['assets/audio/maja-aaya.mp3'],
      powerup: ['assets/audio/aloo-machine.mp3', 'assets/audio/maja-aaya.mp3'],
      death: ['assets/audio/rahul-gandhi-khatam-tata-good-bye.mp3'],
    },
    trump: {
      select: [
        'assets/audio/donald-trump-approves-this.mp3',
        'assets/audio/donald-trump-fake-news-sound-effect.mp3',
        'assets/audio/donald-trump-made-in-china.mp3',
      ],
      jump: ['assets/audio/donald-trump-made-in-china.mp3', 'assets/audio/donald-trump-fake-news-sound-effect.mp3'],
      slide: ['assets/audio/donald-trump-fake-news-sound-effect.mp3', 'assets/audio/donald-trump-made-in-china.mp3'],
      approach: [
        'assets/audio/i_will_build_a_great_great_wall_on_our_southern_bo.mp3',
        'assets/audio/donald-trump-fake-news-sound-effect.mp3',
      ],
      near_miss: ['assets/audio/donald-trump-approves-this.mp3', 'assets/audio/donald-trump-made-in-china.mp3'],
      powerup: ['assets/audio/donald-trump-approves-this.mp3'],
      death: ['assets/audio/donald-trump-bye-bye.mp3', 'assets/audio/i_will_build_a_great_great_wall_on_our_southern_bo.mp3'],
    },
    gandhi: {
      select: ['assets/audio/gandhi-ji-meme.mp3', 'assets/audio/gandhi-ji-funny-speech.mp3'],
      jump: ['assets/audio/gandhi-ji-meme.mp3'],
      slide: ['assets/audio/gandhi-ji-meme.mp3'],
      approach: ['assets/audio/gandhi-ji-funny-speech.mp3', 'assets/audio/gandhi-ji-meme.mp3'],
      near_miss: ['assets/audio/gandhi-ji-meme.mp3'],
      powerup: ['assets/audio/gandhi-ji-funny-speech.mp3'],
      death: ['assets/audio/gandhi-ji-meme.mp3', 'assets/audio/gandhi-ji-funny-speech.mp3'],
    },
    amitabh: {
      select: ['assets/audio/7-crore-amitabh-baccan.mp3', 'assets/audio/itne-paise.mp3'],
      jump: ['assets/audio/7-crore-amitabh-baccan.mp3'],
      slide: ['assets/audio/itne-paise.mp3', 'assets/audio/is-sajjan-ko-kya-takleef-hai-bhai.mp3'],
      approach: ['assets/audio/is-sajjan-ko-kya-takleef-hai-bhai.mp3', 'assets/audio/ma-ka-bhosda-aag.mp3'],
      near_miss: ['assets/audio/7-crore-amitabh-baccan.mp3', 'assets/audio/itne-paise.mp3'],
      powerup: ['assets/audio/7-crore-amitabh-baccan.mp3', 'assets/audio/kbc-answer-locked-in.mp3'],
      death: ['assets/audio/angry-amitabh.mp3', 'assets/audio/ma-ka-bhosda-aag.mp3'],
    },
    grout: {
      select: ['assets/audio/grout-bhar-denge.mp3'],
      jump: ['assets/audio/grout-bhar-denge.mp3'],
      slide: ['assets/audio/grout-bhar-denge.mp3', 'assets/audio/is-sajjan-ko-kya-takleef-hai-bhai.mp3'],
      approach: ['assets/audio/grout-bhar-denge.mp3'],
      near_miss: ['assets/audio/grout-bhar-denge.mp3', 'assets/audio/wah-modiji-wah.mp3'],
      powerup: ['assets/audio/grout-bhar-denge.mp3', 'assets/audio/7-crore-amitabh-baccan.mp3'],
      death: ['assets/audio/grout-bhar-denge.mp3', 'assets/audio/rahul-gandhi-khatam-tata-good-bye.mp3'],
    },
  },
};

export class AssetManager {
  constructor() {
    this.textures = new Map();
    this.audioMapping = structuredClone(DEFAULT_AUDIO_MAPPING);
    this.charactersMeta = [];
    this.vfxConfig = {
      dustSpawnInterval: 0.06,
      maxParticles: 90,
      slowMoDurationSec: 1.15,
      slowMoTimeScale: 0.24,
      cameraShakeCrash: 0.85,
      cameraShakeNearMiss: 0.24,
    };
  }

  async loadConfigs() {
    const [audioMap, charMeta, vfx] = await Promise.all([
      this.fetchJson('assets/audio/audioMapping.json'),
      this.fetchJson('assets/models/characters.json'),
      this.fetchJson('assets/effects/vfxConfig.json'),
    ]);
    if (audioMap) this.audioMapping = audioMap;
    if (charMeta?.characters) this.charactersMeta = charMeta.characters;
    if (vfx) this.vfxConfig = { ...this.vfxConfig, ...vfx };
  }

  async fetchJson(path) {
    try {
      const res = await fetch(path, { cache: 'no-cache' });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }

  getTexture(key) {
    if (this.textures.has(key)) return this.textures.get(key);
    let tex;
    if (key === 'road_city') tex = this.buildRoadTexture('#2d3138', '#e5e7eb', true);
    else if (key === 'road_village') tex = this.buildRoadTexture('#3c3935', '#f3d87a', false);
    else if (key === 'road_rally') tex = this.buildRoadTexture('#30333b', '#ff9933', true);
    else if (key === 'field') tex = this.buildFieldTexture();
    else if (key === 'shop_sign_chai') tex = this.buildSignTexture('CHAI TAPRI & SNACKS', '#ff7a18', '#fff8e7');
    else if (key === 'shop_sign_kirana') tex = this.buildSignTexture('SUPER KIRANA MART', '#16a34a', '#ffffff');
    else if (key === 'shop_sign_rally') tex = this.buildSignTexture('VIRAL RALLY STAGE', '#f59e0b', '#1f1204');
    else if (key === 'shop_sign_mobile') tex = this.buildSignTexture('5G MOBILE & RECHARGE', '#2563eb', '#ffffff');
    else tex = this.buildRoadTexture('#3a3b3f', '#f5e09b', false);

    this.textures.set(key, tex);
    return tex;
  }

  buildRoadTexture(asphaltHex, stripeHex, cityCurbs) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = asphaltHex;
    ctx.fillRect(0, 0, 512, 512);

    if (!cityCurbs) {
      const leftDust = ctx.createLinearGradient(0, 0, 72, 0);
      leftDust.addColorStop(0, '#9c784d');
      leftDust.addColorStop(1, 'rgba(58,59,63,0)');
      ctx.fillStyle = leftDust;
      ctx.fillRect(0, 0, 72, 512);

      const rightDust = ctx.createLinearGradient(512, 0, 440, 0);
      rightDust.addColorStop(0, '#9c784d');
      rightDust.addColorStop(1, 'rgba(58,59,63,0)');
      ctx.fillStyle = rightDust;
      ctx.fillRect(440, 0, 72, 512);
    } else {
      // Painted red/white or yellow/black urban curb edges
      for (let y = 0; y < 512; y += 64) {
        ctx.fillStyle = (y / 64) % 2 === 0 ? '#facc15' : '#18181b';
        ctx.fillRect(0, y, 20, 64);
        ctx.fillRect(492, y, 20, 64);
      }
    }

    // Asphalt noise & tire tracks
    for (let i = 0; i < 3000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const shade = 38 + Math.floor(Math.random() * 44);
      ctx.fillStyle = `rgba(${shade}, ${shade}, ${shade + 4}, 0.35)`;
      ctx.fillRect(x, y, 2, 2);
    }

    ctx.fillStyle = 'rgba(18, 18, 22, 0.22)';
    [120, 256, 392].forEach((cx) => {
      ctx.fillRect(cx - 24, 0, 12, 512);
      ctx.fillRect(cx + 12, 0, 12, 512);
    });

    ctx.fillStyle = stripeHex;
    [184, 328].forEach((lx) => {
      for (let y = 16; y < 512; y += 96) {
        ctx.fillRect(lx - 4, y, 8, 48);
      }
    });

    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillRect(48, 0, 6, 512);
    ctx.fillRect(458, 0, 6, 512);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  buildFieldTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#4a8b34';
    ctx.fillRect(0, 0, 512, 512);

    for (let x = 0; x < 512; x += 24) {
      ctx.fillStyle = x % 48 === 0 ? 'rgba(36, 98, 25, 0.36)' : 'rgba(128, 186, 68, 0.28)';
      ctx.fillRect(x, 0, 12, 512);
    }

    for (let i = 0; i < 2000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(130,190,70,0.28)' : 'rgba(35,80,22,0.28)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 4);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 2);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  buildSignTexture(label, bgHex, textHex) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 504, 120);

    ctx.fillStyle = textHex;
    ctx.font = 'bold 34px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 256, 66);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
}
