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

function createViewValidator(opts: {
  requiredPatterns?: PatternCheck[];
  setupSql?: string;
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

    for (const p of opts.requiredPatterns ?? []) {
      const ok = p.regex.test(clean);
      checks.push({ label: p.label, ok });
      if (!ok) errors.push(p.failMsg);
    }

    if (!result.ok) {
      checks.push({ label: 'Ejecución sin errores', ok: false });
      return makeFail(
        checks,
        result.error || 'La sentencia produjo un error.',
        priorFailedAttempts
      );
    }
    checks.push({ label: 'Ejecución sin errores', ok: true });

    const freshSession = createDmlSession();
    if (opts.setupSql) {
      executeSqlQuery(opts.setupSql, freshSession);
    }
    const reExec = executeSqlQuery(sql, freshSession);
    const stateCheck = opts.verifyState(freshSession, reExec, clean);
    checks.push({ label: stateCheck.label, ok: stateCheck.ok });
    if (!stateCheck.ok) errors.push(stateCheck.failMsg);

    const passed = checks.every((c) => c.ok);
    if (passed) {
      return {
        passed: true,
        checks,
        feedback: opts.successFeedback,
      };
    }

    return makeFail(
      checks,
      errors[0] ?? 'Revisá los requisitos del reto e intentá nuevamente.',
      priorFailedAttempts
    );
  };
}

// =============================================================================
// 12.0 · Introducción a las vistas
// =============================================================================

export const validateViewsIntroReto1 = createViewValidator({
  requiredPatterns: [
    {
      label: 'Usa CREATE VIEW',
      regex: /\bcreate\s+(?:or\s+replace\s+)?view\s+v_productos_simples\b/i,
      failMsg: 'Creá la vista con CREATE VIEW v_productos_simples AS ...',
    },
  ],
  verifyState: (session) => {
    const view = session.views['v_productos_simples'];
    if (!view) {
      return {
        ok: false,
        label: 'Vista v_productos_simples creada',
        failMsg: 'No encontramos la vista v_productos_simples en la sesión.',
      };
    }
    const res = executeSqlQuery('SELECT * FROM v_productos_simples;', session);
    const ok =
      res.ok &&
      res.kind === 'rows' &&
      res.rows.length === 11 &&
      res.columns.includes('nombre') &&
      res.columns.includes('precio');
    return {
      ok,
      label: 'Devuelve las 11 filas con nombre y precio',
      failMsg: 'La vista debe devolver nombre y precio de los 11 productos.',
    };
  },
  successFeedback:
    '¡Excelente! Creaste tu primera vista virtual sobre productos sin duplicar ningún dato.',
  emptyExecHint:
    'Escribí CREATE VIEW v_productos_simples AS SELECT nombre, precio FROM productos;',
});

export const validateViewsIntroReto2 = createViewValidator({
  requiredPatterns: [
    {
      label: 'Usa CREATE VIEW',
      regex: /\bcreate\s+(?:or\s+replace\s+)?view\s+v_clientes_ciudad\b/i,
      failMsg: 'Creá la vista v_clientes_ciudad con nombre y ciudad de clientes.',
    },
    {
      label: 'Consulta la vista',
      regex: /\bselect\b[\s\S]*\bfrom\s+v_clientes_ciudad\b/i,
      failMsg: 'Consultá la vista con SELECT * FROM v_clientes_ciudad;',
    },
  ],
  verifyState: (session, execRes) => {
    const ok =
      Boolean(session.views['v_clientes_ciudad']) &&
      execRes.ok &&
      execRes.kind === 'rows' &&
      execRes.rows.length === 9 &&
      execRes.columns.includes('nombre') &&
      execRes.columns.includes('ciudad');
    return {
      ok,
      label: 'Devuelve los 9 clientes con nombre y ciudad',
      failMsg: 'Asegurate de crear y consultar v_clientes_ciudad con nombre y ciudad.',
    };
  },
  successFeedback:
    '¡Perfecto! Consultaste una vista igual que si fuera una tabla normal.',
  emptyExecHint:
    'Creá v_clientes_ciudad y luego ejecutá SELECT * FROM v_clientes_ciudad;',
});

