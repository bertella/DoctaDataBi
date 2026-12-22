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

function createProcValidator(opts: {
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
// 13.0 · Introducción a los procedimientos almacenados
// =============================================================================

export const validateProcIntroReto1 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Usa CREATE PROCEDURE contar_productos()',
      regex: /\bcreate\s+procedure\s+contar_productos\s*\(\s*\)/i,
      failMsg: 'Creá el procedimiento con CREATE PROCEDURE contar_productos() BEGIN ... END.',
    },
  ],
  verifyState: (session) => {
    const res = executeSqlQuery('CALL contar_productos();', session);
    const ok =
      Boolean(session.procedures['contar_productos']) &&
      res.ok &&
      res.kind === 'rows' &&
      Number(res.rows[0]?.[res.columns[0]]) === 11;
    return {
      ok,
      label: 'CALL contar_productos() devuelve 11',
      failMsg: 'El procedimiento debe devolver COUNT(*) de productos (11 filas).',
    };
  },
  successFeedback:
    '¡Excelente! Guardaste tu primera receta SQL dentro del servidor y la ejecutaste con CALL.',
  emptyExecHint:
    'Usá DELIMITER //, CREATE PROCEDURE contar_productos() BEGIN SELECT COUNT(*) AS total_productos FROM productos; END // y DELIMITER ;',
});

export const validateProcIntroReto2 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Ejecuta CALL contar_productos()',
      regex: /\bcall\s+contar_productos\s*\(\s*\)/i,
      failMsg: 'Llamá al procedimiento con CALL contar_productos();',
    },
  ],
  verifyState: (session, execRes) => ({
    ok:
      Boolean(session.procedures['contar_productos']) &&
      execRes.ok &&
      execRes.kind === 'rows' &&
      execRes.rows.length === 1,
    label: 'Devuelve el conteo tras CALL',
    failMsg: 'Asegurate de ejecutar CALL contar_productos(); al final.',
  }),
  successFeedback:
    '¡Perfecto! Con una sola llamada obtuviste el resultado procesado por MySQL.',
  emptyExecHint: 'Creá contar_productos() y llamalo con CALL contar_productos();',
});

export const validateProcIntroReto3 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Lista procedimientos con SHOW PROCEDURE STATUS',
      regex: /\bshow\s+procedure\s+status\b/i,
      failMsg: "Usá SHOW PROCEDURE STATUS WHERE Db = 'tienda_mysql';",
    },
  ],
  verifyState: (_session, execRes) => ({
    ok:
      execRes.ok &&
      execRes.kind === 'rows' &&
      execRes.columns.includes('Name') &&
      execRes.rows.length >= 1,
    label: 'Muestra los procedimientos existentes',
    failMsg: 'Debe listarse al menos un procedimiento con SHOW PROCEDURE STATUS.',
  }),
  successFeedback:
    '¡Muy bien! Así podés auditar rápidamente qué procedimientos están guardados en tienda_mysql.',
  emptyExecHint:
    "Creá un procedimiento y ejecutá SHOW PROCEDURE STATUS WHERE Db = 'tienda_mysql';",
});

// =============================================================================
// 13.1 · DELIMITER
// =============================================================================

export const validateDelimiterReto1 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Usa DELIMITER // y restaura DELIMITER ;',
      regex: /\bdelimiter\s+\/\/[\s\S]*\bdelimiter\s*;/i,
      failMsg: 'Cambiá con DELIMITER // antes del CREATE PROCEDURE y restaurá con DELIMITER ; al final.',
    },
  ],
  verifyState: (session) => ({
    ok: Boolean(session.procedures['test_delim']),
    label: 'Procedimiento test_delim creado con múltiples sentencias',
    failMsg: 'No se pudo crear el procedimiento test_delim.',
  }),
  successFeedback:
    '¡Genial! Cambiaste el delimitador a //, evitaste que MySQL corte en el ; interno y restauraste ;.',
  emptyExecHint:
    'Envolvé CREATE PROCEDURE test_delim() BEGIN SELECT 1; SELECT 2; END // entre DELIMITER // y DELIMITER ;',
});

