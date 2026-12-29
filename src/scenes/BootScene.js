// ============================================================================
// BootScene — Loads all 53 pre-packed pixel-art textures (file:// & HTTP safe!)
// ============================================================================

class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: "BootScene" });
  }

  create() {
    const W = window.GAME_CONFIG.WIDTH;
    const H = window.GAME_CONFIG.HEIGHT;

    this.add.rectangle(W / 2, H / 2, W, H, 0x101524);
    this.add.text(W / 2, H / 2 - 26, "YOU FUCKING GOAT!", {
      fontFamily: "Impact, Arial Black, sans-serif",
      fontSize: "42px",
      color: "#ffd447",
      stroke: "#000000",
      strokeThickness: 7
    }).setOrigin(0.5);

    const statusTxt = this.add.text(W / 2, H / 2 + 26, "Caricamento pixel art di Pontida...", {
      fontFamily: "Arial Black, sans-serif",
      fontSize: "18px",
      color: "#a8c5ff"
    }).setOrigin(0.5);

    const assets = window.GAME_ASSETS || {};
    const keys = Object.keys(assets);

    if (keys.length === 0) {
      statusTxt.setText("Errore: assets_data.js non trovato!");
      return;
    }

    const pending = new Set(keys);
    let done = false;

    const finish = () => {
      if (done) return;
      done = true;
      this.textures.off("addtexture", onTex);
      this.scene.start("MenuScene");
    };

    const onTex = (key) => {
      if (!pending.has(key)) return;
      pending.delete(key);
      const loaded = keys.length - pending.size;
      if (statusTxt && statusTxt.active) {
        statusTxt.setText(`Caricamento sprite: ${loaded}/${keys.length}`);
      }
      if (pending.size === 0) {
        finish();
      }
    };

    this.textures.on("addtexture", onTex);

    keys.forEach((key) => {
      if (this.textures.exists(key)) {
        pending.delete(key);
      } else {
        this.textures.addBase64(key, assets[key]);
      }
    });

    if (pending.size === 0) {
      finish();
    }
  }
}

window.BootScene = BootScene;
