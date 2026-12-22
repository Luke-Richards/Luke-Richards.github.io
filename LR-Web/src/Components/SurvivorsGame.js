import React, { useCallback, useEffect, useRef, useState } from "react";
import "../CascadingStyleSheets/SurvivorsGame.css";

const WORLD_SIZE = 5000;
const PLAYER_SPEED = 230;
const PLAYER_RADIUS = 13;

const MAX_ENEMIES = 60;
const INITIAL_ENEMIES = 12;
const ENEMY_CAP_INTERVAL = 30;
const ENEMY_CAP_INCREASE = 3;

const UPGRADES = [
  {
    name: "Rapid Fire",
    description: "Attack 25% faster.",
    apply: (p) => (p.fireRate *= 0.75),
  },
  {
    name: "Heavy Projectiles",
    description: "Deal 50% more damage.",
    apply: (p) => (p.damage *= 1.5),
  },
  {
    name: "Swift Movement",
    description: "Move 20% faster.",
    apply: (p) => (p.speed *= 1.2),
  },
  {
    name: "Multishot",
    description: "Fire one additional projectile.",
    apply: (p) => (p.projectiles += 1),
  },
  {
    name: "Vitality",
    description: "Restore 30 health and increase maximum health by 20.",
    apply: (p) => {
      p.maxHealth += 20;
      p.health = Math.min(p.maxHealth, p.health + 30);
    },
  },
  {
    name: "Magnet",
    description: "Collect experience gems from further away.",
    apply: (p) => (p.magnet *= 1.6),
  },
];

function createPlayer() {
  return {
    x: WORLD_SIZE / 2,
    y: WORLD_SIZE / 2,
    radius: PLAYER_RADIUS,
    speed: PLAYER_SPEED,
    health: 100,
    maxHealth: 100,
    damage: 20,
    fireRate: 0.7,
    attackCooldown: 0,
    projectiles: 1,
    magnet: 100,
    xp: 0,
    nextXp: 10,
    level: 1,
  };
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function getEnemyCap(elapsed) {
  return Math.min(
    MAX_ENEMIES,
    INITIAL_ENEMIES +
      Math.floor(elapsed / ENEMY_CAP_INTERVAL) * ENEMY_CAP_INCREASE
  );
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);

  return `${mins.toString().padStart(2, "0")}:${secs
    .toString()
    .padStart(2, "0")}`;
}

