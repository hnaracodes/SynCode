import { KeyRound, Link2, Users } from 'lucide-react';

/** Three steps, one line each: the whole setup, at a glance. */
const STEPS = [
  { icon: KeyRound, title: 'Open a room', line: 'Paste an Anthropic Console key. It stays on the server.' },
  { icon: Link2, title: 'Share the link', line: 'The link is the invite. Anyone who opens it joins.' },
  { icon: Users, title: 'Build together', line: 'Prompt, edit and approve, all in the same room.' },
];

export function HowItWorks(): JSX.Element {
  return (
    <section id="how" aria-labelledby="how-heading" className="scroll-mt-16 px-4 pb-20 sm:px-6 sm:pb-28">
      <div className="mx-auto max-w-[1200px]">
        <h2 id="how-heading" className="text-[2.25rem] font-semibold leading-[1.08] tracking-[-0.03em] text-fg sm:text-5xl">
          Set up in a minute.
        </h2>
        <ol className="mt-12 grid gap-10 sm:grid-cols-3 sm:gap-8">
          {STEPS.map(({ icon: Icon, title, line }, index) => (
            <li key={title} className="relative">
              <div className="flex items-center gap-3">
                <span className="step-badge">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <span aria-hidden="true" className="text-sm font-medium tabular-nums text-fg-muted">
                  Step {index + 1}
                </span>
              </div>
              <h3 className="mt-5 text-xl font-semibold text-fg">{title}</h3>
              <p className="mt-1.5 text-base leading-relaxed text-fg-muted">{line}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
