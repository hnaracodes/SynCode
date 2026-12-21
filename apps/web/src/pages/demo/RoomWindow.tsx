import type { CSSProperties } from 'react';
import {
  Bot,
  Check,
  Crown,
  Files,
  GitBranch,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  SendHorizontal,
  ShieldAlert,
  TerminalSquare,
  X,
} from 'lucide-react';
import { COLORS } from '../../design/tokens.js';
import { CodeText } from './code.js';
import type { Caret, Selection } from './code.js';
import {
  AGENT_EDIT,
  BASE_FILE,
  MARCUS_PROMPT,
  PRIYA_COMMENT,
  REPLACED_LINE,
  T,
  TERMINAL_OUTPUT,
  spring,
  type Scene,
} from './script.js';

/** UI arriving in the room: a short rise on a spring, as the real app animates. */
function pop(t: number, start: number, rise = 6): CSSProperties {
  const s = spring(t, start, 260, 24);
  return { opacity: Math.max(0, Math.min(1, s)), transform: `translateY(${((1 - s) * rise).toFixed(2)}px)` };
}

export type Viewer = 'priya' | 'marcus';

/**
 * Participant colours for the film. Purple and teal sit well away from the
 * colours that mean something in the room (amber requests, green approvals,
 * the blue accent), so a cursor can never be read as a state.
 */
export const PEOPLE = {
  priya: { name: 'Priya', initial: 'P', color: 'hsl(288 52% 66%)' },
  marcus: { name: 'Marcus', initial: 'M', color: 'hsl(168 58% 50%)' },
} as const;

const AGENT_COLOR = COLORS.accentFg;

type LineKind = 'normal' | 'removed' | 'ghost' | 'landed';

interface Line {
  text: string;
  kind: LineKind;
  numbered: boolean;
  caret?: Caret;
  selection?: Selection;
}

/** The file as `viewer` sees it at this moment: their own caret bare, everyone else's flagged. */
export function fileLines(s: Scene, viewer: Viewer): Line[] {
  const lines: Line[] = [];
  const remote = (who: Viewer): string | undefined => (who === viewer ? undefined : PEOPLE[who].name);

  BASE_FILE.forEach((text, index) => {
    if (index !== REPLACED_LINE) {
      lines.push({ text, kind: 'normal', numbered: true });
      return;
    }

    if (!s.landed) {
      lines.push({ text, kind: s.ghost.length > 0 ? 'removed' : 'normal', numbered: true });
      // Proposed lines take no line numbers: they are not in the file yet.
      s.ghost.forEach((ghost, j) => {
        const last = j === s.ghost.length - 1;
        lines.push({
          text: ghost,
          kind: 'ghost',
          numbered: false,
          caret: last ? { at: ghost.length, color: AGENT_COLOR, label: 'agent' } : undefined,
        });
      });
      return;
    }

    if (s.t >= T.commentStart - 400) {
      const indent = PRIYA_COMMENT.length - PRIYA_COMMENT.trimStart().length;
      const comment = ' '.repeat(indent) + s.priyaComment;
      lines.push({
        text: comment,
        kind: 'normal',
        numbered: true,
        caret: s.priyaTyping
          ? { at: comment.length, color: PEOPLE.priya.color, label: remote('priya') }
          : undefined,
      });
    }

    AGENT_EDIT.forEach((edit, j) => {
      let lineText: string = edit;
      let caret: Caret | undefined;
      let selection: Selection | undefined;
      if (j === 2) {
        const at = edit.indexOf('3');
        if (s.attempts === 'five') lineText = edit.replace('3', '5');
        if (s.attempts === 'selected') {
          selection = {
            from: at,
            to: at + 1,
            color: viewer === 'marcus' ? COLORS.selection : 'hsl(168 58% 50% / 0.28)',
          };
        }
        if (s.marcusEditing) {
          caret = { at: at + 1, color: PEOPLE.marcus.color, label: remote('marcus') };
        }
      }
      lines.push({ text: lineText, kind: 'landed', numbered: true, caret, selection });
    });
  });
  return lines;
}

