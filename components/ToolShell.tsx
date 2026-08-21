import Link from 'next/link';
import type { Tool } from '@/lib/tools';
import { toolJsonLd } from '@/lib/seo';

/**
 * Server-rendered wrapper for a tool page.
 *
 * Owns everything that matters to a crawler — heading, intro, JSON-LD — so the
 * interactive client component underneath carries only tool logic and no
 * marketing copy in its JavaScript bundle.
 */
export default function ToolShell({
  tool,
  children,
}: {
  tool: Tool;
  children: React.ReactNode;
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(toolJsonLd(tool)) }}
      />

      <nav className="mb-4 text-sm text-slate-500">
        <Link href="/" className="hover:text-accent">
          Tools
        </Link>
        <span className="mx-2 text-slate-300">/</span>
        <span className="text-slate-700">{tool.title}</span>
      </nav>

      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {tool.title}
        </h1>
        <p className="mt-2 max-w-2xl text-slate-600">{tool.description}</p>
      </header>

      {children}
    </>
  );
}
