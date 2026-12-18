

import React, { useEffect, useRef, useState } from 'react';

const UPGRADES = [
  {
    name: 'Heavy Hitter',
    description: 'Increase damage by 30%.',
    icon: '⚔️',
    apply: p => { p.damage *= 1.3; }
  },
  {
    name: 'Rapid Fire',
    description: 'Attack 25% faster.',
    icon: '⚡',
    apply: p => { p.attackSpeed *= 1.25; }
  },
  {
    name: 'Fleet Footed',
    description: 'Increase movement speed by 20%.',
    icon: '👟',
    apply: p => { p.speed *= 1.2; }
  },
  {
    name: 'Vitality',
    description: 'Increase max health by 25 and heal 25.',
    icon: '❤️',
    apply: p => {
      p.maxHealth += 25;
      p.health = Math.min(p.health + 25, p.maxHealth);
    }
  },
  {
    name: 'Long Reach',
    description: 'Increase attack range by 25%.',
    icon: '🎯',
    apply: p => { p.attackRange *= 1.25; }
  },
  {
    name: 'Regeneration',
    description: 'Restore 20 health.',
    icon: '💚',
    apply: p => {
      p.health = Math.min(p.health + 20, p.maxHealth);
    }
  }
];

const createGame = () => ({
  status: 'playing',
  time: 0,
  kills: 0,
  level: 1,
  xp: 0,
  nextXp: 10,

  player: {
    x: 0,
    y: 0,
    radius: 13,
    health: 100,
    maxHealth: 100,
    speed: 220,
    damage: 25,
    attackSpeed: 0.8,
    attackRange: 300,
    attackTimer: 0
  },

  enemies: [],
  bullets: [],
  gems: [],
  spawnTimer: 0,
  enemyDifficulty: 1
});

const distance = (a, b) =>
  Math.hypot(a.x - b.x, a.y - b.y);

