import { useEffect, useRef, useState } from 'react';

const STORAGE_KEY = 'bunny-angle-timestamps-v1';

const DIRECTIONS = [
  { id: 'up-left', label: 'Up-Left ↖' },
  { id: 'up', label: 'Up ↑' },
  { id: 'up-right', label: 'Up-Right ↗' },
  { id: 'left', label: 'Left ←' },
  { id: 'center', label: 'Center •' },
  { id: 'right', label: 'Right →' },
  { id: 'down-left', label: 'Down-Left ↙' },
  { id: 'down', label: 'Down ↓' },
  { id: 'down-right', label: 'Down-Right ↘' },
];

const DEFAULT_TIMESTAMPS = {
  center: 0.0,
  left: 0.8,
  right: 1.6,
  up: 2.4,
  down: 3.2,
  'up-left': 4.0,
  'up-right': 4.8,
  'down-left': 5.6,
  'down-right': 6.4,
};

function getDirectionFromNormalized(nx, ny, deadzone = 0.18) {
  const dist = Math.hypot(nx, ny);
  if (dist < deadzone) return 'center';

  const angle = Math.atan2(ny, nx) * (180 / Math.PI); // -180 to 180, 0 = right, 90 = down
  if (angle >= -22.5 && angle < 22.5) return 'right';
  if (angle >= 22.5 && angle < 67.5) return 'down-right';
  if (angle >= 67.5 && angle < 112.5) return 'down';
  if (angle >= 112.5 && angle < 157.5) return 'down-left';
  if (angle >= 157.5 || angle < -157.5) return 'left';
  if (angle >= -157.5 && angle < -112.5) return 'up-left';
  if (angle >= -112.5 && angle < -67.5) return 'up';
  return 'up-right';
}