export const validateDelimiterReto2 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Usa DELIMITER $$',
      regex: /\bdelimiter\s+\$\$/i,
      failMsg: 'Probá usar DELIMITER $$ como delimitador personalizado.',
    },
  ],
  verifyState: (session) => {
    const res = executeSqlQuery('CALL productos_por_categoria(6);', session);
    const ok =
      Boolean(session.procedures['productos_por_categoria']) &&
      res.ok &&
      res.kind === 'rows' &&
      res.rows.length >= 1;
    return {
      ok,
      label: 'productos_por_categoria creado con $$ y ejecutable',
      failMsg: 'Definí productos_por_categoria(IN cat_id INT) usando DELIMITER $$ y restaurá DELIMITER ;.',
    };
  },
  successFeedback:
    '¡Perfecto! También podés usar $$ como delimitador igual que en muchos tutoriales de MySQL.',
  emptyExecHint:
    'Usá DELIMITER $$, definí productos_por_categoria(IN cat_id INT) y terminá con END $$ y DELIMITER ;',
});

export const validateDelimiterReto3 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Define proc_a y proc_b en el mismo bloque DELIMITER',
      regex: /\bcreate\s+procedure\s+proc_a\b[\s\S]*\bcreate\s+procedure\s+proc_b\b/i,
      failMsg: 'Definí tanto proc_a() como proc_b() dentro del mismo bloque DELIMITER // ... DELIMITER ;.',
    },
  ],
  verifyState: (session) => ({
    ok:
      Boolean(session.procedures['proc_a']) &&
      Boolean(session.procedures['proc_b']),
    label: 'Ambos procedimientos creados',
    failMsg: 'Deben existir proc_a y proc_b.',
  }),
  successFeedback:
    '¡Muy bien! En scripts de migración un solo par de DELIMITER envuelve decenas de procedimientos.',
  emptyExecHint: 'Definí proc_a() y proc_b() entre DELIMITER // y DELIMITER ;',
});

// =============================================================================
// 13.2 · CREATE PROCEDURE
// =============================================================================

export const validateCreateProcReto1 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Incluye COMMENT descriptivo',
      regex: /\bcomment\s+['"][^'"]+['"]/i,
      failMsg: "Agregá COMMENT 'texto descriptivo' antes de BEGIN.",
    },
  ],
  verifyState: (session) => {
    const p = session.procedures['obtener_productos_stock'];
    return {
      ok: Boolean(p && p.comment.length > 0),
      label: 'obtener_productos_stock creado con COMMENT',
      failMsg: 'Creá obtener_productos_stock con COMMENT antes de BEGIN.',
    };
  },
  successFeedback:
    '¡Excelente! Documentar los procedimientos con COMMENT facilita mucho el mantenimiento.',
  emptyExecHint:
    "CREATE PROCEDURE obtener_productos_stock() COMMENT 'Lista productos con stock' BEGIN SELECT id, nombre, precio, stock FROM productos WHERE stock > 0; END //",
});

export const validateCreateProcReto2 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Crea resumen_tienda con múltiples SELECT',
      regex: /\bcreate\s+procedure\s+resumen_tienda\b/i,
      failMsg: 'Creá el procedimiento resumen_tienda().',
    },
  ],
  verifyState: (session) => {
    const p = session.procedures['resumen_tienda'];
    const hasMulti = Boolean(p && (p.body.match(/\bselect\b/gi)?.length ?? 0) >= 2);
    return {
      ok: hasMulti,
      label: 'resumen_tienda incluye al menos 2 SELECT',
      failMsg: 'Incluí al menos 2 sentencias SELECT dentro de resumen_tienda().',
    };
  },
  successFeedback:
    '¡Genial! Un procedimiento puede ejecutar varias consultas secuenciales en una sola llamada.',
  emptyExecHint:
    'Creá resumen_tienda() con SELECT COUNT(*) de productos, clientes y pedidos.',
});

