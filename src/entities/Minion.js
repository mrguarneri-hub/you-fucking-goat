// ============================================================================
// Minion Entity — Cycles 31-40 Upgraded AI, Telegraphing & Slapstick Reactions
// Anti-stacking separation, max-2 attacker coordinator, Gazebista panic hop,
// Paninaro "!" telegraph & reload sweat drops, Alberto skid dust & CONTROPIEDE
// counter crit, idle Fastidio taunts, air-juggle bonus, stun wake-up blink,
// and varied multi-goat stampede!
// ============================================================================

class Minion {
  constructor(scene, type, x, y) {
    this.scene = scene;
    this.type = type;
    this.cfg = window.GAME_CONFIG.MINIONS[type];
    this.lane = window.GAME_CONFIG.LANE;

    this.x = x;
    this.y = y;
    this.z = 0;
    this.vx = 0;
    this.vz = 0;
    this.facing = -1;

    this.hp = this.cfg.hp;
    this.maxHp = this.cfg.hp;
    this.alive = true;

    this.state = "approach";
    this.stateTimer = 0;
    this.cooldown = 650 + Math.random() * 750;
    this.animTimer = 0;
    this.animFrame = 0;
    this.animClock = Math.random() * 6;
    this.shotsFired = 0;
    this.chargeHitPlayer = false;
    this.dustTimer = 0;
    this.sweatTimer = 0;
    this.tauntTimer = 3800 + Math.random() * 2800;
    this.panicHopCooldown = 0;
    this.counterVulnerable = false;

    // Varied goat stampede physics per minion (Cycle 38)
    this.goatSpeed = 335 + Math.random() * 95;
    this.goatBounce = 22 + Math.random() * 12;

    // Fluid procedural recoil / stagger animation state
    this.recoilAngle = 0;
    this.recoilShake = 0;
    this.visOffsetY = 0;

    this.shadow = scene.add.ellipse(x, y + 4, 54, 16, 0x000000, 0.34);
    this.shadow.setDepth(y - 2);

    this.baseScale = 0.90;
    this.sprite = scene.add.sprite(x, y, this.walkTex(0));
    this.sprite.setOrigin(0.5, 0.96);
    this.sprite.setScale(this.baseScale);
    this.sprite.setDepth(y);

    // Animated HP bar with smooth yellow damage trail
    this.hpBg = scene.add.rectangle(x, y - 124, 54, 7, 0x161b2e).setDepth(1000);
    this.hpTrail = scene.add.rectangle(x - 26, y - 124, 52, 5, 0xffe066).setOrigin(0, 0.5).setDepth(1001);
    this.hpFill = scene.add.rectangle(x - 26, y - 124, 52, 5, 0xff5252).setOrigin(0, 0.5).setDepth(1002);

    // Telegraph "!" icon above head (Cycle 34)
    this.alertText = scene.add.text(x, y - 144, "!", {
      fontFamily: "Impact, Arial Black, sans-serif",
      fontSize: "24px",
      color: "#ffe44d",
      stroke: "#c02020",
      strokeThickness: 5
    }).setOrigin(0.5).setDepth(1300).setVisible(false);

    // Orbiting cartoon dizzy stars (visible during stun/hurt)
    this.dizzyStars = [];
    for (let i = 0; i < 3; i++) {
      const star = scene.add.text(x, y - 132, "★", {
        fontFamily: "Arial Black, sans-serif",
        fontSize: "16px",
        color: i === 1 ? "#fff275" : "#ffd000",
        stroke: "#161b2e",
        strokeThickness: 3
      }).setOrigin(0.5).setDepth(1200).setVisible(false);
      this.dizzyStars.push(star);
    }

    // Harmless absurd Italian entry speech bubble
    const line = Phaser.Utils.Array.GetRandom(this.cfg.entryLines);
    scene.showSpeechBubble(this, line, 2100);
    if (scene.player) {
      scene.player.addFastidio(window.GAME_CONFIG.FASTIDIO.GAIN_ON_ENEMY_TAUNT * 0.5);
    }
  }

  walkTex(frame) {
    if (this.type === "gazebista") return frame % 2 === 0 ? "gazebista_walk1" : "gazebista_walk2";
    if (this.type === "paninaro")  return "paninaro_walk1";
    return "alberto_walk1";
  }

