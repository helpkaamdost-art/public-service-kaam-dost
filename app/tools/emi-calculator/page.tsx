import type { Metadata } from 'next';
import ToolShell from '@/components/ToolShell';
import { getTool } from '@/lib/tools';
import { toolMetadata } from '@/lib/seo';
import EmiCalculator from './EmiCalculator';

const tool = getTool('emi-calculator')!;

export const metadata: Metadata = toolMetadata(tool);

export default function Page() {
  return (
    <ToolShell tool={tool}>
      <EmiCalculator />

      <section className="mt-8 space-y-4 text-sm text-slate-600">
        <h2 className="text-lg font-semibold text-slate-900">
          How EMI is actually calculated
        </h2>
        <p>
          Indian lenders use the reducing-balance method. Each month, interest is
          charged only on the balance still outstanding, and whatever is left of
          your EMI goes towards the principal.
        </p>
        <pre className="code-block overflow-x-auto rounded-lg p-4 text-xs">
          <code>{`EMI = P × r × (1 + r)^n / ((1 + r)^n − 1)

P = loan amount
r = annual rate ÷ 12 ÷ 100   (monthly rate)
n = tenure in months`}</code>
        </pre>

        <h3 className="pt-2 font-semibold text-slate-900">
          Why is early EMI almost all interest?
        </h3>
        <p>
          Because interest is charged on the outstanding balance, and early on that
          balance is nearly the full loan. On a 20-year home loan, the first
          instalment is typically around 70% interest. The schedule above makes the
          crossover visible — scroll to the month where the blue column overtakes
          the amber one.
        </p>

        <h3 className="pt-2 font-semibold text-slate-900">
          What this calculator does not include
        </h3>
        <p>
          Processing fees, insurance bundled into the loan, GST on charges, and any
          floating-rate revision. Your actual sanction letter will differ. Treat
          this as a planning tool, not a quotation, and confirm the numbers with
          your lender before committing.
        </p>
      </section>
    </ToolShell>
  );
}
