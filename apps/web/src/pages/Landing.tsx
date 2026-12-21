import { SiteHeader } from './components/SiteHeader.js';
import { SiteFooter } from './components/SiteFooter.js';
import { Hero } from './sections/Hero.js';
import { Features } from './sections/Features.js';
import { HowItWorks } from './sections/HowItWorks.js';
import { SecurityHonesty } from './sections/SecurityHonesty.js';
import { FinalCta } from './sections/FinalCta.js';
import { SynCodeWanderer } from '../components/SynCodeBlob.js';

export function Landing(): JSX.Element {
  return (
    <div className="landing min-h-screen bg-bg text-fg">
      {/* An overlay with pointer-events:none, so the mascot can never take a
          click meant for a link. */}
      <SynCodeWanderer />
      <SiteHeader />
      <main id="main">
        {/* The film, then the product shown tile by tile, then setup, trust
            and one last ask. Pictures carry the page; text stays a line long. */}
        <Hero />
        <Features />
        <HowItWorks />
        <SecurityHonesty />
        <FinalCta />
      </main>
      <SiteFooter />
    </div>
  );
}