const SurvivorsGame = () => {
  const canvasRef = useRef(null);
  const gameAreaRef = useRef(null);
  const gameRef = useRef(null);
  const keysRef = useRef(new Set());
  const upgradesRef = useRef([]);
  const touchRef = useRef(new Set());

  const [theater, setTheater] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  const [ui, setUi] = useState({
    health: 100,
    maxHealth: 100,
    xp: 0,
    nextXp: 10,
    level: 1,
    kills: 0,
    time: 0,
    status: 'playing',
    upgrades: []
  });

  const formatTime = seconds => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const restartGame = () => {
    gameRef.current = createGame();
    keysRef.current.clear();
    touchRef.current.clear();

    setUi({
      health: 100,
      maxHealth: 100,
      xp: 0,
      nextXp: 10,
      level: 1,
      kills: 0,
      time: 0,
      status: 'playing',
      upgrades: []
    });
  };

  const selectUpgrade = index => {
    const game = gameRef.current;
    const upgrade = upgradesRef.current[index];

    if (!game || !upgrade || game.status !== 'levelup') return;

    upgrade.apply(game.player);
    game.status = 'playing';

    setUi(prev => ({
      ...prev,
      health: game.player.health,
      maxHealth: game.player.maxHealth,
      status: 'playing',
      upgrades: []
    }));
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await gameAreaRef.current?.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (error) {
      console.error('Fullscreen failed:', error);
    }
  };

  useEffect(() => {
    const handleFullscreen = () => {
      setFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreen);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreen);
    };
  }, []);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = e => {
      const keys = [
        'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
        'w', 'a', 's', 'd', 'W', 'A', 'S', 'D'
      ];

      if (keys.includes(e.key)) {
        e.preventDefault();
        keysRef.current.add(e.key.toLowerCase());
      }
    };

    const handleKeyUp = e => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    const handleBlur = () => {
      keysRef.current.clear();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, []);

  // Main game loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');

    let animationFrame;
    let lastTime = performance.now();
    let lastUiUpdate = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;

      canvas.width = Math.max(1, rect.width * dpr);
      canvas.height = Math.max(1, rect.height * dpr);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);

    // Spawn enemies outside the camera view.
    const spawnEnemy = game => {
      const p = game.player;
      const rect = canvas.getBoundingClientRect();

      const halfW = rect.width / 2;
      const halfH = rect.height / 2;

      const angle = Math.random() * Math.PI * 2;
      const spawnDistance = Math.max(halfW, halfH) + 100;

      const x = p.x + Math.cos(angle) * spawnDistance;
      const y = p.y + Math.sin(angle) * spawnDistance;

      const difficulty = game.enemyDifficulty;

      game.enemies.push({
        x,
        y,
        radius: 10 + Math.random() * 4,
        health: 30 * difficulty,
        maxHealth: 30 * difficulty,
        speed: 45 + Math.random() * 20 + difficulty * 4,
        damage: 8,
        attackTimer: 0,
        color: Math.random() > 0.5 ? '#cb4b16' : '#dc322f'
      });
    };

    const update = dt => {
      const game = gameRef.current;
      if (!game || game.status !== 'playing') return;

      const p = game.player;
      const keys = keysRef.current;
      const touch = touchRef.current;

      game.time += dt;
      game.enemyDifficulty = 1 + game.time / 90;

      // Player movement in world coordinates.
      let dx = 0;
      let dy = 0;

      if (keys.has('w') || keys.has('arrowup') || touch.has('up')) dy--;
      if (keys.has('s') || keys.has('arrowdown') || touch.has('down')) dy++;
      if (keys.has('a') || keys.has('arrowleft') || touch.has('left')) dx--;
      if (keys.has('d') || keys.has('arrowright') || touch.has('right')) dx++;

      const magnitude = Math.hypot(dx, dy);

      if (magnitude > 0) {
        dx /= magnitude;
        dy /= magnitude;
      }

      p.x += dx * p.speed * dt;
      p.y += dy * p.speed * dt;

      // Spawn enemies around the player.
      game.spawnTimer -= dt;

      if (game.spawnTimer <= 0) {
        spawnEnemy(game);
        game.spawnTimer = Math.max(0.25, 1.2 - game.time * 0.008);
      }

      // Enemies chase the player.
      game.enemies.forEach(enemy => {
        const d = distance(p, enemy);

        if (d > 0) {
          enemy.x += ((p.x - enemy.x) / d) * enemy.speed * dt;
          enemy.y += ((p.y - enemy.y) / d) * enemy.speed * dt;
        }

        enemy.attackTimer -= dt;

        if (d < p.radius + enemy.radius && enemy.attackTimer <= 0) {
          p.health -= enemy.damage;
          enemy.attackTimer = 0.8;

          if (p.health <= 0) {
            p.health = 0;
            game.status = 'over';
          }
        }
      });

      if (game.status !== 'playing') return;

      // Automatic attacks.
      p.attackTimer -= dt;

      if (p.attackTimer <= 0 && game.enemies.length > 0) {
        let target = null;
        let closest = p.attackRange;

        game.enemies.forEach(enemy => {
          const d = distance(p, enemy);

          if (d < closest) {
            closest = d;
            target = enemy;
          }
        });

        if (target) {
          game.bullets.push({
            x: p.x,
            y: p.y,
            target,
            speed: 500,
            damage: p.damage,
            radius: 5
          });

          p.attackTimer = 1 / p.attackSpeed;
        }
      }

      // Projectile movement.
      game.bullets = game.bullets.filter(bullet => {
        if (!game.enemies.includes(bullet.target)) return false;

        const d = distance(bullet, bullet.target);

        if (d < bullet.speed * dt + bullet.target.radius) {
          bullet.target.health -= bullet.damage;

          if (bullet.target.health <= 0) {
            game.gems.push({
              x: bullet.target.x,
              y: bullet.target.y,
              radius: 6,
              value: 1
            });

            game.kills++;
          }

          return false;
        }

        if (d > 0) {
          bullet.x += ((bullet.target.x - bullet.x) / d) * bullet.speed * dt;
          bullet.y += ((bullet.target.y - bullet.y) / d) * bullet.speed * dt;
        }

        return true;
      });

      game.enemies = game.enemies.filter(enemy => enemy.health > 0);

      // Experience collection.
      game.gems = game.gems.filter(gem => {
        const d = distance(p, gem);

        if (d < p.radius + gem.radius + 5) {
          game.xp += gem.value;

          if (game.xp >= game.nextXp) {
            game.xp -= game.nextXp;
            game.level++;
            game.nextXp = Math.floor(game.nextXp * 1.4);
            game.status = 'levelup';

            upgradesRef.current = [...UPGRADES]
              .sort(() => Math.random() - 0.5)
              .slice(0, 3);

            setUi(prev => ({
              ...prev,
              health: p.health,
              maxHealth: p.maxHealth,
              xp: game.xp,
              nextXp: game.nextXp,
              level: game.level,
              kills: game.kills,
              time: game.time,
              status: 'levelup',
              upgrades: upgradesRef.current
            }));
          }

          return false;
        }

        return true;
      });
    };

    const draw = () => {
      const game = gameRef.current;
      if (!game) return;

      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      const p = game.player;

      // Camera follows the player.
      // World coordinates become screen coordinates.
      const cameraX = p.x - w / 2;
      const cameraY = p.y - h / 2;

      const screenX = x => x - cameraX;
      const screenY = y => y - cameraY;

      // Background.
      ctx.fillStyle = '#002b36';
      ctx.fillRect(0, 0, w, h);

      // Infinite world grid.
      const gridSize = 48;

      const startX = -((cameraX % gridSize) + gridSize) % gridSize;
      const startY = -((cameraY % gridSize) + gridSize) % gridSize;

      ctx.strokeStyle = 'rgba(147, 161, 161, 0.10)';
      ctx.lineWidth = 1;

      for (let x = startX; x < w; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }

      for (let y = startY; y < h; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Gems.
      game.gems.forEach(gem => {
        const x = screenX(gem.x);
        const y = screenY(gem.y);

        if (x < -20 || x > w + 20 || y < -20 || y > h + 20) return;

        ctx.beginPath();
        ctx.fillStyle = '#2aa198';
        ctx.shadowColor = '#2aa198';
        ctx.shadowBlur = 12;
        ctx.arc(x, y, gem.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      // Projectiles.
      game.bullets.forEach(bullet => {
        const x = screenX(bullet.x);
        const y = screenY(bullet.y);

        if (x < -20 || x > w + 20 || y < -20 || y > h + 20) return;

        ctx.beginPath();
        ctx.fillStyle = '#b8cc36';
        ctx.shadowColor = '#b8cc36';
        ctx.shadowBlur = 12;
        ctx.arc(x, y, bullet.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      // Enemies.
      game.enemies.forEach(enemy => {
        const x = screenX(enemy.x);
        const y = screenY(enemy.y);

        if (
          x < -40 || x > w + 40 ||
          y < -40 || y > h + 40
        ) return;

        ctx.beginPath();
        ctx.fillStyle = enemy.color;
        ctx.arc(x, y, enemy.radius, 0, Math.PI * 2);
        ctx.fill();

        // Enemy health bar.
        const barWidth = enemy.radius * 2;

        ctx.fillStyle = '#073642';
        ctx.fillRect(
          x - barWidth / 2,
          y - enemy.radius - 8,
          barWidth,
          3
        );

        ctx.fillStyle = '#dc322f';
        ctx.fillRect(
          x - barWidth / 2,
          y - enemy.radius - 8,
          barWidth * Math.max(0, enemy.health / enemy.maxHealth),
          3
        );
      });

      // Player always remains centered.
      const playerX = w / 2;
      const playerY = h / 2;

      ctx.beginPath();
      ctx.fillStyle = '#268bd2';
      ctx.shadowColor = '#268bd2';
      ctx.shadowBlur = 18;
      ctx.arc(playerX, playerY, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.beginPath();
      ctx.fillStyle = '#fdf6e3';
      ctx.arc(playerX, playerY, 4, 0, Math.PI * 2);
      ctx.fill();
    };

    const loop = now => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      update(dt);
      draw();

      const game = gameRef.current;

      if (game && now - lastUiUpdate > 150) {
        lastUiUpdate = now;

        setUi(prev => {
          if (prev.status !== game.status || game.status === 'playing') {
            return {
              ...prev,
              health: game.player.health,
              maxHealth: game.player.maxHealth,
              xp: game.xp,
              nextXp: game.nextXp,
              level: game.level,
              kills: game.kills,
              time: game.time,
              status: game.status
            };
          }

          return prev;
        });
      }

      animationFrame = requestAnimationFrame(loop);
    };

    animationFrame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
    };
  }, []);

  const healthPercent = (ui.health / ui.maxHealth) * 100;
  const xpPercent = (ui.xp / ui.nextXp) * 100;

  return (
    <div
      ref={gameAreaRef}
      className={[
        'survivors-container',
        theater ? 'survivors-theater' : '',
        fullscreen ? 'survivors-fullscreen' : ''
      ].join(' ')}
    >
      <div className="survivors-toolbar">
        <span className="survivors-toolbar-title">
          SURVIVORS
        </span>

        <div className="survivors-toolbar-buttons">
          <button onClick={() => setTheater(v => !v)}>
            {theater ? 'Exit Theater' : 'Theater Mode'}
          </button>

          <button onClick={toggleFullscreen}>
            {fullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          </button>
        </div>
      </div>

      <div className="survivors-header">
        <div className="survivors-stat">
          <span>TIME SURVIVED</span>
          <strong>{formatTime(ui.time)}</strong>
        </div>

        <div className="survivors-stat">
          <span>LEVEL</span>
          <strong>{ui.level}</strong>
        </div>

        <div className="survivors-stat">
          <span>ENEMIES DEFEATED</span>
          <strong>{ui.kills}</strong>
        </div>
      </div>

      <div className="survivors-bars">
        <div className="survivors-bar">
          <div className="survivors-bar-label">
            <span>HEALTH</span>
            <span>{Math.ceil(ui.health)} / {ui.maxHealth}</span>
          </div>

          <div className="survivors-track">
            <div
              className="survivors-health-fill"
              style={{ width: `${healthPercent}%` }}
            />
          </div>
        </div>

        <div className="survivors-bar">
          <div className="survivors-bar-label">
            <span>EXPERIENCE</span>
            <span>{ui.xp} / {ui.nextXp}</span>
          </div>

          <div className="survivors-track">
            <div
              className="survivors-xp-fill"
              style={{ width: `${xpPercent}%` }}
            />
          </div>
        </div>
      </div>

      <div className="survivors-arena">
        <canvas
          ref={canvasRef}
          className="survivors-canvas"
        />

        {ui.status === 'levelup' && (
          <div className="survivors-overlay">
            <div className="survivors-modal">
              <span className="survivors-eyebrow">LEVEL UP</span>
              <h2>Choose an Upgrade</h2>

              <div className="survivors-upgrades">
                {ui.upgrades.map((upgrade, index) => (
                  <button
                    key={upgrade.name}
                    className="survivors-upgrade"
                    onClick={() => selectUpgrade(index)}
                  >
                    <span className="upgrade-icon">{upgrade.icon}</span>
                    <strong>{upgrade.name}</strong>
                    <span>{upgrade.description}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {ui.status === 'over' && (
          <div className="survivors-overlay">
            <div className="survivors-modal">
              <span className="survivors-eyebrow">RUN COMPLETE</span>
              <h2>Game Over</h2>

              <div className="survivors-results">
                <div>
                  <span>TIME</span>
                  <strong>{formatTime(ui.time)}</strong>
                </div>

                <div>
                  <span>LEVEL</span>
                  <strong>{ui.level}</strong>
                </div>

                <div>
                  <span>KILLS</span>
                  <strong>{ui.kills}</strong>
                </div>
              </div>

              <button
                className="survivors-restart"
                onClick={restartGame}
              >
                Play Again
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="survivors-footer">
        <span>WASD / ARROW KEYS TO MOVE</span>
        <span>COLLECT XP • LEVEL UP • SURVIVE</span>
      </div>

      <style>{`
        .survivors-container {
          width: 100%;
          max-width: 1100px;
          margin: auto;
          padding: 20px;
          box-sizing: border-box;
          color: #586e75;
          background: #eee8d5;
          border: 1px solid #d6cfbb;
          border-radius: 14px;
        }

        .survivors-toolbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          margin-bottom: 20px;
        }

        .survivors-toolbar-title {
          color: #073642;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .survivors-toolbar-buttons {
          display: flex;
          gap: 8px;
        }

        .survivors-toolbar-buttons button {
          padding: 9px 14px;
          color: #fdf6e3;
          background: #073642;
          border: none;
          border-radius: 6px;
          font-size: 0.8rem;
          cursor: pointer;
        }

        .survivors-toolbar-buttons button:hover {
          background: #268bd2;
        }

        .survivors-header {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
          margin-bottom: 16px;
        }

        .survivors-stat {
          display: flex;
          flex-direction: column;
          gap: 6px;
          padding: 12px;
          text-align: center;
          background: #fdf6e3;
          border: 1px solid #d6cfbb;
          border-radius: 8px;
        }

        .survivors-stat span,
        .survivors-bar-label {
          color: #839496;
          font-size: 0.7rem;
          font-weight: 700;
          letter-spacing: 1px;
        }

        .survivors-stat strong {
          color: #073642;
          font-size: 1.4rem;
        }

        .survivors-bars {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 15px;
          margin-bottom: 16px;
        }

        .survivors-bar-label {
          display: flex;
          justify-content: space-between;
          margin-bottom: 7px;
        }

        .survivors-track {
          height: 10px;
          overflow: hidden;
          background: #d6cfbb;
          border-radius: 10px;
        }

        .survivors-health-fill,
        .survivors-xp-fill {
          height: 100%;
          border-radius: 10px;
          transition: width 0.15s linear;
        }

        .survivors-health-fill {
          background: #dc322f;
        }

        .survivors-xp-fill {
          background: #268bd2;
        }

        .survivors-arena {
          position: relative;
          width: 100%;
          overflow: hidden;
          background: #002b36;
          border: 4px solid #073642;
          border-radius: 8px;
          box-sizing: border-box;
        }

        .survivors-canvas {
          display: block;
          width: 100%;
          height: clamp(400px, 65vh, 750px);
        }

        .survivors-overlay {
          position: absolute;
          inset: 0;
          z-index: 10;
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 15px;
          background: rgba(0, 43, 54, 0.88);
          overflow-y: auto;
        }

        .survivors-modal {
          width: 100%;
          max-width: 650px;
          text-align: center;
          color: #fdf6e3;
        }

        .survivors-eyebrow {
          color: #2aa198;
          font-size: 0.75rem;
          font-weight: 700;
          letter-spacing: 2px;
        }

        .survivors-modal h2 {
          margin: 10px 0;
          font-size: clamp(1.5rem, 4vw, 2.2rem);
        }

        .survivors-upgrades {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
          margin-top: 25px;
        }

        .survivors-upgrade {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          min-height: 150px;
          padding: 16px 10px;
          color: #073642;
          background: #fdf6e3;
          border: 2px solid transparent;
          border-radius: 10px;
          cursor: pointer;
        }

        .survivors-upgrade:hover {
          transform: translateY(-4px);
          border-color: #2aa198;
        }

        .survivors-upgrade > span:last-child {
          color: #657b83;
          font-size: 0.8rem;
          line-height: 1.5;
        }

        .upgrade-icon {
          font-size: 2rem;
        }

        .survivors-results {
          display: flex;
          justify-content: center;
          gap: 35px;
          margin: 30px 0;
        }

        .survivors-results div {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .survivors-results span {
          color: #93a1a1;
          font-size: 0.7rem;
        }

        .survivors-results strong {
          font-size: 1.5rem;
        }

        .survivors-restart {
          padding: 13px 30px;
          color: #073642;
          background: #b8cc36;
          border: none;
          border-radius: 7px;
          font-size: 1rem;
          font-weight: 700;
          cursor: pointer;
        }

        .survivors-footer {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          margin-top: 16px;
          color: #839496;
          font-size: 0.7rem;
          font-weight: 700;
          letter-spacing: 1px;
        }

        /* Theater mode */
        .survivors-theater {
          max-width: 100%;
          border-radius: 0;
        }

        .survivors-theater .survivors-canvas {
          height: 80vh;
        }

        /* Browser fullscreen */
        .survivors-container:fullscreen {
          width: 100%;
          height: 100%;
          max-width: none;
          margin: 0;
          padding: 20px;
          overflow-y: auto;
          background: #fdf6e3;
          border: none;
          border-radius: 0;
        }

        .survivors-container:fullscreen .survivors-arena {
          flex: 1;
        }

        .survivors-container:fullscreen .survivors-canvas {
          height: calc(100vh - 220px);
        }

        @media (max-width: 600px) {
          .survivors-container {
            padding: 12px;
          }

          .survivors-toolbar {
            flex-direction: column;
            align-items: stretch;
          }

          .survivors-toolbar-buttons button {
            flex: 1;
          }

          .survivors-header {
            gap: 6px;
          }

          .survivors-stat {
            padding: 8px 4px;
          }

          .survivors-stat span {
            font-size: 0.55rem;
          }

          .survivors-stat strong {
            font-size: 1.1rem;
          }

          .survivors-bars {
            grid-template-columns: 1fr;
          }

          .survivors-upgrades {
            grid-template-columns: 1fr;
            gap: 8px;
            margin-top: 12px;
          }

          .survivors-upgrade {
            flex-direction: row;
            min-height: auto;
            text-align: left;
          }

          .upgrade-icon {
            font-size: 1.5rem;
          }

          .survivors-footer {
            flex-direction: column;
          }
        }
      `}</style>
    </div>
  );
};

export default SurvivorsGame;
