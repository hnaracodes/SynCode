import { useCallback, useEffect, useRef, useState } from 'react';
import { MousePointer2, Pause, Play } from 'lucide-react';
import {
  CHAPTERS,
  DURATION,
  LOG_LINES,
  POSTER,
  STAGE,
  T,
  WINDOWS,
  cameraAt,
  cameraTransform,
  progress,
  sceneAt,
} from './script.js';
import { PEOPLE, RoomWindow, type Viewer } from './RoomWindow.js';

/**
 * The landing film: two laptops in one SynCode room, cut like a product video.
 *
 * It is rendered, not recorded. Every frame comes from `sceneAt(t)`, so the
 * player only owns a clock: play, pause, seek and loop are all just changes to
 * `t`. The set is a fixed 1280x720 stage scaled to fit; the camera is a second
 * transform on top of that, which is how the push-ins and cuts happen without
 * a single image.
 *
 * Rules it keeps:
 * - It runs only while on screen and while the tab is visible.
 * - `prefers-reduced-motion` gets no autoplay, no camera moves (cuts only),
 *   and a still frame per chapter when paused.
 * - The picture is aria-hidden; the chapter list and a transcript carry the
 *   story for a screen reader.
 */

/** The still each chapter shows when the film is paused: its most telling frame. */
const PRESETS = [3_000, 9_000, 17_000, 24_300, 31_400, 41_600, 48_800] as const;
const FALLBACK_WIDTH = 1120;

