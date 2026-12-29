// ============================================================================
// Level1Scene — "Ci siamo! (stavolta davvero)" at the Meadow of Pontida
// Cycles 21-30 (VFX & Juice), 51-60 (Pontida Atmosphere), 61-70 (HUD & Pause),
// 71-90 (Balance, Android Multi-Touch, Fullscreen, Stability & Telemetry)!
// ============================================================================

class Level1Scene extends Phaser.Scene {
  constructor() {
    super({ key: "Level1Scene" });
  }

  init(data) {
    this.levelId = (data && data.levelId) || "level1";
    this.levelData = window.GAME_CONFIG.LEVELS[this.levelId] || window.GAME_CONFIG.LEVELS.level1;
  }

  create() {
    const cfg = window.GAME_CONFIG;
    const W = cfg.WIDTH;
    const H = cfg.HEIGHT;

    this.worldWidth = this.levelData.worldWidth;
    this.cameras.main.setBounds(0, 0, this.worldWidth, H);

    // 1. Background panels (Meadow x2 -> Boss Stage) + 2-layer parallax sky clouds (Cycle 52)
    this.levelData.backgrounds.forEach((bg) => {
      this.add.image(bg.x, 0, bg.key).setOrigin(0, 0).setDisplaySize(W, H).setDepth(0);
    });
    this.clouds = [];
    for (let i = 0; i < 8; i++) {
      const isFar = i % 2 === 0;
      const c = this.add.ellipse(
        i * 165 + 60,
        isFar ? Phaser.Math.Between(92, 122) : Phaser.Math.Between(126, 158),
        isFar ? Phaser.Math.Between(65, 105) : Phaser.Math.Between(95, 145),
        isFar ? Phaser.Math.Between(18, 26) : Phaser.Math.Between(24, 36),
        0xffffff,
        isFar ? 0.24 : 0.36
      ).setScrollFactor(isFar ? 0.18 : 0.34).setDepth(5);
      this.clouds.push({ obj: c, speed: isFar ? 7 + (i % 3) * 3 : 14 + (i % 3) * 5 });
    }

    // Cycle 53: Warm golden Pontida afternoon sunlight vignette at top
    this.add.rectangle(W / 2, 84, W, 64, 0xffe699, 0.08).setOrigin(0.5, 0).setScrollFactor(0).setDepth(12);

    // Cycle 51: Rising grill smoke timer from Pontida sausage stalls
    this.grillSmokeTimer = 0;

    // Cycle 54: Subtle wave-lock edge glow bars
    this.lockGlowLeft = this.add.rectangle(4, H / 2, 8, H - 84, 0xffe44d, 0.22).setScrollFactor(0).setDepth(1700).setVisible(false);
    this.lockGlowRight = this.add.rectangle(W - 4, H / 2, 8, H - 84, 0xffe44d, 0.22).setScrollFactor(0).setDepth(1700).setVisible(false);

    // Wind streaks & flying meadow leaves (Phase 3 gusts — Cycle 58)
    this.windStreaks = [];
    for (let i = 0; i < 14; i++) {
      const line = this.add.rectangle(Phaser.Math.Between(0, W), Phaser.Math.Between(90, 490), Phaser.Math.Between(45, 110), 3, 0xd9f7ff, 0.72)
        .setScrollFactor(0).setDepth(1800).setVisible(false);
      this.windStreaks.push(line);
    }
    this.windLeaves = [];
    for (let i = 0; i < 10; i++) {
      const leaf = this.add.ellipse(Phaser.Math.Between(0, W), Phaser.Math.Between(110, 470), 10, 5, i % 2 === 0 ? 0x4caf50 : 0x8bc34a, 0.85)
        .setScrollFactor(0).setDepth(1801).setVisible(false);
      this.windLeaves.push({ obj: leaf, phase: Math.random() * 6.28 });
    }

    // 2. Game state & Run Telemetry (Cycle 80)
    this.score = 0;
    this.displayScore = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboDecayTimer = 0;
    this.goatsConverted = 0;
    this.slapsLanded = 0;
    this.parriesLanded = 0;
    this.runStartTime = this.time.now;
    this.activePopups = 0;
    this.hudSparkTimer = 0;

    this.paused = false;
    this.inCutscene = true;
    this.inFinale = false;
    this.hitStopTimer = 0;
    this.slowMoTimer = 0;

    this.minions = [];
    this.projectiles = [];
    this.pickups = [];
    this.activeBubbles = [];

    // Wave & camera lock tracking
    this.currentWaveIdx = -1;
    this.waveActive = false;
    this.waveSpawnsRemaining = 0;
    this.allWavesCleared = false;
    this.bossTriggered = false;
    this.camLockLeft = 0;
    this.camLockRight = this.worldWidth;

    // 3. Entities
    this.player = new Player(this, 180, 435);
    const ba = this.levelData.bossArena;
    this.boss = new Boss(this, ba.stageCenterX, ba.stageDeckY);

    // 4. Controls (Keyboard + Gamepad + Android Multi-Touch)
    this.keys = this.input.keyboard.addKeys({
      left: Phaser.Input.Keyboard.KeyCodes.LEFT,
      right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      up: Phaser.Input.Keyboard.KeyCodes.UP,
      down: Phaser.Input.Keyboard.KeyCodes.DOWN,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      w: Phaser.Input.Keyboard.KeyCodes.W,
      s: Phaser.Input.Keyboard.KeyCodes.S,
      slap: Phaser.Input.Keyboard.KeyCodes.J,
      kick: Phaser.Input.Keyboard.KeyCodes.K,
      grab: Phaser.Input.Keyboard.KeyCodes.L,
      jump: Phaser.Input.Keyboard.KeyCodes.SPACE,
      shout: Phaser.Input.Keyboard.KeyCodes.E,
      pause: Phaser.Input.Keyboard.KeyCodes.P,
      mute: Phaser.Input.Keyboard.KeyCodes.M,
      enter: Phaser.Input.Keyboard.KeyCodes.ENTER
    });
    this.prevPad = { slap: false, kick: false, grab: false, jump: false, shout: false, start: false };

    // Crisp event-based input buffer
    this.keyBuf = { slap: false, kick: false, grab: false, jump: false, shout: false };
    this.input.keyboard.on("keydown-J", () => { if (!this.inCutscene && !this.paused) this.keyBuf.slap = true; });
    this.input.keyboard.on("keydown-K", () => { if (!this.inCutscene && !this.paused) this.keyBuf.kick = true; });
    this.input.keyboard.on("keydown-L", () => { if (!this.inCutscene && !this.paused) this.keyBuf.grab = true; });
    this.input.keyboard.on("keydown-SPACE", () => { if (!this.inCutscene && !this.paused) this.keyBuf.jump = true; });
    this.input.keyboard.on("keydown-E", () => { if (!this.inCutscene && !this.paused) this.keyBuf.shout = true; });

    this.input.keyboard.on("keydown-P", () => {
      if (!this.inCutscene && !this.inFinale) this.togglePause();
    });
    this.input.keyboard.on("keydown-M", () => this.toggleMuteUI());
    this.input.keyboard.on("keydown-F", () => {
      if (this.scale.isFullscreen) this.scale.stopFullscreen();
      else this.scale.startFullscreen();
    });
    this.input.keyboard.on("keydown-T", () => {
      if (window.TOUCH_INPUT) window.TOUCH_INPUT.setEnabled(!window.TOUCH_INPUT.enabled);
    });
    this.input.keyboard.on("keydown-MINUS", () => this.changeVolume(-0.1));
    this.input.keyboard.on("keydown-PLUS", () => this.changeVolume(0.1));
    this.input.keyboard.on("keydown-NUMPAD_SUBTRACT", () => this.changeVolume(-0.1));
    this.input.keyboard.on("keydown-NUMPAD_ADD", () => this.changeVolume(0.1));

    // Cycle 76: Auto-pause cleanly when browser window loses focus!
    this._onWindowBlur = () => {
      if (!this.paused && !this.inCutscene && !this.inFinale) {
        this.togglePause();
      }
    };
    window.addEventListener("blur", this._onWindowBlur);
    this.events.once("shutdown", () => {
      window.removeEventListener("blur", this._onWindowBlur);
      if (this.paused) {
        this.time.paused = false;
        this.tweens.resumeAll();
      }
    });

    // 5. Build Top HUD & Enhanced Pause Overlay
    this.buildHUD();
    this.buildPauseOverlay();

    // 6. Start Skippable Stage Intro Cutscene (~20s)
    window.SFX.startBGM("stage");
    this.startIntroCutscene();

    // Expose clean state inspector
    window.__GAME_STATE__ = () => ({
      scene: "Level1Scene",
      inCutscene: this.inCutscene,
      inFinale: this.inFinale,
      paused: this.paused,
      score: this.score,
      combo: this.combo,
      goats: this.goatsConverted,
      slaps: this.slapsLanded,
      parries: this.parriesLanded,
      waveIdx: this.currentWaveIdx,
      waveActive: this.waveActive,
      allWavesCleared: this.allWavesCleared,
      bossTriggered: this.bossTriggered,
      bossPhase: this.boss ? this.boss.phase : -1,
      bossHp: this.boss ? this.boss.phaseHp : 0,
      bossState: this.boss ? this.boss.state : "",
      playerX: Math.round(this.player.x),
      playerY: Math.round(this.player.y),
      playerHp: this.player.hp,
      playerLives: this.player.lives,
      fastidio: Math.round(this.player.fastidio),
      aliveMinions: this.minions.filter(m => m.alive).length
    });
  }

