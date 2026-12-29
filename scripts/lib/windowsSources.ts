import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { WindowsSources } from '../../src/utils/windowsProjectGenerator';

/** Načte všechny soubory ze složky windows/ (cesta uvnitř projektu s lomítky -> obsah). */
export function loadWindowsSources(): WindowsSources {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../windows');
  const result: WindowsSources = {};
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else result[path.relative(root, full).split(path.sep).join('/')] = fs.readFileSync(full, 'utf8');
    }
  };
  walk(root);
  return result;
}
