import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { generateWindowsProjectFiles, REQUIRED_SOUND_FILES } from '../src/utils/windowsProjectGenerator';
import { loadWindowsSources } from './lib/windowsSources';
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
  staleMinutes: 10,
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
  enableSeasonalThemes: true,
  trendArrowMode: 'official',
  expandConnectionSection: false,
  expandWidgetSection: true,
  expandTargetChartSection: true,
  expandAlarmsSection: true,
  expandPredictiveAlarmsSection: true,
  expandGeneralSection: true,
  expandAboutCommunitySection: true,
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
          const validEsc = new Set(['\\', '"', "'", '0', 'a', 'b', 'f', 'n', 'r', 't', 'v', 'x', 'u', 'U']);
          if (!validEsc.has(n)) {
            errors.push(`${filePath}:${line}: Unrecognized escape sequence '\\${n}' in C# string constant (CS1009 — use @"..." or \\\\\\${n} in TS template literal).`);
          } else if (n === 'u' && !/^[0-9a-fA-F]{4}/.test(src.slice(i + 2, i + 6))) {
            errors.push(`${filePath}:${line}: Invalid \\uXXXX escape sequence in C# string constant (CS1009).`);
          } else if (n === 'U' && !/^[0-9a-fA-F]{8}/.test(src.slice(i + 2, i + 10))) {
            errors.push(`${filePath}:${line}: Invalid \\UXXXXXXXX escape sequence in C# string constant (CS1009).`);
          } else if (n === 'x' && !/^[0-9a-fA-F]/.test(src.slice(i + 2, i + 3))) {
            errors.push(`${filePath}:${line}: Invalid \\x escape sequence in C# string constant (CS1009).`);
          }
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
          const cn = src[i + 1] ?? '';
          const validCharEsc = new Set(['\\', '"', "'", '0', 'a', 'b', 'f', 'n', 'r', 't', 'v', 'x', 'u', 'U']);
          if (cn && !validCharEsc.has(cn)) {
            errors.push(`${filePath}:${line}: Unrecognized escape sequence '\\${cn}' in C# char literal (CS1009).`);
          }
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

  const expectedLangs = ['cs', 'sk', 'pl', 'en', 'de', 'es', 'uk'];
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

    const handlerRe = /\b(?:Click|Checked|Unchecked|SelectionChanged|TextChanged|PasswordChanged|PreviewTextInput|KeyDown|PreviewKeyDown|GotFocus|LostFocus|Expanded|Collapsed|SizeChanged|PreviewMouseWheel|MouseLeftButtonDown|Closed|Closing|Loaded|Activated|Deactivated|StateChanged)="([A-Za-z_]\w*)"/g;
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

export function maskCSharpStringsAndComments(src: string, placeholder = ' '): string {
  const out: string[] = [];
  type Frame =
    | { kind: 'code' }
    | { kind: 'interp'; depth: number }
    | { kind: 'str'; interp: boolean }
    | { kind: 'verb'; interp: boolean };
  const stack: Frame[] = [{ kind: 'code' }];
  let i = 0;

  while (i < src.length) {
    const top = stack[stack.length - 1];
    const c = src[i];
    const n = src[i + 1] ?? '';

    if (top.kind === 'str') {
      if (c === '\\') {
        out.push(placeholder, placeholder);
        i += 2;
        continue;
      }
      if (top.interp && ((c === '{' && n === '{') || (c === '}' && n === '}'))) {
        out.push(placeholder, placeholder);
        i += 2;
        continue;
      }
      if (top.interp && c === '{') {
        stack.push({ kind: 'interp', depth: 0 });
        out.push(' ');
        i++;
        continue;
      }
      if (c === '"') {
        stack.pop();
        out.push(placeholder);
        i++;
        continue;
      }
      out.push(c === '\n' ? '\n' : placeholder);
      i++;
      continue;
    }

    if (top.kind === 'verb') {
      if (c === '"' && n === '"') {
        out.push(placeholder, placeholder);
        i += 2;
        continue;
      }
      if (top.interp && ((c === '{' && n === '{') || (c === '}' && n === '}'))) {
        out.push(placeholder, placeholder);
        i += 2;
        continue;
      }
      if (top.interp && c === '{') {
        stack.push({ kind: 'interp', depth: 0 });
        out.push(' ');
        i++;
        continue;
      }
      if (c === '"') {
        stack.pop();
        out.push(placeholder);
        i++;
        continue;
      }
      out.push(c === '\n' ? '\n' : placeholder);
      i++;
      continue;
    }

    if (c === '/' && n === '/') {
      while (i < src.length && src[i] !== '\n') {
        out.push(' ');
        i++;
      }
      continue;
    }
    if (c === '/' && n === '*') {
      out.push('  ');
      i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) {
        out.push(src[i] === '\n' ? '\n' : ' ');
        i++;
      }
      if (i < src.length) {
        out.push('  ');
        i += 2;
      }
      continue;
    }

    if ((c === '$' && n === '@' && src[i + 2] === '"') || (c === '@' && n === '$' && src[i + 2] === '"')) {
      stack.push({ kind: 'verb', interp: true });
      out.push(placeholder, placeholder, placeholder);
      i += 3;
      continue;
    }
    if (c === '@' && n === '"') {
      stack.push({ kind: 'verb', interp: false });
      out.push(placeholder, placeholder);
      i += 2;
      continue;
    }
    if (c === '$' && n === '"') {
      stack.push({ kind: 'str', interp: true });
      out.push(placeholder, placeholder);
      i += 2;
      continue;
    }
    if (c === '"') {
      stack.push({ kind: 'str', interp: false });
      out.push(placeholder);
      i++;
      continue;
    }
    if (c === "'") {
      out.push(placeholder);
      i++;
      while (i < src.length) {
        if (src[i] === '\\') {
          out.push(placeholder, placeholder);
          i += 2;
          continue;
        }
        if (src[i] === "'") {
          out.push(placeholder);
          i++;
          break;
        }
        out.push(src[i] === '\n' ? '\n' : placeholder);
        i++;
      }
      continue;
    }

    if (top.kind === 'interp') {
      if (c === '{') top.depth++;
      else if (c === '}') {
        if (top.depth === 0) {
          stack.pop();
          out.push(' ');
          i++;
          continue;
        }
        top.depth--;
      }
    }

    out.push(c);
    i++;
  }

  return out.join('');
}

