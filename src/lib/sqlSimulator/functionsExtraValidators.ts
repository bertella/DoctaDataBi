import type { SqlExecutionResult } from './sqlEngine';
import type { SqlRow } from './tiendaDataset';
import type {
  ChallengeCheckItem,
  ChallengeValidationResult,
} from './challengeValidator';

interface PatternCheck {
  label: string;
  regex: RegExp;
  failMsg: string;
}

function makeFail(
  checks: ChallengeCheckItem[],
  feedback: string,
  priorFailedAttempts: number
): ChallengeValidationResult {
  const nextAttempts = priorFailedAttempts + 1;
  const baseLevel: 1 | 2 | 3 = nextAttempts >= 2 ? 3 : 1;
  return {
    passed: false,
    checks,
    feedback,
    hintLevel:
      baseLevel === 1 && checks.filter((c) => c.ok).length >= 2 ? 2 : baseLevel,
  };
}

function createFnValidator(opts: {
  requiredPatterns?: PatternCheck[];
  verifyRows: (
    rows: SqlRow[],
    columns: string[]
  ) => { ok: boolean; label: string; failMsg: string };
  successFeedback: string;
  emptyHint: string;
}) {
  return (
    sql: string,
    result: SqlExecutionResult,
    priorFailedAttempts = 0
  ): ChallengeValidationResult => {
    const clean = sql
      .replace(/--[^\n]*/g, '')
      .replace(/#[^\n]*/g, '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .trim();

    if (!clean) {
      return makeFail(
        [{ label: 'Consulta ingresada', ok: false }],
        opts.emptyHint,
        priorFailedAttempts
      );
    }

    const checks: ChallengeCheckItem[] = [];
    const errors: string[] = [];

    for (const p of opts.requiredPatterns ?? []) {
      const ok = p.regex.test(clean);
      checks.push({ label: p.label, ok });
      if (!ok) errors.push(p.failMsg);
    }

    if (!result.ok || result.kind !== 'rows') {
      checks.push({ label: 'Consulta SELECT válida', ok: false });
      return makeFail(
        checks,
        result.ok ? 'Se esperaba una consulta SELECT.' : result.error,
        priorFailedAttempts
      );
    }
    checks.push({ label: 'Ejecución sin errores', ok: true });

    const rowCheck = opts.verifyRows(result.rows, result.columns);
    checks.push({ label: rowCheck.label, ok: rowCheck.ok });
    if (!rowCheck.ok) errors.push(rowCheck.failMsg);

    const passed = checks.every((c) => c.ok);
    if (passed) {
      return {
        passed: true,
        feedback: opts.successFeedback,
        checks,
      };
    }
    return makeFail(
      checks,
      errors[0] || 'Revisá tu consulta y volvé a intentar.',
      priorFailedAttempts
    );
  };
}

function firstVal(rows: SqlRow[], colHint?: string) {
  if (rows.length === 0) return undefined;
  const r = rows[0];
  if (colHint) {
    const k = Object.keys(r).find(
      (key) => key.toLowerCase() === colHint.toLowerCase()
    );
    if (k !== undefined) return r[k];
  }
  return Object.values(r)[0];
}

function firstNum(rows: SqlRow[], colHint?: string): number | null {
  const v = firstVal(rows, colHint);
  return v === null || v === undefined ? null : Number(v);
}

// ===========================================================================
// 11.10 · CONCAT
// ===========================================================================
export const validateConcatReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa CONCAT()',
      regex: /\bconcat\s*\(/i,
      failMsg: 'Usá la función CONCAT(nombre, \' - $\', precio) sobre productos.',
    },
  ],
  verifyRows: (rows, cols) => {
    const ok =
      rows.length === 5 &&
      cols.some((c) => String(rows[0][c] ?? '').includes('iPhone 15 Pro') && String(rows[0][c] ?? '').includes('1299.99'));
    return {
      ok,
      label: 'Devuelve 5 filas con nombre y precio concatenados',
      failMsg: "Combiná nombre, ' - $' y precio desde productos con LIMIT 5.",
    };
  },
  successFeedback:
    '¡Exacto! CONCAT() convierte automáticamente los valores numéricos como precio a texto.',
  emptyHint: "SELECT CONCAT(nombre, ' - $', precio) AS producto_precio FROM productos LIMIT 5;",
});

export const validateConcatReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa CONCAT() con IFNULL() o COALESCE()',
      regex: /(?=[\s\S]*\bconcat\s*\()(?=[\s\S]*\b(?:ifnull|coalesce)\s*\()/i,
      failMsg: 'Envolvé telefono con IFNULL(telefono, ...) o COALESCE(telefono, ...) dentro de CONCAT().',
    },
  ],
  verifyRows: (rows, cols) => {
    const hasNoNull =
      rows.length === 9 &&
      rows.every((r) => cols.some((c) => r[c] !== null && String(r[c]).length > 0));
    const hasFallback =
      rows.some((r) =>
        cols.some((c) => String(r[c] ?? '').toLowerCase().includes('sin'))
      );
    return {
      ok: hasNoNull && hasFallback,
      label: 'Devuelve los 9 clientes sin resultados NULL',
      failMsg:
        "Asegurate de incluir los 9 clientes y reemplazar los NULL de telefono (por ejemplo con 'Sin teléfono').",
    };
  },
  successFeedback:
    '¡Muy bien! Así evitás que un NULL en una columna contamine toda la concatenación.',
  emptyHint:
    "SELECT CONCAT(nombre, ' - ', IFNULL(telefono, 'Sin teléfono')) AS contacto FROM clientes;",
});

