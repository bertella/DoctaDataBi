import { executeSqlQuery, type SqlExecutionResult } from './sqlEngine';
import { createDmlSession, type DmlSession } from './dmlSession';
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
  verifyState: (
    session: DmlSession,
    execRes: SqlExecutionResult,
    sql: string
  ) => { ok: boolean; label: string; failMsg: string };
  successFeedback: string;
  emptyExecHint: string;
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
        [{ label: 'Sentencia SQL ingresada', ok: false }],
        opts.emptyExecHint,
        priorFailedAttempts
      );
    }

    const checks: ChallengeCheckItem[] = [];
    const errors: string[] = [];

    if (!result.ok) {
      checks.push({ label: 'Ejecución sin errores', ok: false });
      return makeFail(
        checks,
        result.error || 'La consulta devolvió un error. Revisá la sintaxis.',
        priorFailedAttempts
      );
    }
    checks.push({ label: 'Ejecución sin errores', ok: true });

    for (const p of opts.requiredPatterns ?? []) {
      const matched = p.regex.test(clean);
      checks.push({ label: p.label, ok: matched });
      if (!matched) errors.push(p.failMsg);
    }

    const session = createDmlSession();
    const execRes = executeSqlQuery(sql, session);
    const stateCheck = opts.verifyState(session, execRes, clean);
    checks.push({ label: stateCheck.label, ok: stateCheck.ok });
    if (!stateCheck.ok) errors.push(stateCheck.failMsg);

    if (errors.length > 0) {
      return makeFail(checks, errors[0], priorFailedAttempts);
    }

    return {
      passed: true,
      checks,
      feedback: opts.successFeedback,
    };
  };
}

// ---------------------------------------------------------------------------
// 14.0 Introducción a las funciones almacenadas
// ---------------------------------------------------------------------------
export const validateFnIntroReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa CREATE FUNCTION',
      regex: /\bcreate\s+function\b/i,
      failMsg: 'Creá la función con CREATE FUNCTION fn_saludo().',
    },
    {
      label: 'Incluye RETURNS y RETURN',
      regex: /\breturns\b[\s\S]*\breturn\b/i,
      failMsg: 'Toda función almacenada necesita RETURNS en la cabecera y RETURN en el cuerpo.',
    },
  ],
  verifyState: (session, res) => ({
    ok:
      Boolean(session.functions.fn_saludo) &&
      res.ok &&
      res.kind === 'rows' &&
      res.rows.length === 1 &&
      String(Object.values(res.rows[0])[0] ?? '').toLowerCase().includes('hola'),
    label: 'fn_saludo existe y devuelve un saludo',
    failMsg: 'Ejecutá SELECT fn_saludo(); para ver el texto devuelto (por ejemplo "Hola MySQL").',
  }),
  successFeedback: '¡Excelente! Creaste tu primera función almacenada y la invocaste desde SELECT.',
  emptyExecHint: 'Escribí CREATE FUNCTION fn_saludo() y llamala con SELECT fn_saludo();.',
});

export const validateFnIntroReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Declara DETERMINISTIC',
      regex: /\bdeterministic\b/i,
      failMsg: 'Marcá la función como DETERMINISTIC porque siempre devuelve lo mismo para el mismo número.',
    },
  ],
  verifyState: (session) => {
    const fn = session.functions.fn_doble;
    if (!fn) {
      return { ok: false, label: 'fn_doble registrada', failMsg: 'No se encontró la función fn_doble.' };
    }
    const check = executeSqlQuery('SELECT fn_doble(7) AS res;', session);
    const val = check.ok && check.kind === 'rows' ? Number(check.rows[0]?.res) : NaN;
    return {
      ok: val === 14,
      label: 'fn_doble(7) devuelve 14',
      failMsg: 'fn_doble(n) debe devolver n * 2 (para 7 tiene que retornar 14).',
    };
  },
  successFeedback: '¡Muy bien! Tu función determinista calcula el doble correctamente.',
  emptyExecHint: 'Creá fn_doble(n INT) RETURNS INT DETERMINISTIC.',
});