export const validateViewsIntroReto3 = createViewValidator({
  requiredPatterns: [
    {
      label: 'Lista vistas con SHOW FULL TABLES',
      regex: /\bshow\s+full\s+tables\s+where\s+table_type\s*=\s*['"]view['"]/i,
      failMsg: "Usá SHOW FULL TABLES WHERE Table_type = 'VIEW';",
    },
  ],
  verifyState: (_session, execRes) => {
    const ok =
      execRes.ok &&
      execRes.kind === 'rows' &&
      execRes.columns.includes('Table_type') &&
      execRes.rows.length >= 1 &&
      execRes.rows.every((r) => r.Table_type === 'VIEW');
    return {
      ok,
      label: 'Muestra las vistas existentes',
      failMsg: 'Asegurate de tener al menos una vista creada y listar solo objetos de tipo VIEW.',
    };
  },
  successFeedback:
    '¡Muy bien! Así distinguís fácilmente qué objetos de tienda_mysql son vistas.',
  emptyExecHint:
    "CREATE VIEW v_productos_simples AS SELECT nombre, precio FROM productos;\nSHOW FULL TABLES WHERE Table_type = 'VIEW';",
});

// =============================================================================
// 12.1 · CREATE VIEW
// =============================================================================

export const validateCreateViewReto1 = createViewValidator({
  requiredPatterns: [
    {
      label: 'Usa CREATE VIEW con JOIN',
      regex: /\bcreate\s+(?:or\s+replace\s+)?view\s+v_productos_categoria\b/i,
      failMsg: 'Creá la vista v_productos_categoria.',
    },
    {
      label: 'Incluye JOIN con categorias',
      regex: /\bjoin\s+categorias\b/i,
      failMsg: 'Uní productos con categorias usando JOIN.',
    },
  ],
  verifyState: (session) => {
    const res = executeSqlQuery('SELECT * FROM v_productos_categoria;', session);
    const ok =
      Boolean(session.views['v_productos_categoria']) &&
      res.ok &&
      res.kind === 'rows' &&
      res.rows.length === 11 &&
      res.columns.includes('categoria');
    return {
      ok,
      label: 'Vista con 11 productos y columna categoria',
      failMsg: 'Asegurate de incluir el alias AS categoria y traer los 11 productos.',
    };
  },
  successFeedback:
    '¡Genial! Encapsulaste un JOIN entre productos y categorias dentro de una vista reutilizable.',
  emptyExecHint:
    'Creá v_productos_categoria con SELECT p.id, p.nombre, p.precio, c.nombre AS categoria FROM productos p JOIN categorias c ON p.categoria_id = c.id;',
});

export const validateCreateViewReto2 = createViewValidator({
  requiredPatterns: [
    {
      label: 'Usa CREATE VIEW v_resumen_pedidos',
      regex: /\bcreate\s+(?:or\s+replace\s+)?view\s+v_resumen_pedidos\b/i,
      failMsg: 'Creá la vista v_resumen_pedidos.',
    },
    {
      label: 'Une clientes con JOIN',
      regex: /\bjoin\s+clientes\b/i,
      failMsg: 'Uní pedidos con clientes usando JOIN.',
    },
  ],
  verifyState: (session) => {
    const res = executeSqlQuery('SELECT * FROM v_resumen_pedidos;', session);
    const ok =
      Boolean(session.views['v_resumen_pedidos']) &&
      res.ok &&
      res.kind === 'rows' &&
      res.rows.length === 10 &&
      res.columns.includes('cliente') &&
      res.columns.includes('total');
    return {
      ok,
      label: 'Vista v_resumen_pedidos con 10 pedidos y cliente',
      failMsg: 'Debe devolver los 10 pedidos incluyendo columnas cliente y total.',
    };
  },
  successFeedback:
    '¡Excelente! Ahora cualquier consulta puede leer el resumen de pedidos sin repetir los JOINs.',
  emptyExecHint:
    'Creá v_resumen_pedidos uniendo pedidos con clientes y concatenando nombre y apellidos AS cliente.',
});

export const validateCreateViewReto3 = createViewValidator({
  requiredPatterns: [
    {
      label: 'Usa GROUP BY en v_ventas_categoria',
      regex: /\bgroup\s+by\b/i,
      failMsg: 'Agrupá por categoría usando GROUP BY.',
    },
    {
      label: 'Crea v_ventas_categoria',
      regex: /\bcreate\s+(?:or\s+replace\s+)?view\s+v_ventas_categoria\b/i,
      failMsg: 'La vista debe llamarse v_ventas_categoria.',
    },
  ],
  verifyState: (session) => {
    const res = executeSqlQuery('SELECT * FROM v_ventas_categoria;', session);
    const ok =
      Boolean(session.views['v_ventas_categoria']) &&
      res.ok &&
      res.kind === 'rows' &&
      res.rows.length === 4 &&
      res.columns.includes('categoria');
    return {
      ok,
      label: 'Agrupa los productos por las 4 categorías con productos',
      failMsg: 'Uní categorias y productos con JOIN y agrupá por categoría.',
    };
  },
  successFeedback:
    '¡Perfecto! Encapsulaste una consulta agregada con GROUP BY en una vista limpia.',
  emptyExecHint:
    'Creá v_ventas_categoria con COUNT(p.id) y AVG(p.precio) agrupado por c.id, c.nombre.',
});

// =============================================================================
// 12.2 · Vistas actualizables
// =============================================================================

export const validateUpdatableReto1 = createViewValidator({
  requiredPatterns: [
    {
      label: 'Crea v_productos_caros con filtro precio > 500',
      regex: /\bcreate\s+(?:or\s+replace\s+)?view\s+v_productos_caros\b/i,
      failMsg: 'Creá la vista v_productos_caros sobre productos con WHERE precio > 500.',
    },
    {
      label: 'Ejecuta UPDATE sobre la vista',
      regex: /\bupdate\s+v_productos_caros\s+set\b/i,
      failMsg: 'Actualizá un registro directamente sobre v_productos_caros usando UPDATE.',
    },
  ],
  verifyState: (session) => {
    const view = session.views['v_productos_caros'];
    const prod1 = session.tables['productos']?.find((r) => Number(r.id) === 1);
    const ok =
      Boolean(view?.isUpdatable) &&
      Boolean(prod1) &&
      Number(prod1?.stock) !== 45;
    return {
      ok,
      label: 'Actualiza el stock del producto id = 1 en la tabla base',
      failMsg: 'Modificá el stock del id = 1 mediante UPDATE v_productos_caros SET stock = ... WHERE id = 1;',
    };
  },
  successFeedback:
    '¡Así funciona! El cambio hecho sobre la vista actualizable impactó directo en la tabla productos.',
  emptyExecHint:
    'Creá v_productos_caros (WHERE precio > 500) y actualizá el stock del id = 1 a través de ella.',
});

export const validateUpdatableReto2 = createViewValidator({
  requiredPatterns: [
    {
      label: 'Consulta information_schema.VIEWS',
      regex: /\bfrom\s+information_schema\.views\b/i,
      failMsg: 'Consultá information_schema.VIEWS para ver IS_UPDATABLE.',
    },
    {
      label: 'Incluye IS_UPDATABLE',
      regex: /\bis_updatable\b/i,
      failMsg: 'Mostrá la columna IS_UPDATABLE en tu SELECT.',
    },
  ],
  verifyState: (_session, execRes) => {
    const ok =
      execRes.ok &&
      execRes.kind === 'rows' &&
      execRes.rows.length >= 2 &&
      execRes.rows.some((r) => r.IS_UPDATABLE === 'YES') &&
      execRes.rows.some((r) => r.IS_UPDATABLE === 'NO');
    return {
      ok,
      label: 'Distingue vistas actualizables (YES) y no actualizables (NO)',
      failMsg: 'Consultá TABLE_NAME e IS_UPDATABLE desde information_schema.VIEWS con ambas vistas creadas.',
    };
  },
  successFeedback:
    '¡Excelente! Verificaste qué vistas admiten DML y cuáles no usando el diccionario de datos.',
  emptyExecHint:
    "SELECT TABLE_NAME, IS_UPDATABLE FROM information_schema.VIEWS WHERE TABLE_SCHEMA = 'tienda_mysql';",
});

export const validateUpdatableReto3 = createViewValidator({
  requiredPatterns: [
    {
      label: 'Usa WITH CHECK OPTION',
      regex: /\bwith\s+(?:(?:cascaded|local)\s+)?check\s+option\b/i,
      failMsg: 'Agregá WITH CHECK OPTION al final de CREATE VIEW.',
    },
  ],
  verifyState: (session) => {
    const view = session.views['v_stock_alto'];
    const ok = Boolean(view?.isUpdatable && view?.checkOption);
    return {
      ok,
      label: 'Vista v_stock_alto creada con WITH CHECK OPTION',
      failMsg: 'Creá v_stock_alto sobre productos con WHERE stock >= 20 WITH CHECK OPTION.',
    };
  },
  successFeedback:
    '¡Muy bien! WITH CHECK OPTION impide insertar o editar filas que queden fuera del filtro de la vista.',
  emptyExecHint:
    'CREATE VIEW v_stock_alto AS SELECT id, nombre, stock FROM productos WHERE stock >= 20 WITH CHECK OPTION;',
});

// =============================================================================
// 12.3 · Algoritmos de procesamiento
// =============================================================================

export const validateAlgorithmsReto1 = createViewValidator({
  requiredPatterns: [
    {
      label: 'Especifica ALGORITHM = MERGE',
      regex: /\balgorithm\s*=\s*merge\b/i,
      failMsg: 'Incluí ALGORITHM = MERGE en tu CREATE VIEW.',
    },
  ],
  verifyState: (session) => {
    const view = session.views['v_productos_merge'];
    const ok = Boolean(view && view.algorithm === 'MERGE');
    return {
      ok,
      label: 'Vista v_productos_merge registrada con MERGE',
      failMsg: 'Creá la vista v_productos_merge usando CREATE ALGORITHM = MERGE VIEW ...',
    };
  },
  successFeedback:
    '¡Correcto! Con MERGE MySQL fusiona la consulta externa con la definición de la vista.',
  emptyExecHint:
    'CREATE ALGORITHM = MERGE VIEW v_productos_merge AS SELECT id, nombre, precio FROM productos WHERE precio > 100;',
});

export const validateAlgorithmsReto2 = createViewValidator({
  requiredPatterns: [
    {
      label: 'Especifica ALGORITHM = TEMPTABLE',
      regex: /\balgorithm\s*=\s*temptable\b/i,
      failMsg: 'Incluí ALGORITHM = TEMPTABLE en tu CREATE VIEW.',
    },
  ],
  verifyState: (session) => {
    const view = session.views['v_resumen_temp'];
    const ok = Boolean(view && view.algorithm === 'TEMPTABLE' && !view.isUpdatable);
    return {
      ok,
      label: 'Vista v_resumen_temp con TEMPTABLE (no actualizable)',
      failMsg: 'Creá v_resumen_temp con ALGORITHM = TEMPTABLE.',
    };
  },
  successFeedback:
    '¡Perfecto! Con TEMPTABLE se materializa una tabla temporal y la vista deja de ser actualizable.',
  emptyExecHint:
    'CREATE ALGORITHM = TEMPTABLE VIEW v_resumen_temp AS SELECT categoria_id, COUNT(*) AS total FROM productos GROUP BY categoria_id;',
});

export const validateAlgorithmsReto3 = createViewValidator({
  requiredPatterns: [
    {
      label: 'Usa EXPLAIN sobre una vista',
      regex: /\bexplain\s+select\b[\s\S]*\bfrom\s+v_productos_merge\b/i,
      failMsg: 'Ejecutá EXPLAIN SELECT * FROM v_productos_merge;',
    },
  ],
  verifyState: (_session, execRes) => {
    const ok =
      execRes.ok &&
      execRes.kind === 'rows' &&
      execRes.columns.includes('select_type') &&
      execRes.rows[0]?.select_type === 'SIMPLE';
    return {
      ok,
      label: 'Plan EXPLAIN muestra fusión SIMPLE (MERGE)',
      failMsg: 'El EXPLAIN sobre v_productos_merge debe devolver select_type = SIMPLE.',
    };
  },
  successFeedback:
    '¡Excelente! Confirmaste con EXPLAIN que MySQL fusionó la vista sin crear una tabla derivada.',
  emptyExecHint: 'Escribí EXPLAIN SELECT * FROM v_productos_merge;',
});

// =============================================================================
// 12.4 · ALTER VIEW
// =============================================================================

export const validateAlterViewReto1 = createViewValidator({
  requiredPatterns: [
    {
      label: 'Usa ALTER VIEW',
      regex: /\balter\s+(?:algorithm\s*=\s*\w+\s+)?view\s+v_productos_activos\b/i,
      failMsg: 'Usá ALTER VIEW v_productos_activos AS ...',
    },
  ],
  verifyState: (session) => {
    const res = executeSqlQuery('SELECT * FROM v_productos_activos;', session);
    const ok =
      Boolean(session.views['v_productos_activos']) &&
      res.ok &&
      res.kind === 'rows' &&
      res.columns.includes('stock');
    return {
      ok,
      label: 'Vista modificada incluye la columna stock',
      failMsg: 'La nueva definición de v_productos_activos debe incluir la columna stock.',
    };
  },
  successFeedback:
    '¡Genial! Modificaste la vista con ALTER VIEW manteniendo su identidad y permisos.',
  emptyExecHint:
    'ALTER VIEW v_productos_activos AS SELECT id, nombre, precio, stock FROM productos;',
});

export const validateAlterViewReto2 = createViewValidator({
  requiredPatterns: [
    {
      label: 'Usa CREATE OR REPLACE VIEW',
      regex: /\bcreate\s+or\s+replace\s+view\s+v_productos_activos\b/i,
      failMsg: 'Usá CREATE OR REPLACE VIEW v_productos_activos AS ...',
    },
  ],
  verifyState: (session) => {
    const res = executeSqlQuery('SELECT * FROM v_productos_activos;', session);
    const ok =
      Boolean(session.views['v_productos_activos']) &&
      res.ok &&
      res.kind === 'rows' &&
      res.rows.every((r) => Number(r.precio) > 200);
    return {
      ok,
      label: 'Crea/reemplaza v_productos_activos filtrando precio > 200',
      failMsg: 'Asegurate de filtrar con WHERE precio > 200.',
    };
  },
  successFeedback:
    '¡Muy bien! CREATE OR REPLACE VIEW es idempotente: funciona tanto si la vista existe como si no.',
  emptyExecHint:
    'CREATE OR REPLACE VIEW v_productos_activos AS SELECT id, nombre, precio FROM productos WHERE precio > 200;',
});

export const validateAlterViewReto3 = createViewValidator({
  requiredPatterns: [
    {
      label: 'Usa ALTER VIEW con WITH CHECK OPTION',
      regex: /\balter\b[\s\S]*\bview\s+v_productos_activos\b[\s\S]*\bwith\s+(?:(?:cascaded|local)\s+)?check\s+option\b/i,
      failMsg: 'Incluí ALTER VIEW v_productos_activos ... WITH CHECK OPTION.',
    },
    {
      label: 'Inspecciona con SHOW CREATE VIEW',
      regex: /\bshow\s+create\s+view\s+v_productos_activos\b/i,
      failMsg: 'Verificá el resultado ejecutando SHOW CREATE VIEW v_productos_activos;',
    },
  ],
  verifyState: (session, execRes) => {
    const ok =
      Boolean(session.views['v_productos_activos']?.checkOption) &&
      execRes.ok &&
      execRes.kind === 'rows' &&
      execRes.columns.includes('Create View');
    return {
      ok,
      label: 'CHECK OPTION activo y verificado con SHOW CREATE VIEW',
      failMsg: 'Asegurate de activar WITH CHECK OPTION y luego correr SHOW CREATE VIEW v_productos_activos;',
    };
  },
  successFeedback:
    '¡Excelente! Actualizaste las opciones de la vista y verificaste su DDL generado.',
  emptyExecHint:
    'ALTER VIEW v_productos_activos AS SELECT id, nombre, precio FROM productos WHERE precio > 100 WITH CHECK OPTION;\nSHOW CREATE VIEW v_productos_activos;',
});

// =============================================================================
// 12.5 · RENAME VIEW
// =============================================================================

export const validateRenameViewReto1 = createViewValidator({
  requiredPatterns: [
    {
      label: 'Usa RENAME TABLE',
      regex: /\brename\s+table\s+v_productos_old\s+to\s+v_catalogo_nuevo\b/i,
      failMsg: 'En MySQL se renombra una vista con RENAME TABLE v_productos_old TO v_catalogo_nuevo;',
    },
  ],
  verifyState: (session) => {
    const ok =
      !session.views['v_productos_old'] &&
      Boolean(session.views['v_catalogo_nuevo']);
    return {
      ok,
      label: 'Vista renombrada a v_catalogo_nuevo',
      failMsg: 'v_productos_old no debe existir y v_catalogo_nuevo debe existir.',
    };
  },
  successFeedback:
    '¡Bien! En MySQL no existe RENAME VIEW: el comando oficial y atómico es RENAME TABLE.',
  emptyExecHint: 'RENAME TABLE v_productos_old TO v_catalogo_nuevo;',
});

export const validateRenameViewReto2 = createViewValidator({
  requiredPatterns: [
    {
      label: 'Intercambia ambas vistas en una sola sentencia',
      regex: /\brename\s+table\b[\s\S]*,[\s\S]*/i,
      failMsg: 'Renombrá ambas vistas en la misma sentencia RENAME TABLE separadas por coma.',
    },
  ],
  verifyState: (session) => {
    const ok =
      !session.views['v_temp_a'] &&
      !session.views['v_temp_b'] &&
      Boolean(session.views['v_prod_ok']) &&
      Boolean(session.views['v_cat_ok']);
    return {
      ok,
      label: 'Renombra v_temp_a → v_prod_ok y v_temp_b → v_cat_ok atómicamente',
      failMsg: 'Deben existir v_prod_ok y v_cat_ok, y no los nombres anteriores.',
    };
  },
  successFeedback:
    '¡Perfecto! El renombrado múltiple es atómico: ocurre todo junto o no cambia nada.',
  emptyExecHint:
    'RENAME TABLE v_temp_a TO v_prod_ok, v_temp_b TO v_cat_ok;',
});

export const validateRenameViewReto3 = createViewValidator({
  requiredPatterns: [
    {
      label: 'Crea vista nueva y elimina la vieja',
      regex: /\bcreate\s+(?:or\s+replace\s+)?view\s+v_clientes_email\b[\s\S]*\bdrop\s+view\b/i,
      failMsg: 'Usá la alternativa CREATE VIEW v_clientes_email AS ... seguido de DROP VIEW v_cli_old;',
    },
  ],
  verifyState: (session) => {
    const ok =
      !session.views['v_cli_old'] &&
      Boolean(session.views['v_clientes_email']);
    return {
      ok,
      label: 'v_clientes_email creada y v_cli_old eliminada',
      failMsg: 'Debe quedar creada v_clientes_email y eliminada v_cli_old.',
    };
  },
  successFeedback:
    '¡Muy bien! Conocés tanto RENAME TABLE como la alternativa CREATE + DROP.',
  emptyExecHint:
    'CREATE VIEW v_clientes_email AS SELECT id, nombre, email FROM clientes;\nDROP VIEW v_cli_old;',
});

// =============================================================================
// 12.6 · DROP VIEW
// =============================================================================

export const validateDropViewReto1 = createViewValidator({
  requiredPatterns: [
    {
      label: 'Usa DROP VIEW IF EXISTS',
      regex: /\bdrop\s+view\s+if\s+exists\s+v_temporal\b/i,
      failMsg: 'Usá DROP VIEW IF EXISTS v_temporal;',
    },
  ],
  verifyState: (session) => ({
    ok: !session.views['v_temporal'],
    label: 'Vista v_temporal eliminada',
    failMsg: 'La vista v_temporal todavía existe.',
  }),
  successFeedback:
    '¡Listo! Eliminaste la vista de forma segura sin tocar los datos de productos.',
  emptyExecHint: 'DROP VIEW IF EXISTS v_temporal;',
});

export const validateDropViewReto2 = createViewValidator({
  requiredPatterns: [
    {
      label: 'Elimina varias vistas en una sentencia',
      regex: /\bdrop\s+view\b[\s\S]*,[\s\S]*/i,
      failMsg: 'Eliminá v_uno y v_dos en la misma sentencia DROP VIEW separadas por coma.',
    },
  ],
  verifyState: (session) => ({
    ok: !session.views['v_uno'] && !session.views['v_dos'],
    label: 'Ambas vistas eliminadas',
    failMsg: 'Asegurate de eliminar tanto v_uno como v_dos.',
  }),
  successFeedback:
    '¡Perfecto! Podés limpiar varias vistas a la vez en un único DROP VIEW.',
  emptyExecHint: 'DROP VIEW IF EXISTS v_uno, v_dos;',
});

export const validateDropViewReto3 = createViewValidator({
  requiredPatterns: [
    {
      label: 'Ejecuta DROP VIEW IF EXISTS sobre vista inexistente',
      regex: /\bdrop\s+view\s+if\s+exists\s+v_no_existe\b/i,
      failMsg: 'Usá DROP VIEW IF EXISTS v_no_existe;',
    },
    {
      label: 'Inspecciona la nota con SHOW WARNINGS',
      regex: /\bshow\s+warnings\b/i,
      failMsg: 'Agregá SHOW WARNINGS; para ver la Note 1051 generada.',
    },
  ],
  verifyState: (_session, execRes) => {
    const ok =
      execRes.ok &&
      execRes.kind === 'rows' &&
      execRes.rows.some((r) => Number(r.Code) === 1051);
    return {
      ok,
      label: 'Muestra la advertencia Note 1051',
      failMsg: 'Debe mostrarse la fila con Code = 1051 en SHOW WARNINGS.',
    };
  },
  successFeedback:
    '¡Excelente! IF EXISTS evita que el script falle y deja constancia en SHOW WARNINGS (Note 1051).',
  emptyExecHint: 'DROP VIEW IF EXISTS v_no_existe;\nSHOW WARNINGS;',
});