export const validateConcatReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa CONCAT() dentro de WHERE con LIKE',
      regex: /\bwhere\b[\s\S]*\bconcat\s*\([\s\S]*\blike\b/i,
      failMsg: "Usá WHERE CONCAT(nombre, ' ', precio) LIKE '%Pro%'.",
    },
  ],
  verifyRows: (rows) => ({
    ok:
      rows.length >= 1 &&
      rows.some((r) =>
        Object.values(r).some((v) => String(v ?? '').includes('iPhone 15 Pro'))
      ),
    label: 'Filtra correctamente los productos que coinciden con Pro',
    failMsg: "Revisá el patrón LIKE '%Pro%' sobre CONCAT(nombre, ' ', precio).",
  }),
  successFeedback:
    '¡Excelente! Recordá que en tablas grandes aplicar CONCAT en el WHERE impide usar índices.',
  emptyHint:
    "SELECT nombre, precio FROM productos WHERE CONCAT(nombre, ' ', precio) LIKE '%Pro%';",
});

// ===========================================================================
// 11.11 · LENGTH
// ===========================================================================
export const validateLengthReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa LENGTH()',
      regex: /\blength\s*\(/i,
      failMsg: 'Usá LENGTH() sobre la cadena con tilde o eñe.',
    },
  ],
  verifyRows: (rows) => {
    const n = firstNum(rows);
    return {
      ok: rows.length === 1 && n === 5,
      label: "Devuelve 5 bytes para 'café'",
      failMsg: "Ejecutá SELECT LENGTH('café') AS bytes_cafe; (en UTF-8 'é' ocupa 2 bytes).",
    };
  },
  successFeedback:
    "¡Exacto! En UTF-8 la palabra 'café' tiene 4 caracteres pero ocupa 5 bytes.",
  emptyHint: "SELECT LENGTH('café') AS bytes_cafe;",
});

export const validateLengthReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Compara LENGTH() y CHAR_LENGTH()',
      regex: /(?=[\s\S]*\blength\s*\()(?=[\s\S]*\bchar(?:acter)?_length\s*\()/i,
      failMsg: 'Incluí LENGTH(nombre) y CHAR_LENGTH(nombre) en el SELECT.',
    },
  ],
  verifyRows: (rows, cols) => {
    const ok =
      rows.length === 11 &&
      cols.length >= 3 &&
      rows.some((r) => {
        const nums = cols.map((c) => Number(r[c])).filter((v) => !Number.isNaN(v));
        return nums.length >= 2 && nums[0] !== nums[1];
      });
    return {
      ok,
      label: 'Muestra los 11 productos detectando diferencias bytes vs caracteres',
      failMsg: 'Consultá nombre, LENGTH(nombre) y CHAR_LENGTH(nombre) FROM productos;',
    };
  },
  successFeedback:
    '¡Impecable! Cuando LENGTH y CHAR_LENGTH difieren, el texto contiene caracteres multibyte UTF-8.',
  emptyHint:
    'SELECT nombre, LENGTH(nombre) AS bytes, CHAR_LENGTH(nombre) AS caracteres FROM productos;',
});

export const validateLengthReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Filtra con LENGTH() en WHERE',
      regex: /\bwhere\b[\s\S]*\blength\s*\(\s*nombre\s*\)\s*<\s*15/i,
      failMsg: 'Usá WHERE LENGTH(nombre) < 15 sobre productos.',
    },
  ],
  verifyRows: (rows) => ({
    ok: rows.length === 4,
    label: 'Devuelve los 4 productos con menos de 15 bytes',
    failMsg: 'Ejecutá SELECT nombre, LENGTH(nombre) AS longitud FROM productos WHERE LENGTH(nombre) < 15;',
  }),
  successFeedback:
    '¡Muy bien! Así identificás textos cortos midiendo su tamaño exacto en bytes.',
  emptyHint:
    'SELECT nombre, LENGTH(nombre) AS longitud FROM productos WHERE LENGTH(nombre) < 15;',
});

// ===========================================================================
// 11.12 · CHAR_LENGTH
// ===========================================================================
export const validateCharLengthReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa CHAR_LENGTH() o CHARACTER_LENGTH()',
      regex: /\bchar(?:acter)?_length\s*\(/i,
      failMsg: "Usá CHAR_LENGTH('España') o CHARACTER_LENGTH('España').",
    },
  ],
  verifyRows: (rows) => {
    const n = firstNum(rows);
    return {
      ok: rows.length === 1 && n === 6,
      label: "Devuelve 6 caracteres para 'España'",
      failMsg: "Calculá CHAR_LENGTH('España') AS caracteres (debe devolver 6).",
    };
  },
  successFeedback:
    "¡Exacto! 'España' tiene 6 caracteres visibles aunque ocupe 7 bytes en UTF-8.",
  emptyHint: "SELECT CHAR_LENGTH('España') AS caracteres, LENGTH('España') AS bytes;",
});

export const validateCharLengthReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Ordena por CHAR_LENGTH(apellidos) DESC',
      regex: /\border\s+by\b[\s\S]*\bdesc\b/i,
      failMsg: 'Ordená los resultados de mayor a menor usando ORDER BY len_apellidos DESC.',
    },
    {
      label: 'Usa CHAR_LENGTH()',
      regex: /\bchar(?:acter)?_length\s*\(\s*apellidos\s*\)/i,
      failMsg: 'Calculá CHAR_LENGTH(apellidos) sobre clientes.',
    },
  ],
  verifyRows: (rows) => ({
    ok: rows.length === 5,
    label: 'Devuelve el top 5 de apellidos más largos',
    failMsg: 'Mostrá 5 clientes ordenados de mayor a menor por longitud de apellidos.',
  }),
  successFeedback:
    '¡Perfecto! CHAR_LENGTH te permite ordenar y analizar longitudes tal como las lee el usuario.',
  emptyHint:
    'SELECT nombre, apellidos, CHAR_LENGTH(apellidos) AS len_apellidos FROM clientes ORDER BY len_apellidos DESC LIMIT 5;',
});

