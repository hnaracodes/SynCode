import { Section } from '../components/Section.js';

const POINTS = [
  {
    title: 'Everyone re-explains the context',
    body: 'Each teammate runs their own agent with their own copy of the conversation. Whoever joins late starts from zero, and the copies drift apart.',
  },
  {
    title: 'A screen share has one keyboard',
    body: 'The usual workaround lags, one person types, and everyone else watches a cursor. Nobody else can drive without taking over the call.',
  },
  {
    title: 'Nobody knows who approved what',
    body: "When an agent runs a destructive command, there's usually no record of who signed off on it, or whether anyone did.",
  },
];

export function Problem(): JSX.Element {
  return (
    <Section headingId="problem-heading" title="Sharing an agent is awkward today">
      <div className="grid gap-10 sm:grid-cols-3 sm:gap-8">
        {POINTS.map(({ title, body }) => (
          <div key={title}>
            <h3 className="text-lg font-semibold leading-snug text-fg">{title}</h3>
            <p className="mt-3 text-base leading-relaxed text-fg-muted">{body}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}