export default function App() {
  const videoRef = useRef(null);
  const stageRef = useRef(null);
  const targetTiltRef = useRef({ rx: 0, ry: 0 });
  const currentTiltRef = useRef({ rx: 0, ry: 0 });
  const targetTimeRef = useRef(0);
  const animFrameRef = useRef(null);

  const [direction, setDirection] = useState('center');
  const [cursorPos, setCursorPos] = useState({ x: -999, y: -999 });
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [useStaticImage, setUseStaticImage] = useState(true);
  const [hearts, setHearts] = useState([]);
  const [calibrating, setCalibrating] = useState(false);
  const [duration, setDuration] = useState(8);
  const [scrubTime, setScrubTime] = useState(0);

  const [timestamps, setTimestamps] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? { ...DEFAULT_TIMESTAMPS, ...JSON.parse(saved) } : DEFAULT_TIMESTAMPS;
    } catch {
      return DEFAULT_TIMESTAMPS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(timestamps));
    } catch {
      // ignore storage errors
    }
  }, [timestamps]);

  // Track mouse / touch movement
  useEffect(() => {
    const handlePointerMove = (clientX, clientY) => {
      setCursorPos({ x: clientX, y: clientY });

      if (!stageRef.current) return;
      const rect = stageRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;

      const nx = Math.max(-1, Math.min(1, (clientX - cx) / (window.innerWidth * 0.45)));
      const ny = Math.max(-1, Math.min(1, (clientY - cy) / (window.innerHeight * 0.45)));

      targetTiltRef.current = {
        rx: -ny * 10,
        ry: nx * 10,
      };

      if (!calibrating) {
        const nextDir = getDirectionFromNormalized(nx, ny);
        setDirection(nextDir);
      }
    };

    const onMouseMove = (e) => handlePointerMove(e.clientX, e.clientY);
    const onTouchMove = (e) => {
      if (e.touches[0]) {
        handlePointerMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, [calibrating]);

  // Update target video timestamp when direction changes
  useEffect(() => {
    if (useStaticImage || calibrating) return;
    const video = videoRef.current;
    if (!video || !video.duration) return;

    targetTimeRef.current = Math.min(timestamps[direction] ?? 0, video.duration - 0.05);
  }, [direction, timestamps, useStaticImage, calibrating]);

  // Smoothly interpolate both 3D tilt and video playback position
  useEffect(() => {
    let lastSeek = 0;

    const tick = (now) => {
      // Smooth 3D tilt lerp
      const cur = currentTiltRef.current;
      const tgt = targetTiltRef.current;
      const nextRx = cur.rx + (tgt.rx - cur.rx) * 0.08;
      const nextRy = cur.ry + (tgt.ry - cur.ry) * 0.08;

      if (Math.abs(nextRx - cur.rx) > 0.01 || Math.abs(nextRy - cur.ry) > 0.01) {
        currentTiltRef.current = { rx: nextRx, ry: nextRy };
        setTilt({ rx: nextRx, ry: nextRy });
      }

      // Smooth video time lerp
      const video = videoRef.current;
      if (!useStaticImage && !calibrating && video && video.duration && !video.seeking) {
        const diff = targetTimeRef.current - video.currentTime;
        if (Math.abs(diff) > 0.03 && now - lastSeek > 32) {
          const step = Math.sign(diff) * Math.min(Math.abs(diff) * 0.12, 0.08);
          video.currentTime = Math.max(0, Math.min(video.duration - 0.05, video.currentTime + step));
          lastSeek = now;
        }
      }

      animFrameRef.current = requestAnimationFrame(tick);
    };

    animFrameRef.current = requestAnimationFrame(tick);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [useStaticImage, calibrating]);

  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (video && video.duration) {
      setDuration(video.duration);
      video.pause();
    }
  };

  const handleScrub = (e) => {
    const t = parseFloat(e.target.value);
    setScrubTime(t);
    if (videoRef.current) {
      videoRef.current.currentTime = t;
    }
  };

  const assignTimestamp = (dirId) => {
    setTimestamps((prev) => ({
      ...prev,
      [dirId]: Number(scrubTime.toFixed(2)),
    }));
  };

  const resetTimestamps = () => {
    setTimestamps(DEFAULT_TIMESTAMPS);
  };

  const handlePet = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const id = Date.now() + Math.random();
    const emojis = ['💖', '✨', '🌸', '💕', '⭐'];
    const emoji = emojis[Math.floor(Math.random() * emojis.length)];
    setHearts((prev) => [...prev.slice(-12), { id, x, y, emoji }]);
    setTimeout(() => {
      setHearts((prev) => prev.filter((h) => h.id !== id));
    }, 900);
  };

  const currentLabel = DIRECTIONS.find((d) => d.id === direction)?.label ?? direction;

  return (
    <main className="page">
      <div
        className="cursor-glow"
        style={{
          left: `${cursorPos.x}px`,
          top: `${cursorPos.y}px`,
          opacity: cursorPos.x < 0 ? 0 : 1,
        }}
      />

      <header className="header">
        <h1>Cute 3D Bunny</h1>
        <p>Move your cursor around the screen — the bunny follows your every move!</p>
      </header>

      <div className="stage-wrapper" ref={stageRef}>
        <div
          className="stage-card"
          onClick={handlePet}
          title="Click to pet the bunny!"
          style={{
            transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          }}
        >
          {hearts.map((h) => (
            <span
              key={h.id}
              className="floating-heart"
              style={{ left: `${h.x}px`, top: `${h.y}px` }}
            >
              {h.emoji}
            </span>
          ))}
          {useStaticImage ? (
            <img className="character-media breathing" src="/bunny.png" alt="Cute 3D Bunny" />
          ) : (
            <video
              ref={videoRef}
              className="character-media"
              src="/bunny.mp4"
              poster="/bunny.png"
              muted
              playsInline
              preload="auto"
              onLoadedMetadata={handleLoadedMetadata}
            />
          )}
        </div>
      </div>

      <div className="status-bar">
        <span className="pill">Looking: {currentLabel}</span>
        <button
          className="btn btn-secondary"
          onClick={() => setUseStaticImage((v) => !v)}
        >
          {useStaticImage ? 'Use Video Tracking' : 'Use Static 3D Image'}
        </button>
        {!useStaticImage && (
          <button
            className="btn"
            onClick={() => setCalibrating((v) => !v)}
          >
            {calibrating ? 'Done Calibrating' : 'Calibrate Video Angles'}
          </button>
        )}
      </div>

      {calibrating && !useStaticImage && (
        <section className="calibrator">
          <div className="calibrator-header">
            <h2>Calibrate Video Timestamps ({scrubTime.toFixed(2)}s / {duration.toFixed(2)}s)</h2>
            <button className="btn btn-secondary" onClick={resetTimestamps}>
              Reset Defaults
            </button>
          </div>

          <div className="scrubber-row">
            <input
              type="range"
              min={0}
              max={duration || 1}
              step={0.05}
              value={scrubTime}
              onChange={handleScrub}
            />
          </div>

          <div className="angle-grid">
            {DIRECTIONS.map((d) => (
              <div className="angle-item" key={d.id}>
                <span>
                  {d.label} ({(timestamps[d.id] ?? 0).toFixed(2)}s)
                </span>
                <button onClick={() => assignTimestamp(d.id)}>Set</button>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
