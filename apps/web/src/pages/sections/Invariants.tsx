import { Section } from '../components/Section.js';

const RULES = [
  {
    rule: 'Each agent is one process with one context window.',
    detail: (
      <>
        Every agent has exactly one live <code className="font-mono text-[0.9em] text-fg">query()</code>.
        Joining a room never forks, copies or restarts an agent.
      </>
    ),
  },
  {
    rule: 'The server orders and attributes every prompt.',
    detail:
      "A client can't forge who sent a prompt, claim to be the driver, or jump the queue. When instructions conflict, the driver's win. The server enforces this, not the interface.",
  },
  {
    rule: 'The event log is append-only.',
    detail:
      'No logged event is ever changed or deleted. Every view of the room, whether live, rejoined or replayed, is rebuilt from the log alone.',
  },
  {
    rule: 'API keys never reach a browser, the log or a URL.',
    detail: 'The key stays on the server, attached to the room, and is only used to create the SDK client.',
  },
];

export function Invariants(): JSX.Element {
  return (
    <Section
      headingId="invariants-heading"
      title="Four rules the server enforces"
      intro="None of them can be switched off. If one broke, the room's record would stop matching what happened."
    >
      <dl className="grid gap-x-10 gap-y-9 sm:grid-cols-2">
        {RULES.map(({ rule, detail }) => (
          <div key={rule}>
            <dt className="text-lg font-semibold leading-snug text-fg">{rule}</dt>
            <dd className="mt-2 text-base leading-relaxed text-fg-muted">{detail}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
