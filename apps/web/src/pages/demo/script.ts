/**
 * The landing film's script: one pure function from a time to a whole frame.
 *
 * Everything the film shows (who has typed what, where the camera is, which
 * caption is up) is derived from `t` alone. That is what makes the player
 * simple: seeking is setting a number, looping is a modulo, a paused frame is
 * just a frame, and a test can ask "what is on screen at 25s" without a
 * browser or a clock.
 *
 * The story is the product's real flow, in order, on two laptops in one room:
 * Priya hosts from the desktop app and shares the link, a non-driver prompts,
 * one agent proposes an edit that both screens watch it type, the non-driver
 * approves it, it lands in the shared file, both people edit that file at
 * once, the non-driver runs the tests in the room's shared terminal, and the
 * room's log has the record. Nothing here is a feature SynCode does not have:
 * the terminal exists only in desktop-hosted rooms, which is why Priya hosts.
 */

/**
 * The cold open: two lines of type before the room appears. Every beat after
 * it is written in "story time" and shifted by `at()`, so the story's own
 * numbers stay readable.
 */
export const INTRO = 2_800;
const at = (ms: number): number => ms + INTRO;

export const DURATION = at(56_900);

/** A frame the film is paused on when motion is reduced: both screens, one waiting card. */
export const POSTER = at(20_200);

export interface Chapter {
  start: number;
  title: string;
  caption: string;
}

export const CHAPTERS: readonly Chapter[] = [
  {
    start: 0,
    title: 'Same link',
    caption: 'Priya opens her project in the SynCode desktop app and shares the room link. Marcus opens it on his laptop.',
  },
  {
    start: at(5_000),
    title: 'Marcus asks',
    caption: 'Priya is driving, but Marcus can still prompt. His message goes in under his name.',
  },
  {
    start: at(12_500),
    title: 'One agent',
    caption: 'One agent answers. Both laptops watch it type the edit as a proposal.',
  },
  {
    start: at(19_700),
    title: 'Approval',
    caption: "Nothing is written until someone approves. Marcus approves from his laptop; he doesn't need to be driving.",
  },
  {
    start: at(28_500),
    title: 'Shared file',
    caption: "The edit lands in the shared file, and they keep editing it together, each seeing the other's cursor.",
  },
  {
    start: at(37_500),
    title: 'Shared terminal',
    caption: "A room hosted from the desktop app shares a terminal. Marcus runs the tests on Priya's machine, and both laptops see the output.",
  },
  {
    start: at(46_000),
    title: 'The log',
    caption: "The room's log keeps who asked, who approved and what changed. For the terminal it records who typed, never what.",
  },
];

/** Beat times, in ms. Named so the shot list and the scene read as one script. */
export const T = {
  marcusOpens: at(1_000),
  marcusReady: at(2_600),
  typeStart: at(6_000),
  typeEnd: at(9_600),
  send: at(10_000),
  thinkStart: at(10_500),
  replyStart: at(11_600),
  replyEnd: at(14_400),
  toolStart: at(14_800),
  ghostStart: at(15_200),
  ghostEnd: at(19_200),
  ask: at(19_700),
  pointerIn: at(21_800),
  pointerAtApprove: at(24_000),
  press: at(24_500),
  approved: at(24_750),
  land: at(25_500),
  commentStart: at(29_400),
  commentEnd: at(31_800),
  selectStart: at(32_600),
  replace: at(33_400),
  marcusIdle: at(35_800),
  termOpen: at(37_800),
  termTypeStart: at(38_500),
  termTypeEnd: at(40_100),
  termEnter: at(40_400),
  termOutput: at(40_800),
  termDone: at(42_200),
  logStart: at(46_500),
  // The outro: the room goes soft behind one line, then the logo.
  blurStart: at(49_800),
  lineIn: at(50_100),
  lineOut: at(51_900),
  logoIn: at(52_300),
  letters: at(52_550),
  tagline: at(53_250),
  dip: at(56_200),
} as const;

/** The cold open's own beats, in film time (they happen before `at(0)`). */
export const OPEN = { line1: 150, line2: 900, out: 1_900, sceneIn: 1_700 } as const;

