// ============================================================================
// Boss Entity — Cycles 41-50 Upgraded Spectacle ("Il Capitano del Ponte")
// 3 Distinct Phases:
//   Phase 1 "120.000": Worker dolls shrink with wave labels & golden reflect trail!
//   Phase 2 "Si ripaga da solo": Coin bags, "+" bag sparkles, speaker rings!
//   Phase 3 "Sotto controllo": Urgent BGM, wind telegraph, flying leaves, sparking
//     cable weak point, bridge twang!
// Finale: Soft collapse, helmet over eyes, bent megaphone bounce, "120.000" goat!
// ============================================================================

class Boss {
  constructor(scene, stageX, stageY) {
    this.scene = scene;
    this.cfg = window.GAME_CONFIG.BOSS;

    this.stageX = stageX;
    this.stageY = stageY;

    this.x = stageX;
    this.y = stageY;
    this.z = 0;

    this.phase = 0; // 0, 1, 2
    this.phaseHp = this.cfg.PHASE_HP[0];
    this.phaseMaxHp = this.cfg.PHASE_HP[0];

    this.activeFight = false;
    this.defeated = false;

    this.state = "cutscene";
    this.actionTimer = 1400;
    this.stunTimer = 0;
    this.dollWaveCount = 0;
    this.bagThrowCount = 0;
    this.lineIdx = 0;
    this.hurtAnimTimer = 0;
    this.hurtHitCount = 0;
    this.hurtVz = 0;
    this.hurtAngle = 0;
    this.cableSparkTimer = 0;
    this.introDustTimer = 0;
    this.hurtYelps = [
      "OI OI!!",
      "NON IN FACCIA!!",
      "IL MIO PONTE!!",
      "ERA UN PROTOTIPO!!",
      "AMACA! AMACA!!",
      "COLLAUDO FALLITO!!"
    ];

    // Stage Props: Resetting Countdown Billboard + Growing/Swaying Suspension Bridge Model
    this.billboard = scene.add.image(stageX - 188, stageY - 10, "prop_billboard")
      .setOrigin(0.5, 1)
      .setScale(0.76)
      .setDepth(245);
    this.billboardMask = scene.add.rectangle(stageX - 188, stageY - 72, 114, 48, 0x2a2f3b)
      .setStrokeStyle(2, 0x161922)
      .setDepth(246);
    this.billboardText = scene.add.text(stageX - 188, stageY - 72, "00:03", {
      fontFamily: "Impact, Arial Black, sans-serif",
      fontSize: "23px",
      color: "#ffeb3b",
      stroke: "#111",
      strokeThickness: 4
    }).setOrigin(0.5).setDepth(247);
    this.countdownSec = 3;
    this.countdownAcc = 0;

    // Suspension bridge model on stage
    this.bridge = scene.add.image(stageX + 18, stageY + 6, "bridge_intact")
      .setOrigin(0.5, 1)
      .setScale(0.95, 0.70)
      .setDepth(250);

    // Highlighted central cable target indicator for Phase 3
    this.cableTarget = scene.add.circle(stageX + 18, 370, 26, 0xffe44d, 0.25)
      .setStrokeStyle(3, 0xffd000, 0.95)
      .setDepth(345)
      .setVisible(false);
    this.cableLabel = scene.add.text(stageX + 18, 336, "COLPISCI IL CAVO!", {
      fontFamily: "Impact, Arial Black, sans-serif",
      fontSize: "15px",
      color: "#ffe44d",
      stroke: "#101524",
      strokeThickness: 4
    }).setOrigin(0.5).setDepth(346).setVisible(false);

    // Shadow & Boss Sprite
    this.shadow = scene.add.ellipse(this.x, this.y + 4, 72, 20, 0x000000, 0.36).setDepth(258);
    this.sprite = scene.add.sprite(this.x, this.y, "boss_idle")
      .setOrigin(0.5, 0.96)
      .setScale(0.92)
      .setDepth(260);

    // Orbiting cartoon dizzy stars above Boss when stunned on floor
    this.dizzyStars = [];
    for (let i = 0; i < 3; i++) {
      this.dizzyStars.push(
        scene.add.text(this.x, this.y - 140, "★", {
          fontFamily: "Arial Black, sans-serif",
          fontSize: "20px",
          color: i === 1 ? "#fff275" : "#ffd000",
          stroke: "#161b2e",
          strokeThickness: 4
        }).setOrigin(0.5).setDepth(1500).setVisible(false)
      );
    }

    // Wind gust state (Phase 3) with telegraph warning (Cycle 44)
    this.windActive = false;
    this.windTelegraph = false;
    this.windDir = -1;
    this.windTimer = 0;
    this.windCooldown = 2100;
  }

