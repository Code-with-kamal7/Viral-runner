import { AUDIO_INVENTORY } from './assetManager.js';

/* ============================================================================
 * SMART MEME AUDIO ENGINE
 * - Preloads all MP3s into Blob URLs + ArrayBuffers (zero network lag)
 * - Synchronous user-gesture playback (works reliably in Chrome & Safari)
 * - Looping Subway Surfers BGM with volume ducking
 * - Strict single-voice lock, priority interruption on death/select, cooldown
 * ========================================================================== */

export class AudioManager {
  constructor(assetManager, callbacks = {}) {
    this.assetManager = assetManager;
    this.onStatusChange = callbacks.onStatusChange || (() => {});
    this.onVoiceCaption = callbacks.onVoiceCaption || (() => {});

    this.ctx = null;
    this.rawBuffers = new Map(); // path -> ArrayBuffer
    this.blobUrls = new Map(); // path -> ObjectURL (audio/mpeg)
    this.decodedBuffers = new Map(); // path -> AudioBuffer
    this.decodingSet = new Set();

    this.soundEnabled = true;
    this.voiceVolume = 0.95;
    this.bgmVolume = 0.36;
    this.cooldownMs = 2200;

    this.isVoicePlaying = false;
    this.activeVoiceSource = null;
    this.activeHtmlVoice = null;
    this.lastPlayedByEvent = new Map();
    this.lastClipByKey = new Map();
    this.fallbackUnlockTimer = null;

    this.bgmAudio = null;
    this.bgmWantedPlaying = false;
    this.loadedCount = 0;

    this.preloadAllAssets();
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock() {
    this.ensureContext();
    if (this.bgmWantedPlaying && this.soundEnabled && this.bgmAudio && this.bgmAudio.paused) {
      this.bgmAudio.play().catch(() => {});
    }
  }

  async decodeClipLazy(ctx, path) {
    const raw = this.rawBuffers.get(path);
    if (!raw || this.decodedBuffers.has(path) || this.decodingSet.has(path)) return;
    this.decodingSet.add(path);
    try {
      const decoded = await ctx.decodeAudioData(raw.slice(0));
      this.decodedBuffers.set(path, decoded);
    } catch {
      // Blob URL HTMLAudio playback remains available
    } finally {
      this.decodingSet.delete(path);
    }
  }

  async preloadAllAssets() {
    const mapping = this.assetManager.audioMapping;
    this.cooldownMs = mapping.defaultCooldownMs || 2200;

    // 1. Preload looping BGM into Blob URL so play() is instantaneous and offline-safe
    const bgmPath = mapping.bgm || 'assets/audio/subway-surfers.mp3';
    try {
      const bgmRes = await fetch(bgmPath, { cache: 'no-cache' });
      if (bgmRes.ok) {
        const bgmBytes = await bgmRes.arrayBuffer();
        const bgmBlobUrl = URL.createObjectURL(new Blob([bgmBytes], { type: 'audio/mpeg' }));
        this.bgmAudio = new Audio(bgmBlobUrl);
        this.bgmAudio.loop = true;
        this.bgmAudio.preload = 'auto';
        this.bgmAudio.volume = this.bgmVolume;
      }
    } catch {
      this.bgmAudio = null;
    }

    // 2. Prioritize character select clips first so clicking any character plays immediately
    const priorityFiles = new Set();
    Object.values(mapping.characters || {}).forEach((evMap) => {
      (evMap.select || []).forEach((p) => priorityFiles.add(p.split('/').pop()));
    });

    const allVoices = AUDIO_INVENTORY.filter((item) => `assets/audio/${item.file}` !== bgmPath);
    const voiceFiles = [
      ...allVoices.filter((i) => priorityFiles.has(i.file)),
      ...allVoices.filter((i) => !priorityFiles.has(i.file)),
    ];

    const batchSize = 6;
    for (let i = 0; i < voiceFiles.length; i += batchSize) {
      const batch = voiceFiles.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (item) => {
          const path = `assets/audio/${item.file}`;
          for (let attempt = 0; attempt < 2; attempt++) {
            try {
              const res = await fetch(path, { cache: 'no-cache' });
              if (!res.ok) continue;
              const bytes = await res.arrayBuffer();
              if (bytes && bytes.byteLength > 64) {
                this.rawBuffers.set(path, bytes);
                this.blobUrls.set(path, URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' })));
                this.loadedCount += 1;
                break;
              }
            } catch {
              // Retry once
            }
          }
        })
      );
    }

    const totalVoices = voiceFiles.length;
    this.onStatusChange(
      `Audio Ready: ${this.loadedCount}/${totalVoices} meme clips + ${this.bgmAudio ? 'Subway Surfers BGM' : 'no BGM'}`,
      this.loadedCount === 0
    );
  }

