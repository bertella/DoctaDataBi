import {
  formatNowMysqlTimestamp,
  type DmlFunctionDef,
  type DmlSession,
  type DmlTriggerDef,
} from './dmlSession';
import type { SqlPrimitive, SqlRow } from './tiendaDataset';
import type { DmlEngineCallbacks, DmlOutcome } from './dmlExecutor';

const MAX_FN_DEPTH = 16;
const MAX_TRIGGER_DEPTH = 8;
const MAX_LOOP_ITERS = 5000;

let fnRecursionDepth = 0;
const activeTriggerStack = new Set<string>();

function cleanIdent(raw: string): string {
  return raw
    .trim()
    .replace(/^[`'"]+|[`'"]+$/g, '')
    .replace(/^tienda_mysql\./i, '')
    .toLowerCase();
}

function toSqlLiteral(val: SqlPrimitive): string {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : 'NULL';
  if (typeof val === 'boolean') return val ? '1' : '0';
  return `'${String(val).replace(/'/g, "''")}'`;
}

function findMatchingParen(input: string, openIdx: number): number {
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

function parseCharacteristics(raw: string): {
  comment: string;
  sqlSecurity: 'DEFINER' | 'INVOKER';
  dataAccess: DmlFunctionDef['dataAccess'];
  deterministic: boolean;
} {
  const commentMatch = raw.match(/\bcomment\s+'((?:''|[^'])*)'|\bcomment\s+"((?:""|[^"])*)"/i);
  const comment = commentMatch ? (commentMatch[1] ?? commentMatch[2] ?? '') : '';
  const secMatch = raw.match(/\bsql\s+security\s+(definer|invoker)\b/i);
  const sqlSecurity: 'DEFINER' | 'INVOKER' =
    secMatch?.[1].toUpperCase() === 'INVOKER' ? 'INVOKER' : 'DEFINER';
  let dataAccess: DmlFunctionDef['dataAccess'] = 'CONTAINS SQL';
  if (/\breads\s+sql\s+data\b/i.test(raw)) dataAccess = 'READS SQL DATA';
  else if (/\bmodifies\s+sql\s+data\b/i.test(raw)) dataAccess = 'MODIFIES SQL DATA';
  else if (/\bno\s+sql\b/i.test(raw)) dataAccess = 'NO SQL';
  const deterministic =
    /\bdeterministic\b/i.test(raw) && !/\bnot\s+deterministic\b/i.test(raw);
  return { comment, sqlSecurity, dataAccess, deterministic };
}

function formatCreateFunctionSql(fn: DmlFunctionDef): string {
  const paramsStr = fn.params.map((p) => `${p.name} ${p.type}`).join(', ');
  const attrs: string[] = [`RETURNS ${fn.returnType}`];
  attrs.push(fn.deterministic ? 'DETERMINISTIC' : 'NOT DETERMINISTIC');
  if (fn.dataAccess !== 'CONTAINS SQL') attrs.push(fn.dataAccess);
  if (fn.comment) attrs.push(`COMMENT '${fn.comment.replace(/'/g, "''")}'`);
  if (fn.sqlSecurity !== 'DEFINER') attrs.push(`SQL SECURITY ${fn.sqlSecurity}`);
  return `CREATE DEFINER=${fn.definer} FUNCTION \`${fn.name}\`(${paramsStr})\n${attrs.join('\n')}\nBEGIN\n${fn.body}\nEND`;
}

function formatCreateTriggerSql(tr: DmlTriggerDef): string {
  return `CREATE DEFINER=${tr.definer} TRIGGER \`${tr.name}\` ${tr.timing} ${tr.event} ON \`${tr.table}\` FOR EACH ROW\nBEGIN\n${tr.body}\nEND`;
}

function extractBeginEndBody(raw: string): string {
  const trimmed = raw.trim();
  const beginMatch = trimmed.match(/^begin\b([\s\S]*)\bend$/i);
  if (beginMatch) {
    return beginMatch[1].trim();
  }
  return trimmed;
}

/**
 * Splits a procedural body into top-level statements separated by `;`,
 * preserving nested BEGIN...END, IF...END IF, CASE...END CASE, WHILE...END WHILE.
 */
function splitProceduralStatements(body: string): string[] {
  let inSingle = false;
  let inDouble = false;
  let i = 0;
  const len = body.length;
  const statements: string[] = [];
  let stmtStart = 0;
  let blockDepth = 0;
  let pendingEndModifier = false;
  let prevWord = '';

  const readWord = (pos: number): { word: string; end: number } => {
    let e = pos;
    while (e < len && /[a-zA-Z0-9_]/.test(body[e])) e += 1;
    return { word: body.slice(pos, e).toUpperCase(), end: e };
  };

  while (i < len) {
    const ch = body[i];
    if (!inSingle && !inDouble) {
      if (ch === "'") {
        inSingle = true;
        i += 1;
        continue;
      }
      if (ch === '"') {
        inDouble = true;
        i += 1;
        continue;
      }
      if (/[a-zA-Z_]/.test(ch)) {
        const { word, end } = readWord(i);
        if (pendingEndModifier) {
          if (word === 'IF' || word === 'CASE' || word === 'WHILE') {
            blockDepth = Math.max(0, blockDepth - 1);
          }
          pendingEndModifier = false;
        } else if (word === 'BEGIN') {
          blockDepth += 1;
        } else if (word === 'IF' && body.slice(end).trimStart()[0] !== '(') {
          // Only treat standalone IF statement as block opener when NOT preceded by END
          if (prevWord !== 'END') {
            blockDepth += 1;
          }
        } else if (word === 'CASE') {
          // Only count CASE statement at top of statement (not inline CASE WHEN inside SELECT/SET/VALUES)
          const before = body.slice(stmtStart, i).trim();
          const isTopCase =
            before === '' ||
            /\b(then|else|do|begin)\s*$/i.test(before) ||
            /;\s*$/.test(before);
          if (isTopCase) {
            blockDepth += 1;
          }
        } else if (word === 'WHILE') {
          blockDepth += 1;
        } else if (word === 'END') {
          const rest = body.slice(end).trimStart();
          const nextW = rest.match(/^(if|case|while)\b/i);
          if (nextW) {
            pendingEndModifier = true;
          } else {
            // Inline CASE ... END inside expression vs BEGIN ... END
            const before = body.slice(stmtStart, i).trim();
            if (
              blockDepth > 0 &&
              (/\bbegin\b/i.test(before) || before === '' || /;\s*$/.test(before))
            ) {
              blockDepth = Math.max(0, blockDepth - 1);
            }
          }
        }
        prevWord = word;
        i = end;
        continue;
      }
      if (ch === ';' && blockDepth === 0) {
        const part = body.slice(stmtStart, i).trim();
        if (part) statements.push(part);
        stmtStart = i + 1;
        prevWord = '';
        i += 1;
        continue;
      }
    } else if (inSingle) {
      if (ch === "'" && body[i + 1] === "'") {
        i += 2;
        continue;
      }
      if (ch === "'") inSingle = false;
    } else if (inDouble) {
      if (ch === '"' && body[i + 1] === '"') {
        i += 2;
        continue;
      }
      if (ch === '"') inDouble = false;
    }
    i += 1;
  }
  const tail = body.slice(stmtStart).trim();
  if (tail) statements.push(tail);
  return statements;
}

interface IfBranch {
  cond: string | null; // null for ELSE
  body: string;
}

function parseIfStatement(stmt: string): IfBranch[] | null {
  const m = stmt.match(/^if\s+([\s\S]+)$/i);
  if (!m) return null;
  const trimmed = stmt.replace(/;+\s*$/, '');
  const endIfMatch = trimmed.match(/\bend\s+if\s*$/i);
  if (!endIfMatch || endIfMatch.index === undefined) return null;
  const inner = trimmed.slice(0, endIfMatch.index).trim();

  // Tokenize top-level IF / ELSEIF / ELSE / THEN respecting nested IF...END IF
  const branches: IfBranch[] = [];
  let i = 0;
  const len = inner.length;
  let inSingle = false;
  let inDouble = false;
  let nestedDepth = 0;
  let pendingEndIf = false;

  const findTopKeyword = (
    startPos: number,
    keywords: string[]
  ): { kw: string; index: number; end: number } | null => {
    let p = startPos;
    let s = false;
    let d = false;
    let depth = 0;
    let pendEnd = false;
    while (p < len) {
      const c = inner[p];
      if (!s && !d) {
        if (c === "'") {
          s = true;
          p += 1;
          continue;
        }
        if (c === '"') {
          d = true;
          p += 1;
          continue;
        }
        if (/[a-zA-Z_]/.test(c)) {
          let e = p;
          while (e < len && /[a-zA-Z0-9_]/.test(inner[e])) e += 1;
          const w = inner.slice(p, e).toUpperCase();
          if (pendEnd) {
            if (w === 'IF' || w === 'CASE' || w === 'WHILE') {
              depth = Math.max(0, depth - 1);
            }
            pendEnd = false;
            p = e;
            continue;
          }
          if (depth === 0 && keywords.includes(w)) {
            return { kw: w, index: p, end: e };
          }
          if (w === 'BEGIN' || w === 'WHILE') {
            depth += 1;
          } else if (w === 'IF' && inner.slice(e).trimStart()[0] !== '(') {
            depth += 1;
          } else if (w === 'END') {
            const nextM = inner.slice(e).trimStart().match(/^(if|case|while)\b/i);
            if (nextM) pendEnd = true;
            else if (depth > 0) depth = Math.max(0, depth - 1);
          }
          p = e;
          continue;
        }
      } else if (s) {
        if (c === "'" && inner[p + 1] === "'") {
          p += 2;
          continue;
        }
        if (c === "'") s = false;
      } else if (d) {
        if (c === '"' && inner[p + 1] === '"') {
          p += 2;
          continue;
        }
        if (c === '"') d = false;
      }
      p += 1;
    }
    return null;
  };

  void inSingle;
  void inDouble;
  void nestedDepth;
  void pendingEndIf;
  void i;

  let cursor = 2; // skip leading 'IF'
  let isElse = false;
  while (cursor < len) {
    if (isElse) {
      branches.push({ cond: null, body: inner.slice(cursor).trim() });
      break;
    }
    const thenTok = findTopKeyword(cursor, ['THEN']);
    if (!thenTok) return null;
    const cond = inner.slice(cursor, thenTok.index).trim();
    const bodyStart = thenTok.end;
    const nextBranch = findTopKeyword(bodyStart, ['ELSEIF', 'ELSE']);
    if (!nextBranch) {
      branches.push({ cond, body: inner.slice(bodyStart).trim() });
      break;
    }
    branches.push({ cond, body: inner.slice(bodyStart, nextBranch.index).trim() });
    if (nextBranch.kw === 'ELSE') {
      isElse = true;
      cursor = nextBranch.end;
    } else {
      cursor = nextBranch.end;
    }
  }
  return branches;
}

function parseWhileStatement(stmt: string): { cond: string; body: string } | null {
  const trimmed = stmt.replace(/;+\s*$/, '').trim();
  const m = trimmed.match(/^while\s+([\s\S]+?)\s+do\b([\s\S]+)\bend\s+while$/i);
  if (!m) return null;
  return { cond: m[1].trim(), body: m[2].trim() };
}

function parseCaseStatement(stmt: string): {
  subject: string | null;
  branches: Array<{ whenExpr: string; body: string }>;
  elseBody: string | null;
} | null {
  const trimmed = stmt.replace(/;+\s*$/, '').trim();
  const m = trimmed.match(/^case\b([\s\S]+)\bend\s+case$/i);
  if (!m) return null;
  const inner = m[1].trim();
  const firstWhen = inner.match(/\bwhen\b/i);
  if (!firstWhen || firstWhen.index === undefined) return null;
  const subjectRaw = inner.slice(0, firstWhen.index).trim();
  const subject = subjectRaw.length > 0 ? subjectRaw : null;

  const rest = inner.slice(firstWhen.index);
  const branches: Array<{ whenExpr: string; body: string }> = [];
  let elseBody: string | null = null;

  let cursor = 0;
  const len = rest.length;
  const findKw = (start: number, kws: string[]): { kw: string; index: number; end: number } | null => {
    let p = start;
    let s = false;
    let d = false;
    let depth = 0;
    let pendEnd = false;
    while (p < len) {
      const c = rest[p];
      if (!s && !d) {
        if (c === "'") {
          s = true;
          p += 1;
          continue;
        }
        if (c === '"') {
          d = true;
          p += 1;
          continue;
        }
        if (/[a-zA-Z_]/.test(c)) {
          let e = p;
          while (e < len && /[a-zA-Z0-9_]/.test(rest[e])) e += 1;
          const w = rest.slice(p, e).toUpperCase();
          if (pendEnd) {
            if (w === 'IF' || w === 'CASE' || w === 'WHILE') depth = Math.max(0, depth - 1);
            pendEnd = false;
            p = e;
            continue;
          }
          if (depth === 0 && kws.includes(w)) {
            return { kw: w, index: p, end: e };
          }
          if (w === 'BEGIN' || w === 'WHILE') depth += 1;
          else if (w === 'IF' && rest.slice(e).trimStart()[0] !== '(') depth += 1;
          else if (w === 'END') {
            if (rest.slice(e).trimStart().match(/^(if|case|while)\b/i)) pendEnd = true;
            else if (depth > 0) depth = Math.max(0, depth - 1);
          }
          p = e;
          continue;
        }
      } else if (s) {
        if (c === "'" && rest[p + 1] === "'") {
          p += 2;
          continue;
        }
        if (c === "'") s = false;
      } else if (d) {
        if (c === '"' && rest[p + 1] === '"') {
          p += 2;
          continue;
        }
        if (c === '"') d = false;
      }
      p += 1;
    }
    return null;
  };

  while (cursor < len) {
    const nextKw = findKw(cursor, ['WHEN', 'ELSE']);
    if (!nextKw) break;
    if (nextKw.kw === 'ELSE') {
      elseBody = rest.slice(nextKw.end).trim();
      break;
    }
    const thenKw = findKw(nextKw.end, ['THEN']);
    if (!thenKw) return null;
    const whenExpr = rest.slice(nextKw.end, thenKw.index).trim();
    const afterThen = findKw(thenKw.end, ['WHEN', 'ELSE']);
    const bodyEnd = afterThen ? afterThen.index : len;
    branches.push({ whenExpr, body: rest.slice(thenKw.end, bodyEnd).trim() });
    cursor = bodyEnd;
  }

  return { subject, branches, elseBody };
}

interface ExecContext {
  scopeStack: Array<Record<string, SqlPrimitive>>;
  oldRow: SqlRow | null;
  newRow: SqlRow | null;
  allowNewWrite: boolean;
  isFunction: boolean;
  isTrigger: boolean;
  session: DmlSession;
  cb: DmlEngineCallbacks;
  dispatchNested: (sql: string) => DmlOutcome;
  loopCounter: number;
  returned?: boolean;
  returnValue?: SqlPrimitive;
}

function getVar(ctx: ExecContext, name: string): { found: boolean; value: SqlPrimitive } {
  const key = name.toLowerCase();
  for (let i = ctx.scopeStack.length - 1; i >= 0; i -= 1) {
    if (Object.prototype.hasOwnProperty.call(ctx.scopeStack[i], key)) {
      return { found: true, value: ctx.scopeStack[i][key] };
    }
  }
  return { found: false, value: null };
}

function setVar(ctx: ExecContext, name: string, value: SqlPrimitive): boolean {
  const key = name.toLowerCase();
  for (let i = ctx.scopeStack.length - 1; i >= 0; i -= 1) {
    if (Object.prototype.hasOwnProperty.call(ctx.scopeStack[i], key)) {
      ctx.scopeStack[i][key] = value;
      return true;
    }
  }
  return false;
}

function lookupRowCol(row: SqlRow | null, col: string): SqlPrimitive {
  if (!row) return null;
  const key = Object.keys(row).find((k) => k.toLowerCase() === col.toLowerCase());
  return key !== undefined ? row[key] : null;
}

/**
 * Replaces OLD.col, NEW.col, @sessionVar (when needed), and local variables
 * outside string literals with SQL literals so expressions & DML evaluate cleanly.
 */
function substituteContextVars(
  sql: string,
  ctx: ExecContext,
  options?: { protectColumnNamesInSql?: boolean }
): string {
  let out = '';
  let i = 0;
  const len = sql.length;
  let inSingle = false;
  let inDouble = false;

  while (i < len) {
    const ch = sql[i];
    if (!inSingle && !inDouble) {
      if (ch === "'") {
        inSingle = true;
        out += ch;
        i += 1;
        continue;
      }
      if (ch === '"') {
        inDouble = true;
        out += ch;
        i += 1;
        continue;
      }
      if (/[a-zA-Z_]/.test(ch)) {
        let e = i;
        while (e < len && /[a-zA-Z0-9_]/.test(sql[e])) e += 1;
        const word = sql.slice(i, e);
        const lower = word.toLowerCase();

        // Check OLD.col / NEW.col
        if ((lower === 'old' || lower === 'new') && sql[e] === '.') {
          let ce = e + 1;
          while (ce < len && /[a-zA-Z0-9_]/.test(sql[ce])) ce += 1;
          const col = sql.slice(e + 1, ce);
          if (col) {
            const targetRow = lower === 'old' ? ctx.oldRow : ctx.newRow;
            if (!targetRow) {
              throw new Error(
                `ERROR 1363 (HY000): There is no ${lower.toUpperCase()} row in trigger.`
              );
            }
            out += toSqlLiteral(lookupRowCol(targetRow, col));
            i = ce;
            continue;
          }
        }

        // Skip function call names & qualified table columns
        const nextChar = sql[e];
        const prevChar = i > 0 ? sql[i - 1] : '';
        const isFuncCall = nextChar === '(';
        const isQualifiedPart = nextChar === '.' || prevChar === '.';

        // In SELECT / UPDATE / DELETE SQL statements, only replace variables that clearly exist
        // (and don't clobber keywords or aliases like `AS nombre`)
        const prevSlice = sql.slice(Math.max(0, i - 10), i);
        const isAfterAs = /\bas\s+$/i.test(prevSlice);

        if (!isFuncCall && !isQualifiedPart && !isAfterAs) {
          const found = getVar(ctx, word);
          if (found.found) {
            const protect = options?.protectColumnNamesInSql;
            // In SQL queries, skip substituting if identifier directly matches a table column name
            // unless it starts with v_ / p_ or is explicitly in scope and not a column
            if (!protect || /^v_|^p_/.test(lower) || !isKnownTableColumn(ctx.session, lower)) {
              out += toSqlLiteral(found.value);
              i = e;
              continue;
            }
          }
        }

        out += word;
        i = e;
        continue;
      }
    } else if (inSingle) {
      if (ch === "'" && sql[i + 1] === "'") {
        out += "''";
        i += 2;
        continue;
      }
      if (ch === "'") inSingle = false;
    } else if (inDouble) {
      if (ch === '"' && sql[i + 1] === '"') {
        out += '""';
        i += 2;
        continue;
      }
      if (ch === '"') inDouble = false;
    }
    out += ch;
    i += 1;
  }
  return out;
}

function isKnownTableColumn(session: DmlSession, lowerCol: string): boolean {
  for (const schema of Object.values(session.schemas)) {
    if (schema.columns.some((c) => c.toLowerCase() === lowerCol)) {
      return true;
    }
  }
  return false;
}

function evalCtxExpr(expr: string, ctx: ExecContext): SqlPrimitive {
  const substituted = substituteContextVars(expr, ctx, { protectColumnNamesInSql: false });
  return ctx.cb.evaluateExpr(substituted, null, null, ctx.session);
}

function parseSelectInto(stmt: string): { selectExprs: string[]; varNames: string[]; restSql: string } | null {
  const intoIdx = (() => {
    let inSingle = false;
    let inDouble = false;
    let depth = 0;
    for (let i = 0; i < stmt.length; i += 1) {
      const ch = stmt[i];
      if (!inSingle && !inDouble) {
        if (ch === "'") inSingle = true;
        else if (ch === '"') inDouble = true;
        else if (ch === '(') depth += 1;
        else if (ch === ')') depth = Math.max(0, depth - 1);
        else if (depth === 0 && /^into\b/i.test(stmt.slice(i))) {
          const prev = i > 0 ? stmt[i - 1] : ' ';
          if (/\s/.test(prev)) return i;
        }
      } else if (inSingle && ch === "'") {
        if (stmt[i + 1] === "'") i += 1;
        else inSingle = false;
      } else if (inDouble && ch === '"') {
        if (stmt[i + 1] === '"') i += 1;
        else inDouble = false;
      }
    }
    return -1;
  })();
  if (intoIdx === -1) return null;
  if (!/^select\b/i.test(stmt.trim())) return null;

  const afterSelect = stmt.trim().slice(6, intoIdx - (stmt.length - stmt.trim().length)).trim();
  const afterInto = stmt.slice(intoIdx + 4).trim();
  const fromMatch = afterInto.match(/\bfrom\b/i);
  const varsRaw = fromMatch && fromMatch.index !== undefined
    ? afterInto.slice(0, fromMatch.index).trim()
    : afterInto.trim();
  const restSql = fromMatch && fromMatch.index !== undefined
    ? afterInto.slice(fromMatch.index).trim()
    : '';
  const varNames = varsRaw.split(',').map((v) => v.trim()).filter(Boolean);
  if (varNames.length === 0) return null;
  return { selectExprs: [afterSelect], varNames, restSql };
}

function runProceduralBlock(
  body: string,
  ctx: ExecContext,
  pushScope = true
): { ok: true } | { ok: false; error: string; hint?: string } {
  if (pushScope) ctx.scopeStack.push({});
  try {
    const stmts = splitProceduralStatements(body);
    for (const rawStmt of stmts) {
      if (ctx.returned) return { ok: true };
      const stmt = rawStmt.trim();
      if (!stmt) continue;

      // Nested BEGIN ... END
      if (/^begin\b/i.test(stmt) && /\bend$/i.test(stmt)) {
        const inner = extractBeginEndBody(stmt);
        const r = runProceduralBlock(inner, ctx, true);
        if (!r.ok) return r;
        continue;
      }

      // DECLARE var1[, var2] TYPE [DEFAULT expr]
      const declareMatch = stmt.match(
        /^declare\s+([a-zA-Z_][a-zA-Z0-9_,\s]*?)\s+(?:unsigned\s+|signed\s+)?[a-zA-Z][a-zA-Z0-9_]*(?:\s*\([^)]*\))?(?:\s+default\s+([\s\S]+))?$/i
      );
      if (declareMatch) {
        const names = declareMatch[1].split(',').map((n) => n.trim().toLowerCase()).filter(Boolean);
        let initVal: SqlPrimitive = null;
        if (declareMatch[2] !== undefined) {
          initVal = evalCtxExpr(declareMatch[2].trim(), ctx);
        }
        const currentScope = ctx.scopeStack[ctx.scopeStack.length - 1];
        for (const n of names) {
          currentScope[n] = initVal;
        }
        continue;
      }

      // RETURN expr
      if (/^return\b/i.test(stmt)) {
        if (!ctx.isFunction) {
          return {
            ok: false,
            error: 'ERROR 1313 (42000): RETURN is only allowed in a FUNCTION.',
          };
        }
        const expr = stmt.replace(/^return\s+/i, '').trim();
        ctx.returnValue = evalCtxExpr(expr, ctx);
        ctx.returned = true;
        return { ok: true };
      }

      // SIGNAL SQLSTATE '...' SET MESSAGE_TEXT = '...'
      const signalMatch = stmt.match(
        /^signal\s+sqlstate\s+'([^']+)'(?:\s+set\s+message_text\s*=\s*([\s\S]+))?$/i
      );
      if (signalMatch) {
        const sqlState = signalMatch[1];
        let msg = 'Unhandled user-defined exception condition';
        if (signalMatch[2]) {
          try {
            const evaluated = evalCtxExpr(signalMatch[2].trim(), ctx);
            if (evaluated !== null) msg = String(evaluated);
          } catch {
            msg = signalMatch[2].trim().replace(/^['"]|['"]$/g, '');
          }
        }
        return {
          ok: false,
          error: `ERROR 1644 (${sqlState}): ${msg}`,
        };
      }

      // IF ... THEN ... [ELSEIF ...] [ELSE ...] END IF
      if (/^if\b/i.test(stmt) && /\bend\s+if$/i.test(stmt)) {
        const branches = parseIfStatement(stmt);
        if (!branches) {
          return { ok: false, error: 'Sintaxis inválida en sentencia IF ... END IF.' };
        }
        for (const br of branches) {
          const condMet = br.cond === null ? true : Boolean(evalCtxExpr(br.cond, ctx));
          if (condMet) {
            const r = runProceduralBlock(br.body, ctx, false);
            if (!r.ok) return r;
            break;
          }
        }
        continue;
      }

      // CASE ... END CASE
      if (/^case\b/i.test(stmt) && /\bend\s+case$/i.test(stmt)) {
        const parsed = parseCaseStatement(stmt);
        if (!parsed) {
          return { ok: false, error: 'Sintaxis inválida en sentencia CASE ... END CASE.' };
        }
        const subjVal = parsed.subject !== null ? evalCtxExpr(parsed.subject, ctx) : null;
        let matched = false;
        for (const br of parsed.branches) {
          const hit =
            parsed.subject === null
              ? Boolean(evalCtxExpr(br.whenExpr, ctx))
              : String(subjVal) === String(evalCtxExpr(br.whenExpr, ctx));
          if (hit) {
            matched = true;
            const r = runProceduralBlock(br.body, ctx, false);
            if (!r.ok) return r;
            break;
          }
        }
        if (!matched) {
          if (parsed.elseBody !== null) {
            const r = runProceduralBlock(parsed.elseBody, ctx, false);
            if (!r.ok) return r;
          } else {
            return {
              ok: false,
              error: 'ERROR 1339 (20000): Case not found for CASE statement.',
            };
          }
        }
        continue;
      }

      // WHILE cond DO ... END WHILE
      if (/^while\b/i.test(stmt) && /\bend\s+while$/i.test(stmt)) {
        const parsed = parseWhileStatement(stmt);
        if (!parsed) {
          return { ok: false, error: 'Sintaxis inválida en bucle WHILE ... END WHILE.' };
        }
        while (Boolean(evalCtxExpr(parsed.cond, ctx))) {
          ctx.loopCounter += 1;
          if (ctx.loopCounter > MAX_LOOP_ITERS) {
            return {
              ok: false,
              error: 'ERROR 1317: Límite de iteraciones excedido en bucle WHILE (posible bucle infinito).',
            };
          }
          const r = runProceduralBlock(parsed.body, ctx, false);
          if (!r.ok) return r;
          if (ctx.returned) return { ok: true };
        }
        continue;
      }

      // SET assignments (supports NEW.col = ..., OLD.col = error, @var = ..., localVar = ...)
      if (/^set\s+/i.test(stmt)) {
        const assignBody = stmt.replace(/^set\s+/i, '').trim();
        const parts = ctx.cb.splitTopLevelCommas(assignBody);
        for (const part of parts) {
          const eqMatch = part.match(/^([@`'"a-zA-Z0-9_.]+)\s*=\s*([\s\S]+)$/);
          if (!eqMatch) {
            return { ok: false, error: `Sintaxis inválida en SET: ${part}` };
          }
          const target = eqMatch[1].trim();
          const expr = eqMatch[2].trim();
          const val = evalCtxExpr(expr, ctx);

          if (/^old\./i.test(target)) {
            return {
              ok: false,
              error: 'ERROR 1362 (HY000): Updating of OLD row is not allowed in trigger.',
            };
          }
          if (/^new\./i.test(target)) {
            if (!ctx.newRow || !ctx.allowNewWrite) {
              return {
                ok: false,
                error: 'ERROR 1362 (HY000): Updating of NEW row is not allowed in AFTER trigger.',
              };
            }
            const colName = target.slice(4).replace(/[`'"]/g, '');
            const existingKey = Object.keys(ctx.newRow).find(
              (k) => k.toLowerCase() === colName.toLowerCase()
            );
            ctx.newRow[existingKey ?? colName] = val;
            continue;
          }
          if (target.startsWith('@')) {
            ctx.session.sessionVars[target.slice(1).toLowerCase()] = val;
            continue;
          }
          if (!setVar(ctx, target, val)) {
            return {
              ok: false,
              error: `ERROR 1193 (HY000): Unknown system variable '${target}'.`,
            };
          }
        }
        continue;
      }

      // SELECT ... INTO var FROM ...
      const intoParsed = parseSelectInto(stmt);
      if (intoParsed) {
        const selectSql = substituteContextVars(
          `SELECT ${intoParsed.selectExprs[0]}${intoParsed.restSql ? ` ${intoParsed.restSql}` : ''}`,
          ctx,
          { protectColumnNamesInSql: true }
        );
        const selRes = ctx.cb.executeSelect(selectSql, ctx.session);
        if (!selRes.ok) {
          return {
            ok: false,
            error: selRes.error ?? 'Error en SELECT INTO.',
            hint: selRes.hint,
          };
        }
        const firstRow = selRes.rows?.[0];
        const cols = selRes.columns ?? [];
        for (let idx = 0; idx < intoParsed.varNames.length; idx += 1) {
          const targetVar = intoParsed.varNames[idx];
          const val: SqlPrimitive =
            firstRow && cols[idx] !== undefined ? firstRow[cols[idx]] ?? null : null;
          if (targetVar.startsWith('@')) {
            ctx.session.sessionVars[targetVar.slice(1).toLowerCase()] = val;
          } else {
            setVar(ctx, targetVar, val);
          }
        }
        continue;
      }

      // DML statement inside trigger (INSERT / UPDATE / DELETE)
      if (/^(insert|update|delete|replace)\b/i.test(stmt)) {
        if (ctx.isFunction) {
          return {
            ok: false,
            error: 'ERROR 1422: Explicit or implicit commit is not allowed in stored function.',
          };
        }
        const subSql = substituteContextVars(stmt, ctx, { protectColumnNamesInSql: true });
        const dmlRes = ctx.dispatchNested(subSql);
        if (dmlRes.handled && !dmlRes.ok) {
          return { ok: false, error: dmlRes.error, hint: dmlRes.hint };
        }
        continue;
      }

      // Bare SELECT inside trigger is forbidden
      if (/^select\b/i.test(stmt) && ctx.isTrigger) {
        return {
          ok: false,
          error: 'ERROR 1415 (0A000): Not allowed to return a result set from a trigger.',
        };
      }
      if (/^select\b/i.test(stmt) && ctx.isFunction) {
        return {
          ok: false,
          error: 'ERROR 1415 (0A000): Not allowed to return a result set from a function.',
        };
      }
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Error ejecutando bloque SQL.',
    };
  } finally {
    if (pushScope) ctx.scopeStack.pop();
  }
}

export function evaluateStoredFunction(
  fnName: string,
  args: SqlPrimitive[],
  session: DmlSession,
  cb: DmlEngineCallbacks,
  dispatchNested: (sql: string) => DmlOutcome
): { found: false } | { found: true; value: SqlPrimitive } {
  const key = fnName.toLowerCase();
  const fn = session.functions[key];
  if (!fn) return { found: false };

  if (fnRecursionDepth >= MAX_FN_DEPTH) {
    throw new Error(`ERROR 1424: Profundidad máxima de recursión alcanzada en '${fn.name}'.`);
  }
  if (args.length !== fn.params.length) {
    throw new Error(
      `ERROR 1318 (42000): Incorrect number of arguments for FUNCTION tienda_mysql.${fn.name}; expected ${fn.params.length}, got ${args.length}.`
    );
  }

  const initialScope: Record<string, SqlPrimitive> = {};
  for (let i = 0; i < fn.params.length; i += 1) {
    initialScope[fn.params[i].name.toLowerCase()] = args[i] ?? null;
  }

  const ctx: ExecContext = {
    scopeStack: [initialScope],
    oldRow: null,
    newRow: null,
    allowNewWrite: false,
    isFunction: true,
    isTrigger: false,
    session,
    cb,
    dispatchNested,
    loopCounter: 0,
    returned: false,
    returnValue: null,
  };

  fnRecursionDepth += 1;
  try {
    const outcome = runProceduralBlock(fn.body, ctx, false);
    if (!outcome.ok) {
      throw new Error(outcome.error);
    }
    if (!ctx.returned) {
      throw new Error(
        `ERROR 1321: FUNCTION tienda_mysql.${fn.name} ended without RETURN.`
      );
    }
    return { found: true, value: ctx.returnValue ?? null };
  } finally {
    fnRecursionDepth -= 1;
  }
}

export function fireTriggers(
  timing: 'BEFORE' | 'AFTER',
  event: 'INSERT' | 'UPDATE' | 'DELETE',
  tableName: string,
  oldRow: SqlRow | null,
  newRow: SqlRow | null,
  session: DmlSession,
  cb: DmlEngineCallbacks,
  dispatchNested: (sql: string) => DmlOutcome
): { ok: true } | { ok: false; error: string; hint?: string } {
  const matching = Object.values(session.triggers)
    .filter(
      (t) =>
        t.table === tableName.toLowerCase() &&
        t.timing === timing &&
        t.event === event
    )
    .sort((a, b) => a.order - b.order);

  if (matching.length === 0) return { ok: true };

  if (activeTriggerStack.size >= MAX_TRIGGER_DEPTH) {
    return {
      ok: false,
      error: `ERROR 1442 (HY000): Límite de recursión de triggers alcanzado en '${tableName}'.`,
    };
  }

  for (const tr of matching) {
    const stackKey = `${tr.name}`;
    if (activeTriggerStack.has(stackKey)) {
      return {
        ok: false,
        error: `ERROR 1442 (HY000): Can't update table '${tableName}' in stored function/trigger because it is already used by statement.`,
      };
    }

    const ctx: ExecContext = {
      scopeStack: [{}],
      oldRow,
      newRow,
      allowNewWrite: timing === 'BEFORE' && event !== 'DELETE',
      isFunction: false,
      isTrigger: true,
      session,
      cb,
      dispatchNested,
      loopCounter: 0,
    };

    activeTriggerStack.add(stackKey);
    try {
      const outcome = runProceduralBlock(tr.body, ctx, false);
      if (!outcome.ok) {
        return outcome;
      }
    } finally {
      activeTriggerStack.delete(stackKey);
    }
  }

  return { ok: true };
}

export function executeFunctionAndTriggerStatement(
  statement: string,
  session: DmlSession,
  cb: DmlEngineCallbacks,
  _dispatchNested: (sql: string) => DmlOutcome
): DmlOutcome {
  const cleaned = statement.replace(/\\G\s*$/i, '').trim();
  const normalizedQuery = cleaned.replace(/\s+/g, ' ').trim();

  // -------------------------------------------------------------------------
  // CREATE FUNCTION
  // -------------------------------------------------------------------------
  if (/^create\s+function\b/i.test(cleaned)) {
    const headerMatch = cleaned.match(/^create\s+function\s+([`'"a-zA-Z0-9_.]+)\s*\(/i);
    if (!headerMatch) {
      return {
        handled: true,
        ok: false,
        error: 'Sintaxis inválida en CREATE FUNCTION.',
        hint: 'Ejemplo: CREATE FUNCTION fn_iva(precio DECIMAL(10,2)) RETURNS DECIMAL(10,2) DETERMINISTIC BEGIN RETURN ROUND(precio * 1.21, 2); END',
      };
    }
    const fnName = cleanIdent(headerMatch[1]);
    if (session.functions[fnName]) {
      return {
        handled: true,
        ok: false,
        error: `ERROR 1304 (42000): FUNCTION ${fnName} already exists.`,
      };
    }
    const openParen = cleaned.indexOf('(');
    const closeParen = findMatchingParen(cleaned, openParen);
    if (closeParen === -1) {
      return {
        handled: true,
        ok: false,
        error: 'Falta cerrar el paréntesis de parámetros en CREATE FUNCTION.',
      };
    }
    const paramsRaw = cleaned.slice(openParen + 1, closeParen).trim();
    const params: Array<{ name: string; type: string }> = [];
    if (paramsRaw) {
      for (const rawPart of cb.splitTopLevelCommas(paramsRaw)) {
        const p = rawPart.trim();
        if (!p) continue;
        if (/^(out|inout)\s+/i.test(p)) {
          return {
            handled: true,
            ok: false,
            error:
              'ERROR 1064 (42000): Los parámetros de una función almacenada solo pueden ser de tipo IN (no OUT ni INOUT).',
          };
        }
        const stripped = p.replace(/^in\s+/i, '');
        const pm = stripped.match(/^([`'"a-zA-Z0-9_]+)\s+([\s\S]+)$/);
        if (!pm) {
          return {
            handled: true,
            ok: false,
            error: `Parámetro inválido en CREATE FUNCTION: "${p}".`,
          };
        }
        params.push({ name: cleanIdent(pm[1]), type: pm[2].trim().toUpperCase() });
      }
    }

    const afterParams = cleaned.slice(closeParen + 1).trim();
    const returnsMatch = afterParams.match(/^returns\s+([a-zA-Z]+(?:\s*\([^)]*\))?)\s*([\s\S]+)$/i);
    if (!returnsMatch) {
      return {
        handled: true,
        ok: false,
        error: 'ERROR 1064 (42000): Falta la cláusula RETURNS tipo_dato en CREATE FUNCTION.',
      };
    }
    const returnType = returnsMatch[1].trim().toUpperCase();
    const restAfterReturns = returnsMatch[2].trim();

    const beginIdx = restAfterReturns.search(/\bbegin\b/i);
    const returnIdx = restAfterReturns.search(/\breturn\b/i);
    let attrsRaw = '';
    let body = '';
    if (beginIdx !== -1 && (returnIdx === -1 || beginIdx < returnIdx)) {
      attrsRaw = restAfterReturns.slice(0, beginIdx).trim();
      body = extractBeginEndBody(restAfterReturns.slice(beginIdx));
    } else if (returnIdx !== -1) {
      attrsRaw = restAfterReturns.slice(0, returnIdx).trim();
      body = restAfterReturns.slice(returnIdx).trim();
    } else {
      return {
        handled: true,
        ok: false,
        error: 'ERROR 1320 (42000): No se encontró ninguna sentencia RETURN en CREATE FUNCTION.',
      };
    }

    if (!/\breturn\b/i.test(body)) {
      return {
        handled: true,
        ok: false,
        error: 'ERROR 1320 (42000): Toda función almacenada debe incluir al menos una sentencia RETURN.',
      };
    }

    const attrs = parseCharacteristics(attrsRaw);
    const now = formatNowMysqlTimestamp();
    session.functions[fnName] = {
      name: fnName,
      params,
      returnType,
      body,
      comment: attrs.comment,
      sqlSecurity: attrs.sqlSecurity,
      dataAccess: attrs.dataAccess,
      deterministic: attrs.deterministic,
      definer: 'root@localhost',
      created: now,
      lastAltered: now,
    };

    return {
      handled: true,
      ok: true,
      kind: 'info',
      message: `Query OK, 0 rows affected · Función "${fnName}" creada.`,
      columns: [],
      rows: [],
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // DROP FUNCTION [IF EXISTS]
  // -------------------------------------------------------------------------
  const dropFnMatch = cleaned.match(
    /^drop\s+function\s+(?:(if\s+exists)\s+)?([`'"a-zA-Z0-9_.]+)$/i
  );
  if (dropFnMatch) {
    const ifExists = Boolean(dropFnMatch[1]);
    const fnName = cleanIdent(dropFnMatch[2]);
    if (!session.functions[fnName]) {
      if (ifExists) {
        session.warnings = [
          {
            Level: 'Note',
            Code: 1305,
            Message: `FUNCTION tienda_mysql.${fnName} does not exist`,
          },
        ];
        return {
          handled: true,
          ok: true,
          kind: 'info',
          message: `Query OK, 0 rows affected, 1 warning (Note 1305: FUNCTION ${fnName} does not exist).`,
          columns: [],
          rows: [],
          normalizedQuery,
        };
      }
      return {
        handled: true,
        ok: false,
        error: `ERROR 1305 (42000): FUNCTION tienda_mysql.${fnName} does not exist.`,
      };
    }
    delete session.functions[fnName];
    session.warnings = [];
    return {
      handled: true,
      ok: true,
      kind: 'info',
      message: `Query OK, 0 rows affected · Función "${fnName}" eliminada.`,
      columns: [],
      rows: [],
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // SHOW FUNCTION STATUS [WHERE ...] [LIKE '...']
  // -------------------------------------------------------------------------
  const showFnStatusMatch = cleaned.match(
    /^show\s+function\s+status(?:\s+where\s+([\s\S]+)|\s+like\s+'((?:''|[^'])*)')?$/i
  );
  if (showFnStatusMatch) {
    const whereRaw = showFnStatusMatch[1]?.trim();
    const likePattern = showFnStatusMatch[2];
    let rows: SqlRow[] = Object.values(session.functions).map((f) => ({
      Db: 'tienda_mysql',
      Name: f.name,
      Type: 'FUNCTION',
      Definer: f.definer,
      Modified: f.lastAltered,
      Created: f.created,
      Security_type: f.sqlSecurity,
      Comment: f.comment,
    }));
    if (likePattern !== undefined) {
      rows = rows.filter((r) => cb.matchesSqlLike(String(r.Name), likePattern));
    }
    if (whereRaw) {
      rows = rows.filter((r) => {
        try {
          return cb.evaluateWhere(whereRaw, r, 'function_status', session);
        } catch {
          return false;
        }
      });
    }
    return {
      handled: true,
      ok: true,
      kind: 'rows',
      columns: ['Db', 'Name', 'Type', 'Definer', 'Modified', 'Created', 'Security_type', 'Comment'],
      rows,
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // SHOW CREATE FUNCTION
  // -------------------------------------------------------------------------
  const showCreateFnMatch = cleaned.match(/^show\s+create\s+function\s+([`'"a-zA-Z0-9_.]+)$/i);
  if (showCreateFnMatch) {
    const fnName = cleanIdent(showCreateFnMatch[1]);
    const fn = session.functions[fnName];
    if (!fn) {
      return {
        handled: true,
        ok: false,
        error: `ERROR 1305 (42000): FUNCTION ${fnName} does not exist.`,
      };
    }
    return {
      handled: true,
      ok: true,
      kind: 'rows',
      columns: [
        'Function',
        'sql_mode',
        'Create Function',
        'character_set_client',
        'collation_connection',
      ],
      rows: [
        {
          Function: fn.name,
          sql_mode: 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES',
          'Create Function': formatCreateFunctionSql(fn),
          character_set_client: 'utf8mb4',
          collation_connection: 'utf8mb4_0900_ai_ci',
        },
      ],
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // CREATE TRIGGER
  // -------------------------------------------------------------------------
  const createTrMatch = cleaned.match(
    /^create\s+trigger\s+([`'"a-zA-Z0-9_.]+)\s+(before|after)\s+(insert|update|delete)\s+on\s+([`'"a-zA-Z0-9_.]+)\s+for\s+each\s+row\s+([\s\S]+)$/i
  );
  if (createTrMatch) {
    const trName = cleanIdent(createTrMatch[1]);
    const timing = createTrMatch[2].toUpperCase() as 'BEFORE' | 'AFTER';
    const event = createTrMatch[3].toUpperCase() as 'INSERT' | 'UPDATE' | 'DELETE';
    const tableName = cleanIdent(createTrMatch[4]);
    const body = extractBeginEndBody(createTrMatch[5]);

    if (!session.schemas[tableName]) {
      return {
        handled: true,
        ok: false,
        error: `ERROR 1146 (42S02): Table 'tienda_mysql.${tableName}' doesn't exist.`,
      };
    }
    if (session.triggers[trName]) {
      return {
        handled: true,
        ok: false,
        error: `ERROR 1359 (HY000): Trigger already exists.`,
      };
    }

    const sameComboCount = Object.values(session.triggers).filter(
      (t) => t.table === tableName && t.timing === timing && t.event === event
    ).length;

    session.triggers[trName] = {
      name: trName,
      timing,
      event,
      table: tableName,
      body,
      order: sameComboCount + 1,
      definer: 'root@localhost',
      created: formatNowMysqlTimestamp(),
    };

    return {
      handled: true,
      ok: true,
      kind: 'info',
      message: `Query OK, 0 rows affected · Trigger "${trName}" (${timing} ${event} ON ${tableName}) creado.`,
      columns: [],
      rows: [],
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // DROP TRIGGER [IF EXISTS]
  // -------------------------------------------------------------------------
  const dropTrMatch = cleaned.match(
    /^drop\s+trigger\s+(?:(if\s+exists)\s+)?([`'"a-zA-Z0-9_.]+)$/i
  );
  if (dropTrMatch) {
    const ifExists = Boolean(dropTrMatch[1]);
    const trName = cleanIdent(dropTrMatch[2]);
    if (!session.triggers[trName]) {
      if (ifExists) {
        session.warnings = [
          {
            Level: 'Note',
            Code: 1360,
            Message: `Trigger does not exist`,
          },
        ];
        return {
          handled: true,
          ok: true,
          kind: 'info',
          message: `Query OK, 0 rows affected, 1 warning (Note 1360: Trigger "${trName}" does not exist).`,
          columns: [],
          rows: [],
          normalizedQuery,
        };
      }
      return {
        handled: true,
        ok: false,
        error: `ERROR 1360 (HY000): Trigger does not exist.`,
      };
    }
    delete session.triggers[trName];
    session.warnings = [];
    return {
      handled: true,
      ok: true,
      kind: 'info',
      message: `Query OK, 0 rows affected · Trigger "${trName}" eliminado.`,
      columns: [],
      rows: [],
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // SHOW TRIGGERS [WHERE ...] [LIKE '...']
  // -------------------------------------------------------------------------
  const showTrMatch = cleaned.match(
    /^show\s+triggers(?:\s+where\s+([\s\S]+)|\s+like\s+'((?:''|[^'])*)')?$/i
  );
  if (showTrMatch) {
    const whereRaw = showTrMatch[1]?.trim();
    const likePattern = showTrMatch[2];
    let rows: SqlRow[] = Object.values(session.triggers).map((t) => ({
      Trigger: t.name,
      Event: t.event,
      Table: t.table,
      Statement: `BEGIN ${t.body} END`,
      Timing: t.timing,
      Created: t.created,
      sql_mode: 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES',
      Definer: t.definer,
    }));
    if (likePattern !== undefined) {
      rows = rows.filter((r) => cb.matchesSqlLike(String(r.Table), likePattern));
    }
    if (whereRaw) {
      rows = rows.filter((r) => {
        try {
          return cb.evaluateWhere(whereRaw, r, 'triggers', session);
        } catch {
          return false;
        }
      });
    }
    return {
      handled: true,
      ok: true,
      kind: 'rows',
      columns: ['Trigger', 'Event', 'Table', 'Statement', 'Timing', 'Created', 'sql_mode', 'Definer'],
      rows,
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // SHOW CREATE TRIGGER
  // -------------------------------------------------------------------------
  const showCreateTrMatch = cleaned.match(/^show\s+create\s+trigger\s+([`'"a-zA-Z0-9_.]+)$/i);
  if (showCreateTrMatch) {
    const trName = cleanIdent(showCreateTrMatch[1]);
    const tr = session.triggers[trName];
    if (!tr) {
      return {
        handled: true,
        ok: false,
        error: `ERROR 1360 (HY000): Trigger does not exist.`,
      };
    }
    return {
      handled: true,
      ok: true,
      kind: 'rows',
      columns: [
        'Trigger',
        'sql_mode',
        'SQL Original Statement',
        'character_set_client',
        'collation_connection',
      ],
      rows: [
        {
          Trigger: tr.name,
          sql_mode: 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES',
          'SQL Original Statement': formatCreateTriggerSql(tr),
          character_set_client: 'utf8mb4',
          collation_connection: 'utf8mb4_0900_ai_ci',
        },
      ],
      normalizedQuery,
    };
  }

  return { handled: false };
}

export function dropTriggersForTable(session: DmlSession, tableName: string): void {
  const key = tableName.toLowerCase();
  for (const name of Object.keys(session.triggers)) {
    if (session.triggers[name].table === key) {
      delete session.triggers[name];
    }
  }
}
