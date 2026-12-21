import type { CSSProperties, ReactNode } from 'react';
import { COLORS } from '../../design/tokens.js';

/**
 * Just enough TypeScript highlighting for the film's one file, in the Dark+
 * colours the real editor uses. A real grammar would be a large dependency for
 * eight lines of code the film itself wrote.
 */
const TOKEN =
  /(\/\/.*$)|('(?:[^'\\]|\\.)*'?)|\b(import|from|export|await|if|throw|return)\b|\b(async|function|const|new)\b|\b(\d+)\b|\b([A-Z][A-Za-z0-9]*)\b|\b([a-z_$][\w$]*)(?=\()|([A-Za-z_$][\w$]*)/g;

const GROUP_COLORS = [
  COLORS.synComment,
  COLORS.synString,
  COLORS.synControl,
  COLORS.synKeyword,
  COLORS.synNumber,
  COLORS.synType,
  COLORS.synFunction,
  COLORS.synVariable,
];

interface Token {
  text: string;
  color: string;
}

export function tokenize(text: string): Token[] {
  const out: Token[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    const start = match.index ?? 0;
    if (start > last) out.push({ text: text.slice(last, start), color: COLORS.fg });
    const group = match.slice(1).findIndex((g) => g !== undefined);
    out.push({ text: match[0], color: GROUP_COLORS[group] ?? COLORS.fg });
    last = start + match[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), color: COLORS.fg });
  return out;
}

export interface Caret {
  at: number;
  color: string;
  /** A name flag, for somebody else's cursor. Your own caret has none. */
  label?: string;
}

export interface Selection {
  from: number;
  to: number;
  color: string;
}

/**
 * A caret, and for somebody else's a name flag. At the end of a line the flag
 * sits beside the caret, where it covers nothing; mid-line it rides above, so
 * it never hides the text being edited.
 */
function CaretMark({ caret, atEnd }: { caret: Caret; atEnd: boolean }): JSX.Element {
  return (
    <span className="film-caret" style={{ ['--c' as string]: caret.color } as CSSProperties}>
      {caret.label && <span className={`film-flag ${atEnd ? 'is-beside' : ''}`}>{caret.label}</span>}
    </span>
  );
}

/** One line of code, highlighted, with an optional caret and selection drawn inline. */
export function CodeText({
  text,
  caret,
  selection,
}: {
  text: string;
  caret?: Caret;
  selection?: Selection;
}): JSX.Element {
  const cuts = [selection?.from, selection?.to, caret?.at]
    .filter((n): n is number => n !== undefined)
    .sort((a, b) => a - b);

  const nodes: ReactNode[] = [];
  let pos = 0;
  let key = 0;
  const push = (piece: string, color: string, start: number): void => {
    if (caret && caret.at === start) {
      nodes.push(<CaretMark key={`c${key++}`} caret={caret} atEnd={false} />);
    }
    if (piece === '') return;
    const selected = selection !== undefined && start >= selection.from && start < selection.to;
    nodes.push(
      <span
        key={key++}
        style={{ color, backgroundColor: selected ? selection?.color : undefined }}
      >
        {piece}
      </span>,
    );
  };

  for (const token of tokenize(text)) {
    let from = 0;
    for (const cut of cuts) {
      const local = cut - pos;
      if (local > from && local < token.text.length) {
        push(token.text.slice(from, local), token.color, pos + from);
        from = local;
      }
    }
    push(token.text.slice(from), token.color, pos + from);
    pos += token.text.length;
  }
  if (caret && caret.at >= text.length) nodes.push(<CaretMark key="end" caret={caret} atEnd />);
  return <>{nodes}</>;
}