const CS_KEYWORDS = new Set([
  'return', 'throw', 'yield', 'await', 'new', 'typeof', 'sizeof', 'nameof',
  'is', 'as', 'in', 'out', 'ref', 'else', 'case', 'default', 'break',
  'continue', 'goto', 'lock', 'using', 'fixed', 'checked', 'unchecked',
  'if', 'for', 'foreach', 'while', 'do', 'switch', 'catch', 'finally',
  'try', 'get', 'set', 'init', 'public', 'private', 'protected', 'internal',
  'static', 'readonly', 'const', 'async', 'override', 'virtual', 'abstract',
  'sealed', 'partial', 'params', 'where',
]);

export function validateLocalVariableShadowing(
  csFiles: ReturnType<typeof generateWindowsProjectFiles>,
): string[] {
  const errors: string[] = [];

  for (const f of csFiles) {
    const msrc = maskCSharpStringsAndComments(f.content);
    const lines = msrc.split('\n');
    const minMethodDepth = /^\s*namespace\s+[^;{]+;/m.test(msrc) ? 2 : 3;
    let depth = 0;
    let methodDepth = -1;
    let scopeStack: Set<string>[] = [];
    let pendingParams: string[] = [];
    let pendingLoopVars: string[] = [];

    for (let ln = 0; ln < lines.length; ln++) {
      const line = lines[ln];

      if (methodDepth === -1) {
        const m = line.match(
          /^\s+(?:public|private|protected|internal)\s+(?:static\s+|async\s+|virtual\s+|override\s+|new\s+)*[A-Za-z_][\w<>,.\[\]\?\s]*?\s+[A-Za-z_]\w*\s*\(([^)]*)\)\s*(?:\{|$)/,
        );
        if (m && !line.includes('=>')) {
          pendingParams = [];
          if (m[1].trim()) {
            for (const part of m[1].split(',')) {
              const pm = part.replace(/=[\s\S]*$/, '').trim().match(/([A-Za-z_]\w*)\s*$/);
              if (pm && !CS_KEYWORDS.has(pm[1])) pendingParams.push(pm[1]);
            }
          }
        }
      }

      if (methodDepth !== -1 && depth > methodDepth) {
        const trimmed = line.trim();
        if (
          !trimmed.startsWith('public ') &&
          !trimmed.startsWith('private ') &&
          !trimmed.startsWith('protected ') &&
          !trimmed.startsWith('internal ')
        ) {
          const declRe =
            /^(?:using\s+)?(?:const\s+)?(?:var|bool|byte|sbyte|short|ushort|int|uint|long|ulong|float|double|decimal|char|string|object|Brush|SolidColorBrush|Color|Media\.Color|Drawing\.Color|DateTime|DateTimeOffset|TimeSpan|Point|Rect|Size|Thickness|Visibility|GridLength|JsonElement|HttpResponseMessage|Task|CancellationToken|[A-Z][A-Za-z0-9_]*(?:<[^>]+>)?(?:\[\])?\??)\s+([a-z_][A-Za-z0-9_]*)\s*(?:=|;|in\b)/;
          const dm = trimmed.match(declRe);
          if (dm && !CS_KEYWORDS.has(dm[1])) {
            const name = dm[1];
            for (const s of scopeStack) {
              if (s.has(name)) {
                errors.push(
                  `${f.path}:${ln + 1}: Local variable '${name}' shadows enclosing local or parameter (CS0136 risk).`,
                );
                break;
              }
            }
            if (scopeStack.length > 0) scopeStack[scopeStack.length - 1].add(name);
          }

          const loopRe =
            /\b(?:foreach|for|using|catch)\s*\(\s*(?:var|bool|int|long|double|string|char|[A-Z][A-Za-z0-9_<>\[\]\?]*)\s+([a-z_][A-Za-z0-9_]*)\b/g;
          let lm: RegExpExecArray | null;
          while ((lm = loopRe.exec(trimmed)) !== null) {
            const name = lm[1];
            if (CS_KEYWORDS.has(name)) continue;
            for (const s of scopeStack) {
              if (s.has(name)) {
                errors.push(
                  `${f.path}:${ln + 1}: Loop/catch/using variable '${name}' shadows enclosing local or parameter (CS0136 risk).`,
                );
                break;
              }
            }
            if (trimmed.startsWith('using var ')) {
              if (scopeStack.length > 0) scopeStack[scopeStack.length - 1].add(name);
            } else {
              pendingLoopVars.push(name);
            }
          }

          const outRe =
            /\bout\s+(?:var|bool|int|long|double|string|char|[A-Z][A-Za-z0-9_<>\[\]\?]*)\s+([a-z_][A-Za-z0-9_]*)\b/g;
          let om: RegExpExecArray | null;
          while ((om = outRe.exec(trimmed)) !== null) {
            const name = om[1];
            if (CS_KEYWORDS.has(name) || name === '_') continue;
            for (const s of scopeStack) {
              if (s.has(name)) {
                errors.push(
                  `${f.path}:${ln + 1}: 'out' variable '${name}' shadows enclosing local or parameter (CS0136 risk).`,
                );
                break;
              }
            }
            if (scopeStack.length > 0) scopeStack[scopeStack.length - 1].add(name);
          }

          // Track C# `is Type varName` pattern variables (CS0128/CS0136) excluding disjoint `else if` branches
          if (!/^else\s+if\b/.test(trimmed) && !/^while\b/.test(trimmed)) {
            const isPatRe =
              /\bis\s+(?!not\b|null\b|true\b|false\b|var\b|or\b|and\b)(?:[A-Za-z_][A-Za-z0-9_]*\.)*[A-Z][A-Za-z0-9_<>\[\]\?]*\s+([a-z_][A-Za-z0-9_]*)\b/g;
            let pm: RegExpExecArray | null;
            while ((pm = isPatRe.exec(trimmed)) !== null) {
              const name = pm[1];
              if (CS_KEYWORDS.has(name) || name === '_') continue;
              for (const s of scopeStack) {
                if (s.has(name)) {
                  errors.push(
                    `${f.path}:${ln + 1}: Pattern variable '${name}' shadows or redeclares enclosing variable (CS0128/CS0136 risk).`,
                  );
                  break;
                }
              }
              if (scopeStack.length > 0) scopeStack[scopeStack.length - 1].add(name);
            }
          }
        }
      }

      let openedBraceOnLine = false;
      for (const ch of line) {
        if (ch === '{') {
          openedBraceOnLine = true;
          depth++;
          if (methodDepth === -1 && depth >= minMethodDepth) {
            if (
              pendingParams.length > 0 ||
              /^\s*(?:\{|(?:public|private|protected|internal)\s)/.test(lines[ln]) ||
              (ln > 0 && /\)\s*$/.test(lines[ln - 1].trim()))
            ) {
              methodDepth = depth - 1;
              scopeStack = [new Set(pendingParams)];
              pendingParams = [];
            }
          } else if (methodDepth !== -1) {
            const newScope = new Set<string>(pendingLoopVars);
            pendingLoopVars = [];
            scopeStack.push(newScope);
          }
        } else if (ch === '}') {
          depth--;
          if (methodDepth !== -1) {
            if (scopeStack.length > 0) scopeStack.pop();
            if (depth <= methodDepth) {
              methodDepth = -1;
              scopeStack = [];
              pendingLoopVars = [];
            }
          }
        }
      }

      // Single-line statement loop/catch without '{' should not leak loop vars
      if (!openedBraceOnLine && pendingLoopVars.length > 0 && line.trim().endsWith(';')) {
        pendingLoopVars = [];
      }
    }
  }

  return errors;
}

export function validateRestrictedPropertyWrites(
  csFiles: ReturnType<typeof generateWindowsProjectFiles>,
): string[] {
  const errors: string[] = [];
  const writablePropsAnywhere = new Set<string>([
    // Standard WPF/BCL writable UI properties that may share names with read-only model properties
    'Header', 'Title', 'Text', 'Content', 'Tag', 'Value', 'Visibility', 'IsChecked', 'IsEnabled',
    'Width', 'Height', 'Margin', 'Background', 'Foreground', 'BorderBrush', 'BorderThickness',
    'FontSize', 'Opacity', 'Source', 'Icon', 'ToolTip', 'Name', 'Message', 'Status',
  ]);
  const restrictedProps = new Map<string, { file: string; kind: string }>();

  for (const f of csFiles) {
    const msrc = maskCSharpStringsAndComments(f.content);
    const propRe =
      /\b([A-Za-z_]\w*)\s*\{\s*get;\s*(?:(private\s+set|protected\s+set|internal\s+set|init|set)\s*;)?\s*\}/g;
    let m: RegExpExecArray | null;
    while ((m = propRe.exec(msrc)) !== null) {
      const acc = (m[2] ?? '').replace(/\s+/g, ' ').trim();
      if (acc === 'set' || acc === 'internal set') writablePropsAnywhere.add(m[1]);
      else restrictedProps.set(m[1], { file: f.path, kind: acc || 'readonly' });
    }
  }
  for (const wp of writablePropsAnywhere) restrictedProps.delete(wp);

  for (const f of csFiles) {
    const msrc = maskCSharpStringsAndComments(f.content);
    for (const [prop, info] of restrictedProps.entries()) {
      if (f.path === info.file) continue;
      const assignRe = new RegExp(`\\.${prop}\\s*(?:[+\\-*/%&|^]?=(?!=|>)|\\+\\+|\\-\\-)`, 'g');
      let m: RegExpExecArray | null;
      while ((m = assignRe.exec(msrc)) !== null) {
        const line = msrc.slice(0, m.index).split('\n').length;
        errors.push(
          `${f.path}:${line}: Assignment to restricted '${info.kind}' property '${prop}' defined in ${info.file} (CS0272 risk).`,
        );
      }
    }
  }

  return errors;
}

export function validateMethodSignaturesAndCalls(
  csFiles: ReturnType<typeof generateWindowsProjectFiles>,
): string[] {
  const errors: string[] = [];
  const skipMethods = new Set([
    'if', 'for', 'foreach', 'while', 'switch', 'catch', 'using', 'lock', 'new',
    'Show', 'Close', 'Dispose', 'ToString', 'Equals', 'GetHashCode',
    'OnStartup', 'OnExit', 'OnSourceInitialized', 'InitializeComponent',
  ]);
  const bclCollisions = new Set([
    'GetValue', 'SetValue', 'Load', 'Save', 'Parse', 'Format', 'Clear', 'Add',
    'Remove', 'Contains', 'Update', 'Reset', 'Start', 'Stop', 'Invoke', 'Run',
    'Check', 'Select', 'Open', 'Find', 'Freeze', 'Measure', 'Arrange',
  ]);

  const signatures = new Map<string, Array<{ minArgs: number; maxArgs: number; paramNames: Set<string> }>>();

  for (const f of csFiles) {
    const msrc = maskCSharpStringsAndComments(f.content, '_');
    const methRe =
      /\b(?:public|private|protected|internal)\s+(?:static\s+|async\s+|virtual\s+|override\s+|new\s+)*[A-Za-z_][\w<>,.\[\]\?\s]*?\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*(?:\{|=>)/g;
    let m: RegExpExecArray | null;
    while ((m = methRe.exec(msrc)) !== null) {
      const name = m[1];
      if (skipMethods.has(name)) continue;
      const raw = m[2].trim();
      const params: string[] = [];
      if (raw) {
        let pStart = 0;
        let angle = 0;
        let paren = 0;
        let bracket = 0;
        let brace = 0;
        for (let i = 0; i < raw.length; i++) {
          const ch = raw[i];
          if (ch === '<') angle++;
          else if (ch === '>' && angle > 0) angle--;
          else if (ch === '(') paren++;
          else if (ch === ')' && paren > 0) paren--;
          else if (ch === '[') bracket++;
          else if (ch === ']' && bracket > 0) bracket--;
          else if (ch === '{') brace++;
          else if (ch === '}' && brace > 0) brace--;
          else if (ch === ',' && angle === 0 && paren === 0 && bracket === 0 && brace === 0) {
            const part = raw.slice(pStart, i).trim();
            if (part) params.push(part);
            pStart = i + 1;
          }
        }
        const tail = raw.slice(pStart).trim();
        if (tail) params.push(tail);
      }
      const maxArgs = params.length;
      const minArgs = params.filter((p) => !p.includes('=') && !p.startsWith('params ')).length;
      const hasParams = params.some((p) => p.startsWith('params '));
      const paramNames = new Set<string>();
      for (const p of params) {
        const pm = p.replace(/=[\s\S]*$/, '').trim().match(/([A-Za-z_]\w*)\s*$/);
        if (pm) paramNames.add(pm[1]);
      }
      if (!signatures.has(name)) signatures.set(name, []);
      signatures.get(name)!.push({ minArgs, maxArgs: hasParams ? 99 : maxArgs, paramNames });
    }
  }

  for (const f of csFiles) {
    const msrc = maskCSharpStringsAndComments(f.content, '_');
    const callRe = /(?<![.\w])(?:[A-Za-z_]\w*\.)?([A-Za-z_]\w*)\s*\(/g;
    let m: RegExpExecArray | null;
    while ((m = callRe.exec(msrc)) !== null) {
      const name = m[1];
      if (bclCollisions.has(name)) continue;
      const sigs = signatures.get(name);
      if (!sigs) continue;

      const before = msrc.slice(Math.max(0, m.index - 80), m.index);
      if (/\b(?:public|private|protected|internal|static|async|virtual|override|void|bool|int|double|string|Task|new)\s+[A-Za-z_<>\[\]\?,\s]*$/.test(before)) {
        continue;
      }

      const argsStart = m.index + m[0].length;
      let idx = argsStart;
      let depth = 1;
      let commaCount = 0;
      let hasContent = false;
      const topNamedArgs: string[] = [];
      let currentArgStart = argsStart;

      while (idx < msrc.length && depth > 0) {
        const ch = msrc[idx];
        if (ch === '(' || ch === '[' || ch === '{') {
          hasContent = true;
          depth++;
        } else if (ch === ')' || ch === ']' || ch === '}') {
          depth--;
          if (depth === 0) {
            const argSlice = msrc.slice(currentArgStart, idx).trim();
            const nm = argSlice.match(/^([A-Za-z_]\w*)\s*:(?!:)/);
            if (nm) topNamedArgs.push(nm[1]);
            break;
          }
        } else if (ch === ',' && depth === 1) {
          const argSlice = msrc.slice(currentArgStart, idx).trim();
          const nm = argSlice.match(/^([A-Za-z_]\w*)\s*:(?!:)/);
          if (nm) topNamedArgs.push(nm[1]);
          commaCount++;
          currentArgStart = idx + 1;
        } else if (!/\s/.test(ch)) {
          hasContent = true;
        }
        idx++;
      }

      const argCount = hasContent ? commaCount + 1 : 0;
      const validOverloads = sigs.filter(
        (s) => argCount >= s.minArgs && argCount <= s.maxArgs && topNamedArgs.every((n) => s.paramNames.has(n)),
      );
      if (validOverloads.length === 0) {
        const line = msrc.slice(0, m.index).split('\n').length;
        errors.push(
          `${f.path}:${line}: Call '${name}(...)' (${argCount} args${topNamedArgs.length ? `, named: ${topNamedArgs.join(', ')}` : ''}) matches no declared overload (CS1501/CS1739 risk).`,
        );
      }
    }
  }

  return errors;
}

export function validateFormatStringArguments(
  csFiles: ReturnType<typeof generateWindowsProjectFiles>,
): string[] {
  const errors: string[] = [];
  const loc = csFiles.find((f) => f.path === 'Services/LocalizationService.cs');
  if (!loc) return errors;

  const csDictMatch = loc.content.match(
    /\["cs"\]\s*=\s*new(?:\s+Dictionary<string,\s*string>\([^)]*\)|\(\))\s*\{([\s\S]*?)\n\s*\},/,
  );
  if (!csDictMatch) return errors;

  const locMaxArg = new Map<string, number>();
  const entryRe = /\["([^"]+)"\]\s*=\s*"((?:[^"\\]|\\.)*)"/g;
  let em: RegExpExecArray | null;
  while ((em = entryRe.exec(csDictMatch[1])) !== null) {
    const phRe = /\{(\d+)(?:[:][^}]*)?\}/g;
    let pm: RegExpExecArray | null;
    let maxIdx = -1;
    while ((pm = phRe.exec(em[2])) !== null) maxIdx = Math.max(maxIdx, Number(pm[1]));
    locMaxArg.set(em[1], maxIdx);
  }

  for (const f of csFiles) {
    const lfRe = /\bL\.F\(\s*"([^"]+)"\s*,/g;
    let lm: RegExpExecArray | null;
    while ((lm = lfRe.exec(f.content)) !== null) {
      const key = lm[1];
      const line = f.content.slice(0, lm.index).split('\n').length;
      if (!locMaxArg.has(key)) {
        errors.push(`${f.path}:${line}: Missing localization key "${key}" in L.F(...) call.`);
        continue;
      }
      let idx = lm.index + lm[0].length;
      let depth = 1;
      let argCount = 1;
      while (idx < f.content.length && depth > 0) {
        const ch = f.content[idx];
        if (ch === '"') {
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
        if (ch === '(' || ch === '[' || ch === '{') depth++;
        else if (ch === ')' || ch === ']' || ch === '}') {
          depth--;
          if (depth === 0) break;
        } else if (ch === ',' && depth === 1) {
          argCount++;
        }
        idx++;
      }
      const need = locMaxArg.get(key)! + 1;
      if (argCount < need) {
        errors.push(
          `${f.path}:${line}: L.F("${key}", ...) provides ${argCount} argument(s), but format string requires at least ${need}.`,
        );
      }
    }
  }

  return errors;
}

export function validateXamlCodeBehindNames(
  files: ReturnType<typeof generateWindowsProjectFiles>,
): string[] {
  const errors: string[] = [];
  const csByPath = new Map(files.filter((f) => !f.binaryContent && f.path.endsWith('.cs')).map((f) => [f.path, f]));

  for (const xf of files) {
    if (xf.binaryContent || !xf.path.endsWith('.xaml')) continue;
    const cs = csByPath.get(`${xf.path}.cs`);
    if (!cs) continue;

    const xNames = new Set<string>();
    const nameRe = /x:Name="([A-Za-z_]\w*)"/g;
    let m: RegExpExecArray | null;
    while ((m = nameRe.exec(xf.content)) !== null) xNames.add(m[1]);

    const msrc = maskCSharpStringsAndComments(cs.content);
    const ctrlRe =
      /\b([A-Z][A-Za-z0-9_]*(?:Btn|Combo|Check|Radio|Overlay|Expander|Canvas|Box|Text|Panel|Grid|Border|Host|ScrollViewer|List|Badge|Run))\.(?:Visibility|IsEnabled|IsChecked|IsExpanded|Content|Text|Items|Children|SelectedIndex|SelectedItem|SelectedValue|Foreground|Background|BorderBrush|Opacity|Tag|ToolTip|Click|Checked|SelectionChanged)\b/g;
    while ((m = ctrlRe.exec(msrc)) !== null) {
      if (!xNames.has(m[1])) {
        const line = msrc.slice(0, m.index).split('\n').length;
        errors.push(`${cs.path}:${line}: Control '${m[1]}' is not declared with x:Name in ${xf.path} (CS0103 risk).`);
      }
    }
  }

  return errors;
}

export function validateDuplicateDeclarations(
  files: ReturnType<typeof generateWindowsProjectFiles>,
): string[] {
  const errors: string[] = [];

  for (const f of files) {
    if (f.binaryContent) continue;

    if (f.path.endsWith('.xaml')) {
      const seen = new Map<string, number>();
      const lines = f.content.split('\n');
      let templateDepth = 0;
      for (let i = 0; i < lines.length; i++) {
        const lineText = lines[i];
        if (/<(?:ControlTemplate|DataTemplate)\b/.test(lineText) && !/\/>/.test(lineText)) {
          templateDepth++;
        }
        if (templateDepth === 0) {
          const nameRe = /x:Name="([A-Za-z_]\w*)"/g;
          let m: RegExpExecArray | null;
          while ((m = nameRe.exec(lineText)) !== null) {
            const name = m[1];
            const prev = seen.get(name);
            if (prev !== undefined) {
              errors.push(`${f.path}:${i + 1}: Duplicate x:Name '${name}' (already declared on line ${prev}, CS0102).`);
            } else {
              seen.set(name, i + 1);
            }
          }
        }
        if (/<\/(?:ControlTemplate|DataTemplate)>/.test(lineText) && templateDepth > 0) {
          templateDepth--;
        }
      }
    } else if (f.path.endsWith('.cs')) {
      const masked = maskCSharpStringsAndComments(f.content);
      const lines = masked.split('\n');
      let depth = 0;
      const classStack: { name: string; depth: number; fields: Map<string, number>; pendingBrace: boolean }[] = [];
      for (let i = 0; i < lines.length; i++) {
        const lineText = lines[i];
        const openCount = (lineText.match(/\{/g) ?? []).length;
        const closeCount = (lineText.match(/\}/g) ?? []).length;
        const cm = lineText.match(
          /^\s*(?:public|private|protected|internal)?\s*(?:static\s+|sealed\s+|abstract\s+|partial\s+)*(?:class|struct)\s+([A-Za-z_]\w*)/,
        );
        if (cm && !lineText.includes(';')) {
          classStack.push({
            name: cm[1],
            depth: depth + 1,
            fields: new Map(),
            pendingBrace: openCount === 0,
          });
        } else if (classStack.length > 0) {
          const cur = classStack[classStack.length - 1];
          if (cur.pendingBrace && openCount > 0) cur.pendingBrace = false;
          if (!cur.pendingBrace && depth === cur.depth) {
            const fm = lineText.match(
              /^\s*(?:public|private|protected|internal)\s+(?:static\s+|readonly\s+|const\s+|volatile\s+|override\s+|virtual\s+|new\s+)*([A-Za-z_][\w.<>,[\]?\s]*?)\s+([A-Za-z_]\w*)\s*(?:=|;|(?:\{))/,
            );
            if (fm && !lineText.includes('(') && !/\bevent\b/.test(fm[1])) {
              const name = fm[2];
              const prev = cur.fields.get(name);
              if (prev !== undefined) {
                errors.push(
                  `${f.path}:${i + 1}: Duplicate member '${cur.name}.${name}' (already declared on line ${prev}, CS0102).`,
                );
              } else {
                cur.fields.set(name, i + 1);
              }
            }
          }
        }
        depth += openCount - closeCount;
        while (classStack.length > 0) {
          const top = classStack[classStack.length - 1];
          if (!top.pendingBrace && depth < top.depth) {
            classStack.pop();
          } else {
            break;
          }
        }
      }
    }
  }

  return errors;
}

function validateMissingLinqUsing(
  csFiles: ReturnType<typeof generateWindowsProjectFiles>,
): string[] {
  const errors: string[] = [];
  const linqMethodRegex =
    /\.\s*(FirstOrDefault|LastOrDefault|SingleOrDefault|SelectMany|OrderByDescending|ThenByDescending|OrderBy|ThenBy|GroupBy|ToDictionary|ToHashSet|ToList|Where|Select|Distinct|Aggregate|Skip|Take|Concat|Zip)\s*(?:<[^>()]+>)?\s*\(/g;
  const linqLambdaRegex = /\.\s*(First|Last|Single|Any|All|Count|Sum|Min|Max|Average)\s*\([^)]*=>/g;

  for (const f of csFiles) {
    if (/^\s*(?:global\s+)?using\s+System\.Linq\s*;/m.test(f.content)) continue;
    const stripped = maskCSharpStringsAndComments(f.content);
    const lines = stripped.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const lineText = lines[i];
      linqMethodRegex.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = linqMethodRegex.exec(lineText)) !== null) {
        errors.push(
          `${f.path}:${i + 1}: LINQ method '.${m[1]}(...)' used without 'using System.Linq;' (CS1061).`,
        );
      }
      linqLambdaRegex.lastIndex = 0;
      while ((m = linqLambdaRegex.exec(lineText)) !== null) {
        errors.push(
          `${f.path}:${i + 1}: LINQ method '.${m[1]}(... => ...)' used without 'using System.Linq;' (CS1061).`,
        );
      }
    }
  }

  return errors;
}

function validateUndeclaredCollectionKeyVars(
  csFiles: ReturnType<typeof generateWindowsProjectFiles>,
): string[] {
  const errors: string[] = [];
  const skipIdents = new Set([
    ...CS_KEYWORDS,
    'this', 'base', 'value', 'null', 'true', 'false', 'string', 'int', 'long', 'double',
    'bool', 'object', 'var', 'Math', 'DateTime', 'DateTimeOffset', 'TimeSpan', 'Guid',
    'StringComparer', 'StringComparison', 'Path', 'Environment', 'App', 'L',
  ]);

  for (const f of csFiles) {
    const msrc = maskCSharpStringsAndComments(f.content);
    const lines = msrc.split('\n');
    const classFields = new Set<string>();
    for (const fm of msrc.matchAll(/\b(?:private|protected|public|internal)\s+(?:static\s+|readonly\s+|const\s+|volatile\s+)*[A-Za-z_][\w.<>,[\]?\s]*?\s+([A-Za-z_]\w*)\s*(?:=|;|\{)/g)) {
      classFields.add(fm[1]);
    }

    const minMethodDepth = /^\s*namespace\s+[^;{]+;/m.test(msrc) ? 2 : 3;
    let depth = 0;
    let methodDepth = -1;
    let scopeStack: Set<string>[] = [];
    let pendingParams: string[] = [];
    let pendingLoopVars: string[] = [];

    for (let ln = 0; ln < lines.length; ln++) {
      const line = lines[ln];

      if (methodDepth === -1) {
        const m = line.match(
          /^\s+(?:public|private|protected|internal)\s+(?:static\s+|async\s+|virtual\s+|override\s+|new\s+)*[A-Za-z_][\w<>,.\[\]\?\s]*?\s+[A-Za-z_]\w*\s*\(([^)]*)\)\s*(?:\{|$)/,
        );
        if (m && !line.includes('=>')) {
          pendingParams = [];
          if (m[1].trim()) {
            for (const part of m[1].split(',')) {
              const pm = part.replace(/=[\s\S]*$/, '').trim().match(/([A-Za-z_]\w*)\s*$/);
              if (pm && !CS_KEYWORDS.has(pm[1])) pendingParams.push(pm[1]);
            }
          }
        }
      }

      const trimmed = line.trim();
      if (methodDepth !== -1 && depth > methodDepth) {
        // Track declarations in current scope
        const declRe =
          /^(?:using\s+)?(?:const\s+)?(?:var|bool|byte|sbyte|short|ushort|int|uint|long|ulong|float|double|decimal|char|string|object|[A-Z][A-Za-z0-9_]*(?:<[^>]+>)?)(?:\[\])?\??\s+([a-z_][A-Za-z0-9_]*)\s*(?:=|;|in\b)/;
        const dm = trimmed.match(declRe);
        if (dm && !CS_KEYWORDS.has(dm[1]) && scopeStack.length > 0) {
          scopeStack[scopeStack.length - 1].add(dm[1]);
        }

        const loopRe =
          /\b(?:foreach|for|using|catch)\s*\(\s*(?:var|bool|int|long|double|string|char|[A-Z][A-Za-z0-9_<>\[\]\?]*)\s+([a-z_][A-Za-z0-9_]*)\b/g;
        let lm: RegExpExecArray | null;
        while ((lm = loopRe.exec(trimmed)) !== null) {
          if (CS_KEYWORDS.has(lm[1])) continue;
          if (trimmed.startsWith('using var ') && scopeStack.length > 0) {
            scopeStack[scopeStack.length - 1].add(lm[1]);
          } else {
            pendingLoopVars.push(lm[1]);
          }
        }

        const outRe =
          /\bout\s+(?:var|bool|int|long|double|string|char|[A-Z][A-Za-z0-9_<>\[\]\?]*)\s+([a-z_][A-Za-z0-9_]*)\b/g;
        let om: RegExpExecArray | null;
        while ((om = outRe.exec(trimmed)) !== null) {
          if (!CS_KEYWORDS.has(om[1]) && om[1] !== '_' && scopeStack.length > 0) {
            scopeStack[scopeStack.length - 1].add(om[1]);
          }
        }

        // Collect single- and multi-parameter lambda parameters for enclosing block scope
        const lambdaParams = new Set<string>();
        const singleLambdaMatch = trimmed.match(/\b([a-z_][A-Za-z0-9_]*)\s*=>/);
        if (singleLambdaMatch && !CS_KEYWORDS.has(singleLambdaMatch[1])) {
          pendingLoopVars.push(singleLambdaMatch[1]);
          lambdaParams.add(singleLambdaMatch[1]);
        }
        const multiLambdaMatch = trimmed.match(/\(\s*([a-z_][A-Za-z0-9_]*(?:\s*,\s*[a-z_][A-Za-z0-9_]*)*)\s*\)\s*=>/);
        if (multiLambdaMatch) {
          for (const p of multiLambdaMatch[1].split(',')) {
            const name = p.trim();
            if (name && name !== '_' && !CS_KEYWORDS.has(name)) {
              pendingLoopVars.push(name);
              lambdaParams.add(name);
            }
          }
        }
        // Also inspect inline lambdas on preceding few lines for expression-bodied LINQ chains
        const ctxWindow = lines.slice(Math.max(0, ln - 6), ln + 1).join(' ');
        for (const lpm of ctxWindow.matchAll(/\b([a-z_][A-Za-z0-9_]*)\s*=>/g)) {
          lambdaParams.add(lpm[1]);
        }
        for (const lpm of ctxWindow.matchAll(/\(\s*([a-z_][A-Za-z0-9_]*(?:\s*,\s*[a-z_][A-Za-z0-9_]*)*)\s*\)\s*=>/g)) {
          for (const p of lpm[1].split(',')) lambdaParams.add(p.trim());
        }

        // Check private collection calls like _authBlockedAccountIds.Remove(account.AccountId)
        const collRe = /\b_[a-zA-Z0-9_]+\s*(?:\.\s*(?:Add|Remove|Contains|ContainsKey|TryGetValue)\s*\(\s*|\[\s*)([a-z][A-Za-z0-9_]*)(?=\s*(?:\.[A-Za-z_]|\)|,|\]))/g;
        let cm: RegExpExecArray | null;
        while ((cm = collRe.exec(trimmed)) !== null) {
          const ident = cm[1];
          if (skipIdents.has(ident) || classFields.has(ident) || lambdaParams.has(ident)) continue;
          const inScope = scopeStack.some((s) => s.has(ident)) || pendingLoopVars.includes(ident);
          if (!inScope) {
            errors.push(
              `${f.path}:${ln + 1}: Identifier '${ident}' used in collection call is not declared in the current scope (CS0103).`,
            );
          }
        }
      }

      let openedBraceOnLine = false;
      for (const ch of line) {
        if (ch === '{') {
          openedBraceOnLine = true;
          depth++;
          if (methodDepth === -1 && depth >= minMethodDepth) {
            if (
              pendingParams.length > 0 ||
              /^\s*(?:\{|(?:public|private|protected|internal)\s)/.test(lines[ln]) ||
              (ln > 0 && /\)\s*$/.test(lines[ln - 1].trim()))
            ) {
              methodDepth = depth - 1;
              scopeStack = [new Set(pendingParams)];
              pendingParams = [];
            }
          } else if (methodDepth !== -1) {
            scopeStack.push(new Set<string>(pendingLoopVars));
            pendingLoopVars = [];
          }
        } else if (ch === '}') {
          depth--;
          if (methodDepth !== -1) {
            if (scopeStack.length > 0) scopeStack.pop();
            if (depth <= methodDepth) {
              methodDepth = -1;
              scopeStack = [];
              pendingLoopVars = [];
            }
          }
        }
      }

      if (!openedBraceOnLine && pendingLoopVars.length > 0 && trimmed.endsWith(';')) {
        pendingLoopVars = [];
      }
    }
  }

  return errors;
}

function normalizeBaseVersionForCheck(raw: string): string | null {
  let s = raw.trim();
  if (/^v/i.test(s)) s = s.slice(1).trim();
  const dashIdx = s.indexOf('-');
  if (dashIdx >= 0) s = s.slice(0, dashIdx);
  const plusIdx = s.indexOf('+');
  if (plusIdx >= 0) s = s.slice(0, plusIdx);
  const parts = s.split('.');
  if (parts.length < 2 || parts.length > 4) return null;
  const nums = parts.map((p) => (/^\d+$/.test(p) ? Number(p) : NaN));
  if (nums.some((n) => !Number.isFinite(n))) return null;
  return `${nums[0]}.${nums[1]}.${nums[2] ?? 0}`;
}

function validateWhatsNewCoverage(files: ReturnType<typeof generateWindowsProjectFiles>): string[] {
  const errors: string[] = [];
  const csproj = files.find((f) => !f.binaryContent && f.path.endsWith('.csproj'));
  const loc = files.find((f) => !f.binaryContent && f.path === 'Services/LocalizationService.cs');
  if (!csproj || !loc) return errors;

  const verMatch = csproj.content.match(/<Version>([^<]+)<\/Version>/);
  if (!verMatch) {
    errors.push(`${csproj.path}: Missing <Version> element required for release notes verification.`);
    return errors;
  }
  const projectVersion = verMatch[1].trim();
  const projectBase = normalizeBaseVersionForCheck(projectVersion);
  if (!projectBase) {
    errors.push(`${csproj.path}: Invalid <Version> value '${projectVersion}'.`);
    return errors;
  }

  // Ensure FlyoutWindow.AppVersionLabel matches <Version> in .csproj
  for (const f of files) {
    if (f.binaryContent || !f.path.endsWith('.cs')) continue;
    const lblMatch = f.content.match(/public\s+const\s+string\s+AppVersionLabel\s*=\s*"([^"]+)"\s*;/);
    if (lblMatch) {
      const lbl = lblMatch[1].trim();
      const lblClean = lbl.replace(/^v/i, '');
      if (lblClean !== projectVersion.replace(/^v/i, '')) {
        errors.push(
          `${f.path}: AppVersionLabel '${lbl}' does not match ${csproj.path} <Version> '${projectVersion}'.`,
        );
      }
    }
  }

  // Parse WhatsNewVersionIndex entries
  const indexMatch = loc.content.match(/WhatsNewVersionIndex\s*=\s*\{([\s\S]*?)\};/);
  if (!indexMatch) {
    errors.push(`${loc.path}: Could not locate WhatsNewVersionIndex array.`);
    return errors;
  }
  const entries: { version: string; key: string }[] = [];
  const seenVersions = new Set<string>();
  for (const m of indexMatch[1].matchAll(/\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*\)/g)) {
    const version = normalizeBaseVersionForCheck(m[1]) ?? m[1];
    const key = m[2];
    if (seenVersions.has(version)) {
      errors.push(`${loc.path}: Duplicate version '${version}' in WhatsNewVersionIndex.`);
    }
    seenVersions.add(version);
    entries.push({ version, key });
  }

  // Every release version, including beta builds, MUST have a matching WhatsNewVersionIndex entry
  // (otherwise users see no "What's new" panel after updating).
  if (!seenVersions.has(projectBase)) {
    errors.push(
      `${loc.path}: Version '${projectVersion}' is missing from WhatsNewVersionIndex (add '${projectBase}' with localized bullets across all 7 languages so updating users see What's New).`,
    );
  }

  // Verify every WhatsNewVersionIndex key exists and is non-empty in all 7 languages
  const requiredLangs = ['cs', 'sk', 'pl', 'en', 'de', 'es', 'uk'];
  const dictValuesByLang = new Map<string, Map<string, string>>();
  const dictRegex = /\["([a-z]{2})"\]\s*=\s*new(?:\s+Dictionary<string,\s*string>\([^)]*\)|\(\))\s*\{/g;
  let dm: RegExpExecArray | null;
  while ((dm = dictRegex.exec(loc.content)) !== null) {
    const lang = dm[1];
    const map = new Map<string, string>();
    let idx = dm.index + dm[0].length;
    const readStr = (): string | null => {
      if (loc.content[idx] !== '"') return null;
      idx++;
      let val = '';
      while (idx < loc.content.length) {
        const ch = loc.content[idx];
        if (ch === '\r' || ch === '\n') return null;
        if (ch === '\\') {
          val += ch + (loc.content[idx + 1] ?? '');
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
    while (idx < loc.content.length) {
      while (idx < loc.content.length && (loc.content[idx] === ' ' || loc.content[idx] === '\t' || loc.content[idx] === '\r' || loc.content[idx] === '\n')) {
        idx++;
      }
      if (loc.content[idx] === '/' && loc.content[idx + 1] === '/') {
        while (idx < loc.content.length && loc.content[idx] !== '\n') idx++;
        continue;
      }
      if (loc.content[idx] === '}') break;
      if (loc.content[idx] === '[') {
        idx++;
        const k = readStr();
        while (idx < loc.content.length && loc.content[idx] !== '=') idx++;
        idx++;
        while (idx < loc.content.length && (loc.content[idx] === ' ' || loc.content[idx] === '\t')) idx++;
        const v = readStr();
        if (k !== null && v !== null) map.set(k, v);
        while (idx < loc.content.length && loc.content[idx] !== ',' && loc.content[idx] !== '}') idx++;
        if (loc.content[idx] === ',') idx++;
        continue;
      }
      idx++;
    }
    dictValuesByLang.set(lang, map);
  }

  for (const entry of entries) {
    for (const lang of requiredLangs) {
      const langMap = dictValuesByLang.get(lang);
      const raw = langMap?.get(entry.key);
      if (raw === undefined) {
        errors.push(`${loc.path} [${lang}]: Missing WhatsNew key '${entry.key}' for version '${entry.version}'.`);
        continue;
      }
      const cleaned = raw.replace(/\\n/g, ' ').replace(/•/g, '').trim();
      if (!cleaned) {
        errors.push(`${loc.path} [${lang}]: WhatsNew key '${entry.key}' for version '${entry.version}' is empty.`);
      }
    }
  }

  return errors;
}

export function verifyGeneratedWindowsProject(
  files?: ReturnType<typeof generateWindowsProjectFiles>,
): { fileCount: number; errors: string[] } {
  const targetFiles = files ?? generateWindowsProjectFiles(DEFAULT_VERIFICATION_CONFIG, loadWindowsSources());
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
  errors.push(...validateFormatStringArguments(csFiles));
  errors.push(...validateXamlHandlers(targetFiles));
  errors.push(...validateXamlCodeBehindNames(targetFiles));
  errors.push(...validateDuplicateDeclarations(targetFiles));
  errors.push(...validateMissingLinqUsing(csFiles));
  errors.push(...validateCoreNamespaceUsings(csFiles));
  errors.push(...validateCSharpRegexLiterals(csFiles));
  errors.push(...validateLocalVariableShadowing(csFiles));
  errors.push(...validateUndeclaredCollectionKeyVars(csFiles));
  errors.push(...validateRestrictedPropertyWrites(csFiles));
  errors.push(...validateMethodSignaturesAndCalls(csFiles));
  errors.push(...validateWhatsNewCoverage(targetFiles));
  errors.push(...validateSoundAssets(targetFiles));

  return { fileCount: targetFiles.length, errors };
}

function validateSoundAssets(files: ReturnType<typeof generateWindowsProjectFiles>): string[] {
  const errors: string[] = [];
  const expectedSounds: string[] = [
    ...Array.from({ length: 9 }, (_, i) => `Assets/Sounds/nizka_${i + 1}.wav`),
    ...Array.from({ length: 9 }, (_, i) => `Assets/Sounds/vysoka_${i + 1}.wav`),
    ...Array.from({ length: 6 }, (_, i) => `Assets/Sounds/predikce_${i + 1}.wav`),
  ];
  const requiredSet = new Set<string>(REQUIRED_SOUND_FILES);
  const expectedSet = new Set<string>(expectedSounds);

  if (REQUIRED_SOUND_FILES.length !== 24) {
    errors.push(`REQUIRED_SOUND_FILES: Expected 24 bundled sounds, found ${REQUIRED_SOUND_FILES.length}.`);
  }
  for (const exp of expectedSounds) {
    if (!requiredSet.has(exp)) {
      errors.push(`REQUIRED_SOUND_FILES: Missing expected sound entry ${exp}.`);
    }
  }
  for (const req of REQUIRED_SOUND_FILES) {
    if (!expectedSet.has(req)) {
      errors.push(`REQUIRED_SOUND_FILES: Unexpected sound entry ${req}.`);
    }
  }

  const soundsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'windows', 'Assets', 'Sounds');
  if (fs.existsSync(soundsDir)) {
    const diskFiles = fs.readdirSync(soundsDir).filter((f) => f.toLowerCase().endsWith('.wav')).sort();
    for (const f of diskFiles) {
      const rel = `Assets/Sounds/${f}`;
      if (!expectedSet.has(rel)) {
        errors.push(`${rel}: Unexpected WAV file found in windows/Assets/Sounds/.`);
      }
    }
  }

  const byPath = new Map(files.map((f) => [f.path, f]));
  for (const soundPath of REQUIRED_SOUND_FILES) {
    const file = byPath.get(soundPath);
    if (!file || !file.binaryContent) {
      errors.push(`${soundPath}: Missing bundled binary WAV sound asset.`);
      continue;
    }
    const b = file.binaryContent;
    if (
      b.byteLength < 44 ||
      b[0] !== 0x52 || b[1] !== 0x49 || b[2] !== 0x46 || b[3] !== 0x46 || // "RIFF"
      b[8] !== 0x57 || b[9] !== 0x41 || b[10] !== 0x56 || b[11] !== 0x45   // "WAVE"
    ) {
      errors.push(`${soundPath}: Invalid or corrupted WAV header (expected RIFF/WAVE binary bytes).`);
    }
  }
  return errors;
}

function validateCoreNamespaceUsings(csFiles: Array<{ path: string; content: string }>): string[] {
  const errors: string[] = [];
  const coreSymbols = [
    'AlarmEngine', 'AlarmKind', 'AlarmSettings', 'AlarmState', 'ReadingSnapshot', 'SensorLifetime',
    'PollIntervalCalculator', 'UpdateVersioning', 'ParsedSemVer',
    'AlertSoundChannel', 'AlertPolicy', 'ToastActionKind', 'ToastProtocolCommand', 'ToastTokenEntry', 'ToastProtocolSecurity',
    'WidgetLayoutPolicy',
  ];
  const coreSymbolRe = new RegExp(`(?<!\\.)\\b(${coreSymbols.join('|')})\\b`, 'g');
  for (const file of csFiles) {
    if (file.path.startsWith('Core/')) continue;
    if (/^\s*using\s+LibreBar11\.Core\s*;/m.test(file.content)) continue;
    const stripped = file.content
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/[^\n]*/g, '')
      .replace(/"(?:\\.|[^"\\])*"/g, '""');
    const seen = new Set<string>();
    let match: RegExpExecArray | null;
    while ((match = coreSymbolRe.exec(stripped)) !== null) {
      const sym = match[1];
      if (seen.has(sym)) continue;
      seen.add(sym);
      errors.push(`${file.path}: Unqualified LibreBar11.Core symbol '${sym}' used without 'using LibreBar11.Core;' (CS0103).`);
    }
  }
  return errors;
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
  console.log(
    `Verified ${fileCount} generated Windows project files (C# syntax, CS1009 escapes, CS1061 LINQ usings, CS0103 scope refs, scope shadowing, setters, calls, localization, XML, AV safety): OK`,
  );
}
