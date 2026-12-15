import { useEffect, useRef, useState } from 'react';
import { prepareBunnyAssets } from './bunnyAssets';
import {
  BUNNY_IMAGE_URL,
  EYE_SMOOTH_TAU,
  GAZE_ORIGIN_UV,
  HEAD_SMOOTH_TAU,
} from './bunnyRigConfig';
import { BunnyWebGLRenderer, getImageScreenRect } from './bunnyWebGL';
import { BunnyBrandIcon } from './components/BunnyBrandIcon';
import {
  InteractiveModals,
  type ActiveModal,
} from './components/InteractiveModals';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const [webglReady, setWebglReady] = useState(false);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    let renderer: BunnyWebGLRenderer | null = null;
    let rafId = 0;

    const target = { x: 0, y: 0 };
    const eye = { x: 0, y: 0 };
    const head = { x: 0, y: 0 };

    let lastTime = performance.now();
    let needsRender = true;
    let headerHeightPx = headerRef.current?.getBoundingClientRect().height ?? 0;

    const syncHeaderHeight = () => {
      const nextH = headerRef.current?.getBoundingClientRect().height ?? 0;
      if (Math.abs(nextH - headerHeightPx) > 0.25) {
        headerHeightPx = nextH;
        needsRender = true;
      }
    };

    const updateTargetFromClientPoint = (clientX: number, clientY: number) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const rect = getImageScreenRect(vw, vh);

      const originX = rect.left + GAZE_ORIGIN_UV.x * rect.width;
      const originY = rect.top + GAZE_ORIGIN_UV.y * rect.height;

      const halfSpanX = Math.max(rect.width * 0.32, 160);
      const halfSpanY = Math.max(rect.height * 0.32, 120);

      const rawX = (clientX - originX) / halfSpanX;
      const rawY = (clientY - originY) / halfSpanY;
      const r = Math.hypot(rawX, rawY);

      if (r < 1e-5) {
        target.x = 0;
        target.y = 0;
      } else {
        const mappedR = Math.tanh(r * 1.25);
        target.x = (rawX / r) * mappedR;
        target.y = (rawY / r) * mappedR;
      }
      needsRender = true;
    };

    const onPointerMove = (e: PointerEvent) => updateTargetFromClientPoint(e.clientX, e.clientY);
    const onMouseMove = (e: MouseEvent) => updateTargetFromClientPoint(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        updateTargetFromClientPoint(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const onResize = () => {
      syncHeaderHeight();
      if (renderer) {
        renderer.resize(window.innerWidth, window.innerHeight);
        needsRender = true;
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      renderer?.handleContextLost();
    };

    const onContextRestored = () => {
      if (renderer) {
        renderer.handleContextRestored();
        needsRender = true;
      }
    };

    const tick = (now: number) => {
      if (disposed) return;

      const dt = Math.min(Math.max((now - lastTime) * 0.001, 0.0005), 0.05);
      lastTime = now;

      const eyeAlpha = 1 - Math.exp(-dt / EYE_SMOOTH_TAU);
      const headAlpha = 1 - Math.exp(-dt / HEAD_SMOOTH_TAU);

      const dEyeX = target.x - eye.x;
      const dEyeY = target.y - eye.y;
      const dHeadX = target.x - head.x;
      const dHeadY = target.y - head.y;

      const maxDiff = Math.max(
        Math.abs(dEyeX),
        Math.abs(dEyeY),
        Math.abs(dHeadX),
        Math.abs(dHeadY)
      );

      if (maxDiff > 0.00015) {
        eye.x += dEyeX * eyeAlpha;
        eye.y += dEyeY * eyeAlpha;
        head.x += dHeadX * headAlpha;
        head.y += dHeadY * headAlpha;
        needsRender = true;
      } else if (
        eye.x !== target.x ||
        eye.y !== target.y ||
        head.x !== target.x ||
        head.y !== target.y
      ) {
        eye.x = target.x;
        eye.y = target.y;
        head.x = target.x;
        head.y = target.y;
        needsRender = true;
      }

      if (needsRender && renderer && renderer.isReady()) {
        syncHeaderHeight();
        renderer.render(eye.x, eye.y, head.x, head.y, headerHeightPx);
        needsRender = false;
      }

      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('resize', onResize);
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    prepareBunnyAssets()
      .then((assets) => {
        if (disposed) return;
        const glRenderer = new BunnyWebGLRenderer(canvas, assets);
        if (glRenderer.isReady()) {
          renderer = glRenderer;
          syncHeaderHeight();
          renderer.resize(window.innerWidth, window.innerHeight);
          renderer.render(0, 0, 0, 0, headerHeightPx);
          setWebglReady(true);
          lastTime = performance.now();
          rafId = requestAnimationFrame(tick);
        }
      })
      .catch((err) => {
        console.error('Failed to prepare bunny gaze assets:', err);
      });

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      renderer?.dispose();
    };
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#FDEDF0] text-[#1D1517] select-none">
      <div className="absolute inset-0 z-0">
        {!webglReady && (
          <img
            src={BUNNY_IMAGE_URL}
            alt="Pocket Buddy fluffy white bunny in a pink corduroy pocket"
            className="pointer-events-none h-full w-full object-cover object-center"
            draggable={false}
          />
        )}
        <canvas
          ref={canvasRef}
          aria-label="Interactive Pocket Buddy bunny whose eyes and head follow your cursor in real time"
          className={`block h-full w-full ${webglReady ? 'opacity-100' : 'opacity-0'}`}
        />
      </div>

      <header
        ref={headerRef}
        className="pointer-events-none relative z-20 flex h-[13vh] min-h-[76px] max-h-[118px] w-full items-center justify-between px-[5.4%]"
      >
        <button
          type="button"
          onClick={() => setActiveModal(null)}
          className="pointer-events-auto flex items-center gap-2.5 rounded-xl py-1 text-left transition-opacity hover:opacity-80 whitespace-nowrap shrink-0"
        >
          <BunnyBrandIcon className="h-9 w-9 shrink-0 sm:h-10 sm:w-10" />
          <span className="font-[var(--font-display)] text-[22px] font-bold tracking-[-0.015em] text-[#1D1517] sm:text-[26px]">
            Pocket Buddy
          </span>
        </button>

        <nav
          aria-label="Primary navigation"
          className="pointer-events-auto flex items-center gap-7 sm:gap-11"
        >
          <button
            type="button"
            onClick={() => setActiveModal('about')}
            className="text-[15px] font-medium text-[#1D1517] transition-opacity hover:opacity-65 sm:text-[17px]"
          >
            About
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('shop')}
            className="text-[15px] font-medium text-[#1D1517] transition-opacity hover:opacity-65 sm:text-[17px]"
          >
            Shop
          </button>
        </nav>
      </header>

      <main className="pointer-events-none relative z-10 flex h-[87vh] w-full flex-col justify-end px-[5.4%] pb-10 md:flex-row md:items-center md:justify-between md:pb-0">
        <div className="pointer-events-auto mb-6 max-w-xs md:mb-0 md:max-w-sm">
          <h1 className="font-[var(--font-display)] mb-2 text-4xl font-bold tracking-tight text-[#1D1517] sm:text-5xl">
            Pocket Buddy
          </h1>
          <p className="text-base font-normal text-[#1D1517]/80 sm:text-lg">
            Always looking out for you.
          </p>
        </div>

        <div className="pointer-events-auto flex flex-col items-start gap-3 md:items-end">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => setActiveModal('shop')}
              className="rounded-full bg-[#E14F74] px-7 py-3 font-[var(--font-display)] text-[15px] font-medium text-white shadow-sm transition-all hover:bg-[#D13F65] active:scale-[0.98]"
            >
              Adopt Now
            </button>
            <button
              type="button"
              onClick={() => setActiveModal('demo')}
              className="rounded-full border-[1.5px] border-[#1D1517] bg-transparent px-7 py-3 font-[var(--font-display)] text-[15px] font-medium text-[#1D1517] transition-all hover:bg-[#1D1517] hover:text-white active:scale-[0.98]"
            >
              Watch Demo
            </button>
          </div>
          <p className="text-xs font-medium text-[#1D1517]/70">
            ★ 4.9 · Limited First Drop · Ships Worldwide
          </p>
        </div>
      </main>

      <footer className="pointer-events-none fixed bottom-4 right-[5.4%] z-20 text-xs font-medium text-[#1D1517]/75 sm:bottom-6 sm:text-sm">
        Mohamed Aarif A
      </footer>

      <InteractiveModals
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
        onSwitchModal={(m) => setActiveModal(m)}
      />
    </div>
  );
}
