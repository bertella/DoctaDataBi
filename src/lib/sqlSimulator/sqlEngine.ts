import {
  TIENDA_DATASET,
  TIENDA_TABLE_NAMES,
  type SqlPrimitive,
  type SqlRow,
  type TableName,
} from './tiendaDataset';
import { executeDmlStatement } from './dmlExecutor';
import { evaluateStoredFunction } from './routineAndTriggerExecutor';
import type { DmlSession } from './dmlSession';

let activeDmlSession: DmlSession | null = null;
const viewEvalStack = new Set<string>();

function getAvailableTableNames(): string[] {
  if (!activeDmlSession) return TIENDA_TABLE_NAMES;
  return [
    ...Object.keys(activeDmlSession.schemas),
    ...Object.keys(activeDmlSession.views),
  ];
}

function getTableRowsByName(tableName: string): SqlRow[] {
  if (activeDmlSession) {
    return activeDmlSession.tables[tableName] ?? [];
  }
  return TIENDA_DATASET[tableName as TableName] ?? [];
}

function resolveTableOrViewRows(
  tableName: string
): { ok: true; rows: SqlRow[] } | { ok: false; error: string; hint?: string } {
  if (tableName === 'information_schema.views') {
    const viewDefs = activeDmlSession ? Object.values(activeDmlSession.views) : [];
    const rows: SqlRow[] = viewDefs.map((v) => ({
      TABLE_CATALOG: 'def',
      TABLE_SCHEMA: 'tienda_mysql',
      TABLE_NAME: v.name,
      VIEW_DEFINITION: v.query,
      CHECK_OPTION: v.checkOption ? 'CASCADED' : 'NONE',
      IS_UPDATABLE: v.isUpdatable ? 'YES' : 'NO',
      ALGORITHM: v.algorithm,
    }));
    return { ok: true, rows };
  }

  if (tableName === 'information_schema.routines') {
    const procDefs = activeDmlSession ? Object.values(activeDmlSession.procedures) : [];
    const fnDefs = activeDmlSession ? Object.values(activeDmlSession.functions) : [];
    const procRows: SqlRow[] = procDefs.map((p) => ({
      ROUTINE_CATALOG: 'def',
      ROUTINE_SCHEMA: 'tienda_mysql',
      ROUTINE_NAME: p.name,
      ROUTINE_TYPE: 'PROCEDURE',
      DATA_TYPE: null,
      DTD_IDENTIFIER: null,
      ROUTINE_DEFINITION: `BEGIN ${p.body} END`,
      ROUTINE_COMMENT: p.comment,
      SQL_SECURITY_TYPE: p.sqlSecurity,
      SECURITY_TYPE: p.sqlSecurity,
      SQL_DATA_ACCESS: p.dataAccess,
      IS_DETERMINISTIC: p.deterministic ? 'YES' : 'NO',
      DEFINER: p.definer,
      CREATED: p.created,
      LAST_ALTERED: p.lastAltered,
    }));
    const fnRows: SqlRow[] = fnDefs.map((f) => ({
      ROUTINE_CATALOG: 'def',
      ROUTINE_SCHEMA: 'tienda_mysql',
      ROUTINE_NAME: f.name,
      ROUTINE_TYPE: 'FUNCTION',
      DATA_TYPE: f.returnType.replace(/\([^)]*\)/g, '').trim().toLowerCase(),
      DTD_IDENTIFIER: f.returnType.toLowerCase(),
      ROUTINE_DEFINITION: `BEGIN ${f.body} END`,
      ROUTINE_COMMENT: f.comment,
      SQL_SECURITY_TYPE: f.sqlSecurity,
      SECURITY_TYPE: f.sqlSecurity,
      SQL_DATA_ACCESS: f.dataAccess,
      IS_DETERMINISTIC: f.deterministic ? 'YES' : 'NO',
      DEFINER: f.definer,
      CREATED: f.created,
      LAST_ALTERED: f.lastAltered,
    }));
    return { ok: true, rows: [...procRows, ...fnRows] };
  }

  if (tableName === 'information_schema.parameters') {
    const rows: SqlRow[] = [];
    if (activeDmlSession) {
      for (const f of Object.values(activeDmlSession.functions)) {
        f.params.forEach((p, idx) => {
          rows.push({
            SPECIFIC_CATALOG: 'def',
            SPECIFIC_SCHEMA: 'tienda_mysql',
            SPECIFIC_NAME: f.name,
            ORDINAL_POSITION: idx + 1,
            PARAMETER_MODE: 'IN',
            PARAMETER_NAME: p.name,
            DATA_TYPE: p.type.replace(/\([^)]*\)/g, '').trim().toLowerCase(),
            DTD_IDENTIFIER: p.type.toLowerCase(),
            ROUTINE_TYPE: 'FUNCTION',
          });
        });
      }
      for (const pr of Object.values(activeDmlSession.procedures)) {
        pr.params.forEach((p, idx) => {
          rows.push({
            SPECIFIC_CATALOG: 'def',
            SPECIFIC_SCHEMA: 'tienda_mysql',
            SPECIFIC_NAME: pr.name,
            ORDINAL_POSITION: idx + 1,
            PARAMETER_MODE: p.mode,
            PARAMETER_NAME: p.name,
            DATA_TYPE: p.type.replace(/\([^)]*\)/g, '').trim().toLowerCase(),
            DTD_IDENTIFIER: p.type.toLowerCase(),
            ROUTINE_TYPE: 'PROCEDURE',
          });
        });
      }
    }
    return { ok: true, rows };
  }

  if (tableName === 'information_schema.triggers') {
    const trDefs = activeDmlSession ? Object.values(activeDmlSession.triggers) : [];
    const rows: SqlRow[] = trDefs.map((t) => ({
      TRIGGER_CATALOG: 'def',
      TRIGGER_SCHEMA: 'tienda_mysql',
      TRIGGER_NAME: t.name,
      EVENT_MANIPULATION: t.event,
      EVENT_OBJECT_CATALOG: 'def',
      EVENT_OBJECT_SCHEMA: 'tienda_mysql',
      EVENT_OBJECT_TABLE: t.table,
      ACTION_ORDER: t.order,
      ACTION_STATEMENT: `BEGIN ${t.body} END`,
      ACTION_TIMING: t.timing,
      CREATED: t.created,
      DEFINER: t.definer,
    }));
    return { ok: true, rows };
  }

  const viewDef = activeDmlSession?.views[tableName];
  if (viewDef) {
    if (viewEvalStack.has(tableName)) {
      return {
        ok: false,
        error: `ERROR 1356 (HY000): View 'tienda_mysql.${tableName}' references invalid table(s) or column(s) (referencia circular).`,
      };
    }
    viewEvalStack.add(tableName);
    try {
      const res = executeQueryCore(viewDef.query, null);
      if (!res.ok || res.kind !== 'rows') {
        return {
          ok: false,
          error: `ERROR 1356 (HY000): View 'tienda_mysql.${tableName}' references invalid table(s) or column(s) or function(s) or definer/invoker of view lack rights to use them.`,
          hint: !res.ok ? res.error : 'Revisá si alguna tabla o vista base fue eliminada o renombrada.',
        };
      }
      return { ok: true, rows: res.rows };
    } finally {
      viewEvalStack.delete(tableName);
    }
  }

  return { ok: true, rows: getTableRowsByName(tableName) };
}

export interface SqlSuccessResult {
  ok: true;
  kind: 'rows' | 'info';
  message?: string;
  columns: string[];
  rows: SqlRow[];
  executionMs: number;
  normalizedQuery: string;
}

export interface SqlErrorResult {
  ok: false;
  error: string;
  hint?: string;
  executionMs: number;
}

export type SqlExecutionResult = SqlSuccessResult | SqlErrorResult;

type ExprToken =
  | { type: 'number'; value: number }
  | { type: 'string'; value: string }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '%' }
  | { type: 'cmp'; value: '=' | '!=' | '<>' | '>' | '>=' | '<' | '<=' | '<=>' }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'comma' }
  | { type: 'dot' };

interface TableSourceRef {
  table: string;
  alias: string;
}

function stripSqlComments(sql: string): string {
  let result = '';
  let i = 0;
  let inSingle = false;
  let inDouble = false;

  while (i < sql.length) {
    const ch = sql[i];
    const next = sql[i + 1];

    if (!inSingle && !inDouble) {
      if (ch === '-' && next === '-') {
        while (i < sql.length && sql[i] !== '\n') i += 1;
        result += ' ';
        continue;
      }
      if (ch === '#') {
        while (i < sql.length && sql[i] !== '\n') i += 1;
        result += ' ';
        continue;
      }
      if (ch === '/' && next === '*') {
        i += 2;
        while (i < sql.length && !(sql[i] === '*' && sql[i + 1] === '/')) i += 1;
        i += 2;
        result += ' ';
        continue;
      }
      if (ch === "'") {
        inSingle = true;
        result += ch;
        i += 1;
        continue;
      }
      if (ch === '"') {
        inDouble = true;
        result += ch;
        i += 1;
        continue;
      }
    } else if (inSingle) {
      if (ch === "'" && next === "'") {
        result += "''";
        i += 2;
        continue;
      }
      if (ch === "'") inSingle = false;
    } else if (inDouble) {
      if (ch === '"' && next === '"') {
        result += '""';
        i += 2;
        continue;
      }
      if (ch === '"') inDouble = false;
    }

    result += ch;
    i += 1;
  }

  return result;
}

function splitStatements(sql: string): string[] {
  const statements: string[] = [];
  let delimiter = ';';
  let current = '';
  let inSingle = false;
  let inDouble = false;
  const len = sql.length;

  let i = 0;
  while (i < len) {
    // Check for standalone DELIMITER <token> directive at start of a line (outside quotes)
    if (!inSingle && !inDouble && (i === 0 || sql[i - 1] === '\n' || sql[i - 1] === '\r')) {
      let lineEnd = sql.indexOf('\n', i);
      if (lineEnd === -1) lineEnd = len;
      const rawLine = sql.slice(i, lineEnd);
      const delimMatch = rawLine.match(/^\s*delimiter\s+(\S+)\s*$/i);
      if (delimMatch) {
        if (current.trim()) {
          statements.push(current.trim());
          current = '';
        }
        delimiter = delimMatch[1];
        i = lineEnd + 1;
        continue;
      }
    }

    const ch = sql[i];
    const next = sql[i + 1];

    if (!inSingle && !inDouble) {
      if (ch === "'") inSingle = true;
      else if (ch === '"') inDouble = true;
      else if (sql.startsWith(delimiter, i)) {
        if (current.trim()) statements.push(current.trim());
        current = '';
        i += delimiter.length;
        continue;
      } else if (delimiter === ';' && ch === '\\' && next === 'G') {
        if (current.trim()) statements.push(current.trim());
        current = '';
        i += 2;
        continue;
      }
    } else if (inSingle) {
      if (ch === "'" && next === "'") {
        current += "''";
        i += 2;
        continue;
      }
      if (ch === "'") inSingle = false;
    } else if (inDouble) {
      if (ch === '"' && next === '"') {
        current += '""';
        i += 2;
        continue;
      }
      if (ch === '"') inDouble = false;
    }

    current += ch;
    i += 1;
  }

  if (current.trim()) statements.push(current.trim());
  return statements;
}

function splitTopLevelCommas(input: string): string[] {
  const parts: string[] = [];
  let current = '';
  let depth = 0;
  let inSingle = false;
  let inDouble = false;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    const next = input[i + 1];

    if (!inSingle && !inDouble) {
      if (ch === "'") inSingle = true;
      else if (ch === '"') inDouble = true;
      else if (ch === '(') depth += 1;
      else if (ch === ')') depth = Math.max(0, depth - 1);
      else if (ch === ',' && depth === 0) {
        parts.push(current.trim());
        current = '';
        continue;
      }
    } else if (inSingle) {
      if (ch === "'" && next === "'") {
        current += "''";
        i += 1;
        continue;
      }
      if (ch === "'") inSingle = false;
    } else if (inDouble) {
      if (ch === '"' && next === '"') {
        current += '""';
        i += 1;
        continue;
      }
      if (ch === '"') inDouble = false;
    }

    current += ch;
  }

  if (current.trim()) parts.push(current.trim());
  return parts;
}

function findTopLevelKeyword(input: string, keyword: string): number {
  const lowerKeyword = keyword.toLowerCase();
  let depth = 0;
  let inSingle = false;
  let inDouble = false;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    const next = input[i + 1];

    if (!inSingle && !inDouble) {
      if (ch === "'") inSingle = true;
      else if (ch === '"') inDouble = true;
      else if (ch === '(') depth += 1;
      else if (ch === ')') depth = Math.max(0, depth - 1);
      else if (depth === 0) {
        const prevChar = i === 0 ? ' ' : input[i - 1];
        const slice = input.slice(i, i + keyword.length);
        const afterChar = input[i + keyword.length] ?? ' ';
        const isBoundaryBefore = !/[a-zA-Z0-9_]/.test(prevChar);
        const isBoundaryAfter = !/[a-zA-Z0-9_]/.test(afterChar);
        if (
          isBoundaryBefore &&
          isBoundaryAfter &&
          slice.toLowerCase() === lowerKeyword
        ) {
          return i;
        }
      }
    } else if (inSingle) {
      if (ch === "'" && next === "'") {
        i += 1;
        continue;
      }
      if (ch === "'") inSingle = false;
    } else if (inDouble) {
      if (ch === '"' && next === '"') {
        i += 1;
        continue;
      }
      if (ch === '"') inDouble = false;
    }
  }

  return -1;
}

function parseSelectItem(rawItem: string): { expr: string; alias: string | null } {
  const trimmed = rawItem.trim();
  if (!trimmed) {
    throw new Error('Hay una coma sin columna en la lista del SELECT.');
  }

  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let asIndex = -1;

  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i];
    const next = trimmed[i + 1];

    if (!inSingle && !inDouble) {
      if (ch === "'") inSingle = true;
      else if (ch === '"') inDouble = true;
      else if (ch === '(') depth += 1;
      else if (ch === ')') depth = Math.max(0, depth - 1);
      else if (depth === 0) {
        const prevChar = i === 0 ? ' ' : trimmed[i - 1];
        const slice = trimmed.slice(i, i + 2);
        const afterChar = trimmed[i + 2] ?? ' ';
        if (
          !/[a-zA-Z0-9_]/.test(prevChar) &&
          !/[a-zA-Z0-9_]/.test(afterChar) &&
          slice.toLowerCase() === 'as'
        ) {
          asIndex = i;
        }
      }
    } else if (inSingle) {
      if (ch === "'" && next === "'") {
        i += 1;
        continue;
      }
      if (ch === "'") inSingle = false;
    } else if (inDouble) {
      if (ch === '"' && next === '"') {
        i += 1;
        continue;
      }
      if (ch === '"') inDouble = false;
    }
  }

  if (asIndex !== -1) {
    const expr = trimmed.slice(0, asIndex).trim();
    const rawAlias = trimmed.slice(asIndex + 2).trim();
    if (!rawAlias) {
      throw new Error('Escribiste AS pero falta el nombre del alias.');
    }
    const cleanAlias = rawAlias.replace(/^[`'"]+|[`'"]+$/g, '');
    return { expr, alias: cleanAlias };
  }

  // Handle implicit alias like: 'ARS' moneda  or  precio * 1.21 precio_con_iva
  const implicitMatch = trimmed.match(/^(.*?)\s+([a-zA-Z_][a-zA-Z0-9_]*)$/);
  if (implicitMatch) {
    const left = implicitMatch[1].trim();
    const right = implicitMatch[2].trim();
    const endsWithOperator = /[+\-*/,]$/.test(left);
    const isKeywordOnly = /^(from|where|and|or|as|select|join|on|order|group|limit)$/i.test(right);
    if (left && !endsWithOperator && !isKeywordOnly) {
      return { expr: left, alias: right };
    }
  }

  return { expr: trimmed, alias: null };
}

interface ExprSpan {
  start: number;
  end: number;
}

function tokenizeExpressionWithSpans(expr: string): {
  tokens: ExprToken[];
  spans: ExprSpan[];
} {
  const tokens: ExprToken[] = [];
  const spans: ExprSpan[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];
    const next = expr[i + 1];

    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    const start = i;

    if (ch === "'" || ch === '"') {
      const quote = ch;
      let str = '';
      i += 1;
      let closed = false;
      while (i < expr.length) {
        if (expr[i] === quote && expr[i + 1] === quote) {
          str += quote;
          i += 2;
          continue;
        }
        if (expr[i] === quote) {
          closed = true;
          i += 1;
          break;
        }
        str += expr[i];
        i += 1;
      }
      if (!closed) {
        throw new Error('Falta cerrar una comilla en el texto de la consulta.');
      }
      tokens.push({ type: 'string', value: str });
      spans.push({ start, end: i });
      continue;
    }

    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(next ?? ''))) {
      let numStr = '';
      while (i < expr.length && /[0-9.]/.test(expr[i])) {
        numStr += expr[i];
        i += 1;
      }
      const parsed = Number(numStr);
      if (Number.isNaN(parsed)) {
        throw new Error(`El número "${numStr}" no es válido.`);
      }
      tokens.push({ type: 'number', value: parsed });
      spans.push({ start, end: i });
      continue;
    }

    if (ch === '@' && /[a-zA-Z_]/.test(expr[i + 1] ?? '')) {
      let ident = '@';
      i += 1;
      while (i < expr.length && /[a-zA-Z0-9_]/.test(expr[i])) {
        ident += expr[i];
        i += 1;
      }
      tokens.push({ type: 'ident', value: ident });
      spans.push({ start, end: i });
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      let ident = '';
      while (i < expr.length && /[a-zA-Z0-9_]/.test(expr[i])) {
        ident += expr[i];
        i += 1;
      }
      tokens.push({ type: 'ident', value: ident });
      spans.push({ start, end: i });
      continue;
    }

    if (ch === '`') {
      let ident = '';
      i += 1;
      while (i < expr.length && expr[i] !== '`') {
        ident += expr[i];
        i += 1;
      }
      if (expr[i] !== '`') {
        throw new Error('Falta cerrar una comilla invertida (`) en un identificador.');
      }
      i += 1;
      tokens.push({ type: 'ident', value: ident });
      spans.push({ start, end: i });
      continue;
    }

    // Comparison operators (3-char and 2-char first)
    if (ch === '<' && next === '=' && expr[i + 2] === '>') {
      tokens.push({ type: 'cmp', value: '<=>' });
      i += 3;
      spans.push({ start, end: i });
      continue;
    }
    if (ch === '!' && next === '=') {
      tokens.push({ type: 'cmp', value: '!=' });
      i += 2;
      spans.push({ start, end: i });
      continue;
    }
    if (ch === '<' && next === '>') {
      tokens.push({ type: 'cmp', value: '<>' });
      i += 2;
      spans.push({ start, end: i });
      continue;
    }
    if (ch === '>' && next === '=') {
      tokens.push({ type: 'cmp', value: '>=' });
      i += 2;
      spans.push({ start, end: i });
      continue;
    }
    if (ch === '<' && next === '=') {
      tokens.push({ type: 'cmp', value: '<=' });
      i += 2;
      spans.push({ start, end: i });
      continue;
    }
    if (ch === '=' || ch === '>' || ch === '<') {
      tokens.push({ type: 'cmp', value: ch });
      i += 1;
      spans.push({ start, end: i });
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '%') {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      spans.push({ start, end: i });
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i += 1;
      spans.push({ start, end: i });
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i += 1;
      spans.push({ start, end: i });
      continue;
    }

    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i += 1;
      spans.push({ start, end: i });
      continue;
    }

    if (ch === '.') {
      tokens.push({ type: 'dot' });
      i += 1;
      spans.push({ start, end: i });
      continue;
    }

    throw new Error(`Carácter no reconocido "${ch}" en la expresión "${expr}".`);
  }

  return { tokens, spans };
}