export const validateFnIntroReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa fn_precio_con_iva en SELECT',
      regex: /\bselect\b[\s\S]*\bfn_precio_con_iva\s*\(/i,
      failMsg: 'Llamá a fn_precio_con_iva(precio) dentro de un SELECT sobre productos.',
    },
  ],
  verifyState: (session, res) => ({
    ok:
      Boolean(session.functions.fn_precio_con_iva) &&
      res.ok &&
      res.kind === 'rows' &&
      res.rows.length > 0,
    label: 'fn_precio_con_iva usada en consulta real',
    failMsg: 'Creá fn_precio_con_iva(precio DECIMAL(10,2)) y consultá productos mostrando el precio con IVA.',
  }),
  successFeedback: '¡Perfecto! Así se integra una función almacenada en cualquier consulta SELECT.',
  emptyExecHint: 'Creá fn_precio_con_iva y usala en un SELECT FROM productos.',
});

// ---------------------------------------------------------------------------
// 14.1 CREATE FUNCTION
// ---------------------------------------------------------------------------
export const validateCreateFnReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa ROUND(..., 2)',
      regex: /\bround\s*\(/i,
      failMsg: 'Redondeá el cálculo a 2 decimales usando ROUND(..., 2).',
    },
  ],
  verifyState: (session) => {
    const fn = session.functions.fn_descuento;
    if (!fn) {
      return { ok: false, label: 'fn_descuento existe', failMsg: 'No se encontró fn_descuento.' };
    }
    const check = executeSqlQuery('SELECT fn_descuento(1000, 15) AS res;', session);
    const val = check.ok && check.kind === 'rows' ? Number(check.rows[0]?.res) : NaN;
    return {
      ok: val === 850,
      label: 'fn_descuento(1000, 15) = 850',
      failMsg: 'Verificá la fórmula: ROUND(precio * (1 - porcentaje / 100.0), 2).',
    };
  },
  successFeedback: '¡Genial! fn_descuento recibe dos parámetros IN y calcula el descuento exacto.',
  emptyExecHint: 'Creá fn_descuento(precio DECIMAL(10,2), porcentaje INT).',
});

export const validateCreateFnReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Declara READS SQL DATA',
      regex: /\breads\s+sql\s+data\b/i,
      failMsg: 'Incluí READS SQL DATA porque la función consulta la tabla categorias.',
    },
    {
      label: 'Usa SELECT ... INTO',
      regex: /\bselect\b[\s\S]*\binto\b/i,
      failMsg: 'Usá SELECT nombre INTO v_nombre FROM categorias WHERE id = cat_id;.',
    },
  ],
  verifyState: (session) => {
    const fn = session.functions.fn_nombre_categoria;
    if (!fn) {
      return {
        ok: false,
        label: 'fn_nombre_categoria existe',
        failMsg: 'No se encontró fn_nombre_categoria.',
      };
    }
    const r1 = executeSqlQuery('SELECT fn_nombre_categoria(1) AS c1, fn_nombre_categoria(999) AS c2;', session);
    const ok =
      r1.ok &&
      r1.kind === 'rows' &&
      Boolean(r1.rows[0]?.c1) &&
      String(r1.rows[0]?.c2 ?? '').toLowerCase().includes('sin');
    return {
      ok,
      label: 'Devuelve nombre real o "Sin categoría"',
      failMsg: 'Asegurate de usar COALESCE(v_nombre, \'Sin categoría\') para IDs inexistentes.',
    };
  },
  successFeedback: '¡Excelente! Tu función lee datos de otra tabla y maneja valores nulos con COALESCE.',
  emptyExecHint: 'Creá fn_nombre_categoria(cat_id INT) con READS SQL DATA y SELECT ... INTO.',
});

