// ============================================================================
// Player Entity — Cycle 3 Upgraded Fluid Animations & Bud Spencer Combat!
// Smooth idle breathing, snappy walk bounce/stride lean, slap anticipation +
// forward lunge + dynamic comic slash arc, dust puffs, and crisp 3-hit combo!
// ============================================================================

class Player {
  constructor(scene, x, y) {
    this.scene = scene;
    this.cfg = window.GAME_CONFIG.PLAYER;
    this.lane = window.GAME_CONFIG.LANE;

    this.x = x;
    this.y = y;
    this.z = 0;
    this.vz = 0;

    this.facing = 1;
    this.hp = this.cfg.MAX_HP;
    this.maxHp = this.cfg.MAX_HP;
    this.lives = this.cfg.LIVES;
    this.fastidio = 0;

    this.shadow = scene.add.ellipse(x, y + 4, 64, 18, 0x000000, 0.36);
    this.shadow.setDepth(y - 2);

    this.baseScale = 0.92;
    this.sprite = scene.add.sprite(x, y, "hero_idle");
    this.sprite.setOrigin(0.45, 0.96);
    this.sprite.setScale(this.baseScale);
    this.sprite.setDepth(y);

    this.state = "idle";
    this.stateTimer = 0;
    this.invulnTimer = 0;
    this.walkAnimTimer = 0;
    this.walkFrame = 0;
    this.stepDustTimer = 0;
    this.animClock = 0;

    // Cycles 11-20: Double-tap Dash, Dash-Slap, Collar-Slap, Coyote Jump & Anger Aura!
    this.dashTimer = 0;
    this.dashDir = 1;
    this.lastTapDir = 0;
    this.lastTapTime = 0;
    this.prevMoveX = 0;
    this.grabSlapsDone = 0;
    this.angerSparkTimer = 0;
    this.lowHpWarnTimer = 0;

    // Subtle procedural animation offsets (never shrinks character height!)
    this.visOffsetY = 0;
    this.visAngle = 0;
    this.breathScaleY = 1;

    this.comboStep = 0;
    this.comboWindow = 0;
    this.attackHasHit = false;
    this.currentAttack = null;

    this.grabbedTarget = null;
    this.grabTimer = 0;
  }

  get isAirborne() {
    return this.z < -1 || this.vz !== 0;
  }

  addFastidio(amount) {
    const max = window.GAME_CONFIG.FASTIDIO.MAX;
    this.fastidio = Math.min(max, this.fastidio + amount);
  }

