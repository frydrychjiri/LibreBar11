import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { generateWindowsProjectFiles } from '../src/utils/windowsProjectGenerator';
import type { WindowsAppConfig } from '../src/types/glucose';

export const DEFAULT_VERIFICATION_CONFIG: WindowsAppConfig = {
  unit: 'mmol',
  placementMode: 'both',
  widgetTaskbarSide: 'left',
  taskbarMonitorTarget: '',
  trayStyle: 'solid_card',
  widgetSize: 'standard',
  widgetBorderWidth: 'thin',
  targetLowMgDl: 70,
  targetHighMgDl: 180,
  lowThresholdMgDl: 70,
  highThresholdMgDl: 180,
  pollIntervalSec: 60,
  snoozeMinutes: 15,
  enableStaleGrayout: true,
  staleMinutes: 15,
  chartHours: 12,
  ageDisplayMode: 'minutes',
  sensorDurationDays: 15,
  region: 'auto',
  taskbarTheme: 'auto',
  language: 'auto',
  fontSize: 'minimalist',
  leftOffsetPx: 64,
  rightOffsetPx: 8,
  showUnitInTaskbar: true,
  showDeltaInTaskbar: false,
  showAgeInTaskbar: true,
  showPatientNameInHeader: true,
  blinkOnAlarm: true,
  alarmVisualMode: 'blink',
  enablePredictiveAlarms: true,
  predictiveThresholdSource: 'alarm_thresholds',
  predictiveLeadMinutes: 20,
  showOverFullscreenOnAlarm: false,
  keepBorderOnTimedSnooze: false,
  startWithWindows: true,
  includeBetaUpdates: false,
  showWhatsNewAfterUpdate: true,
  closeWindowOnlyWithX: false,
  trendArrowMode: 'official',
  expandConnectionSection: false,
  expandWidgetSection: true,
  expandTargetChartSection: true,
  expandAlarmsSection: true,
  expandPredictiveAlarmsSection: true,
  expandGeneralSection: true,
  expandAboutHelpSection: true,
  expandAboutContactSection: true,
  expandAboutLinksSection: true,
};

type LexFrame =
  | { kind: 'code' }
  | { kind: 'interp_expr'; braceDepth: number }
  | { kind: 'str'; isInterpolated: boolean; startLine: number }
  | { kind: 'verbatim'; isInterpolated: boolean; startLine: number };