export const validateCharLengthReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Combina CASE, CHAR_LENGTH(), LEFT() y CONCAT()',
      regex:
        /(?=[\s\S]*\bcase\b)(?=[\s\S]*\bchar(?:acter)?_length\s*\()(?=[\s\S]*\bleft\s*\()(?=[\s\S]*\bconcat\s*\()/i,
      failMsg:
        "Combiná CASE WHEN CHAR_LENGTH(nombre) > 15 THEN CONCAT(LEFT(nombre, 15), '...') ELSE nombre END.",
    },
  ],
  verifyRows: (rows) => ({
    ok:
      rows.length === 11 &&
      rows.some((r) =>
        Object.values(r).some((v) => String(v ?? '').endsWith('...'))
      ),
    label: 'Trunca los nombres largos con "..." en los 11 productos',
    failMsg: "Asegurate de truncar los nombres con más de 15 caracteres añadiendo '...'.",
  }),
  successFeedback:
    '¡Gran patrón! Mezclar CHAR_LENGTH con LEFT evita partir caracteres multibyte por la mitad.',
  emptyHint:
    "SELECT nombre, CASE WHEN CHAR_LENGTH(nombre) > 15 THEN CONCAT(LEFT(nombre, 15), '...') ELSE nombre END AS nombre_corto FROM productos;",
});

// ===========================================================================
// 11.13 · LEFT
// ===========================================================================
export const validateLeftReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa UPPER(LEFT(...))',
      regex: /\bupper\s*\(\s*left\s*\(\s*nombre\s*,\s*3\s*\)\s*\)/i,
      failMsg: 'Usá UPPER(LEFT(nombre, 3)) sobre la tabla categorias.',
    },
  ],
  verifyRows: (rows) => ({
    ok:
      rows.length === 10 &&
      rows.some((r) => Object.values(r).some((v) => v === 'ELE')),
    label: 'Genera los 10 códigos de 3 letras en mayúsculas',
    failMsg: 'Mostrá nombre y UPPER(LEFT(nombre, 3)) AS codigo FROM categorias;',
  }),
  successFeedback:
    '¡Excelente! Combinar UPPER() con LEFT() es un clásico para crear códigos y abreviaturas.',
  emptyHint: 'SELECT nombre, UPPER(LEFT(nombre, 3)) AS codigo FROM categorias;',
});

export const validateLeftReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Agrupa por LEFT(nombre, 1)',
      regex: /(?=[\s\S]*\bleft\s*\(\s*nombre\s*,\s*1\s*\))(?=[\s\S]*\bgroup\s+by\b)/i,
      failMsg: 'Usá LEFT(nombre, 1) junto con COUNT(*) y GROUP BY.',
    },
  ],
  verifyRows: (rows) => ({
    ok: rows.length >= 6 && rows.some((r) => Object.values(r).some((v) => Number(v) >= 2)),
    label: 'Agrupa los productos por su letra inicial',
    failMsg: 'Consultá LEFT(nombre, 1) AS inicial, COUNT(*) AS total FROM productos GROUP BY inicial ORDER BY total DESC;',
  }),
  successFeedback:
    '¡Muy bien! Agrupar por inicial es muy útil para índices alfabéticos o análisis de catálogos.',
  emptyHint:
    'SELECT LEFT(nombre, 1) AS inicial, COUNT(*) AS total FROM productos GROUP BY inicial ORDER BY total DESC;',
});

export const validateLeftReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa CONCAT() y LEFT(email, 3)',
      regex: /(?=[\s\S]*\bconcat\s*\()(?=[\s\S]*\bleft\s*\(\s*email\s*,\s*3\s*\))/i,
      failMsg: "Combiná CONCAT(LEFT(email, 3), '***@***') sobre clientes.",
    },
  ],
  verifyRows: (rows) => ({
    ok:
      rows.length === 9 &&
      rows.some((r) => Object.values(r).some((v) => String(v ?? '').includes('mar***'))),
    label: 'Enmascara los 9 emails mostrando solo las 3 primeras letras',
    failMsg: "Mostrá nombre y CONCAT(LEFT(email, 3), '***@***') AS email_oculto FROM clientes;",
  }),
  successFeedback:
    '¡Perfecto! Así ocultás información sensible en listados e interfaces.',
  emptyHint:
    "SELECT nombre, CONCAT(LEFT(email, 3), '***@***') AS email_oculto FROM clientes;",
});

// ===========================================================================
// 11.14 · RIGHT
// ===========================================================================
export const validateRightReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa RIGHT() con CHAR_LENGTH() e INSTR()',
      regex:
        /(?=[\s\S]*\bright\s*\()(?=[\s\S]*\bchar(?:acter)?_length\s*\()(?=[\s\S]*\binstr\s*\()/i,
      failMsg: "Usá RIGHT(email, CHAR_LENGTH(email) - INSTR(email, '@')).",
    },
  ],
  verifyRows: (rows) => ({
    ok:
      rows.length === 9 &&
      rows.some((r) => Object.values(r).some((v) => v === 'email.com')),
    label: 'Extrae el dominio email.com de los 9 clientes',
    failMsg: "Verificá la resta CHAR_LENGTH(email) - INSTR(email, '@') dentro de RIGHT().",
  }),
  successFeedback:
    '¡Brillante! Extraer dominios de correo combinando RIGHT, CHAR_LENGTH e INSTR es un patrón clásico.',
  emptyHint:
    "SELECT nombre, RIGHT(email, CHAR_LENGTH(email) - INSTR(email, '@')) AS dominio FROM clientes;",
});

export const validateRightReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa CONCAT() y RIGHT(telefono, 4)',
      regex: /(?=[\s\S]*\bconcat\s*\()(?=[\s\S]*\bright\s*\(\s*telefono\s*,\s*4\s*\))/i,
      failMsg: "Mostrá CONCAT('***-***-', RIGHT(telefono, 4)) filtrando WHERE telefono IS NOT NULL.",
    },
  ],
  verifyRows: (rows) => ({
    ok:
      rows.length === 7 &&
      rows.some((r) => Object.values(r).some((v) => String(v ?? '').endsWith('5678'))),
    label: 'Enmascara los 7 teléfonos no nulos mostrando los últimos 4 dígitos',
    failMsg: 'Filtrá los 7 clientes que tienen teléfono (WHERE telefono IS NOT NULL) y mostrá RIGHT(telefono, 4).',
  }),
  successFeedback:
    '¡Impecable! Enmascarar con RIGHT() protege la privacidad de los datos del cliente.',
  emptyHint:
    "SELECT nombre, CONCAT('***-', RIGHT(telefono, 4)) AS tel_parcial FROM clientes WHERE telefono IS NOT NULL;",
});

