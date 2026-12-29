// ============================================================================
// YOU FUCKING GOAT! — Phaser 3 Entry Point
// ============================================================================

window.addEventListener("load", () => {
  const cfg = window.GAME_CONFIG;

  const phaserConfig = {
    type: Phaser.AUTO,
    parent: "game-wrap",
    width: cfg.WIDTH,
    height: cfg.HEIGHT,
    backgroundColor: "#101524",
    pixelArt: true,
    antialias: false,
    fps: { target: cfg.FPS, forceSetTimeOut: false },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: cfg.WIDTH,
      height: cfg.HEIGHT
    },
    input: {
      gamepad: true
    },
    scene: [
      BootScene,
      MenuScene,
      Level1Scene,
      GameOverScene,
      VictoryScene
    ]
  };

  window.GAME = new Phaser.Game(phaserConfig);
});