  dizzyTex() {
    if (this.type === "gazebista") return "gazebista_dizzy";
    if (this.type === "paninaro")  return "paninaro_dizzy";
    return "alberto_dizzy";
  }

  setPose(key) {
    if (this.sprite && this.sprite.active && this.sprite.texture.key !== key) {
      this.sprite.setTexture(key);
    }
  }

  squash(sx, sy, dur = 150) {
    if (!this.sprite || !this.sprite.active) return;
    this.scene.tweens.killTweensOf(this.sprite);
    this.sprite.setScale(this.baseScale * sx, this.baseScale * sy);
    this.scene.tweens.add({
      targets: this.sprite,
      scaleX: this.baseScale,
      scaleY: this.baseScale,
      duration: dur,
      ease: "Elastic.easeOut"
    });
  }

  setGrabbed(flag) {
    if (flag) {
      this.state = "grabbed";
      this.counterVulnerable = false;
      this.alertText.setVisible(false);
      this.setPose(this.dizzyTex());
      this.vx = 0; this.vz = 0; this.z = 0;
    } else if (this.alive && this.state === "grabbed") {
      this.state = "approach";
    }
  }

  launchThrown(dir, dmg) {
    this.state = "thrown";
    this.stateTimer = 520;
    this.counterVulnerable = false;
    this.vx = dir * 510;
    this.vz = -265;
    this.z = -18;
    this.setPose(this.dizzyTex());
    this.takeDamage(dmg, this.x - dir * 20, true, 3);
  }

  stun(durationMs) {
    if (!this.alive || this.state === "goat") return;
    this.state = "stun";
    this.stateTimer = durationMs;
    this.counterVulnerable = false;
    this.alertText.setVisible(false);
    this.setPose(this.dizzyTex());
    this.vz = -180;
    this.z = -2;
    this.squash(1.20, 0.82, 180);
    window.SFX.playDizzyTwinkle();
  }

  takeDamage(amount, fromX, isThrow = false, slapLevel = 1) {
    if (!this.alive || this.state === "goat") return;

    let finalDmg = amount;
    // Cycle 35: Alberto post-charge "CONTROPIEDE!" counter crit!
    if (this.counterVulnerable) {
      finalDmg = Math.round(amount * 1.5);
      this.counterVulnerable = false;
      this.scene.addScore(120);
      this.scene.spawnComicPopup(this.x, this.y - 122, "CONTROPIEDE! +120", "#55ff99", 22);
    } else if (this.state === "reload" || this.state === "stun") {
      finalDmg = Math.round(amount * 1.35);
    }

    // Cycle 40: Air-juggle bonus if slapped mid-air!
    if (!isThrow && this.z < -18) {
      this.scene.addScore(100);
      this.scene.spawnComicPopup(this.x, this.y + this.z - 110, "AL VOLO! +100", "#7ce8ff", 20);
    }

    this.hp = Math.max(0, this.hp - finalDmg);
    this.updateHpBar();
    this.alertText.setVisible(false);

    // Crisp cartoon hit flash + elastic squash + knockback physics
    const knockDir = (this.x >= fromX) ? 1 : -1;
    this.squash(slapLevel === 3 ? 1.32 : 1.22, slapLevel === 3 ? 0.72 : 0.82, 175);
    this.sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(65, () => {
      if (this.sprite && this.sprite.active) {
        this.sprite.clearTint();
        this.sprite.setTint(0xfff1a8);
        this.scene.time.delayedCall(65, () => {
          if (this.sprite && this.sprite.active) this.sprite.clearTint();
        });
      }
    });

    if (!isThrow) {
      this.vx = knockDir * (slapLevel === 3 ? 345 : (slapLevel === 2 ? 215 : 148));
      this.vz = slapLevel === 3 ? -325 : -158;
      this.z = Math.min(this.z, -2);
      this.recoilAngle = knockDir * (slapLevel === 3 ? 26 : 14);
      this.recoilShake = 180;
      this.scene.spawnDustPuff(this.x, this.y + 2, slapLevel === 3 ? 1.1 : 0.65);

      if (this.state !== "stun") {
        this.state = "hurt";
        this.stateTimer = slapLevel === 3 ? 440 : 300;
        this.setPose(this.dizzyTex());
      }
    }

    if (this.hp <= 0) {
      this.transformIntoGoat();
    }
  }