export const validateCreateProcReto3 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Consulta information_schema.ROUTINES',
      regex: /\bfrom\s+information_schema\.routines\b/i,
      failMsg: 'Consultá information_schema.ROUTINES para inspeccionar los metadatos.',
    },
  ],
  verifyState: (_session, execRes) => ({
    ok:
      execRes.ok &&
      execRes.kind === 'rows' &&
      execRes.columns.includes('ROUTINE_NAME') &&
      execRes.rows.length >= 1,
    label: 'Muestra ROUTINE_NAME desde information_schema.ROUTINES',
    failMsg: 'Creá un procedimiento y listalo desde information_schema.ROUTINES.',
  }),
  successFeedback:
    '¡Perfecto! information_schema.ROUTINES es la fuente oficial de metadatos de procedimientos.',
  emptyExecHint:
    "SELECT ROUTINE_NAME, ROUTINE_TYPE FROM information_schema.ROUTINES WHERE ROUTINE_SCHEMA = 'tienda_mysql';",
});

// =============================================================================
// 13.3 · Parámetros (IN, OUT, INOUT)
// =============================================================================

export const validateParamsReto1 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Define parámetro IN',
      regex: /\bcreate\s+procedure\s+buscar_productos\s*\(\s*in\s+/i,
      failMsg: 'Definí buscar_productos(IN texto VARCHAR(100)).',
    },
  ],
  verifyState: (session) => {
    const res = executeSqlQuery("CALL buscar_productos('iPhone');", session);
    const ok =
      Boolean(session.procedures['buscar_productos']) &&
      res.ok &&
      res.kind === 'rows' &&
      res.rows.some((r) => String(r.nombre).includes('iPhone'));
    return {
      ok,
      label: "CALL buscar_productos('iPhone') encuentra resultados",
      failMsg: "El procedimiento debe filtrar WHERE nombre LIKE CONCAT('%', texto, '%').",
    };
  },
  successFeedback:
    '¡Muy bien! Con parámetros IN un único procedimiento sirve para cualquier búsqueda.',
  emptyExecHint:
    "Creá buscar_productos(IN texto VARCHAR(100)) con WHERE nombre LIKE CONCAT('%', texto, '%').",
});

export const validateParamsReto2 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Define parámetro OUT',
      regex: /\bout\s+total\s+int\b/i,
      failMsg: 'Agregá OUT total INT como segundo parámetro.',
    },
    {
      label: 'Asigna variable @total con CALL',
      regex: /\bcall\s+contar_por_categoria\s*\([^)]*@total/i,
      failMsg: 'Llamá a CALL contar_por_categoria(6, @total);',
    },
  ],
  verifyState: (session) => {
    const val = session.sessionVars['total'];
    return {
      ok: Boolean(session.procedures['contar_por_categoria']) && Number(val) > 0,
      label: 'Variable de sesión @total poblada',
      failMsg: 'Ejecutá SELECT COUNT(*) INTO total ... y llamalo con CALL contar_por_categoria(6, @total);',
    };
  },
  successFeedback:
    '¡Excelente! El parámetro OUT devolvió el cálculo directamente a la variable @total.',
  emptyExecHint:
    'Creá contar_por_categoria(IN cat_id INT, OUT total INT), llamalo con @total y mostrálos con SELECT @total.',
});

export const validateParamsReto3 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Define parámetro INOUT',
      regex: /\binout\s+/i,
      failMsg: 'Usá INOUT en el primer parámetro de aplicar_descuento.',
    },
  ],
  verifyState: (session) => {
    const val = Number(session.sessionVars['mi_precio']);
    return {
      ok:
        Boolean(session.procedures['aplicar_descuento']) &&
        !Number.isNaN(val) &&
        val > 0 &&
        val < 1000,
      label: 'Variable @mi_precio modificada por INOUT',
      failMsg: 'Inicializá SET @mi_precio = 1000; y llamá CALL aplicar_descuento(@mi_precio, 15);',
    };
  },
  successFeedback:
    '¡Genial! INOUT leyó el valor original de @mi_precio y lo actualizó en el lugar.',
  emptyExecHint:
    'Definí aplicar_descuento(INOUT precio DECIMAL(10,2), IN porcentaje INT), seteá @mi_precio = 1000 y llamalo.',
});

