import { describe, expect, it } from 'vitest';
import {
  AGENT_EDIT,
  CHAPTERS,
  DURATION,
  LOG_LINES,
  MARCUS_PROMPT,
  POSTER,
  SHOTS,
  STAGE,
  T,
  TERMINAL_COMMAND,
  cameraAt,
  cameraSpeed,
  cameraTransform,
  sceneAt,
  spring,
  typed,
} from '../script.js';
import { fileLines } from '../RoomWindow.js';

describe('the film script', () => {
  it('types a prompt forward only, finishing exactly on time', () => {
    let last = 0;
    for (let t = T.typeStart; t <= T.typeEnd; t += 37) {
      const now = typed(MARCUS_PROMPT, T.typeStart, T.typeEnd, t).length;
      expect(now).toBeGreaterThanOrEqual(last);
      last = now;
    }
    expect(typed(MARCUS_PROMPT, T.typeStart, T.typeEnd, T.typeEnd)).toBe(MARCUS_PROMPT);
    expect(typed(MARCUS_PROMPT, T.typeStart, T.typeEnd, T.typeStart)).toBe('');
  });

  it('never writes the proposed edit into the file before it is approved', () => {
    // The product rule the film is showing: a proposal is a ghost until the
    // gate says yes. Before landing, no line of the edit is a real file line.
    for (let t = T.ghostStart; t < T.land; t += 250) {
      const lines = fileLines(sceneAt(t), 'priya');
      const real = lines.filter((l) => l.kind !== 'ghost').map((l) => l.text);
      for (const edit of AGENT_EDIT) expect(real).not.toContain(edit);
    }
    const after = fileLines(sceneAt(T.land + 10), 'priya').map((l) => l.text);
    expect(after).toContain(AGENT_EDIT[0]);
  });

  it('shows the approval on both laptops at the same moment', () => {
    const scene = sceneAt(T.approved + 1);
    expect(scene.card).toBe('approved');
    // One scene drives both windows, so there is no way for them to disagree;
    // this pins that the card is room state, not Marcus's local state.
    expect(sceneAt(T.approved - 1).card).toBe('waiting');
  });

  it('flags the other person\'s cursor and leaves your own bare', () => {
    const t = T.commentStart + 800;
    const onPriya = fileLines(sceneAt(t), 'priya').find((l) => l.caret);
    const onMarcus = fileLines(sceneAt(t), 'marcus').find((l) => l.caret);
    expect(onPriya?.caret?.label).toBeUndefined();
    expect(onMarcus?.caret?.label).toBe('Priya');
  });

  it('counts the approval down from the real 120-second timeout', () => {
    expect(sceneAt(T.ask + 1).countdown).toBe(120);
    expect(sceneAt(T.ask + 5_500).countdown).toBe(115);
  });

  it('loops: a time past the end is the same frame as its remainder', () => {
    expect(sceneAt(DURATION + 12_345)).toEqual(sceneAt(12_345));
  });

  it('has chapters in order, inside the film, each with a caption', () => {
    let prev = -1;
    for (const c of CHAPTERS) {
      expect(c.start).toBeGreaterThan(prev);
      expect(c.start).toBeLessThan(DURATION);
      expect(c.caption.length).toBeGreaterThan(0);
      prev = c.start;
    }
  });

  it('cuts, and never moves, when motion is reduced', () => {
    for (const shot of SHOTS) {
      if (!shot.ease) continue;
      const mid = shot.at + shot.ease / 2;
      expect(cameraAt(mid, true)).toEqual(shot.to);
      expect(cameraAt(mid, false)).not.toEqual(shot.to);
    }
  });

  it('never shows past the edge of the set', () => {
    for (let t = 0; t < DURATION; t += 100) {
      const { x, y, scale } = cameraTransform(cameraAt(t));
      expect(scale).toBeGreaterThanOrEqual(1);
      expect(x).toBeLessThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(0);
      expect(x + STAGE.w * scale).toBeGreaterThanOrEqual(STAGE.w - 0.01);
      expect(y + STAGE.h * scale).toBeGreaterThanOrEqual(STAGE.h - 0.01);
    }
  });

  it('opens the reduced-motion poster on a frame with both cards waiting', () => {
    const scene = sceneAt(POSTER);
    expect(scene.card).toBe('waiting');
    expect(scene.black).toBe(0);
  });

  it('logs who typed in the shared terminal, never what they typed', () => {
    // The server records terminal_typed with a name and no content; a film
    // that showed the command in the log would teach the wrong thing.
    const log = LOG_LINES.map((line) => `${line.type} ${line.detail}`).join('\n');
    expect(log).toContain('terminal_typed');
    expect(log).not.toContain(TERMINAL_COMMAND);
    expect(sceneAt(T.termTypeEnd).terminalCommand).toBe(TERMINAL_COMMAND);
    expect(sceneAt(T.termOpen - 1).terminalOpen).toBe(false);
  });

  it('never cuts: the camera moves less than a few pixels between any two frames', () => {
    // The edit is one continuous camera. A hard cut would show up as a jump
    // between consecutive 60 fps frames; none may.
    let worst = 0;
    for (let t = 0; t < DURATION - 16; t += 16) worst = Math.max(worst, cameraSpeed(t));
    // A cut is a jump of hundreds of pixels in one frame. The fastest glide in
    // the film stays under this; a new move that breaks it is too fast to read.
    expect(worst).toBeLessThan(45);
  });

  it('springs settle on 1 with a little give, and never before they start', () => {
    expect(spring(1_000, 1_000)).toBe(0);
    let peak = 0;
    for (let t = 1_000; t < 3_000; t += 8) peak = Math.max(peak, spring(t, 1_000));
    expect(peak).toBeGreaterThan(1);
    expect(peak).toBeLessThan(1.15);
    expect(spring(4_000, 1_000)).toBeCloseTo(1, 3);
  });
});
