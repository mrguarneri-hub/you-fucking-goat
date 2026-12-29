// ============================================================================
// GameOverScene — Friendly Slapstick Retry Screen (Cycles 61-70 + Android Tap)
// ============================================================================

class GameOverScene extends Phaser.Scene {
  constructor() {
    super({ key: "GameOverScene" });
  }

  init(data) {
    this.finalScore = data.score || 0;
    this.maxCombo = data.maxCombo || 0;
    this.goatsConverted = data.goats || 0;
  }

  create() {
    const W = window.GAME_CONFIG.WIDTH;
    const H = window.GAME_CONFIG.HEIGHT;
    window.SFX.stopBGM();
    window.SFX.playGoatBleat(0);

    this.add.rectangle(W / 2, H / 2, W, H, 0x14182a);
    this.add.image(W / 2, 152, "hero_hurt").setScale(1.05);

    this.add.text(W / 2, 246, "TROPPI VOLANTINI E SALAMELLE!", {
      fontFamily: "Impact, Arial Black, sans-serif",
      fontSize: "40px",
      color: "#ff6b6b",
      stroke: "#000000",
      strokeThickness: 7
    }).setOrigin(0.5);

    this.add.text(
      W / 2,
      304,
      `PUNTEGGIO: ${this.finalScore}   |   COMBO MAX: ${this.maxCombo}x   |   CAPRE CREATE: ${this.goatsConverted}`,
      {
        fontFamily: "Arial Black, sans-serif",
        fontSize: "19px",
        color: "#ffe44d",
        stroke: "#000000",
        strokeThickness: 4
      }
    ).setOrigin(0.5);

    // Cycle 70: Funny Italian parody gameplay tip!
    const tips = [
      "CONSIGLIO: Schiaffeggia le bambole 120.000 per ridimensionarle a 18.900!",
      "CONSIGLIO: Premi 2 volte Destra o Sinistra per la SBERLA IN CORSA!",
      "CONSIGLIO: Quando afferri un nemico [L], premi [J] per un ceffone prima di lanciarlo!",
      "CONSIGLIO: Colpisci il sacco dorato col '+' nella Fase 2 per stordire il Boss!",
      "CONSIGLIO: Schiva la carica di Alberto e contrattacca per il bonus CONTROPIEDE!",
      "CONSIGLIO: Quando il Fastidio è al 100%, premi [E] per urlare YOU FUCKING GOAT!"
    ];
    const tip = Phaser.Utils.Array.GetRandom(tips);
    this.add.rectangle(W / 2, 368, 790, 44, 0x1e2742, 0.92).setStrokeStyle(2, 0x7ce8ff);
    this.add.text(W / 2, 368, tip, {
      fontFamily: "Arial Black, sans-serif",
      fontSize: "13.5px",
      color: "#7ce8ff",
      stroke: "#000",
      strokeThickness: 3
    }).setOrigin(0.5);

    // Android-friendly tappable Retry & Menu buttons
    const retryBtn = this.add.rectangle(W / 2 - 140, 452, 240, 48, 0xd62828, 0.95)
      .setStrokeStyle(3, 0xffe44d)
      .setInteractive({ useHandCursor: true });
    this.add.text(W / 2 - 140, 452, "RIPROVA [INVIO]", {
      fontFamily: "Impact, Arial Black, sans-serif",
      fontSize: "23px",
      color: "#ffe44d",
      stroke: "#000",
      strokeThickness: 4
    }).setOrigin(0.5);

    const menuBtn = this.add.rectangle(W / 2 + 140, 452, 220, 48, 0x26324f, 0.95)
      .setStrokeStyle(3, 0xffffff)
      .setInteractive({ useHandCursor: true });
    this.add.text(W / 2 + 140, 452, "MENU [ESC]", {
      fontFamily: "Impact, Arial Black, sans-serif",
      fontSize: "23px",
      color: "#ffffff",
      stroke: "#000",
      strokeThickness: 4
    }).setOrigin(0.5);

    const retry = () => this.scene.start("Level1Scene", { levelId: "level1" });
    const toMenu = () => this.scene.start("MenuScene");

    retryBtn.on("pointerdown", retry);
    menuBtn.on("pointerdown", toMenu);
    this.input.keyboard.once("keydown-ENTER", retry);
    this.input.keyboard.once("keydown-SPACE", retry);
    this.input.keyboard.once("keydown-ESC", toMenu);
  }
}

window.GameOverScene = GameOverScene;
