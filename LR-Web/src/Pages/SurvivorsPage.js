import React, { useCallback, useEffect, useRef, useState } from "react";

const WORLD_SIZE = 5000;
const PLAYER_SPEED = 230;
const PLAYER_RADIUS = 13;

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

function SurvivorsPage() {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const gameRef = useRef(null);
  const keysRef = useRef({});
  const lastFrameRef = useRef(0);
  const animationRef = useRef(null);
  const uiTimerRef = useRef(null);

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
  });

  const initializeGame = useCallback(() => {
    gameRef.current = {
      player: createPlayer(),
      enemies: [],
      bullets: [],
      gems: [],
      particles: [],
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
    });

    setGameOver(false);
    setLevelUp(false);
    setUpgradeChoices([]);
  }, []);

  const startGame = useCallback(() => {
    initializeGame();
    setStarted(true);
  }, [initializeGame]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      const key = e.key.toLowerCase();

      if (
        ["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)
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

  useEffect(() => {
    if (!started) return;

    const canvas = canvasRef.current;
    const container = containerRef.current;
    const ctx = canvas.getContext("2d");

    let width = 0;
    let height = 0;
    let dpr = 1;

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

    const spawnEnemy = (game) => {
      const p = game.player;

      const angle = Math.random() * Math.PI * 2;
      const spawnDistance = Math.max(width, height) * 0.65 + 150;

      const x = p.x + Math.cos(angle) * spawnDistance;
      const y = p.y + Math.sin(angle) * spawnDistance;

      const elapsed = game.elapsed;

      const enemy = {
        id: game.enemyId++,
        x: Math.max(20, Math.min(WORLD_SIZE - 20, x)),
        y: Math.max(20, Math.min(WORLD_SIZE - 20, y)),
        radius: 12 + Math.random() * 5,
        health: 35 + elapsed * 0.6,
        maxHealth: 35 + elapsed * 0.6,
        speed: 45 + Math.min(55, elapsed * 0.15),
        damage: 10,
        attackCooldown: 0,
        color: "#dc322f",
      };

      game.enemies.push(enemy);
    };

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

      const angle = Math.atan2(target.y - p.y, target.x - p.x);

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

    const update = (dt) => {
      const game = gameRef.current;
      if (!game || game.paused || game.gameOver) return;

      const p = game.player;
      const keys = keysRef.current;

      game.elapsed += dt;

      let dx = 0;
      let dy = 0;

      if (keys.w || keys.arrowup) dy -= 1;
      if (keys.s || keys.arrowdown) dy += 1;
      if (keys.a || keys.arrowleft) dx -= 1;
      if (keys.d || keys.arrowright) dx += 1;

      const length = Math.hypot(dx, dy) || 1;

      p.x += (dx / length) * p.speed * dt;
      p.y += (dy / length) * p.speed * dt;

      p.x = Math.max(p.radius, Math.min(WORLD_SIZE - p.radius, p.x));
      p.y = Math.max(p.radius, Math.min(WORLD_SIZE - p.radius, p.y));

      p.attackCooldown -= dt;

      if (p.attackCooldown <= 0) {
        shoot(game);
        p.attackCooldown = p.fireRate;
      }

      game.spawnTimer -= dt;

      const spawnRate = Math.max(0.22, 0.9 - game.elapsed * 0.006);

      if (game.spawnTimer <= 0) {
        spawnEnemy(game);

        if (game.elapsed > 30 && Math.random() < 0.35) {
          spawnEnemy(game);
        }

        game.spawnTimer = spawnRate;
      }

      for (const enemy of game.enemies) {
        const angle = Math.atan2(p.y - enemy.y, p.x - enemy.x);

        enemy.x += Math.cos(angle) * enemy.speed * dt;
        enemy.y += Math.sin(angle) * enemy.speed * dt;

        enemy.attackCooldown -= dt;

        if (distance(p, enemy) < p.radius + enemy.radius) {
          if (enemy.attackCooldown <= 0) {
            p.health -= enemy.damage;
            enemy.attackCooldown = 0.75;

            if (p.health <= 0) {
              p.health = 0;
              game.gameOver = true;
              setGameOver(true);
            }
          }
        }
      }

      for (const bullet of game.bullets) {
        bullet.x += bullet.vx * dt;
        bullet.y += bullet.vy * dt;
        bullet.life -= dt;

        for (const enemy of game.enemies) {
          if (enemy.health <= 0) continue;

          if (distance(bullet, enemy) < bullet.radius + enemy.radius) {
            enemy.health -= bullet.damage;
            bullet.life = 0;

            if (enemy.health <= 0) {
              game.kills++;
              addGem(game, enemy.x, enemy.y);
            }

            break;
          }
        }
      }

      game.bullets = game.bullets.filter((b) => b.life > 0);

      game.enemies = game.enemies.filter((e) => e.health > 0);

      for (const gem of game.gems) {
        const d = distance(p, gem);

        if (d < p.magnet) {
          const angle = Math.atan2(p.y - gem.y, p.x - gem.x);
          const speed = 180 + Math.max(0, p.magnet - d) * 1.8;

          gem.x += Math.cos(angle) * speed * dt;
          gem.y += Math.sin(angle) * speed * dt;
        }

        if (d < p.radius + gem.radius + 5) {
          gem.collected = true;
          addXp(game, gem.xp);
        }
      }

      game.gems = game.gems.filter((g) => !g.collected);

      setUi({
        health: p.health,
        maxHealth: p.maxHealth,
        xp: p.xp,
        nextXp: p.nextXp,
        level: p.level,
        kills: game.kills,
        time: game.elapsed,
      });
    };

    const draw = () => {
      const game = gameRef.current;
      if (!game) return;

      const p = game.player;

      const cameraX = p.x - width / 2;
      const cameraY = p.y - height / 2;

      ctx.clearRect(0, 0, width, height);

      ctx.fillStyle = "#002b36";
      ctx.fillRect(0, 0, width, height);

      // World grid
      ctx.strokeStyle = "rgba(131,148,150,0.13)";
      ctx.lineWidth = 1;

      const gridSize = 80;

      const startX = -((cameraX % gridSize) + gridSize) % gridSize;
      const startY = -((cameraY % gridSize) + gridSize) % gridSize;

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

      // XP gems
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

      // Enemies
      for (const enemy of game.enemies) {
        const x = enemy.x - cameraX;
        const y = enemy.y - cameraY;

        ctx.fillStyle = enemy.color;
        ctx.beginPath();
        ctx.arc(x, y, enemy.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#073642";
        ctx.fillRect(x - 16, y - enemy.radius - 9, 32, 4);

        ctx.fillStyle = "#2aa198";
        ctx.fillRect(
          x - 16,
          y - enemy.radius - 9,
          32 * Math.max(0, enemy.health / enemy.maxHealth),
          4
        );
      }

      // Projectiles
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

      // Player
      ctx.fillStyle = "#268bd2";
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, p.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#fdf6e3";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Player facing marker
      ctx.fillStyle = "#fdf6e3";
      ctx.beginPath();
      ctx.arc(width / 2 + 5, height / 2 - 4, 3, 0, Math.PI * 2);
      ctx.fill();

      // World boundary indicator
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
      const dt = Math.min((timestamp - lastFrameRef.current) / 1000 || 0, 0.05);
      lastFrameRef.current = timestamp;

      update(dt);
      draw();

      animationRef.current = requestAnimationFrame(frame);
    };

    lastFrameRef.current = performance.now();
    animationRef.current = requestAnimationFrame(frame);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(animationRef.current);
    };
  }, [started]);

  useEffect(() => {
    if (!started) return;

    uiTimerRef.current = setInterval(() => {
      const game = gameRef.current;
      if (!game) return;

      setUi({
        health: game.player.health,
        maxHealth: game.player.maxHealth,
        xp: game.player.xp,
        nextXp: game.player.nextXp,
        level: game.player.level,
        kills: game.kills,
        time: game.elapsed,
      });
    }, 1000);

    return () => clearInterval(uiTimerRef.current);
  }, [started]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <main className="survivors-page">
      <style>{`
        .survivors-page {
          --base: #002b36;
          --panel: #073642;
          --text: #eee8d5;
          --muted: #93a1a1;
          --blue: #268bd2;
          --green: #859900;
          --red: #dc322f;
          background: var(--base);
          color: var(--text);
          width: 100%;
          height: 100vh;
          height: 100dvh;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          font-family: system-ui, sans-serif;
          box-sizing: border-box;
        }

        .survivors-page * {
          box-sizing: border-box;
        }

        .survivors-header {
          flex: 0 0 auto;
          min-height: 48px;
          padding: 8px 16px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          background: var(--panel);
          border-bottom: 1px solid rgba(147,161,161,0.2);
        }

        .survivors-title {
          font-size: clamp(15px, 2vw, 22px);
          font-weight: 700;
          letter-spacing: 1px;
        }

        .survivors-stats {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: clamp(8px, 2vw, 22px);
          font-size: clamp(11px, 1.5vw, 14px);
          color: var(--muted);
        }

        .survivors-stats strong {
          color: var(--text);
        }

        .survivors-arena {
          position: relative;
          flex: 1 1 auto;
          min-height: 0;
          width: 100%;
          overflow: hidden;
        }

        .survivors-canvas {
          position: absolute;
          inset: 0;
          display: block;
          width: 100%;
          height: 100%;
        }

        .survivors-hud {
          position: absolute;
          z-index: 2;
          left: 12px;
          top: 12px;
          width: min(230px, 40vw);
          pointer-events: none;
        }

        .survivors-health-label {
          font-size: 12px;
          display: flex;
          justify-content: space-between;
          margin-bottom: 5px;
          text-shadow: 0 1px 3px black;
        }

        .survivors-bar {
          width: 100%;
          height: 12px;
          background: rgba(0,0,0,0.5);
          border: 1px solid rgba(255,255,255,0.2);
          overflow: hidden;
          border-radius: 8px;
        }

        .survivors-bar-fill {
          height: 100%;
          background: var(--red);
          transition: width 0.12s linear;
        }

        .survivors-xp {
          margin-top: 8px;
          height: 8px;
        }

        .survivors-xp .survivors-bar-fill {
          background: var(--blue);
        }

        .survivors-help {
          position: absolute;
          bottom: 12px;
          left: 12px;
          z-index: 2;
          color: var(--muted);
          font-size: 12px;
          background: rgba(0,43,54,0.75);
          padding: 6px 10px;
          border-radius: 6px;
          pointer-events: none;
        }

        .survivors-overlay {
          position: absolute;
          inset: 0;
          z-index: 5;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          background: rgba(0,20,25,0.78);
          overflow: auto;
        }

        .survivors-modal {
          width: min(460px, 100%);
          background: var(--panel);
          border: 1px solid rgba(147,161,161,0.35);
          border-radius: 12px;
          padding: clamp(18px, 4vw, 30px);
          text-align: center;
          box-shadow: 0 20px 60px rgba(0,0,0,0.35);
        }

        .survivors-modal h1 {
          margin: 0 0 10px;
          font-size: clamp(24px, 5vw, 36px);
        }

        .survivors-modal p {
          color: var(--muted);
          line-height: 1.5;
        }

        .survivors-button {
          border: 0;
          border-radius: 8px;
          padding: 12px 20px;
          background: var(--blue);
          color: white;
          font-weight: 700;
          font-size: 15px;
          cursor: pointer;
          transition: filter 0.15s, transform 0.15s;
        }

        .survivors-button:hover {
          filter: brightness(1.15);
          transform: translateY(-1px);
        }

        .survivors-upgrades {
          display: grid;
          grid-template-columns: 1fr;
          gap: 10px;
          margin-top: 20px;
        }

        .survivors-upgrade {
          text-align: left;
          background: #002b36;
          color: var(--text);
          border: 1px solid rgba(147,161,161,0.3);
          border-radius: 8px;
          padding: 14px;
          cursor: pointer;
        }

        .survivors-upgrade:hover {
          border-color: var(--blue);
          background: #094654;
        }

        .survivors-upgrade strong {
          display: block;
          margin-bottom: 5px;
        }

        .survivors-upgrade span {
          color: var(--muted);
          font-size: 13px;
        }

        @media (max-width: 480px) {
          .survivors-header {
            padding: 7px 10px;
          }

          .survivors-stats {
            gap: 8px;
          }

          .survivors-help {
            font-size: 10px;
            bottom: 8px;
            left: 8px;
          }
        }
      `}</style>

      <header className="survivors-header">
        <div className="survivors-title">SURVIVORS</div>

        <div className="survivors-stats">
          <span>LV <strong>{ui.level}</strong></span>
          <span>Kills <strong>{ui.kills}</strong></span>
          <span>Time <strong>{formatTime(ui.time)}</strong></span>
        </div>
      </header>

      <section className="survivors-arena" ref={containerRef}>
        <canvas ref={canvasRef} className="survivors-canvas" />

        {started && (
          <>
            <div className="survivors-hud">
              <div className="survivors-health-label">
                <span>Health</span>
                <strong>{Math.ceil(ui.health)} / {ui.maxHealth}</strong>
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
              <p>Enemies are automatically attacked when in range.</p>
              <button className="survivors-button" onClick={startGame}>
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
              <p>You survived for {formatTime(ui.time)}.</p>
              <p>Enemies defeated: {ui.kills}</p>

              <button className="survivors-button" onClick={startGame}>
                Try Again
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

export default SurvivorsPage;