export const validateRightReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Combina LEFT(), RIGHT() y CONCAT()',
      regex:
        /(?=[\s\S]*\bleft\s*\()(?=[\s\S]*\bright\s*\()(?=[\s\S]*\bconcat\s*\()/i,
      failMsg: "Combiná CONCAT(LEFT(nombre, 3), '...', RIGHT(nombre, 3)) sobre productos.",
    },
  ],
  verifyRows: (rows) => ({
    ok:
      rows.length >= 1 &&
      rows.some((r) => Object.values(r).some((v) => String(v ?? '') === 'iPh...Pro')),
    label: "Abreviado incluye 'iPh...Pro' para iPhone 15 Pro",
    failMsg: "Ejecutá SELECT nombre, CONCAT(LEFT(nombre, 3), '...', RIGHT(nombre, 3)) AS abreviado FROM productos WHERE CHAR_LENGTH(nombre) > 10;",
  }),
  successFeedback:
    '¡Genial! Combinar ambos extremos con LEFT y RIGHT te da vistas previas compactas al instante.',
  emptyHint:
    "SELECT nombre, CONCAT(LEFT(nombre, 3), '...', RIGHT(nombre, 3)) AS abreviado FROM productos WHERE CHAR_LENGTH(nombre) > 10;",
});

// ===========================================================================
// 11.15 · LOWER
// ===========================================================================
export const validateLowerReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa LOWER() o LCASE()',
      regex: /\b(lower|lcase)\s*\(/i,
      failMsg: 'Usá LOWER(nombre) o LCASE(nombre) sobre productos.',
    },
  ],
  verifyRows: (rows) => ({
    ok:
      rows.length === 5 &&
      rows.some((r) => Object.values(r).some((v) => v === 'iphone 15 pro')),
    label: 'Devuelve 5 productos en minúsculas',
    failMsg: 'Consultá nombre y LOWER(nombre) AS nombre_lower FROM productos LIMIT 5;',
  }),
  successFeedback:
    '¡Exacto! LOWER() (o su alias LCASE) transforma todas las letras sin alterar números ni espacios.',
  emptyHint: 'SELECT nombre, LOWER(nombre) AS nombre_lower FROM productos LIMIT 5;',
});

export const validateLowerReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: "Aplica LOWER() sobre 'ESPAÑA'",
      regex: /\b(lower|lcase)\s*\(\s*'españa'\s*\)/i,
      failMsg: "Probá SELECT LOWER('ESPAÑA') AS resultado;",
    },
  ],
  verifyRows: (rows) => ({
    ok: rows.length === 1 && firstVal(rows) === 'españa',
    label: "Devuelve 'españa' respetando la eñe",
    failMsg: "La consulta debe devolver 'españa' usando LOWER('ESPAÑA').",
  }),
  successFeedback:
    '¡Muy bien! Con utf8mb4, LOWER() convierte correctamente letras acentuadas y la eñe.',
  emptyHint: "SELECT LOWER('ESPAÑA') AS resultado;",
});

export const validateLowerReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Compara sin LOWER() en WHERE para aprovechar el índice',
      regex: /\bwhere\s+email\s*=\s*'maria\.garcia@email\.com'/i,
      failMsg: "Con colación _ci compará directo: WHERE email = 'maria.garcia@email.com'.",
    },
  ],
  verifyRows: (rows) => ({
    ok:
      rows.length === 1 &&
      rows.some((r) =>
        Object.values(r).some((v) => String(v ?? '').toLowerCase() === 'maria.garcia@email.com')
      ),
    label: 'Encuentra a María García sin envolver email en LOWER()',
    failMsg: "Consultá nombre, email FROM clientes WHERE email = 'maria.garcia@email.com';",
  }),
  successFeedback:
    '¡Excelente práctica! En colaciones _ci comparar directo mantiene activo el índice de la columna.',
  emptyHint:
    "SELECT nombre, email FROM clientes WHERE email = 'maria.garcia@email.com';",
});

// ===========================================================================
// 11.16 · UPPER
// ===========================================================================
export const validateUpperReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa UPPER() o UCASE()',
      regex: /\b(upper|ucase)\s*\(/i,
      failMsg: 'Usá UPPER(estado) o UCASE(estado) sobre pedidos.',
    },
  ],
  verifyRows: (rows) => ({
    ok:
      rows.length === 5 &&
      rows.some((r) => Object.values(r).some((v) => v === 'ENTREGADO')),
    label: 'Devuelve 5 pedidos con el estado en mayúsculas',
    failMsg: 'Consultá id y UPPER(estado) AS estado FROM pedidos LIMIT 5;',
  }),
  successFeedback:
    '¡Exacto! Ideal para destacar etiquetas categóricas en reportes y paneles.',
  emptyHint: 'SELECT id, UPPER(estado) AS estado FROM pedidos LIMIT 5;',
});

