import type { CSSProperties, ReactNode } from 'react';
import { Bot, Check, ShieldAlert, TerminalSquare, X } from 'lucide-react';
import { CodeText, type Caret } from '../demo/code.js';
import { PEOPLE } from '../demo/RoomWindow.js';
import { COLORS } from '../../design/tokens.js';

/**
 * The product, shown rather than described. Each tile is one thing a room
 * does, with a short title, one line, and a working-looking piece of the real
 * UI in the app's own colours. Tile sizes vary on purpose: the big two are
 * the product's core (everyone in one room, the room approves).
 */

function Tile({
  id,
  title,
  line,
  children,
  className = '',
}: {
  id?: string;
  title: string;
  line: string;
  children: ReactNode;
  className?: string;
}): JSX.Element {
  return (
    <article id={id} className={`feature-tile scroll-mt-24 ${className}`}>
      <div className="feature-visual ui-dark" aria-hidden="true">
        {children}
      </div>
      <div className="px-6 pb-6 pt-5 sm:px-7 sm:pb-7">
        <h3 className="text-xl font-semibold tracking-[-0.01em] text-fg">{title}</h3>
        <p className="mt-1.5 max-w-[42ch] text-base leading-relaxed text-fg-muted">{line}</p>
      </div>
    </article>
  );
}

const caret = (who: 'priya' | 'marcus', at: number): Caret => ({ at, color: PEOPLE[who].color, label: PEOPLE[who].name });

function Editor({ lines }: { lines: { text: string; caret?: Caret; kind?: 'ghost' | 'removed' }[] }): JSX.Element {
  return (
    <div className="mini-editor">
      {lines.map((line, i) => (
        <div key={i} className={`mini-line ${line.kind ? `is-${line.kind}` : ''}`}>
          <span className="mini-gutter">{line.kind === 'ghost' ? '' : i + 1}</span>
          <span className="mini-text">
            <CodeText text={line.text} caret={line.caret} />
          </span>
        </div>
      ))}
    </div>
  );
}

function Avatar({ who }: { who: 'priya' | 'marcus' }): JSX.Element {
  return (
    <span className="mini-avatar" style={{ backgroundColor: PEOPLE[who].color }}>
      {PEOPLE[who].initial}
    </span>
  );
}

function RoomVisual(): JSX.Element {
  return (
    <div className="mini-window">
      <div className="mini-titlebar">
        <span className="mini-lights" />
        <span className="mini-title">payments-api</span>
        <span className="flex gap-1">
          <Avatar who="priya" />
          <Avatar who="marcus" />
          <span className="mini-avatar mini-agent">
            <Bot size={11} />
          </span>
        </span>
      </div>
      <Editor
        lines={[
          { text: "import { retry } from './retry';" },
          { text: '' },
          { text: 'export async function fetchInvoice(id: string) {' },
          { text: '  // billing returns 502s while it deploys', caret: caret('priya', 42) },
          { text: '  const res = await retry(' },
          { text: '    () => fetch(invoiceUrl(id)),' },
          { text: '    { attempts: 5, backoffMs: 250 },', caret: caret('marcus', 36) },
          { text: '  );' },
          { text: '  return res.json();' },
          { text: '}' },
        ]}
      />
    </div>
  );
}

function ApprovalVisual(): JSX.Element {
  return (
    <div className="flex h-full flex-col justify-center gap-3 px-6 py-8 sm:px-8">
      <div className="mini-card">
        <p className="mini-card-title">
          <ShieldAlert size={14} />
          Bash wants to run
        </p>
        <pre className="mini-card-cmd">rm -rf build/ &amp;&amp; npm run build</pre>
        <div className="flex items-center gap-2">
          <span className="mini-approve">
            <Check size={13} />
            Approve
          </span>
          <span className="mini-deny">
            <X size={12} />
            Deny
          </span>
          <span className="ml-auto text-[12px] text-fg-muted">47s</span>
        </div>
      </div>
      <p className="mini-approved">
        <Avatar who="marcus" />
        <span>
          <strong className="font-semibold text-fg">Marcus</strong> approved. He wasn&rsquo;t driving.
        </span>
      </p>
    </div>
  );
}

