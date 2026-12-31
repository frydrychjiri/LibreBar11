import type { WindowsSources } from './windowsProjectGenerator';

/**
 * Zdrojové soubory Windows aplikace ze složky windows/ pro webovou část (export zipu).
 * Textové soubory se vkládají jako ?raw; binární zvuky .wav se berou přes ?url bez poškození UTF-8 dekódováním.
 */
const raw = import.meta.glob(
  ['../../windows/**/*', '!**/*.wav', '!**/*.ico', '!**/*.jpg', '!**/*.jpeg', '!**/*.png'],
  {
    query: '?raw',
    import: 'default',
    eager: true,
  },
) as Record<string, string>;

const soundUrlsRaw = import.meta.glob('../../windows/Assets/Sounds/*.wav', {
  query: '?url',
  import: 'default',
  eager: true,
}) as Record<string, string>;

export const windowsSoundAssetUrls: Record<string, string> = Object.fromEntries(
  Object.entries(soundUrlsRaw).map(([key, url]) => [key.replace('../../windows/', ''), url]),
);

export const windowsSources: WindowsSources = Object.fromEntries(
  Object.entries(raw).map(([key, content]) => [key.replace('../../windows/', ''), content]),
);
