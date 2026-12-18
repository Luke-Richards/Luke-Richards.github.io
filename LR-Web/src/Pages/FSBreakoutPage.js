
import React, { useEffect, useRef, useState } from "react";

export default function Breakout() {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [status, setStatus] = useState("ready");
  const [ttsEnabled, setTtsEnabled] = useState(true);

  const speak = (word) => {
    if (!ttsEnabled || !("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(word);
    utterance.rate = 1.1;
    utterance.pitch = 1;
    utterance.volume = 1;

    window.speechSynthesis.speak(utterance);
  };

  const startGame = () => {
    const game = gameRef.current;
    if (!game) return;

    game.score = 0;
    game.lives = 3;
    game.running = true;
    game.over = false;
    game.won = false;

    game.paddle.x = game.width / 2 - game.paddle.width / 2;
    game.ball.x = game.width / 2;
    game.ball.y = game.height - 60;
    game.ball.dx = 4;
    game.ball.dy = -4;

    game.bricks = [];

    const rows = 6;
    const cols = 10;
    const padding = 6;
    const offsetTop = 65;
    const offsetLeft = 25;
    const brickWidth =
      (game.width - offsetLeft * 2 - padding * (cols - 1)) / cols;
    const brickHeight = 22;

    const colors = [
      "#ff4757",
      "#ff6b35",
      "#ffc048",
      "#2ed573",
      "#1e90ff",
      "#a55eea",
    ];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        game.bricks.push({
          x: offsetLeft + c * (brickWidth + padding),
          y: offsetTop + r * (brickHeight + padding),
          width: brickWidth,
          height: brickHeight,
          alive: true,
          color: colors[r],
        });
      }
    }

    setScore(0);
    setLives(3);
    setStatus("playing");
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    const game = {
      width: 900,
      height: 600,
      running: false,
      over: false,
      won: false,
      score: 0,
      lives: 3,
      paddle: {
        x: 400,
        y: 550,
        width: 110,
        height: 14,
        speed: 8,
      },
      ball: {
        x: 450,
        y: 490,
        radius: 8,
        dx: 4,
        dy: -4,
      },
      bricks: [],
      keys: {},
      mouseX: null,
    };

    gameRef.current = game;

    const resize = () => {
      const rect = canvas.parentElement.getBoundingClientRect();
      const width = Math.max(320, rect.width);
      const height = Math.max(400, Math.min(650, width * 0.67));

      canvas.width = width;
      canvas.height = height;

      game.width = width;
      game.height = height;
      game.paddle.y = height - 35;

      if (!game.running) {
        game.paddle.x = width / 2 - game.paddle.width / 2;
        game.ball.x = width / 2;
        game.ball.y = height - 60;
      }
    };

    resize();
    window.addEventListener("resize", resize);

    const keyDown = (e) => {
      game.keys[e.key] = true;

      if (
        ["ArrowLeft", "ArrowRight", " "].includes(e.key)
      ) {
        e.preventDefault();
      }

      if (e.key === " " && !game.running && !game.over) {
        startGame();
      }
    };

    const keyUp = (e) => {
      game.keys[e.key] = false;
    };

    const mouseMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      game.mouseX = e.clientX - rect.left;
    };

    const touchMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      game.mouseX = e.touches[0].clientX - rect.left;
      e.preventDefault();
    };

    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    canvas.addEventListener("mousemove", mouseMove);
    canvas.addEventListener("touchmove", touchMove, {
      passive: false,
    });

    const drawRoundedRect = (x, y, w, h, radius, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
      ctx.fill();
    };

    let animationId;

    const draw = () => {
      ctx.clearRect(0, 0, game.width, game.height);

      // Background
      ctx.fillStyle = "#101322";
      ctx.fillRect(0, 0, game.width, game.height);

      // Subtle grid
      ctx.strokeStyle = "rgba(255,255,255,0.025)";
      ctx.lineWidth = 1;

      for (let x = 0; x < game.width; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, game.height);
        ctx.stroke();
      }

      for (let y = 0; y < game.height; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(game.width, y);
        ctx.stroke();
      }

      // Bricks
      for (const brick of game.bricks) {
        if (!brick.alive) continue;

        drawRoundedRect(
          brick.x,
          brick.y,
          brick.width,
          brick.height,
          4,
          brick.color
        );

        ctx.fillStyle = "rgba(255,255,255,0.18)";
        ctx.fillRect(
          brick.x + 3,
          brick.y + 3,
          brick.width - 6,
          3
        );
      }

      // Paddle
      drawRoundedRect(
        game.paddle.x,
        game.paddle.y,
        game.paddle.width,
        game.paddle.height,
        7,
        "#e0e7ff"
      );

      // Ball
      ctx.beginPath();
      ctx.arc(
        game.ball.x,
        game.ball.y,
        game.ball.radius,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = "#7c5cff";
      ctx.shadowBlur = 18;
      ctx.fill();
      ctx.shadowBlur = 0;

      if (game.running) {
        update();
      }

      animationId = requestAnimationFrame(draw);
    };

    const update = () => {
      const ball = game.ball;
      const paddle = game.paddle;

      // Paddle movement
      if (game.keys.ArrowLeft || game.keys.a) {
        paddle.x -= paddle.speed;
      }

      if (game.keys.ArrowRight || game.keys.d) {
        paddle.x += paddle.speed;
      }

      if (game.mouseX !== null) {
        paddle.x = game.mouseX - paddle.width / 2;
      }

      paddle.x = Math.max(
        0,
        Math.min(game.width - paddle.width, paddle.x)
      );

      // Ball movement
      ball.x += ball.dx;
      ball.y += ball.dy;

      // Wall collision
      if (ball.x - ball.radius < 0) {
        ball.x = ball.radius;
        ball.dx *= -1;
      }

      if (ball.x + ball.radius > game.width) {
        ball.x = game.width - ball.radius;
        ball.dx *= -1;
      }

      if (ball.y - ball.radius < 0) {
        ball.y = ball.radius;
        ball.dy *= -1;
      }

      // Paddle collision
      if (
        ball.dy > 0 &&
        ball.y + ball.radius >= paddle.y &&
        ball.y - ball.radius <= paddle.y + paddle.height &&
        ball.x >= paddle.x &&
        ball.x <= paddle.x + paddle.width
      ) {
        ball.dy = -Math.abs(ball.dy);

        // Change angle based on impact position
        const hit =
          (ball.x - (paddle.x + paddle.width / 2)) /
          (paddle.width / 2);

        ball.dx = hit * 5;
      }

      // Brick collision
      for (const brick of game.bricks) {
        if (!brick.alive) continue;

        if (
          ball.x + ball.radius > brick.x &&
          ball.x - ball.radius < brick.x + brick.width &&
          ball.y + ball.radius > brick.y &&
          ball.y - ball.radius < brick.y + brick.height
        ) {
          brick.alive = false;
          ball.dy *= -1;

          game.score += 10;
          setScore(game.score);

          // Profanity TTS every time a brick is destroyed
          speak(Math.random() < 0.5 ? "shit" : "fuck");

          break;
        }
      }

      // Ball lost
      if (ball.y > game.height) {
        game.lives--;
        setLives(game.lives);

        if (game.lives <= 0) {
          game.running = false;
          game.over = true;
          setStatus("over");
        } else {
          ball.x = game.width / 2;
          ball.y = game.height - 60;
          ball.dx = 4 * (Math.random() < 0.5 ? -1 : 1);
          ball.dy = -4;
        }
      }

      // Win
      if (game.bricks.every((brick) => !brick.alive)) {
        game.running = false;
        game.won = true;
        setStatus("won");
      }
    };

    draw();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      canvas.removeEventListener("mousemove", mouseMove);
      canvas.removeEventListener("touchmove", touchMove);
      window.speechSynthesis?.cancel();
    };
  }, [ttsEnabled]);

  return (
    <div
      style={{
        width: "100%",
        minHeight: "100vh",
        background: "#0b0e18",
        color: "#e0e7ff",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "24px 16px",
        boxSizing: "border-box",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <h1
        style={{
          fontSize: "clamp(28px, 5vw, 44px)",
          margin: "0 0 8px",
          fontWeight: 900,
          letterSpacing: "-2px",
        }}
      >
        BREAKOUT<span style={{ color: "#ff4757" }}>!</span>
      </h1>

      <p style={{ color: "#929bb9", marginBottom: 20 }}>
        Destroy bricks. Lose your dignity.
      </p>

      <div
        style={{
          display: "flex",
          gap: 24,
          marginBottom: 16,
          fontWeight: 700,
          fontSize: 16,
        }}
      >
        <span>
          SCORE <span style={{ color: "#ffc048" }}>{score}</span>
        </span>
        <span>
          LIVES <span style={{ color: "#ff4757" }}>{lives}</span>
        </span>
      </div>

      <div
        style={{
          width: "100%",
          maxWidth: 900,
          border: "1px solid #282d45",
          borderRadius: 12,
          overflow: "hidden",
          boxShadow: "0 0 40px rgba(124,92,255,0.12)",
        }}
      >
        <canvas
          ref={canvasRef}
          style={{
            display: "block",
            width: "100%",
            touchAction: "none",
          }}
        />
      </div>

      <div
        style={{
          marginTop: 20,
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          justifyContent: "center",
        }}
      >
        <button
          onClick={() => {
            window.speechSynthesis?.cancel();
            startGame();
          }}
          style={{
            background: "#7c5cff",
            color: "white",
            border: "none",
            padding: "12px 28px",
            borderRadius: 8,
            fontWeight: 800,
            fontSize: 15,
            cursor: "pointer",
          }}
        >
          {status === "ready" ? "START GAME" : "RESTART"}
        </button>

        <button
          onClick={() => setTtsEnabled((v) => !v)}
          style={{
            background: "#22283d",
            color: "#e0e7ff",
            border: "1px solid #383f5d",
            padding: "12px 20px",
            borderRadius: 8,
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          TTS: {ttsEnabled ? "ON 🔊" : "OFF 🔇"}
        </button>
      </div>

      {status === "over" && (
        <h2 style={{ color: "#ff4757" }}>
          GAME OVER — YOU SUCK
        </h2>
      )}

      {status === "won" && (
        <h2 style={{ color: "#2ed573" }}>
          YOU DESTROYED EVERYTHING. FUCK YEAH.
        </h2>
      )}

      <p
        style={{
          color: "#727b99",
          textAlign: "center",
          fontSize: 13,
          marginTop: 18,
        }}
      >
        Move with ← → or A / D, or use your mouse.
        <br />
        Every brick destroyed triggers a random profanity.
      </p>
    </div>
  );
}
