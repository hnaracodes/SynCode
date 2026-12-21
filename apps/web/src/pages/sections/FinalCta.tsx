import { Download } from 'lucide-react';
import { SynCodeBlob } from '../../components/SynCodeBlob.js';

/** The last thing on the page: one ask, the two ways to answer it. */
export function FinalCta(): JSX.Element {
  return (
    <section aria-labelledby="cta-heading" className="px-4 pb-24 sm:px-6 sm:pb-32" data-mascot-avoid>
      <div className="final-cta mx-auto flex max-w-[1200px] flex-col items-center px-6 py-16 text-center sm:py-20">
        <SynCodeBlob size={84} emote="wave" />
        <h2 id="cta-heading" className="mt-6 text-[2.25rem] font-semibold leading-[1.08] tracking-[-0.03em] text-fg sm:text-5xl">
          Bring your team into the room.
        </h2>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a
            href="/new"
            className="flex min-h-11 items-center rounded-md bg-accent px-6 py-3 text-base font-semibold text-on-accent transition-colors duration-150 hover:bg-accent-hover"
          >
            Open a room
          </a>
          <a
            href="/download"
            className="flex min-h-11 items-center gap-2 rounded-md border border-border-strong px-5 py-3 text-base font-medium text-fg transition-colors duration-150 hover:bg-surface"
          >
            <Download size={18} aria-hidden="true" />
            Download the app
          </a>
        </div>
      </div>
    </section>
  );
}
