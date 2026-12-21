import {
  formatNowMysqlTimestamp,
  getReferencingForeignKeys,
  type DmlSession,
  type DmlTableSchema,
} from './dmlSession';
import type { SqlPrimitive, SqlRow } from './tiendaDataset';

export interface DmlEngineCallbacks {
  executeSelect: (sql: string, dmlSession: DmlSession) => {
    ok: boolean;
    kind?: 'rows' | 'info';
    columns?: string[];
    rows?: SqlRow[];
    error?: string;
    hint?: string;
  };
  evaluateExpr: (
    expr: string,
    row: SqlRow | null,
    tableName: string | null,
    dmlSession: DmlSession
  ) => SqlPrimitive;
  evaluateWhere: (
    whereExpr: string,
    row: SqlRow,
    tableName: string,
    dmlSession: DmlSession
  ) => boolean;
  compareOrderValues: (
    a: SqlPrimitive,
    b: SqlPrimitive,
    direction: 'ASC' | 'DESC'
  ) => number;
  splitTopLevelCommas: (input: string) => string[];
  findTopLevelKeyword: (input: string, keyword: string) => number;
  matchesSqlLike: (value: string, pattern: string) => boolean;
}

export interface DmlExecResult {
  handled: boolean;
  ok: true;
  kind: 'rows' | 'info';
  message?: string;
  columns: string[];
  rows: SqlRow[];
  normalizedQuery: string;
}

export interface DmlExecError {
  handled: boolean;
  ok: false;
  error: string;
  hint?: string;
}

export type DmlOutcome = DmlExecResult | DmlExecError | { handled: false };