export function validateCSharpFile(filePath: string, src: string): string[] {
  const errors: string[] = [];
  const stack: LexFrame[] = [{ kind: 'code' }];

  let i = 0;
  let line = 1;
  let braceDepth = 0;
  let parenDepth = 0;
  let bracketDepth = 0;

  while (i < src.length) {
    const top = stack[stack.length - 1];
    const c = src[i];
    const n = src[i + 1] ?? '';

    if (top.kind === 'str') {
      if (c === '\r' || c === '\n') {
        errors.push(`${filePath}:${line}: Newline in C# string constant started on line ${top.startLine} (likely unescaped \\n or \\r in TS template literal).`);
        stack.pop();
        if (c === '\r' && n === '\n') i++;
        line++;
        i++;
        continue;
      }
      if (c === '\t') {
        errors.push(`${filePath}:${line}: Literal tab character inside non-verbatim C# string constant (use \\\\t in TS template literal).`);
      }
      if (c === '\\') {
        if (n === '\r' || n === '\n' || i + 1 >= src.length) {
          errors.push(`${filePath}:${line}: Incomplete escape sequence at end of line in C# string constant.`);
          stack.pop();
        } else {
          i += 2;
          continue;
        }
      }
      if (top.isInterpolated) {
        if ((c === '{' && n === '{') || (c === '}' && n === '}')) {
          i += 2;
          continue;
        }
        if (c === '{') {
          stack.push({ kind: 'interp_expr', braceDepth: 0 });
          i++;
          continue;
        }
        if (c === '}') {
          errors.push(`${filePath}:${line}: Unescaped '}' inside interpolated string started on line ${top.startLine}.`);
          i++;
          continue;
        }
      }
      if (c === '"') {
        stack.pop();
        i++;
        continue;
      }
      i++;
      continue;
    }

    if (top.kind === 'verbatim') {
      if (c === '\n') line++;
      if (c === '"' && n === '"') {
        i += 2;
        continue;
      }
      if (top.isInterpolated) {
        if ((c === '{' && n === '{') || (c === '}' && n === '}')) {
          i += 2;
          continue;
        }
        if (c === '{') {
          stack.push({ kind: 'interp_expr', braceDepth: 0 });
          i++;
          continue;
        }
        if (c === '}') {
          errors.push(`${filePath}:${line}: Unescaped '}' inside interpolated verbatim string started on line ${top.startLine}.`);
          i++;
          continue;
        }
      }
      if (c === '"') {
        stack.pop();
        i++;
        continue;
      }
      i++;
      continue;
    }

    // code or interp_expr
    if (c === '\n') {
      line++;
      i++;
      continue;
    }

    if (c === '/' && n === '/') {
      i += 2;
      while (i < src.length && src[i] !== '\n') i++;
      continue;
    }

    if (c === '/' && n === '*') {
      const commentStart = line;
      i += 2;
      let closed = false;
      while (i < src.length) {
        if (src[i] === '\n') line++;
        if (src[i] === '*' && src[i + 1] === '/') {
          i += 2;
          closed = true;
          break;
        }
        i++;
      }
      if (!closed) {
        errors.push(`${filePath}:${commentStart}: Unclosed block comment /* ... */.`);
      }
      continue;
    }

    if ((c === '$' && n === '@' && src[i + 2] === '"') || (c === '@' && n === '$' && src[i + 2] === '"')) {
      stack.push({ kind: 'verbatim', isInterpolated: true, startLine: line });
      i += 3;
      continue;
    }

    if (c === '@' && n === '"') {
      stack.push({ kind: 'verbatim', isInterpolated: false, startLine: line });
      i += 2;
      continue;
    }

    if (c === '$' && n === '"') {
      stack.push({ kind: 'str', isInterpolated: true, startLine: line });
      i += 2;
      continue;
    }

    if (c === '"') {
      stack.push({ kind: 'str', isInterpolated: false, startLine: line });
      i++;
      continue;
    }

    if (c === "'") {
      const charStart = line;
      i++;
      let closed = false;
      while (i < src.length) {
        if (src[i] === '\r' || src[i] === '\n') {
          errors.push(`${filePath}:${line}: Newline in C# char constant started on line ${charStart}.`);
          break;
        }
        if (src[i] === '\\') {
          i += 2;
          continue;
        }
        if (src[i] === "'") {
          i++;
          closed = true;
          break;
        }
        i++;
      }
      if (!closed && i >= src.length) {
        errors.push(`${filePath}:${charStart}: Unclosed C# char constant.`);
      }
      continue;
    }

    if (c === '{') {
      if (top.kind === 'interp_expr') top.braceDepth++;
      else braceDepth++;
      i++;
      continue;
    }

    if (c === '}') {
      if (top.kind === 'interp_expr') {
        if (top.braceDepth === 0) {
          stack.pop();
        } else {
          top.braceDepth--;
        }
      } else {
        braceDepth--;
        if (braceDepth < 0) {
          errors.push(`${filePath}:${line}: Unexpected closing brace '}'.`);
          braceDepth = 0;
        }
      }
      i++;
      continue;
    }

    if (c === '(') parenDepth++;
    else if (c === ')') {
      parenDepth--;
      if (parenDepth < 0) {
        errors.push(`${filePath}:${line}: Unexpected closing parenthesis ')'.`);
        parenDepth = 0;
      }
    } else if (c === '[') bracketDepth++;
    else if (c === ']') {
      bracketDepth--;
      if (bracketDepth < 0) {
        errors.push(`${filePath}:${line}: Unexpected closing bracket ']'.`);
        bracketDepth = 0;
      }
    }

    i++;
  }

  if (stack.length !== 1 || stack[0].kind !== 'code') {
    const top = stack[stack.length - 1];
    const startLine = 'startLine' in top ? top.startLine : line;
    errors.push(`${filePath}:${startLine}: Unclosed C# string or interpolation context at end of file.`);
  }
  if (braceDepth !== 0) errors.push(`${filePath}: Unbalanced braces '{ }' (delta: ${braceDepth}).`);
  if (parenDepth !== 0) errors.push(`${filePath}: Unbalanced parentheses '( )' (delta: ${parenDepth}).`);
  if (bracketDepth !== 0) errors.push(`${filePath}: Unbalanced brackets '[ ]' (delta: ${bracketDepth}).`);

  return errors;
}

