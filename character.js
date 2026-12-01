import * as THREE from 'three';

/* ============================================================================
 * PARODY 3D CHARACTER SYSTEM
 * 5 Distinct Cartoon-Styled Parody Characters with Unique Outfits, Props,
 * Idle/Run/Jump/Slide/Death Animations & Gameplay Personalities.
 * ========================================================================== */

export const CHARACTER_DEFS = {
  modi: {
    id: 'modi',
    name: 'Narendra Modi',
    tagline: 'Modi Jacket • Sab Changa Si',
    jumpHeightBoost: 1.0,
    speedStyle: 'Steady Leader March',
    accent: '#ff8c1a',
    badge: 'NM',
  },
  rahul: {
    id: 'rahul',
    name: 'Rahul Gandhi',
    tagline: 'White Tee • Bharat Sprint',
    jumpHeightBoost: 1.04,
    speedStyle: 'Energetic Youth Jog',
    accent: '#38bdf8',
    badge: 'RG',
  },
  trump: {
    id: 'trump',
    name: 'Donald Trump',
    tagline: 'Red Power Tie • Golden Swoop',
    jumpHeightBoost: 0.98,
    speedStyle: 'Big Shoulder Swagger',
    accent: '#ef4444',
    badge: 'DT',
  },
  gandhi: {
    id: 'gandhi',
    name: 'Mahatma Gandhi',
    tagline: 'Round Specs • Turbo Lathi',
    jumpHeightBoost: 1.06,
    speedStyle: 'Turbo Dandi March',
    accent: '#facc15',
    badge: 'MG',
  },
  amitabh: {
    id: 'amitabh',
    name: 'Amitabh Bachchan',
    tagline: 'KBC Blazer • 7 Crore Host',
    jumpHeightBoost: 1.02,
    speedStyle: 'Hero Long Stride',
    accent: '#c084fc',
    badge: 'AB',
  },
  grout: {
    id: 'grout',
    name: 'Grout Wale Bhai',
    tagline: 'Hard Hat • Grout Bhar Denge',
    jumpHeightBoost: 1.05,
    speedStyle: 'Mason Power Hustle',
    accent: '#22c55e',
    badge: 'GB',
  },
};

export const LANES = [-3.1, 0, 3.1];

export class CharacterController {
  constructor() {
    this.group = new THREE.Group();
    this.bodyPivot = new THREE.Group();
    this.group.add(this.bodyPivot);

    this.characterId = 'modi';
    this.laneIndex = 1;
    this.x = LANES[1];
    this.y = 0;
    this.vy = 0;
    this.isGrounded = true;
    this.slideTimer = 0;
    this.runCycle = 0;
    this.crashed = false;
    this.crashSpin = 0;

    // Animated parts populated by buildCharacterMesh
    this.parts = {};
    this.setCharacter('modi');
  }

  setCharacter(characterId) {
    this.characterId = CHARACTER_DEFS[characterId] ? characterId : 'modi';
    while (this.bodyPivot.children.length > 0) {
      this.bodyPivot.remove(this.bodyPivot.children[0]);
    }
    this.parts = {};
    this.buildCharacterMesh(this.characterId);
  }