  // ==========================================================================
  // HELPERS: Stereo Pan, Gamepad/Android Rumble, AI Coordinator & Auto-Face
  // ==========================================================================
  getPan(worldX) {
    const rel = (worldX - this.cameras.main.scrollX - window.GAME_CONFIG.WIDTH / 2) / (window.GAME_CONFIG.WIDTH / 2);
    return Math.max(-0.85, Math.min(0.85, rel));
  }

  rumbleGamepad(durationMs = 80, strong = 0.4, weak = 0.25) {
    try {
      const pad = this.input.gamepad && this.input.gamepad.total > 0 ? this.input.gamepad.getPad(0) : null;
      if (pad && pad.vibration && pad.vibration.playEffect) {
        pad.vibration.playEffect("dual-rumble", { duration: durationMs, strongMagnitude: strong, weakMagnitude: weak });
      }
    } catch (_) {}
  }

  // Cycle 71: Called by Player.js when slapping with neutral stick to auto-face a minion right behind
  findNearestMinionBehind(player, maxDist = 56) {
    const tolY = window.GAME_CONFIG.LANE.DEPTH_HIT_TOLERANCE;
    for (const m of this.minions) {
      if (!m.alive || m.state === "goat" || m.state === "grabbed") continue;
      const dx = (m.x - player.x) * player.facing;
      if (dx < 0 && Math.abs(dx) <= maxDist && Math.abs(m.y - player.y) <= tolY) {
        return m;
      }
    }
    return null;
  }

  // Cycle 32: Max-2 concurrent attacker coordinator for fair beat-'em-up pacing
  canMinionAttack(minion) {
    let activeAttackers = 0;
    for (const m of this.minions) {
      if (m === minion || !m.alive) continue;
      if (m.state === "telegraph" || m.state === "attack" || m.state === "charge") {
        activeAttackers++;
      }
    }
    return activeAttackers < 2;
  }

  toggleMuteUI() {
    const m = window.SFX.toggleMute();
    if (this.muteText) this.muteText.setText(m ? "AUDIO: MUTO [M]" : `AUDIO: ${Math.round(window.SFX.volume * 100)}% [M]`);
    if (this.pauseVolText) this.pauseVolText.setText(`VOLUME: ${m ? "MUTO" : Math.round(window.SFX.volume * 100) + "%"}  ([-] / [+])`);
  }

  changeVolume(delta) {
    if (!window.SFX.adjustVolume) return;
    const v = window.SFX.adjustVolume(delta);
    const pct = Math.round(v * 100);
    if (this.muteText) this.muteText.setText(window.SFX.muted ? "AUDIO: MUTO [M]" : `AUDIO: ${pct}% [M]`);
    if (this.pauseVolText) this.pauseVolText.setText(`VOLUME: ${pct}%  ([-] / [+])`);
    window.SFX.playBoing();
  }

  triggerBossPortraitShake() {
    if (!this.bossPort) return;
    this.tweens.killTweensOf(this.bossPort);
    this.bossPort.setPosition(window.GAME_CONFIG.WIDTH - 40, 42);
    this.bossPort.setTint(0xffaaaa);
    this.tweens.add({
      targets: this.bossPort,
      x: window.GAME_CONFIG.WIDTH - 34,
      duration: 45,
      yoyo: true,
      repeat: 3,
      onComplete: () => {
        if (this.bossPort && this.bossPort.active) {
          this.bossPort.setPosition(window.GAME_CONFIG.WIDTH - 40, 42);
          this.bossPort.clearTint();
        }
      }
    });
  }

