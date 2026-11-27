
import { useEffect, useRef, useState } from "react";
import "./App.css";

const WIDTH = 480;
const HEIGHT = 640;
const BIRD_SIZE = 42;
const PIPE_WIDTH = 75;
const PIPE_GAP = 170;

function App() {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const [status, setStatus] = useState("ready");
  const [score, setScore] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    const loadImage = (src) => {
      const img = new Image();
      img.src = src;
      return img;
    };

    const birdImg = loadImage("/bird.png");
    const pipeImg = loadImage("/pipe.png");
    const backgrounds = [
      loadImage("/background_1.png"),
      loadImage("/background_2.png"),
      loadImage("/background_3.jpg"),
      loadImage("/background_4.jpg"),
    ];

    const sounds = {
      wing: new Audio("/audio/sfx_wing.wav"),
      point: new Audio("/audio/sfx_point.wav"),
      hit: new Audio("/audio/sfx_hit.wav"),
      die: new Audio("/audio/sfx_die.wav"),
    };

    const game = {
      birdY: 280,
      velocity: 0,
      gravity: 0.38,
      pipes: [],
      score: 0,
      frame: 0,
      backgroundIndex: 0,
      running: false,
      over: false,
    };

    gameRef.current = game;

    const playSound = (name) => {
      const sound = sounds[name];
      if (sound) {
        sound.currentTime = 0;
        sound.play().catch(() => {});
      }
    };

    const resetGame = () => {
      game.birdY = 280;
      game.velocity = 0;
      game.pipes = [];
      game.score = 0;
      game.frame = 0;
      game.over = false;
      game.running = true;

      for (let i = 0; i < 3; i++) {
        addPipe(WIDTH + 150 + i * 230);
      }

      setScore(0);
      setStatus("playing");
    };

    const addPipe = (x) => {
      const topHeight = 100 + Math.random() * 250;
      game.pipes.push({
        x,
        topHeight,
        scored: false,
      });
    };

    const flap = () => {
      if (!game.running || game.over) return;
      game.velocity = -6.5;
      playSound("wing");
    };

    const handleKeyDown = (event) => {
      if (event.code === "Space" || event.code === "ArrowUp") {
        event.preventDefault();

        if (!game.running || game.over) {
          resetGame();
        } else {
          flap();
        }
      }
    };

    const handlePointerDown = () => {
      if (!game.running || game.over) {
        resetGame();
      } else {
        flap();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    canvas.addEventListener("pointerdown", handlePointerDown);

    let animationId;

    const draw = () => {
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      const bg = backgrounds[game.backgroundIndex];
      if (bg?.complete && bg.naturalWidth) {
        ctx.drawImage(bg, 0, 0, WIDTH, HEIGHT);
      } else {
        ctx.fillStyle = "#70c5ce";
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
      }

      if (game.running && !game.over) {
        game.frame++;

        game.velocity += game.gravity;
        game.birdY += game.velocity;

        if (game.frame % 500 === 0) {
          game.backgroundIndex =
            (game.backgroundIndex + 1) % backgrounds.length;
        }

        game.pipes.forEach((pipe) => {
          pipe.x -= 2.5;

          if (!pipe.scored && pipe.x + PIPE_WIDTH < 80) {
            pipe.scored = true;
            game.score++;
            setScore(game.score);
            playSound("point");
          }
        });

        game.pipes = game.pipes.filter(
          (pipe) => pipe.x + PIPE_WIDTH > 0
        );

        if (
          game.pipes.length === 0 ||
          game.pipes[game.pipes.length - 1].x < WIDTH - 230
        ) {
          addPipe(WIDTH + 20);
        }

        const birdLeft = 75;
        const birdRight = birdLeft + BIRD_SIZE;
        const birdTop = game.birdY;
        const birdBottom = birdTop + BIRD_SIZE;

        let collision = birdTop < 0 || birdBottom > HEIGHT;

        game.pipes.forEach((pipe) => {
          const gapBottom = pipe.topHeight + PIPE_GAP;

          const overlapsX =
            birdRight > pipe.x && birdLeft < pipe.x + PIPE_WIDTH;

          if (
            overlapsX &&
            (birdTop < pipe.topHeight || birdBottom > gapBottom)
          ) {
            collision = true;
          }
        });

        if (collision) {
          game.running = false;
          game.over = true;
          setStatus("over");
          playSound("hit");
          playSound("die");
        }
      }

      // Draw pipes
      game.pipes.forEach((pipe) => {
        if (pipeImg.complete && pipeImg.naturalWidth) {
          ctx.save();
          ctx.translate(pipe.x + PIPE_WIDTH / 2, pipe.topHeight);
          ctx.scale(1, -1);
          ctx.drawImage(
            pipeImg,
            -PIPE_WIDTH / 2,
            0,
            PIPE_WIDTH,
            pipe.topHeight
          );
          ctx.restore();

          ctx.drawImage(
            pipeImg,
            pipe.x,
            pipe.topHeight + PIPE_GAP,
            PIPE_WIDTH,
            HEIGHT - pipe.topHeight - PIPE_GAP
          );
        } else {
          ctx.fillStyle = "#26a641";
          ctx.fillRect(pipe.x, 0, PIPE_WIDTH, pipe.topHeight);
          ctx.fillRect(
            pipe.x,
            pipe.topHeight + PIPE_GAP,
            PIPE_WIDTH,
            HEIGHT - pipe.topHeight - PIPE_GAP
          );
        }
      });

      // Draw bird
      if (birdImg.complete && birdImg.naturalWidth) {
        ctx.drawImage(birdImg, 75, game.birdY, BIRD_SIZE, BIRD_SIZE);
      } else {
        ctx.fillStyle = "#ffcc33";
        ctx.beginPath();
        ctx.arc(96, game.birdY + 21, 20, 0, Math.PI * 2);
        ctx.fill();
      }

      animationId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("keydown", handleKeyDown);
      canvas.removeEventListener("pointerdown", handlePointerDown);
    };
  }, []);

  return (
    <main className="app">
      <h1>Flying Bird</h1>

      <div className="game-container">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          aria-label="Flying Bird game"
        />

        <div className="score-display">{score}</div>

        {status === "ready" && (
          <div className="game-overlay">
            <h2>Flying Bird</h2>
            <p>Press SPACE or click to start</p>
          </div>
        )}

        {status === "over" && (
          <div className="game-overlay">
            <h2>Game Over!</h2>
            <p>Your Score: {score}</p>
            <p>Press SPACE or click to restart</p>
          </div>
        )}
      </div>

      <p className="instructions">
        Press SPACE / ↑ or click to make the bird fly.
      </p>
    </main>
  );
}

export default App;