function Avatar({ who, size = 16 }: { who: Viewer; size?: number }): JSX.Element {
  return (
    <span
      className="film-avatar"
      style={{ backgroundColor: PEOPLE[who].color, width: size, height: size, fontSize: size * 0.56 }}
    >
      {PEOPLE[who].initial}
    </span>
  );
}

function Editor({ scene, viewer }: { scene: Scene; viewer: Viewer }): JSX.Element {
  let number = 0;
  return (
    <div className="film-editor">
      <div className="film-tabs">
        <span className="film-tab is-active">invoice.ts</span>
        <span className="film-tab">retry.ts</span>
      </div>
      <div className="film-code">
        {fileLines(scene, viewer).map((line, index) => {
          if (line.numbered) number += 1;
          const style =
            line.kind === 'landed' && scene.landFlash > 0
              ? ({ ['--flash' as string]: scene.landFlash.toFixed(3) } as CSSProperties)
              : undefined;
          return (
            <div key={index} className={`film-line is-${line.kind}`} style={style}>
              <span className="film-gutter">{line.numbered ? number : ''}</span>
              <span className="film-text">
                <CodeText text={line.text} caret={line.caret} selection={line.selection} />
              </span>
            </div>
          );
        })}
      </div>
      {scene.terminalOpen && <Terminal scene={scene} />}
    </div>
  );
}

/**
 * The room's shared terminal. It is one PTY on the host's machine, so both
 * laptops show the same prompt, the same output and the same cursor; the tab
 * strip says who typed last, as the real panel does.
 */
function Terminal({ scene }: { scene: Scene }): JSX.Element {
  const prompt = <span className="film-term-prompt">payments-api $</span>;
  return (
    <div
      className="film-term"
      style={{ height: Math.round(150 * Math.min(1, spring(scene.t, T.termOpen, 220, 26))) }}
    >
      <div className="film-term-head">
        <span className="film-term-tab">
          <TerminalSquare size={9} aria-hidden="true" />
          Terminal 1
        </span>
        <Plus size={9} aria-hidden="true" className="film-muted" />
        {scene.lastTypedBy && <span className="film-term-who">last typed by {scene.lastTypedBy}</span>}
      </div>
      <div className="film-term-body">
        <p>
          {prompt} {scene.terminalCommand}
          {scene.terminalTyping && <span className="film-term-cursor" />}
        </p>
        {TERMINAL_OUTPUT.slice(0, scene.terminalLines).map((line) => (
          <p key={line.text} className={line.ok ? 'film-term-ok' : undefined}>
            {line.text}
          </p>
        ))}
        {scene.terminalDone && (
          <p>
            {prompt} <span className="film-term-cursor" />
          </p>
        )}
      </div>
    </div>
  );
}

function ToolStatus({ scene }: { scene: Scene }): JSX.Element {
  if (scene.landed) return <span className="film-tool-ok">+4 −1</span>;
  if (scene.card === 'approved') return <span className="film-tool-ok">approved</span>;
  if (scene.card === 'waiting') return <span className="film-tool-wait">waiting for the room</span>;
  return <span className="film-muted">proposing…</span>;
}

function ApprovalCard({ scene, viewer }: { scene: Scene; viewer: Viewer }): JSX.Element {
  const approved = scene.card === 'approved';
  const pointerOnIt = viewer === 'marcus' && scene.pointer.hover;
  const s = spring(scene.t, T.ask, 240, 20);
  return (
    <div
      className={`film-card ${approved ? 'is-approved' : ''}`}
      style={{ opacity: Math.min(1, s), transform: `scale(${(0.94 + 0.06 * s).toFixed(4)})`, transformOrigin: '50% 100%' }}
    >
      <p className="film-card-title">
        <ShieldAlert size={11} aria-hidden="true" />
        Edit needs approval
      </p>
      <p className="film-card-file">src/invoice.ts</p>
      {approved ? (
        <p className="film-card-done" style={pop(scene.t, T.approved)}>
          <Check size={11} aria-hidden="true" />
          Approved by Marcus
        </p>
      ) : (
        <>
          <p className="film-card-wait">Anyone can decide ({scene.countdown}s left)</p>
          <div className="film-card-actions">
            <span
              className={`film-approve ${pointerOnIt ? 'is-hover' : ''} ${
                viewer === 'marcus' && scene.pointer.pressed ? 'is-pressed' : ''
              }`}
            >
              Approve
            </span>
            <span className="film-deny">
              <X size={9} aria-hidden="true" />
              Deny
            </span>
          </div>
        </>
      )}
    </div>
  );
}

