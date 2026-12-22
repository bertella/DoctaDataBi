export type SqlHighlightTokenKind =
  | 'comment'
  | 'string'
  | 'number'
  | 'keyword'
  | 'function'
  | 'operator'
  | 'plain';

export interface SqlHighlightToken {
  kind: SqlHighlightTokenKind;
  value: string;
}

const SQL_KEYWORDS = new Set([
  'SELECT',
  'FROM',
  'AS',
  'USE',
  'WHERE',
  'AND',
  'OR',
  'NOT',
  'NULL',
  'TRUE',
  'FALSE',
  'IS',
  'IN',
  'LIKE',
  'BETWEEN',
  'ORDER',
  'BY',
  'ASC',
  'DESC',
  'GROUP',
  'HAVING',
  'LIMIT',
  'OFFSET',
  'JOIN',
  'INNER',
  'LEFT',
  'RIGHT',
  'OUTER',
  'ON',
  'DISTINCT',
  'SHOW',
  'TABLES',
  'DESCRIBE',
  'EXPLAIN',
  'UNION',
  'ALL',
  'CASE',
  'WHEN',
  'THEN',
  'ELSE',
  'END',
  'INSERT',
  'INTO',
  'VALUES',
  'UPDATE',
  'SET',
  'DELETE',
  'CREATE',
  'DATABASE',
  'TABLE',
  'DROP',
  'ALTER',
  'WITH',
  'ROLLUP',
  'CAST',
  'CHAR',
  'SIGNED',
  'UNSIGNED',
  'DECIMAL',
  'EXISTS',
  'ANY',
  'SOME',
  'IGNORE',
  'REPLACE',
  'TRUNCATE',
  'DEFAULT',
  'AUTO_INCREMENT',
  'PRIMARY',
  'KEY',
  'UNIQUE',
  'FOREIGN',
  'REFERENCES',
  'CASCADE',
  'RESTRICT',
  'VARIABLES',
  'WARNINGS',
  'IF',
  'TEMPORARY',
  'ADD',
  'COLUMN',
  'MODIFY',
  'CHANGE',
  'RENAME',
  'TO',
  'FIRST',
  'AFTER',
  'CONSTRAINT',
  'CHECK',
  'INDEX',
  'ENGINE',
  'CHARSET',
  'COLLATE',
  'COMMENT',
  'SEPARATOR',
  'INT',
  'TINYINT',
  'BIGINT',
  'FLOAT',
  'VARCHAR',
  'TEXT',
  'BOOLEAN',
  'DATE',
  'TIME',
  'DATETIME',
  'TIMESTAMP',
  'ENUM',
  'CURRENT_DATE',
  'CURRENT_TIMESTAMP',
  'ALGORITHM',
  'LOCK',
  'CROSS',
  'LEADING',
  'TRAILING',
  'BOTH',
  'INTERVAL',
  'MOD',
  'VIEW',
  'VIEWS',
  'FULL',
  'MERGE',
  'TEMPTABLE',
  'UNDEFINED',
  'OPTION',
  'CASCADED',
  'LOCAL',
  'TABLE_TYPE',
  'INFORMATION_SCHEMA',
  'DEFINER',
  'SECURITY',
  'INVOKER',
  'PROCEDURE',
  'FUNCTION',
  'CALL',
  'BEGIN',
  'DELIMITER',
  'DECLARE',
  'OUT',
  'INOUT',
  'ELSEIF',
  'WHILE',
  'DO',
  'DETERMINISTIC',
  'SQL',
  'READS',
  'MODIFIES',
  'CONTAINS',
  'DATA',
  'NO',
  'STATUS',
  'ROUTINES',
  'GRANTS',
  'CURRENT_USER',
  'LEAVE',
  'ITERATE',
  'FOR',
  'LANGUAGE',
  'RETURNS',
  'RETURN',
  'TRIGGER',
  'TRIGGERS',
  'BEFORE',
  'EACH',
  'ROW',
  'SIGNAL',
  'SQLSTATE',
  'MESSAGE_TEXT',
  'PARAMETERS',
  'OLD',
  'NEW',
]);