export const validateUpperReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Combina CONCAT(), UPPER(LEFT(...)) y LOWER(SUBSTRING(...))',
      regex:
        /(?=[\s\S]*\bconcat\s*\()(?=[\s\S]*\bupper\s*\(\s*left\s*\()(?=[\s\S]*\blower\s*\(\s*sub(?:string|str)\s*\()/i,
      failMsg:
        'Usá CONCAT(UPPER(LEFT(nombre, 1)), LOWER(SUBSTRING(nombre, 2))) sobre categorias.',
    },
  ],
  verifyRows: (rows) => ({
    ok:
      rows.length === 10 &&
      rows.some((r) => Object.values(r).some((v) => v === 'Accesorios electrónicos')),
    label: 'Capitaliza correctamente las 10 categorías',
    failMsg: 'Ejecutá la combinación sobre la tabla categorias (10 filas).',
  }),
  successFeedback:
    '¡Impecable! Resolviste la capitalización de la primera letra en MySQL sin función nativa.',
  emptyHint:
    'SELECT nombre, CONCAT(UPPER(LEFT(nombre, 1)), LOWER(SUBSTRING(nombre, 2))) AS capitalizado FROM categorias;',
});

export const validateUpperReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: "Convierte 'café español' con UPPER()",
      regex: /\b(upper|ucase)\s*\(\s*'café español'\s*\)/i,
      failMsg: "Probá SELECT UPPER('café español') AS resultado;",
    },
  ],
  verifyRows: (rows) => ({
    ok: rows.length === 1 && firstVal(rows) === 'CAFÉ ESPAÑOL',
    label: "Devuelve 'CAFÉ ESPAÑOL' conservando acentos",
    failMsg: "La consulta debe devolver exactamente 'CAFÉ ESPAÑOL'.",
  }),
  successFeedback:
    '¡Perfecto! UPPER() conserva la tilde sobre la É y convierte correctamente la ñ en Ñ.',
  emptyHint: "SELECT UPPER('café español') AS resultado;",
});

// ===========================================================================
// 11.17 · TRIM
// ===========================================================================
export const validateTrimReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa TRIM()',
      regex: /\btrim\s*\(/i,
      failMsg: "Usá TRIM('   Hola mundo   ') para quitar los espacios de ambos extremos.",
    },
  ],
  verifyRows: (rows) => ({
    ok: rows.length === 1 && firstVal(rows) === 'Hola mundo',
    label: "Devuelve 'Hola mundo' sin espacios extremos",
    failMsg: "Aplicá TRIM() a una cadena con espacios alrededor de 'Hola mundo'.",
  }),
  successFeedback:
    '¡Exacto! Por defecto TRIM() usa BOTH y elimina los espacios de ambos lados.',
  emptyHint: "SELECT TRIM('   Hola mundo   ') AS resultado;",
});

export const validateTrimReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: "Usa TRIM(LEADING '0' FROM ...)",
      regex: /\btrim\s*\(\s*leading\s+'0'\s+from\b/i,
      failMsg: "Usá TRIM(LEADING '0' FROM '00042').",
    },
  ],
  verifyRows: (rows) => ({
    ok: rows.length === 1 && firstVal(rows) === '42',
    label: "Devuelve '42' sin ceros a la izquierda",
    failMsg: "Ejecutá SELECT TRIM(LEADING '0' FROM '00042') AS resultado;",
  }),
  successFeedback:
    '¡Muy bien! LEADING permite limpiar prefijos específicos como ceros de relleno.',
  emptyHint: "SELECT TRIM(LEADING '0' FROM '00042') AS resultado;",
});

export const validateTrimReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: "Usa TRIM(TRAILING '.' FROM ...)",
      regex: /\btrim\s*\(\s*trailing\s+'\.'\s+from\b/i,
      failMsg: "Usá TRIM(TRAILING '.' FROM 'Hola...').",
    },
  ],
  verifyRows: (rows) => ({
    ok: rows.length === 1 && firstVal(rows) === 'Hola',
    label: "Devuelve 'Hola' sin puntos finales",
    failMsg: "Ejecutá SELECT TRIM(TRAILING '.' FROM 'Hola...') AS resultado;",
  }),
  successFeedback:
    '¡Excelente! TRAILING limpia únicamente el extremo derecho de la cadena.',
  emptyHint: "SELECT TRIM(TRAILING '.' FROM 'Hola...') AS resultado;",
});

// ===========================================================================
// 11.18 · ABS
// ===========================================================================
export const validateAbsReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa ABS()',
      regex: /\babs\s*\(/i,
      failMsg: 'Calculá ABS(stock - 50) AS desviacion desde productos.',
    },
  ],
  verifyRows: (rows) => ({
    ok:
      rows.length === 5 &&
      rows.every((r) =>
        Object.entries(r).every(([k, v]) =>
          k.toLowerCase().includes('desv') ? Number(v) >= 0 : true
        )
      ),
    label: 'Calcula la desviación absoluta no negativa para 5 productos',
    failMsg: 'Mostrá nombre, stock y ABS(stock - 50) AS desviacion FROM productos LIMIT 5;',
  }),
  successFeedback:
    '¡Exacto! ABS() mide la magnitud de la desviación sin importar si sobra o falta stock.',
  emptyHint: 'SELECT nombre, stock, ABS(stock - 50) AS desviacion FROM productos LIMIT 5;',
});

export const validateAbsReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Ordena por ABS(precio - 500)',
      regex: /\border\s+by\b[\s\S]*\babs\s*\(\s*precio\s*-\s*500\s*\)/i,
      failMsg: 'Ordená por ABS(precio - 500) con LIMIT 3.',
    },
  ],
  verifyRows: (rows) => ({
    ok:
      rows.length === 3 &&
      String(rows[0][Object.keys(rows[0])[0]] ?? '').includes('Xiaomi 14'),
    label: 'Encuentra los 3 productos más cercanos a 500 (Xiaomi 14 primero)',
    failMsg: 'Ordená FROM productos ORDER BY ABS(precio - 500) LIMIT 3;',
  }),
  successFeedback:
    '¡Brillante! Ordenar por ABS() es el truco clásico para recomendar "lo más cercano a X".',
  emptyHint:
    'SELECT nombre, precio, ABS(precio - 500) AS distancia FROM productos ORDER BY ABS(precio - 500) LIMIT 3;',
});