export function validateLocalizationDictionaries(filePath: string, src: string): string[] {
  const errors: string[] = [];
  const dictRegex = /\["([a-z]{2})"\]\s*=\s*new(?:\s+Dictionary<string,\s*string>\([^)]*\)|\(\))\s*\{/g;
  const keysByLang = new Map<string, Set<string>>();

  let match: RegExpExecArray | null;
  while ((match = dictRegex.exec(src)) !== null) {
    const lang = match[1];
    const keys = new Set<string>();
    let idx = match.index + match[0].length;
    let line = src.slice(0, idx).split('\n').length;

    const skipWsAndComments = () => {
      while (idx < src.length) {
        const ch = src[idx];
        if (ch === '\n') {
          line++;
          idx++;
        } else if (ch === ' ' || ch === '\t' || ch === '\r') {
          idx++;
        } else if (ch === '/' && src[idx + 1] === '/') {
          while (idx < src.length && src[idx] !== '\n') idx++;
        } else {
          break;
        }
      }
    };

    const readCSharpStringLiteral = (): string | null => {
      if (src[idx] !== '"') return null;
      idx++;
      let val = '';
      while (idx < src.length) {
        const ch = src[idx];
        if (ch === '\r' || ch === '\n') return null;
        if (ch === '\\') {
          val += ch + (src[idx + 1] ?? '');
          idx += 2;
          continue;
        }
        if (ch === '"') {
          idx++;
          return val;
        }
        val += ch;
        idx++;
      }
      return null;
    };

    while (idx < src.length) {
      skipWsAndComments();
      if (src[idx] === '}') {
        idx++;
        break;
      }
      if (src[idx] !== '[') {
        errors.push(`${filePath}:${line} (${lang}): Expected '[' or '}' in localization dictionary.`);
        break;
      }
      idx++;
      skipWsAndComments();
      const key = readCSharpStringLiteral();
      if (key === null) {
        errors.push(`${filePath}:${line} (${lang}): Invalid dictionary key string literal.`);
        break;
      }
      skipWsAndComments();
      if (src[idx] !== ']') {
        errors.push(`${filePath}:${line} (${lang}): Expected ']' after key "${key}".`);
        break;
      }
      idx++;
      skipWsAndComments();
      if (src[idx] !== '=') {
        errors.push(`${filePath}:${line} (${lang}): Expected '=' after key "${key}".`);
        break;
      }
      idx++;
      skipWsAndComments();
      const value = readCSharpStringLiteral();
      if (value === null) {
        errors.push(`${filePath}:${line} (${lang}): Invalid string value for key "${key}".`);
        break;
      }
      if (keys.has(key)) {
        errors.push(`${filePath}:${line} (${lang}): Duplicate localization key "${key}".`);
      }
      keys.add(key);

      skipWsAndComments();
      if (src[idx] === ',') {
        idx++;
      } else if (src[idx] === '}') {
        // Optional trailing comma before closing brace
      } else {
        errors.push(`${filePath}:${line} (${lang}): Expected ',' or '}' after entry "${key}" (CS1003 risk).`);
        break;
      }
    }

    keysByLang.set(lang, keys);
  }

  const expectedLangs = ['cs', 'sk', 'pl', 'en', 'de', 'es'];
  for (const lang of expectedLangs) {
    if (!keysByLang.has(lang)) {
      errors.push(`${filePath}: Missing localization dictionary for language "${lang}".`);
    }
  }

  const csKeys = keysByLang.get('cs');
  if (csKeys) {
    for (const [lang, keys] of keysByLang.entries()) {
      if (lang === 'cs') continue;
      for (const k of csKeys) {
        if (!keys.has(k)) errors.push(`${filePath}: Language "${lang}" is missing key "${k}".`);
      }
      for (const k of keys) {
        if (!csKeys.has(k)) errors.push(`${filePath}: Language "${lang}" has extra key "${k}" not present in "cs".`);
      }
    }
  }

  return errors;
}