export default function SurvivorsGame() {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const gameRef = useRef(null);
  const keysRef = useRef({});
  const lastFrameRef = useRef(0);

  const [started, setStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [levelUp, setLevelUp] = useState(false);
  const [upgradeChoices, setUpgradeChoices] = useState([]);

  const [ui, setUi] = useState({
    health: 100,
    maxHealth: 100,
    xp: 0,
    nextXp: 10,
    level: 1,
    kills: 0,
    time: 0,
    enemies: 0,
    enemyCap: INITIAL_ENEMIES,
  });

  const initializeGame = useCallback(() => {
    gameRef.current = {
      player: createPlayer(),
      enemies: [],
      bullets: [],
      gems: [],
      kills: 0,
      elapsed: 0,
      spawnTimer: 0,
      paused: false,
      gameOver: false,
      levelUp: false,
      enemyId: 0,
    };

    setUi({
      health: 100,
      maxHealth: 100,
      xp: 0,
      nextXp: 10,
      level: 1,
      kills: 0,
      time: 0,
      enemies: 0,
      enemyCap: INITIAL_ENEMIES,
    });

    setGameOver(false);
    setLevelUp(false);
    setUpgradeChoices([]);
  }, []);

  const startGame = useCallback(() => {
    initializeGame();
    setStarted(true);
  }, [initializeGame]);

  // Keyboard controls.
  useEffect(() => {
    const handleKeyDown = (e) => {
      const key = e.key.toLowerCase();

      if (
        [
          "w",
          "a",
          "s",
          "d",
          "arrowup",
          "arrowdown",
          "arrowleft",
          "arrowright",
          " ",
        ].includes(key)
      ) {
        e.preventDefault();
      }

      keysRef.current[key] = true;
    };

    const handleKeyUp = (e) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };

    const handleBlur = () => {
      keysRef.current = {};
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleBlur);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleBlur);
    };
  }, []);

  const chooseUpgrade = (upgrade) => {
    const game = gameRef.current;
    if (!game) return;

    upgrade.apply(game.player);

    game.levelUp = false;
    game.paused = false;

    setLevelUp(false);
    setUpgradeChoices([]);
  };

  // Main game loop.
  useEffect(() => {
    if (!started) return;

    const canvas = canvasRef.current;
    const container = containerRef.current;
    const ctx = canvas.getContext("2d");

    let width = 1;
    let height = 1;
    let dpr = 1;
    let animationId;

    const resize = () => {
      const rect = container.getBoundingClientRect();

      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);

      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);

      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();

    // Spawn an enemy outside the visible area.
    const spawnEnemy = (game) => {
      if (game.enemies.length >= getEnemyCap(game.elapsed)) {
        return;
      }

      const p = game.player;

      // 25% chance of spawning a brute.
      const isBrute = Math.random() < 0.25;

      const radius = isBrute
        ? 23
        : 12 + Math.random() * 5;

      const spawnDistance =
        Math.max(width, height) * 0.65 + 150;

      // Retry positions to avoid spawning inside another enemy.
      for (let attempt = 0; attempt < 15; attempt++) {
        const angle = Math.random() * Math.PI * 2;

        const x = Math.max(
          radius + 2,
          Math.min(
            WORLD_SIZE - radius - 2,
            p.x + Math.cos(angle) * spawnDistance
          )
        );

        const y = Math.max(
          radius + 2,
          Math.min(
            WORLD_SIZE - radius - 2,
            p.y + Math.sin(angle) * spawnDistance
          )
        );

        const candidate = { x, y, radius };

        const overlaps = game.enemies.some(
          (enemy) =>
            distance(candidate, enemy) <
            radius + enemy.radius + 8
        );

        if (overlaps) continue;

        const elapsed = game.elapsed;

        const health = isBrute
          ? 150 + elapsed * 1.2
          : 35 + elapsed * 0.6;

        game.enemies.push({
          id: game.enemyId++,
          x,
          y,
          radius,

          health,
          maxHealth: health,

          speed: isBrute
            ? 27 + Math.min(22, elapsed * 0.045)
            : 45 + Math.min(55, elapsed * 0.15),

          damage: isBrute ? 18 : 10,
          xp: isBrute ? 5 : 1,

          isBrute,
          attackCooldown: 0,

          color: isBrute ? "#cb4b16" : "#dc322f",
        });

        return;
      }
    };

    // Automatically target the closest enemy.
    const shoot = (game) => {
      const p = game.player;

      if (game.enemies.length === 0) return;

      let target = null;
      let bestDistance = Infinity;

      for (const enemy of game.enemies) {
        const d = distance(p, enemy);

        if (d < bestDistance) {
          bestDistance = d;
          target = enemy;
        }
      }

      if (!target) return;

      const angle = Math.atan2(
        target.y - p.y,
        target.x - p.x
      );

      const count = p.projectiles;
      const spread = count > 1 ? 0.16 : 0;

      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * spread;
        const a = angle + offset;

        game.bullets.push({
          x: p.x,
          y: p.y,
          vx: Math.cos(a) * 550,
          vy: Math.sin(a) * 550,
          radius: 5,
          damage: p.damage,
          life: 1.4,
        });
      }
    };

    const addGem = (game, x, y, amount = 1) => {
      game.gems.push({
        x,
        y,
        radius: 7,
        xp: amount,
        collected: false,
      });
    };

    const addXp = (game, amount) => {
      const p = game.player;

      p.xp += amount;

      if (p.xp >= p.nextXp) {
        p.xp -= p.nextXp;
        p.level++;

        p.nextXp = Math.floor(p.nextXp * 1.35 + 5);

        game.paused = true;
        game.levelUp = true;

        const choices = [...UPGRADES]
          .sort(() => Math.random() - 0.5)
          .slice(0, 3);

        setUpgradeChoices(choices);
        setLevelUp(true);
      }
    };

    // Update game state.
    const update = (dt) => {
      const game = gameRef.current;

      if (!game || game.paused || game.gameOver) return;

      const p = game.player;
      const keys = keysRef.current;

      game.elapsed += dt;

      // Movement.
      let dx = 0;
      let dy = 0;

      if (keys.w || keys.arrowup) dy -= 1;
      if (keys.s || keys.arrowdown) dy += 1;
      if (keys.a || keys.arrowleft) dx -= 1;
      if (keys.d || keys.arrowright) dx += 1;

      const movementLength = Math.hypot(dx, dy) || 1;

      p.x += (dx / movementLength) * p.speed * dt;
      p.y += (dy / movementLength) * p.speed * dt;

      p.x = Math.max(
        p.radius,
        Math.min(WORLD_SIZE - p.radius, p.x)
      );

      p.y = Math.max(
        p.radius,
        Math.min(WORLD_SIZE - p.radius, p.y)
      );

      // Automatic attacks.
      p.attackCooldown -= dt;

      if (p.attackCooldown <= 0) {
        shoot(game);
        p.attackCooldown = p.fireRate;
      }

      // Enemy spawning.
      game.spawnTimer -= dt;

      const spawnRate = Math.max(
        0.22,
        0.9 - game.elapsed * 0.006
      );

      if (game.spawnTimer <= 0) {
        spawnEnemy(game);
        game.spawnTimer = spawnRate;
      }

      // Enemy movement and contact damage.
      for (const enemy of game.enemies) {
        const angle = Math.atan2(
          p.y - enemy.y,
          p.x - enemy.x
        );

        enemy.x += Math.cos(angle) * enemy.speed * dt;
        enemy.y += Math.sin(angle) * enemy.speed * dt;

        enemy.attackCooldown -= dt;

        if (
          distance(p, enemy) <
            p.radius + enemy.radius &&
          enemy.attackCooldown <= 0
        ) {
          p.health -= enemy.damage;
          enemy.attackCooldown = 0.75;

          if (p.health <= 0) {
            p.health = 0;
            game.gameOver = true;
            setGameOver(true);
          }
        }
      }

      // Enemy separation. Prevents enemies from stacking.
      // This runs independently of their movement.
      for (let i = 0; i < game.enemies.length; i++) {
        for (let j = i + 1; j < game.enemies.length; j++) {
          const a = game.enemies[i];
          const b = game.enemies[j];

          let vx = b.x - a.x;
          let vy = b.y - a.y;

          let d = Math.hypot(vx, vy);

          const minDistance = a.radius + b.radius + 2;

          if (d >= minDistance) continue;

          if (d === 0) {
            vx = 1;
            vy = 0;
            d = 1;
          }

          const push = (minDistance - d) * 0.5;

          const nx = vx / d;
          const ny = vy / d;

          a.x -= nx * push;
          a.y -= ny * push;

          b.x += nx * push;
          b.y += ny * push;
        }
      }

      // Projectile movement and collision.
      for (const bullet of game.bullets) {
        bullet.x += bullet.vx * dt;
        bullet.y += bullet.vy * dt;
        bullet.life -= dt;

        for (const enemy of game.enemies) {
          if (enemy.health <= 0) continue;

          if (
            distance(bullet, enemy) <
            bullet.radius + enemy.radius
          ) {
            enemy.health -= bullet.damage;
            bullet.life = 0;

            if (enemy.health <= 0) {
              game.kills++;

              // Brutes drop 5 XP, regular enemies drop 1.
              addGem(game, enemy.x, enemy.y, enemy.xp);
            }

            break;
          }
        }
      }

      game.bullets = game.bullets.filter(
        (bullet) => bullet.life > 0
      );

      game.enemies = game.enemies.filter(
        (enemy) => enemy.health > 0
      );

      // XP collection.
      for (const gem of game.gems) {
        const d = distance(p, gem);

        if (d < p.magnet) {
          const angle = Math.atan2(
            p.y - gem.y,
            p.x - gem.x
          );

          const speed =
            180 + Math.max(0, p.magnet - d) * 1.8;

          gem.x += Math.cos(angle) * speed * dt;
          gem.y += Math.sin(angle) * speed * dt;
        }

        if (d < p.radius + gem.radius + 5) {
          gem.collected = true;
          addXp(game, gem.xp);
        }
      }

      game.gems = game.gems.filter(
        (gem) => !gem.collected
      );
    };

    // Draw the brute's angry face.
    const drawAngryFace = (x, y, radius) => {
      ctx.save();

      ctx.strokeStyle = "#2b160f";
      ctx.fillStyle = "#2b160f";
      ctx.lineWidth = Math.max(2, radius * 0.11);
      ctx.lineCap = "round";

      // Eyebrows.
      ctx.beginPath();

      ctx.moveTo(
        x - radius * 0.55,
        y - radius * 0.32
      );

      ctx.lineTo(
        x - radius * 0.12,
        y - radius * 0.18
      );

      ctx.moveTo(
        x + radius * 0.12,
        y - radius * 0.18
      );

      ctx.lineTo(
        x + radius * 0.55,
        y - radius * 0.32
      );

      ctx.stroke();

      // Eyes.
      ctx.beginPath();

      ctx.arc(
        x - radius * 0.29,
        y - radius * 0.02,
        radius * 0.07,
        0,
        Math.PI * 2
      );

      ctx.arc(
        x + radius * 0.29,
        y - radius * 0.02,
        radius * 0.07,
        0,
        Math.PI * 2
      );

      ctx.fill();

      // Angry frown.
      ctx.beginPath();

      ctx.arc(
        x,
        y + radius * 0.48,
        radius * 0.28,
        Math.PI * 1.15,
        Math.PI * 1.85
      );

      ctx.stroke();

      ctx.restore();
    };

    // Rendering.
    const draw = () => {
      const game = gameRef.current;

      if (!game) return;

      const p = game.player;

      // Camera follows player.
      const cameraX = p.x - width / 2;
      const cameraY = p.y - height / 2;

      ctx.clearRect(0, 0, width, height);

      ctx.fillStyle = "#002b36";
      ctx.fillRect(0, 0, width, height);

      // World grid.
      ctx.strokeStyle = "rgba(131,148,150,0.13)";
      ctx.lineWidth = 1;

      const gridSize = 80;

      const startX =
        -((cameraX % gridSize) + gridSize) % gridSize;

      const startY =
        -((cameraY % gridSize) + gridSize) % gridSize;

      for (let x = startX; x < width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }

      for (let y = startY; y < height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // XP gems.
      for (const gem of game.gems) {
        const x = gem.x - cameraX;
        const y = gem.y - cameraY;

        ctx.fillStyle = "#b58900";

        ctx.beginPath();
        ctx.arc(x, y, gem.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "#fdf6e3";
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Enemies.
      for (const enemy of game.enemies) {
        const x = enemy.x - cameraX;
        const y = enemy.y - cameraY;

        ctx.fillStyle = enemy.color;

        ctx.beginPath();
        ctx.arc(x, y, enemy.radius, 0, Math.PI * 2);
        ctx.fill();

        // Brutes get their own face and larger health bar.
        if (enemy.isBrute) {
          drawAngryFace(x, y, enemy.radius);
        }

        const barWidth = enemy.isBrute ? 42 : 32;

        ctx.fillStyle = "#073642";

        ctx.fillRect(
          x - barWidth / 2,
          y - enemy.radius - 9,
          barWidth,
          4
        );

        ctx.fillStyle = "#2aa198";

        ctx.fillRect(
          x - barWidth / 2,
          y - enemy.radius - 9,
          barWidth *
            Math.max(0, enemy.health / enemy.maxHealth),
          4
        );
      }

      // Projectiles.
      for (const bullet of game.bullets) {
        ctx.fillStyle = "#cb4b16";

        ctx.beginPath();

        ctx.arc(
          bullet.x - cameraX,
          bullet.y - cameraY,
          bullet.radius,
          0,
          Math.PI * 2
        );

        ctx.fill();
      }

      // Player.
      ctx.fillStyle = "#268bd2";

      ctx.beginPath();
      ctx.arc(width / 2, height / 2, p.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#fdf6e3";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Player facing marker.
      ctx.fillStyle = "#fdf6e3";

      ctx.beginPath();
      ctx.arc(width / 2 + 5, height / 2 - 4, 3, 0, Math.PI * 2);
      ctx.fill();

      // World boundary.
      ctx.strokeStyle = "rgba(220,50,47,0.5)";
      ctx.lineWidth = 4;

      ctx.strokeRect(
        -cameraX,
        -cameraY,
        WORLD_SIZE,
        WORLD_SIZE
      );
    };

    const frame = (timestamp) => {
      const dt = Math.min(
        (timestamp - lastFrameRef.current) / 1000 || 0,
        0.05
      );

      lastFrameRef.current = timestamp;

      update(dt);
      draw();

      animationId = requestAnimationFrame(frame);
    };

    lastFrameRef.current = performance.now();
    animationId = requestAnimationFrame(frame);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(animationId);
    };
  }, [started]);

  // Update React HUD periodically.
  useEffect(() => {
    if (!started) return;

    const interval = setInterval(() => {
      const game = gameRef.current;

      if (!game) return;

      const p = game.player;

      setUi({
        health: p.health,
        maxHealth: p.maxHealth,
        xp: p.xp,
        nextXp: p.nextXp,
        level: p.level,
        kills: game.kills,
        time: game.elapsed,
        enemies: game.enemies.length,
        enemyCap: getEnemyCap(game.elapsed),
      });
    }, 200);

    return () => clearInterval(interval);
  }, [started]);

  return (
    <main className="survivors-page">

      <header className="survivors-header">

        <div className="survivors-header-left">

          <a
            className="survivors-home-button"
            href="/"
            aria-label="Return to home page"
          >
            ← Home
          </a>

          <div className="survivors-title">
            SURVIVORS
          </div>

        </div>

        <div className="survivors-stats">

          <span>
            LV <strong>{ui.level}</strong>
          </span>

          <span>
            Kills <strong>{ui.kills}</strong>
          </span>

          <span>
            Enemies{" "}
            <strong>
              {ui.enemies}/{ui.enemyCap}
            </strong>
          </span>

          <span>
            Time <strong>{formatTime(ui.time)}</strong>
          </span>

        </div>

      </header>

      <section
        className="survivors-arena"
        ref={containerRef}
      >

        <canvas
          ref={canvasRef}
          className="survivors-canvas"
        />

        {started && (
          <>
            <div className="survivors-hud">

              <div className="survivors-health-label">
                <span>Health</span>

                <strong>
                  {Math.ceil(ui.health)} / {ui.maxHealth}
                </strong>
              </div>

              <div className="survivors-bar">
                <div
                  className="survivors-bar-fill"
                  style={{
                    width: `${(ui.health / ui.maxHealth) * 100}%`,
                  }}
                />
              </div>

              <div className="survivors-bar survivors-xp">
                <div
                  className="survivors-bar-fill"
                  style={{
                    width: `${(ui.xp / ui.nextXp) * 100}%`,
                  }}
                />
              </div>

            </div>

            <div className="survivors-help">
              Move: WASD / Arrow Keys
            </div>
          </>
        )}

        {!started && (
          <div className="survivors-overlay">
            <div className="survivors-modal">

              <h1>Survivors</h1>

              <p>
                Survive the endless enemy waves. Move, collect XP,
                level up, and build your character.
              </p>

              <p>
                Enemies are automatically attacked when in range.
              </p>

              <button
                className="survivors-button"
                onClick={startGame}
              >
                Start Game
              </button>

            </div>
          </div>
        )}

        {levelUp && (
          <div className="survivors-overlay">
            <div className="survivors-modal">

              <h1>Level Up!</h1>

              <p>Choose an upgrade.</p>

              <div className="survivors-upgrades">

                {upgradeChoices.map((upgrade) => (
                  <button
                    className="survivors-upgrade"
                    key={upgrade.name}
                    onClick={() => chooseUpgrade(upgrade)}
                  >
                    <strong>{upgrade.name}</strong>
                    <span>{upgrade.description}</span>
                  </button>
                ))}

              </div>

            </div>
          </div>
        )}

        {gameOver && (
          <div className="survivors-overlay">
            <div className="survivors-modal">

              <h1>Game Over</h1>

              <p>
                You survived for {formatTime(ui.time)}.
              </p>

              <p>
                Enemies defeated: {ui.kills}
              </p>

              <button
                className="survivors-button"
                onClick={startGame}
              >
                Try Again
              </button>

            </div>
          </div>
        )}

      </section>
    </main>
  );
}