export const validateAbsReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Combina ROUND, AVG, ABS y subconsulta',
      regex:
        /(?=[\s\S]*\bround\s*\()(?=[\s\S]*\bavg\s*\()(?=[\s\S]*\babs\s*\()(?=[\s\S]*\(\s*select\s+avg\b)/i,
      failMsg:
        'Usá ROUND(AVG(ABS(precio - (SELECT AVG(precio) FROM productos))), 2) AS desviacion_media.',
    },
  ],
  verifyRows: (rows) => {
    const n = firstNum(rows);
    return {
      ok: rows.length === 1 && n !== null && n > 400 && n < 600,
      label: 'Calcula la desviación media absoluta (MAD) de precios',
      failMsg: 'Revisá la fórmula: ROUND(AVG(ABS(precio - (SELECT AVG(precio) FROM productos))), 2).',
    };
  },
  successFeedback:
    '¡Nivel analista! Acabás de calcular la desviación media absoluta (MAD) en una sola consulta.',
  emptyHint:
    'SELECT ROUND(AVG(ABS(precio - (SELECT AVG(precio) FROM productos))), 2) AS desviacion_media FROM productos;',
});

// ===========================================================================
// 11.19 · CEIL / CEILING
// ===========================================================================
export const validateCeilReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa CEIL() o CEILING()',
      regex: /\bceil(?:ing)?\s*\(/i,
      failMsg: 'Usá CEIL(COUNT(*) / 4) AS total_paginas sobre productos.',
    },
  ],
  verifyRows: (rows) => {
    const n = firstNum(rows, 'total_paginas') ?? firstNum(rows);
    return {
      ok: rows.length === 1 && n === 3,
      label: 'Devuelve 3 páginas para 11 productos de a 4',
      failMsg: '11 / 4 = 2.75, que con CEIL() sube a 3 páginas.',
    };
  },
  successFeedback:
    '¡Exacto! CEIL(total / por_pagina) es la fórmula universal de paginación.',
  emptyHint: 'SELECT CEIL(COUNT(*) / 4) AS total_paginas FROM productos;',
});

export const validateCeilReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa CEIL() o CEILING() sobre stock / 12',
      regex: /\bceil(?:ing)?\s*\(\s*stock\s*\/\s*12\s*\)/i,
      failMsg: 'Usá CEIL(stock / 12) AS cajas_necesarias FROM productos LIMIT 5;',
    },
  ],
  verifyRows: (rows) => ({
    ok: rows.length === 5,
    label: 'Calcula las cajas necesarias para los 5 primeros productos',
    failMsg: 'Mostrá nombre, stock y CEIL(stock / 12) AS cajas_necesarias FROM productos LIMIT 5;',
  }),
  successFeedback:
    '¡Muy bien! Mejor una caja medio vacía que dejar unidades sin empaquetar.',
  emptyHint:
    'SELECT nombre, stock, CEIL(stock / 12) AS cajas_necesarias FROM productos LIMIT 5;',
});

export const validateCeilReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Prueba CEIL(-4.1)',
      regex: /\bceil(?:ing)?\s*\(\s*-4\.1\s*\)/i,
      failMsg: 'Ejecutá SELECT CEIL(-4.1) AS resultado;',
    },
  ],
  verifyRows: (rows) => ({
    ok: rows.length === 1 && firstNum(rows) === -4,
    label: 'Devuelve -4 (hacia cero en la recta numérica)',
    failMsg: 'CEIL(-4.1) debe devolver -4 porque -4 > -4.1.',
  }),
  successFeedback:
    '¡Perfecto! Recordá que con negativos, el "techo" siempre se acerca a cero.',
  emptyHint: 'SELECT CEIL(-4.1) AS resultado;',
});

// ===========================================================================
// 11.20 · FLOOR
// ===========================================================================
export const validateFloorReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa FLOOR() con GROUP BY',
      regex: /(?=[\s\S]*\bfloor\s*\(\s*precio\s*\/\s*100\s*\))(?=[\s\S]*\bgroup\s+by\b)/i,
      failMsg: 'Agrupá productos por FLOOR(precio / 100) mostrando COUNT(*).',
    },
  ],
  verifyRows: (rows) => ({
    ok: rows.length >= 5,
    label: 'Genera rangos de precios de 100 en 100',
    failMsg:
      'Usá FLOOR(precio / 100) * 100 AS rango_desde y COUNT(*) AS total FROM productos GROUP BY FLOOR(precio / 100) ORDER BY rango_desde;',
  }),
  successFeedback:
    '¡Excelente! FLOOR() es la herramienta ideal para crear histogramas y rangos (buckets).',
  emptyHint:
    'SELECT FLOOR(precio / 100) * 100 AS rango_desde, COUNT(*) AS total FROM productos GROUP BY FLOOR(precio / 100) ORDER BY rango_desde;',
});

export const validateFloorReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Combina FLOOR(137 / 60) y MOD(137, 60)',
      regex:
        /(?=[\s\S]*\bfloor\s*\(\s*137\s*\/\s*60\s*\))(?=[\s\S]*(?:\bmod\s*\(\s*137\s*,\s*60\s*\)|137\s*(?:%|mod)\s*60))/i,
      failMsg: 'Combiná FLOOR(137 / 60) para horas y MOD(137, 60) para minutos.',
    },
  ],
  verifyRows: (rows, cols) => {
    const vals = rows.length === 1 ? cols.map((c) => Number(rows[0][c])) : [];
    return {
      ok: vals.includes(2) && vals.includes(17),
      label: 'Devuelve 2 horas y 17 minutos',
      failMsg: 'Calculá FLOOR(137 / 60) AS horas y MOD(137, 60) AS minutos.',
    };
  },
  successFeedback:
    '¡Impecable! FLOOR() y MOD() son inseparables para convertir unidades de tiempo.',
  emptyHint: 'SELECT FLOOR(137 / 60) AS horas, MOD(137, 60) AS minutos;',
});

export const validateFloorReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Compara FLOOR(-4.7) y TRUNCATE(-4.7, 0)',
      regex:
        /(?=[\s\S]*\bfloor\s*\(\s*-4\.7\s*\))(?=[\s\S]*\btruncate\s*\(\s*-4\.7\s*,\s*0\s*\))/i,
      failMsg: 'Compará FLOOR(-4.7) y TRUNCATE(-4.7, 0) en el mismo SELECT.',
    },
  ],
  verifyRows: (rows, cols) => {
    const vals = rows.length === 1 ? cols.map((c) => Number(rows[0][c])) : [];
    return {
      ok: vals.includes(-5) && vals.includes(-4),
      label: 'Devuelve -5 para FLOOR y -4 para TRUNCATE',
      failMsg: 'SELECT FLOOR(-4.7) AS floor_val, TRUNCATE(-4.7, 0) AS truncate_val;',
    };
  },
  successFeedback:
    '¡Excelente! Con negativos FLOOR va hacia -∞ (-5) mientras TRUNCATE corta hacia cero (-4).',
  emptyHint: 'SELECT FLOOR(-4.7) AS floor_val, TRUNCATE(-4.7, 0) AS truncate_val;',
});

