import type { ReactNode } from 'react';

/**
 * One rhythm for every section under the film: the heading holds the left
 * third, the substance the right two. The rule above each section marks where
 * one topic ends; nothing else on these sections is boxed, so the film stays
 * the one loud thing on the page.
 */
export function Section({
  id,
  headingId,
  title,
  intro,
  children,
}: {
  id?: string;
  headingId: string;
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}): JSX.Element {
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="scroll-mt-16 px-4 sm:px-6"
    >
      <div className="mx-auto grid max-w-[1200px] gap-8 border-t border-border py-16 sm:py-20 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-4">
          <h2
            id={headingId}
            className="max-w-[20ch] text-[1.75rem] font-semibold leading-[1.15] tracking-[-0.02em] text-fg sm:text-[2.125rem]"
          >
            {title}
          </h2>
          {intro && <p className="mt-4 max-w-[38ch] text-base leading-relaxed text-fg-muted">{intro}</p>}
        </div>
        <div className="lg:col-span-8">{children}</div>
      </div>
    </section>
  );
}
