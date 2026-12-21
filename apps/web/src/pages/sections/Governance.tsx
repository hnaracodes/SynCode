import { CheckCircle2, ShieldAlert, XCircle } from 'lucide-react';
import { Section } from '../components/Section.js';

export function Governance(): JSX.Element {
  return (
    <Section id="governance" headingId="governance-heading" title="The room decides what the agent may do">
      <div className="grid items-start gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="max-w-prose space-y-4 text-base leading-relaxed text-fg-muted">
          <p className="text-lg text-fg">
            Before a risky tool call runs, everyone in the room sees it, not only the person
            driving. Anyone can approve or deny it, and the first answer counts. A request nobody
            answers within 120 seconds is denied.
          </p>
          <p>
            Approving isn&rsquo;t tied to the driver token. Driving is a turn at the keyboard;
            approval belongs to the whole room.
          </p>
          <p>
            When the room trusts the task, anyone can switch on auto mode. The agent&rsquo;s
            requests are then approved without a vote, and the log records who switched it on.
          </p>
        </div>

        {/* The approval card as the room shows it. Illustration only. */}
        <div
          aria-hidden="true"
          className="w-full max-w-md overflow-hidden rounded-lg border border-warn/60 bg-surface"
        >
          <div className="flex items-center justify-between border-b border-warn/30 bg-warn/10 px-4 py-2.5">
            <span className="flex items-center gap-2 text-sm font-semibold text-warn">
              <ShieldAlert size={16} />
              Bash
            </span>
            <span className="text-xs tabular-nums text-fg-muted">47s to decide</span>
          </div>
          <div className="p-4">
            <pre className="mb-4 overflow-x-auto rounded-md bg-bg p-3 font-mono text-xs text-fg">
              rm -rf build/ &amp;&amp; npm run build
            </pre>
            <div className="flex flex-wrap gap-3">
              <span className="flex items-center gap-1.5 rounded-md bg-accent px-3 py-2 text-sm font-semibold text-on-accent">
                <CheckCircle2 size={16} />
                Approve
              </span>
              <span className="flex items-center gap-1.5 rounded-md border border-border-strong px-3 py-2 text-sm font-medium text-fg">
                <XCircle size={16} />
                Deny
              </span>
            </div>
            <p className="mt-3 text-xs text-fg-muted">Anyone in the room can decide this.</p>
          </div>
        </div>
      </div>
    </Section>
  );
}