  heal(amount) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
    this.scene.spawnComicPopup(this.x, this.y - 115, `+${amount} HP!`, "#4dff88", 22);
    window.SFX.playPickup();
  }

  setPose(texKey) {
    if (this.sprite.texture.key !== texKey) {
      this.sprite.setTexture(texKey);
    }
  }

  squash(sx, sy, dur = 75) {
    // Ultra-crisp subtle arcade impact recoil (max +/- 4% so hero NEVER visibly changes size!)
    const csx = 1 + (sx - 1) * 0.20;
    const csy = 1 + (sy - 1) * 0.20;
    this.scene.tweens.killTweensOf(this.sprite);
    this.sprite.setScale(this.baseScale * csx, this.baseScale * csy);
    this.scene.tweens.add({
      targets: this.sprite,
      scaleX: this.baseScale,
      scaleY: this.baseScale,
      duration: dur,
      ease: "Quad.easeOut"
    });
  }

  update(dt, input, boundsLeft, boundsRight, windDriftX = 0) {
    const dtMs = dt * 1000;
    this.animClock += dt;
    this.visOffsetY = 0;
    this.visAngle = 0;
    this.breathScaleY = 1;

    if (this.invulnTimer > 0) {
      this.invulnTimer -= dtMs;
      // Subtle tint blink during i-frames instead of ugly see-through alpha!
      const blink = Math.floor(this.invulnTimer / 65) % 2 === 0;
      this.sprite.setTint(blink ? 0xffe0b2 : 0xffffff);
      if (this.invulnTimer <= 0) this.sprite.clearTint();
    }

    if (this.comboWindow > 0) {
      this.comboWindow -= dtMs;
      if (this.comboWindow <= 0) this.comboStep = 0;
    }

    if (this.grabbedTarget && (!this.grabbedTarget.alive || this.grabbedTarget.state === "goat")) {
      this.grabbedTarget = null;
      if (this.state === "grab") this.state = "idle";
    }

    // Vertical jump physics + landing dust puff!
    if (this.z < 0 || this.vz !== 0) {
      this.vz += this.cfg.GRAVITY * dt;
      this.z += this.vz * dt;
      if (this.z >= 0) {
        this.z = 0;
        this.vz = 0;
        this.scene.spawnDustPuff(this.x, this.y + 2, 0.9);
        this.squash(1.12, 0.90, 90);
        if (this.state === "attack" && this.currentAttack && this.currentAttack.kind === "jump") {
          this.state = "idle";
          this.currentAttack = null;
        }
      }
    }

    if (this.state === "hurt" || this.state === "shout" || this.state === "victory") {
      this.stateTimer -= dtMs;
      if (this.state === "hurt") {
        this.x += (-this.facing * 135) * dt;
        this.visAngle = -this.facing * 10 * Math.sin(this.stateTimer * 0.02);
      } else if (this.state === "shout") {
        this.visOffsetY = Math.sin(this.animClock * 42) * 2.5;
      } else if (this.state === "victory") {
        this.visOffsetY = -Math.abs(Math.sin(this.animClock * 6)) * 5;
      }
      if (this.stateTimer <= 0 && this.state !== "victory") {
        this.state = "idle";
        this.setPose("hero_idle");
      }
      this.clampAndSync(boundsLeft, boundsRight);
      return;
    }

    if (this.state === "grab") {
      this.grabTimer -= dtMs;
      this.visOffsetY = Math.sin(this.animClock * 24) * 1.5;
      // Directional throw: let player turn left/right before throwing!
      if (input.moveX !== 0) this.facing = input.moveX > 0 ? 1 : -1;
      if (this.grabbedTarget) {
        this.grabbedTarget.x = this.x + this.facing * 44;
        this.grabbedTarget.y = this.y;
        this.grabbedTarget.syncVisuals();
      }
      // Pressing J while holding delivers 1 quick collar face-slap before throwing!
      if (input.slapJust && this.grabSlapsDone < 1 && this.grabbedTarget && this.grabbedTarget.alive) {
        this.grabSlapsDone++;
        this.grabTimer = Math.max(this.grabTimer, 520);
        this.setPose("hero_slap1");
        this.grabbedTarget.takeDamage(10, this.x, false, 1);
        this.scene.onHitLanded(this.grabbedTarget.x, this.grabbedTarget.y - 82, 1, false);
        this.scene.time.delayedCall(120, () => { if (this.state === "grab") this.setPose("hero_grab"); });
      } else if (input.grabJust || input.kickJust || (input.slapJust && this.grabSlapsDone >= 1) || this.grabTimer <= 0) {
        this.executeThrow();
      }
      this.clampAndSync(boundsLeft, boundsRight);
      return;
    }

    if (this.state === "attack") {
      this.stateTimer -= dtMs;
      const atk = this.currentAttack;
      if (atk) {
        // Snappy forward Bud Spencer lunge right as the slap connects!
        const progress = 1 - (this.stateTimer / atk.totalMs);
        if (progress < 0.35) {
          this.visAngle = -this.facing * 4; // Crisp anticipation wind-up
        } else if (progress < 0.65) {
          this.visAngle = this.facing * (atk.slapLevel === 3 ? 7 : 4);
          this.x += this.facing * (atk.slapLevel === 3 ? 95 : 42) * dt;
        }
        if (!this.attackHasHit && this.stateTimer <= atk.hitAtRemainingMs) {
          this.attackHasHit = true;
          this.scene.spawnSlapArc(this.x + this.facing * 52, this.y + this.z - 72, this.facing, atk.slapLevel);
          this.scene.resolvePlayerAttack(this, atk);
        }
      }
      if (this.isAirborne) {
        this.x += (input.moveX * this.cfg.SPEED_X * 0.85 + windDriftX) * dt;
      }
      if (this.stateTimer <= 0) {
        this.state = "idle";
        this.currentAttack = null;
      }
      this.clampAndSync(boundsLeft, boundsRight);
      return;
    }

    // --- FREE CONTROL ---
    // Double-tap Left/Right Dash detection!
    if (input.moveX !== 0 && this.prevMoveX === 0 && !this.isAirborne) {
      const now = this.scene.time.now;
      if (input.moveX === this.lastTapDir && (now - this.lastTapTime) < 270) {
        this.dashTimer = 280;
        this.dashDir = input.moveX;
        this.facing = input.moveX;
        window.SFX.playDash();
        this.scene.spawnDustPuff(this.x - this.facing * 18, this.y + 2, 0.95);
        this.lastTapDir = 0;
      } else {
        this.lastTapDir = input.moveX;
        this.lastTapTime = now;
      }
    }
    this.prevMoveX = input.moveX;

    if (this.dashTimer > 0) {
      this.dashTimer -= dtMs;
      if (input.moveX !== 0 && Math.sign(input.moveX) !== this.dashDir) this.dashTimer = 0;
    }

    // Floating anger steam sparks when Fastidio is 100%!
    if (this.fastidio >= window.GAME_CONFIG.FASTIDIO.MAX) {
      this.angerSparkTimer += dtMs;
      if (this.angerSparkTimer >= 260) {
        this.angerSparkTimer = 0;
        this.scene.spawnDustPuff(this.x + Phaser.Math.Between(-16, 16), this.y - 118, 0.42);
      }
    }

    // Gentle low-HP warning pulse
    if (this.hp > 0 && this.hp <= this.maxHp * 0.25) {
      this.lowHpWarnTimer += dtMs;
      if (this.lowHpWarnTimer >= 2200) {
        this.lowHpWarnTimer = 0;
        window.SFX.playLowHpWarn();
      }
    }

    if (input.shoutJust && this.fastidio >= window.GAME_CONFIG.FASTIDIO.MAX) {
      this.triggerShoutSpecial();
      return;
    }

    if (input.slapJust) {
      // Auto-turn toward nearest close enemy if no direction pressed
      if (input.moveX === 0 && this.scene.findNearestMinionBehind) {
        const behind = this.scene.findNearestMinionBehind(this, 56);
        if (behind) this.facing = behind.x >= this.x ? 1 : -1;
      } else if (input.moveX !== 0) {
        this.facing = input.moveX > 0 ? 1 : -1;
      }

      if (this.isAirborne) {
        this.startAttack("jump", this.cfg.JUMP_ATTACK_DMG, this.cfg.KICK_RANGE_X + 8, 290, 220, "hero_jump_attack", 2);
      } else if (this.dashTimer > 0) {
        // DASH-SLAP! High-momentum sliding Bud Spencer open-palm smack!
        this.dashTimer = 0;
        this.startAttack("dash_slap", this.cfg.SLAP3_DMG, this.cfg.SLAP_RANGE_X + 26, 300, 215, "hero_slap3", 3);
        this.scene.spawnComicPopup(this.x, this.y - 130, "SBERLA IN CORSA!", "#ffe44d", 19);
      } else {
        this.comboStep = (this.comboWindow > 0) ? ((this.comboStep % 3) + 1) : 1;
        this.comboWindow = this.cfg.COMBO_WINDOW_MS;
        if (this.comboStep === 1) {
          this.startAttack("slap1", this.cfg.SLAP1_DMG, this.cfg.SLAP_RANGE_X, 200, 140, "hero_slap1", 1);
        } else if (this.comboStep === 2) {
          this.startAttack("slap2", this.cfg.SLAP2_DMG, this.cfg.SLAP_RANGE_X + 8, 225, 155, "hero_slap2", 2);
        } else {
          this.startAttack("slap3", this.cfg.SLAP3_DMG, this.cfg.SLAP_RANGE_X + 26, 330, 225, "hero_slap3", 3);
          this.comboStep = 0;
          this.comboWindow = 0;
        }
      }
      return;
    }

    if (input.kickJust) {
      if (this.isAirborne) {
        this.startAttack("jump", this.cfg.JUMP_ATTACK_DMG, this.cfg.KICK_RANGE_X + 6, 300, 220, "hero_jump_attack", 2);
      } else {
        this.startAttack("kick", this.cfg.KICK_DMG, this.cfg.KICK_RANGE_X, 265, 180, "hero_jump_attack", 2);
      }
      return;
    }

    if (input.grabJust && !this.isAirborne) {
      const target = this.scene.findGrabbableMinion(this);
      if (target) {
        this.grabbedTarget = target;
        this.grabSlapsDone = 0;
        target.setGrabbed(true);
        this.state = "grab";
        this.grabTimer = 950;
        this.setPose("hero_grab");
        window.SFX.playGrab();
        return;
      } else {
        this.startAttack("grab_whiff", 8, 68, 180, 105, "hero_grab", 1);
        return;
      }
    }

    if (input.jumpJust && !this.isAirborne) {
      this.vz = this.cfg.JUMP_VEL;
      this.z = -2;
      this.scene.spawnDustPuff(this.x, this.y + 2, 0.75);
      this.squash(0.90, 1.12, 110);
      window.SFX.playJump();
    }

    // Movement + Sprint Dash + fluid walk bounce & footstep foley!
    const speedMult = this.dashTimer > 0 ? 1.62 : 1.0;
    const vx = (this.dashTimer > 0 ? this.dashDir : input.moveX) * this.cfg.SPEED_X * speedMult + windDriftX;
    const vy = input.moveY * this.cfg.SPEED_Y;

    if (input.moveX !== 0) {
      this.facing = input.moveX > 0 ? 1 : -1;
    }

    this.x += vx * dt;
    this.y += vy * dt;

    if (this.isAirborne) {
      this.setPose("hero_jump_attack");
      this.visAngle = this.facing * 5;
    } else if (this.dashTimer > 0 || Math.abs(input.moveX) > 0.05 || Math.abs(input.moveY) > 0.05) {
      this.state = "walk";
      this.walkAnimTimer += dtMs * (this.dashTimer > 0 ? 1.45 : 1.0);
      this.stepDustTimer += dtMs * (this.dashTimer > 0 ? 2.2 : 1.0);
      if (this.walkAnimTimer >= 100) {
        this.walkAnimTimer = 0;
        this.walkFrame = (this.walkFrame + 1) % 4;
      }
      const frames = ["hero_walk1", "hero_walk2", "hero_walk3", "hero_walk2"];
      this.setPose(frames[this.walkFrame]);
      this.visOffsetY = -Math.abs(Math.sin(this.animClock * (this.dashTimer > 0 ? 22 : 15))) * (this.dashTimer > 0 ? 6 : 4.5);
      this.visAngle = this.facing * (this.dashTimer > 0 ? 7 : 2.5);
      if (this.stepDustTimer >= 250) {
        this.stepDustTimer = 0;
        this.scene.spawnDustPuff(this.x - this.facing * 14, this.y + 2, this.dashTimer > 0 ? 0.65 : 0.45);
        window.SFX.playFootstep();
      }
    } else {
      this.state = "idle";
      this.setPose("hero_idle");
      this.visOffsetY = Math.sin(this.animClock * 4.5) * 1.4;
    }

    this.clampAndSync(boundsLeft, boundsRight);
  }

  startAttack(kind, damage, rangeX, totalMs, hitAtRemainingMs, texKey, slapLevel) {
    this.state = "attack";
    this.stateTimer = totalMs;
    this.attackHasHit = false;
    this.currentAttack = { kind, damage, rangeX, totalMs, hitAtRemainingMs, slapLevel };
    this.setPose(texKey);
    this.squash(slapLevel === 3 ? 1.12 : 1.06, slapLevel === 3 ? 0.94 : 0.97, 80);
    window.SFX.playWhoosh();
  }

  executeThrow() {
    const target = this.grabbedTarget;
    this.grabbedTarget = null;
    this.state = "attack";
    this.stateTimer = 280;
    this.attackHasHit = true;
    this.currentAttack = null;
    this.setPose("hero_slap3");
    this.squash(1.12, 0.94, 100);
    window.SFX.playSlap(3);

    if (target && target.alive) {
      target.setGrabbed(false);
      target.launchThrown(this.facing, this.cfg.THROW_DMG);
      this.scene.spawnComicPopup(target.x, target.y - 95, "VOLA VIA!", "#ffe44d", 24);
    }
  }

  triggerShoutSpecial() {
    this.fastidio = 0;
    this.state = "shout";
    this.stateTimer = 720;
    this.invulnTimer = 1100;
    this.setPose("hero_shout");
    this.scene.executeShoutSpecial(this);
  }

  takeDamage(amount, fromX) {
    if (this.invulnTimer > 0 || this.state === "victory" || this.state === "shout") return false;

    if (this.grabbedTarget) {
      this.grabbedTarget.setGrabbed(false);
      this.grabbedTarget = null;
    }

    this.hp = Math.max(0, this.hp - amount);
    this.addFastidio(window.GAME_CONFIG.FASTIDIO.GAIN_ON_DAMAGE_TAKEN);
    this.invulnTimer = this.cfg.INVULN_MS;
    this.state = "hurt";
    this.stateTimer = 310;
    if (fromX !== undefined) {
      this.facing = fromX >= this.x ? 1 : -1;
    }
    this.setPose("hero_hurt");
    this.squash(0.90, 1.10, 120);
    window.SFX.playBoing();
    this.scene.cameras.main.shake(150, 0.008);
    this.scene.spawnComicPopup(this.x, this.y - 110, "AHI! BOING!", "#ff8c42", 22);
    this.scene.resetCombo();

    if (this.hp <= 0) {
      this.lives--;
      if (this.lives > 0) {
        this.hp = this.maxHp;
        this.invulnTimer = 2000;
        this.scene.spawnComicPopup(this.x, this.y - 135, "UN'ALTRA VITA!", "#55ff99", 24);
      } else {
        this.scene.triggerGameOver();
      }
    }
    return true;
  }

  clampAndSync(boundsLeft, boundsRight) {
    this.x = Phaser.Math.Clamp(this.x, boundsLeft + 44, boundsRight - 44);
    this.y = Phaser.Math.Clamp(this.y, this.lane.MIN_Y, this.lane.MAX_Y);

    this.sprite.setFlipX(this.facing < 0);
    this.sprite.setOrigin(this.facing < 0 ? 0.55 : 0.45, 0.96);
    this.sprite.setPosition(this.x, this.y + this.z + this.visOffsetY);
    this.sprite.setAngle(this.visAngle);
    this.sprite.setDepth(this.y + 1);

    const shadowScale = Phaser.Math.Clamp(1 + this.z / 300, 0.45, 1);
    this.shadow.setPosition(this.x, this.y + 4);
    this.shadow.setScale(shadowScale);
    this.shadow.setDepth(this.y - 2);
  }

  destroy() {
    this.sprite.destroy();
    this.shadow.destroy();
  }
}

window.Player = Player;