export const validateCreateFnReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa IF ... ELSEIF ... END IF',
      regex: /\bif\b[\s\S]*\belseif\b[\s\S]*\bend\s+if\b/i,
      failMsg: 'Implementá la clasificación con IF ... ELSEIF ... ELSE ... END IF.',
    },
    {
      label: 'Filtra en WHERE con la función',
      regex: /\bwhere\b[\s\S]*\bfn_nivel_stock\s*\(/i,
      failMsg: 'Usá fn_nivel_stock(stock) dentro de la cláusula WHERE para filtrar productos.',
    },
  ],
  verifyState: (session, res) => {
    const fn = session.functions.fn_nivel_stock;
    if (!fn) {
      return { ok: false, label: 'fn_nivel_stock existe', failMsg: 'No se encontró fn_nivel_stock.' };
    }
    const test = executeSqlQuery(
      'SELECT fn_nivel_stock(0) AS s0, fn_nivel_stock(10) AS s10, fn_nivel_stock(30) AS s30, fn_nivel_stock(80) AS s80;',
      session
    );
    const row = test.ok && test.kind === 'rows' ? test.rows[0] : null;
    return {
      ok: Boolean(
        row &&
          String(row.s0) === 'Agotado' &&
          String(row.s10) === 'Bajo' &&
          res.ok &&
          res.kind === 'rows'
      ),
      label: 'Clasifica stock y filtra en WHERE',
      failMsg: 'fn_nivel_stock(0) debe devolver "Agotado" y fn_nivel_stock(10) "Bajo". Luego filtrá con WHERE.',
    };
  },
  successFeedback: '¡Brillante! Usaste lógica condicional dentro de una función y la filtraste en WHERE.',
  emptyExecHint: 'Creá fn_nivel_stock(stock INT) y filtrá productos en WHERE.',
});

// ---------------------------------------------------------------------------
// 14.2 SHOW FUNCTIONS
// ---------------------------------------------------------------------------
export const validateShowFnReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa SHOW FUNCTION STATUS',
      regex: /\bshow\s+function\s+status\b/i,
      failMsg: 'Listá las funciones usando SHOW FUNCTION STATUS WHERE Db = \'tienda_mysql\';.',
    },
  ],
  verifyState: (_s, res) => ({
    ok: res.ok && res.kind === 'rows' && res.rows.length >= 1,
    label: 'Muestra al menos una función almacenada',
    failMsg: 'Creá al menos una función antes de ejecutar SHOW FUNCTION STATUS.',
  }),
  successFeedback: '¡Perfecto! Listaste las funciones almacenadas activas con SHOW FUNCTION STATUS.',
  emptyExecHint: 'Creá fn_iva y listala con SHOW FUNCTION STATUS WHERE Db = \'tienda_mysql\';.',
});

export const validateShowFnReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa SHOW CREATE FUNCTION',
      regex: /\bshow\s+create\s+function\b/i,
      failMsg: 'Inspeccioná la definición con SHOW CREATE FUNCTION fn_iva;.',
    },
  ],
  verifyState: (_s, res) => ({
    ok:
      res.ok &&
      res.kind === 'rows' &&
      res.columns.includes('Create Function') &&
      res.rows.length === 1,
    label: 'Devuelve la sentencia Create Function',
    failMsg: 'Ejecutá SHOW CREATE FUNCTION fn_iva; (también podés usar \\G al final).',
  }),
  successFeedback: '¡Muy bien! Revisaste el código completo guardado por MySQL.',
  emptyExecHint: 'Creá fn_iva y ejecutá SHOW CREATE FUNCTION fn_iva;.',
});

export const validateShowFnReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Consulta information_schema.PARAMETERS',
      regex: /\binformation_schema\.parameters\b/i,
      failMsg: 'Consultá la tabla del diccionario information_schema.PARAMETERS.',
    },
  ],
  verifyState: (_s, res) => ({
    ok: res.ok && res.kind === 'rows' && res.rows.length >= 2,
    label: 'Lista los parámetros de la función',
    failMsg: 'Creá fn_descuento(precio, porcentaje) y listá sus 2 parámetros desde information_schema.PARAMETERS.',
  }),
  successFeedback: '¡Excelente! Sabés inspeccionar parámetros y metadatos en information_schema.',
  emptyExecHint: 'Consultá information_schema.PARAMETERS filtrando SPECIFIC_NAME = \'fn_descuento\'.',
});