  transformIntoGoat() {
    if (this.state === "goat") return;
    this.alive = false;
    this.state = "goat";
    this.stateTimer = 210;
    this.animTimer = 0;
    this.vx = 0;
    this.vz = -180;
    this.recoilAngle = 0;
    this.hpBg.setVisible(false);
    this.hpTrail.setVisible(false);
    this.hpFill.setVisible(false);
    this.alertText.setVisible(false);
    this.setStarsVisible(false);
    this.sprite.setAlpha(1);

    this.setPose("goat_poof");
    this.squash(1.42, 1.42, 210);
    this.scene.spawnDustPuff(this.x, this.y - 30, 1.45);
    const pan = this.scene.getPan ? this.scene.getPan(this.x) : 0;
    window.SFX.playGoatBleat(pan);

    this.scene.addScore(window.GAME_CONFIG.SCORE.MINION_GOAT);
    this.scene.goatsConverted++;
    this.scene.spawnComicPopup(this.x, this.y - 108, "BEEEH! +350", "#ffffff", 23);
  }

  setStarsVisible(v) {
    this.dizzyStars.forEach((s) => s.setVisible(v));
  }

  updateStars() {
    const show = this.alive && (this.state === "stun" || (this.state === "hurt" && this.stateTimer > 120));
    this.setStarsVisible(show);
    if (!show) return;
    const t = this.scene.time.now * 0.008;
    for (let i = 0; i < this.dizzyStars.length; i++) {
      const ang = t + (i * Math.PI * 2) / 3;
      this.dizzyStars[i].setPosition(
        this.x + Math.cos(ang) * 28,
        this.y + this.z - 118 + Math.sin(ang) * 9
      );
      this.dizzyStars[i].setDepth(this.y + 40);
    }
  }

