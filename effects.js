import * as THREE from 'three';

/* ============================================================================
 * VFX & PARTICLE SYSTEM
 * - Pooled 3D particle bursts (dust clouds, coin sparkles, crash explosions, confetti)
 * - Player power-up auras (Shield bubble, Magnet ring, Speed trail)
 * - DOM screen flash, motion blur & speed lines overlays
 * ========================================================================== */

export class EffectsManager {
  constructor(scene, vfxConfig = {}) {
    this.scene = scene;
    this.config = {
      dustSpawnInterval: 0.06,
      maxParticles: 90,
      ...vfxConfig,
    };

    this.particles = [];
    this.dustTimer = 0;

    this.flashOverlay = document.getElementById('screen-flash');
    this.speedLinesOverlay = document.getElementById('speed-lines');
    this.motionBlurOverlay = document.getElementById('motion-blur');

    this.sharedGeo = new THREE.DodecahedronGeometry(0.14, 0);
    this.mats = {
      dust: new THREE.MeshStandardMaterial({ color: 0xc2a378, roughness: 0.95, transparent: true, opacity: 0.78 }),
      gold: new THREE.MeshStandardMaterial({ color: 0xffd740, emissive: 0xaa7700, emissiveIntensity: 0.6 }),
      explosion: new THREE.MeshStandardMaterial({ color: 0xff5722, emissive: 0xff2200, emissiveIntensity: 0.8 }),
      shield: new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.7 }),
      confetti: [
        new THREE.MeshStandardMaterial({ color: 0xff8c1a }),
        new THREE.MeshStandardMaterial({ color: 0x22c55e }),
        new THREE.MeshStandardMaterial({ color: 0xfacc15 }),
        new THREE.MeshStandardMaterial({ color: 0xffffff }),
      ],
    };

    this.buildPlayerAuras();
  }

  buildPlayerAuras() {
    this.auraGroup = new THREE.Group();

    // Shield Sphere
    this.shieldMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.35, 18, 14),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.28,
        roughness: 0.15,
      })
    );
    this.shieldMesh.position.y = 1.05;
    this.shieldMesh.visible = false;
    this.auraGroup.add(this.shieldMesh);

    // Magnet Ring
    this.magnetRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.07, 8, 24),
      new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xe11d48,
        emissiveIntensity: 0.65,
      })
    );
    this.magnetRing.rotation.x = Math.PI / 2;
    this.magnetRing.position.y = 0.28;
    this.magnetRing.visible = false;
    this.auraGroup.add(this.magnetRing);

    this.scene.add(this.auraGroup);
  }

  spawnParticle(x, y, z, vx, vy, vz, mat, life = 0.5, scale = 1, gravity = -9) {
    if (this.particles.length >= this.config.maxParticles) {
      const oldest = this.particles.shift();
      this.scene.remove(oldest.mesh);
    }
    const mesh = new THREE.Mesh(this.sharedGeo, mat);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(scale);
    this.scene.add(mesh);
    this.particles.push({ mesh, vx, vy, vz, life, maxLife: life, scale, gravity });
  }

  emitDust(x, y, z, count = 2) {
    for (let i = 0; i < count; i++) {
      this.spawnParticle(
        x + (Math.random() - 0.5) * 0.45,
        y + 0.12,
        z + 0.25,
        (Math.random() - 0.5) * 1.2,
        0.6 + Math.random() * 1.1,
        2.5 + Math.random() * 2.5,
        this.mats.dust,
        0.42,
        0.9 + Math.random() * 0.7,
        -1.5
      );
    }
  }

  emitCoinBurst(x, y, z) {
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      this.spawnParticle(
        x,
        y,
        z,
        Math.cos(ang) * 3.2,
        1.8 + Math.random() * 2.2,
        Math.sin(ang) * 3.2,
        this.mats.gold,
        0.42,
        0.7,
        -8
      );
    }
  }

  emitExplosion(x, y, z, type = 'explosion') {
    const mat = type === 'shield' ? this.mats.shield : this.mats.explosion;
    for (let i = 0; i < 22; i++) {
      const theta = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 6.5;
      this.spawnParticle(
        x,
        y + 0.8,
        z,
        Math.cos(theta) * spd,
        2.2 + Math.random() * 5.8,
        Math.sin(theta) * spd,
        mat,
        0.75,
        1.1 + Math.random() * 0.9,
        -12
      );
    }
  }

  emitConfetti(x, y, z, count = 16) {
    for (let i = 0; i < count; i++) {
      const mat = this.mats.confetti[i % this.mats.confetti.length];
      this.spawnParticle(
        x + (Math.random() - 0.5) * 1.4,
        y + 1.4,
        z,
        (Math.random() - 0.5) * 5.5,
        3.2 + Math.random() * 3.5,
        (Math.random() - 0.5) * 4.5,
        mat,
        0.95,
        0.75,
        -6.5
      );
    }
  }

  triggerScreenFlash(color = 'rgba(255, 65, 45, 0.55)', durationMs = 220) {
    if (!this.flashOverlay) return;
    this.flashOverlay.style.background = color;
    this.flashOverlay.classList.add('active');
    clearTimeout(this.flashTimer);
    this.flashTimer = window.setTimeout(() => {
      this.flashOverlay.classList.remove('active');
    }, durationMs);
  }

  updateScreenSpeedVfx(speed, boostActive, isPlaying) {
    if (!this.speedLinesOverlay || !this.motionBlurOverlay) return;
    if (!isPlaying) {
      this.speedLinesOverlay.style.opacity = '0';
      this.motionBlurOverlay.style.opacity = '0';
      return;
    }
    const norm = Math.max(0, Math.min(1, (speed - 22) / 22));
    const intensity = boostActive ? 0.85 : norm * 0.55;
    this.speedLinesOverlay.style.opacity = String(intensity.toFixed(2));
    this.motionBlurOverlay.style.opacity = String((intensity * 0.55).toFixed(2));
  }

  update(dt, playerState, isRunning) {
    // Sync aura position and visibility
    this.auraGroup.position.set(playerState.x, playerState.y, 0);
    this.shieldMesh.visible = playerState.hasShield;
    this.magnetRing.visible = playerState.hasMagnet;

    if (playerState.hasShield) {
      this.shieldMesh.rotation.y += dt * 1.6;
    }
    if (playerState.hasMagnet) {
      this.magnetRing.rotation.z += dt * 4.2;
      const pulse = 1 + Math.sin(performance.now() * 0.01) * 0.08;
      this.magnetRing.scale.set(pulse, pulse, 1);
    }

    // Running footstep dust
    if (isRunning && playerState.isGrounded) {
      this.dustTimer += dt;
      if (this.dustTimer >= this.config.dustSpawnInterval) {
        this.dustTimer = 0;
        this.emitDust(playerState.x, 0, 0, 1);
      }
    }

    // Step active particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.05, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 4;
      p.mesh.rotation.y += dt * 5;
      const ratio = Math.max(0.05, p.life / p.maxLife);
      p.mesh.scale.setScalar(p.scale * ratio);
    }
  }

  clear() {
    for (const p of this.particles) {
      this.scene.remove(p.mesh);
    }
    this.particles = [];
    this.shieldMesh.visible = false;
    this.magnetRing.visible = false;
    this.updateScreenSpeedVfx(0, false, false);
  }
}