// ===========================================================================
// 11.21 · ROUND
// ===========================================================================
export const validateRoundReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa ROUND(..., 2)',
      regex: /\bround\s*\([\s\S]*,\s*2\s*\)/i,
      failMsg: 'Calculá ROUND(precio * 1.21, 2) AS precio_con_iva FROM productos LIMIT 5;',
    },
  ],
  verifyRows: (rows) => ({
    ok: rows.length === 5,
    label: 'Calcula precio con IVA redondeado a 2 decimales para 5 productos',
    failMsg: 'Mostrá nombre, precio y ROUND(precio * 1.21, 2) AS precio_con_iva FROM productos LIMIT 5;',
  }),
  successFeedback:
    '¡Exacto! ROUND(valor, 2) es indispensable para importes monetarios presentables.',
  emptyHint:
    'SELECT nombre, precio, ROUND(precio * 1.21, 2) AS precio_con_iva FROM productos LIMIT 5;',
});

export const validateRoundReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa ROUND() con decimales negativos (-2)',
      regex: /\bround\s*\([\s\S]*,\s*-2\s*\)/i,
      failMsg: 'Usá ROUND(1234, -2) para redondear a centenas.',
    },
  ],
  verifyRows: (rows) => ({
    ok: rows.length === 1 && firstNum(rows) === 1200,
    label: 'Devuelve 1200 redondeado a la centena',
    failMsg: 'Ejecutá SELECT ROUND(1234, -2) AS centenas;',
  }),
  successFeedback:
    '¡Muy bien! Con segundo argumento negativo ROUND redondea decenas (-1), centenas (-2) o miles (-3).',
  emptyHint: 'SELECT ROUND(1234, -2) AS centenas;',
});

export const validateRoundReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Combina ROUND() con AVG()',
      regex: /\bround\s*\(\s*avg\s*\(\s*precio\s*\)\s*,\s*2\s*\)/i,
      failMsg: 'Usá ROUND(AVG(precio), 2) AS precio_medio FROM productos;',
    },
  ],
  verifyRows: (rows) => {
    const n = firstNum(rows);
    return {
      ok: rows.length === 1 && n !== null && n > 700 && n < 800,
      label: 'Devuelve el precio promedio redondeado a 2 decimales',
      failMsg: 'Ejecutá SELECT ROUND(AVG(precio), 2) AS precio_medio FROM productos;',
    };
  },
  successFeedback:
    '¡Impecable! ROUND(AVG(...), 2) hace legibles los reportes estadísticos al instante.',
  emptyHint: 'SELECT ROUND(AVG(precio), 2) AS precio_medio FROM productos;',
});

// ===========================================================================
// 11.22 · TRUNCATE (función)
// ===========================================================================
export const validateTruncateFnReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Compara TRUNCATE(3.999, 2) y ROUND(3.999, 2)',
      regex:
        /(?=[\s\S]*\btruncate\s*\(\s*3\.999\s*,\s*2\s*\))(?=[\s\S]*\bround\s*\(\s*3\.999\s*,\s*2\s*\))/i,
      failMsg: 'Incluí TRUNCATE(3.999, 2) y ROUND(3.999, 2) en el mismo SELECT.',
    },
  ],
  verifyRows: (rows, cols) => {
    const vals = rows.length === 1 ? cols.map((c) => Number(rows[0][c])) : [];
    return {
      ok: vals.includes(3.99) && vals.includes(4),
      label: 'Devuelve 3.99 (truncado) y 4.00 (redondeado)',
      failMsg: 'SELECT TRUNCATE(3.999, 2) AS truncado, ROUND(3.999, 2) AS redondeado;',
    };
  },
  successFeedback:
    '¡Exacto! TRUNCATE corta con tijeras sin redondear nunca hacia arriba.',
  emptyHint: 'SELECT TRUNCATE(3.999, 2) AS truncado, ROUND(3.999, 2) AS redondeado;',
});

export const validateTruncateFnReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa TRUNCATE(precio * 0.10, 2)',
      regex: /\btruncate\s*\(\s*precio\s*\*\s*0\.10?\s*,\s*2\s*\)/i,
      failMsg: 'Calculá TRUNCATE(precio * 0.10, 2) sobre productos LIMIT 3.',
    },
  ],
  verifyRows: (rows) => ({
    ok: rows.length === 3,
    label: 'Calcula el descuento del 10% truncado para 3 productos',
    failMsg: 'Mostrá nombre, precio y TRUNCATE(precio * 0.10, 2) AS descuento FROM productos LIMIT 3;',
  }),
  successFeedback:
    '¡Muy bien! Truncar descuentos garantiza no ceder ni un centavo extra por redondeo.',
  emptyHint:
    'SELECT nombre, precio, TRUNCATE(precio * 0.10, 2) AS descuento FROM productos LIMIT 3;',
});

export const validateTruncateFnReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa TRUNCATE(..., -2)',
      regex: /\btruncate\s*\(\s*1678\s*,\s*-2\s*\)/i,
      failMsg: 'Probá SELECT TRUNCATE(1678, -2) AS truncado;',
    },
  ],
  verifyRows: (rows) => ({
    ok: rows.length === 1 && firstNum(rows) === 1600,
    label: 'Devuelve 1600 (a diferencia de ROUND que daría 1700)',
    failMsg: 'Ejecutá SELECT TRUNCATE(1678, -2) AS truncado;',
  }),
  successFeedback:
    '¡Perfecto! Con decimales negativos reemplaza dígitos por ceros hacia la izquierda.',
  emptyHint: 'SELECT TRUNCATE(1678, -2) AS truncado;',
});