  update(dt, player, boundsLeft, boundsRight) {
    const dtMs = dt * 1000;
    this.animClock += dt;
    this.visOffsetY = 0;
    if (this.panicHopCooldown > 0) this.panicHopCooldown -= dtMs;

    // Smoothly shrink yellow HP damage trail bar
    if (this.hpTrail.width > this.hpFill.width) {
      this.hpTrail.width = Math.max(this.hpFill.width, this.hpTrail.width - 75 * dt);
    }

    // Apply parabolic knockback / hop gravity
    if (this.z < 0 || this.vz !== 0) {
      this.vz += 1180 * dt;
      this.z += this.vz * dt;
      if (this.z >= 0) {
        this.z = 0;
        if (Math.abs(this.vz) > 220 && (this.state === "hurt" || this.state === "thrown")) {
          this.vz = -this.vz * 0.34;
          this.scene.spawnDustPuff(this.x, this.y + 2, 0.7);
          window.SFX.playBoing();
        } else {
          this.vz = 0;
        }
      }
    }

    // Friction on knockback slide
    if (Math.abs(this.vx) > 2 && this.state !== "thrown") {
      this.x += this.vx * dt;
      this.vx *= Math.pow(0.06, dt);
      if (Math.abs(this.vx) < 8) this.vx = 0;
    }

    // Smoothly decay recoil angle & hit-shake
    this.recoilAngle *= Math.pow(0.015, dt);
    if (this.recoilShake > 0) this.recoilShake = Math.max(0, this.recoilShake - dtMs);

    // Defeated Cartoon Goat runaway (Cycle 38 varied speed & bounce!)
    if (this.state === "goat") {
      this.stateTimer -= dtMs;
      if (this.stateTimer > 0) {
        this.syncVisuals();
        return;
      }
      this.animTimer += dtMs;
      if (this.animTimer < 260) {
        this.setPose("goat_bleat");
        this.sprite.setFlipX(false);
        this.recoilAngle = Math.sin(this.animClock * 35) * 6;
      } else {
        const f = Math.floor((this.animTimer - 260) / 92) % 2;
        this.setPose(f === 0 ? "goat_run1" : "goat_run2");
        this.sprite.setFlipX(false);
        this.x += this.goatSpeed * dt;
        this.z = -Math.abs(Math.sin(this.animTimer * 0.021)) * this.goatBounce;
        this.recoilAngle = Math.sin(this.animTimer * 0.021) * 7;
        this.dustTimer += dtMs;
        if (this.dustTimer > 165) {
          this.dustTimer = 0;
          this.scene.spawnDustPuff(this.x - 16, this.y + 2, 0.55);
        }
      }
      this.syncVisuals();
      if (this.x > boundsRight + 170) this.destroy();
      return;
    }

    if (!this.alive) return;

    if (this.state === "grabbed") {
      this.recoilAngle = Math.sin(this.animClock * 26) * 8;
      this.syncVisuals();
      return;
    }

    if (this.state === "thrown") {
      this.stateTimer -= dtMs;
      this.x += this.vx * dt;
      this.recoilAngle += Math.sign(this.vx) * 520 * dt;
      this.scene.checkThrownMinionCollision(this);
      if (this.stateTimer <= 0) {
        this.z = 0; this.vz = 0; this.vx = 0; this.recoilAngle = 0;
        this.state = "hurt";
        this.stateTimer = 280;
      }
      this.clamp(boundsLeft, boundsRight);
      this.syncVisuals();
      return;
    }

    if (this.state === "hurt" || this.state === "stun") {
      this.stateTimer -= dtMs;
      if (this.state === "stun") {
        this.recoilAngle = Math.sin(this.animClock * 14) * 10;
        this.visOffsetY = Math.sin(this.animClock * 7) * 2;
        // Cycle 37: Stun wake-up blink in final 500ms!
        if (this.stateTimer < 500) {
          this.sprite.setAlpha(Math.floor(this.stateTimer / 70) % 2 === 0 ? 0.65 : 1);
        } else {
          this.sprite.setAlpha(1);
        }
      }
      if (this.stateTimer <= 0) {
        this.recoilAngle = 0;
        this.counterVulnerable = false;
        this.sprite.setAlpha(1);
        this.state = "approach";
      }
      this.clamp(boundsLeft, boundsRight);
      this.updateStars();
      this.syncVisuals();
      return;
    }

    if (this.state === "reload") {
      this.stateTimer -= dtMs;
      this.setPose("paninaro_reload");
      this.recoilAngle = Math.sin(this.animClock * 34) * 5;
      this.visOffsetY = Math.abs(Math.sin(this.animClock * 18)) * -3;
      // Cycle 34: Cartoon falling sweat drops while frantically reloading!
      this.sweatTimer += dtMs;
      if (this.sweatTimer >= 260) {
        this.sweatTimer = 0;
        const drop = this.scene.add.circle(this.x + Phaser.Math.Between(-16, 16), this.y - 105, 3.5, 0x80e2ff, 0.9)
          .setDepth(this.y + 30);
        this.scene.tweens.add({
          targets: drop,
          y: this.y - 68,
          alpha: 0,
          duration: 320,
          ease: "Quad.easeIn",
          onComplete: () => drop.destroy()
        });
      }
      if (this.stateTimer <= 0) {
        this.recoilAngle = 0;
        this.shotsFired = 0;
        this.state = "approach";
        this.cooldown = 750;
      }
      this.updateStars();
      this.syncVisuals();
      return;
    }

    if (this.state === "charge") {
      this.stateTimer -= dtMs;
      this.setPose("alberto_charge");
      this.x += this.facing * this.cfg.chargeSpeed * dt;
      this.visOffsetY = -Math.abs(Math.sin(this.animClock * 24)) * 5;
      this.dustTimer += dtMs;
      if (this.dustTimer >= 95) {
        this.dustTimer = 0;
        this.scene.spawnDustPuff(this.x - this.facing * 20, this.y + 2, 0.55);
      }
      if (!this.chargeHitPlayer &&
          Math.abs(this.x - player.x) < 62 &&
          Math.abs(this.y - player.y) < this.lane.DEPTH_HIT_TOLERANCE &&
          player.z > -45) {
        this.chargeHitPlayer = true;
        player.takeDamage(this.cfg.damage, this.x);
      }
      if (this.stateTimer <= 0 || this.x <= boundsLeft + 44 || this.x >= boundsRight - 44) {
        // Cycle 35: Skid dust cloud & CONTROPIEDE counter-crit window!
        this.scene.spawnDustPuff(this.x + this.facing * 18, this.y + 2, 1.05);
        this.state = "hurt";
        this.stateTimer = this.cfg.recoverMs;
        this.counterVulnerable = !this.chargeHitPlayer;
        this.setPose("alberto_walk1");
        this.cooldown = this.cfg.cooldownMs;
      }
      this.clamp(boundsLeft, boundsRight);
      this.updateStars();
      this.syncVisuals();
      return;
    }

    if (this.state === "telegraph") {
      this.stateTimer -= dtMs;
      this.sprite.setTint(Math.floor(this.stateTimer / 75) % 2 === 0 ? 0xffe066 : 0xffffff);
      this.recoilAngle = -this.facing * 9;
      this.alertText.setVisible(true);
      this.alertText.setPosition(this.x, this.y - 142 + Math.sin(this.scene.time.now * 0.03) * 4);
      if (this.stateTimer <= 0) {
        this.sprite.clearTint();
        this.recoilAngle = 0;
        this.alertText.setVisible(false);
        this.performAttack(player);
      }
      this.updateStars();
      this.syncVisuals();
      return;
    }

    if (this.state === "attack") {
      this.stateTimer -= dtMs;
      this.recoilAngle = this.facing * 6;
      if (this.stateTimer <= 0) {
        this.recoilAngle = 0;
        if (this.type === "paninaro" && this.shotsFired >= this.cfg.shotsBeforeReload) {
          this.state = "reload";
          this.stateTimer = this.cfg.reloadMs;
          this.scene.showSpeechBubble(this, "Finite le salamelle!!", 1450);
        } else {
          this.state = "approach";
          this.cooldown = this.cfg.cooldownMs;
        }
      }
      this.updateStars();
      this.syncVisuals();
      return;
    }

    // --- APPROACH AI with anti-stacking separation & lively walk bounce ---
    this.cooldown = Math.max(0, this.cooldown - dtMs);
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    this.facing = dx >= 0 ? 1 : -1;

    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);