export const MARCUS_PROMPT = 'fetchInvoice dies on billing 502s. Add a retry?';
export const AGENT_REPLY =
  "I'll wrap the fetch in the retry helper from ./retry: three attempts with a short backoff.";

/** The file both laptops have open. Short lines on purpose: the editor is narrow. */
export const BASE_FILE = [
  "import { retry } from './retry';",
  "import { BillingError, invoiceUrl } from './api';",
  '',
  'export async function fetchInvoice(id: string) {',
  '  const res = await fetch(invoiceUrl(id));',
  '  if (!res.ok) throw new BillingError(res.status);',
  '  return res.json();',
  '}',
] as const;

/** Index in BASE_FILE of the line the agent replaces. */
export const REPLACED_LINE = 4;

export const AGENT_EDIT = [
  '  const res = await retry(',
  '    () => fetch(invoiceUrl(id)),',
  '    { attempts: 3, backoffMs: 250 },',
  '  );',
] as const;

export const PRIYA_COMMENT = '  // billing returns 502s while it deploys';

export const TERMINAL_COMMAND = 'npm test -- invoice';

/** What the shared terminal prints. It is the host's shell, so it is Priya's prompt. */
export const TERMINAL_OUTPUT = [
  { text: '✓ src/invoice.test.ts (4 tests) 38ms', ok: true },
  { text: '  ✓ retries a 502 from billing', ok: true },
  { text: 'Test Files  1 passed (1)', ok: false },
  { text: '     Tests  4 passed (4)', ok: false },
] as const;

/**
 * The record. `terminal_typed` carries who typed and nothing else: the server
 * never logs keystrokes or output, so neither does the film.
 */
export const LOG_LINES = [
  { seq: 41, type: 'user_prompt', detail: 'Marcus, not driving' },
  { seq: 46, type: 'permission_requested', detail: 'Edit src/invoice.ts' },
  { seq: 47, type: 'permission_decided', detail: 'allow, by Marcus' },
  { seq: 48, type: 'file_edited', detail: 'src/invoice.ts, +4 −1' },
  { seq: 63, type: 'terminal_opened', detail: 'Terminal 1, by Marcus' },
  { seq: 64, type: 'terminal_typed', detail: 'Marcus (what he typed is not recorded)' },
] as const;

// ---------------------------------------------------------------------------
// Typing.

const rhythms = new Map<string, number[]>();

/**
 * Where each character of `text` lands, as a fraction of the typing span.
 * People pause after spaces and longer after punctuation; the jitter is a
 * fixed function of the index so every play is identical (and testable).
 */
function rhythm(text: string): number[] {
  const cached = rhythms.get(text);
  if (cached) return cached;
  const marks: number[] = [];
  let total = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i] ?? '';
    const base = ch === ' ' ? 1.5 : /[.,?!:;]/.test(ch) ? 2.6 : 1;
    const jitter = 0.65 + ((i * 7919) % 13) / 18;
    total += base * jitter;
    marks.push(total);
  }
  const out = marks.map((m) => m / (total || 1));
  rhythms.set(text, out);
  return out;
}

export function progress(t: number, from: number, to: number): number {
  if (t <= from) return 0;
  if (t >= to) return 1;
  return (t - from) / (to - from);
}

/** The part of `text` a person has typed by `t`, if they type it between `from` and `to`. */
export function typed(text: string, from: number, to: number, t: number): string {
  const p = progress(t, from, to);
  if (p === 0) return '';
  if (p === 1) return text;
  const marks = rhythm(text);
  let n = 0;
  while (n < marks.length && (marks[n] ?? 1) <= p) n += 1;
  return text.slice(0, n);
}

/** The part of `text` a model has streamed by `t`, a word at a time. */
export function streamed(text: string, from: number, to: number, t: number): string {
  const words = text.split(/(?<= )/);
  const n = Math.floor(progress(t, from, to) * words.length + 1e-9);
  return words.slice(0, n).join('');
}

// ---------------------------------------------------------------------------
// The camera.

/** A camera target: the stage point to centre on, and how much stage width to show. */
export interface Camera {
  cx: number;
  cy: number;
  w: number;
}

/** The stage is a fixed 1280x720 set; the player scales it to fit. */
export const STAGE = { w: 1280, h: 720 } as const;

