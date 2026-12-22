import {
  formatNowMysqlTimestamp,
  getReferencingForeignKeys,
  type DmlSession,
  type DmlTableSchema,
  type DmlViewAlgorithm,
  type DmlViewDef,
} from './dmlSession';
import type { SqlPrimitive, SqlRow } from './tiendaDataset';
import { executeProcedureStatement } from './procedureExecutor';
import {
  dropTriggersForTable,
  executeFunctionAndTriggerStatement,
  fireTriggers,
} from './routineAndTriggerExecutor';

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

function analyzeViewDefinition(
  selectSql: string,
  algorithm: DmlViewAlgorithm,
  findTopLevelKeyword: (input: string, keyword: string) => number,
  splitTopLevelCommas: (input: string) => string[]
): {
  isUpdatable: boolean;
  baseTable: string | null;
  hasJoin: boolean;
  whereClause: string | null;
  reason?: string;
} {
  const normalized = selectSql.replace(/\s+/g, ' ').trim();
  const hasUnion = findTopLevelKeyword(normalized, 'UNION') !== -1;
  const hasGroupBy = findTopLevelKeyword(normalized, 'GROUP') !== -1;
  const hasHaving = findTopLevelKeyword(normalized, 'HAVING') !== -1;
  const hasDistinct = /^select\s+distinct\b/i.test(normalized);
  const fromIdx = findTopLevelKeyword(normalized, 'FROM');
  const selectPart = fromIdx !== -1 ? normalized.slice(0, fromIdx) : normalized;
  const hasAggregate = /\b(count|sum|avg|min|max|group_concat)\s*\(/i.test(selectPart);
  const hasSelectSubquery = /\(\s*select\b/i.test(selectPart);

  let baseTable: string | null = null;
  let hasJoin = false;
  let whereClause: string | null = null;

  if (fromIdx !== -1) {
    let afterFrom = normalized.slice(fromIdx + 4).trim();
    const stopKeywords = ['WHERE', 'GROUP', 'HAVING', 'ORDER', 'LIMIT', 'UNION'];
    let earliestStop = afterFrom.length;
    for (const kw of stopKeywords) {
      const idx = findTopLevelKeyword(afterFrom, kw);
      if (idx !== -1 && idx < earliestStop) {
        earliestStop = idx;
      }
    }
    const whereIdx = findTopLevelKeyword(afterFrom, 'WHERE');
    if (whereIdx !== -1 && whereIdx === earliestStop) {
      let rawWhere = afterFrom.slice(whereIdx + 5).trim();
      for (const kw of ['GROUP', 'HAVING', 'ORDER', 'LIMIT', 'UNION']) {
        const idx = findTopLevelKeyword(rawWhere, kw);
        if (idx !== -1) rawWhere = rawWhere.slice(0, idx).trim();
      }
      if (rawWhere) whereClause = rawWhere;
    }
    afterFrom = afterFrom.slice(0, earliestStop).trim();

    if (findTopLevelKeyword(afterFrom, 'JOIN') !== -1 || splitTopLevelCommas(afterFrom).length > 1) {
      hasJoin = true;
    }
    if (!afterFrom.startsWith('(')) {
      const firstToken = afterFrom.split(/\s+/)[0];
      if (firstToken) baseTable = cleanIdent(firstToken);
    }
  }

  let reason: string | undefined;
  if (algorithm === 'TEMPTABLE') {
    reason = 'el algoritmo es TEMPTABLE';
  } else if (hasUnion) {
    reason = 'contiene UNION';
  } else if (hasGroupBy) {
    reason = 'contiene GROUP BY';
  } else if (hasHaving) {
    reason = 'contiene HAVING';
  } else if (hasDistinct) {
    reason = 'contiene DISTINCT';
  } else if (hasAggregate) {
    reason = 'contiene funciones de agregación';
  } else if (hasSelectSubquery) {
    reason = 'contiene subconsulta en SELECT';
  } else if (hasJoin) {
    reason = 'combina múltiples tablas con JOIN';
  } else if (!baseTable) {
    reason = 'no depende de una tabla base única';
  }

  return {
    isUpdatable: !reason,
    baseTable,
    hasJoin,
    whereClause,
    reason,
  };
}

function parseViewHeaderOptions(rawOptions: string): DmlViewAlgorithm {
  const algMatch = rawOptions.match(/\balgorithm\s*=\s*(merge|temptable|undefined)\b/i);
  if (!algMatch) return 'UNDEFINED';
  const upper = algMatch[1].toUpperCase();
  if (upper === 'MERGE') return 'MERGE';
  if (upper === 'TEMPTABLE') return 'TEMPTABLE';
  return 'UNDEFINED';
}

function stripViewCheckOption(rawQuery: string): {
  selectSql: string;
  checkOption: boolean;
} {
  const checkMatch = rawQuery.match(/\s+with\s+(?:(?:cascaded|local)\s+)?check\s+option\s*$/i);
  if (!checkMatch || checkMatch.index === undefined) {
    return { selectSql: rawQuery.trim(), checkOption: false };
  }
  return {
    selectSql: rawQuery.slice(0, checkMatch.index).trim(),
    checkOption: true,
  };
}

export function executeDmlStatement(
  statement: string,
  session: DmlSession,
  cb: DmlEngineCallbacks
): DmlOutcome {
  const normalizedQuery = statement.replace(/\s+/g, ' ').trim();
  const firstWord = normalizedQuery.split(/\s+/)[0]?.toLowerCase() ?? '';

  // Stored procedures, CALL, SHOW PROCEDURE STATUS/CREATE, SHOW GRANTS, SET/SELECT @var
  const procOutcome = executeProcedureStatement(
    statement,
    session,
    cb,
    (nestedStmt) => executeDmlStatement(nestedStmt, session, cb)
  );
  if (procOutcome.handled) {
    return procOutcome;
  }

  // Stored functions & triggers DDL/SHOW
  const fnTrOutcome = executeFunctionAndTriggerStatement(
    statement,
    session,
    cb,
    (nestedStmt) => executeDmlStatement(nestedStmt, session, cb)
  );
  if (fnTrOutcome.handled) {
    return fnTrOutcome;
  }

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
  // SHOW FULL TABLES [WHERE Table_type = 'VIEW' | 'BASE TABLE']
  // -------------------------------------------------------------------------
  const showFullMatch = normalizedQuery.match(
    /^show\s+full\s+tables(?:\s+where\s+table_type\s*=\s*['"]([^'"]+)['"])?$/i
  );
  if (showFullMatch) {
    const filterType = showFullMatch[1]?.toUpperCase();
    const rows: SqlRow[] = [];
    for (const n of Object.keys(session.schemas)) {
      if (session.schemas[n].isTemporary) continue;
      if (!filterType || filterType === 'BASE TABLE') {
        rows.push({ Tables_in_tienda_mysql: n, Table_type: 'BASE TABLE' });
      }
    }
    for (const v of Object.keys(session.views)) {
      if (!filterType || filterType === 'VIEW') {
        rows.push({ Tables_in_tienda_mysql: v, Table_type: 'VIEW' });
      }
    }
    return {
      handled: true,
      ok: true,
      kind: 'rows',
      columns: ['Tables_in_tienda_mysql', 'Table_type'],
      rows,
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // SHOW TABLES
  // -------------------------------------------------------------------------
  if (/^show\s+tables$/i.test(normalizedQuery)) {
    const names = Object.keys(session.schemas).filter(
      (n) => !session.schemas[n].isTemporary
    );
    return {
      handled: true,
      ok: true,
      kind: 'rows',
      columns: ['Tables_in_tienda_mysql'],
      rows: names.map((n) => ({ Tables_in_tienda_mysql: n })),
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // SHOW CREATE VIEW name [\G]
  // -------------------------------------------------------------------------
  const showCreateViewMatch = normalizedQuery.match(
    /^show\s+create\s+view\s+([`'"a-zA-Z0-9_.]+)(?:\\G)?$/i
  );
  if (showCreateViewMatch) {
    const viewName = cleanIdent(showCreateViewMatch[1]);
    const view = session.views[viewName];
    if (!view) {
      return {
        handled: true,
        ok: false,
        error: `ERROR 1146 (42S02): Table 'tienda_mysql.${viewName}' doesn't exist.`,
      };
    }
    const checkSuffix = view.checkOption ? ' WITH CASCADED CHECK OPTION' : '';
    const ddl = `CREATE ALGORITHM=${view.algorithm} VIEW \`${view.name}\` AS ${view.query}${checkSuffix}`;
    return {
      handled: true,
      ok: true,
      kind: 'rows',
      columns: ['View', 'Create View'],
      rows: [{ View: view.name, 'Create View': ddl }],
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // EXPLAIN SELECT ...
  // -------------------------------------------------------------------------
  const explainMatch = normalizedQuery.match(/^explain\s+(select\b[\s\S]+)$/i);
  if (explainMatch) {
    const innerSql = explainMatch[1].trim();
    const selRes = cb.executeSelect(innerSql, session);
    if (!selRes.ok) {
      return {
        handled: true,
        ok: false,
        error: selRes.error ?? 'Error en la consulta de EXPLAIN.',
        hint: selRes.hint,
      };
    }
    const fromIdx = cb.findTopLevelKeyword(innerSql, 'FROM');
    let targetName = 'dual';
    if (fromIdx !== -1) {
      const token = innerSql.slice(fromIdx + 4).trim().split(/\s+/)[0];
      if (token) targetName = cleanIdent(token);
    }
    const view = session.views[targetName];
    if (view) {
      const info = analyzeViewDefinition(
        view.query,
        view.algorithm,
        cb.findTopLevelKeyword,
        cb.splitTopLevelCommas
      );
      const mustTemp =
        view.algorithm === 'TEMPTABLE' ||
        (view.algorithm === 'UNDEFINED' && !info.isUpdatable);
      const rowCount = selRes.rows?.length ?? 0;
      if (mustTemp) {
        return {
          handled: true,
          ok: true,
          kind: 'rows',
          columns: ['id', 'select_type', 'table', 'type', 'rows', 'Extra'],
          rows: [
            {
              id: 1,
              select_type: 'PRIMARY',
              table: '<derived2>',
              type: 'ALL',
              rows: rowCount,
              Extra: 'Algoritmo TEMPTABLE (materializa resultado)',
            },
            {
              id: 2,
              select_type: 'DERIVED',
              table: info.baseTable ?? targetName,
              type: 'ALL',
              rows: info.baseTable ? (session.tables[info.baseTable]?.length ?? rowCount) : rowCount,
              Extra: 'Tabla temporal interna',
            },
          ],
          normalizedQuery,
        };
      }
      return {
        handled: true,
        ok: true,
        kind: 'rows',
        columns: ['id', 'select_type', 'table', 'type', 'rows', 'Extra'],
        rows: [
          {
            id: 1,
            select_type: 'SIMPLE',
            table: info.baseTable ?? targetName,
            type: 'ALL',
            rows: info.baseTable ? (session.tables[info.baseTable]?.length ?? rowCount) : rowCount,
            Extra: view.whereClause
              ? 'Using where (algoritmo MERGE)'
              : 'Algoritmo MERGE (consulta fusionada)',
          },
        ],
        normalizedQuery,
      };
    }
    return {
      handled: true,
      ok: true,
      kind: 'rows',
      columns: ['id', 'select_type', 'table', 'type', 'rows', 'Extra'],
      rows: [
        {
          id: 1,
          select_type: 'SIMPLE',
          table: targetName,
          type: 'ALL',
          rows: session.tables[targetName]?.length ?? selRes.rows?.length ?? 0,
          Extra: cb.findTopLevelKeyword(innerSql, 'WHERE') !== -1 ? 'Using where' : '',
        },
      ],
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // SHOW CREATE TABLE name
  // -------------------------------------------------------------------------
  const showCreateMatch = normalizedQuery.match(
    /^show\s+create\s+table\s+([`'"a-zA-Z0-9_.]+)(?:\\G)?$/i
  );
  if (showCreateMatch) {
    const tableName = cleanIdent(showCreateMatch[1]);
    const schema = session.schemas[tableName];
    if (!schema) {
      return {
        handled: true,
        ok: false,
        error: `ERROR 1146 (42S02): Table 'tienda_mysql.${tableName}' doesn't exist.`,
      };
    }
    const lines: string[] = schema.columns.map((col) => {
      const colType = schema.columnTypes?.[col] ?? 'varchar(255)';
      const parts = [`\`${col}\``, colType];
      if (schema.notNullCols.includes(col)) parts.push('NOT NULL');
      if (schema.autoIncrementCol === col) parts.push('AUTO_INCREMENT');
      const def = schema.defaults[col];
      if (def !== undefined && schema.autoIncrementCol !== col) {
        if (def === 'CURRENT_TIMESTAMP') parts.push('DEFAULT CURRENT_TIMESTAMP');
        else if (def === null) parts.push('DEFAULT NULL');
        else if (typeof def === 'boolean') parts.push(`DEFAULT ${def ? 1 : 0}`);
        else if (typeof def === 'number') parts.push(`DEFAULT ${def}`);
        else parts.push(`DEFAULT '${def}'`);
      }
      return `  ${parts.join(' ')}`;
    });
    if (schema.compositePrimaryKey && schema.compositePrimaryKey.length > 0) {
      lines.push(`  PRIMARY KEY (${schema.compositePrimaryKey.map((c) => `\`${c}\``).join(', ')})`);
    } else if (schema.primaryKey) {
      lines.push(`  PRIMARY KEY (\`${schema.primaryKey}\`)`);
    }
    for (const uq of schema.uniqueCols) {
      const uqName = schema.uniqueConstraints?.[uq] ?? uq;
      lines.push(`  UNIQUE KEY \`${uqName}\` (\`${uq}\`)`);
    }
    for (const fk of schema.foreignKeys) {
      const namePart = fk.name ? `CONSTRAINT \`${fk.name}\` ` : '';
      const delPart = fk.onDelete !== 'RESTRICT' ? ` ON DELETE ${fk.onDelete}` : '';
      lines.push(
        `  ${namePart}FOREIGN KEY (\`${fk.column}\`) REFERENCES \`${fk.refTable}\` (\`${fk.refColumn}\`)${delPart}`
      );
    }
    for (const chk of schema.checks ?? []) {
      lines.push(`  CONSTRAINT \`${chk.name}\` CHECK (${chk.expr})`);
    }
    const tmpKw = schema.isTemporary ? 'TEMPORARY ' : '';
    const commentOpt = schema.comment ? ` COMMENT='${schema.comment}'` : '';
    const ddl = `CREATE ${tmpKw}TABLE \`${schema.name}\` (\n${lines.join(',\n')}\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4${commentOpt}`;
    return {
      handled: true,
      ok: true,
      kind: 'rows',
      columns: ['Table', 'Create Table'],
      rows: [{ Table: schema.name, 'Create Table': ddl }],
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // DESCRIBE / DESC table
  // -------------------------------------------------------------------------
  const descMatch = normalizedQuery.match(
    /^(?:describe|desc)\s+([`'"a-zA-Z0-9_.]+)$/i
  );
  if (descMatch) {
    const tableName = cleanIdent(descMatch[1]);
    const schema = session.schemas[tableName];
    if (!schema) {
      const view = session.views[tableName];
      if (view) {
        const res = cb.executeSelect(view.query, session);
        if (!res.ok || !res.columns) {
          return {
            handled: true,
            ok: false,
            error: `ERROR 1356 (HY000): View 'tienda_mysql.${tableName}' references invalid table(s) or column(s).`,
          };
        }
        const rows = res.columns.map((col) => {
          const sample = res.rows?.find((r) => r[col] !== null && r[col] !== undefined)?.[col];
          const typ =
            typeof sample === 'number'
              ? Number.isInteger(sample)
                ? 'int'
                : 'decimal(10,2)'
              : 'varchar(200)';
          return {
            Field: col,
            Type: typ,
            Null: 'YES',
            Key: '',
            Default: null,
            Extra: '',
          };
        });
        return {
          handled: true,
          ok: true,
          kind: 'rows',
          columns: ['Field', 'Type', 'Null', 'Key', 'Default', 'Extra'],
          rows,
          normalizedQuery,
        };
      }
      return {
        handled: true,
        ok: false,
        error: `ERROR 1146 (42S02): Table 'tienda_mysql.${tableName}' doesn't exist.`,
      };
    }
    const fkCols = new Set(schema.foreignKeys.map((fk) => fk.column));
    const rows = schema.columns.map((col) => {
      const isPk =
        schema.primaryKey === col ||
        Boolean(schema.compositePrimaryKey?.includes(col));
      const isUq = schema.uniqueCols.includes(col);
      const isFk = fkCols.has(col);
      const key = isPk ? 'PRI' : isUq ? 'UNI' : isFk ? 'MUL' : '';
      const def = schema.defaults[col];
      const defStr =
        def === undefined
          ? null
          : def === 'CURRENT_TIMESTAMP'
            ? 'CURRENT_TIMESTAMP'
            : def === null
              ? null
              : String(def);
      const extra =
        schema.autoIncrementCol === col
          ? 'auto_increment'
          : def === 'CURRENT_TIMESTAMP'
            ? 'DEFAULT_GENERATED'
            : '';
      return {
        Field: col,
        Type: schema.columnTypes?.[col] ?? 'varchar(255)',
        Null: schema.notNullCols.includes(col) ? 'NO' : 'YES',
        Key: key,
        Default: defStr,
        Extra: extra,
      };
    });
    return {
      handled: true,
      ok: true,
      kind: 'rows',
      columns: ['Field', 'Type', 'Null', 'Key', 'Default', 'Extra'],
      rows,
      normalizedQuery,
    };
  }

  // Helper to parse a column definition string
  const parseColumnDef = (
    def: string
  ): {
    colName: string;
    colType: string;
    isPk: boolean;
    isAuto: boolean;
    isUnique: boolean;
    isNotNull: boolean;
    hasDefault: boolean;
    defaultVal: SqlPrimitive | 'CURRENT_TIMESTAMP';
    checkExpr: string | null;
  } | null => {
    const trimmed = def.trim();
    const firstSpace = trimmed.search(/\s/);
    if (firstSpace === -1) return null;
    const colName = cleanIdent(trimmed.slice(0, firstSpace));
    if (!colName) return null;
    const restDef = trimmed.slice(firstSpace + 1).trim();
    // Extract type (handles DECIMAL(10, 2), VARCHAR(100), ENUM('a','b'), INT UNSIGNED, etc.)
    const typeMatch = restDef.match(
      /^([a-zA-Z]+(?:\s*\([^)]*\))?(?:\s+unsigned)?)/i
    );
    const colType = typeMatch ? typeMatch[1].toLowerCase().replace(/\s+/g, ' ') : 'varchar(255)';
    const isPk = /\bprimary\s+key\b/i.test(restDef);
    const isAuto = /\bauto_increment\b/i.test(restDef);
    const isUnique = /\bunique\b/i.test(restDef);
    const isNotNull = /\bnot\s+null\b/i.test(restDef) || isPk;
    const defMatch = restDef.match(
      /\bdefault\s+(?:\(\s*(current_date|current_timestamp)\s*\)|current_timestamp|current_date|null|true|false|'[^']*'|"[^"]*"|-?\d+(?:\.\d+)?)/i
    );
    let hasDefault = false;
    let defaultVal: SqlPrimitive | 'CURRENT_TIMESTAMP' = null;
    if (defMatch) {
      hasDefault = true;
      const rawDv = defMatch[0].replace(/^default\s+/i, '').trim().replace(/^\(|\)$/g, '').trim();
      if (/^current_timestamp$/i.test(rawDv) || /^current_date$/i.test(rawDv)) {
        defaultVal = 'CURRENT_TIMESTAMP';
      } else if (/^null$/i.test(rawDv)) defaultVal = null;
      else if (/^true$/i.test(rawDv)) defaultVal = true;
      else if (/^false$/i.test(rawDv)) defaultVal = false;
      else if (rawDv.startsWith("'") || rawDv.startsWith('"')) {
        defaultVal = rawDv.slice(1, -1);
      } else {
        defaultVal = Number(rawDv);
      }
    }
    const chkMatch = restDef.match(/\bcheck\s*\(([\s\S]+?)\)\s*$/i);
    return {
      colName,
      colType,
      isPk,
      isAuto,
      isUnique,
      isNotNull,
      hasDefault,
      defaultVal,
      checkExpr: chkMatch ? chkMatch[1].trim() : null,
    };
  };

  // -------------------------------------------------------------------------
  // CREATE [TEMPORARY] TABLE [IF NOT EXISTS] name LIKE other
  // CREATE [TEMPORARY] TABLE [IF NOT EXISTS] name AS SELECT ...
  // CREATE [TEMPORARY] TABLE [IF NOT EXISTS] name (...) [table options]
  // -------------------------------------------------------------------------
  const createLikeMatch = normalizedQuery.match(
    /^create\s+(temporary\s+)?table\s+(if\s+not\s+exists\s+)?([`'"a-zA-Z0-9_.]+)\s+like\s+([`'"a-zA-Z0-9_.]+)$/i
  );
  if (createLikeMatch) {
    const isTemporary = Boolean(createLikeMatch[1]);
    const ifNotExists = Boolean(createLikeMatch[2]);
    const tableName = cleanIdent(createLikeMatch[3]);
    const sourceName = cleanIdent(createLikeMatch[4]);
    const srcSchema = session.schemas[sourceName];
    if (!srcSchema) {
      return {
        handled: true,
        ok: false,
        error: `ERROR 1146 (42S02): Table 'tienda_mysql.${sourceName}' doesn't exist.`,
      };
    }
    if (session.schemas[tableName]) {
      if (ifNotExists) {
        return {
          handled: true,
          ok: true,
          kind: 'info',
          message: `Query OK, 0 rows affected, 1 warning · La tabla "${tableName}" ya existe.`,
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
    session.schemas[tableName] = {
      ...srcSchema,
      name: tableName,
      columns: [...srcSchema.columns],
      columnTypes: srcSchema.columnTypes ? { ...srcSchema.columnTypes } : undefined,
      compositePrimaryKey: srcSchema.compositePrimaryKey
        ? [...srcSchema.compositePrimaryKey]
        : undefined,
      uniqueCols: [...srcSchema.uniqueCols],
      uniqueConstraints: srcSchema.uniqueConstraints
        ? { ...srcSchema.uniqueConstraints }
        : undefined,
      notNullCols: [...srcSchema.notNullCols],
      defaults: { ...srcSchema.defaults },
      foreignKeys: srcSchema.foreignKeys.map((fk) => ({ ...fk })),
      checks: srcSchema.checks ? srcSchema.checks.map((c) => ({ ...c })) : undefined,
      isTemporary,
    };
    session.tables[tableName] = [];
    session.nextAutoId[tableName] = 1;
    return {
      handled: true,
      ok: true,
      kind: 'info',
      message: `Query OK, 0 rows affected · Estructura de "${sourceName}" copiada en "${tableName}"${isTemporary ? ' (temporal)' : ''} (0 filas).`,
      columns: [],
      rows: [],
      normalizedQuery,
    };
  }

  const createAsSelectMatch = normalizedQuery.match(
    /^create\s+(temporary\s+)?table\s+(if\s+not\s+exists\s+)?([`'"a-zA-Z0-9_.]+)\s+(?:as\s+)?(select\b[\s\S]+)$/i
  );
  if (createAsSelectMatch) {
    const isTemporary = Boolean(createAsSelectMatch[1]);
    const ifNotExists = Boolean(createAsSelectMatch[2]);
    const tableName = cleanIdent(createAsSelectMatch[3]);
    const selectSql = createAsSelectMatch[4].trim();
    if (session.schemas[tableName]) {
      if (ifNotExists) {
        return {
          handled: true,
          ok: true,
          kind: 'info',
          message: `Query OK, 0 rows affected, 1 warning · La tabla "${tableName}" ya existe.`,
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
    const selRes = cb.executeSelect(selectSql, session);
    if (!selRes.ok || !selRes.columns || !selRes.rows) {
      return {
        handled: true,
        ok: false,
        error: selRes.error ?? 'Error en el SELECT de CREATE TABLE ... AS SELECT.',
        hint: selRes.hint,
      };
    }
    const colTypes: Record<string, string> = {};
    for (const col of selRes.columns) {
      const sample = selRes.rows.find((r) => r[col] !== null && r[col] !== undefined)?.[col];
      if (typeof sample === 'number') {
        colTypes[col] = Number.isInteger(sample) ? 'int' : 'decimal(10,2)';
      } else if (typeof sample === 'boolean') {
        colTypes[col] = 'tinyint(1)';
      } else {
        colTypes[col] = 'varchar(200)';
      }
    }
    session.schemas[tableName] = {
      name: tableName,
      columns: [...selRes.columns],
      columnTypes: colTypes,
      primaryKey: null,
      autoIncrementCol: null,
      uniqueCols: [],
      notNullCols: [],
      defaults: {},
      foreignKeys: [],
      isTemporary,
    };
    session.tables[tableName] = selRes.rows.map((r) => ({ ...r }));
    session.nextAutoId[tableName] = 1;
    const n = selRes.rows.length;
    return {
      handled: true,
      ok: true,
      kind: 'info',
      message: `Query OK, ${n} ${n === 1 ? 'row' : 'rows'} affected · Tabla "${tableName}"${isTemporary ? ' (temporal)' : ''} creada desde SELECT.`,
      columns: [],
      rows: [],
      normalizedQuery,
    };
  }

  const createMatch = normalizedQuery.match(
    /^create\s+(temporary\s+)?table\s+(if\s+not\s+exists\s+)?([`'"a-zA-Z0-9_.]+)\s*\(([\s\S]+?)\)([\s\S]*)$/i
  );
  if (createMatch) {
    const isTemporary = Boolean(createMatch[1]);
    const ifNotExists = Boolean(createMatch[2]);
    const tableName = cleanIdent(createMatch[3]);
    const openIdx = normalizedQuery.indexOf('(');
    const closeIdx = openIdx !== -1 ? findMatchingClose(normalizedQuery, openIdx) : -1;
    if (closeIdx === -1) {
      return {
        handled: true,
        ok: false,
        error: 'Falta cerrar el paréntesis de CREATE TABLE.',
      };
    }
    const body = normalizedQuery.slice(openIdx + 1, closeIdx).trim();
    const trailingOpts = normalizedQuery.slice(closeIdx + 1).trim();

    if (session.schemas[tableName] && !isTemporary) {
      if (ifNotExists) {
        session.warnings = [
          {
            Level: 'Note',
            Code: 1050,
            Message: `Table '${tableName}' already exists`,
          },
        ];
        return {
          handled: true,
          ok: true,
          kind: 'info',
          message: `Query OK, 0 rows affected, 1 warning · La tabla "${tableName}" ya existe.`,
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
    const columnTypes: Record<string, string> = {};
    let primaryKey: string | null = null;
    let compositePrimaryKey: string[] | undefined;
    let autoIncrementCol: string | null = null;
    const uniqueCols: string[] = [];
    const uniqueConstraints: Record<string, string> = {};
    const notNullCols: string[] = [];
    const defaults: Record<string, SqlPrimitive | 'CURRENT_TIMESTAMP'> = {};
    const foreignKeys: DmlTableSchema['foreignKeys'] = [];
    const checks: Array<{ name: string; expr: string }> = [];

    for (const rawDef of colDefs) {
      const def = rawDef.trim();
      if (!def) continue;
      if (/^primary\s+key/i.test(def)) {
        const m = def.match(/\(([^)]+)\)/);
        if (m) {
          const pkCols = m[1].split(',').map(cleanIdent).filter(Boolean);
          if (pkCols.length === 1) {
            primaryKey = pkCols[0];
            if (!notNullCols.includes(pkCols[0])) notNullCols.push(pkCols[0]);
          } else if (pkCols.length > 1) {
            compositePrimaryKey = pkCols;
            primaryKey = pkCols[0];
            for (const c of pkCols) {
              if (!notNullCols.includes(c)) notNullCols.push(c);
            }
          }
        }
        continue;
      }
      const fkMatch = def.match(
        /^(?:constraint\s+([`'"a-zA-Z0-9_]+)\s+)?foreign\s+key\s*\(([^)]+)\)\s+references\s+([`'"a-zA-Z0-9_.]+)\s*\(([^)]+)\)(?:[\s\S]*?(on\s+delete\s+(cascade|set\s+null|restrict)))?/i
      );
      if (fkMatch) {
        const onDelRaw = (fkMatch[6] ?? 'restrict').toUpperCase().replace(/\s+/g, ' ');
        foreignKeys.push({
          name: fkMatch[1] ? cleanIdent(fkMatch[1]) : `fk_${tableName}_${cleanIdent(fkMatch[2])}`,
          column: cleanIdent(fkMatch[2]),
          refTable: cleanIdent(fkMatch[3]),
          refColumn: cleanIdent(fkMatch[4]),
          onDelete:
            onDelRaw === 'CASCADE'
              ? 'CASCADE'
              : onDelRaw === 'SET NULL'
                ? 'SET NULL'
                : 'RESTRICT',
        });
        continue;
      }
      const uqMatch = def.match(
        /^(?:constraint\s+([`'"a-zA-Z0-9_]+)\s+)?unique(?:\s+(?:key|index))?(?:\s+([`'"a-zA-Z0-9_]+))?\s*\(([^)]+)\)/i
      );
      if (uqMatch) {
        const col = cleanIdent(uqMatch[3].split(',')[0]);
        if (col && !uniqueCols.includes(col)) uniqueCols.push(col);
        if (col && (uqMatch[1] || uqMatch[2])) {
          uniqueConstraints[col] = cleanIdent(uqMatch[1] ?? uqMatch[2]);
        }
        continue;
      }
      const chkConstraintMatch = def.match(
        /^(?:constraint\s+([`'"a-zA-Z0-9_]+)\s+)?check\s*\(([\s\S]+)\)$/i
      );
      if (chkConstraintMatch) {
        checks.push({
          name: chkConstraintMatch[1] ? cleanIdent(chkConstraintMatch[1]) : `chk_${checks.length + 1}`,
          expr: chkConstraintMatch[2].trim(),
        });
        continue;
      }
      if (/^(key|index|constraint)\b/i.test(def)) {
        continue;
      }

      const parsed = parseColumnDef(def);
      if (!parsed) continue;
      columns.push(parsed.colName);
      columnTypes[parsed.colName] = parsed.colType;
      if (parsed.isPk) primaryKey = parsed.colName;
      if (parsed.isAuto) autoIncrementCol = parsed.colName;
      if (parsed.isUnique && !uniqueCols.includes(parsed.colName)) {
        uniqueCols.push(parsed.colName);
      }
      if (parsed.isNotNull && !notNullCols.includes(parsed.colName)) {
        notNullCols.push(parsed.colName);
      }
      if (parsed.hasDefault) {
        defaults[parsed.colName] = parsed.defaultVal;
      }
      if (parsed.checkExpr) {
        checks.push({ name: `chk_${parsed.colName}`, expr: parsed.checkExpr });
      }
    }

    if (columns.length === 0) {
      return {
        handled: true,
        ok: false,
        error: 'Definí al menos una columna en CREATE TABLE.',
      };
    }

    const commentMatch = trailingOpts.match(/\bcomment\s*=\s*['"]([^'"]*)['"]/i);
    session.schemas[tableName] = {
      name: tableName,
      columns,
      columnTypes,
      primaryKey,
      compositePrimaryKey,
      autoIncrementCol,
      uniqueCols,
      uniqueConstraints: Object.keys(uniqueConstraints).length > 0 ? uniqueConstraints : undefined,
      notNullCols,
      defaults,
      foreignKeys,
      checks: checks.length > 0 ? checks : undefined,
      isTemporary,
      comment: commentMatch ? commentMatch[1] : undefined,
    };
    session.tables[tableName] = [];
    session.nextAutoId[tableName] = 1;

    return {
      handled: true,
      ok: true,
      kind: 'info',
      message: `Query OK, 0 rows affected · Tabla "${tableName}"${isTemporary ? ' (temporal)' : ''} creada correctamente.`,
      columns: [],
      rows: [],
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // CREATE [OR REPLACE] [ALGORITHM = ...] [DEFINER = ...] [SQL SECURITY ...] VIEW name AS SELECT ...
  // -------------------------------------------------------------------------
  const createViewMatch = normalizedQuery.match(
    /^create\s+(or\s+replace\s+)?((?:algorithm\s*=\s*(?:merge|temptable|undefined)\s+)?(?:definer\s*=\s*\S+\s+)?(?:sql\s+security\s+(?:definer|invoker)\s+)?)view\s+([`'"a-zA-Z0-9_.]+)\s+as\s+([\s\S]+)$/i
  );
  if (createViewMatch) {
    const orReplace = Boolean(createViewMatch[1]);
    const algorithm = parseViewHeaderOptions(createViewMatch[2] ?? '');
    const viewName = cleanIdent(createViewMatch[3]);
    const { selectSql, checkOption } = stripViewCheckOption(createViewMatch[4]);

    if (session.schemas[viewName]) {
      return {
        handled: true,
        ok: false,
        error: `ERROR 1050 (42S01): Table '${viewName}' already exists.`,
      };
    }
    if (session.views[viewName] && !orReplace) {
      return {
        handled: true,
        ok: false,
        error: `ERROR 1050 (42S01): Table '${viewName}' already exists.`,
        hint: `Usá CREATE OR REPLACE VIEW ${viewName} AS ... o ALTER VIEW ${viewName} AS ... para actualizarla.`,
      };
    }
    const checkRes = cb.executeSelect(selectSql, session);
    if (!checkRes.ok) {
      return {
        handled: true,
        ok: false,
        error: checkRes.error ?? 'Error en la consulta SELECT de la vista.',
        hint: checkRes.hint,
      };
    }
    const analysis = analyzeViewDefinition(
      selectSql,
      algorithm,
      cb.findTopLevelKeyword,
      cb.splitTopLevelCommas
    );
    session.views[viewName] = {
      name: viewName,
      query: selectSql,
      algorithm,
      checkOption,
      isUpdatable: analysis.isUpdatable,
      baseTable: analysis.baseTable,
      hasJoin: analysis.hasJoin,
      whereClause: analysis.whereClause,
    };
    session.warnings = [];
    const actionWord = orReplace ? 'creada/reemplazada' : 'creada';
    return {
      handled: true,
      ok: true,
      kind: 'info',
      message: `Query OK, 0 rows affected · Vista "${viewName}" ${actionWord} (ALGORITHM=${algorithm}, actualizable: ${analysis.isUpdatable ? 'YES' : 'NO'}).`,
      columns: [],
      rows: [],
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // ALTER [ALGORITHM = ...] [DEFINER = ...] [SQL SECURITY ...] VIEW name AS SELECT ...
  // -------------------------------------------------------------------------
  const alterViewMatch = normalizedQuery.match(
    /^alter\s+((?:algorithm\s*=\s*(?:merge|temptable|undefined)\s+)?(?:definer\s*=\s*\S+\s+)?(?:sql\s+security\s+(?:definer|invoker)\s+)?)view\s+([`'"a-zA-Z0-9_.]+)\s+as\s+([\s\S]+)$/i
  );
  if (alterViewMatch) {
    const algorithm = parseViewHeaderOptions(alterViewMatch[1] ?? '');
    const viewName = cleanIdent(alterViewMatch[2]);
    const { selectSql, checkOption } = stripViewCheckOption(alterViewMatch[3]);
    if (!session.views[viewName]) {
      return {
        handled: true,
        ok: false,
        error: `ERROR 1146 (42S02): Table 'tienda_mysql.${viewName}' doesn't exist.`,
        hint: `La vista "${viewName}" no existe todavía. Creala con CREATE VIEW o usá CREATE OR REPLACE VIEW.`,
      };
    }
    const checkRes = cb.executeSelect(selectSql, session);
    if (!checkRes.ok) {
      return {
        handled: true,
        ok: false,
        error: checkRes.error ?? 'Error en la consulta SELECT de ALTER VIEW.',
        hint: checkRes.hint,
      };
    }
    const analysis = analyzeViewDefinition(
      selectSql,
      algorithm,
      cb.findTopLevelKeyword,
      cb.splitTopLevelCommas
    );
    session.views[viewName] = {
      name: viewName,
      query: selectSql,
      algorithm,
      checkOption,
      isUpdatable: analysis.isUpdatable,
      baseTable: analysis.baseTable,
      hasJoin: analysis.hasJoin,
      whereClause: analysis.whereClause,
    };
    session.warnings = [];
    return {
      handled: true,
      ok: true,
      kind: 'info',
      message: `Query OK, 0 rows affected · Vista "${viewName}" modificada (ALGORITHM=${algorithm}, actualizable: ${analysis.isUpdatable ? 'YES' : 'NO'}).`,
      columns: [],
      rows: [],
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // ALTER TABLE name action1, action2, ...
  // -------------------------------------------------------------------------
  const alterMatch = normalizedQuery.match(
    /^alter\s+table\s+([`'"a-zA-Z0-9_.]+)\s+([\s\S]+)$/i
  );
  if (alterMatch) {
    let currentName = cleanIdent(alterMatch[1]);
    const schema = session.schemas[currentName];
    if (!schema) {
      return {
        handled: true,
        ok: false,
        error: `ERROR 1146 (42S02): Table 'tienda_mysql.${currentName}' doesn't exist.`,
      };
    }
    const actions = cb.splitTopLevelCommas(alterMatch[2]);
    const summary: string[] = [];

    for (const rawAction of actions) {
      const action = rawAction.trim();
      if (!action) continue;

      // Ignore online DDL hints & table options
      if (/^(algorithm|lock|engine|default\s+charset|charset|collate|comment)\s*=/i.test(action)) {
        const cm = action.match(/^comment\s*=\s*['"]([^'"]*)['"]$/i);
        if (cm) schema.comment = cm[1];
        continue;
      }

      // RENAME [TO | AS] new_name
      const renameTblMatch = action.match(
        /^rename(?:\s+(?:to|as))?\s+([`'"a-zA-Z0-9_.]+)$/i
      );
      if (renameTblMatch && !/^rename\s+column\b/i.test(action)) {
        const newName = cleanIdent(renameTblMatch[1]);
        if (session.schemas[newName]) {
          return {
            handled: true,
            ok: false,
            error: `ERROR 1050 (42S01): Table '${newName}' already exists.`,
          };
        }
        // Update referencing FKs across all tables
        for (const t of Object.keys(session.schemas)) {
          for (const fk of session.schemas[t].foreignKeys) {
            if (fk.refTable === currentName) fk.refTable = newName;
          }
        }
        session.schemas[newName] = { ...schema, name: newName };
        session.tables[newName] = session.tables[currentName];
        session.nextAutoId[newName] = session.nextAutoId[currentName];
        delete session.schemas[currentName];
        delete session.tables[currentName];
        delete session.nextAutoId[currentName];
        currentName = newName;
        summary.push(`renombrada a "${newName}"`);
        continue;
      }

      // RENAME COLUMN old TO new
      const renameColMatch = action.match(
        /^rename\s+column\s+([`'"a-zA-Z0-9_]+)\s+to\s+([`'"a-zA-Z0-9_]+)$/i
      );
      if (renameColMatch) {
        const oldCol = cleanIdent(renameColMatch[1]);
        const newCol = cleanIdent(renameColMatch[2]);
        const idx = schema.columns.indexOf(oldCol);
        if (idx === -1) {
          return {
            handled: true,
            ok: false,
            error: `ERROR 1054 (42S22): Unknown column '${oldCol}' in '${currentName}'.`,
          };
        }
        schema.columns[idx] = newCol;
        if (schema.columnTypes && schema.columnTypes[oldCol] !== undefined) {
          schema.columnTypes[newCol] = schema.columnTypes[oldCol];
          delete schema.columnTypes[oldCol];
        }
        if (schema.primaryKey === oldCol) schema.primaryKey = newCol;
        if (schema.autoIncrementCol === oldCol) schema.autoIncrementCol = newCol;
        schema.notNullCols = schema.notNullCols.map((c) => (c === oldCol ? newCol : c));
        schema.uniqueCols = schema.uniqueCols.map((c) => (c === oldCol ? newCol : c));
        if (oldCol in schema.defaults) {
          schema.defaults[newCol] = schema.defaults[oldCol];
          delete schema.defaults[oldCol];
        }
        for (const r of session.tables[currentName] ?? []) {
          r[newCol] = r[oldCol];
          delete r[oldCol];
        }
        summary.push(`columna "${oldCol}" → "${newCol}"`);
        continue;
      }

      // ADD CONSTRAINT ... UNIQUE | CHECK | FOREIGN KEY
      const addFkMatch = action.match(
        /^add\s+(?:constraint\s+([`'"a-zA-Z0-9_]+)\s+)?foreign\s+key\s*\(([^)]+)\)\s+references\s+([`'"a-zA-Z0-9_.]+)\s*\(([^)]+)\)(?:[\s\S]*?(on\s+delete\s+(cascade|set\s+null|restrict)))?/i
      );
      if (addFkMatch) {
        const onDelRaw = (addFkMatch[6] ?? 'restrict').toUpperCase().replace(/\s+/g, ' ');
        const fkName = addFkMatch[1]
          ? cleanIdent(addFkMatch[1])
          : `fk_${currentName}_${cleanIdent(addFkMatch[2])}`;
        schema.foreignKeys.push({
          name: fkName,
          column: cleanIdent(addFkMatch[2]),
          refTable: cleanIdent(addFkMatch[3]),
          refColumn: cleanIdent(addFkMatch[4]),
          onDelete:
            onDelRaw === 'CASCADE'
              ? 'CASCADE'
              : onDelRaw === 'SET NULL'
                ? 'SET NULL'
                : 'RESTRICT',
        });
        summary.push(`FK "${fkName}" agregada`);
        continue;
      }

      const addUqMatch = action.match(
        /^add\s+(?:constraint\s+([`'"a-zA-Z0-9_]+)\s+)?unique(?:\s+(?:key|index))?\s*\(([^)]+)\)/i
      );
      if (addUqMatch) {
        const col = cleanIdent(addUqMatch[2].split(',')[0]);
        if (!schema.uniqueCols.includes(col)) schema.uniqueCols.push(col);
        if (addUqMatch[1]) {
          schema.uniqueConstraints = schema.uniqueConstraints ?? {};
          schema.uniqueConstraints[col] = cleanIdent(addUqMatch[1]);
        }
        summary.push(`UNIQUE(${col}) agregado`);
        continue;
      }

      const addChkMatch = action.match(
        /^add\s+(?:constraint\s+([`'"a-zA-Z0-9_]+)\s+)?check\s*\(([\s\S]+)\)$/i
      );
      if (addChkMatch) {
        const name = addChkMatch[1] ? cleanIdent(addChkMatch[1]) : `chk_${(schema.checks?.length ?? 0) + 1}`;
        schema.checks = schema.checks ?? [];
        schema.checks.push({ name, expr: addChkMatch[2].trim() });
        summary.push(`CHECK "${name}" agregado`);
        continue;
      }

      if (/^add\s+(?:index|key)\b/i.test(action)) {
        summary.push('índice agregado');
        continue;
      }

      // ADD [COLUMN] col type [constraints] [FIRST | AFTER ref]
      const addColMatch = action.match(/^add\s+(?:column\s+)?([\s\S]+)$/i);
      if (addColMatch) {
        let body = addColMatch[1].trim();
        let posMode: 'end' | 'first' | 'after' = 'end';
        let afterCol = '';
        const afterMatch = body.match(/\s+after\s+([`'"a-zA-Z0-9_]+)$/i);
        if (afterMatch) {
          posMode = 'after';
          afterCol = cleanIdent(afterMatch[1]);
          body = body.slice(0, afterMatch.index).trim();
        } else if (/\s+first$/i.test(body)) {
          posMode = 'first';
          body = body.replace(/\s+first$/i, '').trim();
        }
        const parsed = parseColumnDef(body);
        if (!parsed) {
          return {
            handled: true,
            ok: false,
            error: `Sintaxis de ADD COLUMN inválida: "${action}".`,
          };
        }
        if (schema.columns.includes(parsed.colName)) {
          return {
            handled: true,
            ok: false,
            error: `ERROR 1060 (42S21): Duplicate column name '${parsed.colName}'.`,
          };
        }
        const existingRows = session.tables[currentName] ?? [];
        if (parsed.isNotNull && !parsed.hasDefault && existingRows.length > 0) {
          return {
            handled: true,
            ok: false,
            error: `ERROR 1138 (22004): Invalid use of NULL value. La tabla "${currentName}" ya tiene filas; agregá un DEFAULT para la columna NOT NULL "${parsed.colName}".`,
          };
        }
        if (posMode === 'first') {
          schema.columns.unshift(parsed.colName);
        } else if (posMode === 'after') {
          const refIdx = schema.columns.indexOf(afterCol);
          if (refIdx === -1) schema.columns.push(parsed.colName);
          else schema.columns.splice(refIdx + 1, 0, parsed.colName);
        } else {
          schema.columns.push(parsed.colName);
        }
        schema.columnTypes = schema.columnTypes ?? {};
        schema.columnTypes[parsed.colName] = parsed.colType;
        if (parsed.isNotNull && !schema.notNullCols.includes(parsed.colName)) {
          schema.notNullCols.push(parsed.colName);
        }
        if (parsed.isUnique && !schema.uniqueCols.includes(parsed.colName)) {
          schema.uniqueCols.push(parsed.colName);
        }
        if (parsed.hasDefault) {
          schema.defaults[parsed.colName] = parsed.defaultVal;
        }
        const initVal = parsed.hasDefault
          ? parsed.defaultVal === 'CURRENT_TIMESTAMP'
            ? formatNowMysqlTimestamp()
            : parsed.defaultVal
          : null;
        for (const r of existingRows) {
          r[parsed.colName] = initVal;
        }
        summary.push(`columna "${parsed.colName}" agregada`);
        continue;
      }

      // MODIFY [COLUMN] col type [constraints] [FIRST | AFTER ref]
      const modColMatch = action.match(/^modify\s+(?:column\s+)?([\s\S]+)$/i);
      if (modColMatch) {
        let body = modColMatch[1].trim();
        let posMode: 'keep' | 'first' | 'after' = 'keep';
        let afterCol = '';
        const afterMatch = body.match(/\s+after\s+([`'"a-zA-Z0-9_]+)$/i);
        if (afterMatch) {
          posMode = 'after';
          afterCol = cleanIdent(afterMatch[1]);
          body = body.slice(0, afterMatch.index).trim();
        } else if (/\s+first$/i.test(body)) {
          posMode = 'first';
          body = body.replace(/\s+first$/i, '').trim();
        }
        const parsed = parseColumnDef(body);
        if (!parsed || !schema.columns.includes(parsed.colName)) {
          return {
            handled: true,
            ok: false,
            error: `ERROR 1054 (42S22): Unknown column '${parsed?.colName ?? body}' in '${currentName}'.`,
          };
        }
        const existingRows = session.tables[currentName] ?? [];
        if (parsed.isNotNull) {
          const hasNull = existingRows.some(
            (r) => r[parsed.colName] === null || r[parsed.colName] === undefined
          );
          if (hasNull) {
            return {
              handled: true,
              ok: false,
              error: `ERROR 1138 (22004): Invalid use of NULL value en columna '${parsed.colName}'.`,
              hint: `Primero actualizá las filas NULL con UPDATE ${currentName} SET ${parsed.colName} = ... WHERE ${parsed.colName} IS NULL;`,
            };
          }
          if (!schema.notNullCols.includes(parsed.colName)) {
            schema.notNullCols.push(parsed.colName);
          }
        } else if (schema.primaryKey !== parsed.colName) {
          schema.notNullCols = schema.notNullCols.filter((c) => c !== parsed.colName);
        }
        schema.columnTypes = schema.columnTypes ?? {};
        schema.columnTypes[parsed.colName] = parsed.colType;
        if (parsed.hasDefault) {
          schema.defaults[parsed.colName] = parsed.defaultVal;
        } else {
          delete schema.defaults[parsed.colName];
        }
        if (posMode === 'first') {
          schema.columns = [
            parsed.colName,
            ...schema.columns.filter((c) => c !== parsed.colName),
          ];
        } else if (posMode === 'after') {
          const without = schema.columns.filter((c) => c !== parsed.colName);
          const refIdx = without.indexOf(afterCol);
          if (refIdx === -1) without.push(parsed.colName);
          else without.splice(refIdx + 1, 0, parsed.colName);
          schema.columns = without;
        }
        summary.push(`columna "${parsed.colName}" modificada`);
        continue;
      }

      // CHANGE [COLUMN] old new type [constraints]
      const chgColMatch = action.match(
        /^change\s+(?:column\s+)?([`'"a-zA-Z0-9_]+)\s+([\s\S]+)$/i
      );
      if (chgColMatch) {
        const oldCol = cleanIdent(chgColMatch[1]);
        const idx = schema.columns.indexOf(oldCol);
        if (idx === -1) {
          return {
            handled: true,
            ok: false,
            error: `ERROR 1054 (42S22): Unknown column '${oldCol}' in '${currentName}'.`,
          };
        }
        const parsed = parseColumnDef(chgColMatch[2]);
        if (!parsed) {
          return {
            handled: true,
            ok: false,
            error: `Sintaxis de CHANGE COLUMN inválida: "${action}".`,
          };
        }
        schema.columns[idx] = parsed.colName;
        schema.columnTypes = schema.columnTypes ?? {};
        delete schema.columnTypes[oldCol];
        schema.columnTypes[parsed.colName] = parsed.colType;
        if (schema.primaryKey === oldCol) schema.primaryKey = parsed.colName;
        if (schema.autoIncrementCol === oldCol) schema.autoIncrementCol = parsed.colName;
        schema.notNullCols = schema.notNullCols.filter((c) => c !== oldCol);
        if (parsed.isNotNull && !schema.notNullCols.includes(parsed.colName)) {
          schema.notNullCols.push(parsed.colName);
        }
        if (parsed.hasDefault) schema.defaults[parsed.colName] = parsed.defaultVal;
        delete schema.defaults[oldCol];
        for (const r of session.tables[currentName] ?? []) {
          r[parsed.colName] = r[oldCol];
          if (parsed.colName !== oldCol) delete r[oldCol];
        }
        summary.push(`columna "${oldCol}" → "${parsed.colName}"`);
        continue;
      }

      // ALTER [COLUMN] col SET DEFAULT ... | DROP DEFAULT
      const alterColDefMatch = action.match(
        /^alter\s+(?:column\s+)?([`'"a-zA-Z0-9_]+)\s+(set\s+default\s+([\s\S]+)|drop\s+default)$/i
      );
      if (alterColDefMatch) {
        const col = cleanIdent(alterColDefMatch[1]);
        if (!schema.columns.includes(col)) {
          return {
            handled: true,
            ok: false,
            error: `ERROR 1054 (42S22): Unknown column '${col}' in '${currentName}'.`,
          };
        }
        if (/^drop/i.test(alterColDefMatch[2])) {
          delete schema.defaults[col];
          summary.push(`DEFAULT de "${col}" eliminado`);
        } else {
          const rawDv = alterColDefMatch[3].trim();
          if (/^null$/i.test(rawDv)) schema.defaults[col] = null;
          else if (/^true$/i.test(rawDv)) schema.defaults[col] = true;
          else if (/^false$/i.test(rawDv)) schema.defaults[col] = false;
          else if (/^current_timestamp$/i.test(rawDv)) schema.defaults[col] = 'CURRENT_TIMESTAMP';
          else if (rawDv.startsWith("'") || rawDv.startsWith('"')) {
            schema.defaults[col] = rawDv.slice(1, -1);
          } else {
            schema.defaults[col] = Number(rawDv);
          }
          summary.push(`DEFAULT de "${col}" actualizado`);
        }
        continue;
      }

      // DROP FOREIGN KEY name
      const dropFkMatch = action.match(/^drop\s+foreign\s+key\s+([`'"a-zA-Z0-9_]+)$/i);
      if (dropFkMatch) {
        const fkName = cleanIdent(dropFkMatch[1]);
        const before = schema.foreignKeys.length;
        schema.foreignKeys = schema.foreignKeys.filter(
          (fk) => (fk.name ?? '').toLowerCase() !== fkName
        );
        if (schema.foreignKeys.length === before) {
          return {
            handled: true,
            ok: false,
            error: `ERROR 1091 (42000): Can't DROP '${fkName}'; check that column/key exists.`,
          };
        }
        summary.push(`FK "${fkName}" eliminada`);
        continue;
      }

      // DROP CHECK name
      const dropChkMatch = action.match(/^drop\s+check\s+([`'"a-zA-Z0-9_]+)$/i);
      if (dropChkMatch) {
        const name = cleanIdent(dropChkMatch[1]);
        schema.checks = (schema.checks ?? []).filter((c) => c.name !== name);
        summary.push(`CHECK "${name}" eliminado`);
        continue;
      }

      // DROP INDEX name
      const dropIdxMatch = action.match(/^drop\s+index\s+([`'"a-zA-Z0-9_]+)$/i);
      if (dropIdxMatch) {
        const idxName = cleanIdent(dropIdxMatch[1]);
        if (schema.uniqueConstraints) {
          for (const col of Object.keys(schema.uniqueConstraints)) {
            if (schema.uniqueConstraints[col] === idxName) {
              schema.uniqueCols = schema.uniqueCols.filter((c) => c !== col);
              delete schema.uniqueConstraints[col];
            }
          }
        }
        summary.push(`índice "${idxName}" eliminado`);
        continue;
      }

      // DROP [COLUMN] col
      const dropColMatch = action.match(/^drop\s+(?:column\s+)?([`'"a-zA-Z0-9_]+)$/i);
      if (dropColMatch) {
        const col = cleanIdent(dropColMatch[1]);
        if (!schema.columns.includes(col)) {
          return {
            handled: true,
            ok: false,
            error: `ERROR 1091 (42000): Can't DROP '${col}'; check that column/key exists.`,
          };
        }
        if (schema.columns.length <= 1) {
          return {
            handled: true,
            ok: false,
            error: "ERROR 1090 (42000): You can't delete all columns with ALTER TABLE; use DROP TABLE instead.",
          };
        }
        const fkUsing = schema.foreignKeys.find((fk) => fk.column === col);
        if (fkUsing) {
          return {
            handled: true,
            ok: false,
            error: `ERROR 1828 (HY000): Cannot drop column '${col}': needed in a foreign key constraint '${fkUsing.name ?? 'fk'}'.`,
            hint: `Primero eliminá la clave foránea con DROP FOREIGN KEY ${fkUsing.name ?? 'fk'}.`,
          };
        }
        schema.columns = schema.columns.filter((c) => c !== col);
        schema.notNullCols = schema.notNullCols.filter((c) => c !== col);
        schema.uniqueCols = schema.uniqueCols.filter((c) => c !== col);
        if (schema.columnTypes) delete schema.columnTypes[col];
        delete schema.defaults[col];
        for (const r of session.tables[currentName] ?? []) {
          delete r[col];
        }
        summary.push(`columna "${col}" eliminada`);
        continue;
      }

      return {
        handled: true,
        ok: false,
        error: `Acción ALTER TABLE no reconocida: "${action}".`,
      };
    }

    return {
      handled: true,
      ok: true,
      kind: 'info',
      message: `Query OK, 0 rows affected · ${summary.length > 0 ? summary.join(', ') : `ALTER TABLE ${currentName} ejecutado.`}`,
      columns: [],
      rows: [],
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // RENAME TABLE old1 TO new1 [, old2 TO new2, ...]  (atomic! tables & views)
  // -------------------------------------------------------------------------
  const renameTablesMatch = normalizedQuery.match(/^rename\s+table\s+([\s\S]+)$/i);
  if (renameTablesMatch) {
    const rawPairs = cb.splitTopLevelCommas(renameTablesMatch[1]);
    const pairs: Array<{ from: string; to: string }> = [];
    for (const rp of rawPairs) {
      const m = rp.trim().match(/^([`'"a-zA-Z0-9_.]+)\s+to\s+([`'"a-zA-Z0-9_.]+)$/i);
      if (!m) {
        return {
          handled: true,
          ok: false,
          error: `Sintaxis de RENAME TABLE inválida cerca de "${rp.trim()}". Usá: RENAME TABLE vieja TO nueva;`,
        };
      }
      pairs.push({ from: cleanIdent(m[1]), to: cleanIdent(m[2]) });
    }
    const sources = new Set(pairs.map((p) => p.from));
    for (const p of pairs) {
      const existsTable = Boolean(session.schemas[p.from]);
      const existsView = Boolean(session.views[p.from]);
      if (!existsTable && !existsView) {
        return {
          handled: true,
          ok: false,
          error: `ERROR 1146 (42S02): Table 'tienda_mysql.${p.from}' doesn't exist.`,
        };
      }
      const destExists = Boolean(session.schemas[p.to] || session.views[p.to]);
      if (destExists && !sources.has(p.to)) {
        return {
          handled: true,
          ok: false,
          error: `ERROR 1050 (42S01): Table '${p.to}' already exists.`,
        };
      }
    }
    // Atomic snapshot for swaps (tables and views)
    const savedSchemas: Record<string, DmlTableSchema> = {};
    const savedTables: Record<string, SqlRow[]> = {};
    const savedNext: Record<string, number> = {};
    const savedViews: Record<string, DmlViewDef> = {};
    const refMap = new Map<string, string>();
    for (const p of pairs) {
      if (session.schemas[p.from]) {
        savedSchemas[p.from] = session.schemas[p.from];
        savedTables[p.from] = session.tables[p.from];
        savedNext[p.from] = session.nextAutoId[p.from];
      } else if (session.views[p.from]) {
        savedViews[p.from] = session.views[p.from];
      }
      refMap.set(p.from, p.to);
    }
    for (const p of pairs) {
      if (savedSchemas[p.from]) {
        delete session.schemas[p.from];
        delete session.tables[p.from];
        delete session.nextAutoId[p.from];
      } else if (savedViews[p.from]) {
        delete session.views[p.from];
      }
    }
    for (const p of pairs) {
      if (savedSchemas[p.from]) {
        session.schemas[p.to] = { ...savedSchemas[p.from], name: p.to };
        session.tables[p.to] = savedTables[p.from];
        session.nextAutoId[p.to] = savedNext[p.from];
      } else if (savedViews[p.from]) {
        session.views[p.to] = { ...savedViews[p.from], name: p.to };
      }
    }
    // Update FKs pointing to renamed tables
    for (const t of Object.keys(session.schemas)) {
      for (const fk of session.schemas[t].foreignKeys) {
        const mapped = refMap.get(fk.refTable);
        if (mapped) fk.refTable = mapped;
      }
    }
    return {
      handled: true,
      ok: true,
      kind: 'info',
      message: `Query OK, 0 rows affected · ${pairs.map((p) => `"${p.from}" → "${p.to}"`).join(', ')}.`,
      columns: [],
      rows: [],
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // DROP VIEW [IF EXISTS] v1 [, v2, ...]
  // -------------------------------------------------------------------------
  const dropViewMatch = normalizedQuery.match(
    /^drop\s+view\s+(if\s+exists\s+)?([\s\S]+)$/i
  );
  if (dropViewMatch) {
    const ifExists = Boolean(dropViewMatch[1]);
    const viewNames = cb.splitTopLevelCommas(dropViewMatch[2]).map(cleanIdent).filter(Boolean);
    const dropped: string[] = [];
    const newWarnings: Array<{ Level: 'Note'; Code: number; Message: string }> = [];

    if (!ifExists) {
      for (const viewName of viewNames) {
        if (!session.views[viewName]) {
          return {
            handled: true,
            ok: false,
            error: `ERROR 1051 (42S02): Unknown table 'tienda_mysql.${viewName}'.`,
            hint: `Usá DROP VIEW IF EXISTS ${viewName}; para evitar el error si la vista no existe.`,
          };
        }
      }
    }

    for (const viewName of viewNames) {
      if (!session.views[viewName]) {
        if (ifExists) {
          newWarnings.push({
            Level: 'Note',
            Code: 1051,
            Message: `Unknown table 'tienda_mysql.${viewName}'`,
          });
        }
        continue;
      }
      delete session.views[viewName];
      dropped.push(`"${viewName}"`);
    }

    session.warnings = newWarnings;
    const parts: string[] = [];
    if (dropped.length > 0) parts.push(`vista(s) eliminada(s): ${dropped.join(', ')}`);
    if (newWarnings.length > 0) {
      parts.push(`${newWarnings.length} note${newWarnings.length > 1 ? 's' : ''} (consultá SHOW WARNINGS;)`);
    }
    return {
      handled: true,
      ok: true,
      kind: 'info',
      message: `Query OK, 0 rows affected${newWarnings.length > 0 ? `, ${newWarnings.length} warning${newWarnings.length > 1 ? 's' : ''}` : ''} · ${parts.join(' · ') || 'sin cambios.'}`,
      columns: [],
      rows: [],
      normalizedQuery,
    };
  }

  // -------------------------------------------------------------------------
  // DROP [TEMPORARY] TABLE [IF EXISTS] t1 [, t2, ...]
  // -------------------------------------------------------------------------
  const dropMatch = normalizedQuery.match(
    /^drop\s+(temporary\s+)?table\s+(if\s+exists\s+)?([\s\S]+)$/i
  );
  if (dropMatch) {
    const onlyTemp = Boolean(dropMatch[1]);
    const ifExists = Boolean(dropMatch[2]);
    const tableNames = cb.splitTopLevelCommas(dropMatch[3]).map(cleanIdent).filter(Boolean);
    const droppingSet = new Set(tableNames);
    const dropped: string[] = [];
    const notes: string[] = [];

    // Validate all before deleting
    for (const tableName of tableNames) {
      const schema = session.schemas[tableName];
      if (!schema || (onlyTemp && !schema.isTemporary)) {
        if (ifExists) {
          notes.push(`"${tableName}" no existía`);
          continue;
        }
        return {
          handled: true,
          ok: false,
          error: `ERROR 1051 (42S02): Unknown table '${tableName}'.`,
        };
      }
      const refs = getReferencingForeignKeys(session, tableName).filter(
        (r) => !droppingSet.has(r.childTable)
      );
      if (session.foreignKeyChecks && refs.length > 0) {
        return {
          handled: true,
          ok: false,
          error: `ERROR 3730 (HY000): Cannot drop table '${tableName}' referenced by a foreign key constraint on '${refs[0].childTable}'.`,
        };
      }
    }

    for (const tableName of tableNames) {
      const schema = session.schemas[tableName];
      if (!schema || (onlyTemp && !schema.isTemporary)) continue;
      delete session.schemas[tableName];
      delete session.tables[tableName];
      delete session.nextAutoId[tableName];
      dropTriggersForTable(session, tableName);
      dropped.push(`"${tableName}"`);
    }

    const parts: string[] = [];
    if (dropped.length > 0) parts.push(`eliminada(s): ${dropped.join(', ')}`);
    if (notes.length > 0) parts.push(`${notes.length} note (${notes.join(', ')})`);
    return {
      handled: true,
      ok: true,
      kind: 'info',
      message: `Query OK, 0 rows affected · ${parts.join(' · ') || 'sin cambios.'}`,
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
    let targetView: DmlViewDef | null = null;
    let tableName = cleanIdent(tableMatch[1]);
    rest = rest.slice(tableMatch[1].length).trim();

    if (!session.schemas[tableName] && session.views[tableName]) {
      const v = session.views[tableName];
      if (!v.isUpdatable || !v.baseTable || v.hasJoin) {
        return {
          handled: true,
          ok: false,
          error: `ERROR 1288 (HY000): The target table ${v.name} of the INSERT is not updatable.`,
          hint: 'Una vista no es actualizable si usa GROUP BY, agregados, DISTINCT, HAVING, UNION, JOIN o ALGORITHM = TEMPTABLE.',
        };
      }
      targetView = v;
      tableName = v.baseTable;
    }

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

      // Fire BEFORE INSERT triggers (can mutate NEW or SIGNAL to abort)
      const beforeInsRes = fireTriggers(
        'BEFORE',
        'INSERT',
        tableName,
        null,
        row,
        session,
        cb,
        (nestedStmt) => executeDmlStatement(nestedStmt, session, cb)
      );
      if (!beforeInsRes.ok) {
        return { handled: true, ok: false, error: beforeInsRes.error, hint: beforeInsRes.hint };
      }

      // NOT NULL checks after BEFORE INSERT triggers may have supplied defaults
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

      if (targetView?.checkOption && targetView.whereClause) {
        try {
          if (!cb.evaluateWhere(targetView.whereClause, row, tableName, session)) {
            return {
              handled: true,
              ok: false,
              error: `ERROR 1369 (HY000): CHECK OPTION failed 'tienda_mysql.${targetView.name}'.`,
              hint: `La fila insertada debe cumplir la condición de la vista: ${targetView.whereClause}`,
            };
          }
        } catch {
          return {
            handled: true,
            ok: false,
            error: `ERROR 1369 (HY000): CHECK OPTION failed 'tienda_mysql.${targetView.name}'.`,
          };
        }
      }

      workingRows.push(row);
      rowsAffected += 1;
      if (autoCol && autoAssigned && firstAssignedAutoId === null) {
        firstAssignedAutoId = Number(row[autoCol]);
      }
    }

    // Capture existing row count before committing so AFTER INSERT triggers fire only for new rows
    const insertedStart = (session.tables[tableName] ?? []).length;

    // Commit to session
    session.tables[tableName] = workingRows;
    session.nextAutoId[tableName] = workingNextAuto;
    session.warnings = newWarnings;
    if (firstAssignedAutoId !== null) {
      session.lastInsertId = firstAssignedAutoId;
    }

    // Fire AFTER INSERT triggers for inserted rows
    if (Object.values(session.triggers).some((t) => t.table === tableName && t.timing === 'AFTER' && t.event === 'INSERT')) {
      for (const insertedRow of workingRows.slice(insertedStart)) {
        const afterInsRes = fireTriggers(
          'AFTER',
          'INSERT',
          tableName,
          null,
          { ...insertedRow },
          session,
          cb,
          (nestedStmt) => executeDmlStatement(nestedStmt, session, cb)
        );
        if (!afterInsRes.ok) {
          return { handled: true, ok: false, error: afterInsRes.error, hint: afterInsRes.hint };
        }
      }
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
    let tableName = cleanIdent(tableRaw.split(/\s+/)[0]);
    let targetView: DmlViewDef | null = null;
    if (!session.schemas[tableName] && session.views[tableName]) {
      const v = session.views[tableName];
      if (!v.isUpdatable || !v.baseTable || v.hasJoin) {
        return {
          handled: true,
          ok: false,
          error: `ERROR 1288 (HY000): The target table ${v.name} of the UPDATE is not updatable.`,
          hint: 'Una vista no es actualizable si usa GROUP BY, agregados, DISTINCT, HAVING, UNION, JOIN o ALGORITHM = TEMPTABLE.',
        };
      }
      targetView = v;
      tableName = v.baseTable;
    }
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

    const effectiveWhere =
      targetView?.whereClause && whereRaw
        ? `(${targetView.whereClause}) AND (${whereRaw})`
        : targetView?.whereClause ?? whereRaw;

    const tableRows = session.tables[tableName];
    let targetIndices: number[] = [];
    try {
      for (let i = 0; i < tableRows.length; i += 1) {
        if (!effectiveWhere || cb.evaluateWhere(effectiveWhere, tableRows[i], tableName, session)) {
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
        // Fire BEFORE UPDATE triggers
        const beforeUpdRes = fireTriggers(
          'BEFORE',
          'UPDATE',
          tableName,
          { ...original },
          updated,
          session,
          cb,
          (nestedStmt) => executeDmlStatement(nestedStmt, session, cb)
        );
        if (!beforeUpdRes.ok) {
          return { handled: true, ok: false, error: beforeUpdRes.error, hint: beforeUpdRes.hint };
        }
        rowChanged = schema.columns.some((c) => original[c] !== updated[c]);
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
        if (targetView?.checkOption && targetView.whereClause) {
          if (!cb.evaluateWhere(targetView.whereClause, updated, tableName, session)) {
            return {
              handled: true,
              ok: false,
              error: `ERROR 1369 (HY000): CHECK OPTION failed 'tienda_mysql.${targetView.name}'.`,
              hint: `El nuevo valor incumple el filtro de la vista: ${targetView.whereClause}`,
            };
          }
        }
        workingRows[idx] = updated;
        if (rowChanged) changed += 1;
      }

      session.tables[tableName] = workingRows;
      session.warnings = [];

      // Fire AFTER UPDATE triggers
      if (Object.values(session.triggers).some((t) => t.table === tableName && t.timing === 'AFTER' && t.event === 'UPDATE')) {
        for (const idx of targetIndices) {
          const afterUpdRes = fireTriggers(
            'AFTER',
            'UPDATE',
            tableName,
            { ...tableRows[idx] },
            { ...workingRows[idx] },
            session,
            cb,
            (nestedStmt) => executeDmlStatement(nestedStmt, session, cb)
          );
          if (!afterUpdRes.ok) {
            return { handled: true, ok: false, error: afterUpdRes.error, hint: afterUpdRes.hint };
          }
        }
      }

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
    let tableName = cleanIdent(tableMatch[1]);
    let targetView: DmlViewDef | null = null;
    if (!session.schemas[tableName] && session.views[tableName]) {
      const v = session.views[tableName];
      if (!v.isUpdatable || !v.baseTable || v.hasJoin) {
        return {
          handled: true,
          ok: false,
          error: `ERROR 1288 (HY000): The target table ${v.name} of the DELETE is not updatable.`,
          hint: 'Una vista no es actualizable si usa GROUP BY, agregados, DISTINCT, HAVING, UNION, JOIN o ALGORITHM = TEMPTABLE.',
        };
      }
      targetView = v;
      tableName = v.baseTable;
    }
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

    const effectiveWhere =
      targetView?.whereClause && whereRaw
        ? `(${targetView.whereClause}) AND (${whereRaw})`
        : targetView?.whereClause ?? whereRaw;

    const tableRows = session.tables[tableName];
    let targetIndices: number[] = [];
    try {
      for (let i = 0; i < tableRows.length; i += 1) {
        if (!effectiveWhere || cb.evaluateWhere(effectiveWhere, tableRows[i], tableName, session)) {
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

    // Fire BEFORE DELETE triggers (can archive or cancel with SIGNAL)
    if (Object.values(session.triggers).some((t) => t.table === tableName && t.timing === 'BEFORE' && t.event === 'DELETE')) {
      for (const idx of targetIndices) {
        const beforeDelRes = fireTriggers(
          'BEFORE',
          'DELETE',
          tableName,
          { ...tableRows[idx] },
          null,
          session,
          cb,
          (nestedStmt) => executeDmlStatement(nestedStmt, session, cb)
        );
        if (!beforeDelRes.ok) {
          return { handled: true, ok: false, error: beforeDelRes.error, hint: beforeDelRes.hint };
        }
      }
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

    const deletedRows = targetIndices.map((idx) => ({ ...tableRows[idx] }));
    const toRemove = new Set(targetIndices);
    session.tables[tableName] = tableRows.filter((_, idx) => !toRemove.has(idx));
    session.warnings = [];

    // Fire AFTER DELETE triggers
    if (Object.values(session.triggers).some((t) => t.table === tableName && t.timing === 'AFTER' && t.event === 'DELETE')) {
      for (const oldRow of deletedRows) {
        const afterDelRes = fireTriggers(
          'AFTER',
          'DELETE',
          tableName,
          oldRow,
          null,
          session,
          cb,
          (nestedStmt) => executeDmlStatement(nestedStmt, session, cb)
        );
        if (!afterDelRes.ok) {
          return { handled: true, ok: false, error: afterDelRes.error, hint: afterDelRes.hint };
        }
      }
    }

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
