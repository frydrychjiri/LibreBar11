import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { WindowsSources } from '../../src/utils/windowsProjectGenerator';

/** Načte všechny textové a zvukové soubory ze složky windows/ (cesta uvnitř projektu s lomítky -> obsah). */
export function loadWindowsSources(): WindowsSources {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../windows');
  const result: WindowsSources = {};
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else {
        const rel = path.relative(root, full).split(path.sep).join('/');
        const ext = path.extname(entry.name).toLowerCase();
        if (ext === '.wav') {
          result[rel] = new Uint8Array(fs.readFileSync(full));
        } else if (ext === '.ico' || ext === '.jpg' || ext === '.jpeg' || ext === '.png') {
          // Binary image assets are supplied by appIconData.ts / qrAssetsData.ts.
          continue;
        } else {
          result[rel] = fs.readFileSync(full, 'utf8');
        }
      }
    }
  };
  walk(root);
  return result;
}
