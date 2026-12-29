// ============================================================================
// VictoryScene — Pontida Cleared! Cycles 61-70 Arcade Rank (S/A/B/C),
// Full Run Telemetry & Android Tap-to-Replay!
// ============================================================================

class VictoryScene extends Phaser.Scene {
  constructor() {
    super({ key: "VictoryScene" });
  }

  init(data) {
    this.finalScore = data.score || 0;
    this.maxCombo = data.maxCombo || 0;
    this.goatsConverted = data.goats || 0;
    this.livesLeft = data.lives || 0;
    this.slapsLanded = data.slaps || 0;
    this.parriesLanded = data.parries || 0;
    this.elapsedSec = data.elapsedSec || 0;
  }

  create() {
    const W = window.GAME_CONFIG.WIDTH;
    const H = window.GAME_CONFIG.HEIGHT;
    window.SFX.stopBGM();
    window.SFX.playVictoryFanfare();

    this.add.image(W / 2, H / 2, "bg_stage").setDisplaySize(W, H).setTint(0x6b7aa0);
    this.add.rectangle(W / 2, H / 2, W, H, 0x0b1022, 0.64);

    this.add.text(W / 2, 54, "VITTORIA! PONTIDA SILENZIATA!", {
      fontFamily: "Impact, Arial Black, sans-serif",
      fontSize: "44px",
      color: "#ffe44d",
      stroke: "#000000",
      strokeThickness: 8
    }).setOrigin(0.5);

    this.add.text(W / 2, 98, '"...ci siamo."  —  120.000 (unità lavorative annue)', {
      fontFamily: "Arial Black, sans-serif",
      fontSize: "16px",
      color: "#9ef0b8",
      stroke: "#000000",
      strokeThickness: 4
    }).setOrigin(0.5);

    // Victory Hero + Defeated Boss + Running Goat showcase
    this.add.image(W / 2 - 220, 238, "hero_victory").setScale(1.05);
    this.add.image(W / 2 + 195, 250, "boss_defeat").setScale(0.95);
    const goat = this.add.image(W / 2 - 15, 258, "goat_bleat").setScale(0.90);
    this.tweens.add({ targets: goat, y: 244, duration: 360, yoyo: true, repeat: -1 });

    // Score card + Arcade Rank (S / A / B / C) + persistent High Score
    const lifeBonus = this.livesLeft * window.GAME_CONFIG.SCORE.LIFE_BONUS;
    const total = this.finalScore + lifeBonus;
    let isRecord = false;
    try {
      const prev = parseInt(localStorage.getItem("yfg_highscore") || "0", 10) || 0;
      if (total > prev) {
        localStorage.setItem("yfg_highscore", String(total));
        isRecord = true;
      }
    } catch (_) {}

    let rank = "C";
    let rankTitle = "AMICO DEL GAZEBO";
    let rankCol = "#ff9f43";
    if (total >= 14000 || (this.livesLeft === 3 && this.maxCombo >= 10)) {
      rank = "S";
      rankTitle = "LEGGENDA DI BUD SPENCER!";
      rankCol = "#ffe44d";
    } else if (total >= 10500) {
      rank = "A";
      rankTitle = "MAESTRO DELLA SBERLA!";
      rankCol = "#55ff99";
    } else if (total >= 7500) {
      rank = "B";
      rankTitle = "PASTORE DI CAPRE!";
      rankCol = "#7ce8ff";
    }

    const mins = Math.floor(this.elapsedSec / 60);
    const secs = String(Math.floor(this.elapsedSec % 60)).padStart(2, "0");

    this.add.rectangle(W / 2, 386, 820, 126, 0x10172c, 0.90).setStrokeStyle(3, 0xffd447);

    // Big Arcade Rank Stamp on left of scorecard
    const rankTxt = this.add.text(W / 2 - 345, 386, rank, {
      fontFamily: "Impact, Arial Black, sans-serif",
      fontSize: "78px",
      color: rankCol,
      stroke: "#000000",
      strokeThickness: 8
    }).setOrigin(0.5).setScale(0.2);
    this.tweens.add({ targets: rankTxt, scale: 1.0, duration: 420, ease: "Back.easeOut" });

    this.add.text(
      W / 2 + 30,
      344,
      `GRADO ${rank}: ${rankTitle}${isRecord ? "   ★ NUOVO RECORD! ★" : ""}`,
      {
        fontFamily: "Impact, Arial Black, sans-serif",
        fontSize: "21px",
        color: rankCol,
        stroke: "#000000",
        strokeThickness: 4
      }
    ).setOrigin(0.5);

    this.add.text(
      W / 2 + 30,
      378,
      `TOTALE: ${total} PTS   (Base ${this.finalScore} + Bonus Vite ${lifeBonus})`,
      {
        fontFamily: "Impact, Arial Black, sans-serif",
        fontSize: "24px",
        color: "#ffffff",
        stroke: "#000000",
        strokeThickness: 4
      }
    ).setOrigin(0.5);

    this.add.text(
      W / 2 + 30,
      416,
      `COMBO MAX: ${this.maxCombo}x   |   CAPRE: ${this.goatsConverted}   |   SBERLE: ${this.slapsLanded}   |   PARATE: ${this.parriesLanded}   |   TEMPO: ${mins}:${secs}`,
      {
        fontFamily: "Arial Black, sans-serif",
        fontSize: "13px",
        color: "#d4e6ff",
        stroke: "#000000",
        strokeThickness: 3
      }
    ).setOrigin(0.5);

    // Clickable / Tappable Replay & Menu buttons (Android-friendly!)
    const replayBtn = this.add.rectangle(W / 2 - 140, 492, 240, 44, 0x1b7a3d, 0.95)
      .setStrokeStyle(3, 0xffe44d)
      .setInteractive({ useHandCursor: true });
    this.add.text(W / 2 - 140, 492, "RIGIOCA [INVIO]", {
      fontFamily: "Impact, Arial Black, sans-serif",
      fontSize: "22px",
      color: "#ffe44d",
      stroke: "#000",
      strokeThickness: 4
    }).setOrigin(0.5);

    const menuBtn = this.add.rectangle(W / 2 + 140, 492, 220, 44, 0x26324f, 0.95)
      .setStrokeStyle(3, 0xffffff)
      .setInteractive({ useHandCursor: true });
    this.add.text(W / 2 + 140, 492, "MENU [ESC]", {
      fontFamily: "Impact, Arial Black, sans-serif",
      fontSize: "22px",
      color: "#ffffff",
      stroke: "#000",
      strokeThickness: 4
    }).setOrigin(0.5);

    const replay = () => this.scene.start("Level1Scene", { levelId: "level1" });
    const toMenu = () => this.scene.start("MenuScene");

    replayBtn.on("pointerdown", replay);
    menuBtn.on("pointerdown", toMenu);
    this.input.keyboard.once("keydown-ENTER", replay);
    this.input.keyboard.once("keydown-SPACE", replay);
    this.input.keyboard.once("keydown-ESC", toMenu);
  }
}

window.VictoryScene = VictoryScene;
