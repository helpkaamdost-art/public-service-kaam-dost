import type { Metadata } from 'next';
import ToolShell from '@/components/ToolShell';
import { getTool } from '@/lib/tools';
import { toolMetadata } from '@/lib/seo';
import UnitConverter from './UnitConverter';

const tool = getTool('unit-converter')!;

export const metadata: Metadata = toolMetadata(tool);

export default function Page() {
  return (
    <ToolShell tool={tool}>
      <UnitConverter />

      <section className="mt-8 space-y-4 text-sm text-slate-600">
        <h2 className="text-lg font-semibold text-slate-900">
          Why &ldquo;1 bigha = X sq ft&rdquo; has no single answer
        </h2>
        <p>
          Bigha is a pre-metric revenue unit that was never unified across India.
          A bigha in Uttar Pradesh is roughly 27,000 sq ft; in Uttarakhand it is
          about 6,804 sq ft — a four-fold difference for the same word. Rajasthan
          uses two sizes side by side, pucca and kachha. Any site that gives you
          one number for bigha is guessing which state you are in.
        </p>
        <p>
          That is why this converter asks for your state first. Katha and biswa
          behave the same way, since both are defined as fractions of the local
          bigha.
        </p>

        <h3 className="pt-2 font-semibold text-slate-900">Units that are fixed</h3>
        <p>
          Gaj, cent, decimal, marla, kanal, ground, guntha, acre and hectare do have
          stable definitions. A gaj is exactly one square yard, so 9 sq ft. A cent is
          1/100 of an acre, so 435.6 sq ft. A decimal is the same size as a cent —
          the two words are regional preferences for one unit.
        </p>

        <h3 className="pt-2 font-semibold text-slate-900">
          Before you rely on this for a deal
        </h3>
        <p>
          Use the converter to sanity-check what a seller or broker tells you, then
          verify against the recorded measurement in your local revenue office.
          Land is one of the few purchases where a 10% unit error is life-changing,
          and no web tool should be the final word on it.
        </p>
      </section>
    </ToolShell>
  );
}