  get currentPhaseLabel() {
    return this.cfg.PHASE_LABELS[this.phase] || "";
  }

  get isVulnerableToMelee() {
    return this.state === "stunned_floor";
  }

  setPose(key) {
    if (this.sprite && this.sprite.active && this.sprite.texture.key !== key) {
      this.sprite.setTexture(key);
    }
  }

  squash(sx, sy, dur = 150) {
    if (!this.sprite || !this.sprite.active) return;
    this.scene.tweens.killTweensOf(this.sprite);
    this.sprite.setScale(0.92 * sx, 0.92 * sy);
    this.scene.tweens.add({
      targets: this.sprite,
      scaleX: 0.92,
      scaleY: 0.92,
      duration: dur,
      ease: "Back.easeOut"
    });
  }

  // Cycle 43: Pulsing megaphone sound wave ring when Salvini speaks!
  emitSpeakerRing() {
    const ring = this.scene.add.circle(this.x - 24, this.y - 88, 12, 0xffe44d, 0.0)
      .setStrokeStyle(3, 0xffe44d, 0.85)
      .setDepth(1800);
    this.scene.tweens.add({
      targets: ring,
      scale: 4.5,
      alpha: 0,
      duration: 420,
      ease: "Cubic.easeOut",
      onComplete: () => ring.destroy()
    });
  }

  startFight() {
    this.activeFight = true;
    this.phase = 0;
    this.phaseHp = this.cfg.PHASE_HP[0];
    this.phaseMaxHp = this.cfg.PHASE_HP[0];
    this.state = "stage_idle";
    this.actionTimer = 950;
    this.bridge.setTexture("bridge_intact").setScale(0.96, 0.88);
    this.sayPhaseLine();
  }

  sayPhaseLine() {
    const lines = this.cfg.PHASE_LINES[this.phase];
    const line = lines[this.lineIdx % lines.length];
    this.lineIdx++;
    this.scene.showSpeechBubble(this, line, 2700);
    this.emitSpeakerRing();
    window.SFX.playMumble();
    if (this.scene.player) {
      this.scene.player.addFastidio(window.GAME_CONFIG.FASTIDIO.GAIN_ON_ENEMY_TAUNT);
    }
  }

  // Cycle 48: Bridge hydraulic shake + dust puffs during intro cutscene!
  animateIntroProps(dt) {
    this.updateBillboard(dt);
    const t = this.scene.time.now * 0.0016;
    const growStep = 0.55 + 0.45 * Math.abs(Math.sin(t));
    this.bridge.setScale(0.92, growStep);
    this.bridge.x = this.stageX + 18 + Math.sin(this.scene.time.now * 0.05) * 1.2;
    this.introDustTimer += dt * 1000;
    if (this.introDustTimer >= 650) {
      this.introDustTimer = 0;
      if (this.scene.spawnDustPuff) {
        this.scene.spawnDustPuff(this.stageX + Phaser.Math.Between(-35, 65), this.stageY + 4, 0.55);
      }
    }
  }

  // Cycle 47: Flip-card vertical squash animation on every countdown tick!
  updateBillboard(dt) {
    this.countdownAcc += dt;
    if (this.countdownAcc >= 0.9) {
      this.countdownAcc = 0;
      this.countdownSec--;
      if (this.countdownSec <= 0) {
        this.billboardText.setText("RESET!");
        this.billboardText.setColor("#ff5252");
        if (this.state === "cutscene") window.SFX.playCountdownReset();
        this.countdownSec = 4;
      } else {
        this.billboardText.setText(`00:0${this.countdownSec}`);
        this.billboardText.setColor("#ffeb3b");
      }
      this.billboardText.setScale(1, 0.15);
      this.scene.tweens.add({
        targets: this.billboardText,
        scaleY: 1,
        duration: 150,
        ease: "Back.easeOut"
      });
    }
  }

