

import React, { useReducer, useEffect, useCallback } from 'react';

const GRID_SIZE = 20;

const createFood = (snake) => {
  const available = [];

  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      if (!snake.some(([sx, sy]) => sx === x && sy === y)) {
        available.push([x, y]);
      }
    }
  }

  if (available.length === 0) return null;

  return available[Math.floor(Math.random() * available.length)];
};

const initialState = {
  snake: [[10, 10], [9, 10], [8, 10]],
  direction: 'right',
  food: [14, 10],
  score: 0,
  status: 'ready'
};

const gameReducer = (state, action) => {
  switch (action.type) {
    case 'START':
      return {
        snake: [[10, 10], [9, 10], [8, 10]],
        direction: 'right',
        food: [14, 10],
        score: 0,
        status: 'playing'
      };

    case 'DIRECTION': {
      if (state.status !== 'playing') return state;

      const opposites = {
        up: 'down',
        down: 'up',
        left: 'right',
        right: 'left'
      };

      if (opposites[state.direction] === action.direction) {
        return state;
      }

      return { ...state, direction: action.direction };
    }

    case 'TICK': {
      if (state.status !== 'playing') return state;

      const [headX, headY] = state.snake[0];

      const movements = {
        up: [0, -1],
        down: [0, 1],
        left: [-1, 0],
        right: [1, 0]
      };

      const [dx, dy] = movements[state.direction];
      const newHead = [headX + dx, headY + dy];
      const [newX, newY] = newHead;

      // Wall collision
      if (
        newX < 0 ||
        newX >= GRID_SIZE ||
        newY < 0 ||
        newY >= GRID_SIZE
      ) {
        return { ...state, status: 'over' };
      }

      const eating = state.food &&
        newX === state.food[0] &&
        newY === state.food[1];

      const body = eating
        ? state.snake
        : state.snake.slice(0, -1);

      // Self collision
      if (body.some(([x, y]) => x === newX && y === newY)) {
        return { ...state, status: 'over' };
      }

      const newSnake = [newHead, ...body];

      if (eating) {
        const newScore = state.score + 10;
        const newFood = createFood(newSnake);

        return {
          ...state,
          snake: newSnake,
          food: newFood,
          score: newScore,
          status: newFood ? 'playing' : 'won'
        };
      }

      return {
        ...state,
        snake: newSnake
      };
    }

    default:
      return state;
  }
};