function cleanIdent(raw: string): string {
  return raw
    .trim()
    .replace(/^[`'"]+|[`'"]+$/g, '')
    .replace(/^tienda_mysql\./i, '')
    .toLowerCase();
}

function findMatchingClose(input: string, openIdx: number): number {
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

function parseValuesTuples(rawValues: string): string[] | null {
  const tuples: string[] = [];
  let i = 0;
  const len = rawValues.length;
  while (i < len) {
    while (i < len && /[\s,]/.test(rawValues[i])) i += 1;
    if (i >= len) break;
    if (rawValues[i] !== '(') return null;
    const closeIdx = findMatchingClose(rawValues, i);
    if (closeIdx === -1) return null;
    tuples.push(rawValues.slice(i + 1, closeIdx).trim());
    i = closeIdx + 1;
  }
  return tuples;
}

function parseSetAssignments(
  rawSet: string,
  splitTopLevelCommas: (s: string) => string[]
): Array<{ col: string; expr: string }> | null {
  const parts = splitTopLevelCommas(rawSet);
  if (parts.length === 0) return null;
  const result: Array<{ col: string; expr: string }> = [];
  for (const part of parts) {
    let eqIdx = -1;
    let depth = 0;
    let inSingle = false;
    let inDouble = false;
    for (let i = 0; i < part.length; i += 1) {
      const ch = part[i];
      if (!inSingle && !inDouble) {
        if (ch === "'") inSingle = true;
        else if (ch === '"') inDouble = true;
        else if (ch === '(') depth += 1;
        else if (ch === ')') depth = Math.max(0, depth - 1);
        else if (ch === '=' && depth === 0) {
          eqIdx = i;
          break;
        }
      } else if (inSingle && ch === "'") {
        if (part[i + 1] === "'") i += 1;
        else inSingle = false;
      } else if (inDouble && ch === '"') {
        if (part[i + 1] === '"') i += 1;
        else inDouble = false;
      }
    }
    if (eqIdx === -1) return null;
    const col = cleanIdent(part.slice(0, eqIdx));
    const expr = part.slice(eqIdx + 1).trim();
    if (!col || !expr) return null;
    result.push({ col, expr });
  }
  return result;
}

function parseSimpleOrderBy(
  raw: string,
  splitTopLevelCommas: (s: string) => string[]
): Array<{ expr: string; direction: 'ASC' | 'DESC' }> {
  return splitTopLevelCommas(raw).map((item) => {
    const trimmed = item.trim();
    const m = trimmed.match(/^(.*?)\s+(asc|desc)$/i);
    if (m && m[1].trim()) {
      return {
        expr: m[1].trim(),
        direction: m[2].toUpperCase() === 'DESC' ? 'DESC' : 'ASC',
      };
    }
    return { expr: trimmed, direction: 'ASC' };
  });
}

function resolveDefault(
  schema: DmlTableSchema,
  col: string
): SqlPrimitive {
  const def = schema.defaults[col];
  if (def === 'CURRENT_TIMESTAMP') {
    return formatNowMysqlTimestamp();
  }
  if (def !== undefined) return def;
  return null;
}

function checkForeignKeysForRow(
  row: SqlRow,
  schema: DmlTableSchema,
  session: DmlSession
): { ok: true } | { ok: false; code: number; message: string } {
  if (!session.foreignKeyChecks) return { ok: true };
  for (const fk of schema.foreignKeys) {
    const val = row[fk.column];
    if (val === null || val === undefined) continue;
    const refRows = session.tables[fk.refTable] ?? [];
    const exists = refRows.some(
      (r) => String(r[fk.refColumn]) === String(val)
    );
    if (!exists) {
      return {
        ok: false,
        code: 1452,
        message: `ERROR 1452 (23000): Cannot add or update a child row: a foreign key constraint fails (\`${schema.name}\` REFERENCES \`${fk.refTable}\` (\`${fk.refColumn}\`) = ${val}).`,
      };
    }
  }
  return { ok: true };
}

function findUniqueOrPkConflict(
  row: SqlRow,
  existingRows: SqlRow[],
  schema: DmlTableSchema,
  ignoreRowIndex?: number
): { index: number; key: string; value: SqlPrimitive } | null {
  for (let i = 0; i < existingRows.length; i += 1) {
    if (ignoreRowIndex !== undefined && i === ignoreRowIndex) continue;
    const existing = existingRows[i];
    if (schema.primaryKey) {
      const pk = schema.primaryKey;
      const newVal = row[pk];
      if (newVal !== null && newVal !== undefined && existing[pk] === newVal) {
        return { index: i, key: 'PRIMARY', value: newVal };
      }
      if (
        newVal !== null &&
        newVal !== undefined &&
        String(existing[pk]) === String(newVal)
      ) {
        return { index: i, key: 'PRIMARY', value: newVal };
      }
    }
    for (const uq of schema.uniqueCols) {
      const newVal = row[uq];
      if (newVal === null || newVal === undefined) continue;
      if (
        existing[uq] !== null &&
        existing[uq] !== undefined &&
        String(existing[uq]).toLowerCase() === String(newVal).toLowerCase()
      ) {
        return { index: i, key: uq, value: newVal };
      }
    }
  }
  return null;
}

export function executeDmlStatement(
  statement: string,
  session: DmlSession,
  cb: DmlEngineCallbacks
): DmlOutcome {
  const normalizedQuery = statement.replace(/\s+/g, ' ').trim();
  const firstWord = normalizedQuery.split(/\s+/)[0]?.toLowerCase() ?? '';

  // -------------------------------------------------------------------------
  // SET sql_safe_updates = 0|1  /  SET FOREIGN_KEY_CHECKS = 0|1
  // -------------------------------------------------------------------------
  if (firstWord === 'set') {
    const safeMatch = normalizedQuery.match(
      /^set\s+(?:@@)?(?:session\.)?sql_safe_updates\s*=\s*(0|1|true|false|on|off)$/i
    );
    if (safeMatch) {
      const val = safeMatch[1].toLowerCase();
      session.safeUpdates = val === '1' || val === 'true' || val === 'on';
      return {
        handled: true,
        ok: true,
        kind: 'info',
        message: `Query OK, 0 rows affected · sql_safe_updates = ${session.safeUpdates ? 1 : 0}`,
        columns: [],
        rows: [],
        normalizedQuery,
      };
    }
    const fkMatch = normalizedQuery.match(
      /^set\s+(?:@@)?(?:session\.)?foreign_key_checks\s*=\s*(0|1|true|false|on|off)$/i
    );
    if (fkMatch) {
      const val = fkMatch[1].toLowerCase();
      session.foreignKeyChecks = val === '1' || val === 'true' || val === 'on';
      return {
        handled: true,
        ok: true,
        kind: 'info',
        message: `Query OK, 0 rows affected · FOREIGN_KEY_CHECKS = ${session.foreignKeyChecks ? 1 : 0}`,
        columns: [],
        rows: [],
        normalizedQuery,
      };
    }
    return {
      handled: true,
      ok: false,
      error: 'Variable SET no reconocida en este simulador.',
      hint: 'Variables disponibles: SET sql_safe_updates = 1; o SET FOREIGN_KEY_CHECKS = 0;',
    };
  }

  // -------------------------------------------------------------------------
  // SHOW WARNINGS
  // -------------------------------------------------------------------------
  if (/^show\s+warnings$/i.test(normalizedQuery)) {
    return {
      handled: true,
      ok: true,
      kind: 'rows',
      columns: ['Level', 'Code', 'Message'],
      rows: session.warnings.map((w) => ({
        Level: w.Level,
        Code: w.Code,
        Message: w.Message,
      })),
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // SHOW VARIABLES [LIKE '...']
  // -------------------------------------------------------------------------
  const showVarsMatch = normalizedQuery.match(
    /^show\s+variables(?:\s+like\s+['"]([^'"]+)['"])?$/i
  );
  if (showVarsMatch) {
    const vars: Array<{ Variable_name: string; Value: string }> = [
      { Variable_name: 'max_allowed_packet', Value: '67108864' },
      { Variable_name: 'sql_safe_updates', Value: session.safeUpdates ? 'ON' : 'OFF' },
      { Variable_name: 'foreign_key_checks', Value: session.foreignKeyChecks ? 'ON' : 'OFF' },
    ];
    const pattern = showVarsMatch[1];
    const filtered = pattern
      ? vars.filter((v) => cb.matchesSqlLike(v.Variable_name, pattern))
      : vars;
    return {
      handled: true,
      ok: true,
      kind: 'rows',
      columns: ['Variable_name', 'Value'],
      rows: filtered,
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // CREATE TABLE [IF NOT EXISTS] name (...)
  // -------------------------------------------------------------------------
  const createMatch = normalizedQuery.match(
    /^create\s+table\s+(if\s+not\s+exists\s+)?([`'"a-zA-Z0-9_.]+)\s*\(([\s\S]+)\)$/i
  );
  if (createMatch) {
    const ifNotExists = Boolean(createMatch[1]);
    const tableName = cleanIdent(createMatch[2]);
    const body = createMatch[3].trim();

    if (session.schemas[tableName]) {
      if (ifNotExists) {
        return {
          handled: true,
          ok: true,
          kind: 'info',
          message: `Query OK, 0 rows affected · La tabla "${tableName}" ya existe.`,
          columns: [],
          rows: [],
          normalizedQuery,
        };
      }
      return {
        handled: true,
        ok: false,
        error: `ERROR 1050 (42S01): Table '${tableName}' already exists.`,
      };
    }

    const colDefs = cb.splitTopLevelCommas(body);
    const columns: string[] = [];
    let primaryKey: string | null = null;
    let autoIncrementCol: string | null = null;
    const uniqueCols: string[] = [];
    const notNullCols: string[] = [];
    const defaults: Record<string, SqlPrimitive | 'CURRENT_TIMESTAMP'> = {};

    for (const rawDef of colDefs) {
      const def = rawDef.trim();
      if (/^primary\s+key/i.test(def)) {
        const m = def.match(/\(([^)]+)\)/);
        if (m) primaryKey = cleanIdent(m[1].split(',')[0]);
        continue;
      }
      if (/^(unique|foreign\s+key|key|index|constraint)\b/i.test(def)) {
        continue;
      }
      const tokens = def.split(/\s+/);
      const colName = cleanIdent(tokens[0]);
      if (!colName) continue;
      columns.push(colName);
      if (/\bprimary\s+key\b/i.test(def)) primaryKey = colName;
      if (/\bauto_increment\b/i.test(def)) autoIncrementCol = colName;
      if (/\bunique\b/i.test(def)) uniqueCols.push(colName);
      if (/\bnot\s+null\b/i.test(def) || /\bprimary\s+key\b/i.test(def)) {
        notNullCols.push(colName);
      }
      const defMatch = def.match(
        /\bdefault\s+(current_timestamp|null|true|false|'[^']*'|"[^"]*"|-?\d+(?:\.\d+)?)/i
      );
      if (defMatch) {
        const dv = defMatch[1];
        if (/^current_timestamp$/i.test(dv)) defaults[colName] = 'CURRENT_TIMESTAMP';
        else if (/^null$/i.test(dv)) defaults[colName] = null;
        else if (/^true$/i.test(dv)) defaults[colName] = true;
        else if (/^false$/i.test(dv)) defaults[colName] = false;
        else if (dv.startsWith("'") || dv.startsWith('"')) {
          defaults[colName] = dv.slice(1, -1);
        } else {
          defaults[colName] = Number(dv);
        }
      }
    }

    if (columns.length === 0) {
      return {
        handled: true,
        ok: false,
        error: 'Definí al menos una columna en CREATE TABLE.',
      };
    }

    session.schemas[tableName] = {
      name: tableName,
      columns,
      primaryKey,
      autoIncrementCol,
      uniqueCols,
      notNullCols,
      defaults,
      foreignKeys: [],
    };
    session.tables[tableName] = [];
    session.nextAutoId[tableName] = 1;

    return {
      handled: true,
      ok: true,
      kind: 'info',
      message: `Query OK, 0 rows affected · Tabla "${tableName}" creada correctamente.`,
      columns: [],
      rows: [],
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // DROP TABLE [IF EXISTS] name
  // -------------------------------------------------------------------------
  const dropMatch = normalizedQuery.match(
    /^drop\s+table\s+(if\s+exists\s+)?([`'"a-zA-Z0-9_.]+)$/i
  );
  if (dropMatch) {
    const ifExists = Boolean(dropMatch[1]);
    const tableName = cleanIdent(dropMatch[2]);
    if (!session.schemas[tableName]) {
      if (ifExists) {
        return {
          handled: true,
          ok: true,
          kind: 'info',
          message: `Query OK, 0 rows affected · 1 note (la tabla "${tableName}" no existía).`,
          columns: [],
          rows: [],
          normalizedQuery,
        };
      }
      return {
        handled: true,
        ok: false,
        error: `ERROR 1051 (42S02): Unknown table '${tableName}'.`,
      };
    }
    const refs = getReferencingForeignKeys(session, tableName);
    if (session.foreignKeyChecks && refs.length > 0) {
      return {
        handled: true,
        ok: false,
        error: `ERROR 3730 (HY000): Cannot drop table '${tableName}' referenced by a foreign key constraint on '${refs[0].childTable}'.`,
      };
    }
    delete session.schemas[tableName];
    delete session.tables[tableName];
    delete session.nextAutoId[tableName];
    return {
      handled: true,
      ok: true,
      kind: 'info',
      message: `Query OK, 0 rows affected · Tabla "${tableName}" eliminada.`,
      columns: [],
      rows: [],
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // TRUNCATE [TABLE] name
  // -------------------------------------------------------------------------
  const truncateMatch = normalizedQuery.match(
    /^truncate\s+(?:table\s+)?([`'"a-zA-Z0-9_.]+)$/i
  );
  if (truncateMatch) {
    const tableName = cleanIdent(truncateMatch[1]);
    const schema = session.schemas[tableName];
    if (!schema) {
      return {
        handled: true,
        ok: false,
        error: `ERROR 1146 (42S02): Table 'tienda_mysql.${tableName}' doesn't exist.`,
      };
    }
    const refs = getReferencingForeignKeys(session, tableName);
    if (session.foreignKeyChecks && refs.length > 0) {
      return {
        handled: true,
        ok: false,
        error: `ERROR 1701 (42000): Cannot truncate a table referenced in a foreign key constraint (\`tienda_mysql\`.\`${refs[0].childTable}\`).`,
        hint: 'Probá con SET FOREIGN_KEY_CHECKS = 0; antes de TRUNCATE, o usá una tabla sin referencias como log_temporal.',
      };
    }
    session.tables[tableName] = [];
    if (schema.autoIncrementCol) {
      session.nextAutoId[tableName] = 1;
    }
    session.warnings = [];
    return {
      handled: true,
      ok: true,
      kind: 'info',
      message: `Query OK, 0 rows affected · Tabla "${tableName}" vaciada (AUTO_INCREMENT reiniciado a 1).`,
      columns: [],
      rows: [],
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // INSERT [IGNORE] INTO table [(cols)] VALUES (...) | SELECT ...
  // REPLACE INTO table [(cols)] VALUES (...) | SELECT ...
  // -------------------------------------------------------------------------
  if (firstWord === 'insert' || firstWord === 'replace') {
    const isReplace = firstWord === 'replace';
    let rest = normalizedQuery.slice(firstWord.length).trim();
    let isIgnore = false;

    if (!isReplace && /^ignore\b/i.test(rest)) {
      isIgnore = true;
      rest = rest.slice(6).trim();
    }

    if (/^into\b/i.test(rest)) {
      rest = rest.slice(4).trim();
    }

    const tableMatch = rest.match(/^([`'"a-zA-Z0-9_.]+)/);
    if (!tableMatch) {
      return {
        handled: true,
        ok: false,
        error: `Falta el nombre de la tabla en ${isReplace ? 'REPLACE' : 'INSERT'}.`,
      };
    }
    const tableName = cleanIdent(tableMatch[1]);
    rest = rest.slice(tableMatch[1].length).trim();

    const schema = session.schemas[tableName];
    if (!schema) {
      return {
        handled: true,
        ok: false,
        error: `ERROR 1146 (42S02): Table 'tienda_mysql.${tableName}' doesn't exist.`,
        hint: `Tablas disponibles: ${Object.keys(session.schemas).join(', ')}.`,
      };
    }

    let targetCols = [...schema.columns];
    if (rest.startsWith('(')) {
      const closeIdx = findMatchingClose(rest, 0);
      if (closeIdx === -1) {
        return {
          handled: true,
          ok: false,
          error: 'Falta cerrar el paréntesis de la lista de columnas.',
        };
      }
      const rawColList = rest.slice(1, closeIdx).trim();
      targetCols = cb.splitTopLevelCommas(rawColList).map(cleanIdent);
      for (const col of targetCols) {
        if (!schema.columns.includes(col)) {
          return {
            handled: true,
            ok: false,
            error: `ERROR 1054 (42S22): Unknown column '${col}' in 'field list'.`,
            hint: `Columnas válidas de ${tableName}: ${schema.columns.join(', ')}.`,
          };
        }
      }
      rest = rest.slice(closeIdx + 1).trim();
    }

    // Build rows to insert (from VALUES or from SELECT)
    const rawCandidateRows: SqlRow[] = [];
    const valuesMatch = rest.match(/^values\b/i);
    const selectMatch = rest.match(/^select\b/i);

    if (valuesMatch) {
      const rawTuples = rest.slice(valuesMatch[0].length).trim();
      const tuples = parseValuesTuples(rawTuples);
      if (!tuples || tuples.length === 0) {
        return {
          handled: true,
          ok: false,
          error: 'Sintaxis de VALUES inválida. Usá VALUES (valor1, valor2, ...).',
        };
      }

      for (const tuple of tuples) {
        const exprs = cb.splitTopLevelCommas(tuple);
        if (exprs.length !== targetCols.length) {
          return {
            handled: true,
            ok: false,
            error: `ERROR 1136 (21S01): Column count doesn't match value count (${targetCols.length} columnas vs ${exprs.length} valores).`,
          };
        }
        const row: SqlRow = {};
        for (const col of schema.columns) {
          row[col] = resolveDefault(schema, col);
        }
        try {
          for (let c = 0; c < targetCols.length; c += 1) {
            const col = targetCols[c];
            const rawExpr = exprs[c].trim();
            if (/^default$/i.test(rawExpr)) {
              row[col] = resolveDefault(schema, col);
            } else {
              const val = cb.evaluateExpr(rawExpr, null, null, session);
              row[col] = val;
            }
          }
        } catch (err) {
          return {
            handled: true,
            ok: false,
            error: err instanceof Error ? err.message : 'Error evaluando los valores de VALUES.',
          };
        }
        rawCandidateRows.push(row);
      }
    } else if (selectMatch) {
      const selRes = cb.executeSelect(rest, session);
      if (!selRes.ok || !selRes.columns || !selRes.rows) {
        return {
          handled: true,
          ok: false,
          error: selRes.error ?? 'Error en el SELECT fuente.',
          hint: selRes.hint,
        };
      }
      if (selRes.columns.length !== targetCols.length) {
        return {
          handled: true,
          ok: false,
          error: `ERROR 1136 (21S01): Column count doesn't match value count (${targetCols.length} columnas vs ${selRes.columns.length} del SELECT).`,
        };
      }
      for (const sRow of selRes.rows) {
        const row: SqlRow = {};
        for (const col of schema.columns) {
          row[col] = resolveDefault(schema, col);
        }
        for (let c = 0; c < targetCols.length; c += 1) {
          row[targetCols[c]] = sRow[selRes.columns[c]] ?? null;
        }
        rawCandidateRows.push(row);
      }
    } else {
      return {
        handled: true,
        ok: false,
        error: `Esperábamos VALUES o SELECT después del nombre de tabla "${tableName}".`,
      };
    }

    // Apply atomically on a working copy (unless IGNORE skips failing rows)
    const workingRows = session.tables[tableName].map((r) => ({ ...r }));
    let workingNextAuto = session.nextAutoId[tableName] ?? 1;
    let firstAssignedAutoId: number | null = null;
    const newWarnings: Array<{ Level: 'Warning'; Code: number; Message: string }> = [];
    let rowsAffected = 0;
    let duplicates = 0;
    let skipped = 0;

    for (const candidate of rawCandidateRows) {
      const row = { ...candidate };

      // Auto-increment assignment if missing or NULL
      const autoCol = schema.autoIncrementCol;
      let autoAssigned = false;
      if (autoCol) {
        if (
          !targetCols.includes(autoCol) ||
          row[autoCol] === null ||
          row[autoCol] === undefined
        ) {
          row[autoCol] = workingNextAuto;
          workingNextAuto += 1;
          autoAssigned = true;
        } else {
          const explicitId = Number(row[autoCol]);
          if (!Number.isNaN(explicitId) && explicitId >= workingNextAuto) {
            workingNextAuto = explicitId + 1;
          }
        }
      }

      // NOT NULL checks
      let notNullErr: string | null = null;
      for (const nn of schema.notNullCols) {
        if (row[nn] === null || row[nn] === undefined) {
          notNullErr = `ERROR 1048 (23000): Column '${nn}' cannot be null.`;
          break;
        }
      }
      if (notNullErr) {
        if (isIgnore) {
          skipped += 1;
          newWarnings.push({ Level: 'Warning', Code: 1048, Message: notNullErr });
          continue;
        }
        return { handled: true, ok: false, error: notNullErr };
      }

      // FK checks
      const fkCheck = checkForeignKeysForRow(row, schema, session);
      if (!fkCheck.ok) {
        if (isIgnore) {
          skipped += 1;
          newWarnings.push({ Level: 'Warning', Code: fkCheck.code, Message: fkCheck.message });
          continue;
        }
        return { handled: true, ok: false, error: fkCheck.message };
      }

      // PK / UNIQUE conflict
      const conflict = findUniqueOrPkConflict(row, workingRows, schema);
      if (conflict) {
        if (isReplace) {
          // Delete old row and insert new row (2 rows affected!)
          const oldRow = workingRows[conflict.index];
          if (session.foreignKeyChecks && schema.primaryKey) {
            const pkVal = oldRow[schema.primaryKey];
            const refs = getReferencingForeignKeys(session, tableName);
            for (const ref of refs) {
              const childRows = session.tables[ref.childTable] ?? [];
              const hasChild = childRows.some(
                (cr) => String(cr[ref.fk.column]) === String(pkVal)
              );
              if (hasChild && ref.fk.onDelete === 'RESTRICT') {
                return {
                  handled: true,
                  ok: false,
                  error: `ERROR 1451 (23000): Cannot delete or update a parent row: a foreign key constraint fails (\`${ref.childTable}\`).`,
                };
              }
            }
          }
          workingRows.splice(conflict.index, 1);
          workingRows.push(row);
          rowsAffected += 2;
          duplicates += 1;
          if (autoCol && autoAssigned && firstAssignedAutoId === null) {
            firstAssignedAutoId = Number(row[autoCol]);
          }
          continue;
        }
        const dupMsg = `Duplicate entry '${conflict.value}' for key '${tableName}.${conflict.key}'`;
        if (isIgnore) {
          duplicates += 1;
          skipped += 1;
          newWarnings.push({ Level: 'Warning', Code: 1062, Message: dupMsg });
          continue;
        }
        return {
          handled: true,
          ok: false,
          error: `ERROR 1062 (23000): ${dupMsg}.`,
          hint: 'Podés usar INSERT IGNORE para omitir duplicados o REPLACE INTO para reemplazar la fila.',
        };
      }

      workingRows.push(row);
      rowsAffected += 1;
      if (autoCol && autoAssigned && firstAssignedAutoId === null) {
        firstAssignedAutoId = Number(row[autoCol]);
      }
    }

    // Commit to session
    session.tables[tableName] = workingRows;
    session.nextAutoId[tableName] = workingNextAuto;
    session.warnings = newWarnings;
    if (firstAssignedAutoId !== null) {
      session.lastInsertId = firstAssignedAutoId;
    }

    const rowWord = rowsAffected === 1 ? 'row' : 'rows';
    const warnSuffix =
      newWarnings.length > 0
        ? `, ${newWarnings.length} ${newWarnings.length === 1 ? 'warning' : 'warnings'}`
        : '';
    const extraStats =
      rawCandidateRows.length > 1 || duplicates > 0 || skipped > 0
        ? ` · Records: ${rawCandidateRows.length}  Duplicates: ${duplicates}  Warnings: ${newWarnings.length}`
        : '';

    return {
      handled: true,
      ok: true,
      kind: 'info',
      message: `Query OK, ${rowsAffected} ${rowWord} affected${warnSuffix}${extraStats}`,
      columns: [],
      rows: [],
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // UPDATE table SET col = expr, ... [WHERE ...] [ORDER BY ...] [LIMIT n]
  // -------------------------------------------------------------------------
  if (firstWord === 'update') {
    let rest = normalizedQuery.slice(6).trim();
    const setIdx = cb.findTopLevelKeyword(rest, 'SET');
    if (setIdx === -1) {
      return {
        handled: true,
        ok: false,
        error: 'Falta la cláusula SET en tu UPDATE.',
        hint: 'Ejemplo: UPDATE productos SET precio = 1199.99 WHERE id = 1;',
      };
    }
    const tableRaw = rest.slice(0, setIdx).trim();
    const tableName = cleanIdent(tableRaw.split(/\s+/)[0]);
    const schema = session.schemas[tableName];
    if (!schema) {
      return {
        handled: true,
        ok: false,
        error: `ERROR 1146 (42S02): Table 'tienda_mysql.${tableName}' doesn't exist.`,
      };
    }

    let afterSet = rest.slice(setIdx + 3).trim();
    let limitCount: number | null = null;
    const limitIdx = cb.findTopLevelKeyword(afterSet, 'LIMIT');
    if (limitIdx !== -1) {
      const limStr = afterSet.slice(limitIdx + 5).trim();
      if (!/^\d+$/.test(limStr)) {
        return {
          handled: true,
          ok: false,
          error: 'LIMIT en UPDATE debe ser un número entero positivo.',
        };
      }
      limitCount = Number(limStr);
      afterSet = afterSet.slice(0, limitIdx).trim();
    }

    let orderByRaw: string | null = null;
    const orderIdx = cb.findTopLevelKeyword(afterSet, 'ORDER');
    if (orderIdx !== -1) {
      const afterOrder = afterSet.slice(orderIdx + 5).trim();
      if (!/^by\b/i.test(afterOrder)) {
        return { handled: true, ok: false, error: 'Falta BY después de ORDER.' };
      }
      orderByRaw = afterOrder.slice(2).trim();
      afterSet = afterSet.slice(0, orderIdx).trim();
    }

    let whereRaw: string | null = null;
    const whereIdx = cb.findTopLevelKeyword(afterSet, 'WHERE');
    if (whereIdx !== -1) {
      whereRaw = afterSet.slice(whereIdx + 5).trim();
      afterSet = afterSet.slice(0, whereIdx).trim();
    }

    if (session.safeUpdates && !whereRaw) {
      return {
        handled: true,
        ok: false,
        error: 'ERROR 1175 (HY000): You are using safe update mode and you tried to update a table without a WHERE clause.',
        hint: 'Agregá una condición WHERE (o desactivá el modo seguro con SET sql_safe_updates = 0;).',
      };
    }

    const assignments = parseSetAssignments(afterSet, cb.splitTopLevelCommas);
    if (!assignments) {
      return {
        handled: true,
        ok: false,
        error: 'Sintaxis de SET inválida en UPDATE.',
        hint: 'Ejemplo: SET precio = 849.99, stock = 70',
      };
    }

    for (const a of assignments) {
      if (!schema.columns.includes(a.col)) {
        return {
          handled: true,
          ok: false,
          error: `ERROR 1054 (42S22): Unknown column '${a.col}' in 'field list'.`,
        };
      }
    }

    const tableRows = session.tables[tableName];
    let targetIndices: number[] = [];
    try {
      for (let i = 0; i < tableRows.length; i += 1) {
        if (!whereRaw || cb.evaluateWhere(whereRaw, tableRows[i], tableName, session)) {
          targetIndices.push(i);
        }
      }
      if (orderByRaw) {
        const orderItems = parseSimpleOrderBy(orderByRaw, cb.splitTopLevelCommas);
        targetIndices.sort((ia, ib) => {
          for (const item of orderItems) {
            const va = cb.evaluateExpr(item.expr, tableRows[ia], tableName, session);
            const vb = cb.evaluateExpr(item.expr, tableRows[ib], tableName, session);
            const cmp = cb.compareOrderValues(va, vb, item.direction);
            if (cmp !== 0) return cmp;
          }
          return 0;
        });
      }
      if (limitCount !== null) {
        targetIndices = targetIndices.slice(0, limitCount);
      }

      const workingRows = tableRows.map((r) => ({ ...r }));
      let changed = 0;

      for (const idx of targetIndices) {
        const original = tableRows[idx];
        const updated = { ...workingRows[idx] };
        let rowChanged = false;
        for (const a of assignments) {
          const val = /^default$/i.test(a.expr)
            ? resolveDefault(schema, a.col)
            : cb.evaluateExpr(a.expr, original, tableName, session);
          const roundedVal =
            typeof val === 'number' && !Number.isInteger(val)
              ? Number(val.toFixed(2))
              : val;
          if (original[a.col] !== roundedVal) {
            rowChanged = true;
          }
          updated[a.col] = roundedVal;
        }
        // Check NOT NULL
        for (const nn of schema.notNullCols) {
          if (updated[nn] === null || updated[nn] === undefined) {
            return {
              handled: true,
              ok: false,
              error: `ERROR 1048 (23000): Column '${nn}' cannot be null.`,
            };
          }
        }
        // Check FK
        const fkCheck = checkForeignKeysForRow(updated, schema, session);
        if (!fkCheck.ok) {
          return { handled: true, ok: false, error: fkCheck.message };
        }
        // Check PK/UNIQUE
        const conflict = findUniqueOrPkConflict(updated, workingRows, schema, idx);
        if (conflict) {
          return {
            handled: true,
            ok: false,
            error: `ERROR 1062 (23000): Duplicate entry '${conflict.value}' for key '${tableName}.${conflict.key}'.`,
          };
        }
        workingRows[idx] = updated;
        if (rowChanged) changed += 1;
      }

      session.tables[tableName] = workingRows;
      session.warnings = [];

      const rowWord = changed === 1 ? 'row' : 'rows';
      return {
        handled: true,
        ok: true,
        kind: 'info',
        message: `Query OK, ${changed} ${rowWord} affected · Rows matched: ${targetIndices.length}  Changed: ${changed}  Warnings: 0`,
        columns: [],
        rows: [],
        normalizedQuery,
      };
    } catch (err) {
      return {
        handled: true,
        ok: false,
        error: err instanceof Error ? err.message : 'Error ejecutando UPDATE.',
      };
    }
  }

  // -------------------------------------------------------------------------
  // DELETE FROM table [WHERE ...] [ORDER BY ...] [LIMIT n]
  // -------------------------------------------------------------------------
  if (firstWord === 'delete') {
    const fromMatch = normalizedQuery.match(/^delete\s+from\s+([\s\S]+)$/i);
    if (!fromMatch) {
      return {
        handled: true,
        ok: false,
        error: 'Sintaxis de DELETE inválida. Usá DELETE FROM tabla WHERE condicion;',
      };
    }
    let rest = fromMatch[1].trim();
    const tableMatch = rest.match(/^([`'"a-zA-Z0-9_.]+)/);
    if (!tableMatch) {
      return {
        handled: true,
        ok: false,
        error: 'Falta el nombre de la tabla después de DELETE FROM.',
      };
    }
    const tableName = cleanIdent(tableMatch[1]);
    const schema = session.schemas[tableName];
    if (!schema) {
      return {
        handled: true,
        ok: false,
        error: `ERROR 1146 (42S02): Table 'tienda_mysql.${tableName}' doesn't exist.`,
      };
    }
    rest = rest.slice(tableMatch[1].length).trim();

    let limitCount: number | null = null;
    const limitIdx = cb.findTopLevelKeyword(rest, 'LIMIT');
    if (limitIdx !== -1) {
      const limStr = rest.slice(limitIdx + 5).trim();
      if (!/^\d+$/.test(limStr)) {
        return {
          handled: true,
          ok: false,
          error: 'LIMIT en DELETE debe ser un número entero positivo.',
        };
      }
      limitCount = Number(limStr);
      rest = rest.slice(0, limitIdx).trim();
    }

    let orderByRaw: string | null = null;
    const orderIdx = cb.findTopLevelKeyword(rest, 'ORDER');
    if (orderIdx !== -1) {
      const afterOrder = rest.slice(orderIdx + 5).trim();
      if (!/^by\b/i.test(afterOrder)) {
        return { handled: true, ok: false, error: 'Falta BY después de ORDER.' };
      }
      orderByRaw = afterOrder.slice(2).trim();
      rest = rest.slice(0, orderIdx).trim();
    }

    let whereRaw: string | null = null;
    const whereIdx = cb.findTopLevelKeyword(rest, 'WHERE');
    if (whereIdx !== -1) {
      whereRaw = rest.slice(whereIdx + 5).trim();
      rest = rest.slice(0, whereIdx).trim();
    }

    if (session.safeUpdates && !whereRaw) {
      return {
        handled: true,
        ok: false,
        error: 'ERROR 1175 (HY000): You are using safe update mode and you tried to delete without a WHERE clause.',
        hint: 'Agregá una condición WHERE (o desactivá el modo seguro con SET sql_safe_updates = 0;).',
      };
    }

    const tableRows = session.tables[tableName];
    let targetIndices: number[] = [];
    try {
      for (let i = 0; i < tableRows.length; i += 1) {
        if (!whereRaw || cb.evaluateWhere(whereRaw, tableRows[i], tableName, session)) {
          targetIndices.push(i);
        }
      }
      if (orderByRaw) {
        const orderItems = parseSimpleOrderBy(orderByRaw, cb.splitTopLevelCommas);
        targetIndices.sort((ia, ib) => {
          for (const item of orderItems) {
            const va = cb.evaluateExpr(item.expr, tableRows[ia], tableName, session);
            const vb = cb.evaluateExpr(item.expr, tableRows[ib], tableName, session);
            const cmp = cb.compareOrderValues(va, vb, item.direction);
            if (cmp !== 0) return cmp;
          }
          return 0;
        });
      }
      if (limitCount !== null) {
        targetIndices = targetIndices.slice(0, limitCount);
      }
    } catch (err) {
      return {
        handled: true,
        ok: false,
        error: err instanceof Error ? err.message : 'Error evaluando el WHERE de DELETE.',
      };
    }

    // Check FK RESTRICT constraints on rows to delete
    if (session.foreignKeyChecks && schema.primaryKey) {
      const refs = getReferencingForeignKeys(session, tableName);
      for (const idx of targetIndices) {
        const row = tableRows[idx];
        const pkVal = row[schema.primaryKey];
        for (const ref of refs) {
          const childRows = session.tables[ref.childTable] ?? [];
          const hasChild = childRows.some(
            (cr) => String(cr[ref.fk.column]) === String(pkVal)
          );
          if (hasChild && ref.fk.onDelete === 'RESTRICT') {
            return {
              handled: true,
              ok: false,
              error: `ERROR 1451 (23000): Cannot delete or update a parent row: a foreign key constraint fails (\`tienda_mysql\`.\`${ref.childTable}\` REFERENCES \`${tableName}\`).`,
              hint: `El registro con ${schema.primaryKey} = ${pkVal} tiene filas dependientes en "${ref.childTable}".`,
            };
          }
        }
      }
    }

    const toRemove = new Set(targetIndices);
    session.tables[tableName] = tableRows.filter((_, idx) => !toRemove.has(idx));
    session.warnings = [];

    const deletedCount = targetIndices.length;
    const rowWord = deletedCount === 1 ? 'row' : 'rows';
    return {
      handled: true,
      ok: true,
      kind: 'info',
      message: `Query OK, ${deletedCount} ${rowWord} affected`,
      columns: [],
      rows: [],
      normalizedQuery,
    };
  }

  return { handled: false };
}