  setSoundEnabled(enabled) {
    this.soundEnabled = enabled;
    if (!enabled) {
      this.stopCurrentVoice();
      if (this.bgmAudio && !this.bgmAudio.paused) {
        this.bgmAudio.pause();
      }
    } else if (this.bgmWantedPlaying && this.bgmAudio) {
      this.updateBgmVolume();
      this.bgmAudio.play().catch(() => {});
    }
  }

  setBgmVolume(vol) {
    this.bgmVolume = Math.max(0, Math.min(1, vol));
    this.updateBgmVolume();
  }

  setVoiceVolume(vol) {
    this.voiceVolume = Math.max(0, Math.min(1, vol));
    if (this.activeHtmlVoice) {
      this.activeHtmlVoice.volume = this.voiceVolume;
    }
  }

  setCooldownMs(ms) {
    this.cooldownMs = Math.max(500, Math.min(6000, ms));
  }

  updateBgmVolume() {
    if (!this.bgmAudio) return;
    const duckFactor = this.isVoicePlaying ? 0.35 : 1.0;
    this.bgmAudio.volume = Math.max(0, Math.min(1, this.bgmVolume * duckFactor));
  }

  startBgm(restartFromTop = false) {
    this.bgmWantedPlaying = true;
    if (!this.soundEnabled || !this.bgmAudio) return;
    if (restartFromTop) {
      this.bgmAudio.currentTime = 0;
    }
    this.updateBgmVolume();
    this.bgmAudio.play().catch(() => {});
  }

  pauseBgm() {
    this.bgmWantedPlaying = false;
    if (this.bgmAudio && !this.bgmAudio.paused) {
      this.bgmAudio.pause();
    }
  }

  stopCurrentVoice() {
    clearTimeout(this.fallbackUnlockTimer);
    if (this.activeVoiceSource) {
      try {
        this.activeVoiceSource.onended = null;
        this.activeVoiceSource.stop();
      } catch {
        // Ignore already-stopped source
      }
      this.activeVoiceSource = null;
    }
    if (this.activeHtmlVoice) {
      this.activeHtmlVoice.onended = null;
      this.activeHtmlVoice.pause();
      this.activeHtmlVoice.currentTime = 0;
      this.activeHtmlVoice = null;
    }
    this.isVoicePlaying = false;
    this.updateBgmVolume();
  }

  pickClipForEvent(characterId, eventName) {
    const map = this.assetManager.audioMapping;
    const charPool = map.characters?.[characterId]?.[eventName];
    const eventPool = map.events?.[eventName];
    const candidates = (charPool && charPool.length ? charPool : eventPool) || [];
    const available = candidates.filter((p) => this.rawBuffers.has(p) || this.blobUrls.has(p));
    if (available.length === 0) return null;
    if (available.length === 1) return available[0];

    const key = `${characterId}:${eventName}`;
    const last = this.lastClipByKey.get(key);
    const filtered = available.filter((p) => p !== last);
    const chosen = filtered[Math.floor(Math.random() * filtered.length)] || available[0];
    this.lastClipByKey.set(key, chosen);
    return chosen;
  }