function Chat({ scene, viewer }: { scene: Scene; viewer: Viewer }): JSX.Element {
  const draft = viewer === 'marcus' ? scene.marcusDraft : '';
  const typing = viewer === 'marcus' && scene.t >= T.typeStart - 300 && scene.t < T.send;
  return (
    <div className="film-chat">
      <div className="film-chat-head">
        <MessageSquare size={10} aria-hidden="true" />
        Chat
        <span className="film-muted">agent</span>
      </div>
      <div className="film-messages">
        {scene.marcusPresent && (
          <p className="film-system" style={pop(scene.t, T.marcusReady)}>
            Marcus joined
          </p>
        )}
        {scene.promptSent && (
          <div className="film-msg" style={pop(scene.t, T.send, 10)}>
            <Avatar who="marcus" size={13} />
            <p>
              <span className="film-msg-name">Marcus</span>
              {MARCUS_PROMPT}
            </p>
          </div>
        )}
        {scene.agentThinking && (
          <p className="film-thinking">
            <Bot size={10} aria-hidden="true" />
            thinking<span className="film-dots" />
          </p>
        )}
        {scene.agentReply && (
          <div className="film-agent" style={pop(scene.t, T.replyStart, 8)}>
            <p className="film-agent-name">
              <Bot size={10} aria-hidden="true" />
              agent
            </p>
            <p>{scene.agentReply}</p>
          </div>
        )}
        {scene.toolShown && (
          <p className="film-tool" style={pop(scene.t, T.toolStart)}>
            <Pencil size={9} aria-hidden="true" />
            Edit src/invoice.ts
            <ToolStatus scene={scene} />
          </p>
        )}
        {scene.card !== 'none' && <ApprovalCard scene={scene} viewer={viewer} />}
      </div>
      <div className="film-prompt">
        <p className={draft ? 'film-draft' : 'film-placeholder'}>
          {draft || 'Message the agent'}
          {typing && <span className="film-caret" style={{ ['--c' as string]: COLORS.fg } as CSSProperties} />}
        </p>
        <SendHorizontal size={11} aria-hidden="true" className="film-send" />
      </div>
    </div>
  );
}

function Loading({ scene }: { scene: Scene }): JSX.Element {
  return (
    <div className="film-loading">
      <p>Opening the room link</p>
      <span className="film-loading-bar">
        <span style={{ transform: `scaleX(${scene.marcusLoad.toFixed(3)})` }} />
      </span>
    </div>
  );
}

/** One person's laptop: the same room, from their seat. */
export function RoomWindow({ scene, viewer }: { scene: Scene; viewer: Viewer }): JSX.Element {
  const loading = viewer === 'marcus' && !scene.marcusPresent;
  return (
    <div className="film-window">
      <div className="film-titlebar">
        <span className="film-lights">
          <span />
          <span />
          <span />
        </span>
        <span className="film-title">payments-api · SynCode</span>
        <span className="film-presence">
          <Avatar who="priya" />
          {scene.marcusPresent && <Avatar who="marcus" />}
        </span>
      </div>
      {loading ? (
        <Loading scene={scene} />
      ) : (
        <div className="film-body">
          <div className="film-activity">
            <Files size={12} aria-hidden="true" className="is-active" />
            <Search size={12} aria-hidden="true" />
            <GitBranch size={12} aria-hidden="true" />
          </div>
          <div className="film-tree">
            <p className="film-tree-head">payments-api</p>
            <p>src</p>
            <p className="is-open">invoice.ts</p>
            <p>retry.ts</p>
            <p>api.ts</p>
            <p className="film-tree-root">package.json</p>
          </div>
          <Editor scene={scene} viewer={viewer} />
          <Chat scene={scene} viewer={viewer} />
        </div>
      )}
      <div className="film-status">
        <span>
          <GitBranch size={9} aria-hidden="true" />
          main
        </span>
        <span>
          <Crown size={9} aria-hidden="true" />
          Priya is driving
        </span>
      </div>
    </div>
  );
}
