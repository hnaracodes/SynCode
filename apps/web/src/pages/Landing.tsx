import { SiteHeader } from './components/SiteHeader.js';
import { SiteFooter } from './components/SiteFooter.js';
import { Hero } from './sections/Hero.js';
import { Problem } from './sections/Problem.js';
import { HowItWorks } from './sections/HowItWorks.js';
import { Governance } from './sections/Governance.js';
import { Invariants } from './sections/Invariants.js';
import { SecurityHonesty } from './sections/SecurityHonesty.js';
import { SynCodeWanderer } from '../components/SynCodeBlob.js';

export function Landing(): JSX.Element {
  return (
    <div className="landing min-h-screen bg-bg text-fg">
      {/* An overlay with pointer-events:none, so the mascot can never take a
          click meant for a link. */}
      <SynCodeWanderer />
      <SiteHeader />
      <main id="main">
        {/* The hero holds the film. Everything below is plain on purpose: it
            is easier to believe once you have watched the film once, and
            nothing down here should compete with it for attention. */}
        <Hero />
        <Problem />
        <HowItWorks />
        <Governance />
        <Invariants />
        <SecurityHonesty />
      </main>
      <SiteFooter />
    </div>
  );
}