// ===========================================================================
// 11.23 · MOD
// ===========================================================================
export const validateModReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa MOD(id, 2) o id % 2',
      regex: /\bcase\b[\s\S]*(?:\bmod\s*\(\s*id\s*,\s*2\s*\)|id\s*(?:%|mod)\s*2)/i,
      failMsg: "Usá CASE WHEN MOD(id, 2) = 0 THEN 'Par' ELSE 'Impar' END.",
    },
  ],
  verifyRows: (rows) => ({
    ok:
      rows.length === 6 &&
      rows.some((r) => Object.values(r).includes('Par')) &&
      rows.some((r) => Object.values(r).includes('Impar')),
    label: 'Clasifica los 6 primeros productos como Par o Impar',
    failMsg:
      "Mostrá id, nombre y CASE WHEN MOD(id, 2) = 0 THEN 'Par' ELSE 'Impar' END AS tipo FROM productos LIMIT 6;",
  }),
  successFeedback:
    '¡Exacto! MOD(id, 2) = 0 es el clásico para detectar pares e impares.',
  emptyHint:
    "SELECT id, nombre, CASE WHEN MOD(id, 2) = 0 THEN 'Par' ELSE 'Impar' END AS tipo FROM productos LIMIT 6;",
});

export const validateModReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Distribuye en 3 grupos con MOD(id - 1, 3) + 1',
      regex: /(?:\bmod\s*\(\s*id\s*-\s*1\s*,\s*3\s*\)|\(\s*id\s*-\s*1\s*\)\s*(?:%|mod)\s*3)\s*\+\s*1/i,
      failMsg: 'Usá MOD(id - 1, 3) + 1 AS grupo FROM productos LIMIT 9;',
    },
  ],
  verifyRows: (rows) => ({
    ok:
      rows.length === 9 &&
      rows.every((r) => {
        const g = Number(r[Object.keys(r)[Object.keys(r).length - 1]]);
        return g >= 1 && g <= 3;
      }),
    label: 'Asigna cíclicamente los grupos 1, 2 y 3 a 9 productos',
    failMsg: 'Mostrá nombre y MOD(id - 1, 3) + 1 AS grupo FROM productos LIMIT 9;',
  }),
  successFeedback:
    '¡Excelente! Esta fórmula es ideal para repartir tareas o turnos rotativos equitativamente.',
  emptyHint: 'SELECT nombre, MOD(id - 1, 3) + 1 AS grupo FROM productos LIMIT 9;',
});

export const validateModReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa el operador % o MOD() con divisor 0',
      regex: /(?:\bmod\s*\(\s*10\s*,\s*0\s*\)|10\s*(?:%|mod)\s*0)/i,
      failMsg: 'Probá SELECT MOD(10, 0) AS resultado;',
    },
  ],
  verifyRows: (rows) => ({
    ok: rows.length === 1 && firstVal(rows) === null,
    label: 'Devuelve NULL al dividir por 0 (sin lanzar error)',
    failMsg: 'SELECT MOD(10, 0) AS resultado; debe devolver NULL.',
  }),
  successFeedback:
    '¡Bien visto! En MySQL el módulo por cero no falla: devuelve NULL.',
  emptyHint: 'SELECT MOD(10, 0) AS resultado;',
});

// ===========================================================================
// 11.24 · RAND
// ===========================================================================
export const validateRandReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa FLOOR(RAND() * 6) + 1',
      regex: /\bfloor\s*\(\s*rand\s*\(\s*\)\s*\*\s*6\s*\)\s*\+\s*1/i,
      failMsg: 'Usá SELECT FLOOR(RAND() * 6) + 1 AS dado;',
    },
  ],
  verifyRows: (rows) => {
    const n = firstNum(rows);
    return {
      ok: rows.length === 1 && n !== null && Number.isInteger(n) && n >= 1 && n <= 6,
      label: 'Devuelve un entero entre 1 y 6',
      failMsg: 'Revisá la fórmula: FLOOR(RAND() * 6) + 1.',
    };
  },
  successFeedback:
    '¡Excelente! La fórmula FLOOR(RAND() * (max - min + 1)) + min genera cualquier rango entero.',
  emptyHint: 'SELECT FLOOR(RAND() * 6) + 1 AS dado;',
});

export const validateRandReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa ORDER BY RAND() con LIMIT 3',
      regex: /\border\s+by\s+rand\s*\(\s*\)\s+limit\s+3/i,
      failMsg: 'Ejecutá SELECT nombre, precio FROM productos ORDER BY RAND() LIMIT 3;',
    },
  ],
  verifyRows: (rows) => ({
    ok: rows.length === 3,
    label: 'Devuelve 3 productos al azar',
    failMsg: 'Asegurate de usar FROM productos ORDER BY RAND() LIMIT 3.',
  }),
  successFeedback:
    '¡Perfecto! Recordá usarlo solo en tablas pequeñas; en millones de filas penaliza el rendimiento.',
  emptyHint: 'SELECT nombre, precio FROM productos ORDER BY RAND() LIMIT 3;',
});

export const validateRandReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa RAND() con semilla fija (por ej. 42)',
      regex: /\brand\s*\(\s*\d+\s*\)/i,
      failMsg: 'Pasá una semilla entera dentro de RAND(), por ejemplo SELECT RAND(42) AS reproducible;',
    },
  ],
  verifyRows: (rows) => {
    const n = firstNum(rows);
    return {
      ok: rows.length === 1 && n !== null && n >= 0 && n < 1,
      label: 'Genera un valor reproducible entre 0 y 1',
      failMsg: 'Ejecutá SELECT RAND(42) AS reproducible;',
    };
  },
  successFeedback:
    '¡Impecable! Con semilla fija obtenés secuencias reproducibles para pruebas y demos.',
  emptyHint: 'SELECT RAND(42) AS reproducible;',
});