/** Where each laptop's window sits on the set. */
export const WINDOWS = {
  priya: { x: 24, y: 40 },
  marcus: { x: 652, y: 40 },
  w: 604,
  h: 420,
} as const;

const WIDE: Camera = { cx: 640, cy: 360, w: 1280 };
const OPENING: Camera = { cx: 640, cy: 300, w: 960 };
const M_PROMPT: Camera = { cx: 1000, cy: 300, w: 760 };
const P_WIN: Camera = { cx: 330, cy: 262, w: 740 };
const P_EDITOR: Camera = { cx: 324, cy: 196, w: 600 };
const M_EDITOR: Camera = { cx: 952, cy: 196, w: 600 };
const M_TERM: Camera = { cx: 960, cy: 334, w: 640 };
const P_TERM: Camera = { cx: 318, cy: 334, w: 640 };
const M_CARD: Camera = { cx: 1000, cy: 322, w: 560 };
const P_AFTER: Camera = { cx: 340, cy: 276, w: 700 };

export interface Shot {
  at: number;
  to: Camera;
  /** Ms of eased move from wherever the camera is into `to`. */
  ease: number;
}

/**
 * The edit: one continuous camera, no cuts. Every change of subject is a
 * dolly or a truck that starts on the beat and lands just after it, and
 * between moves the camera keeps pushing in slowly, so nothing on screen is
 * ever quite still. One transition style for the whole film reads as one
 * shot; mixing cuts, pushes and fades read as an edit.
 */
export const SHOTS: readonly Shot[] = [
  { at: 0, to: WIDE, ease: INTRO + 400 },
  { at: at(4_900), to: M_PROMPT, ease: 1_300 },
  { at: at(10_000), to: WIDE, ease: 950 },
  { at: at(12_400), to: P_WIN, ease: 1_500 },
  { at: at(15_000), to: P_EDITOR, ease: 1_000 },
  { at: at(17_600), to: WIDE, ease: 1_100 },
  { at: at(20_200), to: M_CARD, ease: 1_400 },
  { at: at(24_600), to: P_AFTER, ease: 1_400 },
  { at: at(28_300), to: P_EDITOR, ease: 950 },
  { at: at(30_500), to: M_EDITOR, ease: 1_400 },
  { at: at(33_900), to: P_EDITOR, ease: 1_400 },
  { at: at(36_000), to: WIDE, ease: 1_200 },
  { at: at(37_400), to: M_TERM, ease: 1_050 },
  { at: at(42_200), to: P_TERM, ease: 1_400 },
  { at: at(44_200), to: WIDE, ease: 1_300 },
];

/** How much tighter the camera drifts across a held shot. */
const DRIFT = 0.035;

function lerp(a: number, b: number, p: number): number {
  return a + (b - a) * p;
}

/** Mix two cameras; zoom in log space, so a dolly's speed reads as even. */
function mix(a: Camera, b: Camera, p: number): Camera {
  return {
    cx: lerp(a.cx, b.cx, p),
    cy: lerp(a.cy, b.cy, p),
    w: Math.exp(lerp(Math.log(a.w), Math.log(b.w), p)),
  };
}

/**
 * Smootherstep: starts and stops with zero velocity AND zero acceleration,
 * and peaks at under twice the average speed. A steeper curve (quintic
 * in-out peaks at five times) crams a long move into a few frames mid-way,
 * which reads as a jolt, not a glide.
 */
export function easeInOut(p: number): number {
  return p * p * p * (p * (p * 6 - 15) + 10);
}

/** A gentler curve for the drift, so it never visibly starts or stops. */
function smooth(p: number): number {
  return p * p * (3 - 2 * p);
}

function shotAt(index: number, t: number): Camera {
  const shot = SHOTS[index] as Shot;
  const landed = shot.at + shot.ease;
  const next = SHOTS[index + 1]?.at ?? DURATION;
  const drift = smooth(progress(t, landed, next));
  const rest: Camera = { cx: shot.to.cx, cy: shot.to.cy, w: shot.to.w * (1 - DRIFT * drift) };
  if (t >= landed) return rest;
  const from = index === 0 ? OPENING : shotAt(index - 1, shot.at);
  const p = progress(t, shot.at, landed);
  const moved = mix(from, shot.to, easeInOut(p));
  // Crossing from one laptop to the other, the camera cranes up and out
  // mid-move instead of whipping across at close range: the viewer keeps
  // their bearings, and the screen moves half as fast.
  const across = Math.abs(shot.to.cx - from.cx);
  if (across > 300) {
    const lift = 1 + Math.min(0.6, across / 1100) * Math.sin(Math.PI * p) ** 2;
    moved.w = Math.min(STAGE.w, moved.w * lift);
  }
  return moved;
}