// =============================================================================
// 13.4 · Variables (DECLARE, SET, SELECT INTO, @session)
// =============================================================================

export const validateVariablesReto1 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Usa DECLARE con DEFAULT',
      regex: /\bdeclare\s+[\s\S]*\bdefault\b/i,
      failMsg: 'Declarar variables locales con DECLARE ... DEFAULT ... al inicio del BEGIN.',
    },
  ],
  verifyState: (session) => {
    const res = executeSqlQuery('CALL ejemplo_variables();', session);
    return {
      ok:
        Boolean(session.procedures['ejemplo_variables']) &&
        res.ok &&
        res.kind === 'rows' &&
        res.rows.length === 1,
      label: 'CALL ejemplo_variables() devuelve la fila calculada',
      failMsg: 'Asegurate de hacer SELECT de las variables locales al final.',
    };
  },
  successFeedback:
    '¡Perfecto! Las variables locales declaradas con DECLARE solo viven dentro del procedimiento.',
  emptyExecHint:
    'Creá ejemplo_variables() con DECLARE nombre VARCHAR(100); DECLARE precio DECIMAL(10,2) DEFAULT 99.99; SET ...; SELECT ...;',
});

export const validateVariablesReto2 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Usa SELECT ... INTO',
      regex: /\bselect\b[\s\S]*\binto\b/i,
      failMsg: 'Cargá datos de productos usando SELECT ... INTO variables.',
    },
  ],
  verifyState: (session) => {
    const res = executeSqlQuery('CALL info_producto(1);', session);
    const ok =
      Boolean(session.procedures['info_producto']) &&
      res.ok &&
      res.kind === 'rows' &&
      res.rows.length === 1 &&
      res.columns.includes('valor_inventario');
    return {
      ok,
      label: 'CALL info_producto(1) devuelve valor_inventario',
      failMsg: 'Calculá v_precio * v_stock AS valor_inventario en el SELECT final.',
    };
  },
  successFeedback:
    '¡Muy bien! SELECT ... INTO cargó la fila del producto en variables locales para operar con ellas.',
  emptyExecHint:
    'Usá SELECT nombre, precio, stock INTO v_nombre, v_precio, v_stock FROM productos WHERE id = prod_id;',
});

export const validateVariablesReto3 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Asigna variable de sesión con @max_precio :=',
      regex: /@max_precio\s*:=/i,
      failMsg: 'Usá SELECT @max_precio := MAX(precio) FROM productos;',
    },
  ],
  verifyState: (session) => ({
    ok: Number(session.sessionVars['max_precio']) > 0,
    label: '@max_precio guardada en la sesión',
    failMsg: 'Verificá que @max_precio reciba MAX(precio) desde productos.',
  }),
  successFeedback:
    '¡Excelente! La variable de sesión @max_precio quedó disponible para consultas posteriores.',
  emptyExecHint:
    'SELECT @max_precio := MAX(precio) FROM productos;\nSELECT @max_precio AS precio_maximo;',
});

// =============================================================================
// 13.5 · Sentencia IF
// =============================================================================