function tokenizeExpression(expr: string): ExprToken[] {
  return tokenizeExpressionWithSpans(expr).tokens;
}

function formatNowMysql(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

function roundFloat(val: number): number {
  if (Number.isInteger(val)) return val;
  return Number(val.toFixed(4));
}

const UTF8_ENCODER = new TextEncoder();

function utf8ByteLength(str: string): number {
  return UTF8_ENCODER.encode(str).length;
}

function toCodePoints(str: string): string[] {
  return Array.from(str);
}

function mysqlRoundNumber(num: number, decimals: number): number {
  if (!Number.isFinite(num)) return num;
  const d = Number.isFinite(decimals) ? Math.trunc(decimals) : 0;
  if (d >= 0) {
    const factor = Math.pow(10, d);
    const sign = num < 0 ? -1 : 1;
    const res = sign * (Math.round(Math.abs(num) * factor + Number.EPSILON * 10) / factor);
    return Object.is(res, -0) ? 0 : res;
  }
  const factor = Math.pow(10, -d);
  const sign = num < 0 ? -1 : 1;
  const res = sign * Math.round(Math.abs(num) / factor) * factor;
  return Object.is(res, -0) ? 0 : res;
}

function mysqlTruncateNumber(num: number, decimals: number): number {
  if (!Number.isFinite(num)) return num;
  const d = Number.isFinite(decimals) ? Math.trunc(decimals) : 0;
  if (d >= 0) {
    const factor = Math.pow(10, d);
    const res = Math.trunc(num * factor + (num >= 0 ? 1e-12 : -1e-12)) / factor;
    return Object.is(res, -0) ? 0 : res;
  }
  const factor = Math.pow(10, -d);
  const res = Math.trunc(num / factor) * factor;
  return Object.is(res, -0) ? 0 : res;
}

function seededRandom(seed: number): number {
  let t = (Math.floor(seed) + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function addMysqlInterval(
  dateVal: SqlPrimitive,
  amount: number,
  unitRaw: string,
  sign: 1 | -1
): string | null {
  const parts = parseMysqlDateParts(dateVal);
  if (!parts || !Number.isFinite(amount)) return null;
  const timeMatch = String(dateVal).match(/(\d{2}):(\d{2}):(\d{2})/);
  const hh = timeMatch ? Number(timeMatch[1]) : 0;
  const mm = timeMatch ? Number(timeMatch[2]) : 0;
  const ss = timeMatch ? Number(timeMatch[3]) : 0;
  const dt = new Date(Date.UTC(parts.year, parts.month - 1, parts.day, hh, mm, ss));
  const delta = Math.trunc(amount) * sign;
  const unit = unitRaw.toUpperCase();
  if (unit === 'DAY') dt.setUTCDate(dt.getUTCDate() + delta);
  else if (unit === 'WEEK') dt.setUTCDate(dt.getUTCDate() + delta * 7);
  else if (unit === 'MONTH') dt.setUTCMonth(dt.getUTCMonth() + delta);
  else if (unit === 'YEAR') dt.setUTCFullYear(dt.getUTCFullYear() + delta);
  else if (unit === 'HOUR') dt.setUTCHours(dt.getUTCHours() + delta);
  else if (unit === 'MINUTE') dt.setUTCMinutes(dt.getUTCMinutes() + delta);
  else if (unit === 'SECOND') dt.setUTCSeconds(dt.getUTCSeconds() + delta);
  else return null;
  const pad = (n: number) => String(n).padStart(2, '0');
  const dateStr = `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
  if (timeMatch || unit === 'HOUR' || unit === 'MINUTE' || unit === 'SECOND') {
    return `${dateStr} ${pad(dt.getUTCHours())}:${pad(dt.getUTCMinutes())}:${pad(dt.getUTCSeconds())}`;
  }
  return dateStr;
}

function applyMysqlTrim(
  str: string,
  mode: 'BOTH' | 'LEADING' | 'TRAILING',
  remstr: string
): string {
  if (!remstr) return str;
  let result = str;
  if (mode === 'BOTH' || mode === 'LEADING') {
    while (result.startsWith(remstr)) {
      result = result.slice(remstr.length);
    }
  }
  if (mode === 'BOTH' || mode === 'TRAILING') {
    while (result.endsWith(remstr)) {
      result = result.slice(0, result.length - remstr.length);
    }
  }
  return result;
}

function resolveColumnValue(
  row: SqlRow | null,
  ident: string,
  tableName: string | null,
  qualifier: string | null,
  options?: { inWhere?: boolean; selectAliases?: string[]; outerRow?: SqlRow | null }
): SqlPrimitive {
  if (!row || !tableName) {
    throw new Error(
      `Usaste "${ident}" pero no indicaste una tabla con FROM. ¿Quizás olvidaste escribir FROM?`
    );
  }

  const keys = Object.keys(row);
  const lower = ident.toLowerCase();

  // Helper to resolve against outerRow (for correlated subqueries)
  const resolveInOuter = (): { found: true; value: SqlPrimitive } | { found: false } => {
    const outer = options?.outerRow;
    if (!outer) return { found: false };
    const outerKeys = Object.keys(outer);
    if (qualifier) {
      const qualifiedKey = `${qualifier.toLowerCase()}.${lower}`;
      const matched = outerKeys.find((k) => k.toLowerCase() === qualifiedKey);
      if (matched) return { found: true, value: outer[matched] };
      return { found: false };
    }
    const exactOuter = outerKeys.find((k) => k.toLowerCase() === lower);
    if (exactOuter) return { found: true, value: outer[exactOuter] };
    const suffixOuter = outerKeys.filter((k) => {
      const dotIdx = k.indexOf('.');
      return dotIdx !== -1 && k.slice(dotIdx + 1).toLowerCase() === lower;
    });
    if (suffixOuter.length === 1) return { found: true, value: outer[suffixOuter[0]] };
    return { found: false };
  };

  // If qualified (e.g., p.cliente_id), look up "p.cliente_id" first
  if (qualifier) {
    const qualifiedKey = `${qualifier.toLowerCase()}.${lower}`;
    const matchedQualified = keys.find((k) => k.toLowerCase() === qualifiedKey);
    if (matchedQualified) {
      return row[matchedQualified];
    }
    const outerHit = resolveInOuter();
    if (outerHit.found) {
      return outerHit.value;
    }
    const availableAliases = Array.from(
      new Set(keys.filter((k) => k.includes('.')).map((k) => k.slice(0, k.indexOf('.'))))
    );
    if (availableAliases.length > 0 && !availableAliases.includes(qualifier.toLowerCase())) {
      throw new Error(
        `El alias o tabla "${qualifier}" no está definido en FROM. Si asignaste un alias (por ejemplo ${availableAliases.join(', ')}), usá ese alias en toda la consulta.`
      );
    }
    throw new Error(
      `La columna "${qualifier}.${ident}" no existe en la consulta.`
    );
  }

  // Exact match
  const exactMatch = keys.find((k) => k.toLowerCase() === lower);
  if (exactMatch) {
    return row[exactMatch];
  }

  // For joined rows stored with "alias.col", match unique unqualified column suffix
  const suffixMatches = keys.filter((k) => {
    const dotIdx = k.indexOf('.');
    return dotIdx !== -1 && k.slice(dotIdx + 1).toLowerCase() === lower;
  });
  if (suffixMatches.length === 1) {
    return row[suffixMatches[0]];
  }
  if (suffixMatches.length > 1) {
    throw new Error(
      `La columna "${ident}" es ambigua porque existe en más de una tabla. Indicala con su alias (ej: p.${ident} o c.${ident}).`
    );
  }

  // Check outerRow for correlated unqualified column references
  const outerHit = resolveInOuter();
  if (outerHit.found) {
    return outerHit.value;
  }

  // Helpful lesson-specific feedback when someone uses a SELECT alias inside WHERE
  if (options?.inWhere && options.selectAliases?.some((a) => a.toLowerCase() === lower)) {
    throw new Error(
      `La columna "${ident}" no existe en la tabla "${tableName}". MySQL ejecuta WHERE antes que SELECT, así que no podés usar el alias "${ident}" dentro del WHERE: repetí la expresión original.`
    );
  }

  const displayCols = Array.from(
    new Set(keys.map((k) => (k.includes('.') ? k.slice(k.indexOf('.') + 1) : k)))
  );
  throw new Error(
    `La columna "${ident}" no existe en la tabla "${tableName}". Columnas disponibles: ${displayCols.join(', ')}.`
  );
}

function compareSqlValues(
  left: SqlPrimitive,
  op: '=' | '!=' | '<>' | '>' | '>=' | '<' | '<=' | '<=>',
  right: SqlPrimitive
): boolean | null {
  // Null-safe equality operator (<=>)
  if (op === '<=>') {
    if (left === null && right === null) return true;
    if (left === null || right === null) return false;
    return compareSqlValues(left, '=', right);
  }

  // In SQL 3VL, standard comparisons with NULL return NULL (UNKNOWN)
  if (left === null || right === null) {
    return null;
  }

  // Numeric comparison when both sides look numeric
  const bothNumeric =
    (typeof left === 'number' && typeof right === 'number') ||
    (typeof left === 'number' && typeof right === 'string' && right.trim() !== '' && !Number.isNaN(Number(right))) ||
    (typeof right === 'number' && typeof left === 'string' && left.trim() !== '' && !Number.isNaN(Number(left)));

  if (bothNumeric) {
    const l = Number(left);
    const r = Number(right);
    switch (op) {
      case '=':
        return Math.abs(l - r) < 1e-9;
      case '!=':
      case '<>':
        return Math.abs(l - r) >= 1e-9;
      case '>':
        return l > r;
      case '>=':
        return l >= r;
      case '<':
        return l < r;
      case '<=':
        return l <= r;
    }
  }

  // Case-insensitive string / ISO date comparison (matches MySQL default collation)
  const l = String(left).toLowerCase();
  const r = String(right).toLowerCase();

  switch (op) {
    case '=':
      return l === r;
    case '!=':
    case '<>':
      return l !== r;
    case '>':
      return l > r;
    case '>=':
      return l >= r;
    case '<':
      return l < r;
    case '<=':
      return l <= r;
  }
}

interface AggContext {
  groupRows: SqlRow[];
  tableName: string;
  groupingMask: Set<string>;
  isRollupRow: boolean;
}

const AGGREGATE_FUNCTION_NAMES = new Set([
  'count',
  'sum',
  'avg',
  'min',
  'max',
  'group_concat',
]);

function normalizeGroupExpr(expr: string): string {
  return expr
    .trim()
    .replace(/`/g, '')
    .replace(/\s+/g, '')
    .toLowerCase();
}

function stripQualifierFromExpr(normExpr: string): string {
  const dotMatch = normExpr.match(/^[a-z_][a-z0-9_]*\.([a-z_][a-z0-9_]*)$/);
  return dotMatch ? dotMatch[1] : normExpr;
}

function matchesGroupingMask(normExpr: string, mask: Set<string>): boolean {
  if (mask.size === 0) return false;
  if (mask.has(normExpr)) return true;
  const bare = stripQualifierFromExpr(normExpr);
  if (mask.has(bare)) return true;
  for (const m of mask) {
    if (stripQualifierFromExpr(m) === bare) return true;
  }
  return false;
}

function parseMysqlDateParts(val: SqlPrimitive): { year: number; month: number; day: number } | null {
  if (val === null || val === undefined) return null;
  const match = String(val).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

function evaluateAggregateFunction(
  fnName: string,
  rawArgs: string,
  aggContext: AggContext
): SqlPrimitive {
  const trimmed = rawArgs.trim();
  if (!trimmed) {
    throw new Error(`${fnName.toUpperCase()}() necesita una columna o expresión adentro de los paréntesis.`);
  }

  let isDistinct = false;
  let innerExpr = trimmed;
  const distinctMatch = innerExpr.match(/^distinct\s+([\s\S]+)$/i);
  if (distinctMatch) {
    isDistinct = true;
    innerExpr = distinctMatch[1].trim();
  }

  const rows = aggContext.groupRows;

  if (fnName === 'count') {
    if (innerExpr === '*') {
      return rows.length;
    }
    if (isDistinct) {
      const seen = new Set<string>();
      for (const r of rows) {
        const val = evaluateWithTokens(innerExpr, r, aggContext.tableName, {
          expectBoolean: true,
        });
        if (val !== null && val !== undefined) {
          seen.add(buildSqlValueKey(val));
        }
      }
      return seen.size;
    }
    let count = 0;
    for (const r of rows) {
      const val = evaluateWithTokens(innerExpr, r, aggContext.tableName, {
        expectBoolean: true,
      });
      if (val !== null && val !== undefined) count += 1;
    }
    return count;
  }

  if (fnName === 'sum' || fnName === 'avg') {
    const seen = new Set<string>();
    let sum = 0;
    let count = 0;
    for (const r of rows) {
      const val = evaluateWithTokens(innerExpr, r, aggContext.tableName, {
        expectBoolean: true,
      });
      if (val === null || val === undefined) continue;
      if (isDistinct) {
        const key = buildSqlValueKey(val);
        if (seen.has(key)) continue;
        seen.add(key);
      }
      const num = typeof val === 'boolean' ? (val ? 1 : 0) : Number(val);
      if (!Number.isNaN(num)) {
        sum += num;
        count += 1;
      }
    }
    if (count === 0) return null;
    if (fnName === 'sum') return roundFloat(sum);
    return roundFloat(sum / count);
  }

  if (fnName === 'min' || fnName === 'max') {
    let best: SqlPrimitive = null;
    for (const r of rows) {
      const val = evaluateWithTokens(innerExpr, r, aggContext.tableName, {
        expectBoolean: true,
      });
      if (val === null || val === undefined) continue;
      if (best === null) {
        best = val;
        continue;
      }
      const cmp = compareOrderValues(val, best, 'ASC');
      if ((fnName === 'min' && cmp < 0) || (fnName === 'max' && cmp > 0)) {
        best = val;
      }
    }
    return best;
  }

  if (fnName === 'group_concat') {
    let body = innerExpr;
    let separator = ',';
    const sepMatch = body.match(/\s+separator\s+(['"])([\s\S]*?)\1\s*$/i);
    if (sepMatch) {
      separator = sepMatch[2].replace(/\\n/g, '\n');
      body = body.slice(0, sepMatch.index).trim();
    }

    let orderExpr: string | null = null;
    let orderDir: 'ASC' | 'DESC' = 'ASC';
    const orderIdx = findTopLevelKeyword(body, 'ORDER');
    if (orderIdx !== -1) {
      const afterOrder = body.slice(orderIdx + 5).trim();
      if (/^by\b/i.test(afterOrder)) {
        const orderSpec = afterOrder.slice(2).trim();
        const dirMatch = orderSpec.match(/^([\s\S]+?)\s+(asc|desc)$/i);
        if (dirMatch) {
          orderExpr = dirMatch[1].trim();
          orderDir = dirMatch[2].toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
        } else {
          orderExpr = orderSpec;
        }
        body = body.slice(0, orderIdx).trim();
      }
    }

    const argExprs = splitTopLevelCommas(body);
    const entries: Array<{ text: string; sortKey: SqlPrimitive; key: string }> = [];
    const seen = new Set<string>();

    for (const r of rows) {
      const parts: string[] = [];
      let allNull = true;
      for (const ae of argExprs) {
        const val = evaluateWithTokens(ae.trim(), r, aggContext.tableName, {
          expectBoolean: true,
        });
        if (val !== null && val !== undefined) {
          allNull = false;
          parts.push(String(val));
        }
      }
      if (allNull) continue;
      const text = parts.join('');
      const key = text;
      if (isDistinct) {
        if (seen.has(key)) continue;
        seen.add(key);
      }
      const sortKey = orderExpr
        ? evaluateWithTokens(orderExpr, r, aggContext.tableName, {
            expectBoolean: true,
          })
        : text;
      entries.push({ text, sortKey, key });
    }

    if (orderExpr) {
      entries.sort((a, b) => compareOrderValues(a.sortKey, b.sortKey, orderDir));
    }

    return entries.length > 0 ? entries.map((e) => e.text).join(separator) : null;
  }

  throw new Error(`La función de agregación "${fnName.toUpperCase()}()" no está disponible.`);
}

function evaluateWithTokens(
  expr: string,
  row: SqlRow | null,
  tableName: string | null,
  options?: {
    inWhere?: boolean;
    selectAliases?: string[];
    expectBoolean?: boolean;
    aggContext?: AggContext;
    projectedAliasesRow?: SqlRow;
    outerRow?: SqlRow | null;
  }
): SqlPrimitive {
  const { tokens, spans } = tokenizeExpressionWithSpans(expr);
  let pos = 0;

  const getMergedOuterRow = (): SqlRow | null => {
    if (!row && !options?.outerRow) return null;
    return { ...(options?.outerRow ?? {}), ...(row ?? {}) };
  };

  function runSubquery(rawSubSql: string): { columns: string[]; rows: SqlRow[] } {
    const trimmed = rawSubSql.trim().replace(/;+\s*$/, '');
    if (!trimmed) {
      throw new Error('La subconsulta está vacía.');
    }
    const subRes = executeQueryCore(trimmed, getMergedOuterRow());
    if (!subRes.ok) {
      throw new Error(subRes.error);
    }
    if (subRes.kind !== 'rows') {
      throw new Error('La subconsulta debe ser una consulta SELECT válida.');
    }
    return { columns: subRes.columns, rows: subRes.rows };
  }

  function evalScalarSubquery(rawSubSql: string): SqlPrimitive {
    const sub = runSubquery(rawSubSql);
    if (sub.columns.length !== 1) {
      throw new Error(
        `ERROR 1241 (21000): Operand should contain 1 column(s). La subconsulta escalar devolvió ${sub.columns.length} columnas.`
      );
    }
    if (sub.rows.length > 1) {
      throw new Error(
        `ERROR 1242 (21000): Subquery returns more than 1 row. La subconsulta escalar devolvió ${sub.rows.length} filas.`
      );
    }
    if (sub.rows.length === 0) return null;
    const val = sub.rows[0][sub.columns[0]];
    return val === undefined ? null : val;
  }

  function peek(): ExprToken | undefined {
    return tokens[pos];
  }

  function consume(): ExprToken {
    const tok = tokens[pos];
    if (!tok) {
      throw new Error(`La expresión "${expr}" está incompleta.`);
    }
    pos += 1;
    return tok;
  }

  function consumeRawParenArgs(): string {
    // Expects current token to be '('
    const lparenIdx = pos;
    const lparenSpan = spans[lparenIdx];
    consume(); // '('
    let depth = 1;
    let rparenIdx = pos;
    while (rparenIdx < tokens.length && depth > 0) {
      const t = tokens[rparenIdx];
      if (t.type === 'lparen') depth += 1;
      else if (t.type === 'rparen') {
        depth -= 1;
        if (depth === 0) break;
      }
      rparenIdx += 1;
    }
    if (depth !== 0 || rparenIdx >= tokens.length) {
      throw new Error(`Falta cerrar un paréntesis ")" en "${expr}".`);
    }
    const rparenSpan = spans[rparenIdx];
    const rawInside = expr.slice(lparenSpan.end, rparenSpan.start);
    pos = rparenIdx + 1;
    return rawInside;
  }

  function isKeywordAt(kw: string): boolean {
    const tok = peek();
    return tok?.type === 'ident' && tok.value.toLowerCase() === kw.toLowerCase();
  }

  function toThreeValued(val: SqlPrimitive): boolean | null {
    if (val === null) return null;
    return Boolean(val);
  }

  function parseOr(): SqlPrimitive {
    let left = parseAnd();
    while (isKeywordAt('or')) {
      consume();
      const right = parseAnd();
      const l = toThreeValued(left);
      const r = toThreeValued(right);
      if (l === true || r === true) left = true;
      else if (l === null || r === null) left = null;
      else left = false;
    }
    return left;
  }

  function parseAnd(): SqlPrimitive {
    let left = parseNot();
    while (isKeywordAt('and')) {
      consume();
      const right = parseNot();
      const l = toThreeValued(left);
      const r = toThreeValued(right);
      if (l === false || r === false) left = false;
      else if (l === null || r === null) left = null;
      else left = true;
    }
    return left;
  }

  function parseNot(): SqlPrimitive {
    if (isKeywordAt('not')) {
      consume();
      const val = parseNot();
      if (val === null) return null;
      return !Boolean(val);
    }
    return parseComparison();
  }

  function parseInList(left: SqlPrimitive, negate: boolean): SqlPrimitive {
    if (peek()?.type !== 'lparen') {
      throw new Error('Después de IN escribí una lista o subconsulta entre paréntesis, por ejemplo: IN (6, 7, 8).');
    }
    // Check if it's a subquery: IN (SELECT ...)
    const nextAfterParen = tokens[pos + 1];
    if (
      nextAfterParen?.type === 'ident' &&
      nextAfterParen.value.toLowerCase() === 'select'
    ) {
      const subSql = consumeRawParenArgs();
      const sub = runSubquery(subSql);
      if (sub.columns.length !== 1) {
        throw new Error(
          `ERROR 1241 (21000): Operand should contain 1 column(s). La subconsulta de IN devolvió ${sub.columns.length} columnas.`
        );
      }
      const colName = sub.columns[0];
      const subItems = sub.rows.map((r) => (r[colName] === undefined ? null : r[colName]));
      if (subItems.length === 0) {
        return negate ? true : false;
      }
      if (left === null) return null;
      let hasNull = false;
      for (const item of subItems) {
        if (item === null) {
          hasNull = true;
          continue;
        }
        if (compareSqlValues(left, '=', item) === true) {
          return negate ? false : true;
        }
      }
      if (hasNull) return null;
      return negate ? true : false;
    }

    consume(); // '('
    const items: SqlPrimitive[] = [];
    if (peek()?.type === 'rparen') {
      throw new Error('La lista dentro de IN () no puede estar vacía.');
    }
    items.push(parseAddSub());
    while (peek()?.type === 'comma') {
      consume();
      items.push(parseAddSub());
    }
    if (peek()?.type !== 'rparen') {
      throw new Error('Falta cerrar el paréntesis ")" en la lista de IN.');
    }
    consume(); // ')'

    if (left === null) return null;
    let hasNull = false;
    for (const item of items) {
      if (item === null) {
        hasNull = true;
        continue;
      }
      if (compareSqlValues(left, '=', item) === true) {
        return negate ? false : true;
      }
    }
    if (hasNull) return null;
    return negate ? true : false;
  }

  function parseBetween(left: SqlPrimitive, negate: boolean): SqlPrimitive {
    const low = parseAddSub();
    if (!isKeywordAt('and')) {
      throw new Error('En BETWEEN necesitás la palabra AND entre los dos límites (ej: BETWEEN 100 AND 500).');
    }
    consume(); // 'AND'
    const high = parseAddSub();
    const geLow = compareSqlValues(left, '>=', low);
    const leHigh = compareSqlValues(left, '<=', high);

    let inRange: boolean | null;
    if (geLow === false || leHigh === false) inRange = false;
    else if (geLow === null || leHigh === null) inRange = null;
    else inRange = true;

    if (inRange === null) return null;
    return negate ? !inRange : inRange;
  }

  function parseLike(left: SqlPrimitive, negate: boolean): SqlPrimitive {
    const pattern = parseAddSub();
    let escapeChar = '\\';
    if (isKeywordAt('escape')) {
      consume(); // 'ESCAPE'
      const esc = parseAddSub();
      if (typeof esc !== 'string' || esc.length !== 1) {
        throw new Error("ESCAPE debe ser un único carácter entre comillas (ej: ESCAPE '!').");
      }
      escapeChar = esc;
    }
    if (left === null || pattern === null) return null;
    const matched = matchesSqlLike(String(left), String(pattern), escapeChar);
    return negate ? !matched : matched;
  }

  function parseComparison(): SqlPrimitive {
    const left = parseAddSub();
    if (isKeywordAt('is')) {
      consume(); // 'IS'
      let negate = false;
      if (isKeywordAt('not')) {
        consume();
        negate = true;
      }
      if (!isKeywordAt('null')) {
        throw new Error('Después de IS (o IS NOT) escribí NULL.');
      }
      consume(); // 'NULL'
      const isNullVal = left === null;
      return negate ? !isNullVal : isNullVal;
    }
    if (isKeywordAt('not')) {
      const lookahead = tokens[pos + 1];
      if (lookahead?.type === 'ident') {
        const nextKw = lookahead.value.toLowerCase();
        if (nextKw === 'like') {
          consume();
          consume();
          return parseLike(left, true);
        }
        if (nextKw === 'in') {
          consume();
          consume();
          return parseInList(left, true);
        }
        if (nextKw === 'between') {
          consume();
          consume();
          return parseBetween(left, true);
        }
      }
    }
    if (isKeywordAt('like')) {
      consume();
      return parseLike(left, false);
    }
    if (isKeywordAt('in')) {
      consume();
      return parseInList(left, false);
    }
    if (isKeywordAt('between')) {
      consume();
      return parseBetween(left, false);
    }
    const nextTok = peek();
    if (nextTok?.type === 'cmp') {
      consume();
      if (isKeywordAt('any') || isKeywordAt('some') || isKeywordAt('all')) {
        const quantTok = consume();
        const quantifier = quantTok.type === 'ident' ? quantTok.value.toLowerCase() : '';
        if (peek()?.type !== 'lparen') {
          throw new Error(
            `Después de ${quantifier.toUpperCase()} escribí una subconsulta entre paréntesis, por ejemplo: > ${quantifier.toUpperCase()} (SELECT precio FROM productos WHERE categoria_id = 6).`
          );
        }
        const subSql = consumeRawParenArgs();
        const sub = runSubquery(subSql);
        if (sub.columns.length !== 1) {
          throw new Error(
            `ERROR 1241 (21000): Operand should contain 1 column(s). La subconsulta de ${quantifier.toUpperCase()} devolvió ${sub.columns.length} columnas.`
          );
        }
        const colName = sub.columns[0];
        const items = sub.rows.map((r) => (r[colName] === undefined ? null : r[colName]));
        if (quantifier === 'all') {
          if (items.length === 0) return true;
          let hasNull = false;
          for (const item of items) {
            const cmp = compareSqlValues(left, nextTok.value, item);
            if (cmp === false) return false;
            if (cmp === null) hasNull = true;
          }
          return hasNull ? null : true;
        }
        // ANY / SOME
        if (items.length === 0) return false;
        let hasNull = false;
        for (const item of items) {
          const cmp = compareSqlValues(left, nextTok.value, item);
          if (cmp === true) return true;
          if (cmp === null) hasNull = true;
        }
        return hasNull ? null : false;
      }
      const right = parseAddSub();
      return compareSqlValues(left, nextTok.value, right);
    }
    return left;
  }

  function parseAddSub(): SqlPrimitive {
    let left = parseMulDiv();

    while (true) {
      const nextTok = peek();
      if (nextTok?.type !== 'op' || (nextTok.value !== '+' && nextTok.value !== '-')) {
        break;
      }
      consume();
      const right = parseMulDiv();
      if (left === null || right === null) {
        left = null;
        continue;
      }
      const lNum = Number(left);
      const rNum = Number(right);
      if (Number.isNaN(lNum) || Number.isNaN(rNum)) {
        throw new Error(
          `No se puede aplicar "${nextTok.value}" sobre texto. Usá CONCAT() para unir texto.`
        );
      }
      left = roundFloat(nextTok.value === '+' ? lNum + rNum : lNum - rNum);
    }

    return left;
  }

  function parseMulDiv(): SqlPrimitive {
    let left = parsePrimary();

    while (true) {
      const nextTok = peek();
      const isModKeyword = nextTok?.type === 'ident' && nextTok.value.toLowerCase() === 'mod';
      const isMulDivOp =
        nextTok?.type === 'op' &&
        (nextTok.value === '*' || nextTok.value === '/' || nextTok.value === '%');
      if (!isMulDivOp && !isModKeyword) {
        break;
      }
      const opValue = isModKeyword ? '%' : (nextTok as { type: 'op'; value: '*' | '/' | '%' }).value;
      consume();
      const right = parsePrimary();
      if (left === null || right === null) {
        left = null;
        continue;
      }
      const lNum = Number(left);
      const rNum = Number(right);
      if (Number.isNaN(lNum) || Number.isNaN(rNum)) {
        throw new Error(`No se puede aplicar "${isModKeyword ? 'MOD' : opValue}" sobre texto.`);
      }
      if ((opValue === '/' || opValue === '%') && rNum === 0) {
        return null;
      }
      if (opValue === '*') left = roundFloat(lNum * rNum);
      else if (opValue === '/') left = roundFloat(lNum / rNum);
      else left = roundFloat(lNum % rNum);
    }

    return left;
  }

  function parsePrimary(): SqlPrimitive {
    const tok = peek();
    if (!tok) {
      throw new Error(`La expresión "${expr}" está incompleta.`);
    }

    if (tok.type === 'op' && tok.value === '-') {
      consume();
      const val = parsePrimary();
      if (val === null) return null;
      const num = Number(val);
      if (Number.isNaN(num)) {
        throw new Error('No se puede negar un valor de texto.');
      }
      return -num;
    }

    if (tok.type === 'op' && tok.value === '+') {
      consume();
      return parsePrimary();
    }

    if (tok.type === 'number') {
      consume();
      return tok.value;
    }

    if (tok.type === 'string') {
      consume();
      return tok.value;
    }

    if (tok.type === 'lparen') {
      const lookahead = tokens[pos + 1];
      if (lookahead?.type === 'ident' && lookahead.value.toLowerCase() === 'select') {
        const subSql = consumeRawParenArgs();
        return evalScalarSubquery(subSql);
      }
      consume();
      const val = options?.expectBoolean ? parseOr() : parseAddSub();
      if (peek()?.type !== 'rparen') {
        throw new Error('Falta cerrar un paréntesis ")".');
      }
      consume();
      return val;
    }

    if (tok.type === 'ident') {
      const identSpan = spans[pos];
      consume();
      const lower = tok.value.toLowerCase();

      // Qualified column reference: alias.columna
      if (peek()?.type === 'dot') {
        consume(); // '.'
        const colTok = peek();
        if (!colTok || colTok.type !== 'ident') {
          throw new Error(`Falta el nombre de la columna después de "${tok.value}.".`);
        }
        consume();
        if (options?.aggContext && options.aggContext.groupingMask.size > 0) {
          const normQual = normalizeGroupExpr(`${tok.value}.${colTok.value}`);
          if (matchesGroupingMask(normQual, options.aggContext.groupingMask)) {
            return null;
          }
        }
        return resolveColumnValue(row, colTok.value, tableName, tok.value, options);
      }

      // Function call
      if (peek()?.type === 'lparen') {
        // EXISTS (SELECT ...)
        if (lower === 'exists') {
          const subSql = consumeRawParenArgs();
          const sub = runSubquery(subSql);
          return sub.rows.length > 0;
        }

        // Aggregate functions
        if (AGGREGATE_FUNCTION_NAMES.has(lower)) {
          const rawArgs = consumeRawParenArgs();
          if (options?.inWhere) {
            throw new Error(
              `ERROR 1111 (HY000): Invalid use of group function. No podés usar ${tok.value.toUpperCase()}() dentro de WHERE porque WHERE se ejecuta antes de agrupar; usá HAVING.`
            );
          }
          if (!options?.aggContext) {
            throw new Error(
              `La función de agregación ${tok.value.toUpperCase()}() requiere un contexto de agrupación (GROUP BY o SELECT solo con agregaciones).`
            );
          }
          return evaluateAggregateFunction(lower, rawArgs, options.aggContext);
        }

        // GROUPING(expr) for WITH ROLLUP
        if (lower === 'grouping') {
          const rawArgs = consumeRawParenArgs();
          if (!options?.aggContext) {
            throw new Error('GROUPING() solo se puede usar junto con GROUP BY ... WITH ROLLUP.');
          }
          const normArg = normalizeGroupExpr(rawArgs);
          return matchesGroupingMask(normArg, options.aggContext.groupingMask) ? 1 : 0;
        }

        // CAST(expr AS type)
        if (lower === 'cast') {
          const rawArgs = consumeRawParenArgs();
          const asMatch = rawArgs.match(/^([\s\S]+?)\s+as\s+([a-zA-Z0-9_()\s]+)$/i);
          if (!asMatch) {
            throw new Error('Sintaxis de CAST inválida. Ejemplo: CAST(empleado_id AS CHAR).');
          }
          const innerVal = evaluateWithTokens(asMatch[1].trim(), row, tableName, {
            expectBoolean: true,
            aggContext: options?.aggContext,
          });
          if (innerVal === null) return null;
          const targetType = asMatch[2].trim().toLowerCase();
          if (targetType.startsWith('char') || targetType.startsWith('varchar')) {
            return String(innerVal);
          }
          if (targetType.startsWith('signed') || targetType.startsWith('unsigned') || targetType.startsWith('int')) {
            const n = parseInt(String(innerVal), 10);
            return Number.isNaN(n) ? null : n;
          }
          if (targetType.startsWith('decimal') || targetType.startsWith('float') || targetType.startsWith('double')) {
            const n = Number(innerVal);
            return Number.isNaN(n) ? null : roundFloat(n);
          }
          return innerVal;
        }

        // Check if this function call itself is masked by ROLLUP (e.g., YEAR(fecha_pedido))
        const lparenIdx = pos;
        const callRawArgsPreview = (() => {
          let depth = 1;
          let idx = lparenIdx + 1;
          while (idx < tokens.length && depth > 0) {
            if (tokens[idx].type === 'lparen') depth += 1;
            else if (tokens[idx].type === 'rparen') {
              depth -= 1;
              if (depth === 0) break;
            }
            idx += 1;
          }
          if (idx < tokens.length) {
            return expr.slice(identSpan.start, spans[idx].end);
          }
          return '';
        })();
        if (options?.aggContext && options.aggContext.groupingMask.size > 0 && callRawArgsPreview) {
          if (matchesGroupingMask(normalizeGroupExpr(callRawArgsPreview), options.aggContext.groupingMask)) {
            consumeRawParenArgs();
            return null;
          }
        }

        // IF(cond, thenVal, elseVal)
        if (lower === 'if') {
          consume(); // '('
          const cond = parseOr();
          if (peek()?.type !== 'comma') {
            throw new Error('IF() recibe exactamente 3 argumentos: IF(condición, si_verdadero, si_falso).');
          }
          consume();
          const thenVal = parseAddSub();
          if (peek()?.type !== 'comma') {
            throw new Error('IF() recibe exactamente 3 argumentos: IF(condición, si_verdadero, si_falso).');
          }
          consume();
          const elseVal = parseAddSub();
          if (peek()?.type !== 'rparen') {
            throw new Error('Falta cerrar el paréntesis de IF().');
          }
          consume();
          return cond ? thenVal : elseVal;
        }

        // TRIM([{BOTH | LEADING | TRAILING} [remstr] FROM] str)
        if (lower === 'trim') {
          const rawArgs = consumeRawParenArgs().trim();
          if (!rawArgs) {
            throw new Error('TRIM() recibe al menos una cadena.');
          }
          const fromIdx = findTopLevelKeyword(rawArgs, 'FROM');
          let mode: 'BOTH' | 'LEADING' | 'TRAILING' = 'BOTH';
          let remstr = ' ';
          let targetExpr = rawArgs;
          if (fromIdx !== -1) {
            const spec = rawArgs.slice(0, fromIdx).trim();
            targetExpr = rawArgs.slice(fromIdx + 4).trim();
            const dirMatch = spec.match(/^(both|leading|trailing)(?:\s+([\s\S]+))?$/i);
            if (dirMatch) {
              mode = dirMatch[1].toUpperCase() as 'BOTH' | 'LEADING' | 'TRAILING';
              if (dirMatch[2]) {
                const evaluatedRem = evaluateWithTokens(dirMatch[2].trim(), row, tableName, {
                  aggContext: options?.aggContext,
                });
                if (evaluatedRem === null) return null;
                remstr = String(evaluatedRem);
              }
            } else if (spec.length > 0) {
              const evaluatedRem = evaluateWithTokens(spec, row, tableName, {
                aggContext: options?.aggContext,
              });
              if (evaluatedRem === null) return null;
              remstr = String(evaluatedRem);
            }
          }
          const evaluatedTarget = evaluateWithTokens(targetExpr, row, tableName, {
            aggContext: options?.aggContext,
          });
          if (evaluatedTarget === null) return null;
          return applyMysqlTrim(String(evaluatedTarget), mode, remstr);
        }

        // DATE_ADD(date, INTERVAL n unit) / DATE_SUB(date, INTERVAL n unit)
        if (lower === 'date_add' || lower === 'date_sub') {
          const rawArgs = consumeRawParenArgs().trim();
          const commaParts = splitTopLevelCommas(rawArgs);
          if (commaParts.length !== 2) {
            throw new Error(`${tok.value.toUpperCase()}() recibe 2 argumentos: (fecha, INTERVAL n unidad).`);
          }
          const dateVal = evaluateWithTokens(commaParts[0].trim(), row, tableName, {
            aggContext: options?.aggContext,
          });
          const intervalMatch = commaParts[1]
            .trim()
            .match(/^interval\s+([\s\S]+?)\s+(day|week|month|year|hour|minute|second)s?$/i);
          if (!intervalMatch) {
            throw new Error(`Sintaxis de INTERVAL inválida en ${tok.value.toUpperCase()}().`);
          }
          const amountVal = evaluateWithTokens(intervalMatch[1].trim(), row, tableName, {
            aggContext: options?.aggContext,
          });
          if (dateVal === null || amountVal === null) return null;
          return addMysqlInterval(dateVal, Number(amountVal), intervalMatch[2], lower === 'date_add' ? 1 : -1);
        }

        consume(); // '('
        const args: SqlPrimitive[] = [];
        if (peek()?.type !== 'rparen') {
          args.push(parseAddSub());
          while (peek()?.type === 'comma') {
            consume();
            args.push(parseAddSub());
          }
        }
        if (peek()?.type !== 'rparen') {
          throw new Error(`Falta cerrar el paréntesis de la función ${tok.value.toUpperCase()}().`);
        }
        consume(); // ')'

        if (lower === 'concat') {
          if (args.length === 0) {
            throw new Error('CONCAT() necesita al menos un valor.');
          }
          if (args.some((a) => a === null)) return null;
          return args.map((a) => String(a)).join('');
        }
        if (lower === 'concat_ws') {
          if (args.length < 2) {
            throw new Error('CONCAT_WS() necesita un separador y al menos un texto.');
          }
          const sep = args[0];
          if (sep === null) return null;
          return args
            .slice(1)
            .filter((a) => a !== null)
            .map((a) => String(a))
            .join(String(sep));
        }
        if (lower === 'now' || lower === 'current_timestamp') {
          return formatNowMysql();
        }
        if (lower === 'curdate' || lower === 'current_date') {
          return formatNowMysql().slice(0, 10);
        }
        if (lower === 'last_insert_id') {
          return activeDmlSession ? activeDmlSession.lastInsertId : 0;
        }
        if (lower === 'version') {
          return '8.4.0';
        }
        if (lower === 'database') {
          return 'tienda_mysql';
        }
        if (lower === 'upper' || lower === 'ucase') {
          if (args.length !== 1) throw new Error(`${tok.value.toUpperCase()}() recibe exactamente 1 argumento.`);
          return args[0] === null ? null : String(args[0]).toUpperCase();
        }
        if (lower === 'lower' || lower === 'lcase') {
          if (args.length !== 1) throw new Error(`${tok.value.toUpperCase()}() recibe exactamente 1 argumento.`);
          return args[0] === null ? null : String(args[0]).toLowerCase();
        }
        if (lower === 'length') {
          if (args.length !== 1) throw new Error('LENGTH() recibe exactamente 1 argumento.');
          return args[0] === null ? null : utf8ByteLength(String(args[0]));
        }
        if (lower === 'char_length' || lower === 'character_length') {
          if (args.length !== 1) throw new Error(`${tok.value.toUpperCase()}() recibe exactamente 1 argumento.`);
          return args[0] === null ? null : toCodePoints(String(args[0])).length;
        }
        if (lower === 'left') {
          if (args.length !== 2) throw new Error('LEFT() recibe exactamente 2 argumentos: LEFT(cadena, longitud).');
          if (args[0] === null || args[1] === null) return null;
          const len = Math.trunc(Number(args[1]));
          if (Number.isNaN(len) || len <= 0) return '';
          return toCodePoints(String(args[0])).slice(0, len).join('');
        }
        if (lower === 'right') {
          if (args.length !== 2) throw new Error('RIGHT() recibe exactamente 2 argumentos: RIGHT(cadena, longitud).');
          if (args[0] === null || args[1] === null) return null;
          const len = Math.trunc(Number(args[1]));
          if (Number.isNaN(len) || len <= 0) return '';
          const chars = toCodePoints(String(args[0]));
          return len >= chars.length ? chars.join('') : chars.slice(chars.length - len).join('');
        }
        if (lower === 'ltrim') {
          if (args.length !== 1) throw new Error('LTRIM() recibe exactamente 1 argumento.');
          return args[0] === null ? null : applyMysqlTrim(String(args[0]), 'LEADING', ' ');
        }
        if (lower === 'rtrim') {
          if (args.length !== 1) throw new Error('RTRIM() recibe exactamente 1 argumento.');
          return args[0] === null ? null : applyMysqlTrim(String(args[0]), 'TRAILING', ' ');
        }
        if (lower === 'substring' || lower === 'substr') {
          if (args.length < 2 || args.length > 3) {
            throw new Error(`${tok.value.toUpperCase()}() recibe 2 o 3 argumentos: (cadena, inicio[, longitud]).`);
          }
          if (args[0] === null || args[1] === null || (args.length === 3 && args[2] === null)) return null;
          const chars = toCodePoints(String(args[0]));
          const rawPos = Math.trunc(Number(args[1]));
          if (Number.isNaN(rawPos) || rawPos === 0) return '';
          const startIdx = rawPos > 0 ? rawPos - 1 : chars.length + rawPos;
          if (startIdx < 0 || startIdx >= chars.length) return '';
          if (args.length === 2) {
            return chars.slice(startIdx).join('');
          }
          const len = Math.trunc(Number(args[2]));
          if (Number.isNaN(len) || len <= 0) return '';
          return chars.slice(startIdx, startIdx + len).join('');
        }
        if (lower === 'substring_index') {
          if (args.length !== 3) {
            throw new Error('SUBSTRING_INDEX() recibe 3 argumentos: (cadena, delimitador, cantidad).');
          }
          if (args[0] === null || args[1] === null || args[2] === null) return null;
          const str = String(args[0]);
          const delim = String(args[1]);
          const count = Math.trunc(Number(args[2]));
          if (!delim || count === 0) return '';
          const parts = str.split(delim);
          if (count > 0) return parts.slice(0, count).join(delim);
          return parts.slice(Math.max(0, parts.length + count)).join(delim);
        }
        if (lower === 'instr') {
          if (args.length !== 2) throw new Error('INSTR() recibe exactamente 2 argumentos: INSTR(cadena, subcadena).');
          if (args[0] === null || args[1] === null) return null;
          const hay = String(args[0]).toLowerCase();
          const needle = String(args[1]).toLowerCase();
          const idx = hay.indexOf(needle);
          return idx === -1 ? 0 : toCodePoints(hay.slice(0, idx)).length + 1;
        }
        if (lower === 'locate') {
          if (args.length < 2 || args.length > 3) {
            throw new Error('LOCATE() recibe 2 o 3 argumentos: LOCATE(subcadena, cadena[, inicio]).');
          }
          if (args[0] === null || args[1] === null || (args.length === 3 && args[2] === null)) return null;
          const needle = String(args[0]).toLowerCase();
          const hay = String(args[1]).toLowerCase();
          const startPos = args.length === 3 ? Math.max(1, Math.trunc(Number(args[2]))) : 1;
          const hayChars = toCodePoints(hay);
          const sliced = hayChars.slice(startPos - 1).join('');
          const relIdx = sliced.indexOf(needle);
          if (relIdx === -1) return 0;
          return startPos + toCodePoints(sliced.slice(0, relIdx)).length;
        }
        if (lower === 'replace') {
          if (args.length !== 3) {
            throw new Error('REPLACE() recibe 3 argumentos: REPLACE(cadena, buscar, reemplazo).');
          }
          if (args[0] === null || args[1] === null || args[2] === null) return null;
          const fromStr = String(args[1]);
          if (!fromStr) return String(args[0]);
          return String(args[0]).split(fromStr).join(String(args[2]));
        }
        if (lower === 'lpad') {
          if (args.length !== 3) throw new Error('LPAD() recibe exactamente 3 argumentos: LPAD(texto, longitud, relleno).');
          if (args[0] === null || args[1] === null || args[2] === null) return null;
          const str = String(args[0]);
          const len = Number(args[1]);
          const pad = String(args[2]) || ' ';
          if (str.length >= len) return str.slice(0, len);
          return str.padStart(len, pad);
        }
        if (lower === 'round') {
          if (args.length < 1 || args.length > 2) {
            throw new Error('ROUND() recibe 1 o 2 argumentos.');
          }
          if (args[0] === null || (args.length === 2 && args[1] === null)) return null;
          const num = Number(args[0]);
          const decimals = args.length === 2 ? Number(args[1]) : 0;
          return Number.isNaN(num) || Number.isNaN(decimals) ? null : mysqlRoundNumber(num, decimals);
        }
        if (lower === 'truncate') {
          if (args.length !== 2) {
            throw new Error('TRUNCATE() recibe exactamente 2 argumentos: TRUNCATE(numero, decimales).');
          }
          if (args[0] === null || args[1] === null) return null;
          const num = Number(args[0]);
          const decimals = Number(args[1]);
          return Number.isNaN(num) || Number.isNaN(decimals) ? null : mysqlTruncateNumber(num, decimals);
        }
        if (lower === 'ceil' || lower === 'ceiling') {
          if (args.length !== 1) throw new Error(`${tok.value.toUpperCase()}() recibe exactamente 1 argumento.`);
          if (args[0] === null) return null;
          const num = Number(args[0]);
          if (Number.isNaN(num)) return null;
          const res = Math.ceil(num);
          return Object.is(res, -0) ? 0 : res;
        }
        if (lower === 'floor') {
          if (args.length !== 1) throw new Error('FLOOR() recibe exactamente 1 argumento.');
          if (args[0] === null) return null;
          const num = Number(args[0]);
          if (Number.isNaN(num)) return null;
          const res = Math.floor(num);
          return Object.is(res, -0) ? 0 : res;
        }
        if (lower === 'mod') {
          if (args.length !== 2) throw new Error('MOD() recibe exactamente 2 argumentos: MOD(dividendo, divisor).');
          if (args[0] === null || args[1] === null) return null;
          const a = Number(args[0]);
          const b = Number(args[1]);
          if (Number.isNaN(a) || Number.isNaN(b) || b === 0) return null;
          return roundFloat(a % b);
        }
        if (lower === 'rand') {
          if (args.length > 1) throw new Error('RAND() recibe 0 o 1 argumento (semilla).');
          if (args.length === 1 && args[0] !== null) {
            return Number(seededRandom(Number(args[0])).toFixed(10));
          }
          return Number(Math.random().toFixed(10));
        }
        if (lower === 'abs') {
          if (args.length !== 1) throw new Error('ABS() recibe exactamente 1 argumento.');
          if (args[0] === null) return null;
          const num = Number(args[0]);
          return Number.isNaN(num) ? null : Math.abs(num);
        }
        if (lower === 'coalesce') {
          if (args.length === 0) {
            throw new Error('COALESCE() necesita al menos un argumento.');
          }
          const firstNonNull = args.find((a) => a !== null && a !== undefined);
          return firstNonNull ?? null;
        }
        if (lower === 'ifnull') {
          if (args.length !== 2) {
            throw new Error('IFNULL() recibe exactamente 2 argumentos.');
          }
          return args[0] !== null && args[0] !== undefined ? args[0] : args[1];
        }
        if (lower === 'nullif') {
          if (args.length !== 2) {
            throw new Error('NULLIF() recibe exactamente 2 argumentos.');
          }
          return compareSqlValues(args[0], '=', args[1]) === true ? null : args[0];
        }
        if (lower === 'date') {
          if (args.length !== 1) throw new Error('DATE() recibe exactamente 1 argumento.');
          const parts = parseMysqlDateParts(args[0]);
          if (!parts) return null;
          return `${String(parts.year).padStart(4, '0')}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
        }
        if (lower === 'datediff') {
          if (args.length !== 2) throw new Error('DATEDIFF() recibe exactamente 2 argumentos: DATEDIFF(fecha1, fecha2).');
          const p1 = parseMysqlDateParts(args[0]);
          const p2 = parseMysqlDateParts(args[1]);
          if (!p1 || !p2) return null;
          const t1 = Date.UTC(p1.year, p1.month - 1, p1.day);
          const t2 = Date.UTC(p2.year, p2.month - 1, p2.day);
          return Math.round((t1 - t2) / 86400000);
        }
        if (lower === 'last_day') {
          if (args.length !== 1) throw new Error('LAST_DAY() recibe exactamente 1 argumento.');
          const parts = parseMysqlDateParts(args[0]);
          if (!parts) return null;
          const last = new Date(Date.UTC(parts.year, parts.month, 0));
          return `${last.getUTCFullYear()}-${String(last.getUTCMonth() + 1).padStart(2, '0')}-${String(last.getUTCDate()).padStart(2, '0')}`;
        }
        if (lower === 'quarter') {
          if (args.length !== 1) throw new Error('QUARTER() recibe exactamente 1 argumento.');
          const parts = parseMysqlDateParts(args[0]);
          return parts ? Math.ceil(parts.month / 3) : null;
        }
        if (lower === 'monthname') {
          if (args.length !== 1) throw new Error('MONTHNAME() recibe exactamente 1 argumento.');
          const parts = parseMysqlDateParts(args[0]);
          if (!parts) return null;
          const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
          return names[parts.month - 1] ?? null;
        }
        if (lower === 'dayname') {
          if (args.length !== 1) throw new Error('DAYNAME() recibe exactamente 1 argumento.');
          const parts = parseMysqlDateParts(args[0]);
          if (!parts) return null;
          const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
          const dt = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
          return names[dt.getUTCDay()] ?? null;
        }
        if (lower === 'date_format') {
          if (args.length !== 2) throw new Error('DATE_FORMAT() recibe 2 argumentos: DATE_FORMAT(fecha, formato).');
          if (args[0] === null || args[1] === null) return null;
          const parts = parseMysqlDateParts(args[0]);
          if (!parts) return null;
          const timeMatch = String(args[0]).match(/(\d{2}):(\d{2}):(\d{2})/);
          const hh = timeMatch ? timeMatch[1] : '00';
          const mm = timeMatch ? timeMatch[2] : '00';
          const ss = timeMatch ? timeMatch[3] : '00';
          const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
          const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
          const dt = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
          return String(args[1])
            .replace(/%Y/g, String(parts.year).padStart(4, '0'))
            .replace(/%m/g, String(parts.month).padStart(2, '0'))
            .replace(/%d/g, String(parts.day).padStart(2, '0'))
            .replace(/%H/g, hh)
            .replace(/%i/g, mm)
            .replace(/%s/g, ss)
            .replace(/%M/g, monthNames[parts.month - 1] ?? '')
            .replace(/%W/g, dayNames[dt.getUTCDay()] ?? '');
        }
        if (lower === 'year') {
          if (args.length !== 1) throw new Error('YEAR() recibe exactamente 1 argumento.');
          const parts = parseMysqlDateParts(args[0]);
          return parts ? parts.year : null;
        }
        if (lower === 'month') {
          if (args.length !== 1) throw new Error('MONTH() recibe exactamente 1 argumento.');
          const parts = parseMysqlDateParts(args[0]);
          return parts ? parts.month : null;
        }
        if (lower === 'day' || lower === 'dayofmonth') {
          if (args.length !== 1) throw new Error(`${tok.value.toUpperCase()}() recibe exactamente 1 argumento.`);
          const parts = parseMysqlDateParts(args[0]);
          return parts ? parts.day : null;
        }

        if (lower === 'pi') {
          return Math.PI;
        }
        if (lower === 'user' || lower === 'current_user') {
          return 'root@localhost';
        }
        if (lower === 'md5') {
          if (args.length !== 1) throw new Error('MD5() recibe exactamente 1 argumento.');
          if (args[0] === null || args[0] === undefined) return null;
          const str = String(args[0]);
          let h = 2166136261;
          for (let k = 0; k < str.length; k += 1) {
            h ^= str.charCodeAt(k);
            h = Math.imul(h, 16777619);
          }
          const part = (h >>> 0).toString(16).padStart(8, '0');
          return (part + part.split('').reverse().join('') + part + part.slice(0, 8)).slice(0, 32);
        }

        // Stored user-defined function invocation
        if (activeDmlSession && activeDmlSession.functions[lower]) {
          const fnRes = evaluateStoredFunction(
            lower,
            args,
            activeDmlSession,
            {
              executeSelect: (sql) => executeQueryCore(sql, null, true),
              evaluateExpr: (e, r, t) => evaluateExpression(e, r, t),
              evaluateWhere: (w, r, t) => evaluateWhereCondition(w, r, t, []),
              compareOrderValues,
              splitTopLevelCommas,
              findTopLevelKeyword,
              matchesSqlLike: (v, p) => matchesSqlLike(v, p),
            },
            (nestedStmt) =>
              executeDmlStatement(nestedStmt, activeDmlSession!, {
                executeSelect: (sql) => executeQueryCore(sql, null, true),
                evaluateExpr: (e, r, t) => evaluateExpression(e, r, t),
                evaluateWhere: (w, r, t) => evaluateWhereCondition(w, r, t, []),
                compareOrderValues,
                splitTopLevelCommas,
                findTopLevelKeyword,
                matchesSqlLike: (v, p) => matchesSqlLike(v, p),
              })
          );
          if (fnRes.found) {
            return fnRes.value;
          }
        }

        throw new Error(
          `La función "${tok.value.toUpperCase()}()" no está disponible en este simulador.`
        );
      }

      if (lower === 'current_date') return formatNowMysql().slice(0, 10);
      if (lower === 'current_timestamp') return formatNowMysql();

      if (lower === 'null') return null;
      if (lower === 'true') return true;
      if (lower === 'false') return false;

      // CASE [expr] WHEN ... THEN ... [ELSE ...] END
      if (lower === 'case') {
        const isSearched = isKeywordAt('when');
        const subject = isSearched ? null : parseAddSub();
        let matched = false;
        let resultVal: SqlPrimitive = null;
        while (isKeywordAt('when')) {
          consume(); // 'WHEN'
          const whenVal = isSearched ? parseOr() : parseAddSub();
          if (!isKeywordAt('then')) {
            throw new Error('En CASE falta la palabra THEN después de la condición WHEN.');
          }
          consume(); // 'THEN'
          const thenVal = parseAddSub();
          if (!matched) {
            const condMet = isSearched
              ? Boolean(whenVal)
              : compareSqlValues(subject, '=', whenVal) === true;
            if (condMet) {
              matched = true;
              resultVal = thenVal;
            }
          }
        }
        if (isKeywordAt('else')) {
          consume(); // 'ELSE'
          const elseVal = parseAddSub();
          if (!matched) {
            resultVal = elseVal;
          }
        }
        if (!isKeywordAt('end')) {
          throw new Error('Falta cerrar el bloque CASE con END.');
        }
        consume(); // 'END'
        return resultVal;
      }

      if (options?.projectedAliasesRow && !options.inWhere) {
        const projKey = Object.keys(options.projectedAliasesRow).find(
          (k) => k.toLowerCase() === lower
        );
        if (projKey !== undefined) {
          return options.projectedAliasesRow[projKey];
        }
      }

      if (options?.aggContext && options.aggContext.groupingMask.size > 0) {
        if (matchesGroupingMask(normalizeGroupExpr(tok.value), options.aggContext.groupingMask)) {
          return null;
        }
      }

      if (tok.value.startsWith('@')) {
        const key = tok.value.slice(1).toLowerCase();
        return activeDmlSession?.sessionVars[key] ?? null;
      }

      return resolveColumnValue(row, tok.value, tableName, null, options);
    }

    throw new Error(`Sintaxis inesperada cerca de "${tok.type}".`);
  }

  const value = options?.expectBoolean ? parseOr() : parseAddSub();
  if (pos < tokens.length) {
    throw new Error(`Hay texto extra o mal escrito cerca de "${expr}".`);
  }
  return value;
}

function evaluateExpression(
  expr: string,
  row: SqlRow | null,
  tableName: string | null,
  aggContext?: AggContext,
  outerRow?: SqlRow | null
): SqlPrimitive {
  return evaluateWithTokens(expr, row, tableName, {
    expectBoolean: true,
    aggContext,
    outerRow,
  });
}

function evaluateWithAliases(
  expr: string,
  row: SqlRow,
  projectedRow: SqlRow,
  tableName: string,
  allowBoolean: boolean,
  aggContext?: AggContext,
  outerRow?: SqlRow | null
): SqlPrimitive {
  // Check if expr is an exact match for a projected column / alias
  const trimmed = expr.trim().replace(/^[`'"]+|[`'"]+$/g, '');
  const aliasKey = Object.keys(projectedRow).find(
    (k) => k.toLowerCase() === trimmed.toLowerCase()
  );
  if (aliasKey) {
    return projectedRow[aliasKey];
  }
  return evaluateWithTokens(expr, row, tableName, {
    expectBoolean: allowBoolean,
    aggContext,
    projectedAliasesRow: projectedRow,
    outerRow,
  });
}

function compareOrderValues(
  a: SqlPrimitive,
  b: SqlPrimitive,
  direction: 'ASC' | 'DESC'
): number {
  const aNull = a === null;
  const bNull = b === null;
  if (aNull && bNull) return 0;
  // MySQL treats NULL as lowest: ASC -> NULL first, DESC -> NULL last
  if (aNull) return direction === 'ASC' ? -1 : 1;
  if (bNull) return direction === 'ASC' ? 1 : -1;

  let cmp = 0;
  if (typeof a === 'boolean' && typeof b === 'boolean') {
    cmp = Number(a) - Number(b);
  } else if (typeof a === 'number' && typeof b === 'number') {
    cmp = a < b ? -1 : a > b ? 1 : 0;
  } else if (typeof a === 'boolean' && typeof b === 'number') {
    cmp = Number(a) - b;
  } else if (typeof a === 'number' && typeof b === 'boolean') {
    cmp = a - Number(b);
  } else {
    cmp = String(a).localeCompare(String(b), 'es', { sensitivity: 'base' });
  }

  return direction === 'ASC' ? cmp : -cmp;
}

interface OrderByItem {
  expr: string;
  direction: 'ASC' | 'DESC';
}

function parseOrderByItem(rawItem: string): OrderByItem {
  const trimmed = rawItem.trim();
  if (!trimmed) {
    throw new Error('Hay una coma vacía en la cláusula ORDER BY.');
  }
  const match = trimmed.match(/^(.*?)\s+(asc|desc)$/i);
  if (match && match[1].trim()) {
    return {
      expr: match[1].trim(),
      direction: match[2].toUpperCase() === 'DESC' ? 'DESC' : 'ASC',
    };
  }
  return { expr: trimmed, direction: 'ASC' };
}

function evaluateWhereCondition(
  whereExpr: string,
  row: SqlRow,
  tableName: string,
  selectAliases: string[],
  outerRow?: SqlRow | null
): boolean {
  const result = evaluateWithTokens(whereExpr, row, tableName, {
    inWhere: true,
    selectAliases,
    expectBoolean: true,
    outerRow,
  });
  return Boolean(result);
}

function getColumnDisplayName(expr: string, alias: string | null): string {
  if (alias) return alias;
  const normalized = expr.replace(/\s+/g, ' ').trim();
  const qualifiedColMatch = normalized.match(
    /^[`"]?[a-zA-Z_][a-zA-Z0-9_]*[`"]?\.[`"]?([a-zA-Z_][a-zA-Z0-9_]*)[`"]?$/
  );
  if (qualifiedColMatch) {
    return qualifiedColMatch[1];
  }
  return normalized;
}

function findTableName(rawTable: string): string | null {
  const clean = rawTable.trim().replace(/^[`'"]+|[`'"]+$/g, '').replace(/`/g, '').toLowerCase();
  if (clean === 'information_schema.views') {
    return 'information_schema.views';
  }
  if (clean === 'information_schema.routines') {
    return 'information_schema.routines';
  }
  if (clean === 'information_schema.parameters') {
    return 'information_schema.parameters';
  }
  if (clean === 'information_schema.triggers') {
    return 'information_schema.triggers';
  }
  const normalized = clean.startsWith('tienda_mysql.')
    ? clean.replace('tienda_mysql.', '')
    : clean;
  return getAvailableTableNames().find((t) => t === normalized) ?? null;
}

function parseTableRef(rawRef: string): TableSourceRef | null {
  const parts = rawRef
    .trim()
    .split(/\s+/)
    .filter((p) => p.toLowerCase() !== 'as');
  if (parts.length === 0) return null;
  const table = findTableName(parts[0]);
  if (!table) return null;
  const defaultAlias = table.includes('.') ? table.slice(table.lastIndexOf('.') + 1) : table;
  const alias = parts[1] ? parts[1].replace(/[`'"]/g, '') : defaultAlias;
  return { table, alias };
}

function matchesSqlLike(
  value: string,
  pattern: string,
  escapeChar = '\\'
): boolean {
  let regexStr = '^';
  for (let i = 0; i < pattern.length; i += 1) {
    const ch = pattern[i];
    if (ch === escapeChar && i + 1 < pattern.length) {
      const escaped = pattern[i + 1];
      if (/[.*+?^${}()|[\]\\]/.test(escaped)) {
        regexStr += `\\${escaped}`;
      } else {
        regexStr += escaped;
      }
      i += 1;
    } else if (ch === '%') {
      regexStr += '[\\s\\S]*';
    } else if (ch === '_') {
      regexStr += '[\\s\\S]';
    } else if (/[.*+?^${}()|[\]\\]/.test(ch)) {
      regexStr += `\\${ch}`;
    } else {
      regexStr += ch;
    }
  }
  regexStr += '$';
  return new RegExp(regexStr, 'i').test(value);
}

function buildSqlValueKey(value: SqlPrimitive): string {
  if (value === null || value === undefined) return 'N';
  if (typeof value === 'boolean') return `B:${value ? '1' : '0'}`;
  if (typeof value === 'number') return `D:${value}`;
  return `S:${String(value).toLowerCase()}`;
}

function containsAggregateCall(expr: string): boolean {
  try {
    const tokens = tokenizeExpression(expr);
    let i = 0;
    while (i < tokens.length) {
      const tok = tokens[i];
      // Skip parenthesized subqueries (SELECT ...) — aggregates inside them belong to the subquery
      if (tok.type === 'lparen') {
        const nextTok = tokens[i + 1];
        if (nextTok?.type === 'ident' && nextTok.value.toLowerCase() === 'select') {
          let depth = 1;
          i += 1;
          while (i < tokens.length && depth > 0) {
            if (tokens[i].type === 'lparen') depth += 1;
            else if (tokens[i].type === 'rparen') depth -= 1;
            i += 1;
          }
          continue;
        }
      }
      const next = i + 1 < tokens.length ? tokens[i + 1] : undefined;
      if (
        tok.type === 'ident' &&
        next?.type === 'lparen' &&
        (AGGREGATE_FUNCTION_NAMES.has(tok.value.toLowerCase()) ||
          tok.value.toLowerCase() === 'grouping')
      ) {
        return true;
      }
      i += 1;
    }
    return false;
  } catch {
    return false;
  }
}

const EXPRESSION_KEYWORDS = new Set([
  'and',
  'or',
  'not',
  'is',
  'in',
  'like',
  'between',
  'escape',
  'null',
  'true',
  'false',
  'as',
  'distinct',
  'all',
  'char',
  'varchar',
  'signed',
  'unsigned',
  'decimal',
  'int',
  'float',
  'double',
  'case',
  'when',
  'then',
  'else',
  'end',
]);

/**
 * Returns non-aggregated column references (and normalized function-call wrappers
 * matching GROUP BY expressions) so we can validate ONLY_FULL_GROUP_BY cleanly.
 */
function findUngroupedColumnRef(
  expr: string,
  allowedNormGroupExprs: Set<string>,
  allowedBareGroupCols: Set<string>
): string | null {
  const { tokens, spans } = tokenizeExpressionWithSpans(expr);

  function scanRange(startIdx: number, endIdx: number): string | null {
    let i = startIdx;
    while (i < endIdx) {
      const tok = tokens[i];
      // Skip parenthesized subqueries (SELECT ...)
      if (tok.type === 'lparen') {
        const nextTok = i + 1 < endIdx ? tokens[i + 1] : undefined;
        if (nextTok?.type === 'ident' && nextTok.value.toLowerCase() === 'select') {
          let depth = 1;
          i += 1;
          while (i < endIdx && depth > 0) {
            if (tokens[i].type === 'lparen') depth += 1;
            else if (tokens[i].type === 'rparen') depth -= 1;
            i += 1;
          }
          continue;
        }
      }
      if (tok.type !== 'ident') {
        i += 1;
        continue;
      }
      const lower = tok.value.toLowerCase();
      const next = i + 1 < endIdx ? tokens[i + 1] : undefined;

      // Function call
      if (next?.type === 'lparen') {
        let depth = 1;
        let closeIdx = i + 2;
        while (closeIdx < endIdx && depth > 0) {
          if (tokens[closeIdx].type === 'lparen') depth += 1;
          else if (tokens[closeIdx].type === 'rparen') {
            depth -= 1;
            if (depth === 0) break;
          }
          closeIdx += 1;
        }
        // Skip everything inside aggregate functions or GROUPING()
        if (AGGREGATE_FUNCTION_NAMES.has(lower) || lower === 'grouping') {
          i = closeIdx + 1;
          continue;
        }
        // If this whole function call (e.g., YEAR(fecha_pedido)) is in GROUP BY, accept it!
        if (closeIdx < endIdx) {
          const fullCallNorm = normalizeGroupExpr(
            expr.slice(spans[i].start, spans[closeIdx].end)
          );
          if (allowedNormGroupExprs.has(fullCallNorm)) {
            i = closeIdx + 1;
            continue;
          }
        }
        // For CAST(expr AS type), only scan the expr before AS
        if (lower === 'cast') {
          let innerEnd = closeIdx;
          for (let k = i + 2; k < closeIdx; k += 1) {
            const innerTok = tokens[k];
            if (innerTok.type === 'ident' && innerTok.value.toLowerCase() === 'as') {
              innerEnd = k;
              break;
            }
          }
          const castIssue = scanRange(i + 2, innerEnd);
          if (castIssue) return castIssue;
          i = closeIdx + 1;
          continue;
        }
        const innerIssue = scanRange(i + 2, closeIdx);
        if (innerIssue) return innerIssue;
        i = closeIdx + 1;
        continue;
      }

      if (EXPRESSION_KEYWORDS.has(lower)) {
        i += 1;
        continue;
      }

      // Qualified column reference: alias.col
      const colTok = i + 2 < endIdx ? tokens[i + 2] : undefined;
      if (next?.type === 'dot' && colTok?.type === 'ident') {
        const colIdent = colTok.value;
        const qualRef = `${tok.value}.${colIdent}`;
        const normQual = normalizeGroupExpr(qualRef);
        const bareCol = colIdent.toLowerCase();
        if (!allowedNormGroupExprs.has(normQual) && !allowedBareGroupCols.has(bareCol)) {
          return qualRef;
        }
        i += 3;
        continue;
      }

      // Unqualified column reference
      if (!allowedNormGroupExprs.has(lower) && !allowedBareGroupCols.has(lower)) {
        return tok.value;
      }
      i += 1;
    }
    return null;
  }

  return scanRange(0, tokens.length);
}

function buildSimulatedTimeMs(): number {
  return Number((0.4 + Math.random() * 1.9).toFixed(2));
}

function findMatchingCloseParen(input: string, openIdx: number): number {
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  for (let i = openIdx; i < input.length; i += 1) {
    const ch = input[i];
    if (!inSingle && !inDouble) {
      if (ch === "'") inSingle = true;
      else if (ch === '"') inDouble = true;
      else if (ch === '(') depth += 1;
      else if (ch === ')') {
        depth -= 1;
        if (depth === 0) return i;
      }
    } else if (inSingle && ch === "'") {
      if (input[i + 1] === "'") i += 1;
      else inSingle = false;
    } else if (inDouble && ch === '"') {
      if (input[i + 1] === '"') i += 1;
      else inDouble = false;
    }
  }
  return -1;
}

export function executeSqlQuery(
  rawSql: string,
  dmlSession?: DmlSession
): SqlExecutionResult {
  const prevSession = activeDmlSession;
  activeDmlSession = dmlSession ?? null;
  try {
    if (dmlSession) {
      const cleaned = stripSqlComments(rawSql).trim();
      const executionMs = buildSimulatedTimeMs();
      if (!cleaned) {
        return {
          ok: false,
          error: 'Escribí una consulta SQL antes de presionar Ejecutar.',
          hint: 'Por ejemplo: SELECT * FROM productos;',
          executionMs,
        };
      }
      const stmts = splitStatements(cleaned);
      if (stmts.length === 0) {
        return {
          ok: false,
          error: 'No encontramos ninguna instrucción SQL para ejecutar.',
          executionMs,
        };
      }
      let lastResult: SqlExecutionResult | null = null;
      let lastInfoMessage: string | undefined;
      for (const stmt of stmts) {
        const res = executeQueryCore(stmt, null, true);
        if (!res.ok) {
          return res;
        }
        if (res.kind === 'info' && res.message) {
          lastInfoMessage = res.message;
        }
        lastResult = res;
      }
      if (!lastResult) {
        return {
          ok: false,
          error: 'No se ejecutó ninguna instrucción.',
          executionMs,
        };
      }
      if (lastResult.kind === 'rows' && lastInfoMessage && !lastResult.message) {
        return { ...lastResult, message: lastInfoMessage };
      }
      return lastResult;
    }
    return executeQueryCore(rawSql, null);
  } finally {
    activeDmlSession = prevSession;
  }
}

function executeQueryCore(
  rawSql: string,
  outerRow: SqlRow | null,
  alreadySplit = false
): SqlExecutionResult {
  const cleaned = alreadySplit ? rawSql.trim() : stripSqlComments(rawSql).trim();
  const executionMs = buildSimulatedTimeMs();

  if (!cleaned) {
    return {
      ok: false,
      error: 'Escribí una consulta SQL antes de presionar Ejecutar.',
      hint: 'Por ejemplo: SELECT * FROM productos;',
      executionMs,
    };
  }

  const statements = alreadySplit ? [cleaned] : splitStatements(cleaned);
  if (statements.length === 0) {
    return {
      ok: false,
      error: 'No encontramos ninguna instrucción SQL para ejecutar.',
      hint: 'Quitá comentarios vacíos y escribí una consulta como SELECT nombre, precio FROM productos;',
      executionMs,
    };
  }

  let selectedDbNotice: string | undefined;
  let statementToRun = statements[statements.length - 1];

  // Handle USE tienda_mysql; alone or combined before a SELECT
  const useOnlyAll = statements.every((stmt) => /^use\s+/i.test(stmt));
  if (useOnlyAll) {
    const useMatch = statementToRun.match(/^use\s+([`'"a-zA-Z0-9_]+)$/i);
    if (!useMatch) {
      return {
        ok: false,
        error: 'Sintaxis de USE inválida.',
        hint: 'Escribí exactamente: USE tienda_mysql;',
        executionMs,
      };
    }
    const dbName = useMatch[1].replace(/[`'"]/g, '').toLowerCase();
    if (dbName !== 'tienda_mysql') {
      return {
        ok: false,
        error: `La base de datos "${dbName}" no existe en este simulador.`,
        hint: 'Usá la base del curso: USE tienda_mysql;',
        executionMs,
      };
    }
    return {
      ok: true,
      kind: 'info',
      message: 'Base de datos tienda_mysql seleccionada',
      columns: [],
      rows: [],
      executionMs,
      normalizedQuery: 'USE tienda_mysql;',
    };
  }

  if (statements.length > 1) {
    const first = statements[0];
    const useMatch = first.match(/^use\s+([`'"a-zA-Z0-9_]+)$/i);
    if (useMatch) {
      const dbName = useMatch[1].replace(/[`'"]/g, '').toLowerCase();
      if (dbName !== 'tienda_mysql') {
        return {
          ok: false,
          error: `La base de datos "${dbName}" no existe en este simulador.`,
          hint: 'Usá: USE tienda_mysql;',
          executionMs,
        };
      }
      selectedDbNotice = 'Base de datos tienda_mysql seleccionada';
      statementToRun = statements[1];
    }
  }

  // Handle top-level UNION / UNION ALL queries (including parenthesized branches)
  if (findTopLevelKeyword(statementToRun, 'UNION') !== -1) {
    const unionParts: Array<{ sql: string; unionAllAfter: boolean }> = [];
    let remaining = statementToRun;

    while (true) {
      const unionRelIdx = findTopLevelKeyword(remaining, 'UNION');
      if (unionRelIdx === -1) {
        unionParts.push({ sql: remaining.trim(), unionAllAfter: false });
        break;
      }
      const leftSql = remaining.slice(0, unionRelIdx).trim();
      const afterUnion = remaining.slice(unionRelIdx + 5).trim();
      const allMatch = afterUnion.match(/^all\b/i);
      const distinctMatch = afterUnion.match(/^distinct\b/i);
      const isUnionAll = Boolean(allMatch);
      const consumedLen = allMatch ? allMatch[0].length : distinctMatch ? distinctMatch[0].length : 0;
      unionParts.push({ sql: leftSql, unionAllAfter: isUnionAll });
      remaining = afterUnion.slice(consumedLen).trim();
    }

    if (unionParts.length < 2 || unionParts.some((p) => !p.sql)) {
      return {
        ok: false,
        error: 'Sintaxis de UNION incompleta. Cada lado de UNION debe ser un SELECT válido.',
        hint: "Ejemplo: SELECT nombre, email, 'cliente' AS tipo FROM clientes UNION SELECT nombre, email, 'empleado' FROM empleados;",
        executionMs,
      };
    }

    const unwrapOuterParens = (sql: string): { inner: string; wasWrapped: boolean } => {
      const trimmed = sql.trim();
      if (!trimmed.startsWith('(') || !trimmed.endsWith(')')) {
        return { inner: trimmed, wasWrapped: false };
      }
      let depth = 0;
      let inSingle = false;
      let inDouble = false;
      for (let i = 0; i < trimmed.length; i += 1) {
        const ch = trimmed[i];
        if (!inSingle && !inDouble) {
          if (ch === "'") inSingle = true;
          else if (ch === '"') inDouble = true;
          else if (ch === '(') depth += 1;
          else if (ch === ')') {
            depth -= 1;
            if (depth === 0 && i < trimmed.length - 1) {
              return { inner: trimmed, wasWrapped: false };
            }
          }
        } else if (inSingle && ch === "'") {
          if (trimmed[i + 1] === "'") i += 1;
          else inSingle = false;
        } else if (inDouble && ch === '"') {
          if (trimmed[i + 1] === '"') i += 1;
          else inDouble = false;
        }
      }
      if (depth === 0) {
        return { inner: trimmed.slice(1, -1).trim(), wasWrapped: true };
      }
      return { inner: trimmed, wasWrapped: false };
    };

    // Extract combined ORDER BY and LIMIT from the tail of the last branch (if not wrapped in parens)
    const lastIdx = unionParts.length - 1;
    let combinedOrderRaw: string | null = null;
    let combinedLimitSpec: { count: number; offset: number } | null = null;
    const lastUnwrappedCheck = unwrapOuterParens(unionParts[lastIdx].sql);
    if (!lastUnwrappedCheck.wasWrapped) {
      let lastSql = unionParts[lastIdx].sql;
      const limitIdx = findTopLevelKeyword(lastSql, 'LIMIT');
      if (limitIdx !== -1) {
        const rawLimit = lastSql.slice(limitIdx + 5).trim();
        lastSql = lastSql.slice(0, limitIdx).trim();
        const offsetIdx = findTopLevelKeyword(rawLimit, 'OFFSET');
        if (offsetIdx !== -1) {
          const countStr = rawLimit.slice(0, offsetIdx).trim();
          const offsetStr = rawLimit.slice(offsetIdx + 6).trim();
          if (!/^\d+$/.test(countStr) || !/^\d+$/.test(offsetStr)) {
            return {
              ok: false,
              error: 'LIMIT y OFFSET deben ser números enteros positivos o 0.',
              executionMs,
            };
          }
          combinedLimitSpec = { count: Number(countStr), offset: Number(offsetStr) };
        } else if (rawLimit.includes(',')) {
          const parts = rawLimit.split(',').map((p) => p.trim());
          if (parts.length !== 2 || !/^\d+$/.test(parts[0]) || !/^\d+$/.test(parts[1])) {
            return {
              ok: false,
              error: 'Sintaxis inválida en LIMIT desplazamiento, cantidad.',
              executionMs,
            };
          }
          combinedLimitSpec = { offset: Number(parts[0]), count: Number(parts[1]) };
        } else {
          if (!/^\d+$/.test(rawLimit)) {
            return {
              ok: false,
              error: 'LIMIT debe ser un número entero positivo o 0.',
              executionMs,
            };
          }
          combinedLimitSpec = { offset: 0, count: Number(rawLimit) };
        }
      }
      const orderIdx = findTopLevelKeyword(lastSql, 'ORDER');
      if (orderIdx !== -1) {
        const afterOrder = lastSql.slice(orderIdx + 5).trim();
        const byMatch = afterOrder.match(/^by\b/i);
        if (!byMatch) {
          return {
            ok: false,
            error: 'Escribiste ORDER pero falta la palabra BY.',
            executionMs,
          };
        }
        combinedOrderRaw = afterOrder.slice(2).trim();
        lastSql = lastSql.slice(0, orderIdx).trim();
      }
      unionParts[lastIdx].sql = lastSql;
    }

    // Run each branch
    let targetColumns: string[] = [];
    let combinedRows: SqlRow[] = [];
    let anyDistinctUnion = false;

    for (let i = 0; i < unionParts.length; i += 1) {
      const { inner } = unwrapOuterParens(unionParts[i].sql);
      const branchRes = executeQueryCore(inner, outerRow);
      if (!branchRes.ok) {
        return {
          ...branchRes,
          executionMs,
        };
      }
      if (i === 0) {
        targetColumns = branchRes.columns;
      } else if (branchRes.columns.length !== targetColumns.length) {
        return {
          ok: false,
          error: `ERROR 1222 (21000): The used SELECT statements have a different number of columns (${targetColumns.length} vs ${branchRes.columns.length}).`,
          hint: 'Asegurate de que todos los SELECT del UNION devuelvan exactamente la misma cantidad de columnas.',
          executionMs,
        };
      }

      // Remap branch rows to the column names of the first SELECT
      const remappedRows = branchRes.rows.map((r) => {
        const out: SqlRow = {};
        targetColumns.forEach((colName, cIdx) => {
          out[colName] = r[branchRes.columns[cIdx]];
        });
        return out;
      });

      if (i > 0 && !unionParts[i - 1].unionAllAfter) {
        anyDistinctUnion = true;
      }
      combinedRows = combinedRows.concat(remappedRows);
    }

    if (anyDistinctUnion) {
      const seen = new Set<string>();
      combinedRows = combinedRows.filter((r) => {
        const key = targetColumns.map((col) => buildSqlValueKey(r[col])).join('\u0001');
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }

    if (combinedOrderRaw) {
      try {
        const orderItems = splitTopLevelCommas(combinedOrderRaw).map(parseOrderByItem);
        combinedRows.sort((a, b) => {
          for (const item of orderItems) {
            let colName: string | undefined;
            if (/^\d+$/.test(item.expr)) {
              const pos = Number(item.expr);
              colName = targetColumns[pos - 1];
            } else {
              const clean = item.expr.trim().replace(/^[`'"]+|[`'"]+$/g, '').toLowerCase();
              colName = targetColumns.find((c) => c.toLowerCase() === clean);
            }
            if (!colName) {
              throw new Error(
                `La columna "${item.expr}" en ORDER BY no existe en el resultado del UNION (columnas disponibles: ${targetColumns.join(', ')}).`
              );
            }
            const cmp = compareOrderValues(a[colName], b[colName], item.direction);
            if (cmp !== 0) return cmp;
          }
          return 0;
        });
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Error en ORDER BY del UNION.',
          executionMs,
        };
      }
    }

    if (combinedLimitSpec) {
      combinedRows = combinedRows.slice(
        combinedLimitSpec.offset,
        combinedLimitSpec.offset + combinedLimitSpec.count
      );
    }

    return {
      ok: true,
      kind: 'rows',
      message: selectedDbNotice,
      columns: targetColumns,
      rows: combinedRows,
      executionMs,
      normalizedQuery: statementToRun.replace(/\s+/g, ' ').trim(),
    };
  }

  // Execute DML / DDL / SET / SHOW WARNINGS / SHOW VARIABLES when a DML sandbox session is active
  if (activeDmlSession) {
    const dmlOutcome = executeDmlStatement(statementToRun, activeDmlSession, {
      executeSelect: (sql) => executeQueryCore(sql, null),
      evaluateExpr: (expr, row, tableName) =>
        evaluateExpression(expr, row, tableName),
      evaluateWhere: (whereExpr, row, tableName) =>
        evaluateWhereCondition(whereExpr, row, tableName, []),
      compareOrderValues,
      splitTopLevelCommas,
      findTopLevelKeyword,
      matchesSqlLike: (v, p) => matchesSqlLike(v, p),
    });
    if (dmlOutcome.handled) {
      if (!dmlOutcome.ok) {
        return {
          ok: false,
          error: dmlOutcome.error,
          hint: dmlOutcome.hint,
          executionMs,
        };
      }
      return {
        ok: true,
        kind: dmlOutcome.kind,
        message: dmlOutcome.message,
        columns: dmlOutcome.columns,
        rows: dmlOutcome.rows,
        executionMs,
        normalizedQuery: dmlOutcome.normalizedQuery,
      };
    }
  }

  // Friendly messages for write/DDL commands (read-only mode)
  const firstWord = statementToRun.split(/\s+/)[0]?.toLowerCase() ?? '';
  if (['insert', 'update', 'delete', 'drop', 'alter', 'truncate', 'create', 'replace', 'rename', 'call'].includes(firstWord)) {
    return {
      ok: false,
      error: `Este simulador es solo de lectura y no ejecuta ${firstWord.toUpperCase()}.`,
      hint: 'Recordá: SELECT y WHERE solo leen y filtran información sin modificar datos.',
      executionMs,
    };
  }

  if (firstWord !== 'select') {
    return {
      ok: false,
      error: `La consulta debe empezar con SELECT o USE (recibimos "${firstWord.toUpperCase()}").`,
      hint: 'Ejemplo válido: SELECT nombre, precio FROM productos WHERE precio > 500;',
      executionMs,
    };
  }

  let afterSelect = statementToRun.slice(6).trim();
  if (!afterSelect) {
    return {
      ok: false,
      error: 'Falta indicar qué querés mostrar después de SELECT.',
      hint: 'Ejemplo: SELECT nombre, precio FROM productos; o SELECT 2 + 3;',
      executionMs,
    };
  }

  // Extract optional DISTINCT modifier right after SELECT
  let isDistinct = false;
  const distinctModifierMatch = afterSelect.match(/^distinct\b/i);
  if (distinctModifierMatch) {
    isDistinct = true;
    afterSelect = afterSelect.slice(distinctModifierMatch[0].length).trim();
    if (!afterSelect) {
      return {
        ok: false,
        error: 'Escribiste SELECT DISTINCT pero falta indicar qué columnas mostrar.',
        hint: 'Ejemplo: SELECT DISTINCT ciudad FROM clientes;',
        executionMs,
      };
    }
  } else {
    const allModifierMatch = afterSelect.match(/^all\b/i);
    if (allModifierMatch) {
      afterSelect = afterSelect.slice(allModifierMatch[0].length).trim();
    }
  }

  const fromIndex = findTopLevelKeyword(afterSelect, 'FROM');
  let selectListRaw = afterSelect;
  let tableDisplayName: string | null = null;
  let sourceRows: SqlRow[] = [];
  let sourceColumns: string[] = [];
  let whereClauseRaw: string | null = null;
  let groupByExprs: string[] | null = null;
  let withRollup = false;
  let havingClauseRaw: string | null = null;
  let orderByClauseRaw: string | null = null;
  let limitSpec: { count: number; offset: number } | null = null;

  if (fromIndex !== -1) {
    selectListRaw = afterSelect.slice(0, fromIndex).trim();
    let afterFrom = afterSelect.slice(fromIndex + 4).trim();
    if (!afterFrom) {
      return {
        ok: false,
        error: 'Escribiste FROM pero falta el nombre de la tabla.',
        hint: `Tablas disponibles: ${getAvailableTableNames().join(', ')}.`,
        executionMs,
      };
    }

    // Extract optional LIMIT [offset,] count | LIMIT count OFFSET offset (must run before ORDER BY)
    const limitIdx = findTopLevelKeyword(afterFrom, 'LIMIT');
    if (limitIdx !== -1) {
      const rawLimit = afterFrom.slice(limitIdx + 5).trim();
      afterFrom = afterFrom.slice(0, limitIdx).trim();

      if (!rawLimit) {
        return {
          ok: false,
          error: 'Escribiste LIMIT pero falta indicar la cantidad de filas.',
          hint: 'Por ejemplo: LIMIT 5; o LIMIT 10 OFFSET 0;',
          executionMs,
        };
      }

      const offsetKeywordIdx = findTopLevelKeyword(rawLimit, 'OFFSET');
      if (offsetKeywordIdx !== -1) {
        const countStr = rawLimit.slice(0, offsetKeywordIdx).trim();
        const offsetStr = rawLimit.slice(offsetKeywordIdx + 6).trim();
        if (!/^\d+$/.test(countStr) || !/^\d+$/.test(offsetStr)) {
          return {
            ok: false,
            error: 'LIMIT y OFFSET deben ser números enteros positivos o 0.',
            hint: 'Ejemplo válido: LIMIT 10 OFFSET 20;',
            executionMs,
          };
        }
        limitSpec = {
          count: Number(countStr),
          offset: Number(offsetStr),
        };
      } else if (rawLimit.includes(',')) {
        const parts = rawLimit.split(',').map((p) => p.trim());
        if (
          parts.length !== 2 ||
          !/^\d+$/.test(parts[0]) ||
          !/^\d+$/.test(parts[1])
        ) {
          return {
            ok: false,
            error: 'Sintaxis inválida en LIMIT desplazamiento, cantidad.',
            hint: 'Usá dos números enteros no negativos, por ejemplo: LIMIT 10, 10;',
            executionMs,
          };
        }
        limitSpec = {
          offset: Number(parts[0]),
          count: Number(parts[1]),
        };
      } else {
        if (!/^\d+$/.test(rawLimit)) {
          return {
            ok: false,
            error: 'LIMIT debe ser un número entero positivo o 0.',
            hint: 'Por ejemplo: LIMIT 3;',
            executionMs,
          };
        }
        limitSpec = {
          offset: 0,
          count: Number(rawLimit),
        };
      }
    }

    // Extract optional ORDER BY clause (must be checked before WHERE so ORDER BY is stripped from WHERE)
    const orderIdx = findTopLevelKeyword(afterFrom, 'ORDER');
    if (orderIdx !== -1) {
      const afterOrder = afterFrom.slice(orderIdx + 5).trim();
      const byMatch = afterOrder.match(/^by\b/i);
      if (!byMatch) {
        return {
          ok: false,
          error: 'Escribiste ORDER pero falta la palabra BY.',
          hint: 'Escribí: ORDER BY precio DESC;',
          executionMs,
        };
      }
      orderByClauseRaw = afterOrder.slice(2).trim();
      afterFrom = afterFrom.slice(0, orderIdx).trim();
      if (!orderByClauseRaw) {
        return {
          ok: false,
          error: 'Escribiste ORDER BY pero falta indicar por qué columna ordenar.',
          hint: 'Por ejemplo: ORDER BY precio DESC;',
          executionMs,
        };
      }
    }

    // Extract optional HAVING clause (must be checked before GROUP BY)
    const havingIdx = findTopLevelKeyword(afterFrom, 'HAVING');
    if (havingIdx !== -1) {
      havingClauseRaw = afterFrom.slice(havingIdx + 6).trim();
      afterFrom = afterFrom.slice(0, havingIdx).trim();
      if (!havingClauseRaw) {
        return {
          ok: false,
          error: 'Escribiste HAVING pero falta indicar la condición sobre los grupos.',
          hint: 'Por ejemplo: HAVING COUNT(*) > 2;',
          executionMs,
        };
      }
    }

    // Extract optional GROUP BY [WITH ROLLUP] clause (must be checked before WHERE)
    const groupIdx = findTopLevelKeyword(afterFrom, 'GROUP');
    if (groupIdx !== -1) {
      const afterGroup = afterFrom.slice(groupIdx + 5).trim();
      const byMatch = afterGroup.match(/^by\b/i);
      if (!byMatch) {
        return {
          ok: false,
          error: 'Escribiste GROUP pero falta la palabra BY.',
          hint: 'Escribí: GROUP BY categoria_id;',
          executionMs,
        };
      }
      let rawGroupBody = afterGroup.slice(2).trim();
      afterFrom = afterFrom.slice(0, groupIdx).trim();

      const rollupMatch = rawGroupBody.match(/\s+with\s+rollup$/i);
      if (rollupMatch) {
        withRollup = true;
        rawGroupBody = rawGroupBody.slice(0, rollupMatch.index).trim();
      }
      if (!rawGroupBody) {
        return {
          ok: false,
          error: 'Escribiste GROUP BY pero falta indicar por qué columna agrupar.',
          hint: 'Por ejemplo: GROUP BY categoria_id;',
          executionMs,
        };
      }
      groupByExprs = splitTopLevelCommas(rawGroupBody);
      if (groupByExprs.length === 0) {
        return {
          ok: false,
          error: 'Indicá al menos una columna después de GROUP BY.',
          hint: 'Por ejemplo: GROUP BY estado;',
          executionMs,
        };
      }
    }

    // Extract optional WHERE clause
    const whereIndex = findTopLevelKeyword(afterFrom, 'WHERE');
    if (whereIndex !== -1) {
      whereClauseRaw = afterFrom.slice(whereIndex + 5).trim();
      afterFrom = afterFrom.slice(0, whereIndex).trim();
      if (!whereClauseRaw) {
        return {
          ok: false,
          error: 'Escribiste WHERE pero falta indicar la condición de filtrado.',
          hint: 'Por ejemplo: WHERE precio > 500;',
          executionMs,
        };
      }
    }

    // Parse derived tables / subqueries in FROM: FROM (SELECT ...) AS alias
    let derivedHandled = false;
    if (/^\(/.test(afterFrom)) {
      const closeIdx = findMatchingCloseParen(afterFrom, 0);
      if (closeIdx === -1) {
        return {
          ok: false,
          error: 'Falta cerrar el paréntesis ")" de la subconsulta en FROM.',
          executionMs,
        };
      }
      const innerSql = afterFrom.slice(1, closeIdx).trim();
      const afterSub = afterFrom.slice(closeIdx + 1).trim();
      const aliasMatch = afterSub.match(/^(?:as\s+)?([a-zA-Z_][a-zA-Z0-9_]*)\b/i);
      if (!aliasMatch) {
        return {
          ok: false,
          error: 'ERROR 1248 (42000): Every derived table must have its own alias. Toda subconsulta en FROM requiere un alias (ej: FROM (...) AS resumen).',
          hint: 'Agregá AS resumen (o un alias corto) inmediatamente después del paréntesis de cierre.',
          executionMs,
        };
      }
      const derivedAlias = aliasMatch[1];
      const restAfterAlias = afterSub.slice(aliasMatch[0].length).trim();
      if (restAfterAlias) {
        return {
          ok: false,
          error: `Sintaxis inesperada después del alias "${derivedAlias}" de la tabla derivada: "${restAfterAlias}".`,
          hint: 'Asegurate de escribir WHERE, GROUP BY o ORDER BY después del alias de la subconsulta.',
          executionMs,
        };
      }
      const derivedRes = executeQueryCore(innerSql, outerRow);
      if (!derivedRes.ok) {
        return { ...derivedRes, executionMs };
      }
      if (derivedRes.kind !== 'rows') {
        return {
          ok: false,
          error: 'La tabla derivada en FROM debe ser una consulta SELECT válida.',
          executionMs,
        };
      }
      tableDisplayName = derivedAlias;
      sourceColumns = [...derivedRes.columns];
      sourceRows = derivedRes.rows.map((r) => {
        const prefixed: SqlRow = {};
        for (const col of derivedRes.columns) {
          prefixed[`${derivedAlias}.${col}`] = r[col];
        }
        return prefixed;
      });
      derivedHandled = true;
    }

    // Parse single table, implicit comma JOIN (FROM a, b), or chained JOINs (INNER / LEFT / RIGHT [OUTER] JOIN)
    const firstJoinIdx = derivedHandled ? -1 : findTopLevelKeyword(afterFrom, 'JOIN');
    const hasJoin = firstJoinIdx !== -1;

    if (derivedHandled) {
      // sourceRows, sourceColumns, tableDisplayName already populated above
    } else if (hasJoin) {
      type JoinKind = 'INNER' | 'LEFT' | 'RIGHT' | 'CROSS';
      interface JoinStep {
        kind: JoinKind;
        rightRaw: string;
        onCondition: string;
      }

      // Split afterFrom on each top-level JOIN modifier ([INNER | LEFT [OUTER] | RIGHT [OUTER] | CROSS] JOIN)
      const findNextJoinHeader = (
        input: string,
        fromOffset: number
      ): { start: number; afterJoin: number; kind: JoinKind } | null => {
        const sub = input.slice(fromOffset);
        const relJoin = findTopLevelKeyword(sub, 'JOIN');
        if (relJoin === -1) return null;
        const absJoin = fromOffset + relJoin;
        const prefix = input.slice(fromOffset, absJoin);
        const modMatch = prefix.match(/\b(left(?:\s+outer)?|right(?:\s+outer)?|inner|cross)\s*$/i);
        let kind: JoinKind = 'INNER';
        let start = absJoin;
        if (modMatch && modMatch.index !== undefined) {
          const mod = modMatch[1].toLowerCase();
          if (mod.startsWith('left')) kind = 'LEFT';
          else if (mod.startsWith('right')) kind = 'RIGHT';
          else if (mod.startsWith('cross')) kind = 'CROSS';
          else kind = 'INNER';
          start = fromOffset + modMatch.index;
        }
        return { start, afterJoin: absJoin + 4, kind };
      };

      const firstHeader = findNextJoinHeader(afterFrom, 0);
      if (!firstHeader) {
        return {
          ok: false,
          error: 'No pudimos interpretar la cláusula JOIN.',
          executionMs,
        };
      }

      const baseTableRaw = afterFrom.slice(0, firstHeader.start).trim();
      const baseRef = parseTableRef(baseTableRaw);
      if (!baseRef) {
        return {
          ok: false,
          error: `La tabla "${baseTableRaw}" no existe en tienda_mysql. Tablas disponibles: ${getAvailableTableNames().join(', ')}.`,
          hint: 'Ejemplo: FROM pedidos p INNER JOIN clientes c ON p.cliente_id = c.id',
          executionMs,
        };
      }

      const steps: JoinStep[] = [];
      let cursorHeader: { start: number; afterJoin: number; kind: JoinKind } | null = firstHeader;
      while (cursorHeader) {
        const nextHeader = findNextJoinHeader(afterFrom, cursorHeader.afterJoin);
        const segment = nextHeader
          ? afterFrom.slice(cursorHeader.afterJoin, nextHeader.start).trim()
          : afterFrom.slice(cursorHeader.afterJoin).trim();
        const onIdx = findTopLevelKeyword(segment, 'ON');
        if (onIdx === -1 && cursorHeader.kind !== 'CROSS') {
          return {
            ok: false,
            error: 'Falta la condición ON en tu JOIN.',
            hint: 'Ejemplo: FROM pedidos p INNER JOIN clientes c ON p.cliente_id = c.id',
            executionMs,
          };
        }
        steps.push({
          kind: cursorHeader.kind,
          rightRaw: onIdx === -1 ? segment : segment.slice(0, onIdx).trim(),
          onCondition: onIdx === -1 ? '1 = 1' : segment.slice(onIdx + 2).trim(),
        });
        cursorHeader = nextHeader;
      }

      const baseResolved = resolveTableOrViewRows(baseRef.table);
      if (!baseResolved.ok) {
        return {
          ok: false,
          error: baseResolved.error,
          hint: baseResolved.hint,
          executionMs,
        };
      }
      const baseRawRows = baseResolved.rows;
      let accumulatedKeys: string[] =
        baseRawRows.length > 0
          ? Object.keys(baseRawRows[0]).map((k) => `${baseRef.alias}.${k}`)
          : [];
      let combinedRows: SqlRow[] = baseRawRows.map((r) => {
        const prefixed: SqlRow = {};
        for (const key of Object.keys(r)) {
          prefixed[`${baseRef.alias}.${key}`] = r[key];
        }
        return prefixed;
      });
      let joinLabel: string = baseRef.table;

      try {
        for (const step of steps) {
          const rightRef = parseTableRef(step.rightRaw);
          if (!rightRef) {
            return {
              ok: false,
              error: `La tabla "${step.rightRaw}" no existe en tienda_mysql. Tablas disponibles: ${getAvailableTableNames().join(', ')}.`,
              hint: 'Ejemplo: INNER JOIN clientes cl ON p.cliente_id = cl.id',
              executionMs,
            };
          }
          const rightResolved = resolveTableOrViewRows(rightRef.table);
          if (!rightResolved.ok) {
            return {
              ok: false,
              error: rightResolved.error,
              hint: rightResolved.hint,
              executionMs,
            };
          }
          const rightRows = rightResolved.rows;
          const rightKeys =
            rightRows.length > 0
              ? Object.keys(rightRows[0]).map((k) => `${rightRef.alias}.${k}`)
              : [];
          const nextLabel = `${joinLabel} ${step.kind} JOIN ${rightRef.table}`;
          const nextCombined: SqlRow[] = [];

          if (step.kind === 'RIGHT') {
            for (const rRow of rightRows) {
              let matchedAny = false;
              for (const lRow of combinedRows) {
                const joined: SqlRow = { ...lRow };
                for (const key of Object.keys(rRow)) {
                  joined[`${rightRef.alias}.${key}`] = rRow[key];
                }
                if (evaluateWhereCondition(step.onCondition, joined, nextLabel, [])) {
                  matchedAny = true;
                  nextCombined.push(joined);
                }
              }
              if (!matchedAny) {
                const joined: SqlRow = {};
                for (const lk of accumulatedKeys) {
                  joined[lk] = null;
                }
                for (const key of Object.keys(rRow)) {
                  joined[`${rightRef.alias}.${key}`] = rRow[key];
                }
                nextCombined.push(joined);
              }
            }
          } else {
            for (const lRow of combinedRows) {
              let matchedAny = false;
              for (const rRow of rightRows) {
                const joined: SqlRow = { ...lRow };
                for (const key of Object.keys(rRow)) {
                  joined[`${rightRef.alias}.${key}`] = rRow[key];
                }
                if (evaluateWhereCondition(step.onCondition, joined, nextLabel, [])) {
                  matchedAny = true;
                  nextCombined.push(joined);
                }
              }
              if (step.kind === 'LEFT' && !matchedAny) {
                const joined: SqlRow = { ...lRow };
                for (const rk of rightKeys) {
                  joined[rk] = null;
                }
                nextCombined.push(joined);
              }
            }
          }

          accumulatedKeys = [...accumulatedKeys, ...rightKeys];
          combinedRows = nextCombined;
          joinLabel = nextLabel;
        }
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Error en la condición ON del JOIN.',
          hint: 'Ejemplo: FROM pedidos p INNER JOIN clientes c ON p.cliente_id = c.id',
          executionMs,
        };
      }

      tableDisplayName = joinLabel;
      sourceRows = combinedRows;
      sourceColumns = accumulatedKeys.map((k) => k.slice(k.indexOf('.') + 1));
    } else if (splitTopLevelCommas(afterFrom).length > 1) {
      // Implicit comma JOIN: FROM productos p, categorias c WHERE p.categoria_id = c.id
      const tableRefs = splitTopLevelCommas(afterFrom).map((part) => parseTableRef(part));
      if (tableRefs.some((r) => !r)) {
        return {
          ok: false,
          error: `Revisá los nombres de tablas en FROM. Tablas disponibles: ${getAvailableTableNames().join(', ')}.`,
          executionMs,
        };
      }
      const validRefs = tableRefs as TableSourceRef[];
      let combinedRows: SqlRow[] = [{}];
      const accumulatedKeys: string[] = [];
      for (const ref of validRefs) {
        const resolved = resolveTableOrViewRows(ref.table);
        if (!resolved.ok) {
          return {
            ok: false,
            error: resolved.error,
            hint: resolved.hint,
            executionMs,
          };
        }
        const rawRows = resolved.rows;
        if (rawRows.length > 0) {
          for (const key of Object.keys(rawRows[0])) {
            accumulatedKeys.push(`${ref.alias}.${key}`);
          }
        }
        const nextCombined: SqlRow[] = [];
        for (const existing of combinedRows) {
          for (const rRow of rawRows) {
            const merged: SqlRow = { ...existing };
            for (const key of Object.keys(rRow)) {
              merged[`${ref.alias}.${key}`] = rRow[key];
            }
            nextCombined.push(merged);
          }
        }
        combinedRows = nextCombined;
      }
      tableDisplayName = validRefs.map((r) => r.table).join(', ');
      sourceRows = combinedRows;
      sourceColumns = accumulatedKeys.map((k) => k.slice(k.indexOf('.') + 1));
    } else {
      const tableRef = parseTableRef(afterFrom);
      if (!tableRef) {
        const rawTableToken = afterFrom.split(/\s+/)[0] ?? afterFrom;
        return {
          ok: false,
          error: `La tabla "${rawTableToken}" no existe en tienda_mysql.`,
          hint: `Tablas disponibles: ${getAvailableTableNames().join(', ')}.`,
          executionMs,
        };
      }
      tableDisplayName = tableRef.table;
      const resolved = resolveTableOrViewRows(tableRef.table);
      if (!resolved.ok) {
        return {
          ok: false,
          error: resolved.error,
          hint: resolved.hint,
          executionMs,
        };
      }
      const rawRows = resolved.rows;
      // Prefix row keys with table alias (or table name) so qualified refs work and mixing real name with alias is caught
      sourceRows = rawRows.map((r) => {
        const prefixed: SqlRow = {};
        for (const key of Object.keys(r)) {
          prefixed[`${tableRef.alias}.${key}`] = r[key];
        }
        return prefixed;
      });
      sourceColumns = rawRows.length > 0 ? Object.keys(rawRows[0]) : [];
    }
  }

  if (!selectListRaw) {
    return {
      ok: false,
      error: 'Falta indicar las columnas o expresiones después de SELECT.',
      hint: 'Por ejemplo: SELECT * FROM categorias;',
      executionMs,
    };
  }

  const rawItems = splitTopLevelCommas(selectListRaw);
  const columns: string[] = [];
  let rows: SqlRow[] = [];

  try {
    if (!tableDisplayName) {
      // SELECT without FROM (e.g., SELECT 2 + 3; or SELECT NOW(), VERSION(), DATABASE();)
      const singleRow: SqlRow = {};
      for (const rawItem of rawItems) {
        if (rawItem.trim() === '*') {
          throw new Error('No podés usar SELECT * sin indicar una tabla con FROM.');
        }
        const { expr, alias } = parseSelectItem(rawItem);
        const colName = getColumnDisplayName(expr, alias);
        columns.push(colName);
        singleRow[colName] = evaluateExpression(expr, null, null);
      }
      rows = [singleRow];
    } else {
      const parsedItems = rawItems.map((rawItem) => {
        if (rawItem.trim() === '*') {
          return {
            isStar: true as const,
            expr: '*',
            alias: null,
            hasAgg: false,
          };
        }
        const parsed = parseSelectItem(rawItem);
        return {
          isStar: false as const,
          expr: parsed.expr,
          alias: parsed.alias,
          hasAgg: containsAggregateCall(parsed.expr),
        };
      });

      const selectAliases = parsedItems
        .filter((item) => !item.isStar && item.alias !== null)
        .map((item) => item.alias as string);

      // Step 2 (MySQL processing order): apply WHERE before GROUP BY and SELECT
      let filteredRows = sourceRows;
      if (whereClauseRaw !== null) {
        if (containsAggregateCall(whereClauseRaw)) {
          throw new Error(
            'ERROR 1111 (HY000): Invalid use of group function. No podés usar funciones de agregación (COUNT, SUM, AVG, MIN, MAX) dentro de WHERE; usá HAVING.'
          );
        }
        if (sourceRows.length > 0) {
          // Validate WHERE eagerly against the first row (catches alias usage or bad column names even if 0 rows match)
          evaluateWhereCondition(whereClauseRaw, sourceRows[0], tableDisplayName, selectAliases, outerRow);
          filteredRows = sourceRows.filter((row) =>
            evaluateWhereCondition(whereClauseRaw!, row, tableDisplayName!, selectAliases, outerRow)
          );
        }
      }

      const hasAnyAgg = parsedItems.some((item) => item.hasAgg);
      const isAggQuery =
        groupByExprs !== null ||
        hasAnyAgg ||
        havingClauseRaw !== null ||
        withRollup;

      if (withRollup && !groupByExprs) {
        throw new Error('WITH ROLLUP solo se puede usar junto con GROUP BY.');
      }

      // Build output column names
      for (const item of parsedItems) {
        if (item.isStar) {
          if (isAggQuery) {
            throw new Error(
              'No podés usar SELECT * junto con GROUP BY o funciones de agregación. Listá las columnas del GROUP BY y las agregaciones.'
            );
          }
          if (sourceRows.length > 0 && sourceColumns.length > 0) {
            const firstKeys = Object.keys(sourceRows[0]);
            for (const k of firstKeys) {
              columns.push(k.includes('.') ? k.slice(k.indexOf('.') + 1) : k);
            }
          }
        } else {
          columns.push(getColumnDisplayName(item.expr, item.alias));
        }
      }

      const sourceColumnsLower = new Set(sourceColumns.map((c) => c.toLowerCase()));
      const findGroupAliasMatch = (gExpr: string) => {
        const trimmed = gExpr.trim().toLowerCase();
        // Never shadow an actual table column (e.g., IFNULL(estado, 'TOTAL') AS estado with GROUP BY estado)
        if (sourceColumnsLower.has(trimmed)) return undefined;
        return parsedItems.find(
          (item) => item.alias && item.alias.toLowerCase() === trimmed
        );
      };

      // Build allowed GROUP BY expressions set for ONLY_FULL_GROUP_BY validation
      if (isAggQuery) {
        const allowedNormGroupExprs = new Set<string>();
        const allowedBareGroupCols = new Set<string>();

        if (groupByExprs) {
          for (const gExpr of groupByExprs) {
            const norm = normalizeGroupExpr(gExpr);
            allowedNormGroupExprs.add(norm);
            const bare = stripQualifierFromExpr(norm);
            if (/^[a-z_][a-z0-9_]*$/.test(bare)) {
              allowedBareGroupCols.add(bare);
            }
            // If someone groups by a SELECT alias (e.g., GROUP BY anio), allow that alias's underlying expr too
            const matchingSelect = findGroupAliasMatch(gExpr);
            if (matchingSelect) {
              allowedNormGroupExprs.add(normalizeGroupExpr(matchingSelect.expr));
            }
          }
        }

        // Check ONLY_FULL_GROUP_BY on every non-star SELECT expression
        for (const item of parsedItems) {
          if (item.isStar) continue;
          const badCol = findUngroupedColumnRef(
            item.expr,
            allowedNormGroupExprs,
            allowedBareGroupCols
          );
          if (badCol) {
            if (!groupByExprs) {
              throw new Error(
                `ERROR 1055 (42000): La columna "${badCol}" no está en una función de agregación y falta GROUP BY. Agregá GROUP BY ${badCol} o quitala del SELECT.`
              );
            }
            throw new Error(
              `ERROR 1055 (42000): Expression "${badCol}" of SELECT list is not in GROUP BY clause and contains nonaggregated column. Agregala al GROUP BY o usá una función de agregación.`
            );
          }
        }
      }

      // Validate SELECT expressions eagerly when non-aggregated
      if (!isAggQuery && sourceRows.length > 0) {
        for (const item of parsedItems) {
          if (!item.isStar) {
            evaluateExpression(item.expr, sourceRows[0], tableDisplayName, undefined, outerRow);
          }
        }
      }

      let pairedRows: Array<{
        sourceRow: SqlRow;
        projected: SqlRow;
        aggContext?: AggContext;
      }>;

      if (isAggQuery) {
        // Resolve each GROUP BY item (supports SELECT aliases inside GROUP BY when they don't shadow a real column)
        const resolvedGroupExprs = (groupByExprs ?? []).map((gExpr) => {
          const matchingSelect = findGroupAliasMatch(gExpr);
          return {
            raw: gExpr,
            evalExpr: matchingSelect ? matchingSelect.expr : gExpr,
            norm: normalizeGroupExpr(matchingSelect ? matchingSelect.expr : gExpr),
            rawNorm: normalizeGroupExpr(gExpr),
          };
        });

        // Validate GROUP BY expressions eagerly
        if (filteredRows.length > 0) {
          for (const g of resolvedGroupExprs) {
            evaluateExpression(g.evalExpr, filteredRows[0], tableDisplayName, undefined, outerRow);
          }
        }

        const buildAggEntry = (
          groupRows: SqlRow[],
          groupingMask: Set<string>,
          isRollupRow: boolean
        ): { sourceRow: SqlRow; projected: SqlRow; aggContext: AggContext } => {
          const aggContext: AggContext = {
            groupRows,
            tableName: tableDisplayName!,
            groupingMask,
            isRollupRow,
          };
          const representative = groupRows[0] ?? {};
          const projected: SqlRow = {};
          for (const item of parsedItems) {
            if (item.isStar) continue;
            const colName = getColumnDisplayName(item.expr, item.alias);
            projected[colName] = evaluateExpression(
              item.expr,
              representative,
              tableDisplayName,
              aggContext,
              outerRow
            );
          }
          return { sourceRow: representative, projected, aggContext };
        };

        if (resolvedGroupExprs.length === 0) {
          // Single aggregate group across entire filtered table (e.g., SELECT COUNT(*), AVG(precio) FROM productos)
          pairedRows = [buildAggEntry(filteredRows, new Set<string>(), false)];
        } else if (filteredRows.length === 0) {
          pairedRows = [];
        } else {
          // Group rows deterministically
          interface GroupBucket {
            keyValues: SqlPrimitive[];
            rows: SqlRow[];
          }
          const bucketsMap = new Map<string, GroupBucket>();
          for (const row of filteredRows) {
            const keyValues = resolvedGroupExprs.map((g) =>
              evaluateExpression(g.evalExpr, row, tableDisplayName)
            );
            const bucketKey = keyValues.map(buildSqlValueKey).join('\u0001');
            let bucket = bucketsMap.get(bucketKey);
            if (!bucket) {
              bucket = { keyValues, rows: [] };
              bucketsMap.set(bucketKey, bucket);
            }
            bucket.rows.push(row);
          }

          const buckets = Array.from(bucketsMap.values());

          // Sort buckets by GROUP BY keys when using ROLLUP (matches MySQL hierarchical rollup ordering)
          if (withRollup) {
            buckets.sort((a, b) => {
              for (let k = 0; k < a.keyValues.length; k += 1) {
                const cmp = compareOrderValues(a.keyValues[k], b.keyValues[k], 'ASC');
                if (cmp !== 0) return cmp;
              }
              return 0;
            });
          }

          if (!withRollup) {
            pairedRows = buckets.map((b) =>
              buildAggEntry(b.rows, new Set<string>(), false)
            );
          } else {
            pairedRows = [];
            const kLen = resolvedGroupExprs.length;

            const makeMaskFromLevel = (keepCount: number): Set<string> => {
              const mask = new Set<string>();
              for (let idx = keepCount; idx < kLen; idx += 1) {
                mask.add(resolvedGroupExprs[idx].norm);
                mask.add(resolvedGroupExprs[idx].rawNorm);
              }
              return mask;
            };

            const emitRollup = (subset: GroupBucket[], level: number) => {
              if (level === kLen) {
                for (const b of subset) {
                  pairedRows.push(buildAggEntry(b.rows, new Set<string>(), false));
                }
                return;
              }
              // Partition consecutive equal values at this level
              let start = 0;
              while (start < subset.length) {
                const levelKey = buildSqlValueKey(subset[start].keyValues[level]);
                let end = start + 1;
                while (
                  end < subset.length &&
                  buildSqlValueKey(subset[end].keyValues[level]) === levelKey
                ) {
                  end += 1;
                }
                const slice = subset.slice(start, end);
                emitRollup(slice, level + 1);
                if (level + 1 < kLen) {
                  const subRows = slice.flatMap((b) => b.rows);
                  pairedRows.push(
                    buildAggEntry(subRows, makeMaskFromLevel(level + 1), true)
                  );
                }
                start = end;
              }
            };

            emitRollup(buckets, 0);
            // Grand total row
            pairedRows.push(buildAggEntry(filteredRows, makeMaskFromLevel(0), true));
          }
        }

        // Step 3b (MySQL processing order): apply HAVING after GROUP BY & SELECT (supports aliases & aggregates)
        if (havingClauseRaw !== null) {
          pairedRows = pairedRows.filter((pair) => {
            const val = evaluateWithAliases(
              havingClauseRaw!,
              pair.sourceRow,
              pair.projected,
              tableDisplayName!,
              true,
              pair.aggContext,
              outerRow
            );
            return Boolean(val);
          });
        }

        if (isDistinct) {
          const seenRows = new Set<string>();
          pairedRows = pairedRows.filter((pair) => {
            const rowKey = columns
              .map((col) => buildSqlValueKey(pair.projected[col]))
              .join('\u0001');
            if (seenRows.has(rowKey)) return false;
            seenRows.add(rowKey);
            return true;
          });
        }
      } else {
        pairedRows = filteredRows.map((sourceRow) => {
          const projected: SqlRow = {};
          for (const item of parsedItems) {
            if (item.isStar) {
              const rowKeys = Object.keys(sourceRow);
              for (const k of rowKeys) {
                const display = k.includes('.') ? k.slice(k.indexOf('.') + 1) : k;
                projected[display] = sourceRow[k];
              }
            } else {
              const colName = getColumnDisplayName(item.expr, item.alias);
              projected[colName] = evaluateExpression(item.expr, sourceRow, tableDisplayName, undefined, outerRow);
            }
          }
          return { sourceRow, projected };
        });

        // Step 3b: apply DISTINCT deduplication (treats NULL as equal to NULL, just like MySQL)
        if (isDistinct) {
          const seenRows = new Set<string>();
          pairedRows = pairedRows.filter((pair) => {
            const rowKey = columns
              .map((col) => buildSqlValueKey(pair.projected[col]))
              .join('\u0001');
            if (seenRows.has(rowKey)) return false;
            seenRows.add(rowKey);
            return true;
          });
        }
      }

      // Step 4 (MySQL processing order): apply ORDER BY after SELECT / HAVING (supports aliases, ordinal positions, aggregates, GROUPING())
      if (orderByClauseRaw !== null) {
        const orderItems = splitTopLevelCommas(orderByClauseRaw).map(parseOrderByItem);
        if (orderItems.length === 0) {
          throw new Error('Indicá al menos una columna después de ORDER BY.');
        }

        // Validate ordinal positions eagerly
        for (const item of orderItems) {
          if (/^\d+$/.test(item.expr)) {
            const pos = Number(item.expr);
            if (pos < 1 || pos > columns.length) {
              throw new Error(
                `La posición ${pos} en ORDER BY no existe: tu SELECT devuelve ${columns.length} ${columns.length === 1 ? 'columna' : 'columnas'}.`
              );
            }
          }
        }

        // Eagerly evaluate order keys on the first row (if any) to catch typos cleanly
        if (pairedRows.length > 0) {
          for (const item of orderItems) {
            if (!/^\d+$/.test(item.expr)) {
              evaluateWithAliases(
                item.expr,
                pairedRows[0].sourceRow,
                pairedRows[0].projected,
                tableDisplayName,
                true,
                pairedRows[0].aggContext
              );
            }
          }
        }

        // Precompute ORDER BY keys once per row (keeps ORDER BY RAND() deterministic & avoids repeated eval)
        const decorated = pairedRows.map((pair, idx) => ({
          pair,
          idx,
          keys: orderItems.map((item) => {
            if (/^\d+$/.test(item.expr)) {
              const colName = columns[Number(item.expr) - 1];
              return pair.projected[colName];
            }
            return evaluateWithAliases(
              item.expr,
              pair.sourceRow,
              pair.projected,
              tableDisplayName!,
              true,
              pair.aggContext
            );
          }),
        }));

        decorated.sort((leftItem, rightItem) => {
          for (let i = 0; i < orderItems.length; i += 1) {
            const cmp = compareOrderValues(
              leftItem.keys[i],
              rightItem.keys[i],
              orderItems[i].direction
            );
            if (cmp !== 0) return cmp;
          }
          return leftItem.idx - rightItem.idx;
        });

        pairedRows = decorated.map((d) => d.pair);
      }

      // Step 5 (MySQL processing order): apply LIMIT / OFFSET after ORDER BY
      const slicedPairs =
        limitSpec !== null
          ? pairedRows.slice(limitSpec.offset, limitSpec.offset + limitSpec.count)
          : pairedRows;

      rows = slicedPairs.map((p) => p.projected);
    }
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Ocurrió un error de sintaxis en la consulta.';
    return {
      ok: false,
      error: message,
      hint: 'Revisá los nombres de columnas, comillas simples, operadores (=, !=, >, <) y comas.',
      executionMs,
    };
  }

  return {
    ok: true,
    kind: 'rows',
    message: selectedDbNotice,
    columns,
    rows,
    executionMs,
    normalizedQuery: statementToRun.replace(/\s+/g, ' ').trim(),
  };
}