function prefersReducedMotion(): boolean {
  return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

function clock(ms: number): string {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function Plate({ who, x, roles = [] }: { who: Viewer; x: number; roles?: string[] }): JSX.Element {
  return (
    <div className="film-plate" style={{ left: x }}>
      <span className="film-plate-avatar" style={{ backgroundColor: PEOPLE[who].color }}>
        {PEOPLE[who].initial}
      </span>
      <span className="film-plate-name">{PEOPLE[who].name}&rsquo;s laptop</span>
      {roles.map((role) => (
        <span key={role} className="film-plate-role">
          {role}
        </span>
      ))}
    </div>
  );
}

export function DemoFilm(): JSX.Element {
  const [reduced] = useState(prefersReducedMotion);
  // Past the opening fade, so a film that has not started yet (scrolled away,
  // background tab) shows a frame rather than black.
  const [t, setT] = useState(() => (reduced ? POSTER : 500));
  const [playing, setPlaying] = useState(!reduced);
  const [inView, setInView] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [userStarted, setUserStarted] = useState(false);
  const [width, setWidth] = useState(FALLBACK_WIDTH);
  const frameRef = useRef<HTMLDivElement>(null);

  const hasObserver = typeof IntersectionObserver !== 'undefined';
  // Without IntersectionObserver (jsdom, very old browsers) the film never
  // starts by itself, only when someone presses play.
  const running = playing && pageVisible && (hasObserver ? inView : userStarted);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || !hasObserver) return undefined;
    const io = new IntersectionObserver(([entry]) => setInView(entry?.isIntersecting ?? false), {
      threshold: 0.35,
    });
    io.observe(frame);
    return () => io.disconnect();
  }, [hasObserver]);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return undefined;
    if (frame.clientWidth > 0) setWidth(frame.clientWidth);
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(([entry]) => {
      const next = entry?.contentRect.width ?? 0;
      if (next > 0) setWidth(next);
    });
    ro.observe(frame);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onChange = (): void => setPageVisible(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);

  useEffect(() => {
    if (!running || typeof requestAnimationFrame !== 'function') return undefined;
    let last = performance.now();
    let id = 0;
    const tick = (now: number): void => {
      // Capped, so a frame after a long stall moves the film on by a beat,
      // not by however long the main thread was busy.
      const dt = Math.min(now - last, 100);
      last = now;
      setT((prev) => (prev + dt) % DURATION);
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [running]);

  const toggle = useCallback(() => {
    setUserStarted(true);
    setPlaying((p) => !p);
  }, []);

  const seek = (index: number): void => {
    const chapter = CHAPTERS[index];
    if (!chapter) return;
    // Paused, a chapter shows its most telling frame; playing, it starts just
    // past the cut so the first thing seen is the chapter, not a black frame.
    setT(playing ? chapter.start + 600 : PRESETS[index] ?? chapter.start);
  };

  const scene = sceneAt(t);
  const camera = cameraAt(t, reduced);
  const cam = cameraTransform(camera);
  const base = width / STAGE.w;
  const chapter = CHAPTERS[scene.chapter];
  const captionOpacity = scene.endCard > 0 ? 1 - scene.endCard : progress(t, chapter?.start ?? 0, (chapter?.start ?? 0) + 350);
  const logIn = progress(t, T.logStart - 300, T.logStart + 250);
  // Name plates belong to the wide shots; in a close-up they would peek out
  // from under the caption.
  const plates = progress(camera.w, 640, 740) * (1 - logIn);

  return (
    <figure className="film" aria-label="Demo: two people sharing one SynCode room" data-mascot-avoid>
      <div className="film-screen">
        <div ref={frameRef} className="film-frame">
          <div
            aria-hidden="true"
            className="film-scaler"
            style={{ width: STAGE.w, height: STAGE.h, transform: `scale(${base})` }}
          >
            <div
              className="film-camera"
              style={{
                width: STAGE.w,
                height: STAGE.h,
                transform: `translate(${cam.x.toFixed(2)}px, ${cam.y.toFixed(2)}px) scale(${cam.scale.toFixed(4)})`,
              }}
            >
              <div className="film-set">
                <div className="film-seat" style={{ left: WINDOWS.priya.x, top: WINDOWS.priya.y }}>
                  <RoomWindow scene={scene} viewer="priya" />
                </div>
                <div className="film-seat" style={{ left: WINDOWS.marcus.x, top: WINDOWS.marcus.y }}>
                  <RoomWindow scene={scene} viewer="marcus" />
                </div>

                <div style={{ opacity: plates }}>
                  <Plate who="priya" x={WINDOWS.priya.x + WINDOWS.w / 2} roles={['hosting', 'driving']} />
                  <Plate who="marcus" x={WINDOWS.marcus.x + WINDOWS.w / 2} />
                </div>

                <div
                  className="film-log"
                  style={{ opacity: logIn, transform: `translateY(${(1 - logIn) * 18}px)` }}
                >
                  <p className="film-log-head">Room log</p>
                  {LOG_LINES.map((line, index) => (
                    <p
                      key={line.seq}
                      className="film-log-line"
                      style={{ opacity: index < scene.logLines ? 1 : 0 }}
                    >
                      <span className="film-log-seq">{line.seq}</span>
                      <span className="film-log-type">{line.type}</span>
                      <span>{line.detail}</span>
                    </p>
                  ))}
                </div>

                {scene.pointer.visible && (
                  <MousePointer2
                    className="film-pointer"
                    size={18}
                    style={{
                      left: scene.pointer.x,
                      top: scene.pointer.y,
                      transform: scene.pointer.pressed ? 'scale(0.86)' : undefined,
                    }}
                  />
                )}
              </div>
            </div>

            <div className="film-endcard" style={{ opacity: scene.endCard }}>
              <p>Neither of them shared a screen.</p>
            </div>
            <div className="film-black" style={{ opacity: scene.black }} />
          </div>
        </div>

        {chapter && (
          <div className="film-caption" style={{ opacity: captionOpacity }}>
            <p className="film-caption-title">{chapter.title}</p>
            <p className="film-caption-text">{chapter.caption}</p>
          </div>
        )}
      </div>

      <div className="film-controls">
        <button
          type="button"
          onClick={toggle}
          className="film-play"
          aria-label={playing ? 'Pause the demo' : 'Play the demo'}
        >
          {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
        </button>
        <span className="film-time">
          {clock(t)} / {clock(DURATION)}
        </span>
        <ol className="film-chapters" aria-label="Chapters">
          {CHAPTERS.map((c, index) => {
            const end = CHAPTERS[index + 1]?.start ?? DURATION;
            const current = index === scene.chapter;
            return (
              <li key={c.title} style={{ flexGrow: end - c.start }}>
                <button
                  type="button"
                  onClick={() => seek(index)}
                  aria-current={current ? 'step' : undefined}
                  className={`film-chapter ${current ? 'is-current' : ''}`}
                >
                  <span className="film-track" aria-hidden="true">
                    <span style={{ transform: `scaleX(${progress(t, c.start, end).toFixed(4)})` }} />
                  </span>
                  <span className="film-chapter-title">{c.title}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <figcaption className="film-note">
        A scripted illustration of a SynCode room, drawn live in your browser. Not a recording.
      </figcaption>

      <ol className="sr-only">
        {CHAPTERS.map((c) => (
          <li key={c.title}>{c.caption}</li>
        ))}
      </ol>
    </figure>
  );
}