  buildCharacterMesh(id) {
    const mat = (hex, roughness = 0.65, metalness = 0.05) =>
      new THREE.MeshStandardMaterial({ color: hex, roughness, metalness });

    const skinColors = {
      modi: 0xd19464,
      rahul: 0xd9a176,
      trump: 0xf19c5a,
      gandhi: 0xc98a5b,
      amitabh: 0xd49b72,
      grout: 0xc48252,
    };

    const skinMat = mat(skinColors[id] || 0xd19464, 0.62);
    const whiteMat = mat(0xf6f6f2, 0.72);
    const darkMat = mat(0x1f2430, 0.72);

    // Tall stature for Amitabh Bachchan
    const heightScale = id === 'amitabh' ? 1.12 : 1.0;
    this.bodyPivot.scale.set(1, heightScale, 1);

    // Outfit palette per parody character
    let torsoMat = whiteMat;
    let legMat = whiteMat;
    let shoeMat = mat(0x2a2a2e, 0.5);

    if (id === 'modi') {
      torsoMat = mat(0xff8c1a, 0.58); // Saffron Modi jacket over white kurta
      legMat = whiteMat;
      shoeMat = mat(0x52341c, 0.65);
    } else if (id === 'rahul') {
      torsoMat = whiteMat; // Classic white T-shirt
      legMat = mat(0x2b3648, 0.75); // Dark cargo pants
      shoeMat = mat(0x2563eb, 0.45);
    } else if (id === 'trump') {
      torsoMat = mat(0x172554, 0.55); // Navy power suit
      legMat = mat(0x172554, 0.55);
      shoeMat = mat(0xfacc15, 0.35, 0.35); // Golden sneakers
    } else if (id === 'gandhi') {
      torsoMat = mat(0xf5efe0, 0.85); // Khadi shawl
      legMat = mat(0xf5efe0, 0.85); // Dhoti
      shoeMat = mat(0x6e4726, 0.8);
    } else if (id === 'amitabh') {
      torsoMat = mat(0x6b1d3a, 0.52); // Rich maroon KBC blazer
      legMat = darkMat;
      shoeMat = mat(0x111114, 0.35, 0.2);
    } else if (id === 'grout') {
      torsoMat = mat(0xf97316, 0.58); // Bright neon construction vest
      legMat = mat(0x1e3a8a, 0.72); // Sturdy denim/work pants
      shoeMat = mat(0x451a03, 0.8); // Work boots
    }

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.78, 0.36), torsoMat);
    torso.position.y = 1.2;
    torso.castShadow = true;
    this.bodyPivot.add(torso);

    // Character-specific torso details
    if (id === 'modi') {
      // White kurta collar + pocket square
      const innerKurta = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.38), whiteMat);
      innerKurta.position.y = 1.2;
      const pocketSq = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.03), whiteMat);
      pocketSq.position.set(-0.18, 1.38, -0.19);
      this.bodyPivot.add(innerKurta, pocketSq);
    } else if (id === 'trump') {
      // White shirt V + iconic extra-long red tie
      const shirtV = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.52, 0.38), whiteMat);
      shirtV.position.y = 1.28;
      this.bodyPivot.add(shirtV);

      const tieGroup = new THREE.Group();
      tieGroup.position.set(0, 1.48, -0.2);
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.66, 0.04), mat(0xdc2626, 0.4));
      tie.position.y = -0.32;
      tieGroup.add(tie);
      this.bodyPivot.add(tieGroup);
      this.parts.tie = tieGroup;
    } else if (id === 'amitabh') {
      // Stylish purple/gold KBC scarf + pocket square
      const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.56, 0.4), mat(0xd4af37, 0.4));
      scarf.position.y = 1.28;
      this.bodyPivot.add(scarf);
    } else if (id === 'gandhi') {
      // Diagonal khadi shawl strap
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.4), mat(0xe8dec5, 0.85));
      strap.position.y = 1.35;
      strap.rotation.z = 0.48;
      this.bodyPivot.add(strap);
    } else if (id === 'grout') {
      // Reflective high-vis stripes + red gamcha collar
      const stripe1 = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.1, 0.38), mat(0xfef08a, 0.35));
      stripe1.position.y = 1.05;
      const stripe2 = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.1, 0.38), mat(0xfef08a, 0.35));
      stripe2.position.y = 1.32;
      const gamcha = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 8, 16), mat(0xdc2626, 0.6));
      gamcha.rotation.x = Math.PI / 2;
      gamcha.position.y = 1.56;
      this.bodyPivot.add(stripe1, stripe2, gamcha);
    }

    // Head Group (bigger cartoon proportions for unmistakable silhouette)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.84, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 16), skinMat);
    head.castShadow = true;
    headGroup.add(head);

    // Eyes (facing -Z forward & visible in turntable preview)
    [-0.09, 0.09].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), darkMat);
      eye.position.set(ex, 0.03, -0.235);
      headGroup.add(eye);
    });

    // Hair, glasses & facial hair per character
    if (id === 'modi') {
      const whiteHairMat = mat(0xe5e7eb, 0.72);
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.27, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54),
        whiteHairMat
      );
      hair.position.set(0, 0.04, 0.02);
      hair.rotation.x = 0.12;
      const beard = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), whiteHairMat);
      beard.scale.set(1.0, 0.95, 0.88);
      beard.position.set(0, -0.14, -0.07);
      const stache = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.045, 0.06), whiteHairMat);
      stache.position.set(0, -0.05, -0.24);
      headGroup.add(hair, beard, stache);
      this.addGlasses(headGroup, mat(0x9ca3af, 0.3, 0.6), false);
    } else if (id === 'rahul') {
      const blackHairMat = mat(0x1c1917, 0.8);
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.275, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
        blackHairMat
      );
      hair.position.set(0, 0.04, 0.02);
      const beard = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.18), mat(0x292524, 0.85));
      beard.position.set(0, -0.16, -0.12);
      headGroup.add(hair, beard);
    } else if (id === 'trump') {
      const blondeMat = mat(0xfcd34d, 0.45);
      // Signature swooped blonde hair crest
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.27, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
        blondeMat
      );
      cap.position.y = 0.06;
      const swoop = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.34), blondeMat);
      swoop.position.set(0.03, 0.23, -0.08);
      swoop.rotation.z = -0.14;
      swoop.rotation.x = 0.15;
      headGroup.add(cap, swoop);
    } else if (id === 'gandhi') {
      const whiteHairMat = mat(0xf3f4f6, 0.78);
      const stache = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.06), whiteHairMat);
      stache.position.set(0, -0.06, -0.24);
      headGroup.add(stache);
      this.addGlasses(headGroup, mat(0x374151, 0.3, 0.7), false);
    } else if (id === 'amitabh') {
      const silverMat = mat(0xd1d5db, 0.65);
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.275, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
        silverMat
      );
      hair.position.set(0, 0.05, 0.02);
      const frenchBeard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.14), mat(0xf3f4f6, 0.7));
      frenchBeard.position.set(0, -0.16, -0.16);
      headGroup.add(hair, frenchBeard);
      this.addGlasses(headGroup, mat(0x111827, 0.2, 0.6), true);
    } else if (id === 'grout') {
      // Safety yellow construction hard-hat + mustache
      const hatMat = mat(0xfacc15, 0.35, 0.1);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.29, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
        hatMat
      );
      dome.position.y = 0.07;
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 16), hatMat);
      brim.position.set(0, 0.08, -0.04);
      const stache = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.055, 0.06), mat(0x1c1917, 0.8));
      stache.position.set(0, -0.05, -0.24);
      headGroup.add(dome, brim, stache);
    }

    this.bodyPivot.add(headGroup);
    this.parts.head = headGroup;

    // Arms
    this.parts.leftArm = this.createLimb(-0.43, 1.5, 0.18, 0.62, torsoMat, skinMat, false);
    this.parts.rightArm = this.createLimb(0.43, 1.5, 0.18, 0.62, torsoMat, skinMat, false);
    this.bodyPivot.add(this.parts.leftArm, this.parts.rightArm);

    // Gandhi's walking stick (lathi) attached to right arm
    if (id === 'gandhi') {
      const lathi = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.028, 1.38, 8),
        mat(0x7c4a21, 0.75)
      );
      lathi.position.set(0, -0.58, -0.18);
      lathi.rotation.x = 0.22;
      lathi.castShadow = true;
      this.parts.rightArm.add(lathi);
      this.parts.lathi = lathi;
    } else if (id === 'grout') {
      // Mason's silver trowel (karni) in right hand!
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, 0.22, 8),
        mat(0x7c4a21, 0.7)
      );
      handle.rotation.x = Math.PI / 2;
      handle.position.set(0, -0.64, -0.14);
      const blade = new THREE.Mesh(
        new THREE.ConeGeometry(0.12, 0.34, 4),
        mat(0xd1d5db, 0.25, 0.75)
      );
      blade.rotation.x = -Math.PI / 2;
      blade.scale.set(1, 1, 0.22);
      blade.position.set(0, -0.64, -0.36);
      this.parts.rightArm.add(handle, blade);
    }

    // Legs
    this.parts.leftLeg = this.createLimb(-0.18, 0.82, 0.23, 0.72, legMat, shoeMat, true);
    this.parts.rightLeg = this.createLimb(0.18, 0.82, 0.23, 0.72, legMat, shoeMat, true);
    this.bodyPivot.add(this.parts.leftLeg, this.parts.rightLeg);
  }

  addGlasses(headGroup, frameMat, tinted = false) {
    const lensMat = new THREE.MeshStandardMaterial({
      color: tinted ? 0x312e81 : 0xbae6fd,
      transparent: true,
      opacity: tinted ? 0.78 : 0.35,
      roughness: 0.15,
    });
    [-0.095, 0.095].forEach((gx) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.012, 8, 16), frameMat);
      ring.position.set(gx, 0.03, -0.265);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.06, 12), lensMat);
      lens.position.set(gx, 0.03, -0.264);
      lens.rotation.y = Math.PI;
      headGroup.add(ring, lens);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.014, 0.014), frameMat);
    bridge.position.set(0, 0.035, -0.265);
    headGroup.add(bridge);
  }

  createLimb(px, py, width, length, upperMat, tipMat, isLeg) {
    const pivot = new THREE.Group();
    pivot.position.set(px, py, 0);
    const seg = new THREE.Mesh(new THREE.BoxGeometry(width, length, width), upperMat);
    seg.position.y = -length / 2;
    seg.castShadow = true;
    pivot.add(seg);

    if (isLeg) {
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(width + 0.03, 0.15, 0.36), tipMat);
      shoe.position.set(0, -length - 0.04, -0.05);
      shoe.castShadow = true;
      pivot.add(shoe);
    } else {
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), tipMat);
      hand.position.set(0, -length - 0.02, 0);
      hand.castShadow = true;
      pivot.add(hand);
    }
    return pivot;
  }

  reset() {
    this.laneIndex = 1;
    this.x = LANES[1];
    this.y = 0;
    this.vy = 0;
    this.isGrounded = true;
    this.slideTimer = 0;
    this.runCycle = 0;
    this.crashed = false;
    this.crashSpin = 0;
    this.group.position.set(this.x, 0, 0);
    this.group.rotation.set(0, 0, 0);
    this.bodyPivot.position.set(0, 0, 0);
    this.bodyPivot.rotation.set(0, 0, 0);
  }

  moveLeft() {
    if (this.laneIndex > 0) {
      this.laneIndex -= 1;
      return true;
    }
    return false;
  }

  moveRight() {
    if (this.laneIndex < 2) {
      this.laneIndex += 1;
      return true;
    }
    return false;
  }

  jump() {
    if (this.isGrounded) {
      this.slideTimer = 0;
      this.isGrounded = false;
      const boost = CHARACTER_DEFS[this.characterId]?.jumpHeightBoost || 1.0;
      this.vy = 16.9 * boost;
      return true;
    }
    return false;
  }

  slide() {
    if (!this.isGrounded) {
      this.vy = Math.min(this.vy, -25);
    }
    if (this.slideTimer <= 0.14) {
      this.slideTimer = 0.72;
      return true;
    }
    return false;
  }

  isSliding() {
    return this.slideTimer > 0 && this.isGrounded;
  }

  triggerDramaticDeath() {
    this.crashed = true;
    this.crashSpin = 0;
  }

  getHitbox() {
    const sliding = this.isSliding();
    return {
      minX: this.x - 0.34,
      maxX: this.x + 0.34,
      minY: this.y,
      maxY: this.y + (sliding ? 0.72 : 1.88),
      minZ: -0.32,
      maxZ: 0.32,
    };
  }

  update(dt, speed, isRunning, isMenuPreview = false) {
    const targetX = LANES[this.laneIndex];
    const prevX = this.x;
    const lerpAlpha = 1 - Math.exp(-17 * dt);
    this.x += (targetX - this.x) * lerpAlpha;
    const dx = this.x - prevX;

    if (!this.isGrounded) {
      this.vy += -44 * dt;
      this.y += this.vy * dt;
      if (this.y <= 0) {
        this.y = 0;
        this.vy = 0;
        this.isGrounded = true;
      }
    }

    if (this.slideTimer > 0) {
      this.slideTimer = Math.max(0, this.slideTimer - dt);
    }

    this.group.position.set(this.x, this.y, 0);

    if (this.crashed) {
      // Funny dramatic tumble/knockback reaction in slow-motion
      this.crashSpin += dt * 4.2;
      this.bodyPivot.rotation.x = THREE.MathUtils.lerp(this.bodyPivot.rotation.x, 1.35, 6 * dt);
      this.bodyPivot.rotation.z = Math.sin(this.crashSpin) * 0.35;
      this.bodyPivot.position.y = THREE.MathUtils.lerp(this.bodyPivot.position.y, 0.32, 6 * dt);
      this.parts.leftArm.rotation.x = -2.2;
      this.parts.rightArm.rotation.x = -2.0;
      this.parts.leftLeg.rotation.x = -0.6;
      this.parts.rightLeg.rotation.x = 0.5;
      return;
    }

    // Menu / Character Selection Turntable Idle Animation
    if (!isRunning) {
      const t = performance.now() * 0.003;
      this.group.rotation.z = 0;
      this.group.rotation.y = isMenuPreview ? Math.sin(t * 0.65) * 0.42 : 0;
      this.bodyPivot.rotation.set(0, 0, 0);
      this.bodyPivot.position.y = Math.sin(t) * 0.04;
      this.parts.leftLeg.rotation.x = 0;
      this.parts.rightLeg.rotation.x = 0;

      if (this.characterId === 'modi') {
        // Namaste / wave idle
        this.parts.leftArm.rotation.x = -0.9;
        this.parts.leftArm.rotation.z = -0.45;
        this.parts.rightArm.rotation.x = -0.9;
        this.parts.rightArm.rotation.z = 0.45;
      } else if (this.characterId === 'rahul') {
        // Energetic warm-up bounce
        this.parts.leftArm.rotation.x = -0.6 + Math.sin(t * 2) * 0.2;
        this.parts.rightArm.rotation.x = -0.6 - Math.sin(t * 2) * 0.2;
        this.parts.leftArm.rotation.z = 0;
        this.parts.rightArm.rotation.z = 0;
      } else if (this.characterId === 'trump') {
        // Signature accordion hand gesture
        this.parts.leftArm.rotation.x = -0.8;
        this.parts.rightArm.rotation.x = -0.8;
        this.parts.leftArm.rotation.z = 0.2 + Math.sin(t * 2.4) * 0.16;
        this.parts.rightArm.rotation.z = -0.2 - Math.sin(t * 2.4) * 0.16;
      } else if (this.characterId === 'amitabh') {
        // Dramatic pointer pose
        this.parts.rightArm.rotation.x = -1.25;
        this.parts.rightArm.rotation.z = -0.15;
        this.parts.leftArm.rotation.x = 0.15;
        this.parts.leftArm.rotation.z = 0;
      } else if (this.characterId === 'grout') {
        // Trowel-patting mason stance
        this.parts.rightArm.rotation.x = -0.95 + Math.sin(t * 2.5) * 0.25;
        this.parts.rightArm.rotation.z = -0.15;
        this.parts.leftArm.rotation.x = -0.3;
        this.parts.leftArm.rotation.z = 0.2;
      } else {
        // Gandhi calm sway
        this.parts.leftArm.rotation.x = 0.1;
        this.parts.rightArm.rotation.x = -0.35;
        this.parts.leftArm.rotation.z = 0;
        this.parts.rightArm.rotation.z = 0;
      }
      return;
    }

    this.group.rotation.y = 0;
    this.parts.leftArm.rotation.z = 0;
    this.parts.rightArm.rotation.z = 0;
    this.bodyPivot.rotation.z = 0;

    // Lateral lean on lane switch
    const targetRoll = THREE.MathUtils.clamp(-dx * 2.3, -0.38, 0.38);
    this.group.rotation.z = THREE.MathUtils.lerp(this.group.rotation.z, targetRoll, 14 * dt);

    // Individual Slide Animations
    if (this.isSliding()) {
      this.bodyPivot.rotation.x = THREE.MathUtils.lerp(this.bodyPivot.rotation.x, 0.86, 18 * dt);
      this.bodyPivot.position.y = THREE.MathUtils.lerp(this.bodyPivot.position.y, -0.36, 18 * dt);
      this.parts.leftLeg.rotation.x = -0.78;
      this.parts.rightLeg.rotation.x = -0.35;
      this.parts.leftArm.rotation.x = this.characterId === 'trump' ? -0.9 : 0.65;
      this.parts.rightArm.rotation.x = this.characterId === 'trump' ? -0.9 : 0.45;
      return;
    }

    // Forward sprint lean
    const lean = this.characterId === 'modi' ? -0.09 : this.characterId === 'rahul' ? -0.19 : -0.14;
    this.bodyPivot.rotation.x = THREE.MathUtils.lerp(this.bodyPivot.rotation.x, lean, 14 * dt);

    // Individual Jump Animations
    if (!this.isGrounded) {
      this.bodyPivot.position.y = THREE.MathUtils.lerp(this.bodyPivot.position.y, 0, 12 * dt);
      if (this.characterId === 'modi') {
        this.parts.leftArm.rotation.x = -2.4;
        this.parts.rightArm.rotation.x = -2.4;
        this.parts.leftLeg.rotation.x = 0.25;
        this.parts.rightLeg.rotation.x = -0.25;
      } else if (this.characterId === 'trump') {
        this.parts.leftArm.rotation.z = 0.7;
        this.parts.rightArm.rotation.z = -0.7;
        this.parts.leftArm.rotation.x = -0.9;
        this.parts.rightArm.rotation.x = -0.9;
      } else if (this.characterId === 'gandhi') {
        this.parts.rightArm.rotation.x = -1.7;
        this.parts.leftArm.rotation.x = 0.4;
        this.parts.leftLeg.rotation.x = -0.5;
        this.parts.rightLeg.rotation.x = 0.4;
      } else {
        this.parts.leftLeg.rotation.x = 0.72;
        this.parts.rightLeg.rotation.x = -0.58;
        this.parts.leftArm.rotation.x = -1.05;
        this.parts.rightArm.rotation.x = -0.8;
      }
      return;
    }

    // Individual Running Animations
    const strideFreq =
      this.characterId === 'gandhi' ? 0.78 : this.characterId === 'amitabh' ? 0.58 : 0.68;
    this.runCycle += dt * speed * strideFreq;
    const swing = Math.sin(this.runCycle) * (this.characterId === 'amitabh' ? 1.02 : 0.9);

    this.parts.leftLeg.rotation.x = swing;
    this.parts.rightLeg.rotation.x = -swing;

    if (this.characterId === 'trump') {
      // Big swagger + swinging red tie
      this.parts.leftArm.rotation.x = -swing * 0.75;
      this.parts.rightArm.rotation.x = swing * 0.75;
      this.bodyPivot.rotation.z = Math.sin(this.runCycle) * 0.08;
      if (this.parts.tie) {
        this.parts.tie.rotation.x = 0.2 + Math.abs(Math.sin(this.runCycle)) * 0.22;
        this.parts.tie.rotation.z = Math.cos(this.runCycle) * 0.18;
      }
    } else if (this.characterId === 'gandhi') {
      this.parts.leftArm.rotation.x = -swing * 0.9;
      this.parts.rightArm.rotation.x = swing * 0.6 - 0.25;
    } else {
      this.parts.leftArm.rotation.x = -swing * 0.88;
      this.parts.rightArm.rotation.x = swing * 0.88;
    }

    this.bodyPivot.position.y = Math.abs(Math.cos(this.runCycle)) * 0.11;
  }
}