    // Cycle 33: Gazebista skittish panic hop-back if hero rushes into his face on cooldown!
    if (this.type === "gazebista" && absDx < 90 && absDy < 34 && this.cooldown > 250 && this.panicHopCooldown <= 0 && this.z === 0) {
      this.panicHopCooldown = 2600;
      this.vx = -this.facing * 260;
      this.vz = -185;
      this.z = -2;
      this.scene.spawnDustPuff(this.x, this.y + 2, 0.55);
    }

    let moveX = 0;
    let moveY = 0;
    if (absDx > this.cfg.preferredDist) moveX = Math.sign(dx);
    else if (absDx < this.cfg.preferredDist - 65) moveX = -Math.sign(dx) * 0.55;
    if (absDy > 16) moveY = Math.sign(dy);

    // Cycle 31: Soft anti-stacking separation from sibling minions!
    if (this.scene.minions) {
      for (const other of this.scene.minions) {
        if (other === this || !other.alive || other.state === "goat") continue;
        const odx = this.x - other.x;
        const ody = this.y - other.y;
        const dist = Math.hypot(odx, ody);
        if (dist > 0.1 && dist < 46) {
          moveX += (odx / dist) * 0.65;
          moveY += (ody / dist) * 0.55;
        }
      }
    }

    this.x += moveX * this.cfg.speedX * dt;
    this.y += moveY * this.cfg.speedY * dt;

    if (Math.abs(moveX) > 0.1 || Math.abs(moveY) > 0.1) {
      this.visOffsetY = -Math.abs(Math.sin(this.animClock * 12)) * 4.5;
      this.recoilAngle = Math.sin(this.animClock * 12) * 3.5;
    }

    this.animTimer += dtMs;
    if (this.animTimer >= 170) {
      this.animTimer = 0;
      this.animFrame++;
    }
    this.setPose(this.walkTex(this.animFrame));

    // Cycle 36: Idle minion taunts that annoy the hero (+Fastidio)!
    this.tauntTimer -= dtMs;
    if (this.tauntTimer <= 0 && absDx > 130) {
      this.tauntTimer = 5600 + Math.random() * 3500;
      const tauntLine = Phaser.Utils.Array.GetRandom(this.cfg.entryLines);
      this.scene.showSpeechBubble(this, tauntLine, 1600);
      if (player) player.addFastidio(window.GAME_CONFIG.FASTIDIO.GAIN_ON_ENEMY_TAUNT * 0.45);
    }