export function validateXmlWellFormedness(filePath: string, src: string): string[] {
  const errors: string[] = [];
  const tagStack: { name: string; line: number }[] = [];
  let i = 0;
  let line = 1;

  while (i < src.length) {
    if (src[i] === '\n') {
      line++;
      i++;
      continue;
    }
    if (src[i] !== '<') {
      i++;
      continue;
    }

    if (src.startsWith('<!--', i)) {
      const end = src.indexOf('-->', i + 4);
      if (end === -1) {
        errors.push(`${filePath}:${line}: Unclosed XML comment.`);
        break;
      }
      line += src.slice(i, end + 3).split('\n').length - 1;
      i = end + 3;
      continue;
    }

    if (src.startsWith('<?', i)) {
      const end = src.indexOf('?>', i + 2);
      if (end === -1) {
        errors.push(`${filePath}:${line}: Unclosed XML processing instruction.`);
        break;
      }
      line += src.slice(i, end + 2).split('\n').length - 1;
      i = end + 2;
      continue;
    }

    const tagStartLine = line;
    const isClosing = src[i + 1] === '/';
    let j = isClosing ? i + 2 : i + 1;
    let inQuote: '"' | "'" | null = null;
    while (j < src.length) {
      const ch = src[j];
      if (ch === '\n') line++;
      if (inQuote) {
        if (ch === inQuote) inQuote = null;
      } else {
        if (ch === '"' || ch === "'") inQuote = ch;
        else if (ch === '>') break;
      }
      j++;
    }

    if (j >= src.length) {
      errors.push(`${filePath}:${tagStartLine}: Unclosed XML tag.`);
      break;
    }

    const rawTag = src.slice(i + 1, j).trim();
    const isSelfClosing = !isClosing && rawTag.endsWith('/');
    const nameMatch = rawTag.replace(/^\//, '').match(/^([^\s/>]+)/);
    const tagName = nameMatch ? nameMatch[1] : '';

    if (!tagName) {
      errors.push(`${filePath}:${tagStartLine}: Empty XML tag name.`);
    } else if (isClosing) {
      const last = tagStack.pop();
      if (!last || last.name !== tagName) {
        errors.push(
          `${filePath}:${tagStartLine}: Mismatched closing XML tag </${tagName}>${last ? ` (expected </${last.name}> from line ${last.line})` : ''}.`,
        );
      }
    } else if (!isSelfClosing) {
      tagStack.push({ name: tagName, line: tagStartLine });
    }

    i = j + 1;
  }

  for (const unclosed of tagStack) {
    errors.push(`${filePath}:${unclosed.line}: Unclosed XML tag <${unclosed.name}>.`);
  }

  return errors;
}

export function validateRecordConstructorArity(csFiles: ReturnType<typeof generateWindowsProjectFiles>): string[] {
  const errors: string[] = [];
  const records: { file: string; name: string; paramCount: number }[] = [];

  for (const f of csFiles) {
    const re = /\brecord(?:\s+struct|\s+class)?\s+([A-Za-z_]\w*)\s*\(([^)]*)\)/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(f.content)) !== null) {
      const name = m[1];
      const params = m[2].split(',').map((s) => s.trim()).filter(Boolean);
      records.push({ file: f.path, name, paramCount: params.length });
    }
  }

  for (const r of records) {
    const callRe = new RegExp(`\\bnew\\s+(?:[A-Za-z_\\w.]*\\.)?${r.name}\\s*\\(`, 'g');
    for (const f of csFiles) {
      let m: RegExpExecArray | null;
      while ((m = callRe.exec(f.content)) !== null) {
        let idx = m.index + m[0].length;
        let depth = 1;
        let args = 0;
        let hasContent = false;
        while (idx < f.content.length && depth > 0) {
          const ch = f.content[idx];
          if (ch === '"') {
            hasContent = true;
            idx++;
            while (idx < f.content.length) {
              if (f.content[idx] === '\\') {
                idx += 2;
                continue;
              }
              if (f.content[idx] === '"') {
                idx++;
                break;
              }
              idx++;
            }
            continue;
          }
          if (ch === '(' || ch === '[' || ch === '{') {
            hasContent = true;
            depth++;
          } else if (ch === ')' || ch === ']' || ch === '}') {
            depth--;
            if (depth === 0) break;
          } else if (ch === ',' && depth === 1) {
            args++;
          } else if (!/\s/.test(ch)) {
            hasContent = true;
          }
          idx++;
        }
        const totalArgs = hasContent ? args + 1 : 0;
        if (totalArgs !== r.paramCount) {
          const line = f.content.slice(0, m.index).split('\n').length;
          errors.push(
            `${f.path}:${line}: Constructor call 'new ${r.name}(...)' has ${totalArgs} argument(s), expected ${r.paramCount} (defined in ${r.file}).`,
          );
        }
      }
    }
  }

  return errors;
}

