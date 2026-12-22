import {
  formatNowMysqlTimestamp,
  type DmlProcParam,
  type DmlProcedureDef,
  type DmlSession,
} from './dmlSession';
import type { SqlPrimitive, SqlRow } from './tiendaDataset';
import type { DmlEngineCallbacks, DmlOutcome } from './dmlExecutor';

function cleanIdent(raw: string): string {
  return raw
    .trim()
    .replace(/^[`'"]+|[`'"]+$/g, '')
    .replace(/^tienda_mysql\./i, '')
    .toLowerCase();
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

function toSqlLiteral(val: SqlPrimitive): string {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : 'NULL';
  if (typeof val === 'boolean') return val ? '1' : '0';
  return `'${String(val).replace(/'/g, "''")}'`;
}

function parseParamsList(
  raw: string,
  splitTopLevelCommas: (s: string) => string[]
): DmlProcParam[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  const parts = splitTopLevelCommas(trimmed);
  const params: DmlProcParam[] = [];
  for (const part of parts) {
    const p = part.trim();
    if (!p) continue;
    const m = p.match(/^(?:(INOUT|OUT|IN)\s+)?([`'"a-zA-Z0-9_]+)\s+([\s\S]+)$/i);
    if (!m) continue;
    const modeRaw = (m[1] ?? 'IN').toUpperCase();
    const mode: 'IN' | 'OUT' | 'INOUT' =
      modeRaw === 'OUT' ? 'OUT' : modeRaw === 'INOUT' ? 'INOUT' : 'IN';
    params.push({
      mode,
      name: cleanIdent(m[2]),
      type: m[3].trim().toUpperCase(),
    });
  }
  return params;
}

function parseProcedureCharacteristics(raw: string): {
  comment: string;
  sqlSecurity: 'DEFINER' | 'INVOKER';
  dataAccess: 'CONTAINS SQL' | 'NO SQL' | 'READS SQL DATA' | 'MODIFIES SQL DATA';
  deterministic: boolean;
} {
  const commentMatch = raw.match(/\bcomment\s+'((?:''|[^'])*)'|\bcomment\s+"((?:""|[^"])*)"/i);
  const comment = commentMatch ? (commentMatch[1] ?? commentMatch[2] ?? '') : '';
  const secMatch = raw.match(/\bsql\s+security\s+(definer|invoker)\b/i);
  const sqlSecurity: 'DEFINER' | 'INVOKER' =
    secMatch?.[1].toUpperCase() === 'INVOKER' ? 'INVOKER' : 'DEFINER';
  let dataAccess: DmlProcedureDef['dataAccess'] = 'CONTAINS SQL';
  if (/\breads\s+sql\s+data\b/i.test(raw)) dataAccess = 'READS SQL DATA';
  else if (/\bmodifies\s+sql\s+data\b/i.test(raw)) dataAccess = 'MODIFIES SQL DATA';
  else if (/\bno\s+sql\b/i.test(raw)) dataAccess = 'NO SQL';
  const deterministic =
    /\bdeterministic\b/i.test(raw) && !/\bnot\s+deterministic\b/i.test(raw);
  return { comment, sqlSecurity, dataAccess, deterministic };
}

function formatCreateProcedureSql(proc: DmlProcedureDef): string {
  const paramsStr = proc.params
    .map((p) => `${p.mode} ${p.name} ${p.type}`)
    .join(', ');
  const attrs: string[] = [];
  if (proc.comment) attrs.push(`COMMENT '${proc.comment.replace(/'/g, "''")}'`);
  if (proc.deterministic) attrs.push('DETERMINISTIC');
  if (proc.dataAccess !== 'CONTAINS SQL') attrs.push(proc.dataAccess);
  attrs.push(`SQL SECURITY ${proc.sqlSecurity}`);
  return `CREATE DEFINER=${proc.definer} PROCEDURE \`${proc.name}\`(${paramsStr})\n${attrs.join('\n')}\nBEGIN\n${proc.body}\nEND`;
}

/**
 * Splits a procedural block body into top-level statements separated by `;`,
 * keeping nested `BEGIN...END`, `IF...END IF`, `CASE...END CASE`, `WHILE...END WHILE` intact.
 */
function splitProceduralStatements(body: string): string[] {
  const tokens: Array<{ word: string; start: number; end: number }> = [];
  let inSingle = false;
  let inDouble = false;
  let i = 0;
  const len = body.length;

  const statements: string[] = [];
  let stmtStart = 0;
  let blockDepth = 0;
  let pendingEndModifier = false;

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
        const prevWord = tokens.length > 0 ? tokens[tokens.length - 1].word : '';
        tokens.push({ word, start: i, end });

        if (pendingEndModifier) {
          // END IF / END CASE / END WHILE closes a compound statement
          if (word === 'IF' || word === 'CASE' || word === 'WHILE') {
            blockDepth = Math.max(0, blockDepth - 1);
          }
          pendingEndModifier = false;
        } else if (word === 'BEGIN') {
          blockDepth += 1;
        } else if (word === 'IF' && body.slice(end).trimStart()[0] !== '(') {
          // Distinguish IF statement from IF(...) function call
          blockDepth += 1;
        } else if (word === 'CASE') {
          blockDepth += 1;
        } else if (word === 'WHILE') {
          blockDepth += 1;
        } else if (word === 'END') {
          // Check next keyword to see if it's END IF / END CASE / END WHILE
          let look = end;
          while (look < len && /\s/.test(body[look])) look += 1;
          const next = /[a-zA-Z_]/.test(body[look] ?? '') ? readWord(look).word : '';
          if (next === 'IF' || next === 'CASE' || next === 'WHILE') {
            pendingEndModifier = true;
          } else {
            // Standalone END closes BEGIN or CASE expression
            blockDepth = Math.max(0, blockDepth - 1);
          }
        }
        // Avoid double-counting `ELSE IF` or `END IF` (END IF already handled above)
        void prevWord;
        i = end;
        continue;
      }
      if (ch === ';' && blockDepth === 0) {
        const s = body.slice(stmtStart, i).trim();
        if (s) statements.push(s);
        stmtStart = i + 1;
        tokens.length = 0;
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

/**
 * Splits an IF/ELSEIF/ELSE/END IF statement into branches at depth 0.
 */
function parseIfBranches(stmt: string): {
  branches: Array<{ cond: string | null; body: string }>;
} | null {
  const m = stmt.match(/^if\s+([\s\S]+?)\s+then\s+([\s\S]*)\bend\s+if$/i);
  if (!m) return null;

  // Walk the statement tracking compound depth to find top-level ELSEIF / ELSE
  const len = stmt.length;
  let i = 0;
  let inSingle = false;
  let inDouble = false;
  let depth = 0;

  const readWord = (pos: number): { word: string; end: number } => {
    let e = pos;
    while (e < len && /[a-zA-Z0-9_]/.test(stmt[e])) e += 1;
    return { word: stmt.slice(pos, e).toUpperCase(), end: e };
  };

  interface Marker {
    kind: 'IF' | 'ELSEIF' | 'ELSE' | 'ENDIF';
    start: number;
    end: number;
  }
  const markers: Marker[] = [];
  let pendingEnd = false;

  while (i < len) {
    const ch = stmt[i];
    if (!inSingle && !inDouble) {
      if (ch === "'") { inSingle = true; i += 1; continue; }
      if (ch === '"') { inDouble = true; i += 1; continue; }
      if (/[a-zA-Z_]/.test(ch)) {
        const { word, end } = readWord(i);
        if (pendingEnd) {
          if (word === 'IF' || word === 'CASE' || word === 'WHILE') {
            depth -= 1;
            if (depth === 0 && word === 'IF') {
              markers.push({ kind: 'ENDIF', start: i - 4, end });
            }
          }
          pendingEnd = false;
        } else if (word === 'BEGIN') {
          depth += 1;
        } else if (word === 'IF' && stmt.slice(end).trimStart()[0] !== '(') {
          if (depth === 0) markers.push({ kind: 'IF', start: i, end });
          depth += 1;
        } else if (word === 'CASE' || word === 'WHILE') {
          depth += 1;
        } else if (word === 'ELSEIF' && depth === 1) {
          markers.push({ kind: 'ELSEIF', start: i, end });
        } else if (word === 'ELSE' && depth === 1) {
          markers.push({ kind: 'ELSE', start: i, end });
        } else if (word === 'END') {
          let look = end;
          while (look < len && /\s/.test(stmt[look])) look += 1;
          const next = /[a-zA-Z_]/.test(stmt[look] ?? '') ? readWord(look).word : '';
          if (next === 'IF' || next === 'CASE' || next === 'WHILE') {
            pendingEnd = true;
          } else {
            depth = Math.max(0, depth - 1);
          }
        }
        i = end;
        continue;
      }
    } else if (inSingle) {
      if (ch === "'" && stmt[i + 1] === "'") { i += 2; continue; }
      if (ch === "'") inSingle = false;
    } else if (inDouble) {
      if (ch === '"' && stmt[i + 1] === '"') { i += 2; continue; }
      if (ch === '"') inDouble = false;
    }
    i += 1;
  }

  const branches: Array<{ cond: string | null; body: string }> = [];
  for (let k = 0; k < markers.length; k += 1) {
    const mk = markers[k];
    if (mk.kind === 'ENDIF') break;
    const nextStart = markers[k + 1]?.start ?? len;
    const chunk = stmt.slice(mk.end, nextStart).trim();
    if (mk.kind === 'IF' || mk.kind === 'ELSEIF') {
      const thenIdx = findTopLevelThen(chunk);
      if (thenIdx === -1) return null;
      branches.push({
        cond: chunk.slice(0, thenIdx).trim(),
        body: chunk.slice(thenIdx + 4).trim(),
      });
    } else if (mk.kind === 'ELSE') {
      branches.push({ cond: null, body: chunk });
    }
  }
  return { branches };
}

function findTopLevelThen(input: string): number {
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (!inSingle && !inDouble) {
      if (ch === "'") inSingle = true;
      else if (ch === '"') inDouble = true;
      else if (ch === '(') depth += 1;
      else if (ch === ')') depth = Math.max(0, depth - 1);
      else if (depth === 0) {
        const prev = i === 0 ? ' ' : input[i - 1];
        const next = input[i + 4] ?? ' ';
        if (
          !/[a-zA-Z0-9_]/.test(prev) &&
          !/[a-zA-Z0-9_]/.test(next) &&
          input.slice(i, i + 4).toUpperCase() === 'THEN'
        ) {
          return i;
        }
      }
    } else if (inSingle) {
      if (ch === "'" && input[i + 1] === "'") i += 1;
      else if (ch === "'") inSingle = false;
    } else if (inDouble) {
      if (ch === '"' && input[i + 1] === '"') i += 1;
      else if (ch === '"') inDouble = false;
    }
  }
  return -1;
}

/**
 * Replaces references to local procedure variables / parameters (and @session vars)
 * with SQL literal values, skipping string literals and identifiers prefixed with `.`.
 * Never replaces variable names that appear immediately before `=` in SET/column lists
 * when callers protect them separately.
 */
function substituteVarsInSql(
  sql: string,
  lookup: (name: string) => { found: boolean; value: SqlPrimitive },
  options?: { protectColumnNames?: Set<string> }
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
      if (ch === '@' && /[a-zA-Z_]/.test(sql[i + 1] ?? '')) {
        let e = i + 1;
        while (e < len && /[a-zA-Z0-9_]/.test(sql[e])) e += 1;
        const varName = sql.slice(i, e).toLowerCase();
        const hit = lookup(varName);
        if (hit.found) {
          out += toSqlLiteral(hit.value);
          i = e;
          continue;
        }
      }
      if (/[a-zA-Z_]/.test(ch)) {
        let e = i + 1;
        while (e < len && /[a-zA-Z0-9_]/.test(sql[e])) e += 1;
        const word = sql.slice(i, e);
        const lower = word.toLowerCase();
        const prevChar = i > 0 ? sql[i - 1] : ' ';
        // Skip qualified column names (e.g. p.precio), aliases after AS, function calls foo(
        let look = e;
        while (look < len && /\s/.test(sql[look])) look += 1;
        const nextChar = sql[look] ?? '';
        const isQualified = prevChar === '.';
        const isFuncCall = nextChar === '(';
        const isProtected = options?.protectColumnNames?.has(lower) ?? false;

        // Also skip right after `AS `
        const beforeSlice = sql.slice(Math.max(0, i - 6), i).toUpperCase();
        const isAfterAs = /\bAS\s+$/.test(beforeSlice);

        if (!isQualified && !isFuncCall && !isProtected && !isAfterAs) {
          const hit = lookup(lower);
          if (hit.found) {
            out += toSqlLiteral(hit.value);
            i = e;
            continue;
          }
        }
        out += word;
        i = e;
        continue;
      }
    } else if (inSingle) {
      out += ch;
      if (ch === "'" && sql[i + 1] === "'") {
        out += "'";
        i += 2;
        continue;
      }
      if (ch === "'") inSingle = false;
      i += 1;
      continue;
    } else if (inDouble) {
      out += ch;
      if (ch === '"' && sql[i + 1] === '"') {
        out += '"';
        i += 2;
        continue;
      }
      if (ch === '"') inDouble = false;
      i += 1;
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

function truthySql(val: SqlPrimitive): boolean {
  if (val === null || val === undefined) return false;
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val !== 0 && !Number.isNaN(val);
  return String(val) !== '' && String(val) !== '0';
}

export function executeProcedureStatement(
  statement: string,
  session: DmlSession,
  cb: DmlEngineCallbacks,
  dispatchNested: (stmt: string) => DmlOutcome
): DmlOutcome {
  const normalizedQuery = statement.replace(/\s+/g, ' ').trim();

  // -------------------------------------------------------------------------
  // SHOW PROCEDURE STATUS [WHERE Db = '...'] [\G]
  // -------------------------------------------------------------------------
  const showStatusMatch = normalizedQuery.match(
    /^show\s+procedure\s+status(?:\s+where\s+db\s*=\s*['"]([^'"]+)['"])?(?:\\G)?$/i
  );
  if (showStatusMatch) {
    const dbFilter = showStatusMatch[1]?.toLowerCase();
    const procs =
      !dbFilter || dbFilter === 'tienda_mysql'
        ? Object.values(session.procedures)
        : [];
    return {
      handled: true,
      ok: true,
      kind: 'rows',
      columns: ['Db', 'Name', 'Type', 'Definer', 'Security_type', 'Comment'],
      rows: procs.map((p) => ({
        Db: 'tienda_mysql',
        Name: p.name,
        Type: 'PROCEDURE',
        Definer: p.definer,
        Security_type: p.sqlSecurity,
        Comment: p.comment,
      })),
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // SHOW CREATE PROCEDURE name [\G]
  // -------------------------------------------------------------------------
  const showCreateProcMatch = normalizedQuery.match(
    /^show\s+create\s+procedure\s+([`'"a-zA-Z0-9_.]+)(?:\\G)?$/i
  );
  if (showCreateProcMatch) {
    const procName = cleanIdent(showCreateProcMatch[1]);
    const proc = session.procedures[procName];
    if (!proc) {
      return {
        handled: true,
        ok: false,
        error: `ERROR 1305 (42000): PROCEDURE tienda_mysql.${procName} does not exist.`,
      };
    }
    return {
      handled: true,
      ok: true,
      kind: 'rows',
      columns: ['Procedure', 'Create Procedure'],
      rows: [
        {
          Procedure: proc.name,
          'Create Procedure': formatCreateProcedureSql(proc),
        },
      ],
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // SHOW GRANTS [FOR ...]
  // -------------------------------------------------------------------------
  if (/^show\s+grants(?:\s+for\s+[\s\S]+)?$/i.test(normalizedQuery)) {
    return {
      handled: true,
      ok: true,
      kind: 'rows',
      columns: ['Grants for alumno@localhost'],
      rows: [
        {
          'Grants for alumno@localhost':
            'GRANT ALL PRIVILEGES ON `tienda_mysql`.* TO `alumno`@`localhost`',
        },
      ],
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // SET @var = expr [, @var2 = expr2, ...]
  // -------------------------------------------------------------------------
  if (/^set\s+@/i.test(normalizedQuery)) {
    const rawAssignments = normalizedQuery.slice(3).trim();
    const parts = cb.splitTopLevelCommas(rawAssignments);
    for (const part of parts) {
      const m = part.match(/^@([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*([\s\S]+)$/);
      if (!m) {
        return {
          handled: true,
          ok: false,
          error: `Sintaxis inválida en SET: "${part}".`,
          hint: 'Ejemplo: SET @mi_precio = 1299.99;',
        };
      }
      const varName = m[1].toLowerCase();
      const rawExpr = m[2].trim();
      const substituted = substituteVarsInSql(rawExpr, (name) => {
        if (name.startsWith('@')) {
          const key = name.slice(1).toLowerCase();
          return { found: true, value: session.sessionVars[key] ?? null };
        }
        return { found: false, value: null };
      });
      try {
        session.sessionVars[varName] = cb.evaluateExpr(substituted, null, null, session);
      } catch (err) {
        return {
          handled: true,
          ok: false,
          error: err instanceof Error ? err.message : 'Error evaluando SET @variable.',
        };
      }
    }
    return {
      handled: true,
      ok: true,
      kind: 'info',
      message: 'Query OK, 0 rows affected',
      columns: [],
      rows: [],
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // SELECT @var := expr [FROM ...]
  // -------------------------------------------------------------------------
  const selectAssignMatch = statement
    .trim()
    .match(/^select\s+@([a-zA-Z_][a-zA-Z0-9_]*)\s*:=\s*([\s\S]+)$/i);
  if (selectAssignMatch) {
    const varName = selectAssignMatch[1].toLowerCase();
    const rest = selectAssignMatch[2].trim();
    const rewriteSql = `SELECT ${rest}`;
    const res = cb.executeSelect(rewriteSql, session);
    if (!res.ok || !res.columns || !res.rows) {
      return {
        handled: true,
        ok: false,
        error: res.error ?? 'Error en SELECT @var := ...',
        hint: res.hint,
      };
    }
    const col0 = res.columns[0];
    const lastVal =
      res.rows.length > 0 ? res.rows[res.rows.length - 1][col0] ?? null : null;
    session.sessionVars[varName] = lastVal;
    return {
      handled: true,
      ok: true,
      kind: 'rows',
      columns: [`@${varName} := ${col0}`],
      rows: res.rows.map((r) => ({ [`@${varName} := ${col0}`]: r[col0] })),
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // CREATE PROCEDURE name(params) [characteristics] BEGIN ... END
  // -------------------------------------------------------------------------
  const createProcHeader = statement
    .trim()
    .match(/^create\s+(?:definer\s*=\s*\S+\s+)?procedure\s+([`'"a-zA-Z0-9_.]+)\s*\(/i);
  if (createProcHeader) {
    const procName = cleanIdent(createProcHeader[1]);
    if (session.procedures[procName]) {
      return {
        handled: true,
        ok: false,
        error: `ERROR 1304 (42000): PROCEDURE ${procName} already exists.`,
        hint: `Usá DROP PROCEDURE IF EXISTS ${procName}; antes de volver a crearlo.`,
      };
    }
    const openIdx = statement.indexOf('(');
    const closeIdx = openIdx !== -1 ? findMatchingParen(statement, openIdx) : -1;
    if (closeIdx === -1) {
      return {
        handled: true,
        ok: false,
        error: 'Falta cerrar el paréntesis de parámetros en CREATE PROCEDURE.',
      };
    }
    const paramsRaw = statement.slice(openIdx + 1, closeIdx);
    const afterParams = statement.slice(closeIdx + 1).trim();
    const beginMatch = afterParams.match(/\bbegin\b/i);
    if (!beginMatch || beginMatch.index === undefined) {
      return {
        handled: true,
        ok: false,
        error: 'El cuerpo de CREATE PROCEDURE debe ir entre BEGIN y END.',
        hint: '¿Usaste DELIMITER // antes de CREATE PROCEDURE y END // al final?',
      };
    }
    const charsRaw = afterParams.slice(0, beginMatch.index).trim();
    const fromBegin = afterParams.slice(beginMatch.index + 5);
    const endMatch = fromBegin.match(/\bend\s*;?\s*$/i);
    if (!endMatch || endMatch.index === undefined) {
      return {
        handled: true,
        ok: false,
        error: 'Falta la palabra clave END al final del procedimiento.',
        hint: 'En procedimientos con múltiples ";", envolvé la definición con DELIMITER // ... END // DELIMITER ;',
      };
    }
    const body = fromBegin.slice(0, endMatch.index).trim();
    const params = parseParamsList(paramsRaw, cb.splitTopLevelCommas);
    const attrs = parseProcedureCharacteristics(charsRaw);
    const now = formatNowMysqlTimestamp();
    session.procedures[procName] = {
      name: procName,
      params,
      body,
      comment: attrs.comment,
      sqlSecurity: attrs.sqlSecurity,
      dataAccess: attrs.dataAccess,
      deterministic: attrs.deterministic,
      definer: '`alumno`@`localhost`',
      created: now,
      lastAltered: now,
    };
    session.warnings = [];
    return {
      handled: true,
      ok: true,
      kind: 'info',
      message: `Query OK, 0 rows affected · Procedimiento "${procName}" creado correctamente.`,
      columns: [],
      rows: [],
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // ALTER PROCEDURE name [COMMENT ...] [SQL SECURITY ...] [READS SQL DATA...]
  // -------------------------------------------------------------------------
  const alterProcMatch = statement
    .trim()
    .match(/^alter\s+procedure\s+([`'"a-zA-Z0-9_.]+)\s+([\s\S]+)$/i);
  if (alterProcMatch) {
    const procName = cleanIdent(alterProcMatch[1]);
    const proc = session.procedures[procName];
    if (!proc) {
      return {
        handled: true,
        ok: false,
        error: `ERROR 1305 (42000): PROCEDURE tienda_mysql.${procName} does not exist.`,
      };
    }
    const opts = alterProcMatch[2].trim();
    const changes: string[] = [];
    const commentMatch = opts.match(/\bcomment\s+'((?:''|[^'])*)'|\bcomment\s+"((?:""|[^"])*)"/i);
    if (commentMatch) {
      proc.comment = commentMatch[1] ?? commentMatch[2] ?? '';
      changes.push('COMMENT');
    }
    const secMatch = opts.match(/\bsql\s+security\s+(definer|invoker)\b/i);
    if (secMatch) {
      proc.sqlSecurity =
        secMatch[1].toUpperCase() === 'INVOKER' ? 'INVOKER' : 'DEFINER';
      changes.push(`SQL SECURITY ${proc.sqlSecurity}`);
    }
    if (/\breads\s+sql\s+data\b/i.test(opts)) {
      proc.dataAccess = 'READS SQL DATA';
      changes.push('READS SQL DATA');
    } else if (/\bmodifies\s+sql\s+data\b/i.test(opts)) {
      proc.dataAccess = 'MODIFIES SQL DATA';
      changes.push('MODIFIES SQL DATA');
    } else if (/\bno\s+sql\b/i.test(opts)) {
      proc.dataAccess = 'NO SQL';
      changes.push('NO SQL');
    } else if (/\bcontains\s+sql\b/i.test(opts)) {
      proc.dataAccess = 'CONTAINS SQL';
      changes.push('CONTAINS SQL');
    }
    proc.lastAltered = formatNowMysqlTimestamp();
    session.warnings = [];
    return {
      handled: true,
      ok: true,
      kind: 'info',
      message: `Query OK, 0 rows affected · Procedimiento "${procName}" modificado (${changes.join(', ') || 'sin cambios'}).`,
      columns: [],
      rows: [],
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // DROP PROCEDURE [IF EXISTS] name
  // -------------------------------------------------------------------------
  const dropProcMatch = normalizedQuery.match(
    /^drop\s+procedure\s+(if\s+exists\s+)?([`'"a-zA-Z0-9_.]+)$/i
  );
  if (dropProcMatch) {
    const ifExists = Boolean(dropProcMatch[1]);
    const procName = cleanIdent(dropProcMatch[2]);
    if (!session.procedures[procName]) {
      if (ifExists) {
        session.warnings = [
          {
            Level: 'Note',
            Code: 1305,
            Message: `PROCEDURE tienda_mysql.${procName} does not exist`,
          },
        ];
        return {
          handled: true,
          ok: true,
          kind: 'info',
          message: `Query OK, 0 rows affected, 1 warning · Note 1305 (consultá SHOW WARNINGS;).`,
          columns: [],
          rows: [],
          normalizedQuery,
        };
      }
      return {
        handled: true,
        ok: false,
        error: `ERROR 1305 (42000): PROCEDURE tienda_mysql.${procName} does not exist.`,
        hint: `Usá DROP PROCEDURE IF EXISTS ${procName}; para evitar el error si no existe.`,
      };
    }
    delete session.procedures[procName];
    session.warnings = [];
    return {
      handled: true,
      ok: true,
      kind: 'info',
      message: `Query OK, 0 rows affected · Procedimiento "${procName}" eliminado.`,
      columns: [],
      rows: [],
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // CALL name([args...])
  // -------------------------------------------------------------------------
  const callMatch = statement
    .trim()
    .match(/^call\s+([`'"a-zA-Z0-9_.]+)\s*(?:\(([\s\S]*)\))?$/i);
  if (callMatch) {
    const procName = cleanIdent(callMatch[1]);
    const proc = session.procedures[procName];
    if (!proc) {
      return {
        handled: true,
        ok: false,
        error: `ERROR 1305 (42000): PROCEDURE tienda_mysql.${procName} does not exist.`,
      };
    }
    const rawArgs = (callMatch[2] ?? '').trim();
    const argExprs = rawArgs ? cb.splitTopLevelCommas(rawArgs) : [];
    if (argExprs.length !== proc.params.length) {
      return {
        handled: true,
        ok: false,
        error: `ERROR 1318 (42000): Incorrect number of arguments for PROCEDURE tienda_mysql.${procName}; expected ${proc.params.length}, got ${argExprs.length}.`,
      };
    }

    // Scope stack (bottom frame holds params)
    const scopeStack: Array<Record<string, SqlPrimitive>> = [{}];
    const outBindings: Array<{ paramName: string; sessionVar: string }> = [];

    for (let i = 0; i < proc.params.length; i += 1) {
      const p = proc.params[i];
      const argRaw = argExprs[i].trim();
      if (p.mode === 'OUT' || p.mode === 'INOUT') {
        const vm = argRaw.match(/^@([a-zA-Z_][a-zA-Z0-9_]*)$/);
        if (!vm) {
          return {
            handled: true,
            ok: false,
            error: `ERROR 1414 (42000): OUT or INOUT argument ${i + 1} for routine tienda_mysql.${procName} is not a variable.`,
            hint: 'Pasá una variable de sesión con prefijo @ (por ejemplo @total).',
          };
        }
        const sv = vm[1].toLowerCase();
        outBindings.push({ paramName: p.name, sessionVar: sv });
        scopeStack[0][p.name] =
          p.mode === 'OUT' ? null : (session.sessionVars[sv] ?? null);
      } else {
        const sub = substituteVarsInSql(argRaw, (name) => {
          if (name.startsWith('@')) {
            return {
              found: true,
              value: session.sessionVars[name.slice(1).toLowerCase()] ?? null,
            };
          }
          return { found: false, value: null };
        });
        try {
          scopeStack[0][p.name] = cb.evaluateExpr(sub, null, null, session);
        } catch (err) {
          return {
            handled: true,
            ok: false,
            error: err instanceof Error ? err.message : `Error evaluando argumento ${i + 1}.`,
          };
        }
      }
    }

    const lookupVar = (name: string): { found: boolean; value: SqlPrimitive } => {
      if (name.startsWith('@')) {
        const sv = name.slice(1).toLowerCase();
        return { found: true, value: session.sessionVars[sv] ?? null };
      }
      const lower = name.toLowerCase();
      for (let s = scopeStack.length - 1; s >= 0; s -= 1) {
        if (Object.prototype.hasOwnProperty.call(scopeStack[s], lower)) {
          return { found: true, value: scopeStack[s][lower] };
        }
      }
      return { found: false, value: null };
    };

    const assignVar = (name: string, val: SqlPrimitive) => {
      const trimmed = name.trim().toLowerCase();
      if (trimmed.startsWith('@')) {
        session.sessionVars[trimmed.slice(1)] = val;
        return;
      }
      for (let s = scopeStack.length - 1; s >= 0; s -= 1) {
        if (Object.prototype.hasOwnProperty.call(scopeStack[s], trimmed)) {
          scopeStack[s][trimmed] = val;
          return;
        }
      }
      scopeStack[scopeStack.length - 1][trimmed] = val;
    };

    const evalProcExpr = (expr: string): SqlPrimitive => {
      const sub = substituteVarsInSql(expr, lookupVar);
      return cb.evaluateExpr(sub, null, null, session);
    };

    const lastRowsRef: { current: { columns: string[]; rows: SqlRow[] } | null } = {
      current: null,
    };
    let selectResultCount = 0;
    let loopCounter = 0;
    const MAX_LOOP_ITERS = 5000;

    const runBlock = (blockBody: string): { ok: true } | { ok: false; error: string; hint?: string } => {
      const stmts = splitProceduralStatements(blockBody);
      for (const rawStmt of stmts) {
        const st = rawStmt.trim();
        if (!st) continue;

        // Nested BEGIN ... END
        const beginEndMatch = st.match(/^begin\s+([\s\S]*)\bend$/i);
        if (beginEndMatch) {
          scopeStack.push({});
          try {
            const r = runBlock(beginEndMatch[1]);
            if (!r.ok) return r;
          } finally {
            scopeStack.pop();
          }
          continue;
        }

        // DECLARE v1, v2 TYPE [DEFAULT expr]
        const declMatch = st.match(
          /^declare\s+([a-zA-Z0-9_,\s]+?)\s+(?:int|integer|bigint|tinyint|smallint|decimal(?:\s*\([^)]*\))?|float|double|varchar(?:\s*\([^)]*\))?|char(?:\s*\([^)]*\))?|text|boolean|bool|date|datetime|timestamp)(?:\s+default\s+([\s\S]+))?$/i
        );
        if (declMatch) {
          const names = declMatch[1]
            .split(',')
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean);
          let initVal: SqlPrimitive = null;
          if (declMatch[2]) {
            try {
              initVal = evalProcExpr(declMatch[2].trim());
            } catch (err) {
              return {
                ok: false,
                error: err instanceof Error ? err.message : 'Error en DEFAULT de DECLARE.',
              };
            }
          }
          const top = scopeStack[scopeStack.length - 1];
          for (const n of names) top[n] = initVal;
          continue;
        }

        // Skip cursor/handler declarations gracefully if encountered
        if (/^declare\s+/i.test(st)) {
          continue;
        }

        // SET v1 = expr1, v2 = expr2
        if (/^set\s+/i.test(st) && !/^set\s+(?:@@)?(?:session\.)?(?:sql_safe_updates|foreign_key_checks)\b/i.test(st)) {
          const rawSet = st.slice(3).trim();
          const assignments = cb.splitTopLevelCommas(rawSet);
          for (const a of assignments) {
            const eqIdx = a.indexOf('=');
            if (eqIdx === -1) {
              return { ok: false, error: `Asignación SET inválida: "${a}".` };
            }
            const varName = a.slice(0, eqIdx).trim();
            const expr = a.slice(eqIdx + 1).trim();
            try {
              const val = evalProcExpr(expr);
              assignVar(varName, val);
            } catch (err) {
              return {
                ok: false,
                error: err instanceof Error ? err.message : `Error evaluando SET ${varName}.`,
              };
            }
          }
          continue;
        }

        // IF ... THEN ... ELSEIF ... ELSE ... END IF
        if (/^if\b/i.test(st) && /\bend\s+if$/i.test(st)) {
          const parsedIf = parseIfBranches(st);
          if (!parsedIf) {
            return { ok: false, error: `Sintaxis de IF inválida en procedimiento "${procName}".` };
          }
          for (const br of parsedIf.branches) {
            if (br.cond === null) {
              const r = runBlock(br.body);
              if (!r.ok) return r;
              break;
            }
            let condVal: SqlPrimitive;
            try {
              condVal = evalProcExpr(br.cond);
            } catch (err) {
              return {
                ok: false,
                error: err instanceof Error ? err.message : `Error evaluando condición IF "${br.cond}".`,
              };
            }
            if (truthySql(condVal)) {
              const r = runBlock(br.body);
              if (!r.ok) return r;
              break;
            }
          }
          continue;
        }

        // CASE [expr] WHEN ... THEN ... ELSE ... END CASE
        if (/^case\b/i.test(st) && /\bend\s+case$/i.test(st)) {
          const inner = st.replace(/^case\b/i, '').replace(/\bend\s+case$/i, '').trim();
          const firstWhen = cb.findTopLevelKeyword(inner, 'WHEN');
          if (firstWhen === -1) {
            return { ok: false, error: 'Falta WHEN en la sentencia CASE.' };
          }
          const subjectExpr = inner.slice(0, firstWhen).trim();
          const isSimple = subjectExpr.length > 0;
          let subjectVal: SqlPrimitive = null;
          if (isSimple) {
            try {
              subjectVal = evalProcExpr(subjectExpr);
            } catch (err) {
              return {
                ok: false,
                error: err instanceof Error ? err.message : 'Error evaluando expresión CASE.',
              };
            }
          }
          const branchesPart = inner.slice(firstWhen).trim();
          const segments: Array<{ kind: 'WHEN' | 'ELSE'; raw: string }> = [];
          let cursor = 0;
          while (cursor < branchesPart.length) {
            const sub = branchesPart.slice(cursor);
            const nextWhen = cb.findTopLevelKeyword(sub, 'WHEN');
            const nextElse = cb.findTopLevelKeyword(sub, 'ELSE');
            if (nextWhen === 0) {
              const after = sub.slice(4);
              const w2 = cb.findTopLevelKeyword(after, 'WHEN');
              const e2 = cb.findTopLevelKeyword(after, 'ELSE');
              let stop = after.length;
              if (w2 !== -1 && w2 < stop) stop = w2;
              if (e2 !== -1 && e2 < stop) stop = e2;
              segments.push({ kind: 'WHEN', raw: after.slice(0, stop).trim() });
              cursor += 4 + stop;
            } else if (nextElse === 0) {
              segments.push({ kind: 'ELSE', raw: sub.slice(4).trim() });
              break;
            } else {
              break;
            }
          }
          let matched = false;
          for (const seg of segments) {
            if (seg.kind === 'ELSE') {
              const r = runBlock(seg.raw);
              if (!r.ok) return r;
              matched = true;
              break;
            }
            const thenIdx = findTopLevelThen(seg.raw);
            if (thenIdx === -1) {
              return { ok: false, error: 'Falta THEN en WHEN de CASE.' };
            }
            const testExpr = seg.raw.slice(0, thenIdx).trim();
            const thenBody = seg.raw.slice(thenIdx + 4).trim();
            let hit = false;
            try {
              if (isSimple) {
                const candidate = evalProcExpr(testExpr);
                hit =
                  candidate !== null &&
                  subjectVal !== null &&
                  String(candidate).toLowerCase() === String(subjectVal).toLowerCase();
              } else {
                hit = truthySql(evalProcExpr(testExpr));
              }
            } catch (err) {
              return {
                ok: false,
                error: err instanceof Error ? err.message : 'Error evaluando WHEN en CASE.',
              };
            }
            if (hit) {
              const r = runBlock(thenBody);
              if (!r.ok) return r;
              matched = true;
              break;
            }
          }
          if (!matched) {
            return {
              ok: false,
              error: 'ERROR 1339 (20000): Case not found for CASE statement.',
              hint: 'Agregá una cláusula ELSE al final de tu sentencia CASE.',
            };
          }
          continue;
        }

        // [label:] WHILE cond DO ... END WHILE [label]
        const whileMatch = st.match(
          /^(?:[a-zA-Z_][a-zA-Z0-9_]*\s*:\s*)?while\s+([\s\S]+?)\s+do\s+([\s\S]*)\bend\s+while(?:\s+[a-zA-Z_][a-zA-Z0-9_]*)?$/i
        );
        if (whileMatch) {
          const condExpr = whileMatch[1].trim();
          const loopBody = whileMatch[2].trim();
          while (true) {
            let condVal: SqlPrimitive;
            try {
              condVal = evalProcExpr(condExpr);
            } catch (err) {
              return {
                ok: false,
                error: err instanceof Error ? err.message : `Error en condición WHILE "${condExpr}".`,
              };
            }
            if (!truthySql(condVal)) break;
            loopCounter += 1;
            if (loopCounter > MAX_LOOP_ITERS) {
              return {
                ok: false,
                error: `Bucle WHILE detenido tras ${MAX_LOOP_ITERS} iteraciones (posible bucle infinito).`,
              };
            }
            const r = runBlock(loopBody);
            if (!r.ok) return r;
          }
          continue;
        }

        // SELECT cols INTO v1, v2 FROM ...
        const selectIntoIdx = cb.findTopLevelKeyword(st, 'INTO');
        if (/^select\b/i.test(st) && selectIntoIdx !== -1) {
          const beforeInto = st.slice(0, selectIntoIdx).trim();
          const afterInto = st.slice(selectIntoIdx + 4).trim();
          const fromIdx = cb.findTopLevelKeyword(afterInto, 'FROM');
          const varsRaw = fromIdx !== -1 ? afterInto.slice(0, fromIdx).trim() : afterInto;
          const fromRest = fromIdx !== -1 ? afterInto.slice(fromIdx).trim() : '';
          const varNames = varsRaw.split(',').map((s) => s.trim()).filter(Boolean);
          const querySql = substituteVarsInSql(
            `${beforeInto} ${fromRest}`.trim(),
            lookupVar
          );
          const res = cb.executeSelect(querySql, session);
          if (!res.ok || !res.columns || !res.rows) {
            return {
              ok: false,
              error: res.error ?? 'Error en SELECT ... INTO.',
              hint: res.hint,
            };
          }
          if (res.rows.length > 1) {
            return {
              ok: false,
              error: 'ERROR 1172 (42000): Result consisted of more than one row.',
            };
          }
          const row0 = res.rows[0] ?? null;
          for (let v = 0; v < varNames.length; v += 1) {
            const col = res.columns[v];
            assignVar(varNames[v], row0 && col ? (row0[col] ?? null) : null);
          }
          continue;
        }

        // Regular SQL statement (SELECT, INSERT, UPDATE, DELETE, CREATE/DROP TEMPORARY TABLE, CALL)
        const subSql = substituteVarsInSql(st, lookupVar);
        if (/^select\b/i.test(subSql)) {
          const res = cb.executeSelect(subSql, session);
          if (!res.ok || !res.columns || !res.rows) {
            return {
              ok: false,
              error: res.error ?? 'Error en SELECT dentro del procedimiento.',
              hint: res.hint,
            };
          }
          selectResultCount += 1;
          lastRowsRef.current = { columns: res.columns, rows: res.rows };
          continue;
        }
        const nested = dispatchNested(subSql);
        if (nested.handled && !nested.ok) {
          return { ok: false, error: nested.error, hint: nested.hint };
        }
      }
      return { ok: true };
    };

    const execOutcome = runBlock(proc.body);
    if (!execOutcome.ok) {
      return {
        handled: true,
        ok: false,
        error: execOutcome.error,
        hint: execOutcome.hint,
      };
    }

    // Write back OUT / INOUT parameters to session variables
    for (const bind of outBindings) {
      session.sessionVars[bind.sessionVar] = scopeStack[0][bind.paramName] ?? null;
    }

    const finalRows = lastRowsRef.current;
    if (finalRows) {
      return {
        handled: true,
        ok: true,
        kind: 'rows',
        message:
          selectResultCount > 1
            ? `${selectResultCount} conjuntos de resultados devueltos (mostrando el último).`
            : undefined,
        columns: finalRows.columns,
        rows: finalRows.rows,
        normalizedQuery,
      };
    }

    return {
      handled: true,
      ok: true,
      kind: 'info',
      message: `Query OK, 0 rows affected · Procedimiento "${procName}" ejecutado.`,
      columns: [],
      rows: [],
      normalizedQuery,
    };
  }

  return { handled: false };
}
