import { Section } from '../components/Section.js';

const FACTS = [
  {
    title: 'The room is the boundary',
    body: "Whatever the agent can do in a room, every participant can ask it to do and approve. Invite the people you'd pair with.",
  },
  {
    title: 'Your key stays on the server',
    body: "The Console key you paste never reaches a browser or a URL, and it's scrubbed from the event log before anything is written.",
  },
  {
    title: 'Every decision is on the record',
    body: 'Prompts, approvals, denials and interrupts go into a log that is never edited, so you can always see who signed off on what.',
  },
] as const;

export function SecurityHonesty(): JSX.Element {
  return (
    <Section
      id="trust"
      headingId="security-honesty-heading"
      title="A shared room is a shared security boundary."
      intro="SynCode is built for people who already trust each other with the repository."
    >
      <div className="grid gap-10 sm:grid-cols-3 sm:gap-8">
        {FACTS.map((fact) => (
          <div key={fact.title}>
            <h3 className="text-lg font-semibold leading-snug text-fg">{fact.title}</h3>
            <p className="mt-3 text-base leading-relaxed text-fg-muted">{fact.body}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 border-l-2 border-warn pl-5">
        <p className="text-lg font-semibold text-fg">SynCode has no isolation between rooms.</p>
        <p className="mt-2 max-w-prose text-base leading-relaxed text-fg-muted">
          All rooms on a server share one process and one filesystem, so room A can in principle
          reach room B&rsquo;s working directory. Run your own instance for work you wouldn&rsquo;t
          share.
        </p>
        <a
          href="/security"
          className="mt-5 inline-flex min-h-11 items-center rounded-md border border-border-strong px-5 py-2.5 text-base font-medium text-fg transition-colors duration-150 hover:bg-surface"
        >
          Read the security model
        </a>
      </div>
    </Section>
  );
}