export function validateLocalizationKeyUsages(
  csFiles: ReturnType<typeof generateWindowsProjectFiles>,
): string[] {
  const errors: string[] = [];
  const loc = csFiles.find((f) => f.path === 'Services/LocalizationService.cs');
  if (!loc) return errors;

  const csDictMatch = loc.content.match(/\["cs"\]\s*=\s*new(?:\s+Dictionary<string,\s*string>\([^)]*\)|\(\))\s*\{([\s\S]*?)\n\s*\},/);
  if (!csDictMatch) return errors;

  const csKeys = new Set<string>();
  const keyRe = /\["([^"]+)"\]\s*=/g;
  let km: RegExpExecArray | null;
  while ((km = keyRe.exec(csDictMatch[1])) !== null) {
    csKeys.add(km[1]);
  }

  for (const f of csFiles) {
    const ltRe = /\bL\.T\(\s*"([^"]+)"\s*\)/g;
    let lm: RegExpExecArray | null;
    while ((lm = ltRe.exec(f.content)) !== null) {
      if (!csKeys.has(lm[1])) {
        const line = f.content.slice(0, lm.index).split('\n').length;
        errors.push(`${f.path}:${line}: Missing localization key "${lm[1]}" in LocalizationService.cs.`);
      }
    }
  }

  return errors;
}

export function validateXamlHandlers(
  files: ReturnType<typeof generateWindowsProjectFiles>,
): string[] {
  const errors: string[] = [];
  const csByPath = new Map(files.filter((f) => !f.binaryContent && f.path.endsWith('.cs')).map((f) => [f.path, f]));

  for (const xf of files) {
    if (xf.binaryContent || !xf.path.endsWith('.xaml')) continue;
    const cs = csByPath.get(`${xf.path}.cs`);
    if (!cs) continue;

    const handlerRe = /\b(?:Click|Checked|Unchecked|SelectionChanged|TextChanged|PreviewTextInput|MouseLeftButtonDown|Closed|Closing|Loaded|Activated|Deactivated|StateChanged)="([A-Za-z_]\w*)"/g;
    let m: RegExpExecArray | null;
    while ((m = handlerRe.exec(xf.content)) !== null) {
      const fn = m[1];
      if (!new RegExp(`\\b${fn}\\s*\\(`).test(cs.content)) {
        const line = xf.content.slice(0, m.index).split('\n').length;
        errors.push(`${xf.path}:${line}: XAML event handler "${fn}" not found in ${cs.path}.`);
      }
    }
  }

  return errors;
}