  // Player hits Boss (via reflected doll, direct Bud Spencer slap, or SHOUT special)
  takeDamage(amount, label = "SMACK!") {
    if (!this.activeFight || this.defeated) return;

    this.phaseHp = Math.max(0, this.phaseHp - amount);
    this.hurtHitCount++;
    this.hurtAnimTimer = 360;

    // Cycle 49: Shake Boss HUD portrait on hit!
    if (this.scene.triggerBossPortraitShake) this.scene.triggerBossPortraitShake();

    const useBonk = (label.indexOf("18.900") >= 0 || label.indexOf("CADUTA") >= 0 || this.hurtHitCount % 2 === 0);
    this.setPose(useBonk ? "boss_hurt_bonk" : "boss_hurt_slap");

    this.hurtVz = -260;
    this.z = Math.min(this.z, -4);
    this.hurtAngle = useBonk ? -24 : 24;

    this.squash(1.26, 0.78, 175);
    this.sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(65, () => {
      if (this.sprite && this.sprite.active) {
        this.sprite.clearTint();
        this.sprite.setTint(0xfff1a8);
        this.scene.time.delayedCall(75, () => {
          if (this.sprite && this.sprite.active) this.sprite.clearTint();
        });
      }
    });

    if (this.scene.spawnHitSparks) this.scene.spawnHitSparks(this.x - 10, this.y + this.z - 95, 3);
    for (let i = 0; i < 4; i++) {
      const drop = this.scene.add.circle(this.x, this.y + this.z - 105, 4.5, 0x80e2ff, 0.95)
        .setStrokeStyle(1.5, 0x161b2e)
        .setDepth(1950);
      const ang = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
      const dist = 42 + Math.random() * 34;
      this.scene.tweens.add({
        targets: drop,
        x: this.x + Math.cos(ang) * dist,
        y: this.y + this.z - 105 + Math.sin(ang) * dist + 28,
        alpha: 0,
        duration: 360,
        ease: "Quad.easeOut",
        onComplete: () => drop.destroy()
      });
    }

    if (this.hurtHitCount % 2 === 1 && this.phaseHp > 0) {
      const yelp = this.hurtYelps[this.hurtHitCount % this.hurtYelps.length];
      this.scene.showSpeechBubble(this, yelp, 950);
    }

    this.scene.spawnComicPopup(this.x, this.y - 125, `${label} -${amount}`, "#ffe44d", 24);
    this.scene.cameras.main.shake(140, 0.009);

    if (this.phaseHp <= 0) {
      this.advancePhase();
    }
  }

  triggerPlusBagStun() {
    if (this.phase !== 1 || this.defeated || this.state === "stunned_floor") return;
    this.dropToArenaFloor(this.cfg.PLUS_BAG_STUN_MS, "CONTABILITÀ CREATIVA!! AHI!");
  }

  // Cycle 45: Elastic bridge twang on central cable snap!
  triggerCableKnockdown() {
    if (this.phase !== 2 || this.defeated || this.state !== "climbing") return;
    const pan = this.scene.getPan ? this.scene.getPan(this.bridge.x) : 0;
    if (window.SFX.playBridgeTwang) window.SFX.playBridgeTwang(pan);
    else window.SFX.playBoing();
    this.scene.addScore(window.GAME_CONFIG.SCORE.CABLE_HIT);
    this.scene.spawnComicPopup(this.bridge.x, this.bridge.y - 90, "CAVO SGANCIO! BOING!", "#ffe44d", 24);
    this.takeDamage(22, "CADUTA!");
    if (!this.defeated) {
      this.dropToArenaFloor(this.cfg.CABLE_FALL_STUN_MS, "TUTTO SOTTO CONTROLLO... QUASI!");
    }
  }

  dropToArenaFloor(stunMs, shoutLine) {
    this.state = "falling";
    this.setPose("boss_fall");
    this.cableTarget.setVisible(false);
    this.cableLabel.setVisible(false);
    this.scene.showSpeechBubble(this, shoutLine, 2200);

    const floorX = this.stageX - 110;
    const floorY = 420;
    this.scene.tweens.add({
      targets: this,
      x: floorX,
      y: floorY,
      duration: 420,
      ease: "Bounce.easeOut",
      onUpdate: () => this.syncVisuals(),
      onComplete: () => {
        if (this.defeated) return;
        this.state = "stunned_floor";
        this.stunTimer = stunMs;
        this.setPose("boss_dizzy");
        this.scene.spawnComicPopup(this.x, this.y - 130, "SCHIAFFEGGIALO ORA!", "#55ff99", 22);
      }
    });
  }