export const validateIfReto1 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Usa IF ... ELSE ... END IF',
      regex: /\bif\b[\s\S]*\belse\b[\s\S]*\bend\s+if\b/i,
      failMsg: 'Usá IF ... THEN ... ELSE ... END IF;',
    },
  ],
  verifyState: (session) => {
    const r1 = executeSqlQuery('CALL clasificar_precio(1);', session);
    const r2 = executeSqlQuery('CALL clasificar_precio(11);', session);
    const ok =
      r1.ok &&
      r1.kind === 'rows' &&
      r2.ok &&
      r2.kind === 'rows' &&
      String(r1.rows[0]?.categoria) === 'Premium' &&
      String(r2.rows[0]?.categoria) === 'Estándar';
    return {
      ok,
      label: 'Clasifica Premium (>500) y Estándar correctamente',
      failMsg: "Probá con IF v_precio > 500 THEN ... 'Premium' AS categoria ELSE ... 'Estándar' AS categoria.",
    };
  },
  successFeedback:
    '¡Genial! Tu procedimiento ahora toma decisiones dinámicas según el precio de cada producto.',
  emptyExecHint:
    'Creá clasificar_precio(IN prod_id INT) usando IF v_precio > 500 THEN ... ELSE ... END IF.',
});

export const validateIfReto2 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Usa ELSEIF',
      regex: /\belseif\b/i,
      failMsg: 'Usá IF ... ELSEIF ... ELSE ... END IF para clasificar en varios niveles.',
    },
  ],
  verifyState: (session) => {
    const res = executeSqlQuery('CALL nivel_stock(1);', session);
    return {
      ok:
        Boolean(session.procedures['nivel_stock']) &&
        res.ok &&
        res.kind === 'rows' &&
        res.columns.includes('nivel'),
      label: 'CALL nivel_stock(1) devuelve columna nivel',
      failMsg: 'Asegurate de devolver la columna nivel con SELECT.',
    };
  },
  successFeedback:
    '¡Muy bien! Recordá siempre ordenar las condiciones de la más restrictiva a la menos restrictiva.',
  emptyExecHint:
    'Creá nivel_stock(IN prod_id INT) con ELSEIF v_stock < 20, ELSEIF v_stock < 50 y ELSE.',
});

export const validateIfReto3 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Incluye parámetros OUT p_valido y p_mensaje',
      regex: /\bout\s+p_valido\b[\s\S]*\bout\s+p_mensaje\b/i,
      failMsg: 'Definí OUT p_valido BOOLEAN y OUT p_mensaje VARCHAR(200).',
    },
  ],
  verifyState: (session) => {
    const ok =
      Boolean(session.procedures['validar_stock']) &&
      session.sessionVars['valido'] !== undefined &&
      session.sessionVars['msg'] !== undefined;
    return {
      ok,
      label: 'Retorna @valido y @msg',
      failMsg: 'Llamá CALL validar_stock(1, 2, @valido, @msg); al final.',
    };
  },
  successFeedback:
    '¡Excelente! Implementaste el patrón de validación previa con salidas claras para el llamador.',
  emptyExecHint:
    'Creá validar_stock(IN p_producto_id INT, IN p_cantidad INT, OUT p_valido BOOLEAN, OUT p_mensaje VARCHAR(200)) y llamalo.',
});

// =============================================================================
// 13.6 · Sentencia CASE
// =============================================================================

export const validateCaseReto1 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Usa CASE ... END CASE',
      regex: /\bcase\b[\s\S]*\bwhen\b[\s\S]*\bend\s+case\b/i,
      failMsg: 'Usá CASE v_estado WHEN ... THEN ... ELSE ... END CASE;',
    },
    {
      label: 'Incluye ELSE obligatorio',
      regex: /\belse\b/i,
      failMsg: 'Incluí una cláusula ELSE para evitar el error 1339.',
    },
  ],
  verifyState: (session) => {
    const res = executeSqlQuery('CALL estado_pedido(1);', session);
    return {
      ok:
        Boolean(session.procedures['estado_pedido']) &&
        res.ok &&
        res.kind === 'rows' &&
        res.columns.includes('descripcion'),
      label: 'CALL estado_pedido(1) devuelve descripcion',
      failMsg: 'Asegurate de devolver v_estado y descripcion en el SELECT final.',
    };
  },
  successFeedback:
    '¡Perfecto! El CASE simple queda muchísimo más limpio que encadenar múltiples ELSEIF.',
  emptyExecHint:
    'Creá estado_pedido(IN ped_id INT) con CASE v_estado WHEN ... THEN ... ELSE ... END CASE.',
});