// ---------------------------------------------------------------------------
// 14.3 DROP FUNCTION
// ---------------------------------------------------------------------------
export const validateDropFnReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa DROP FUNCTION IF EXISTS',
      regex: /\bdrop\s+function\s+if\s+exists\s+fn_test\b/i,
      failMsg: 'Usá DROP FUNCTION IF EXISTS fn_test; para eliminar la función de forma segura.',
    },
  ],
  verifyState: (session) => ({
    ok: !session.functions.fn_test,
    label: 'fn_test ya no existe en la sesión',
    failMsg: 'Asegurate de eliminar fn_test al final del script.',
  }),
  successFeedback: '¡Perfecto! Creaste y eliminaste fn_test limpiamente con IF EXISTS.',
  emptyExecHint: 'Creá fn_test() y eliminala con DROP FUNCTION IF EXISTS fn_test;.',
});

export const validateDropFnReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa DROP FUNCTION IF EXISTS',
      regex: /\bdrop\s+function\s+if\s+exists\b/i,
      failMsg: 'Probá DROP FUNCTION IF EXISTS fn_inexistente; seguido de SHOW WARNINGS;.',
    },
    {
      label: 'Ejecuta SHOW WARNINGS',
      regex: /\bshow\s+warnings\b/i,
      failMsg: 'Agregá SHOW WARNINGS; para ver la Note 1305 generada por MySQL.',
    },
  ],
  verifyState: (_s, res) => ({
    ok:
      res.ok &&
      res.kind === 'rows' &&
      res.rows.some((r) => String(r.Code) === '1305'),
    label: 'Muestra la Note 1305 en SHOW WARNINGS',
    failMsg: 'Ejecutá DROP FUNCTION IF EXISTS fn_inexistente; y luego SHOW WARNINGS;.',
  }),
  successFeedback: '¡Muy bien! Confirmaste que IF EXISTS evita el error y genera una Note 1305.',
  emptyExecHint: 'Escribí DROP FUNCTION IF EXISTS fn_inexistente; y SHOW WARNINGS;.',
});

export const validateDropFnReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa patrón DROP + CREATE',
      regex: /\bdrop\s+function\s+if\s+exists\s+fn_precio_con_iva\b[\s\S]*\bcreate\s+function\s+fn_precio_con_iva\b/i,
      failMsg: 'Primero eliminá con DROP FUNCTION IF EXISTS fn_precio_con_iva; y luego recreala.',
    },
  ],
  verifyState: (session) => {
    const fn = session.functions.fn_precio_con_iva;
    if (!fn) {
      return { ok: false, label: 'fn_precio_con_iva recreada', failMsg: 'No se encontró fn_precio_con_iva.' };
    }
    const check = executeSqlQuery('SELECT fn_precio_con_iva(100) AS res;', session);
    const val = check.ok && check.kind === 'rows' ? Number(check.rows[0]?.res) : NaN;
    return {
      ok: val === 122,
      label: 'fn_precio_con_iva(100) devuelve 122 (22%)',
      failMsg: 'Actualizá la función para aplicar el nuevo IVA del 22% (precio * 1.22).',
    };
  },
  successFeedback: '¡Excelente! Aplicaste el patrón DROP + CREATE para actualizar el cuerpo de la función.',
  emptyExecHint: 'Eliminá fn_precio_con_iva y recreala con IVA 22%.',
});