/**
 * The camera at `t`. With `reduced` set every move becomes a cut and nothing
 * drifts: a dolly is exactly the motion that preference exists to avoid.
 */
export function cameraAt(t: number, reduced = false): Camera {
  let index = 0;
  for (let i = 0; i < SHOTS.length; i += 1) {
    if ((SHOTS[i]?.at ?? Infinity) <= t) index = i;
  }
  return reduced ? (SHOTS[index] as Shot).to : shotAt(index, t);
}

/**
 * A damped spring's position at `t`, settling from 0 to 1 after `start`.
 * Slightly underdamped, so things arrive with a little give, the way a
 * finger flick does. Analytic, so it is still a pure function of time.
 */
export function spring(t: number, start: number, stiffness = 180, damping = 20): number {
  if (t <= start) return 0;
  const tau = (t - start) / 1000;
  const w0 = Math.sqrt(stiffness);
  const zeta = damping / (2 * w0);
  if (zeta >= 1) return 1 - Math.exp(-w0 * tau) * (1 + w0 * tau);
  const wd = w0 * Math.sqrt(1 - zeta * zeta);
  return 1 - Math.exp(-zeta * w0 * tau) * (Math.cos(wd * tau) + ((zeta * w0) / wd) * Math.sin(wd * tau));
}

/**
 * How fast the picture is moving at `t`, as the eye sees it: screen pixels of
 * travel per 60 fps frame, with zoom counted as the edge of the frame
 * sweeping. Drives the motion blur, and the test that the edit never cuts.
 */
export function cameraSpeed(t: number, reduced = false): number {
  const a = cameraAt(t, reduced);
  const b = cameraAt(t + 16, reduced);
  const scale = STAGE.w / a.w;
  const travel = Math.hypot(b.cx - a.cx, b.cy - a.cy) * scale;
  const zoom = Math.abs(Math.log(b.w / a.w)) * (STAGE.w / 2);
  return travel + zoom;
}

/**
 * The CSS transform that puts `camera` in a 1280x720 frame. The subject sits
 * a little above centre in close-ups, so the lower-third caption never covers
 * it, and the stage edges never show.
 */
export function cameraTransform(camera: Camera): { x: number; y: number; scale: number } {
  const scale = STAGE.w / camera.w;
  const anchorY = 330 + 30 * (camera.w / STAGE.w) ** 4;
  const x = Math.min(0, Math.max(STAGE.w - STAGE.w * scale, STAGE.w / 2 - camera.cx * scale));
  const y = Math.min(0, Math.max(STAGE.h - STAGE.h * scale, anchorY - camera.cy * scale));
  return { x, y, scale };
}

// ---------------------------------------------------------------------------
// The scene.

export type CardState = 'none' | 'waiting' | 'approved';

export interface Scene {
  t: number;
  chapter: number;
  /** 0 before Marcus opens the link, 1 once his room has loaded. */
  marcusLoad: number;
  marcusPresent: boolean;
  marcusDraft: string;
  promptSent: boolean;
  agentThinking: boolean;
  agentReply: string;
  toolShown: boolean;
  /** The agent's proposed lines typed so far; empty until it starts. */
  ghost: string[];
  ghostTyping: boolean;
  card: CardState;
  /** Seconds left on the approval, counted down from the real 120s timeout. */
  countdown: number;
  landed: boolean;
  /** 1 the moment the edit lands, fading to 0. */
  landFlash: number;
  pointer: { x: number; y: number; visible: boolean; pressed: boolean; hover: boolean };
  priyaComment: string;
  priyaTyping: boolean;
  /** Marcus's change to `attempts`: idle, the 3 selected, or replaced by 5. */
  attempts: 'three' | 'selected' | 'five';
  marcusEditing: boolean;
  terminalOpen: boolean;
  /** The command at the shared prompt; the same on both laptops. */
  terminalCommand: string;
  terminalTyping: boolean;
  terminalLines: number;
  terminalDone: boolean;
  lastTypedBy: string | null;
  logLines: number;
  /** Black over the whole frame: the dip at the loop point. */
  black: number;
}