  returnToStage() {
    this.state = "stage_idle";
    this.sprite.setAlpha(1);
    this.setPose("boss_taunt");
    this.scene.tweens.add({
      targets: this,
      x: this.stageX,
      y: this.stageY,
      duration: 380,
      ease: "Quad.easeOut",
      onUpdate: () => this.syncVisuals(),
      onComplete: () => {
        if (this.defeated) return;
        if (this.phase === 2) {
          this.beginPhase3Climb();
        } else {
          this.setPose("boss_idle");
          this.actionTimer = 900;
        }
      }
    });
  }

  // Cycle 41 & 44: Dramatic phase transition flash, banner & urgent Phase 3 BGM!
  advancePhase() {
    if (this.phase < 2) {
      this.phase++;
      this.phaseHp = this.cfg.PHASE_HP[this.phase];
      this.phaseMaxHp = this.cfg.PHASE_HP[this.phase];
      this.lineIdx = 0;
      this.bagThrowCount = 0;

      this.scene.cameras.main.flash(260, 255, 240, 140);
      this.scene.cameras.main.shake(260, 0.011);
      this.scene.spawnComicPopup(this.scene.cameras.main.scrollX + 480, 175, this.currentPhaseLabel, "#ffe44d", 32);
      window.SFX.playShoutSpecial();
      this.returnToStage();

      if (this.phase === 1) {
        this.bridge.setTexture("bridge_intact").setScale(1.0, 0.96);
        this.scene.spawnPanino(this.stageX - 240, 445);
      } else if (this.phase === 2) {
        this.bridge.setTexture("bridge_sway").setScale(1.02, 1.0);
        this.scene.spawnPanino(this.stageX - 280, 445);
        window.SFX.startBGM("boss_phase3");
      }
      this.sayPhaseLine();
    } else {
      this.defeated = true;
      this.activeFight = false;
      this.windActive = false;
      this.windTelegraph = false;
      this.cableTarget.setVisible(false);
      this.cableLabel.setVisible(false);
      this.state = "finale";
      this.scene.runBossFinale(this);
    }
  }

  beginPhase3Climb() {
    this.state = "climbing";
    this.setPose("boss_climb");
    this.x = this.bridge.x;
    this.y = this.stageY - 48;
    this.cableTarget.setVisible(true);
    this.cableLabel.setVisible(true);
    this.actionTimer = 1400;
    this.syncVisuals();
  }

  getWindDrift() {
    if (!this.activeFight || this.phase !== 2 || !this.windActive) return 0;
    return this.windDir * this.cfg.WIND_DRIFT_SPEED;
  }

