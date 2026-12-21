import { Download } from 'lucide-react';
import { DemoFilm } from '../demo/DemoFilm.js';

/**
 * The hero is the film. The page's job is to show two people using one agent,
 * and a headline can only claim that; the film shows it in under a minute. The
 * copy above it is short on purpose so the film starts above the fold on a
 * laptop screen.
 */
export function Hero(): JSX.Element {
  return (
    <section aria-labelledby="hero-heading" className="overflow-x-clip px-4 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-20">
      <div className="mx-auto max-w-[1200px]">
        <div className="grid gap-7 lg:grid-cols-12 lg:items-end lg:gap-12">
          <h1
            id="hero-heading"
            className="text-[2.5rem] font-semibold leading-[1.04] tracking-[-0.03em] text-fg sm:text-6xl lg:col-span-7 lg:text-[4.25rem]"
          >
            One coding agent, shared live with your whole team.
          </h1>

          <div className="lg:col-span-5 lg:pb-2">
            <p className="max-w-[34rem] text-lg leading-relaxed text-fg-muted">
              Everyone opens the same link and watches the same agent work. Anyone can prompt it
              or edit the files, and anything risky waits until someone in the room approves it.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
              <a
                href="/new"
                className="flex min-h-11 items-center rounded-md bg-accent px-6 py-3 text-base font-semibold text-on-accent transition-colors duration-150 hover:bg-accent-hover"
              >
                Open a room
              </a>
              {/*
                The desktop app is the second action, not a second primary:
                "Open a room" needs nothing installed and is the fastest way to
                see what this is. "How it works" lives in the header; here it
                wrapped onto a row of its own and read as a stray control.
              */}
              <a
                href="/download"
                className="flex min-h-11 items-center gap-2 rounded-md border border-border-strong px-5 py-3 text-base font-medium text-fg transition-colors duration-150 hover:bg-surface"
              >
                <Download size={18} aria-hidden="true" />
                Download the app
              </a>
            </div>

            {/*
              Said before the download, not after: someone who meets the OS
              warning without warning concludes the file is broken.
            */}
            <p className="mt-4 text-sm leading-relaxed text-fg-muted">
              The desktop app is free for macOS, Windows and Linux.{' '}
              <a
                href="/download"
                className="underline decoration-border-strong underline-offset-4 hover:text-fg"
              >
                It&rsquo;s an unsigned build, so your OS will warn on first launch.
              </a>
            </p>
          </div>
        </div>

        <div id="demo" className="mt-12 scroll-mt-20 sm:mt-16">
          <DemoFilm />
        </div>
      </div>
    </section>
  );
}