function GhostVisual(): JSX.Element {
  return (
    <div className="mini-window">
      <div className="mini-titlebar">
        <span className="mini-lights" />
        <span className="mini-title">invoice.ts</span>
      </div>
      <Editor
        lines={[
          { text: 'export async function fetchInvoice(id: string) {' },
          { text: '  const res = await fetch(invoiceUrl(id));', kind: 'removed' },
          { text: '  const res = await retry(', kind: 'ghost' },
          {
            text: '    () => fetch(invoiceUrl(id)),',
            kind: 'ghost',
            caret: { at: 32, color: COLORS.accentFg, label: 'agent' },
          },
          { text: '  return res.json();' },
        ]}
      />
    </div>
  );
}

function TerminalVisual(): JSX.Element {
  return (
    <div className="mini-term">
      <div className="mini-term-head">
        <span className="mini-term-tab">
          <TerminalSquare size={12} />
          Terminal 1
        </span>
        <span className="ml-auto text-fg-muted">last typed by Marcus</span>
      </div>
      <div className="mini-term-body">
        <p>
          <span className="text-success">payments-api $</span> npm test -- invoice
        </p>
        <p className="term-line text-success" style={{ '--i': 1 } as CSSProperties}>
          ✓ src/invoice.test.ts (4 tests) 38ms
        </p>
        <p className="term-line text-success" style={{ '--i': 2 } as CSSProperties}>
          {'  '}✓ retries a 502 from billing
        </p>
        <p className="term-line" style={{ '--i': 3 } as CSSProperties}>
          {'     '}Tests  4 passed (4)
        </p>
      </div>
    </div>
  );
}

const LOG = [
  { seq: 41, type: 'user_prompt', who: 'Marcus' },
  { seq: 46, type: 'permission_requested', who: 'Edit src/invoice.ts' },
  { seq: 47, type: 'permission_decided', who: 'allow, by Marcus' },
  { seq: 48, type: 'file_edited', who: 'src/invoice.ts' },
  { seq: 64, type: 'terminal_typed', who: 'Marcus' },
];

function LogVisual(): JSX.Element {
  return (
    <div className="mini-log">
      {LOG.map((entry) => (
        <div key={entry.seq} className="mini-log-entry">
          <span className="mini-log-seq">{entry.seq}</span>
          <span className="mini-log-type">{entry.type}</span>
          <span className="mini-log-who">{entry.who}</span>
        </div>
      ))}
    </div>
  );
}

export function Features(): JSX.Element {
  return (
    <section aria-labelledby="features-heading" className="px-4 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto max-w-[1200px]">
        <h2
          id="features-heading"
          className="max-w-[22ch] text-[2.25rem] font-semibold leading-[1.08] tracking-[-0.03em] text-fg [text-wrap:balance] sm:text-5xl"
        >
          Everything happens in one room.
        </h2>

        <div className="mt-12 grid gap-4 lg:grid-cols-12">
          <Tile
            className="lg:col-span-7"
            title="Everyone, one agent, one file"
            line="Open the same link and work in the same files, with everyone's cursor on screen."
          >
            <RoomVisual />
          </Tile>
          <Tile
            id="governance"
            className="lg:col-span-5"
            title="The room approves"
            line="Nothing risky runs until someone in the room says yes. Anyone can, not just the driver."
          >
            <ApprovalVisual />
          </Tile>
          <Tile
            className="lg:col-span-5"
            title="Watch it type"
            line="The agent's edits stream in as proposals before they touch a file."
          >
            <GhostVisual />
          </Tile>
          <Tile
            className="lg:col-span-7"
            title="A terminal you share"
            line="Rooms hosted from the desktop app share one terminal. Everyone sees the output."
          >
            <TerminalVisual />
          </Tile>
          <Tile
            className="is-wide lg:col-span-12"
            title="Every step on the record"
            line="Who asked, who approved, what changed. The log is append-only."
          >
            <LogVisual />
          </Tile>
        </div>
      </div>
    </section>
  );
}