export function chapterAt(t: number): number {
  let index = 0;
  for (let i = 0; i < CHAPTERS.length; i += 1) {
    if ((CHAPTERS[i]?.start ?? Infinity) <= t) index = i;
  }
  return index;
}

/** The approve button's centre on the set, where Marcus's pointer is headed. */
export const APPROVE_TARGET = { x: 1104, y: 364 } as const;
const POINTER_FROM = { x: 1196, y: 236 } as const;
const POINTER_BEND = { x: 1190, y: 340 } as const;

function bezier(a: number, b: number, c: number, p: number): number {
  return (1 - p) * (1 - p) * a + 2 * (1 - p) * p * b + p * p * c;
}

export function sceneAt(rawT: number): Scene {
  const t = ((rawT % DURATION) + DURATION) % DURATION;

  const ghostText = typed(AGENT_EDIT.join('\n'), T.ghostStart, T.ghostEnd, t);
  const travel = easeInOut(progress(t, T.pointerIn, T.pointerAtApprove));

  let attempts: Scene['attempts'] = 'three';
  if (t >= T.replace) attempts = 'five';
  else if (t >= T.selectStart) attempts = 'selected';

  return {
    t,
    chapter: chapterAt(t),
    marcusLoad: progress(t, T.marcusOpens, T.marcusReady),
    marcusPresent: t >= T.marcusReady,
    marcusDraft: t < T.send ? typed(MARCUS_PROMPT, T.typeStart, T.typeEnd, t) : '',
    promptSent: t >= T.send,
    agentThinking: t >= T.thinkStart && t < T.replyStart,
    agentReply: streamed(AGENT_REPLY, T.replyStart, T.replyEnd, t),
    toolShown: t >= T.toolStart,
    ghost: t >= T.ghostStart && t < T.land ? ghostText.split('\n') : [],
    ghostTyping: t >= T.ghostStart && t < T.ghostEnd,
    card: t < T.ask ? 'none' : t < T.approved ? 'waiting' : 'approved',
    countdown: Math.max(0, 120 - Math.floor(Math.max(0, Math.min(t, T.approved) - T.ask) / 1000)),
    landed: t >= T.land,
    landFlash: t >= T.land ? 1 - progress(t, T.land, T.land + 1_600) : 0,
    pointer: {
      // A hand does not move a mouse in a straight line: a soft arc.
      x: bezier(POINTER_FROM.x, POINTER_BEND.x, APPROVE_TARGET.x, travel),
      y: bezier(POINTER_FROM.y, POINTER_BEND.y, APPROVE_TARGET.y, travel),
      visible: t >= T.pointerIn && t < T.approved + 700,
      pressed: t >= T.press && t < T.approved,
      hover: t >= T.pointerAtApprove - 150 && t < T.approved,
    },
    priyaComment: typed(PRIYA_COMMENT.trimStart(), T.commentStart, T.commentEnd, t),
    priyaTyping: t >= T.commentStart - 400 && t < T.selectStart,
    attempts,
    marcusEditing: t >= T.selectStart && t < T.marcusIdle,
    terminalOpen: t >= T.termOpen,
    terminalCommand: typed(TERMINAL_COMMAND, T.termTypeStart, T.termTypeEnd, t),
    terminalTyping: t >= T.termOpen && t < T.termEnter,
    terminalLines:
      t < T.termOutput ? 0 : Math.min(TERMINAL_OUTPUT.length, 1 + Math.floor((t - T.termOutput) / 350)),
    terminalDone: t >= T.termDone,
    lastTypedBy: t >= T.termTypeStart ? 'Marcus' : null,
    logLines: t < T.logStart ? 0 : Math.min(LOG_LINES.length, 1 + Math.floor((t - T.logStart) / 340)),
    black: progress(t, T.dip, DURATION - 150),
  };
}
