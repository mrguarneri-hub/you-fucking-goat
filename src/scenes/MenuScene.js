// ============================================================================
// MenuScene — Arcade Title Screen ("YOU FUCKING GOAT!")
// Cycles 61-70 + Android Touch Ready: animated start pill, clickable/tappable
// Start button, Fullscreen [F], Mute [M], Volume [-/+], High Score badge!
// ============================================================================

class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: "MenuScene" });
  }

  create() {
    const W = window.GAME_CONFIG.WIDTH;
    const H = window.GAME_CONFIG.HEIGHT;

    // Full 960x540 custom pixel-art title illustration
    this.add.image(W / 2, H / 2, "title_bg").setDisplaySize(W, H);

    // Subtle animated warm sunlight pulse across top
    const sunGlow = this.add.rectangle(W / 2, 0, W, 120, 0xffe484, 0.08).setOrigin(0.5, 0);
    this.tweens.add({ targets: sunGlow, alpha: 0.16, duration: 1800, yoyo: true, repeat: -1 });

    // Persistent High Score badge (localStorage)
    let hiScore = 0;
    try { hiScore = parseInt(localStorage.getItem("yfg_highscore") || "0", 10) || 0; } catch (_) {}
    if (hiScore > 0) {
      this.add.text(W - 18, 14, `RECORD: ${hiScore} PTS`, {
        fontFamily: "Impact, Arial Black, sans-serif",
        fontSize: "20px",
        color: "#ffe44d",
        stroke: "#000000",
        strokeThickness: 5
      }).setOrigin(1, 0);
    }

    // Bottom arcade banner + tappable Start CTA button (great for Android & Desktop!)
    this.add.rectangle(W / 2, H - 56, 896, 98, 0x0b1020, 0.80)
      .setStrokeStyle(3, 0xffd447, 0.95);

    const startBtnBg = this.add.rectangle(W / 2, H - 74, 430, 44, 0xd62828, 0.95)
      .setStrokeStyle(3, 0xffe44d)
      .setInteractive({ useHandCursor: true });

    this.promptText = this.add.text(W / 2, H - 74, "PREMI INVIO O TOCCA PER INIZIARE", {
      fontFamily: "Impact, Arial Black, sans-serif",
      fontSize: "24px",
      color: "#ffe44d",
      stroke: "#000000",
      strokeThickness: 5
    }).setOrigin(0.5);

    this.tweens.add({
      targets: [startBtnBg, this.promptText],
      scaleX: 1.03,
      scaleY: 1.04,
      duration: 560,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut"
    });

    this.add.text(
      W / 2,
      H - 28,
      "WASD/Frecce (x2 Scatto)  |  J: Schiaffo  |  K: Calcio  |  L: Afferra/Lancia  |  SPAZIO: Salta  |  E: URLO!  |  P: Pausa  |  F: Schermo intero  |  T: Touch",
      {
        fontFamily: "Arial Black, Trebuchet MS, sans-serif",
        fontSize: "11.5px",
        color: "#ffffff",
        stroke: "#000000",
        strokeThickness: 3
      }
    ).setOrigin(0.5);

    // Interactive click / touch / Enter / Space / Gamepad start
    this.started = false;
    const startGame = () => {
      if (this.started) return;
      this.started = true;
      window.SFX.init();
      window.SFX.playSlap(3, 0, 1);
      this.cameras.main.flash(240, 255, 240, 150);
      this.time.delayedCall(260, () => {
        this.scene.start("Level1Scene", { levelId: "level1" });
      });
    };

    startBtnBg.on("pointerdown", () => {
      window.SFX.startBGM("menu");
      startGame();
    });

    this.input.keyboard.on("keydown-ENTER", startGame);
    this.input.keyboard.on("keydown-SPACE", startGame);
    this.input.on("pointerdown", () => {
      window.SFX.startBGM("menu");
      startGame();
    });

    this.input.keyboard.on("keydown-M", () => window.SFX.toggleMute());
    this.input.keyboard.on("keydown-F", () => {
      if (this.scale.isFullscreen) this.scale.stopFullscreen();
      else this.scale.startFullscreen();
    });

    // Gamepad start polling (safe when no gamepad connected)
    this.events.on("update", () => {
      if (this.started) return;
      if (!this.input.gamepad || this.input.gamepad.total === 0) return;
      const pad = this.input.gamepad.getPad(0);
      if (pad && (pad.A || (pad.buttons && pad.buttons[9] && pad.buttons[9].pressed))) {
        startGame();
      }
    });
  }
}

window.MenuScene = MenuScene;
