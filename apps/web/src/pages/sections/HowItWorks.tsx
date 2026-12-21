import { Section } from '../components/Section.js';

/** A real sequence, so it is numbered: you do these in this order. */
const STEPS = [
  {
    title: 'Paste an Anthropic Console API key',
    body: 'Use a Console key (sk-ant-…). It stays on the server for as long as the room exists.',
  },
  {
    title: 'Share the room link',
    body: 'The link is the credential. Anyone who opens it joins as a full participant.',
  },
  {
    title: 'Everyone can prompt',
    body: 'The server puts every prompt in order and records who sent it. None are dropped.',
  },
  {
    title: 'The room approves risky actions',
    body: 'Before the agent runs a risky tool call, it waits for someone in the room to approve or deny it.',
  },
];

export function HowItWorks(): JSX.Element {
  return (
    <Section id="how" headingId="how-heading" title="How a room works">
      <ol className="grid gap-x-10 gap-y-10 sm:grid-cols-2">
        {STEPS.map(({ title, body }, index) => (
          <li key={title} className="flex gap-5">
            <span
              aria-hidden="true"
              className="w-8 shrink-0 text-[2rem] font-light leading-none tabular-nums text-fg-muted"
            >
              {index + 1}
            </span>
            <div>
              <h3 className="text-lg font-semibold leading-snug text-fg">{title}</h3>
              <p className="mt-2 text-base leading-relaxed text-fg-muted">{body}</p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}