  triggerEvent(characterId, eventName, options = {}) {
    if (!this.soundEnabled) return null;

    const { interrupt = false, bypassCooldown = false } = options;
    const now = performance.now();
    const lastAt = this.lastPlayedByEvent.get(eventName) ?? -Infinity;

    if (!bypassCooldown && now - lastAt < this.cooldownMs) {
      return null;
    }

    if (this.isVoicePlaying) {
      if (!interrupt) return null;
      this.stopCurrentVoice();
    }

    const clipPath = this.pickClipForEvent(characterId, eventName);
    if (!clipPath) return null;

    const ctx = this.ensureContext();
    this.lastPlayedByEvent.set(eventName, now);
    this.isVoicePlaying = true;
    this.updateBgmVolume();

    const fileName = clipPath.split('/').pop();
    this.onVoiceCaption(eventName, fileName);

    const decoded = this.decodedBuffers.get(clipPath);
    if (decoded && ctx && ctx.state === 'running') {
      const src = ctx.createBufferSource();
      src.buffer = decoded;
      const gain = ctx.createGain();
      gain.gain.value = this.voiceVolume;
      src.connect(gain);
      gain.connect(ctx.destination);
      this.activeVoiceSource = src;
      src.onended = () => {
        if (this.activeVoiceSource === src) {
          this.activeVoiceSource = null;
          this.isVoicePlaying = false;
          this.updateBgmVolume();
        }
      };
      src.start(0);
    } else {
      // Synchronous Blob-URL HTMLAudio playback (instant & gesture-safe in Chrome + Safari)
      const srcUrl = this.blobUrls.get(clipPath) || clipPath;
      const audio = new Audio(srcUrl);
      audio.volume = this.voiceVolume;
      this.activeHtmlVoice = audio;
      audio.onended = () => {
        if (this.activeHtmlVoice === audio) {
          this.activeHtmlVoice = null;
          this.isVoicePlaying = false;
          this.updateBgmVolume();
        }
      };
      audio.onerror = () => {
        if (this.activeHtmlVoice === audio) {
          this.activeHtmlVoice = null;
          this.isVoicePlaying = false;
          this.updateBgmVolume();
        }
      };
      audio.play().catch(() => {
        if (this.activeHtmlVoice === audio) {
          this.activeHtmlVoice = null;
          this.isVoicePlaying = false;
          this.updateBgmVolume();
        }
      });
      this.fallbackUnlockTimer = window.setTimeout(() => {
        if (this.activeHtmlVoice === audio) {
          this.activeHtmlVoice = null;
          this.isVoicePlaying = false;
          this.updateBgmVolume();
        }
      }, 15500);

      // Lazily decode only this clip for future zero-latency Web Audio playback
      if (ctx) this.decodeClipLazy(ctx, clipPath);
    }

    return fileName;
  }

  playSfx(type) {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const fire = () => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      const volScale = this.voiceVolume;

      if (type === 'coin') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(920, now);
        osc.frequency.exponentialRampToValueAtTime(1420, now + 0.08);
        gain.gain.setValueAtTime(0.11 * volScale, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.13);
      } else if (type === 'jump') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(480, now + 0.12);
        gain.gain.setValueAtTime(0.11 * volScale, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.start(now);
        osc.stop(now + 0.14);
      } else if (type === 'slide') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(250, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.12);
        gain.gain.setValueAtTime(0.07 * volScale, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.start(now);
        osc.stop(now + 0.14);
      } else if (type === 'shield_break') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(640, now);
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.25);
        gain.gain.setValueAtTime(0.18 * volScale, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.start(now);
        osc.stop(now + 0.27);
      } else if (type === 'crash') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(38, now + 0.36);
        gain.gain.setValueAtTime(0.24 * volScale, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.37);
        osc.start(now);
        osc.stop(now + 0.38);
      }
    };

    if (ctx.state === 'running') {
      fire();
    } else {
      ctx.resume().then(fire).catch(() => {});
    }
  }
}