export const validateCaseReto2 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Usa CASE buscado (WHEN con condición)',
      regex: /\bcase\s+when\b/i,
      failMsg: 'Usá CASE buscado: CASE WHEN v_total_gastado > ... THEN ...',
    },
  ],
  verifyState: (session) => {
    const res = executeSqlQuery('CALL clasificar_cliente(1);', session);
    return {
      ok:
        Boolean(session.procedures['clasificar_cliente']) &&
        res.ok &&
        res.kind === 'rows' &&
        res.columns.includes('clasificacion'),
      label: 'CALL clasificar_cliente(1) devuelve clasificacion',
      failMsg: 'Devolvé clasificacion en el SELECT final de clasificar_cliente.',
    };
  },
  successFeedback:
    '¡Excelente! Con CASE buscado podés evaluar rangos numéricos y reglas compuestas fácilmente.',
  emptyExecHint:
    'Creá clasificar_cliente(IN cli_id INT) usando CASE WHEN v_total_gastado > ...',
});

export const validateCaseReto3 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Incluye cláusula ELSE',
      regex: /\belse\b/i,
      failMsg: 'Incluí ELSE dentro de CASE para evitar ERROR 1339.',
    },
  ],
  verifyState: (session) => {
    const res = executeSqlQuery("CALL describir_estado('desconocido');", session);
    return {
      ok:
        Boolean(session.procedures['describir_estado']) &&
        res.ok &&
        res.kind === 'rows' &&
        res.rows.length === 1,
      label: "Maneja 'desconocido' sin Error 1339 gracias a ELSE",
      failMsg: "Al llamar con 'desconocido' debe responder sin error usando la rama ELSE.",
    };
  },
  successFeedback:
    '¡Muy bien! El ELSE protege tu procedimiento contra el ERROR 1339 en tiempo de ejecución.',
  emptyExecHint:
    "Creá describir_estado(IN p_estado VARCHAR(30)) con CASE p_estado ... ELSE SET v_msg = 'Otro'; END CASE;",
});

// =============================================================================
// 13.7 · Bucle WHILE
// =============================================================================

export const validateWhileReto1 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Usa WHILE ... DO ... END WHILE',
      regex: /\bwhile\b[\s\S]*\bdo\b[\s\S]*\bend\s+while\b/i,
      failMsg: 'Escribí WHILE condicion DO ... END WHILE;',
    },
  ],
  verifyState: (session) => {
    const res = executeSqlQuery('CALL cuenta_regresiva(5);', session);
    const val = String(res.ok && res.kind === 'rows' ? res.rows[0]?.cuenta ?? '' : '');
    return {
      ok: val === '5 4 3 2 1',
      label: "CALL cuenta_regresiva(5) devuelve '5 4 3 2 1'",
      failMsg: `Se esperaba '5 4 3 2 1' en la columna cuenta y obtuvimos '${val}'.`,
    };
  },
  successFeedback:
    '¡Genial! Controlaste correctamente la condición de parada y el decremento en el WHILE.',
  emptyExecHint:
    'Creá cuenta_regresiva(IN inicio INT) concatenando inicio mientras inicio > 0.',
});

export const validateWhileReto2 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Calcula con WHILE y parámetro OUT',
      regex: /\bwhile\b[\s\S]*\bend\s+while\b/i,
      failMsg: 'Usá un bucle WHILE para calcular el factorial.',
    },
  ],
  verifyState: (session) => {
    const val = Number(session.sessionVars['fact']);
    return {
      ok: Boolean(session.procedures['factorial']) && val === 120,
      label: 'CALL factorial(5, @fact) devuelve 120',
      failMsg: 'Asegurate de llamar CALL factorial(5, @fact); y obtener 120.',
    };
  },
  successFeedback:
    '¡Excelente! Tu factorial iterativo con WHILE y OUT devolvió exactamente 120.',
  emptyExecHint:
    'Creá factorial(IN n INT, OUT resultado BIGINT), ejecutá CALL factorial(5, @fact); y SELECT @fact.',
});

