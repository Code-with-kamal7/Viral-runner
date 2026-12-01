import * as THREE from 'three';
import { LANES } from './character.js';

/* ============================================================================
 * OBSTACLES, MOVING VEHICLES, COINS & POWER-UPS MANAGER
 * ========================================================================== */

export const OBSTACLE_LABELS = {
  pothole: 'FELL INTO A DEEP ROAD POTHOLE!',
  broken_road: 'TRIPPED OVER BROKEN ASPHALT!',
  barricade: 'CRASHED THROUGH TRAFFIC BARRICADE!',
  overhead_barricade: 'FORGOT TO SLIDE UNDER THE ARCH!',
  rock: 'SMASHED INTO A MASSIVE BOULDER!',
  construction: 'HIT CONSTRUCTION DRUMS & CRATES!',
  moving_auto: 'BUMPED INTO A SPEEDING AUTO-RICKSHAW!',
  surprise_wall: 'CRASHED INTO A SURPRISE BRICK WALL!',
};

export class ObstacleManager {
  constructor(scene) {
    this.scene = scene;
    this.obstacles = [];
    this.coins = [];
    this.powerups = [];
    this.spawnCooldownDist = 14;
    this.approachTriggerDistance = 22;

    this.buildSharedMaterials();
  }

  buildSharedMaterials() {
    this.mats = {
      potholeVoid: new THREE.MeshStandardMaterial({ color: 0x0b0908, roughness: 1 }),
      potholeRim: new THREE.MeshStandardMaterial({ color: 0x5c4632, roughness: 0.95 }),
      puddle: new THREE.MeshStandardMaterial({ color: 0x263842, roughness: 0.16, metalness: 0.4 }),
      rock: new THREE.MeshStandardMaterial({ color: 0x6f6a63, roughness: 0.92 }),
      rockDark: new THREE.MeshStandardMaterial({ color: 0x4f4b46, roughness: 0.95 }),
      yellow: new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 }),
      black: new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.6 }),
      orange: new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 }),
      white: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 }),
      wood: new THREE.MeshStandardMaterial({ color: 0xa46d3a, roughness: 0.85 }),
      woodDark: new THREE.MeshStandardMaterial({ color: 0x6e431f, roughness: 0.9 }),
      asphaltChunk: new THREE.MeshStandardMaterial({ color: 0x35373b, roughness: 0.95 }),
      brick: new THREE.MeshStandardMaterial({ color: 0xb4422a, roughness: 0.9 }),
      cement: new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.92 }),
      autoGreen: new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.48 }),
      headlight: new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 0.9,
      }),
      coinGold: new THREE.MeshStandardMaterial({
        color: 0xffcf33,
        emissive: 0x664400,
        emissiveIntensity: 0.35,
        metalness: 0.72,
        roughness: 0.25,
      }),
      powerSpeed: new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xeab308,
        emissiveIntensity: 0.7,
      }),
      powerMagnet: new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xe11d48,
        emissiveIntensity: 0.7,
      }),
      powerShield: new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.7,
      }),
    };
  }

  createObstacleMesh(type) {
    const group = new THREE.Group();

    if (type === 'pothole') {
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.32, 0.1, 14), this.mats.potholeRim);
      rim.position.y = 0.03;
      rim.receiveShadow = true;
      const pit = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.78, 0.14, 14), this.mats.potholeVoid);
      pit.position.y = 0.04;
      const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.75, 14), this.mats.puddle);
      puddle.rotation.x = -Math.PI / 2;
      puddle.position.y = 0.115;

      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const pebble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.17, 0), this.mats.rockDark);
        pebble.position.set(Math.cos(angle) * 1.12, 0.12, Math.sin(angle) * 1.12);
        group.add(pebble);
      }
      group.add(rim, pit, puddle);
      return { mesh: group, box: { halfW: 0.92, minY: 0, maxY: 0.62, halfD: 0.95 }, extraSpeed: 0 };
    }

    if (type === 'broken_road') {
      const pit = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.12, 2.2), this.mats.brick);
      pit.position.y = 0.04;
      group.add(pit);
      for (let i = 0; i < 6; i++) {
        const slab = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.22, 0.6), this.mats.asphaltChunk);
        slab.position.set(((i % 3) - 1) * 0.72, 0.22, i < 3 ? -0.55 : 0.55);
        slab.rotation.set((i % 2) * 0.35 - 0.15, i * 0.5, ((i % 3) - 1) * 0.28);
        slab.castShadow = true;
        group.add(slab);
      }
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.64, 10), this.mats.orange);
      cone.position.set(0.98, 0.32, 0.85);
      cone.castShadow = true;
      group.add(cone);
      return { mesh: group, box: { halfW: 1.05, minY: 0, maxY: 0.72, halfD: 1.05 }, extraSpeed: 0 };
    }

    if (type === 'barricade') {
      [-0.95, 0.95].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.18, 0.55), this.mats.black);
        leg.position.set(lx, 0.59, 0);
        leg.castShadow = true;
        group.add(leg);
      });
      const board = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.52, 0.16), this.mats.yellow);
      board.position.y = 0.92;
      board.castShadow = true;
      group.add(board);
      [-0.7, 0, 0.7].forEach((sx) => {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.54, 0.18), this.mats.black);
        stripe.position.set(sx, 0.92, 0);
        stripe.rotation.z = 0.35;
        group.add(stripe);
      });
      return { mesh: group, box: { halfW: 1.12, minY: 0, maxY: 1.24, halfD: 0.4 }, extraSpeed: 0 };
    }

    if (type === 'overhead_barricade') {
      [-1.12, 1.12].forEach((lx) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.35, 0.18), this.mats.black);
        post.position.set(lx, 1.17, 0);
        post.castShadow = true;
        group.add(post);
      });
      const beam = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.74, 0.22), this.mats.orange);
      beam.position.y = 1.74;
      beam.castShadow = true;
      group.add(beam);
      [-0.75, 0, 0.75].forEach((sx) => {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.76, 0.24), this.mats.white);
        stripe.position.set(sx, 1.74, 0);
        stripe.rotation.z = -0.3;
        group.add(stripe);
      });
      return { mesh: group, box: { halfW: 1.12, minY: 1.12, maxY: 2.38, halfD: 0.35 }, extraSpeed: 0 };
    }

    if (type === 'rock') {
      const mainRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.92, 0), this.mats.rock);
      mainRock.scale.set(1.15, 0.85, 0.95);
      mainRock.position.y = 0.68;
      mainRock.rotation.set(0.3, 0.6, 0.2);
      mainRock.castShadow = true;
      const sideRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), this.mats.rockDark);
      sideRock.position.set(-0.62, 0.42, 0.25);
      sideRock.castShadow = true;
      group.add(mainRock, sideRock);
      return { mesh: group, box: { halfW: 0.95, minY: 0, maxY: 1.28, halfD: 0.85 }, extraSpeed: 0 };
    }

    if (type === 'construction') {
      // Wooden crate + drum + cement bag stack
      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.05, 1.05), this.mats.wood);
      crate.position.set(-0.45, 0.52, 0);
      crate.castShadow = true;
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.2, 14), this.mats.orange);
      drum.position.set(0.58, 0.6, 0.1);
      drum.castShadow = true;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.22, 14), this.mats.white);
      band.position.set(0.58, 0.72, 0.1);
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.28, 0.55), this.mats.cement);
      bag.position.set(-0.45, 1.18, 0);
      bag.castShadow = true;
      group.add(crate, drum, band, bag);
      return { mesh: group, box: { halfW: 1.05, minY: 0, maxY: 1.32, halfD: 0.72 }, extraSpeed: 0 };
    }

    if (type === 'moving_auto') {
      // Iconic green-and-yellow Indian Auto-Rickshaw driving toward player!
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.78, 2.25), this.mats.autoGreen);
      body.position.y = 0.65;
      body.castShadow = true;
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.76, 1.75), this.mats.yellow);
      canopy.position.set(0, 1.38, -0.15);
      canopy.castShadow = true;
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 0.08), this.mats.black);
      windshield.position.set(0, 1.36, 0.74);
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 10), this.mats.headlight);
      lamp.rotation.x = Math.PI / 2;
      lamp.position.set(0, 0.68, 1.14);

      const wheelPositions = [
        [0, 0.26, 0.9],
        [-0.68, 0.26, -0.78],
        [0.68, 0.26, -0.78],
      ];
      wheelPositions.forEach(([wx, wy, wz]) => {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.18, 12), this.mats.black);
        w.rotation.z = Math.PI / 2;
        w.position.set(wx, wy, wz);
        group.add(w);
      });

      group.add(body, canopy, windshield, lamp);
      return { mesh: group, box: { halfW: 0.85, minY: 0, maxY: 1.78, halfD: 1.12 }, extraSpeed: 9.5 };
    }

    // surprise_wall ("Great Wall" funny mini-brick barrier)
    const wall = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.36, 0.56), this.mats.brick);
    wall.position.y = 0.68;
    wall.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.18, 0.68), this.mats.cement);
    cap.position.y = 1.42;
    cap.castShadow = true;
    group.add(wall, cap);
    return { mesh: group, box: { halfW: 1.12, minY: 0, maxY: 1.5, halfD: 0.36 }, extraSpeed: 0 };
  }

  createCoinMesh() {
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 14), this.mats.coinGold);
    coin.rotation.x = Math.PI / 2;
    coin.castShadow = true;
    return coin;
  }

  createPowerupMesh(type) {
    const group = new THREE.Group();
    const mat =
      type === 'speed'
        ? this.mats.powerSpeed
        : type === 'magnet'
          ? this.mats.powerMagnet
          : this.mats.powerShield;

    const core = new THREE.Mesh(
      type === 'shield' ? new THREE.IcosahedronGeometry(0.45, 0) : new THREE.OctahedronGeometry(0.46, 0),
      mat
    );
    core.castShadow = true;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.06, 8, 18), this.mats.white);
    group.add(core, ring);
    return group;
  }

  spawnCoinTrail(lane, startZ, count, arc = false, low = false) {
    const x = LANES[lane];
    for (let i = 0; i < count; i++) {
      const mesh = this.createCoinMesh();
      const progress = count > 1 ? i / (count - 1) : 0.5;
      const y = arc ? 0.95 + Math.sin(progress * Math.PI) * 1.95 : low ? 0.58 : 0.95;
      const z = startZ - i * 2.2;
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      this.coins.push({ mesh, x, y, z, collected: false });
    }
  }

  spawnWave(speed, spawnZ = -132) {
    const types = [
      'pothole',
      'broken_road',
      'barricade',
      'overhead_barricade',
      'rock',
      'construction',
      'moving_auto',
      'surprise_wall',
    ];

    const lanes = [0, 1, 2];
    for (let i = lanes.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
    }

    const obstacleCount = Math.random() < Math.min(0.66, 0.35 + speed * 0.009) ? 2 : 1;
    const occupiedLanes = lanes.slice(0, obstacleCount);
    const freeLane = lanes[obstacleCount];

    for (const lane of occupiedLanes) {
      const type = types[Math.floor(Math.random() * types.length)];
      const { mesh, box, extraSpeed } = this.createObstacleMesh(type);
      const x = LANES[lane];
      mesh.position.set(x, 0, spawnZ);
      this.scene.add(mesh);
      this.obstacles.push({
        type,
        lane,
        x,
        z: spawnZ,
        box,
        mesh,
        extraSpeed,
        triggeredApproach: false,
        checkedNearMiss: false,
      });

      if (extraSpeed === 0 && Math.random() < 0.4) {
        if (type === 'overhead_barricade') {
          this.spawnCoinTrail(lane, spawnZ + 2.2, 3, false, true);
        } else {
          this.spawnCoinTrail(lane, spawnZ + 2.2, 3, true, false);
        }
      }
    }

    if (freeLane !== undefined) {
      if (Math.random() < 0.18) {
        const pTypes = ['speed', 'magnet', 'shield'];
        const pType = pTypes[Math.floor(Math.random() * pTypes.length)];
        const mesh = this.createPowerupMesh(pType);
        mesh.position.set(LANES[freeLane], 1.15, spawnZ - 4);
        this.scene.add(mesh);
        this.powerups.push({
          type: pType,
          mesh,
          x: LANES[freeLane],
          y: 1.15,
          z: spawnZ - 4,
          collected: false,
        });
      } else if (Math.random() < 0.78) {
        this.spawnCoinTrail(freeLane, spawnZ + 2, 4, false, false);
      }
    }
  }

  clearAll() {
    for (const obs of this.obstacles) this.scene.remove(obs.mesh);
    for (const c of this.coins) this.scene.remove(c.mesh);
    for (const p of this.powerups) this.scene.remove(p.mesh);
    this.obstacles = [];
    this.coins = [];
    this.powerups = [];
    this.spawnCooldownDist = 14;
  }

  update(dt, speed, playerBox, playerX, playerY, magnetActive, callbacks) {
    const baseDz = speed * dt;

    this.spawnCooldownDist -= baseDz;
    if (this.spawnCooldownDist <= 0) {
      this.spawnWave(speed);
      this.spawnCooldownDist = Math.max(22, speed * 0.94 + Math.random() * 8);
    }

    let approachCandidate = null;

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      const obsDz = (speed + obs.extraSpeed) * dt;
      obs.z += obsDz;
      obs.mesh.position.z = obs.z;

      // Proximity approach audio check BEFORE reaching player
      if (!obs.triggeredApproach && obs.z >= -this.approachTriggerDistance && obs.z <= -3.5) {
        const sameLane = Math.abs(obs.x - playerX) < 1.6;
        if (!approachCandidate || (sameLane && !approachCandidate.sameLane)) {
          approachCandidate = { obs, sameLane };
        }
      }

      // Collision detection
      if (obs.z + obs.box.halfD >= playerBox.minZ && obs.z - obs.box.halfD <= playerBox.maxZ) {
        const minX = obs.x - obs.box.halfW;
        const maxX = obs.x + obs.box.halfW;
        const overlapsX = playerBox.maxX > minX && playerBox.minX < maxX;
        const overlapsY = playerBox.maxY > obs.box.minY && playerBox.minY < obs.box.maxY;
        if (overlapsX && overlapsY) {
          const consumed = callbacks.onObstacleHit(obs);
          if (consumed) {
            this.scene.remove(obs.mesh);
            this.obstacles.splice(i, 1);
            continue;
          }
        }
      }

      // Near-miss detection when obstacle passes closely beside/below player
      if (!obs.checkedNearMiss && obs.z > 0.65) {
        obs.checkedNearMiss = true;
        const dx = Math.abs(obs.x - playerX);
        if (dx < 1.65 && dx > 0.35) {
          callbacks.onNearMiss(obs);
        }
      }

      if (obs.z > 16) {
        this.scene.remove(obs.mesh);
        this.obstacles.splice(i, 1);
      }
    }

    if (approachCandidate) {
      const played = callbacks.onApproach(approachCandidate.obs);
      if (played) {
        for (const obs of this.obstacles) {
          if (Math.abs(obs.z - approachCandidate.obs.z) < 4) {
            obs.triggeredApproach = true;
          }
        }
      }
    }

    // Update coins (with magnet attraction!)
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.z += baseDz;
      c.mesh.rotation.z += dt * 4.5;

      if (magnetActive && c.z > -18 && c.z < 3) {
        const pull = 1 - Math.exp(-12 * dt);
        c.x += (playerX - c.x) * pull;
        c.y += (playerY + 1.0 - c.y) * pull;
        c.z += (0 - c.z) * pull * 0.65;
      }

      c.mesh.position.set(c.x, c.y, c.z);

      if (
        !c.collected &&
        Math.abs(c.z) < 1.0 &&
        Math.abs(c.x - playerX) < 1.0 &&
        playerBox.maxY >= c.y - 0.75 &&
        playerBox.minY <= c.y + 0.75
      ) {
        c.collected = true;
        this.scene.remove(c.mesh);
        this.coins.splice(i, 1);
        callbacks.onCollectCoin(c);
        continue;
      }

      if (c.z > 16) {
        this.scene.remove(c.mesh);
        this.coins.splice(i, 1);
      }
    }

    // Update power-ups
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const p = this.powerups[i];
      p.z += baseDz;
      p.mesh.position.z = p.z;
      p.mesh.rotation.y += dt * 3.2;
      p.mesh.position.y = p.y + Math.sin(performance.now() * 0.006) * 0.16;

      if (
        !p.collected &&
        Math.abs(p.z) < 1.15 &&
        Math.abs(p.x - playerX) < 1.1 &&
        playerBox.maxY >= p.y - 0.85 &&
        playerBox.minY <= p.y + 0.85
      ) {
        p.collected = true;
        this.scene.remove(p.mesh);
        this.powerups.splice(i, 1);
        callbacks.onCollectPowerup(p);
        continue;
      }

      if (p.z > 16) {
        this.scene.remove(p.mesh);
        this.powerups.splice(i, 1);
      }
    }
  }
}
