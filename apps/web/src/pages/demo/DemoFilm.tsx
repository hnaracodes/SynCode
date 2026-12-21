import { useCallback, useEffect, useRef, useState } from 'react';
import { MousePointer2, Pause, Play } from 'lucide-react';
import type { CSSProperties } from 'react';
import {
  CHAPTERS,
  DURATION,
  INTRO,
  LOG_LINES,
  OPEN,
  POSTER,
  STAGE,
  T,
  WINDOWS,
  cameraAt,
  cameraSpeed,
  cameraTransform,
  progress,
  sceneAt,
  spring,
} from './script.js';
import { PEOPLE, RoomWindow, type Viewer } from './RoomWindow.js';
import { SynCodeBlob } from '../../components/SynCodeBlob.js';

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
const PRESETS = [3_000, 9_000, 17_000, 24_300, 31_400, 41_600, 48_800].map((ms) => ms + INTRO);
const FALLBACK_WIDTH = 1120;

function prefersReducedMotion(): boolean {
  return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

function clock(ms: number): string {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Fade, rise and un-blur together: how every line of type in the film arrives. */
function arrive(s: number, rise = 14, blur = 6): CSSProperties {
  const k = Math.max(0, Math.min(1, s));
  return {
    opacity: k,
    transform: `translateY(${((1 - s) * rise).toFixed(2)}px)`,
    filter: k < 0.999 ? `blur(${((1 - k) * blur).toFixed(2)}px)` : undefined,
  };
}

/** The cold open: two lines on the page's own ink, then the room fades up behind. */
function Opening({ t }: { t: number }): JSX.Element | null {
  if (t >= OPEN.sceneIn + 900) return null;
  const ground = 1 - progress(t, OPEN.sceneIn, OPEN.sceneIn + 900);
  const out = progress(t, OPEN.out, OPEN.out + 500);
  return (
    <div className="film-open" style={{ opacity: ground }}>
      <div style={{ opacity: 1 - out, transform: `scale(${1 + out * 0.04})`, filter: out > 0 ? `blur(${out * 8}px)` : undefined }}>
        <p style={arrive(spring(t, OPEN.line1), 22, 10)}>Two laptops.</p>
        <p style={arrive(spring(t, OPEN.line2), 22, 10)}>One room.</p>
      </div>
    </div>
  );
}

const CLOSING_LINE = 'Neither of them shared a screen.'.split(' ');
const WORDMARK = 'syncode'.split('');

/** The outro: the room goes soft, one line, then the logo lockup. */
function Outro({ t }: { t: number }): JSX.Element | null {
  if (t < T.lineIn - 100) return null;
  const lineOut = progress(t, T.lineOut, T.lineOut + 450);
  const logo = spring(t, T.logoIn, 150, 13);
  return (
    <div className="film-outro">
      {lineOut < 1 && (
        <p
          className="film-outro-line"
          style={{ opacity: 1 - lineOut, transform: `translateY(${-lineOut * 14}px)`, filter: lineOut > 0 ? `blur(${lineOut * 6}px)` : undefined }}
        >
          {CLOSING_LINE.map((word, i) => (
            <span key={word} style={arrive(spring(t, T.lineIn + i * 110), 18, 8)}>
              {word}
            </span>
          ))}
        </p>
      )}
      {t >= T.logoIn && (
        <div className="film-lockup">
          <div className="film-lockup-row">
            <span
              className="film-lockup-blob"
              style={{ opacity: Math.min(1, logo * 1.6), transform: `scale(${(0.4 + 0.6 * logo).toFixed(3)}) rotate(${((1 - logo) * -14).toFixed(2)}deg)` }}
            >
              <SynCodeBlob size={120} emote={t > T.logoIn + 900 && t < T.logoIn + 3_200 ? 'wave' : 'idle'} />
            </span>
            <span className="film-lockup-word">
              {WORDMARK.map((ch, i) => (
                <span key={i} style={arrive(spring(t, T.letters + i * 55, 200, 18), 26, 4)}>
                  {ch}
                </span>
              ))}
            </span>
          </div>
          <p className="film-lockup-tag" style={arrive(spring(t, T.tagline), 10, 4)}>
            One coding agent, shared live with your team.
          </p>
        </div>
      )}
    </div>
  );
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
    setT(playing ? (index === 0 ? 0 : chapter.start + 300) : PRESETS[index] ?? chapter.start);
  };

  const scene = sceneAt(t);
  const camera = cameraAt(t, reduced);
  const cam = cameraTransform(camera);
  const base = width / STAGE.w;
  const chapter = CHAPTERS[scene.chapter];
  // Captions arrive on a spring and leave just before the next one, so two
  // never overlap; none during the cold open or the outro.
  const captionStart = Math.max(chapter?.start ?? 0, INTRO);
  const captionEnd = Math.min(CHAPTERS[scene.chapter + 1]?.start ?? DURATION, T.blurStart);
  const captionOut = progress(t, captionEnd - 350, captionEnd);
  const captionIn = reduced ? 1 : spring(t, captionStart);
  const captionTextIn = reduced ? 1 : spring(t, captionStart + 130);
  const logIn = progress(t, T.logStart - 300, T.logStart + 250);
  // Motion blur, in proportion to how fast the camera is moving this frame.
  const motionBlur = reduced ? 0 : Math.min(1.2, Math.max(0, cameraSpeed(t) - 6) * 0.045);
  // The outro softens the room behind the closing line and the logo.
  const soften = progress(t, T.blurStart, T.blurStart + 800);
  const cameraFilter =
    motionBlur + soften > 0.02
      ? `blur(${(motionBlur + soften * 7).toFixed(2)}px) brightness(${(1 - soften * 0.62).toFixed(3)})`
      : undefined;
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
                filter: cameraFilter,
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
                      style={arrive(spring(t, T.logStart + index * 340), 8, 3)}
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

            <Opening t={t} />
            <Outro t={t} />
            <div className="film-black" style={{ opacity: scene.black }} />
          </div>
        </div>

        {chapter && (
          <div
            className="film-caption"
            style={{ opacity: t < INTRO ? 0 : 1 - captionOut, transform: `translateY(${(captionOut * -6).toFixed(2)}px)` }}
          >
            <p className="film-caption-title" style={arrive(captionIn, 8, 2)}>
              {chapter.title}
            </p>
            <p className="film-caption-text" style={arrive(captionTextIn, 8, 2)}>
              {chapter.caption}
            </p>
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