export const validateWhileReto3 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Usa WHILE con condición falsa inicial',
      regex: /\bwhile\b[\s\S]*\bend\s+while\b/i,
      failMsg: 'Escribí un WHILE cuya condición sea falsa desde el inicio.',
    },
  ],
  verifyState: (session) => {
    const res = executeSqlQuery('CALL ejemplo_while_vacio();', session);
    return {
      ok:
        Boolean(session.procedures['ejemplo_while_vacio']) &&
        res.ok &&
        res.kind === 'rows' &&
        String(res.rows[0]?.se_ejecuto) === 'No',
      label: "Devuelve se_ejecuto = 'No'",
      failMsg: "Con i = 10 y WHILE i < 5 DO, la columna se_ejecuto debe quedar 'No'.",
    };
  },
  successFeedback:
    '¡Exacto! WHILE evalúa la condición antes de entrar, por eso puede ejecutarse 0 veces.',
  emptyExecHint:
    "DECLARE i INT DEFAULT 10; DECLARE ejecuto VARCHAR(5) DEFAULT 'No'; WHILE i < 5 DO SET ejecuto = 'Sí'; END WHILE;",
});

// =============================================================================
// 13.8 · ALTER PROCEDURE
// =============================================================================

export const validateAlterProcReto1 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Usa ALTER PROCEDURE ... COMMENT',
      regex: /\balter\s+procedure\s+sp_ejemplo[\s\S]*\bcomment\s+['"][^'"]+['"]/i,
      failMsg: "Usá ALTER PROCEDURE sp_ejemplo COMMENT 'tu descripción';",
    },
  ],
  verifyState: (session) => {
    const p = session.procedures['sp_ejemplo'];
    return {
      ok: Boolean(p && p.comment.trim().length > 0),
      label: 'Comentario actualizado en sp_ejemplo',
      failMsg: 'El comentario de sp_ejemplo no fue actualizado.',
    };
  },
  successFeedback:
    '¡Muy bien! Actualizaste los metadatos del procedimiento sin borrar ni recrear su código.',
  emptyExecHint:
    "ALTER PROCEDURE sp_ejemplo COMMENT 'Cuenta el total de productos';",
});

export const validateAlterProcReto2 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Cambia SQL SECURITY a INVOKER',
      regex: /\balter\s+procedure\s+sp_ver_precios[\s\S]*\bsql\s+security\s+invoker\b/i,
      failMsg: 'Usá ALTER PROCEDURE sp_ver_precios SQL SECURITY INVOKER;',
    },
  ],
  verifyState: (session) => ({
    ok: session.procedures['sp_ver_precios']?.sqlSecurity === 'INVOKER',
    label: 'SQL SECURITY cambiado a INVOKER',
    failMsg: 'sp_ver_precios debe quedar con SQL SECURITY INVOKER.',
  }),
  successFeedback:
    '¡Perfecto! Cambiaste el modo de seguridad sin perder los permisos GRANT EXECUTE.',
  emptyExecHint: 'ALTER PROCEDURE sp_ver_precios SQL SECURITY INVOKER;',
});

