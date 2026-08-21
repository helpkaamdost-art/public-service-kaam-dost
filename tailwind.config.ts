import type { Config } from 'tailwindcss';

/**
 * Colours resolve through CSS custom properties rather than being hard-coded.
 *
 * The site had roughly 350 colour utilities spread across its components. Adding
 * a `dark:` variant to each one would have meant 350 chances to miss a spot, and
 * every future component would carry the same tax forever.
 *
 * Pointing the palette at variables instead means dark mode is one block of CSS
 * in globals.css: the *values* behind `slate-900` change, and every element
 * using it follows. Nothing in the components needs to know a theme exists.
 *
 * Two consequences worth knowing before editing:
 *
 *  - The scale inverts in dark mode. `slate-900` is near-black in light and
 *    near-white in dark, because it is used for headings and headings need to
 *    contrast with the page either way. So read these names as "most prominent"
 *    through to "least", not as literal darkness.
 *
 *  - Values are space-separated RGB channels, not hex. That is what lets the
 *    alpha modifiers keep working — `bg-slate-900/70` needs to inject its own
 *    opacity, which it cannot do through a hex variable.
 */

const withAlpha = (variable: string) => `rgb(var(${variable}) / <alpha-value>)`;

const scale = (prefix: string, steps: number[]) =>
  Object.fromEntries(steps.map((step) => [step, withAlpha(`--c-${prefix}-${step}`)]));

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Card and input backgrounds. Deliberately not `white`: `text-white`
        // sits on brand-coloured buttons and must stay white in both themes,
        // so the surface needs a name of its own.
        surface: withAlpha('--c-surface'),
        'surface-muted': withAlpha('--c-surface-muted'),

        // Brand-coloured text. Separate from `brand` because a fill and a
        // label need opposite adjustments in dark mode — see globals.css.
        accent: withAlpha('--c-accent'),

        slate: scale('slate', [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]),
        brand: scale('brand', [50, 100, 200, 500, 600, 700]),
        red: scale('red', [50, 200, 500, 600, 700]),
        amber: scale('amber', [50, 200, 800]),
        emerald: scale('emerald', [50, 700]),
      },
    },
  },
  plugins: [],
};

export default config;