  // ==========================================================================
  // HUD & ENHANCED PAUSE UI (Cycles 61-70)
  // ==========================================================================
  buildHUD() {
    const W = window.GAME_CONFIG.WIDTH;

    this.add.rectangle(W / 2, 42, W, 84, 0x0c1224, 0.88).setScrollFactor(0).setDepth(2000);
    this.add.rectangle(W / 2, 84, W, 3, 0xffd447, 0.92).setScrollFactor(0).setDepth(2001);

    // Left: Hero Portrait (Cycle 61: reactive portrait!) + HP Bar + 3 Hearts + Fastidio Meter
    this.heroPort = this.add.image(40, 42, "hero_portrait").setDisplaySize(64, 64).setScrollFactor(0).setDepth(2002);

    this.add.text(80, 7, "TU (LO SCHIAFFEGGIATORE)", {
      fontFamily: "Impact, Arial Black, sans-serif",
      fontSize: "14px",
      color: "#ffe44d"
    }).setScrollFactor(0).setDepth(2002);

    this.add.rectangle(80, 32, 204, 16, 0x262c44).setOrigin(0, 0.5).setScrollFactor(0).setDepth(2002);
    this.hpTrail = this.add.rectangle(82, 32, 200, 12, 0xffe066).setOrigin(0, 0.5).setScrollFactor(0).setDepth(2002);
    this.hpBar = this.add.rectangle(82, 32, 200, 12, 0x3ee66d).setOrigin(0, 0.5).setScrollFactor(0).setDepth(2003);

    // Cycle 62: 3 visual Heart icons for Lives!
    this.heartIcons = [];
    for (let i = 0; i < 3; i++) {
      const h = this.add.text(294 + i * 22, 22, "♥", {
        fontFamily: "Arial Black, sans-serif",
        fontSize: "20px",
        color: "#ff4757",
        stroke: "#000",
        strokeThickness: 3
      }).setScrollFactor(0).setDepth(2003);
      this.heartIcons.push(h);
    }

    // Fastidio (Annoyance) Meter
    this.add.text(80, 46, "FASTIDIO:", {
      fontFamily: "Arial Black, sans-serif",
      fontSize: "11px",
      color: "#ffb366"
    }).setScrollFactor(0).setDepth(2002);
    this.add.rectangle(150, 54, 164, 14, 0x2a1c28).setOrigin(0, 0.5).setScrollFactor(0).setDepth(2002);
    this.fastidioBar = this.add.rectangle(152, 54, 0, 10, 0xff6b2b).setOrigin(0, 0.5).setScrollFactor(0).setDepth(2003);
    this.fastidioReadyTxt = this.add.text(232, 70, "PREMI [E] — URLA!", {
      fontFamily: "Impact, Arial Black, sans-serif",
      fontSize: "13px",
      color: "#ffe44d",
      stroke: "#000",
      strokeThickness: 3
    }).setOrigin(0.5).setScrollFactor(0).setDepth(2004).setVisible(false);

    // Center: Wave Progress Label + Rolling Score + Combo & Grace Bar (Cycles 63, 64, 79)
    this.waveLabelText = this.add.text(W / 2, 4, "PRATO DI PONTIDA", {
      fontFamily: "Arial Black, sans-serif",
      fontSize: "11px",
      color: "#9ef0b8"
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(2002);

    this.scoreText = this.add.text(W / 2, 18, "SCORE: 000000", {
      fontFamily: "Impact, Arial Black, sans-serif",
      fontSize: "24px",
      color: "#ffffff",
      stroke: "#000000",
      strokeThickness: 4
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(2002);

    this.comboText = this.add.text(W / 2, 46, "", {
      fontFamily: "Impact, Arial Black, sans-serif",
      fontSize: "20px",
      color: "#ffdd44",
      stroke: "#000000",
      strokeThickness: 4
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(2002);

    this.comboTimerBg = this.add.rectangle(W / 2, 72, 110, 5, 0x262c44).setScrollFactor(0).setDepth(2002).setVisible(false);
    this.comboTimerBar = this.add.rectangle(W / 2 - 55, 72, 110, 5, 0xffe44d).setOrigin(0, 0.5).setScrollFactor(0).setDepth(2003).setVisible(false);

    // Right: Boss HUD
    this.bossHudGroup = this.add.container(0, 0).setScrollFactor(0).setDepth(2002).setVisible(false);
    this.bossPort = this.add.image(W - 40, 42, "boss_portrait").setDisplaySize(64, 64);
    this.bossPhaseText = this.add.text(W - 80, 10, 'FASE 1: "120.000"', {
      fontFamily: "Impact, Arial Black, sans-serif",
      fontSize: "15px",
      color: "#9ef0b8"
    }).setOrigin(1, 0);
    const bossHpBg = this.add.rectangle(W - 80, 38, 224, 18, 0x262c44).setOrigin(1, 0.5);
    this.bossHpTrail = this.add.rectangle(W - 82, 38, 220, 14, 0xffe066).setOrigin(1, 0.5);
    this.bossHpBar = this.add.rectangle(W - 82, 38, 220, 14, 0xff4757).setOrigin(1, 0.5);
    this.bossHintText = this.add.text(W - 80, 56, "Schiaffeggia le bambole 120.000!", {
      fontFamily: "Arial Black, sans-serif",
      fontSize: "11px",
      color: "#ffe44d"
    }).setOrigin(1, 0);
    this.bossHudGroup.add([this.bossPort, this.bossPhaseText, bossHpBg, this.bossHpTrail, this.bossHpBar, this.bossHintText]);

    // Bottom-left Mute & Volume indicator
    const volPct = Math.round((window.SFX.volume || 0.9) * 100);
    this.muteText = this.add.text(14, window.GAME_CONFIG.HEIGHT - 12, window.SFX.muted ? "AUDIO: MUTO [M]" : `AUDIO: ${volPct}% [M]`, {
      fontFamily: "Arial Black, sans-serif",
      fontSize: "11px",
      color: "#e2ecff",
      stroke: "#000",
      strokeThickness: 3
    }).setOrigin(0, 1).setScrollFactor(0).setDepth(2005);

    // Flashing "AVANTI >>>" Arcade Arrow
    this.goArrow = this.add.text(W - 34, 142, "AVANTI >>>", {
      fontFamily: "Impact, Arial Black, sans-serif",
      fontSize: "30px",
      color: "#ffe44d",
      stroke: "#000000",
      strokeThickness: 6
    }).setOrigin(1, 0.5).setScrollFactor(0).setDepth(2005).setVisible(false);

    this.tweens.add({ targets: this.goArrow, x: W - 18, duration: 420, yoyo: true, repeat: -1 });
  }

  // Cycle 66: Full Pause Overlay with Controls Legend, Volume & Android Tappable Buttons!
  buildPauseOverlay() {
    const W = window.GAME_CONFIG.WIDTH;
    const H = window.GAME_CONFIG.HEIGHT;
    this.pauseGroup = this.add.container(0, 0).setScrollFactor(0).setDepth(3000).setVisible(false);

    const bg = this.add.rectangle(W / 2, H / 2, W, H, 0x080c18, 0.80);
    const card = this.add.rectangle(W / 2, H / 2, 740, 355, 0x121930, 0.96).setStrokeStyle(4, 0xffd447);
    const title = this.add.text(W / 2, H / 2 - 140, "PAUSA", {
      fontFamily: "Impact, Arial Black, sans-serif",
      fontSize: "48px",
      color: "#ffe44d",
      stroke: "#000",
      strokeThickness: 7
    }).setOrigin(0.5);

    const controlsTxt = this.add.text(
      W / 2,
      H / 2 - 48,
      "WASD / Frecce: Muovi (2x Scatto!)   |   J: Schiaffo (Combo x3)\n" +
      "K: Calcio   |   L: Afferra (J ceffone, ←/→ + L lancia!)   |   SPAZIO: Salta\n" +
      "E: URLO SPECIALE!   |   M: Muto   |   F: Schermo intero   |   T: Controlli Touch",
      {
        fontFamily: "Arial Black, sans-serif",
        fontSize: "13px",
        color: "#e2ecff",
        align: "center",
        lineSpacing: 8
      }
    ).setOrigin(0.5);

    const volPct = Math.round((window.SFX.volume || 0.9) * 100);
    this.pauseVolText = this.add.text(W / 2, H / 2 + 34, `VOLUME: ${window.SFX.muted ? "MUTO" : volPct + "%"}  ([-] / [+])`, {
      fontFamily: "Impact, Arial Black, sans-serif",
      fontSize: "20px",
      color: "#9ef0b8"
    }).setOrigin(0.5);

    const resumeBtn = this.add.rectangle(W / 2 - 125, H / 2 + 110, 210, 46, 0x1b7a3d)
      .setStrokeStyle(3, 0xffe44d).setInteractive({ useHandCursor: true });
    const resumeLbl = this.add.text(W / 2 - 125, H / 2 + 110, "RIPRENDI [P]", {
      fontFamily: "Impact, Arial Black, sans-serif",
      fontSize: "22px",
      color: "#ffe44d",
      stroke: "#000",
      strokeThickness: 4
    }).setOrigin(0.5);

    const menuBtn = this.add.rectangle(W / 2 + 125, H / 2 + 110, 210, 46, 0xb91c1c)
      .setStrokeStyle(3, 0xffffff).setInteractive({ useHandCursor: true });
    const menuLbl = this.add.text(W / 2 + 125, H / 2 + 110, "MENU [ESC]", {
      fontFamily: "Impact, Arial Black, sans-serif",
      fontSize: "22px",
      color: "#ffffff",
      stroke: "#000",
      strokeThickness: 4
    }).setOrigin(0.5);

    resumeBtn.on("pointerdown", () => { if (this.paused) this.togglePause(); });
    menuBtn.on("pointerdown", () => {
      if (this.paused) {
        this.togglePause();
        window.SFX.stopBGM();
        this.scene.start("MenuScene");
      }
    });

    this.pauseGroup.add([bg, card, title, controlsTxt, this.pauseVolText, resumeBtn, resumeLbl, menuBtn, menuLbl]);

    this.input.keyboard.on("keydown-ESC", () => {
      if (this.paused) {
        this.togglePause();
        window.SFX.stopBGM();
        this.scene.start("MenuScene");
      }
    });
  }

  // Cycle 83: True pause-safe timers & tweens!
  togglePause() {
    this.paused = !this.paused;
    this.pauseGroup.setVisible(this.paused);
    this.time.paused = this.paused;
    if (this.paused) this.tweens.pauseAll();
    else this.tweens.resumeAll();
  }

  updateHUD() {
    const hpPct = Phaser.Math.Clamp(this.player.hp / this.player.maxHp, 0, 1);
    this.hpBar.width = 200 * hpPct;
    if (this.hpTrail.width > this.hpBar.width) {
      this.hpTrail.width = Math.max(this.hpBar.width, this.hpTrail.width - 1.8);
    } else {
      this.hpTrail.width = this.hpBar.width;
    }
    this.hpBar.fillColor = hpPct > 0.45 ? 0x3ee66d : (hpPct > 0.22 ? 0xffc312 : 0xff4757);

    // Update 3 Heart icons
    for (let i = 0; i < this.heartIcons.length; i++) {
      const aliveHeart = i < this.player.lives;
      this.heartIcons[i].setColor(aliveHeart ? "#ff4757" : "#3a4259");
      this.heartIcons[i].setScale(aliveHeart ? 1 : 0.85);
    }

    // Fastidio bar + Cycle 61 Hero Portrait angry red tint & Cycle 65 flame sparks!
    const fPct = Phaser.Math.Clamp(this.player.fastidio / window.GAME_CONFIG.FASTIDIO.MAX, 0, 1);
    this.fastidioBar.width = 160 * fPct;
    const ready = fPct >= 1;
    this.fastidioBar.fillColor = ready ? (Math.floor(this.time.now / 120) % 2 === 0 ? 0xffe44d : 0xff3f34) : 0xff6b2b;
    this.fastidioReadyTxt.setVisible(ready && !this.inCutscene);
    if (window.TOUCH_INPUT) {
      window.TOUCH_INPUT.setShoutReady(ready && !this.inCutscene);
      if (this.muteText) this.muteText.setVisible(!window.TOUCH_INPUT.enabled);
    }

    if (ready && !this.inCutscene) {
      this.heroPort.setTint(Math.floor(this.time.now / 140) % 2 === 0 ? 0xff9966 : 0xffffff);
      this.hudSparkTimer += 16;
      if (this.hudSparkTimer >= 220) {
        this.hudSparkTimer = 0;
        const sp = this.add.circle(Phaser.Math.Between(160, 305), 52, 3, 0xffe44d, 0.95).setScrollFactor(0).setDepth(2005);
        this.tweens.add({ targets: sp, y: 34, alpha: 0, duration: 280, onComplete: () => sp.destroy() });
      }
    } else {
      this.heroPort.clearTint();
    }

    // Cycle 64: Smooth animated rolling score counter!
    if (this.displayScore < this.score) {
      this.displayScore = Math.min(this.score, this.displayScore + Math.max(15, Math.ceil((this.score - this.displayScore) * 0.18)));
    }
    this.scoreText.setText(`SCORE: ${String(this.displayScore).padStart(6, "0")}`);

    // Combo text & grace timer bar (Cycle 79)
    const showCombo = this.combo >= 2;
    this.comboText.setText(showCombo ? `${this.combo} HIT COMBO!` : "");
    this.comboTimerBg.setVisible(showCombo);
    this.comboTimerBar.setVisible(showCombo);
    if (showCombo) {
      this.comboTimerBar.width = 110 * Phaser.Math.Clamp(this.comboDecayTimer / 2700, 0, 1);
    }

    // Wave progress label (Cycle 63)
    if (this.bossTriggered) {
      this.waveLabelText.setText("BOSS: IL CAPITANO DEL PONTE");
    } else if (this.currentWaveIdx >= 0) {
      this.waveLabelText.setText(`ONDATA ${Math.min(this.currentWaveIdx + 1, this.levelData.waves.length)} / ${this.levelData.waves.length}`);
    }

    // Wave-lock subtle edge glow (Cycle 54)
    const locked = this.waveActive || this.bossTriggered;
    this.lockGlowLeft.setVisible(locked);
    this.lockGlowRight.setVisible(locked);

    if (this.bossTriggered && !this.boss.defeated) {
      this.bossHudGroup.setVisible(true);
      this.bossPhaseText.setText(this.boss.currentPhaseLabel);
      const bPct = Phaser.Math.Clamp(this.boss.phaseHp / this.boss.phaseMaxHp, 0, 1);
      this.bossHpBar.width = 220 * bPct;
      if (this.bossHpTrail.width > this.bossHpBar.width) {
        this.bossHpTrail.width = Math.max(this.bossHpBar.width, this.bossHpTrail.width - 2.0);
      } else {
        this.bossHpTrail.width = this.bossHpBar.width;
      }
      if (this.boss.phase === 0) {
        this.bossHintText.setText("Schiaffeggia le bambole 120.000 per rimandarle indietro!");
      } else if (this.boss.phase === 1) {
        this.bossHintText.setText("Colpisci il sacco dorato col '+' per stordire il Boss!");
      } else {
        this.bossHintText.setText("Resisti al vento e schiaffeggia il CAVO CENTRALE del ponte!");
      }
    } else {
      this.bossHudGroup.setVisible(false);
    }
  }

  // ==========================================================================
  // SKIPPABLE INTRO CUTSCENE (~20s) — Cycle 57 Portrait + Android Tap-to-Skip!
  // ==========================================================================
  startIntroCutscene() {
    this.inCutscene = true;
    const W = window.GAME_CONFIG.WIDTH;
    const H = window.GAME_CONFIG.HEIGHT;

    this.cameras.main.scrollX = this.levelData.bossArena.lockLeft;
    this.boss.setPose("boss_shout");

    this.cutsceneBanner = this.add.container(0, 0).setScrollFactor(0).setDepth(2200);
    const titleBg = this.add.rectangle(W / 2, 118, 660, 40, 0x0b1122, 0.85).setStrokeStyle(2, 0xffd447);
    const titleTxt = this.add.text(W / 2, 118, this.levelData.title, {
      fontFamily: "Impact, Arial Black, sans-serif",
      fontSize: "22px",
      color: "#ffe44d"
    }).setOrigin(0.5);

    const skipTxt = this.add.text(W - 22, H - 16, "Premi [INVIO], [SPAZIO] o TOCCA per saltare >>>", {
      fontFamily: "Arial Black, sans-serif",
      fontSize: "13px",
      color: "#ffe44d",
      stroke: "#000",
      strokeThickness: 4
    }).setOrigin(1, 1);

    const boxBg = this.add.rectangle(W / 2, H - 84, 830, 84, 0xffffff, 0.96).setStrokeStyle(4, 0x161b2e);
    const portIcon = this.add.image(110, H - 84, "boss_portrait").setDisplaySize(66, 66);
    this.cutsceneSpeaker = this.add.text(154, H - 118, "IL CAPITANO DEL PONTE:", {
      fontFamily: "Impact, Arial Black, sans-serif",
      fontSize: "15px",
      color: "#1b7a3d"
    });
    this.cutsceneText = this.add.text(154, H - 96, "", {
      fontFamily: "Arial Black, Trebuchet MS, sans-serif",
      fontSize: "16.5px",
      color: "#141826",
      wordWrap: { width: 710 }
    });
    this.cutsceneBanner.add([titleBg, titleTxt, boxBg, portIcon, this.cutsceneSpeaker, this.cutsceneText, skipTxt]);

    this.cutsceneLineIndex = 0;
    this.cutsceneCharIndex = 0;
    this.cutsceneTimers = [];

    const playNextLine = () => {
      if (!this.inCutscene) return;
      const lines = this.levelData.introLines;
      if (this.cutsceneLineIndex >= lines.length) {
        this.finishIntroCutscene(false);
        return;
      }
      const fullLine = lines[this.cutsceneLineIndex];
      this.cutsceneText.setText("");
      this.cutsceneCharIndex = 0;
      this.boss.setPose(this.cutsceneLineIndex % 2 === 0 ? "boss_shout" : "boss_taunt");
      this.boss.emitSpeakerRing();

      this.player.addFastidio(window.GAME_CONFIG.FASTIDIO.GAIN_PER_INTRO_LINE);

      const typeEv = this.time.addEvent({
        delay: 34,
        repeat: fullLine.length - 1,
        callback: () => {
          if (!this.inCutscene) return;
          this.cutsceneCharIndex++;
          this.cutsceneText.setText(fullLine.slice(0, this.cutsceneCharIndex));
          if (this.cutsceneCharIndex % 4 === 1) window.SFX.playMumble();
        }
      });
      this.cutsceneTimers.push(typeEv);

      const holdMs = Math.max(2600, fullLine.length * 34 + 1350);
      const nextEv = this.time.delayedCall(holdMs, () => {
        this.cutsceneLineIndex++;
        playNextLine();
      });
      this.cutsceneTimers.push(nextEv);
    };

    playNextLine();

    this.skipIntroHandler = () => {
      if (this.inCutscene) this.finishIntroCutscene(true);
    };
    this.input.keyboard.once("keydown-ENTER", this.skipIntroHandler);
    this.input.keyboard.once("keydown-SPACE", this.skipIntroHandler);
    // Android-friendly tap anywhere on screen to skip intro (after 350ms grace so Menu tap doesn't auto-skip!)
    this.time.delayedCall(350, () => {
      if (this.inCutscene) this.input.once("pointerdown", this.skipIntroHandler);
    });
  }

  finishIntroCutscene(wasSkipped) {
    if (!this.inCutscene) return;
    this.inCutscene = false;

    this.cutsceneTimers.forEach((ev) => { if (ev && ev.remove) ev.remove(false); });
    this.cutsceneTimers = [];
    if (this.cutsceneBanner) this.cutsceneBanner.destroy();
    this.boss.setPose("boss_idle");

    this.cameras.main.scrollX = 0;
    this.player.fastidio = Math.max(this.player.fastidio, 60);

    this.player.setPose("hero_shout");
    window.SFX.playShoutSpecial();
    this.cameras.main.shake(320, 0.012);
    this.showBigComicBanner("YOU FUCKING GOAT!", wasSkipped ? 650 : 1200);

    this.time.delayedCall(wasSkipped ? 300 : 950, () => {
      if (this.player && this.player.state !== "hurt") this.player.setPose("hero_idle");
      this.startWave(0);
    });
  }

  // ==========================================================================
  // WAVES & SPAWNING
  // ==========================================================================
  startWave(idx) {
    if (this.currentWaveIdx >= idx) return;
    const wave = this.levelData.waves[idx];
    if (!wave) return;
    this.currentWaveIdx = idx;
    this.waveActive = true;
    this.camLockLeft = wave.lockLeft;
    this.camLockRight = wave.lockRight;
    this.goArrow.setVisible(false);

    this.spawnComicPopup(wave.lockLeft + 480, 145, wave.label, "#ffe44d", 26);

    this.waveSpawnsRemaining = wave.enemies.length;
    wave.enemies.forEach((spec) => {
      this.time.delayedCall(spec.delay, () => {
        this.spawnMinion(spec.type, spec.side);
        this.waveSpawnsRemaining--;
      });
    });
  }

  spawnMinion(type, side) {
    const spawnX = side === "left" ? (this.camLockLeft + 42) : (this.camLockRight - 42);
    const spawnY = Phaser.Math.Between(window.GAME_CONFIG.LANE.MIN_Y + 20, window.GAME_CONFIG.LANE.MAX_Y - 16);
    const m = new Minion(this, type, spawnX, spawnY);
    this.minions.push(m);
    return m;
  }

  // Cycle 56: Panino with healing sparkles!
  spawnPanino(x, y) {
    const spr = this.add.image(x, y, "pickup_panino").setScale(0.76).setDepth(y);
    this.tweens.add({ targets: spr, y: y - 10, duration: 550, yoyo: true, repeat: -1 });
    this.pickups.push({ sprite: spr, x, y, heal: window.GAME_CONFIG.PLAYER.HEAL_PANINO, sparkTimer: 0 });
    this.spawnComicPopup(x, y - 48, "PANINO CON SALAMELLA!", "#55ff99", 16);
  }

  // ==========================================================================
  // COMBAT, PROJECTILES, PARRY & SHOUT SPECIAL (Cycles 21-30)
  // ==========================================================================
  findGrabbableMinion(player) {
    const tolY = window.GAME_CONFIG.LANE.DEPTH_HIT_TOLERANCE;
    const rangeX = window.GAME_CONFIG.PLAYER.GRAB_RANGE_X;
    let best = null;
    let bestDist = 9999;
    for (const m of this.minions) {
      if (!m.alive || m.state === "goat" || m.state === "thrown") continue;
      const dx = (m.x - player.x) * player.facing;
      const dy = Math.abs(m.y - player.y);
      if (dx >= -14 && dx <= rangeX && dy <= tolY) {
        const d = Math.abs(dx) + dy;
        if (d < bestDist) { bestDist = d; best = m; }
      }
    }
    return best;
  }

  resolvePlayerAttack(player, atk) {
    // Cycle 72: Generous depth tolerance on Jump Attack & Mega Slap 3 / Dash Slap!
    const extraTol = (atk.kind === "jump_kick" || atk.slapLevel === 3) ? 12 : 0;
    const tolY = window.GAME_CONFIG.LANE.DEPTH_HIT_TOLERANCE + extraTol;
    let landedAny = false;

    // 1. Check parry/knockback of incoming projectiles
    for (const p of this.projectiles) {
      if (!p.active || p.owner === "player" || !p.parriable) continue;
      const dx = (p.x - player.x) * player.facing;
      const dy = Math.abs(p.y - player.y);
      if (dx >= -25 && dx <= atk.rangeX + 26 && dy <= tolY + 18) {
        this.parryProjectile(p, player);
        landedAny = true;
      }
    }

    // 2. Check Phase 3 Central Bridge Cable weak point
    if (this.bossTriggered && this.boss.phase === 2 && this.boss.state === "climbing") {
      const cableX = this.boss.bridge.x;
      if (Math.abs(player.x - cableX) <= 108 && player.y <= 410) {
        this.boss.triggerCableKnockdown();
        this.triggerHitStop(75);
        window.SFX.playSlap(3, this.getPan(cableX), this.combo);
        this.rumbleGamepad(140, 0.7, 0.4);
        landedAny = true;
      }
    }

    // 3. Check Boss direct melee hit when Salvini is stunned on arena floor
    if (this.bossTriggered && this.boss.isVulnerableToMelee && !this.boss.defeated) {
      const dx = (this.boss.x - player.x) * player.facing;
      const dy = Math.abs(this.boss.y - player.y);
      if (dx >= -26 && dx <= atk.rangeX + 24 && dy <= tolY + 16) {
        this.boss.takeDamage(atk.damage, Phaser.Utils.Array.GetRandom(window.GAME_CONFIG.HIT_WORDS));
        this.onHitLanded(this.boss.x, this.boss.y - 80, atk.slapLevel, atk.kind === "kick");
        landedAny = true;
      }
    }

    // 4. Check Minions in slap/kick range
    for (const m of this.minions) {
      if (!m.alive || m.state === "goat" || m.state === "grabbed") continue;
      const dx = (m.x - player.x) * player.facing;
      const dy = Math.abs(m.y - player.y);
      if (dx >= -20 && dx <= atk.rangeX && dy <= tolY) {
        m.takeDamage(atk.damage, player.x, false, atk.slapLevel);
        this.onHitLanded(m.x, m.y - 80, atk.slapLevel, atk.kind === "kick");
        landedAny = true;
      }
    }

    if (landedAny) {
      this.triggerHitStop(atk.slapLevel === 3 ? 75 : window.GAME_CONFIG.PLAYER.HIT_STOP_MS);
    }
  }

  onHitLanded(x, y, slapLevel, isKick = false) {
    const pan = this.getPan(x);
    this.slapsLanded++;
    this.combo++;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this.comboDecayTimer = 2700;

    if (isKick) window.SFX.playKick(pan);
    else window.SFX.playSlap(slapLevel, pan, this.combo);

    this.player.addFastidio(window.GAME_CONFIG.FASTIDIO.GAIN_ON_HIT_LANDED);
    const pts = window.GAME_CONFIG.SCORE.SLAP_HIT * Math.min(4, Math.max(1, Math.floor(this.combo / 2)));
    this.addScore(pts);

    // Pop combo text scale & tier callouts
    this.tweens.killTweensOf(this.comboText);
    this.comboText.setScale(1.32);
    this.tweens.add({ targets: this.comboText, scale: 1.0, duration: 150, ease: "Back.easeOut" });
    if (this.combo === 5) this.spawnComicPopup(this.player.x, this.player.y - 148, "OTTIMO! 5x!", "#55ff99", 24);
    else if (this.combo === 10) this.spawnComicPopup(this.player.x, this.player.y - 148, "MITICO! 10x!", "#7ce8ff", 26);
    else if (this.combo === 15) this.spawnComicPopup(this.player.x, this.player.y - 148, "BUD SPENCER!! 15x!", "#ffe44d", 28);

    this.spawnHitSparks(x, y, slapLevel);
    const word = slapLevel === 3 ? "MEGA SBERLA!!" : Phaser.Utils.Array.GetRandom(window.GAME_CONFIG.HIT_WORDS);
    this.spawnComicPopup(x + Phaser.Math.Between(-14, 14), y, word, slapLevel === 3 ? "#ffe44d" : "#ffffff", slapLevel === 3 ? 28 : 21);
    // Cycle 28: Floating score number!
    this.spawnComicPopup(x + Phaser.Math.Between(-18, 18), y - 28, `+${pts}`, "#9ef0b8", 15);

    this.cameras.main.shake(slapLevel === 3 ? 135 : 65, slapLevel === 3 ? 0.0095 : 0.004);
    this.rumbleGamepad(slapLevel === 3 ? 120 : 55, slapLevel === 3 ? 0.65 : 0.25, 0.2);

    // Cycle 29: Micro-zoom pulse on Mega Slap 3!
    if (slapLevel === 3) {
      this.cameras.main.zoomTo(1.032, 65, "Quad.easeOut", true);
      this.time.delayedCall(75, () => {
        if (this.cameras && this.cameras.main) this.cameras.main.zoomTo(1.0, 120, "Quad.easeOut", true);
      });
    }
  }

  // Crisp comic open-palm motion slash arc
  spawnSlapArc(x, y, facing, slapLevel) {
    const g = this.add.graphics().setDepth(1750);
    const col = slapLevel === 3 ? 0xffe44d : 0xffffff;
    const rad = slapLevel === 3 ? 48 : 34;
    g.lineStyle(slapLevel === 3 ? 9 : 6, col, 0.92);
    const a0 = facing > 0 ? -1.1 : Math.PI - 1.1;
    const a1 = facing > 0 ? 1.0 : Math.PI + 1.0;
    g.beginPath();
    g.arc(x, y, rad, a0, a1, false);
    g.strokePath();
    this.tweens.add({
      targets: g,
      alpha: 0,
      scaleX: 1.25,
      scaleY: 1.15,
      duration: 140,
      ease: "Quad.easeOut",
      onComplete: () => g.destroy()
    });
  }

  // Cycle 21: Multi-layered cartoon starburst impact sparks (NO blood!)
  spawnHitSparks(x, y, slapLevel) {
    const burst = this.add.star(x, y, 8, slapLevel === 3 ? 14 : 9, slapLevel === 3 ? 34 : 22, slapLevel === 3 ? 0xff5252 : 0xffe44d, 0.92)
      .setDepth(1895);
    this.tweens.add({
      targets: burst,
      scale: 1.45,
      alpha: 0,
      angle: 45,
      duration: 170,
      ease: "Cubic.easeOut",
      onComplete: () => burst.destroy()
    });

    const count = slapLevel === 3 ? 8 : 5;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = (slapLevel === 3 ? 62 : 40) + Math.random() * 24;
      const spark = this.add.star(x, y, 4, 4, slapLevel === 3 ? 12 : 8, i % 2 === 0 ? 0xffe44d : 0xffffff)
        .setDepth(1900);
      this.tweens.add({
        targets: spark,
        x: x + Math.cos(ang) * spd,
        y: y + Math.sin(ang) * spd,
        angle: 160,
        alpha: 0,
        scale: 0.2,
        duration: 240,
        ease: "Cubic.easeOut",
        onComplete: () => spark.destroy()
      });
    }
  }

  spawnDustPuff(x, y, scale = 0.7) {
    const puff = this.add.circle(x, y, 14 * scale, 0xf2e4c9, 0.72).setDepth(y - 1);
    this.tweens.add({
      targets: puff,
      scale: 1.8,
      y: y - 10,
      alpha: 0,
      duration: 260,
      ease: "Quad.easeOut",
      onComplete: () => puff.destroy()
    });
  }

  // Cycle 24: Torn paper scraps when parrying a Gazebista flyer!
  spawnPaperScraps(x, y) {
    for (let i = 0; i < 6; i++) {
      const scrap = this.add.rectangle(x, y, 10, 6, i % 2 === 0 ? 0xffffff : 0x55ff99, 0.95)
        .setStrokeStyle(1, 0x161b2e).setDepth(1850);
      this.tweens.add({
        targets: scrap,
        x: x + Phaser.Math.Between(-55, 55),
        y: y + Phaser.Math.Between(-45, 25),
        angle: Phaser.Math.Between(-240, 240),
        alpha: 0,
        duration: 420,
        ease: "Quad.easeOut",
        onComplete: () => scrap.destroy()
      });
    }
  }

  parryProjectile(p, player) {
    const pan = this.getPan(p.x);
    this.parriesLanded++;
    window.SFX.playParry(p.kind === "doll_120k" || p.kind === "bag_plus", pan);
    window.SFX.playSlap(2, pan, this.combo);
    this.combo++;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this.comboDecayTimer = 2600;
    this.rumbleGamepad(70, 0.4, 0.3);

    if (p.kind === "doll_120k") {
      p.kind = "doll_18k";
      p.owner = "player";
      p.sprite.setTexture("doll_18k");
      p.sprite.setScale(0.85);
      const dx = this.boss.x - p.x;
      const dy = (this.boss.y - 60) - (p.y + p.z);
      const dist = Math.max(1, Math.hypot(dx, dy));
      p.vx = (dx / dist) * 560;
      p.vy = (dy / dist) * 560;
      this.addScore(window.GAME_CONFIG.SCORE.DOLL_REFLECT);
      this.spawnComicPopup(p.x, p.y - 75, "18.900!! RITORNA AL MITTENTE!", "#ffe44d", 20);
      return;
    }

    if (p.kind === "bag_plus") {
      this.spawnConfettiBurst(p.x, p.y + p.z);
      this.destroyProjectile(p);
      this.addScore(window.GAME_CONFIG.SCORE.PLUS_BAG_HIT);
      this.boss.triggerPlusBagStun();
      return;
    }

    if (p.kind === "bag_euro") {
      this.spawnConfettiBurst(p.x, p.y + p.z);
      this.destroyProjectile(p);
      this.addScore(window.GAME_CONFIG.SCORE.PARRY_PROJECTILE);
      this.spawnComicPopup(p.x, p.y - 60, "CORIANDOLI!", "#7ce8ff", 20);
      return;
    }

    if (p.kind === "flyer") this.spawnPaperScraps(p.x, p.y + p.z);
    p.owner = "player";
    p.vx = player.facing * 490;
    this.addScore(window.GAME_CONFIG.SCORE.PARRY_PROJECTILE);
    this.spawnComicPopup(p.x, p.y - 65, "PARATA! SMACK!", "#55ff99", 20);
  }

  checkThrownMinionCollision(thrown) {
    const tolY = window.GAME_CONFIG.LANE.DEPTH_HIT_TOLERANCE;
    for (const m of this.minions) {
      if (m === thrown || !m.alive || m.state === "goat") continue;
      if (Math.abs(m.x - thrown.x) < 52 && Math.abs(m.y - thrown.y) < tolY) {
        m.takeDamage(window.GAME_CONFIG.PLAYER.THROW_SPLASH_DMG, thrown.x);
        window.SFX.playBoing();
        this.spawnComicPopup(m.x, m.y - 90, "STRIKE! BOING!", "#ffe44d", 22);
      }
    }
  }

  // Cycle 27: Radial comic speed lines during "YOU FUCKING GOAT!" SHOUT!
  executeShoutSpecial(player) {
    window.SFX.playShoutSpecial();
    this.cameras.main.shake(460, 0.018);
    this.cameras.main.flash(260, 255, 236, 120);
    this.rumbleGamepad(280, 0.9, 0.6);
    this.slowMoTimer = window.GAME_CONFIG.FASTIDIO.SHOUT_SLOWMO_MS;

    this.showBigComicBanner("YOU FUCKING GOAT!", 1150);

    // Comic radial speed lines around screen edges
    const W = window.GAME_CONFIG.WIDTH;
    const H = window.GAME_CONFIG.HEIGHT;
    const g = this.add.graphics().setScrollFactor(0).setDepth(2550);
    g.lineStyle(4, 0xffe44d, 0.85);
    for (let i = 0; i < 20; i++) {
      const ang = (Math.PI * 2 * i) / 20;
      g.beginPath();
      g.moveTo(W / 2 + Math.cos(ang) * 260, H / 2 + Math.sin(ang) * 160);
      g.lineTo(W / 2 + Math.cos(ang) * 560, H / 2 + Math.sin(ang) * 340);
      g.strokePath();
    }
    this.tweens.add({ targets: g, alpha: 0, duration: 520, onComplete: () => g.destroy() });

    const ring = this.add.circle(player.x, player.y - 60, 30, 0xffe44d, 0.25)
      .setStrokeStyle(8, 0xffe44d, 1).setDepth(1900);
    this.tweens.add({
      targets: ring,
      scale: 16,
      alpha: 0,
      duration: 580,
      ease: "Cubic.easeOut",
      onComplete: () => ring.destroy()
    });

    this.projectiles.forEach((p) => {
      if (p.active && p.owner !== "player") {
        this.spawnConfettiBurst(p.x, p.y + p.z);
        this.destroyProjectile(p);
      }
    });

    const stunMs = window.GAME_CONFIG.FASTIDIO.SHOUT_STUN_MS;
    const dmg = window.GAME_CONFIG.FASTIDIO.SHOUT_DMG;
    this.minions.forEach((m) => {
      if (m.alive && m.state !== "goat") {
        m.stun(stunMs);
        m.takeDamage(dmg, player.x);
      }
    });

    if (this.bossTriggered && !this.boss.defeated) {
      this.boss.takeDamage(20, "URLO SONICO!");
      if (this.boss.state === "climbing") {
        this.boss.triggerCableKnockdown();
      }
    }
  }

  spawnProjectile(spec) {
    const spr = this.add.image(spec.x, spec.y + (spec.z || -45), spec.texture)
      .setScale(spec.scale || 0.78)
      .setDepth(spec.y + 5);
    let aura = null;
    if (spec.kind === "bag_plus") {
      aura = this.add.circle(spec.x, spec.y + (spec.z || -45), 34, 0xffe44d, 0.25)
        .setStrokeStyle(3, 0x55ff99, 0.95)
        .setDepth(spec.y + 4);
      this.tweens.add({ targets: aura, scale: 1.28, alpha: 0.1, duration: 380, yoyo: true, repeat: -1 });
    }
    this.projectiles.push({
      active: true,
      kind: spec.kind,
      owner: spec.owner,
      parriable: !!spec.parriable,
      x: spec.x,
      y: spec.y,
      z: spec.z || -45,
      vx: spec.vx,
      vy: spec.vy || 0,
      damage: spec.damage || 12,
      sprite: spr,
      aura,
      trailTimer: 0,
      lifeMs: 4200
    });
  }

  destroyProjectile(p) {
    p.active = false;
    if (p.sprite) p.sprite.destroy();
    if (p.aura) p.aura.destroy();
  }

  // Cycle 23: Confetti burst + flying colorful cartoon confetti ribbons!
  spawnConfettiBurst(x, y) {
    window.SFX.playConfettiPop();
    const fx = this.add.image(x, y, "fx_confetti").setScale(0.6).setDepth(1600);
    this.tweens.add({
      targets: fx,
      scale: 1.45,
      alpha: 0,
      angle: 35,
      duration: 460,
      ease: "Quad.easeOut",
      onComplete: () => fx.destroy()
    });
    const colors = [0xffe44d, 0x55ff99, 0x7ce8ff, 0xff6b81, 0xff9f43];
    for (let i = 0; i < 8; i++) {
      const rib = this.add.rectangle(x, y, 8, 4, colors[i % colors.length], 0.95).setDepth(1605);
      this.tweens.add({
        targets: rib,
        x: x + Phaser.Math.Between(-70, 70),
        y: y + Phaser.Math.Between(-60, 45),
        angle: Phaser.Math.Between(-360, 360),
        alpha: 0,
        duration: 540,
        ease: "Quad.easeOut",
        onComplete: () => rib.destroy()
      });
    }
  }

  // ==========================================================================
  // SLAPSTICK FINALE (NO BLOOD) — Cycle 50: Bouncing Megaphone & "120.000" Goat Tag!
  // ==========================================================================
  runBossFinale(boss) {
    this.inFinale = true;
    window.SFX.stopBGM();
    this.addScore(window.GAME_CONFIG.SCORE.BOSS_DEFEAT);

    this.projectiles.forEach((p) => this.destroyProjectile(p));
    this.minions.forEach((m) => { if (m.alive) m.transformIntoGoat(); });

    this.player.state = "victory";
    this.player.setPose("hero_victory");

    this.cameras.main.shake(380, 0.012);
    window.SFX.playBoing();
    boss.bridge.setTexture("bridge_collapsed").setAngle(0).setScale(1.0, 0.92);
    boss.x = boss.stageX;
    boss.y = boss.stageY + 6;
    boss.z = 0;
    boss.setPose("boss_defeat");
    boss.syncVisuals();

    boss.billboard.setVisible(false);
    if (boss.billboardMask) boss.billboardMask.setVisible(false);
    boss.billboardText.setVisible(false);

    // Cycle 50: Cartoon bent megaphone bounces away!
    const megaProp = this.add.text(boss.x + 25, boss.y - 70, "📣", { fontSize: "28px" }).setDepth(2050);
    this.tweens.add({
      targets: megaProp,
      x: boss.x - 95,
      y: boss.y + 45,
      angle: -260,
      duration: 680,
      ease: "Bounce.easeOut",
      onComplete: () => this.tweens.add({ targets: megaProp, alpha: 0, delay: 900, duration: 300, onComplete: () => megaProp.destroy() })
    });

    const W = window.GAME_CONFIG.WIDTH;
    const H = window.GAME_CONFIG.HEIGHT;

    const neckCaption = this.add.text(boss.x, boss.y - 148, 'CARTELLO AL COLLO: "120.000 (unità lavorative annue)"', {
      fontFamily: "Arial Black, sans-serif",
      fontSize: "14px",
      color: "#ffe44d",
      backgroundColor: "#14192d",
      padding: { x: 8, y: 4 }
    }).setOrigin(0.5).setDepth(2100);

    this.time.delayedCall(900, () => {
      this.showSpeechBubble(boss, "...ci siamo.", 1650);
      window.SFX.playMumble();
    });

    // POOF!! Salvini ALSO transforms into a giant Cartoon Goat with a "120.000" tag and gallops off!
    this.time.delayedCall(2600, () => {
      neckCaption.destroy();
      this.goatsConverted++;
      boss.setPose("goat_poof");
      boss.sprite.setScale(1.18);
      window.SFX.playGoatBleat(0.3);
      this.spawnComicPopup(boss.x, boss.y - 120, "POOF! BEEEEEEEH!!", "#ffffff", 30);

      const goatTag = this.add.text(boss.x, boss.y - 86, "120.000", {
        fontFamily: "Impact, Arial Black, sans-serif",
        fontSize: "16px",
        color: "#ffe44d",
        backgroundColor: "#14192d",
        padding: { x: 4, y: 2 }
      }).setOrigin(0.5).setDepth(2100);

      this.time.delayedCall(260, () => {
        boss.setPose("goat_bleat");
        boss.sprite.setScale(1.08);
        window.SFX.playGoatBleat(0.4);
      });

      this.time.delayedCall(620, () => {
        let runFrame = 0;
        const runAnim = this.time.addEvent({
          delay: 110,
          repeat: 16,
          callback: () => {
            runFrame++;
            if (boss.sprite && boss.sprite.active) {
              boss.setPose(runFrame % 2 === 0 ? "goat_run1" : "goat_run2");
            }
          }
        });
        this.tweens.add({
          targets: boss,
          x: this.worldWidth + 160,
          y: boss.stageY + 95,
          duration: 1550,
          ease: "Quad.easeIn",
          onUpdate: () => {
            boss.z = -Math.abs(Math.sin(this.time.now * 0.02)) * 28;
            boss.syncVisuals();
            goatTag.setPosition(boss.x, boss.y + boss.z - 86);
          },
          onComplete: () => {
            runAnim.remove(false);
            goatTag.destroy();
            const blackout = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 1)
              .setScrollFactor(0).setDepth(4000);
            window.SFX.playGoatBleat(0);
            this.add.text(W / 2, H / 2, "BEEEEEEEH!!", {
              fontFamily: "Impact, Arial Black, sans-serif",
              fontSize: "52px",
              color: "#ffffff"
            }).setOrigin(0.5).setScrollFactor(0).setDepth(4001);

            this.time.delayedCall(1100, () => {
              blackout.destroy();
              this.scene.start("VictoryScene", {
                score: this.score,
                maxCombo: this.maxCombo,
                goats: this.goatsConverted,
                lives: this.player.lives,
                slaps: this.slapsLanded,
                parries: this.parriesLanded,
                elapsedSec: Math.round((this.time.now - this.runStartTime) / 1000)
              });
            });
          }
        });
      });
    });
  }

  triggerGameOver() {
    window.SFX.stopBGM();
    this.scene.start("GameOverScene", {
      score: this.score,
      maxCombo: this.maxCombo,
      goats: this.goatsConverted
    });
  }

  // ==========================================================================
  // COMIC POPUPS (with Cycle 81 cap guard), SPEECH BUBBLES & HIT-STOP
  // ==========================================================================
  triggerHitStop(ms) {
    this.hitStopTimer = Math.max(this.hitStopTimer, ms);
  }

  addScore(pts) {
    this.score += pts;
  }

  resetCombo() {
    this.combo = 0;
  }

  spawnComicPopup(x, y, text, color = "#ffe44d", size = 22) {
    if (this.activePopups >= 14) return;
    this.activePopups++;
    const t = this.add.text(x, y, text, {
      fontFamily: "Impact, Arial Black, sans-serif",
      fontSize: `${size}px`,
      color,
      stroke: "#101524",
      strokeThickness: 6
    }).setOrigin(0.5).setDepth(2100);

    this.tweens.add({
      targets: t,
      y: y - 46,
      alpha: 0,
      scale: 1.15,
      duration: 780,
      ease: "Cubic.easeOut",
      onComplete: () => {
        this.activePopups = Math.max(0, this.activePopups - 1);
        t.destroy();
      }
    });
  }

  showBigComicBanner(text, durMs) {
    const W = window.GAME_CONFIG.WIDTH;
    const H = window.GAME_CONFIG.HEIGHT;
    const banner = this.add.text(W / 2, H / 2 - 20, text, {
      fontFamily: "Impact, Arial Black, sans-serif",
      fontSize: "74px",
      color: "#ffe44d",
      stroke: "#c02020",
      strokeThickness: 12
    }).setOrigin(0.5).setScrollFactor(0).setDepth(2600).setScale(0.2);

    this.tweens.add({
      targets: banner,
      scale: 1.06,
      duration: 180,
      ease: "Back.easeOut",
      onComplete: () => {
        this.time.delayedCall(durMs - 280, () => {
          this.tweens.add({
            targets: banner,
            alpha: 0,
            scale: 1.35,
            duration: 240,
            onComplete: () => banner.destroy()
          });
        });
      }
    });
  }

  showSpeechBubble(entity, text, durationMs = 2000) {
    if (entity !== this.boss && this.activeBubbles.length >= 2) {
      const oldest = this.activeBubbles.shift();
      if (oldest && oldest.cont) oldest.cont.destroy();
    }
    const yOffset = 148 + (this.activeBubbles.length % 2) * 34;

    const txt = this.add.text(0, 0, text, {
      fontFamily: "Arial Black, Trebuchet MS, sans-serif",
      fontSize: "13px",
      color: "#141826",
      align: "center",
      wordWrap: { width: 210 }
    }).setOrigin(0.5);

    const bw = Math.max(96, txt.width + 20);
    const bh = txt.height + 14;
    const bg = this.add.rectangle(0, 0, bw, bh, 0xffffff, 0.96).setStrokeStyle(3, 0x161b2e);
    const cont = this.add.container(entity.x, entity.y - yOffset, [bg, txt]).setDepth(1950 + this.activeBubbles.length);

    const rec = { cont, entity, ttl: durationMs, yOffset };
    this.activeBubbles.push(rec);
  }

  // ==========================================================================
  // INPUT POLLING (Keyboard + Gamepad + Android Multi-Touch)
  // ==========================================================================
  readInput() {
    const k = this.keys;
    let moveX = 0;
    let moveY = 0;
    if (k.left.isDown || k.a.isDown) moveX -= 1;
    if (k.right.isDown || k.d.isDown) moveX += 1;
    if (k.up.isDown || k.w.isDown) moveY -= 1;
    if (k.down.isDown || k.s.isDown) moveY += 1;

    let slapJust  = Phaser.Input.Keyboard.JustDown(k.slap) || this.keyBuf.slap;
    let kickJust  = Phaser.Input.Keyboard.JustDown(k.kick) || this.keyBuf.kick;
    let grabJust  = Phaser.Input.Keyboard.JustDown(k.grab) || this.keyBuf.grab;
    let jumpJust  = Phaser.Input.Keyboard.JustDown(k.jump) || this.keyBuf.jump;
    let shoutJust = Phaser.Input.Keyboard.JustDown(k.shout) || this.keyBuf.shout;
    this.keyBuf.slap = this.keyBuf.kick = this.keyBuf.grab = this.keyBuf.jump = this.keyBuf.shout = false;

    // Android / Touchscreen Virtual Arcade Controls!
    const ti = window.TOUCH_INPUT;
    if (ti && ti.enabled) {
      if (Math.abs(ti.moveX) > 0.18) moveX = Math.sign(ti.moveX);
      if (Math.abs(ti.moveY) > 0.18) moveY = Math.sign(ti.moveY);
      if (ti.slapJust)  { slapJust = true;  ti.slapJust = false; }
      if (ti.kickJust)  { kickJust = true;  ti.kickJust = false; }
      if (ti.grabJust)  { grabJust = true;  ti.grabJust = false; }
      if (ti.jumpJust)  { jumpJust = true;  ti.jumpJust = false; }
      if (ti.shoutJust) { shoutJust = true; ti.shoutJust = false; }
      if (ti.pauseJust) { ti.pauseJust = false; if (!this.inCutscene && !this.inFinale) this.togglePause(); }
      if (ti.muteJust)  { ti.muteJust = false;  this.toggleMuteUI(); }
    }

    // Optional Gamepad support
    const pad = this.input.gamepad && this.input.gamepad.total > 0 ? this.input.gamepad.getPad(0) : null;
    if (pad) {
      if (Math.abs(pad.leftStick.x) > 0.25) moveX = Math.sign(pad.leftStick.x);
      if (Math.abs(pad.leftStick.y) > 0.25) moveY = Math.sign(pad.leftStick.y);
      if (pad.left) moveX = -1;
      if (pad.right) moveX = 1;
      if (pad.up) moveY = -1;
      if (pad.down) moveY = 1;

      const cur = {
        slap:  !!(pad.X || pad.buttons[2]?.pressed),
        kick:  !!(pad.B || pad.buttons[1]?.pressed),
        grab:  !!(pad.Y || pad.buttons[3]?.pressed),
        jump:  !!(pad.A || pad.buttons[0]?.pressed),
        shout: !!(pad.L1 || pad.buttons[4]?.pressed || pad.buttons[6]?.pressed),
        start: !!(pad.buttons[9]?.pressed)
      };
      if (cur.slap && !this.prevPad.slap) slapJust = true;
      if (cur.kick && !this.prevPad.kick) kickJust = true;
      if (cur.grab && !this.prevPad.grab) grabJust = true;
      if (cur.jump && !this.prevPad.jump) jumpJust = true;
      if (cur.shout && !this.prevPad.shout) shoutJust = true;
      if (cur.start && !this.prevPad.start && !this.inCutscene) this.togglePause();
      this.prevPad = cur;
    }

    return { moveX, moveY, slapJust, kickJust, grabJust, jumpJust, shoutJust };
  }

  // ==========================================================================
  // MAIN 60 FPS UPDATE LOOP
  // ==========================================================================
  update(time, delta) {
    const rawDt = Math.min(0.05, delta / 1000);

    // Handle touch pause/mute even while paused!
    if (this.paused) {
      const ti = window.TOUCH_INPUT;
      if (ti && ti.pauseJust) { ti.pauseJust = false; this.togglePause(); }
      if (ti && ti.muteJust)  { ti.muteJust = false;  this.toggleMuteUI(); }
      return;
    }

    // Drift 2-layer parallax sky clouds
    if (this.clouds) {
      this.clouds.forEach((c) => {
        c.obj.x -= c.speed * rawDt;
        if (c.obj.x < -140) c.obj.x = window.GAME_CONFIG.WIDTH + 140;
      });
    }

    // Cycle 51: Rising grill smoke from Pontida sausage stalls in meadow!
    this.grillSmokeTimer += delta;
    if (this.grillSmokeTimer >= 520 && this.cameras.main.scrollX < 1500) {
      this.grillSmokeTimer = 0;
      const stallX = this.cameras.main.scrollX < 700 ? 480 : 1280;
      const puff = this.add.circle(stallX + Phaser.Math.Between(-24, 24), 290, Phaser.Math.Between(7, 12), 0xffffff, 0.34).setDepth(14);
      this.tweens.add({
        targets: puff,
        y: 220,
        x: puff.x + Phaser.Math.Between(-14, 18),
        scale: 2.1,
        alpha: 0,
        duration: 1450,
        ease: "Sine.easeOut",
        onComplete: () => puff.destroy()
      });
    }

    // Update speech bubbles
    for (let i = this.activeBubbles.length - 1; i >= 0; i--) {
      const b = this.activeBubbles[i];
      b.ttl -= delta;
      if (b.entity && b.entity.sprite && b.entity.sprite.active) {
        const clampedX = Phaser.Math.Clamp(b.entity.x, this.cameras.main.scrollX + 115, this.cameras.main.scrollX + 845);
        b.cont.setPosition(clampedX, Math.max(115, b.entity.y - (b.yOffset || 148)));
      }
      if (b.ttl <= 0) {
        b.cont.destroy();
        this.activeBubbles.splice(i, 1);
      }
    }

    if (this.inCutscene) {
      this.boss.animateIntroProps(rawDt);
      this.updateHUD();
      return;
    }

    if (this.inFinale) {
      this.minions.forEach((m) => { if (!m.destroyed) m.update(rawDt, this.player, this.camLockLeft, this.camLockRight); });
      this.updateHUD();
      return;
    }

    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= delta;
      return;
    }

    let timeScale = 1.0;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer -= delta;
      timeScale = 0.36;
    }
    const dt = rawDt * timeScale;

    if (this.comboDecayTimer > 0) {
      this.comboDecayTimer -= delta;
      if (this.comboDecayTimer <= 0) this.combo = 0;
    }

    const input = this.readInput();
    const windDrift = this.bossTriggered ? this.boss.getWindDrift() : 0;

    // Wind streaks & flying green meadow leaves in Phase 3
    const windOn = Math.abs(windDrift) > 1;
    this.windStreaks.forEach((line) => {
      line.setVisible(windOn);
      if (windOn) {
        line.x += Math.sign(windDrift) * 680 * dt;
        if (line.x < -80) line.x = window.GAME_CONFIG.WIDTH + 80;
        if (line.x > window.GAME_CONFIG.WIDTH + 80) line.x = -80;
      }
    });
    this.windLeaves.forEach((l) => {
      l.obj.setVisible(windOn);
      if (windOn) {
        l.obj.x += Math.sign(windDrift) * 440 * dt;
        l.obj.y += Math.sin(time * 0.008 + l.phase) * 70 * dt;
        l.obj.angle += 240 * dt;
        if (l.obj.x < -40) l.obj.x = window.GAME_CONFIG.WIDTH + 40;
        if (l.obj.x > window.GAME_CONFIG.WIDTH + 40) l.obj.x = -40;
      }
    });

    // 1. Update Player
    this.player.update(dt, input, this.camLockLeft, this.camLockRight, windDrift);

    // 2. Smooth side-scrolling camera when unlocked
    if (!this.waveActive && !this.bossTriggered) {
      const targetScroll = Phaser.Math.Clamp(this.player.x - 320, 0, this.worldWidth - window.GAME_CONFIG.WIDTH);
      this.cameras.main.scrollX = Phaser.Math.Linear(this.cameras.main.scrollX, targetScroll, 0.12);

      const nextWaveIdx = this.currentWaveIdx + 1;
      if (nextWaveIdx < this.levelData.waves.length) {
        const nextWave = this.levelData.waves[nextWaveIdx];
        if (this.cameras.main.scrollX >= nextWave.triggerX - 40) {
          this.cameras.main.scrollX = nextWave.lockLeft;
          this.startWave(nextWaveIdx);
        }
      } else if (this.allWavesCleared && this.cameras.main.scrollX >= this.levelData.bossArena.triggerX - 60) {
        this.bossTriggered = true;
        this.camLockLeft = this.levelData.bossArena.lockLeft;
        this.camLockRight = this.levelData.bossArena.lockRight;
        this.cameras.main.scrollX = this.camLockLeft;
        this.goArrow.setVisible(false);
        window.SFX.startBGM("boss");
        this.boss.startFight();
      }
    }

    // 3. Update Minions
    for (let i = this.minions.length - 1; i >= 0; i--) {
      const m = this.minions[i];
      if (m.destroyed) {
        this.minions.splice(i, 1);
        continue;
      }
      m.update(dt, this.player, this.camLockLeft, this.camLockRight);
    }

    // Check if active wave is cleared!
    if (this.waveActive && this.waveSpawnsRemaining <= 0) {
      const anyAlive = this.minions.some((m) => m.alive);
      if (!anyAlive) {
        this.waveActive = false;
        const clearedWave = this.levelData.waves[this.currentWaveIdx];
        // Cycle 73: Smart low-HP Panino guarantee (<45% HP)!
        const lowHp = this.player.hp < this.player.maxHp * 0.45;
        if ((clearedWave && clearedWave.dropPaninoOnClear) || lowHp) {
          this.spawnPanino(this.camLockLeft + 520, 440);
        }
        this.camLockLeft = 0;
        this.camLockRight = this.worldWidth;
        this.goArrow.setVisible(true);
        // Cycle 55: Triumphant wave-clear chime!
        if (window.SFX.playWaveGoChime) window.SFX.playWaveGoChime();
        if (this.currentWaveIdx >= this.levelData.waves.length - 1) {
          this.allWavesCleared = true;
        }
      }
    }

    // 4. Update Boss
    if (this.bossTriggered) {
      this.boss.update(dt, this.player);
    }

    // 5. Update Projectiles, Trails & Mid-Air Clashes (Cycles 25, 26, 84)
    const tolY = window.GAME_CONFIG.LANE.DEPTH_HIT_TOLERANCE;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (!p.active) {
        this.projectiles.splice(i, 1);
        continue;
      }
      p.lifeMs -= dt * 1000;
      p.x += p.vx * dt;
      if (p.vy) p.y += p.vy * dt;
      p.sprite.setPosition(p.x, p.y + p.z);
      p.sprite.setDepth(p.y + 6);
      if (p.aura && p.aura.active) { p.aura.setPosition(p.x, p.y + p.z); p.aura.setDepth(p.y + 5); }
      p.sprite.angle += (p.vx > 0 ? 220 : -220) * dt;

      // Cycle 25 & 42: Sausage steam wisps & golden trail on reflected 18.900 dolls / + bags!
      p.trailTimer += dt * 1000;
      if (p.trailTimer >= 90) {
        p.trailTimer = 0;
        if (p.kind === "sausage") {
          const wisp = this.add.circle(p.x, p.y + p.z - 8, 5, 0xffffff, 0.5).setDepth(p.y + 4);
          this.tweens.add({ targets: wisp, y: wisp.y - 16, alpha: 0, duration: 240, onComplete: () => wisp.destroy() });
        } else if (p.kind === "doll_18k" || p.kind === "bag_plus") {
          const sp = this.add.star(p.x, p.y + p.z, 4, 2, 7, 0xffe44d, 0.9).setDepth(p.y + 4);
          this.tweens.add({ targets: sp, alpha: 0, scale: 0.2, duration: 240, onComplete: () => sp.destroy() });
        }
      }

      if (p.owner === "player") {
        // Cycle 84: Projectile-vs-projectile mid-air clash!
        let clashed = false;
        for (const other of this.projectiles) {
          if (other === p || !other.active || other.owner === "player") continue;
          if (Math.abs(p.x - other.x) < 34 && Math.abs(p.y - other.y) < tolY) {
            this.spawnHitSparks((p.x + other.x) / 2, p.y + p.z, 2);
            this.addScore(100);
            this.spawnComicPopup(p.x, p.y - 60, "SCONTRO! +100", "#7ce8ff", 19);
            window.SFX.playBoing();
            this.destroyProjectile(other);
            if (p.kind !== "doll_18k") { this.destroyProjectile(p); clashed = true; }
            break;
          }
        }
        if (clashed) continue;

        if (p.kind === "doll_18k" && this.bossTriggered && !this.boss.defeated) {
          if (Math.hypot(p.x - this.boss.x, (p.y + p.z) - (this.boss.y - 60)) < 68) {
            this.boss.takeDamage(window.GAME_CONFIG.BOSS.DOLL_DAMAGE_TO_BOSS, "18.900! SBAAM!");
            window.SFX.playSlap(3, this.getPan(this.boss.x), this.combo);
            this.destroyProjectile(p);
            continue;
          }
        }
        for (const m of this.minions) {
          if (!m.alive || m.state === "goat") continue;
          if (Math.abs(p.x - m.x) < 42 && Math.abs(p.y - m.y) < tolY) {
            m.takeDamage(24, p.x);
            window.SFX.playSlap(2, this.getPan(m.x), this.combo);
            this.destroyProjectile(p);
            break;
          }
        }
      } else {
        if (Math.abs(p.x - this.player.x) < 38 &&
            Math.abs(p.y - this.player.y) < tolY - 4 &&
            this.player.z > -48) {
          if (p.kind === "bag_euro" || p.kind === "bag_plus") {
            this.spawnConfettiBurst(p.x, p.y + p.z);
          }
          this.player.takeDamage(p.damage, p.x);
          this.destroyProjectile(p);
          continue;
        }
      }

      if (p.lifeMs <= 0 || p.x < this.camLockLeft - 120 || p.x > this.camLockRight + 120) {
        this.destroyProjectile(p);
      }
    }

    // 6. Update Pickups (Panino con Salamella heal + rising green sparkles!)
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.sparkTimer = (pk.sparkTimer || 0) + delta;
      if (pk.sparkTimer >= 280) {
        pk.sparkTimer = 0;
        const sp = this.add.star(pk.x + Phaser.Math.Between(-16, 16), pk.y - 8, 4, 2, 6, 0x55ff99, 0.9).setDepth(pk.y + 10);
        this.tweens.add({ targets: sp, y: sp.y - 24, alpha: 0, duration: 380, onComplete: () => sp.destroy() });
      }
      if (Math.abs(pk.x - this.player.x) < 48 && Math.abs(pk.y - this.player.y) < 38) {
        this.player.heal(pk.heal);
        pk.sprite.destroy();
        this.pickups.splice(i, 1);
      }
    }

    // 7. Refresh HUD
    this.updateHUD();
  }
}

window.Level1Scene = Level1Scene;