const SQL_FUNCTIONS = new Set([
  'CONCAT',
  'CONCAT_WS',
  'NOW',
  'VERSION',
  'DATABASE',
  'CURDATE',
  'CURRENT_DATE',
  'CURRENT_TIMESTAMP',
  'UPPER',
  'LOWER',
  'LENGTH',
  'CHAR_LENGTH',
  'CHARACTER_LENGTH',
  'TRIM',
  'LTRIM',
  'RTRIM',
  'LCASE',
  'UCASE',
  'SUBSTRING',
  'SUBSTR',
  'SUBSTRING_INDEX',
  'INSTR',
  'LOCATE',
  'LEFT',
  'RIGHT',
  'REPLACE',
  'ROUND',
  'FLOOR',
  'CEIL',
  'CEILING',
  'TRUNCATE',
  'MOD',
  'RAND',
  'ABS',
  'PI',
  'MD5',
  'USER',
  'CURRENT_USER',
  'COUNT',
  'SUM',
  'AVG',
  'MIN',
  'MAX',
  'COALESCE',
  'IFNULL',
  'NULLIF',
  'IF',
  'YEAR',
  'MONTH',
  'DAY',
  'DAYOFMONTH',
  'DATE',
  'DATEDIFF',
  'DATE_ADD',
  'DATE_SUB',
  'DATE_FORMAT',
  'LAST_DAY',
  'DAYNAME',
  'MONTHNAME',
  'QUARTER',
  'LPAD',
  'GROUPING',
  'GROUP_CONCAT',
  'LAST_INSERT_ID',
]);

const TOKEN_COLOR_MAP: Record<SqlHighlightTokenKind, string> = {
  comment: 'text-[#6B7280] italic',
  string: 'text-[#0A7A3A]',
  number: 'text-[#B45309]',
  keyword: 'text-[#0052CC]',
  function: 'text-[#7C3AED]',
  operator: 'text-[#475569]',
  plain: 'text-[#111827]',
};

export function getSqlTokenClass(kind: SqlHighlightTokenKind): string {
  return TOKEN_COLOR_MAP[kind];
}

/**
 * Single-pass SQL tokenizer tailored for MySQL Workbench light-theme syntax coloring.
 * Preserves exact whitespace and characters so caret alignment stays pixel-accurate.
 */
export function tokenizeSqlForHighlight(sql: string): SqlHighlightToken[] {
  const tokens: SqlHighlightToken[] = [];
  let i = 0;
  const len = sql.length;

  while (i < len) {
    const ch = sql[i];
    const next = sql[i + 1];

    // Line comment: -- ...
    if (ch === '-' && next === '-') {
      let end = i + 2;
      while (end < len && sql[end] !== '\n') end++;
      tokens.push({ kind: 'comment', value: sql.slice(i, end) });
      i = end;
      continue;
    }

    // MySQL line comment: # ...
    if (ch === '#') {
      let end = i + 1;
      while (end < len && sql[end] !== '\n') end++;
      tokens.push({ kind: 'comment', value: sql.slice(i, end) });
      i = end;
      continue;
    }

    // Block comment: /* ... */
    if (ch === '/' && next === '*') {
      let end = i + 2;
      while (end < len && !(sql[end] === '*' && sql[end + 1] === '/')) end++;
      end = Math.min(len, end + 2);
      tokens.push({ kind: 'comment', value: sql.slice(i, end) });
      i = end;
      continue;
    }

    // Single or double quoted string literal
    if (ch === "'" || ch === '"') {
      const quote = ch;
      let end = i + 1;
      while (end < len) {
        if (sql[end] === '\\' && end + 1 < len) {
          end += 2;
          continue;
        }
        if (sql[end] === quote) {
          if (sql[end + 1] === quote) {
            end += 2;
            continue;
          }
          end++;
          break;
        }
        end++;
      }
      tokens.push({ kind: 'string', value: sql.slice(i, end) });
      i = end;
      continue;
    }

    // Numbers
    if (/[0-9]/.test(ch)) {
      let end = i + 1;
      while (end < len && /[0-9.]/.test(sql[end])) end++;
      tokens.push({ kind: 'number', value: sql.slice(i, end) });
      i = end;
      continue;
    }

    // Identifiers, keywords, functions
    if (/[a-zA-Z_]/.test(ch)) {
      let end = i + 1;
      while (end < len && /[a-zA-Z0-9_]/.test(sql[end])) end++;
      const word = sql.slice(i, end);
      const upper = word.toUpperCase();

      // Detect function call if followed by optional whitespace + "("
      let lookahead = end;
      while (lookahead < len && (sql[lookahead] === ' ' || sql[lookahead] === '\t')) {
        lookahead++;
      }
      const isCall = sql[lookahead] === '(';

      if (isCall && SQL_FUNCTIONS.has(upper)) {
        tokens.push({ kind: 'function', value: word });
      } else if (SQL_KEYWORDS.has(upper)) {
        tokens.push({ kind: 'keyword', value: word });
      } else {
        tokens.push({ kind: 'plain', value: word });
      }
      i = end;
      continue;
    }

    // Operators and punctuation
    if (/[*+\-/=<>!,;().]/.test(ch)) {
      tokens.push({ kind: 'operator', value: ch });
      i++;
      continue;
    }

    // Whitespace and everything else
    let end = i + 1;
    while (
      end < len &&
      !/[a-zA-Z0-9_'"*+\-/=<>!,;().#]/.test(sql[end])
    ) {
      end++;
    }
    tokens.push({ kind: 'plain', value: sql.slice(i, end) });
    i = end;
  }

  return tokens;
}