  update(dt, player) {
    if (!this.activeFight || this.defeated) return;
    const dtMs = dt * 1000;
    this.updateBillboard(dt);

    // Phase 3 swaying bridge, wind telegraph, & sparking central cable!
    if (this.phase === 2) {
      const sway = Math.sin(this.scene.time.now * 0.0055);
      this.bridge.setAngle(sway * 5.5);

      if (this.windActive) {
        this.windTimer -= dtMs;
        if (this.windTimer <= 0) {
          this.windActive = false;
          this.windCooldown = 2100;
        }
      } else if (this.windTelegraph) {
        this.windTimer -= dtMs;
        if (this.windTimer <= 0) {
          this.windTelegraph = false;
          this.windActive = true;
          this.windTimer = 2200;
          window.SFX.playWindGust();
          this.scene.spawnComicPopup(
            this.scene.cameras.main.scrollX + 480,
            195,
            this.windDir < 0 ? "<<< RAFFICA DI VENTO! <<<" : ">>> RAFFICA DI VENTO! >>>",
            "#7ce8ff",
            22
          );
        }
      } else {
        this.windCooldown -= dtMs;
        if (this.windCooldown <= 0 && this.state === "climbing") {
          // Cycle 44: 550ms wind telegraph warning!
          this.windTelegraph = true;
          this.windDir = Math.random() < 0.72 ? -1 : 1;
          this.windTimer = 550;
          this.scene.spawnComicPopup(
            this.scene.cameras.main.scrollX + 480,
            175,
            "VENTO IN ARRIVO!",
            "#b3f4ff",
            18
          );
        }
      }

      if (this.state === "climbing") {
        this.x = this.bridge.x + sway * 16;
        this.y = this.stageY - 46 + Math.sin(this.scene.time.now * 0.009) * 6;
        this.cableTarget.setPosition(this.bridge.x + sway * 10, 368);
        this.cableLabel.setPosition(this.bridge.x + sway * 10, 334);
        this.cableTarget.setScale(1 + Math.sin(this.scene.time.now * 0.012) * 0.14);

        // Cycle 45: Sparking comic stars on the central cable weak point!
        this.cableSparkTimer += dtMs;
        if (this.cableSparkTimer >= 260) {
          this.cableSparkTimer = 0;
          const sp = this.scene.add.star(
            this.cableTarget.x + Phaser.Math.Between(-16, 16),
            this.cableTarget.y + Phaser.Math.Between(-12, 12),
            4, 3, 8, 0xffe44d
          ).setDepth(350);
          this.scene.tweens.add({
            targets: sp,
            y: sp.y - 22,
            alpha: 0,
            angle: 120,
            duration: 280,
            onComplete: () => sp.destroy()
          });
        }
      }
    } else {
      this.bridge.setAngle(0);
    }

    // Parabolic comedy hop & elastic recoil recovery when Boss is hit
    if (this.z < 0 || this.hurtVz !== 0) {
      this.hurtVz += 1180 * dt;
      this.z += this.hurtVz * dt;
      if (this.z >= 0) { this.z = 0; this.hurtVz = 0; }
    }
    this.hurtAngle *= Math.pow(0.012, dt);

    if (this.hurtAnimTimer > 0) {
      this.hurtAnimTimer -= dtMs;
      this.sprite.angle = this.hurtAngle + Math.sin(this.scene.time.now * 0.06) * 5;
      if (this.hurtAnimTimer <= 0 && !this.defeated) {
        this.hurtAngle = 0;
        if (this.state === "stunned_floor") this.setPose("boss_dizzy");
        else if (this.state === "climbing") this.setPose("boss_climb");
        else if (this.state === "stage_idle") this.setPose("boss_idle");
      }
    }

    if (this.state === "stunned_floor") {
      this.stunTimer -= dtMs;
      if (this.hurtAnimTimer <= 0) {
        this.sprite.angle = Math.sin(this.scene.time.now * 0.022) * 8;
      }
      // Cycle 46: Wake-up blink + wobble in final 650ms of floor stun!
      if (this.stunTimer < 650) {
        this.sprite.setAlpha(Math.floor(this.stunTimer / 75) % 2 === 0 ? 0.65 : 1);
      } else {
        this.sprite.setAlpha(1);
      }
      this.updateBossStars(true);
      if (this.stunTimer <= 0) {
        this.sprite.angle = 0;
        this.sprite.setAlpha(1);
        this.updateBossStars(false);
        this.returnToStage();
      }
      this.syncVisuals();
      return;
    }
    this.updateBossStars(false);

    if (this.hurtAnimTimer <= 0) {
      if (this.state === "stage_idle") {
        this.sprite.angle = Math.sin(this.scene.time.now * 0.005) * 3.5;
        this.z = Math.sin(this.scene.time.now * 0.007) * 2.5;
      } else if (this.state === "climbing") {
        this.sprite.angle = Math.sin(this.scene.time.now * 0.006) * 8;
      }
    }

    if (this.state === "falling" || this.state === "finale") {
      this.syncVisuals();
      return;
    }

    this.actionTimer -= dtMs;
    if (this.actionTimer <= 0) {
      if (this.phase === 0) {
        this.doPhase1DollWave(player);
        this.actionTimer = 2200;
      } else if (this.phase === 1) {
        this.doPhase2CoinBags(player);
        this.actionTimer = 2100;
      } else if (this.phase === 2) {
        if (this.state !== "climbing") {
          this.beginPhase3Climb();
        } else {
          this.doPhase3BridgeBarrage(player);
          this.actionTimer = 2300;
        }
      }
    }

    this.syncVisuals();
  }

