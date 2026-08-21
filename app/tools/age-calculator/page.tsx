import type { Metadata } from 'next';
import ToolShell from '@/components/ToolShell';
import { getTool } from '@/lib/tools';
import { toolMetadata } from '@/lib/seo';
import AgeCalculator from './AgeCalculator';

const tool = getTool('age-calculator')!;

export const metadata: Metadata = toolMetadata(tool);

export default function Page() {
  return (
    <ToolShell tool={tool}>
      <AgeCalculator />

      <section className="mt-8 space-y-4 text-sm text-slate-600">
        <h2 className="text-lg font-semibold text-slate-900">
          Checking age for an exam or application
        </h2>
        <p>
          Most recruitment and entrance exams define eligibility as your age on a
          specific cut-off date, not today. Set the second field to that date and
          you will get the figure the form actually wants.
        </p>

        <h3 className="pt-2 font-semibold text-slate-900">
          Why not just divide the days by 365?
        </h3>
        <p>
          Because age is a calendar concept, not an elapsed-time one. Leap years
          and unequal month lengths mean dividing total days by 365.25 drifts by
          several days over a lifetime. This tool counts calendar years, then
          months, then borrows days from the previous month — the same way a
          registrar would.
        </p>

        <h3 className="pt-2 font-semibold text-slate-900">
          What about 29 February birthdays?
        </h3>
        <p>
          In non-leap years the birthday is treated as 1 March, which matches
          standard Indian administrative practice. If a specific form tells you
          otherwise, follow the form.
        </p>
      </section>
    </ToolShell>
  );
}
