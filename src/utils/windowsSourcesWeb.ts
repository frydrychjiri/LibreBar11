import type { WindowsSources } from './windowsProjectGenerator';

/**
 * Zdrojové soubory Windows aplikace ze složky windows/ pro webovou část (export zipu).
 * Vite je při sestavení vloží do balíčku jako text.
 */
const raw = import.meta.glob('../../windows/**/*', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

export const windowsSources: WindowsSources = Object.fromEntries(
  Object.entries(raw).map(([key, content]) => [key.replace('../../windows/', ''), content]),
);