const SnakeGame = () => {
  const [game, dispatch] = useReducer(gameReducer, initialState);

  const speed = Math.max(
    65,
    150 - Math.floor(game.score / 50) * 15
  );

  // Game timer
  useEffect(() => {
    if (game.status !== 'playing') return;

    const interval = setInterval(() => {
      dispatch({ type: 'TICK' });
    }, speed);

    return () => clearInterval(interval);
  }, [game.status, speed]);

  const changeDirection = useCallback((direction) => {
    dispatch({ type: 'DIRECTION', direction });
  }, []);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (event) => {
      const keys = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
        w: 'up',
        W: 'up',
        s: 'down',
        S: 'down',
        a: 'left',
        A: 'left',
        d: 'right',
        D: 'right'
      };

      if (keys[event.key]) {
        event.preventDefault();
        changeDirection(keys[event.key]);
      }

      if (event.key === ' ' && game.status !== 'playing') {
        event.preventDefault();
        dispatch({ type: 'START' });
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [changeDirection, game.status]);

  const restart = () => {
    dispatch({ type: 'START' });
  };

  return (
    <div className="snake-container">

      {/* Scoreboard */}
      <div className="snake-header">
        <div className="snake-stat">
          <span>SCORE</span>
          <strong>{game.score}</strong>
        </div>

        <div className="snake-stat">
          <span>LENGTH</span>
          <strong>{game.snake.length}</strong>
        </div>

        <div className="snake-stat">
          <span>LEVEL</span>
          <strong>{1 + Math.floor(game.score / 50)}</strong>
        </div>
      </div>

      {/* Game board */}
      <div className="snake-board-wrapper">
        <div
          className="snake-board"
          role="img"
          aria-label={`Snake game board. Score: ${game.score}`}
        >
          {Array.from(
            { length: GRID_SIZE * GRID_SIZE },
            (_, i) => {
              const x = i % GRID_SIZE;
              const y = Math.floor(i / GRID_SIZE);

              const snakeIndex = game.snake.findIndex(
                ([sx, sy]) => sx === x && sy === y
              );

              const head = snakeIndex === 0;
              const body = snakeIndex > 0;

              const food = game.food &&
                game.food[0] === x &&
                game.food[1] === y;

              return (
                <div
                  key={i}
                  className={[
                    'snake-cell',
                    head ? 'snake-head' : '',
                    body ? 'snake-body' : '',
                    food ? 'snake-food' : ''
                  ].filter(Boolean).join(' ')}

                  style={
                    snakeIndex !== -1
                      ? {
                          '--snake-hue': `${(snakeIndex * 18) % 360}`
                        }
                      : undefined
                  }
                >
                  {head && (
                    <span
                      className={`snake-eyes eyes-${game.direction}`}
                    />
                  )}
                </div>
              );
            }
          )}

          {/* Game overlay */}
          {game.status !== 'playing' && (
            <div className="snake-overlay">
              <h3>
                {game.status === 'ready' && 'Ready to Play?'}
                {game.status === 'over' && 'Game Over'}
                {game.status === 'won' && 'You Won!'}
              </h3>

              <p>
                {game.status === 'ready'
                  ? 'Collect food and avoid the walls and yourself.'
                  : `You scored ${game.score} points!`}
              </p>

              <button onClick={restart}>
                {game.status === 'ready'
                  ? 'Start Game'
                  : 'Play Again'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="snake-controls">
        <div className="snake-instructions">
          <span>CONTROLS</span>
          <p>Arrow keys or WASD to move</p>
        </div>

        <div className="snake-buttons">
          <button
            onClick={() => changeDirection('up')}
            aria-label="Move up"
          >
            ▲
          </button>

          <div>
            <button
              onClick={() => changeDirection('left')}
              aria-label="Move left"
            >
              ◀
            </button>

            <button
              onClick={() => changeDirection('down')}
              aria-label="Move down"
            >
              ▼
            </button>

            <button
              onClick={() => changeDirection('right')}
              aria-label="Move right"
            >
              ▶
            </button>
          </div>
        </div>
      </div>

      <style>{`
        .snake-container {
          width: 100%;
          max-width: 550px;
          margin: 0 auto;
          padding: 24px;
          box-sizing: border-box;
          background: #eee8d5;
          border: 1px solid #d6cfbb;
          border-radius: 16px;
        }

        .snake-header {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
          margin-bottom: 20px;
        }

        .snake-stat {
          display: flex;
          flex-direction: column;
          gap: 5px;
          padding: 12px;
          background: #fdf6e3;
          border: 1px solid #d6cfbb;
          border-radius: 9px;
          text-align: center;
        }

        .snake-stat span {
          color: #839496;
          font-size: 0.7rem;
          font-weight: 700;
          letter-spacing: 1px;
        }

        .snake-stat strong {
          color: #073642;
          font-size: 1.4rem;
        }

        .snake-board-wrapper {
          width: 100%;
          padding: 8px;
          box-sizing: border-box;
          background: #073642;
          border-radius: 10px;
        }

        .snake-board {
          position: relative;
          display: grid;
          grid-template-columns: repeat(20, minmax(0, 1fr));
          grid-template-rows: repeat(20, minmax(0, 1fr));
          width: 100%;
          aspect-ratio: 1;
          overflow: hidden;
          background: #002b36;
        }

        .snake-cell {
          position: relative;
          min-width: 0;
          min-height: 0;
          border: 1px solid rgba(147, 161, 161, 0.045);
          box-sizing: border-box;
        }

        /* Rainbow snake body */
        .snake-body {
          background: hsl(var(--snake-hue), 85%, 55%);
          border: 1px solid hsl(var(--snake-hue), 85%, 40%);
          border-radius: 3px;
        }

        /* Rainbow snake head */
        .snake-head {
          z-index: 1;
          background: hsl(var(--snake-hue), 90%, 65%);
          border: 2px solid hsl(var(--snake-hue), 90%, 80%);
          border-radius: 5px;
        }

        .snake-eyes {
          position: absolute;
          inset: 0;
        }

        .snake-eyes::before,
        .snake-eyes::after {
          content: '';
          position: absolute;
          width: 3px;
          height: 3px;
          background: #073642;
          border-radius: 50%;
        }

        .eyes-right::before {
          top: 20%;
          right: 15%;
        }

        .eyes-right::after {
          bottom: 20%;
          right: 15%;
        }

        .eyes-left::before {
          top: 20%;
          left: 15%;
        }

        .eyes-left::after {
          bottom: 20%;
          left: 15%;
        }

        .eyes-up::before {
          top: 15%;
          left: 20%;
        }

        .eyes-up::after {
          top: 15%;
          right: 20%;
        }

        .eyes-down::before {
          bottom: 15%;
          left: 20%;
        }

        .eyes-down::after {
          bottom: 15%;
          right: 20%;
        }

        /* Food remains red */
        .snake-food {
          background: #dc322f;
          border: 2px solid #ff7770;
          border-radius: 50%;
          transform: scale(0.8);
        }

        .snake-overlay {
          position: absolute;
          inset: 0;
          z-index: 5;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          padding: 20px;
          background: rgba(0, 43, 54, 0.88);
          color: #fdf6e3;
          text-align: center;
        }

        .snake-overlay h3 {
          margin: 0 0 10px;
          font-size: 1.8rem;
        }

        .snake-overlay p {
          margin-bottom: 20px;
          line-height: 1.5;
        }

        .snake-overlay button {
          padding: 12px 25px;
          color: #073642;
          background: #b8cc36;
          border: none;
          border-radius: 7px;
          font-weight: 700;
          cursor: pointer;
        }

        .snake-overlay button:hover {
          background: #d3e46b;
        }

        .snake-controls {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          margin-top: 20px;
        }

        .snake-instructions span {
          color: #268bd2;
          font-size: 0.7rem;
          font-weight: 700;
          letter-spacing: 1px;
        }

        .snake-instructions p {
          margin: 5px 0 0;
          color: #657b83;
          font-size: 0.85rem;
        }

        .snake-buttons {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 5px;
        }

        .snake-buttons button {
          width: 40px;
          height: 36px;
          margin: 2px;
          color: #fdf6e3;
          background: #268bd2;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          touch-action: manipulation;
        }

        .snake-buttons button:hover {
          background: #2aa198;
        }

        .snake-buttons button:active {
          transform: scale(0.94);
        }

        @media (max-width: 480px) {
          .snake-container {
            padding: 14px;
          }

          .snake-controls {
            align-items: flex-start;
            flex-direction: column;
          }

          .snake-buttons {
            align-self: center;
          }
        }
      `}</style>
    </div>
  );
};

export default SnakeGame;