export const validateAlterProcReto3 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Aplica múltiples características con ALTER PROCEDURE',
      regex: /\balter\s+procedure\s+sp_ver_precios[\s\S]*\breads\s+sql\s+data\b[\s\S]*\bcomment\b|\balter\s+procedure\s+sp_ver_precios[\s\S]*\bcomment\b[\s\S]*\breads\s+sql\s+data\b/i,
      failMsg: 'Combiná READS SQL DATA y COMMENT en la misma sentencia ALTER PROCEDURE.',
    },
  ],
  verifyState: (session) => {
    const p = session.procedures['sp_ver_precios'];
    return {
      ok: Boolean(p && p.dataAccess === 'READS SQL DATA' && p.comment.length > 0),
      label: 'READS SQL DATA y COMMENT aplicados',
      failMsg: 'Verificá que sp_ver_precios tenga READS SQL DATA y un comentario.',
    };
  },
  successFeedback:
    '¡Excelente! Modificaste varias características de forma atómica en una sola sentencia.',
  emptyExecHint:
    "ALTER PROCEDURE sp_ver_precios SQL SECURITY INVOKER READS SQL DATA COMMENT 'Consulta precios';",
});

// =============================================================================
// 13.9 · DROP PROCEDURE
// =============================================================================

export const validateDropProcReto1 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Usa DROP PROCEDURE IF EXISTS',
      regex: /\bdrop\s+procedure\s+if\s+exists\s+sp_test\b/i,
      failMsg: 'Usá DROP PROCEDURE IF EXISTS sp_test;',
    },
  ],
  verifyState: (session) => ({
    ok: !session.procedures['sp_test'],
    label: 'sp_test eliminado',
    failMsg: 'sp_test todavía existe en la sesión.',
  }),
  successFeedback:
    '¡Listo! Eliminaste el procedimiento de forma segura usando IF EXISTS.',
  emptyExecHint: 'DROP PROCEDURE IF EXISTS sp_test;',
});

export const validateDropProcReto2 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Ejecuta DROP PROCEDURE IF EXISTS sobre inexistente',
      regex: /\bdrop\s+procedure\s+if\s+exists\s+sp_inexistente\b/i,
      failMsg: 'Usá DROP PROCEDURE IF EXISTS sp_inexistente;',
    },
    {
      label: 'Revisa SHOW WARNINGS',
      regex: /\bshow\s+warnings\b/i,
      failMsg: 'Agregá SHOW WARNINGS; para inspeccionar la Note 1305.',
    },
  ],
  verifyState: (_session, execRes) => ({
    ok:
      execRes.ok &&
      execRes.kind === 'rows' &&
      execRes.rows.some((r) => Number(r.Code) === 1305),
    label: 'Muestra Note 1305 en SHOW WARNINGS',
    failMsg: 'Debe mostrarse la fila con Code = 1305.',
  }),
  successFeedback:
    '¡Excelente! IF EXISTS hace el script idempotente y deja la nota 1305 en SHOW WARNINGS.',
  emptyExecHint: 'DROP PROCEDURE IF EXISTS sp_inexistente;\nSHOW WARNINGS;',
});

export const validateDropProcReto3 = createProcValidator({
  requiredPatterns: [
    {
      label: 'Aplica patrón DROP PROCEDURE IF EXISTS + CREATE PROCEDURE',
      regex: /\bdrop\s+procedure\s+if\s+exists\s+sp_productos\b[\s\S]*\bcreate\s+procedure\s+sp_productos\b/i,
      failMsg: 'Eliminá con DROP PROCEDURE IF EXISTS sp_productos; y luego crealo de nuevo con CREATE PROCEDURE.',
    },
  ],
  verifyState: (session) => {
    const p = session.procedures['sp_productos'];
    return {
      ok: Boolean(p && /\bstock\b/i.test(p.body)),
      label: 'sp_productos recreado incluyendo stock',
      failMsg: 'La nueva versión de sp_productos debe seleccionar la columna stock.',
    };
  },
  successFeedback:
    '¡Felicitaciones! Dominaste el patrón estándar DROP + CREATE para actualizar procedimientos en MySQL.',
  emptyExecHint:
    'DROP PROCEDURE IF EXISTS sp_productos;\nDELIMITER //\nCREATE PROCEDURE sp_productos() BEGIN SELECT nombre, precio, stock FROM productos; END //\nDELIMITER ;',
});