export function validateCSharpRegexLiterals(
  csFiles: ReturnType<typeof generateWindowsProjectFiles>,
): string[] {
  const errors: string[] = [];
  const patterns: RegExp[] = [
    /\bRegex\s+[A-Za-z_]\w*\s*=\s*new(?:\s+Regex)?\s*\(\s*@"((?:[^"]|"")*)"/g,
    /\bRegex\s+[A-Za-z_]\w*\s*=\s*new(?:\s+Regex)?\s*\(\s*"((?:[^"\\]|\\.)*)"/g,
    /\bnew\s+Regex\s*\(\s*@"((?:[^"]|"")*)"/g,
    /\bRegex\.(?:IsMatch|Match|Matches|Replace|Split)\s*\([^,\n]+,\s*@"((?:[^"]|"")*)"/g,
  ];

  for (const f of csFiles) {
    for (const re of patterns) {
      re.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = re.exec(f.content)) !== null) {
        const isVerbatim = m[0].includes('@"');
        let rawPattern = m[1];
        if (isVerbatim) {
          rawPattern = rawPattern.replace(/""/g, '"');
        } else {
          rawPattern = rawPattern.replace(/\\\\/g, '\\');
        }
        try {
          new RegExp(rawPattern);
        } catch (err) {
          const line = f.content.slice(0, m.index).split('\n').length;
          errors.push(
            `${f.path}:${line}: Invalid C# Regex pattern "${rawPattern}" (${err instanceof Error ? err.message : String(err)}).`,
          );
        }
      }
    }
  }

  return errors;
}

export function verifyGeneratedWindowsProject(
  files?: ReturnType<typeof generateWindowsProjectFiles>,
): { fileCount: number; errors: string[] } {
  const targetFiles = files ?? generateWindowsProjectFiles(DEFAULT_VERIFICATION_CONFIG);
  const errors: string[] = [];
  const csFiles = targetFiles.filter((f) => !f.binaryContent && f.path.endsWith('.cs'));

  for (const file of targetFiles) {
    if (file.binaryContent) continue;

    if (file.path.endsWith('.cs')) {
      errors.push(...validateCSharpFile(file.path, file.content));
      if (/\b(OpenProcess|QueryFullProcessImageName)\b/.test(file.content)) {
        errors.push(`${file.path}: Forbidden Win32 process inspection API detected (OpenProcess / QueryFullProcessImageName).`);
      }
      if (file.path === 'Services/LocalizationService.cs') {
        errors.push(...validateLocalizationDictionaries(file.path, file.content));
      }
    } else if (file.path.endsWith('.xaml') || file.path.endsWith('.csproj') || file.path.endsWith('.manifest')) {
      errors.push(...validateXmlWellFormedness(file.path, file.content));
    }
  }

  errors.push(...validateRecordConstructorArity(csFiles));
  errors.push(...validateLocalizationKeyUsages(csFiles));
  errors.push(...validateXamlHandlers(targetFiles));
  errors.push(...validateCSharpRegexLiterals(csFiles));

  return { fileCount: targetFiles.length, errors };
}

const isDirectRun =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  const { fileCount, errors } = verifyGeneratedWindowsProject();
  if (errors.length > 0) {
    console.error(`Windows project verification failed (${errors.length} error(s) across ${fileCount} files):`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }
  console.log(`Verified ${fileCount} generated Windows project files (C# syntax, localization dictionaries, XML, AV safety): OK`);
}