    // Cycle 32: Max-2 concurrent attacker coordinator!
    const canAttack = !this.scene.canMinionAttack || this.scene.canMinionAttack(this);
    if (this.cooldown <= 0 && absDx <= this.cfg.attackRange && absDy <= 32 && canAttack) {
      this.state = "telegraph";
      this.stateTimer = this.cfg.telegraphMs;
      if (this.type === "alberto") {
        this.setPose("alberto_telegraph");
        this.scene.showSpeechBubble(this, "CARICA!", 750);
      } else if (this.type === "gazebista") {
        this.setPose("gazebista_throw");
      } else {
        this.setPose("paninaro_throw");
      }
    }

    this.clamp(boundsLeft, boundsRight);
    this.updateStars();
    this.syncVisuals();
  }

  performAttack(player) {
    const pan = this.scene.getPan ? this.scene.getPan(this.x) : 0;
    if (this.type === "alberto") {
      this.state = "charge";
      this.stateTimer = this.cfg.chargeDurationMs;
      this.chargeHitPlayer = false;
      if (window.SFX.playFoamSword) window.SFX.playFoamSword(pan);
      else window.SFX.playWhoosh();
      return;
    }

    this.state = "attack";
    this.stateTimer = 300;
    this.shotsFired++;
    if (this.type === "gazebista" && window.SFX.playFlyerFlutter) {
      window.SFX.playFlyerFlutter(pan);
    } else if (this.type === "paninaro" && window.SFX.playSausageToss) {
      window.SFX.playSausageToss(pan);
    } else {
      window.SFX.playWhoosh();
    }

    this.scene.spawnProjectile({
      kind: this.type === "gazebista" ? "flyer" : "sausage",
      texture: this.cfg.projTexture,
      x: this.x + this.facing * 38,
      y: this.y,
      z: -48,
      vx: this.facing * this.cfg.projSpeed,
      damage: this.cfg.damage,
      parriable: this.cfg.parriable,
      owner: "enemy"
    });
  }

  clamp(boundsLeft, boundsRight) {
    this.x = Phaser.Math.Clamp(this.x, boundsLeft + 34, boundsRight - 34);
    this.y = Phaser.Math.Clamp(this.y, this.lane.MIN_Y, this.lane.MAX_Y);
  }

  updateHpBar() {
    const pct = Phaser.Math.Clamp(this.hp / this.maxHp, 0, 1);
    this.hpFill.width = Math.max(0, 52 * pct);
  }

  syncVisuals() {
    if (!this.sprite || !this.sprite.active) return;
    if (this.state !== "goat") this.sprite.setFlipX(this.facing > 0);
    const shakeX = this.recoilShake > 0 ? (Math.sin(this.scene.time.now * 0.08) * 4) : 0;
    this.sprite.setPosition(this.x + shakeX, this.y + this.z + this.visOffsetY);
    this.sprite.setAngle(this.recoilAngle);
    this.sprite.setDepth(this.y);

    const shScale = Phaser.Math.Clamp(1 + this.z / 260, 0.45, 1);
    this.shadow.setPosition(this.x, this.y + 4);
    this.shadow.setScale(shScale);
    this.shadow.setDepth(this.y - 2);

    this.hpBg.setPosition(this.x, this.y - 124);
    this.hpTrail.setPosition(this.x - 26, this.y - 124);
    this.hpFill.setPosition(this.x - 26, this.y - 124);
  }

  destroy() {
    this.destroyed = true;
    if (this.sprite) {
      this.scene.tweens.killTweensOf(this.sprite);
      this.sprite.destroy();
    }
    if (this.shadow) this.shadow.destroy();
    if (this.hpBg) this.hpBg.destroy();
    if (this.hpTrail) this.hpTrail.destroy();
    if (this.hpFill) this.hpFill.destroy();
    if (this.alertText) this.alertText.destroy();
    this.dizzyStars.forEach((s) => s.destroy());
  }
}

window.Minion = Minion;