  // PHASE 1: "120.000" — throws worker dolls that shrink across waves! (Cycle 42)
  doPhase1DollWave(player) {
    this.dollWaveCount++;
    this.setPose("boss_throw");
    window.SFX.playWhoosh();
    if (this.dollWaveCount % 2 === 1) this.sayPhaseLine();

    const baseScale = Math.max(0.68, 1.04 - (this.dollWaveCount - 1) * 0.07);
    const waveNums = ["120.000", "85.000", "52.000", "31.000", "18.900"];
    const tag = waveNums[Math.min(waveNums.length - 1, this.dollWaveCount - 1)];
    if (this.dollWaveCount > 1) {
      this.scene.spawnComicPopup(this.x - 40, this.y - 110, `STIMA: ${tag}!`, "#ffe44d", 17);
    }

    const count = Math.min(2, 1 + (this.dollWaveCount % 2));
    for (let i = 0; i < count; i++) {
      this.scene.time.delayedCall(i * 420, () => {
        if (!this.activeFight || this.phase !== 0 || this.defeated) return;
        const targetY = Phaser.Math.Clamp(player.y + (i === 0 ? 0 : (Math.random() < 0.5 ? -44 : 44)), 362, 496);
        this.scene.spawnProjectile({
          kind: "doll_120k",
          texture: "doll_120k",
          x: this.x - 45,
          y: targetY,
          z: -52,
          vx: -230,
          damage: 13,
          parriable: true,
          scale: baseScale,
          owner: "boss"
        });
      });
    }

    this.scene.time.delayedCall(380, () => {
      if (this.state === "stage_idle" && !this.defeated) this.setPose("boss_idle");
    });
  }

  // PHASE 2: "Si ripaga da solo"
  doPhase2CoinBags(player) {
    this.bagThrowCount++;
    this.setPose("boss_throw");
    window.SFX.playWhoosh();

    const isPlusBag = (this.bagThrowCount % 2 === 0);
    const targetY = Phaser.Math.Clamp(player.y + Phaser.Math.Between(-35, 35), 362, 496);

    this.scene.spawnProjectile({
      kind: isPlusBag ? "bag_plus" : "bag_euro",
      texture: isPlusBag ? "bag_plus" : "bag_euro",
      x: this.x - 42,
      y: targetY,
      z: -56,
      vx: isPlusBag ? -195 : -245,
      damage: 14,
      parriable: true,
      owner: "boss"
    });

    if (this.bagThrowCount % 3 === 1) {
      this.sayPhaseLine();
      const activeMinions = this.scene.minions.filter(m => m.alive).length;
      if (activeMinions < 2) {
        const mType = Math.random() < 0.55 ? "gazebista" : "paninaro";
        this.scene.spawnMinion(mType, "left");
      }
    }

    this.scene.time.delayedCall(360, () => {
      if (this.state === "stage_idle" && !this.defeated) this.setPose("boss_shout");
    });
  }

  // PHASE 3: "Sotto controllo"
  doPhase3BridgeBarrage(player) {
    this.sayPhaseLine();
    const targetY = Phaser.Math.Clamp(player.y, 365, 492);
    this.scene.spawnProjectile({
      kind: "bag_euro",
      texture: "bag_euro",
      x: this.x - 35,
      y: targetY,
      z: -62,
      vx: -250,
      damage: 13,
      parriable: true,
      owner: "boss"
    });
  }

  updateBossStars(visible) {
    const t = this.scene.time.now * 0.008;
    for (let i = 0; i < this.dizzyStars.length; i++) {
      this.dizzyStars[i].setVisible(visible);
      if (visible) {
        const ang = t + (i * Math.PI * 2) / 3;
        this.dizzyStars[i].setPosition(this.x + Math.cos(ang) * 34, this.y + this.z - 140 + Math.sin(ang) * 10);
      }
    }
  }

  syncVisuals() {
    if (!this.sprite || !this.sprite.active) return;
    const onFloor = (this.state === "stunned_floor" || this.state === "falling" || this.state === "finale");
    this.sprite.setPosition(this.x, this.y + this.z);
    this.sprite.setDepth(onFloor ? this.y : 262);
    this.shadow.setPosition(this.x, this.y + 4);
    this.shadow.setDepth(onFloor ? this.y - 2 : 258);
  }
}

window.Boss = Boss;