// ---------------------------------------------------------------------------
// 14.4 Funciones vs Procedimientos
// ---------------------------------------------------------------------------
export const validateFnVsProcReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Crea función fn_con_iva',
      regex: /\bcreate\s+function\s+fn_con_iva\b/i,
      failMsg: 'Definí la función fn_con_iva(precio DECIMAL(10,2)).',
    },
    {
      label: 'La usa en WHERE y ORDER BY',
      regex: /\bwhere\b[\s\S]*\bfn_con_iva\s*\([\s\S]*\border\s+by\b[\s\S]*\bfn_con_iva\s*\(/i,
      failMsg: 'Usá fn_con_iva(precio) tanto en WHERE como en ORDER BY.',
    },
  ],
  verifyState: (session, res) => ({
    ok:
      Boolean(session.functions.fn_con_iva) &&
      res.ok &&
      res.kind === 'rows' &&
      res.rows.length > 0,
    label: 'Consulta filtrada y ordenada por fn_con_iva',
    failMsg: 'Ejecutá SELECT nombre, precio, fn_con_iva(precio) ... WHERE fn_con_iva(precio) > 1000 ORDER BY fn_con_iva(precio) DESC.',
  }),
  successFeedback: '¡Excelente! Aprovechaste la gran ventaja de las funciones: integrarse en SELECT, WHERE y ORDER BY.',
  emptyExecHint: 'Creá fn_con_iva y usala en SELECT, WHERE y ORDER BY.',
});

export const validateFnVsProcReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Crea función y procedimiento',
      regex: /\bcreate\s+function\b[\s\S]*\bcreate\s+procedure\b|\bcreate\s+procedure\b[\s\S]*\bcreate\s+function\b/i,
      failMsg: 'Creá tanto una función (fn_total_cliente) como un procedimiento (sp_total_cliente).',
    },
  ],
  verifyState: (session, res) => ({
    ok:
      Object.keys(session.functions).length >= 1 &&
      Object.keys(session.procedures).length >= 1 &&
      res.ok &&
      res.kind === 'rows' &&
      res.rows.some((r) => String(r.ROUTINE_TYPE ?? r.tipo ?? '').toUpperCase() === 'FUNCTION') &&
      res.rows.some((r) => String(r.ROUTINE_TYPE ?? r.tipo ?? '').toUpperCase() === 'PROCEDURE'),
    label: 'Agrupa ROUTINE_TYPE mostrando FUNCTION y PROCEDURE',
    failMsg: 'Terminá con SELECT ROUTINE_TYPE AS tipo, COUNT(*) AS total FROM information_schema.ROUTINES WHERE ROUTINE_SCHEMA = \'tienda_mysql\' GROUP BY ROUTINE_TYPE;.',
  }),
  successFeedback: '¡Muy bien! Comparaste funciones y procedimientos dentro de information_schema.ROUTINES.',
  emptyExecHint: 'Creá una función y un procedimiento, luego agrupá ROUTINES por ROUTINE_TYPE.',
});

export const validateFnVsProcReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Crea sp_total_cliente con parámetro OUT',
      regex: /\bcreate\s+procedure\s+sp_total_cliente\b[\s\S]*\bout\b/i,
      failMsg: 'Definí sp_total_cliente(IN cli_id INT, OUT total DECIMAL(10,2)).',
    },
    {
      label: 'Invoca con CALL y lee @total',
      regex: /\bcall\s+sp_total_cliente\s*\([\s\S]*@[\w]+[\s\S]*\bselect\s+@/i,
      failMsg: 'Llamá a CALL sp_total_cliente(1, @total); y luego mostrá SELECT @total;.',
    },
  ],
  verifyState: (session, res) => ({
    ok:
      Boolean(session.procedures.sp_total_cliente) &&
      res.ok &&
      res.kind === 'rows' &&
      res.rows.length === 1,
    label: 'Procedimiento OUT devuelve el total en variable de sesión',
    failMsg: 'Revisá que sp_total_cliente calcule COALESCE(SUM(total), 0) INTO total desde pedidos.',
  }),
  successFeedback: '¡Perfecto! Distinguiste cuándo usar un procedimiento OUT frente a una función escalar.',
  emptyExecHint: 'Implementá sp_total_cliente con IN y OUT, y mostrá @total.',
});
