import { KeyRound, ScrollText, ShieldCheck, TriangleAlert } from 'lucide-react';

const CHECKS = [
  { icon: KeyRound, text: 'Your API key never leaves the server.' },
  { icon: ShieldCheck, text: "The agent's file tools can't open .env files, keys, or anything outside the project." },
  { icon: ScrollText, text: 'Every prompt and approval goes in a log that is never edited.' },
];

/** The trust model in one band: the boundary, three facts, and the one caveat. */
export function SecurityHonesty(): JSX.Element {
  return (
    <section id="trust" aria-labelledby="security-honesty-heading" className="scroll-mt-16 px-4 pb-20 sm:px-6 sm:pb-28">
      <div className="trust-band mx-auto grid max-w-[1200px] gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <h2
            id="security-honesty-heading"
            className="text-[2rem] font-semibold leading-[1.1] tracking-[-0.025em] text-fg sm:text-[2.5rem]"
          >
            A shared room is a shared security boundary.
          </h2>
          <p className="mt-4 max-w-[44ch] text-lg leading-relaxed text-fg-muted">
            Invite the people you&rsquo;d pair with. Everyone in a room can ask the agent to do what the
            room can do.
          </p>
          <a
            href="/security"
            className="mt-7 inline-flex min-h-11 items-center rounded-md border border-border-strong px-5 py-2.5 text-base font-medium text-fg transition-colors duration-150 hover:bg-surface-2"
          >
            Read the security model
          </a>
        </div>
        <ul className="flex flex-col gap-3">
          {CHECKS.map(({ icon: Icon, text }) => (
            <li key={text} className="trust-check">
              <Icon size={18} aria-hidden="true" className="shrink-0 text-accent-fg" />
              <span>{text}</span>
            </li>
          ))}
          <li className="trust-check is-warn">
            <TriangleAlert size={18} aria-hidden="true" className="shrink-0 text-warn" />
            <span>
              <strong className="font-semibold text-fg">SynCode has no isolation between rooms.</strong>{' '}
              Run your own instance for work you wouldn&rsquo;t share.
            </span>
          </li>
        </ul>
      </div>
    </section>
  );
}
