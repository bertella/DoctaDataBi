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

function createTriggerValidator(opts: {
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
// 15.0 Introducción a los triggers
// ---------------------------------------------------------------------------
export const validateTrIntroReto1 = createTriggerValidator({
  requiredPatterns: [
    {
      label: 'Crea trigger AFTER UPDATE ON productos',
      regex: /\bcreate\s+trigger\b[\s\S]*\bafter\s+update\s+on\s+productos\b/i,
      failMsg: 'Creá un trigger AFTER UPDATE ON productos FOR EACH ROW.',
    },
  ],
  verifyState: (session) => ({
    ok:
      Object.values(session.triggers).some(
        (t) => t.table === 'productos' && t.timing === 'AFTER' && t.event === 'UPDATE'
      ) &&
      (session.tables.auditoria_productos?.length ?? 0) >= 1,
    label: 'Trigger disparado y auditoría registrada',
    failMsg: 'Creá auditoria_productos, definí el trigger y hacé un UPDATE sobre productos que cambie el precio.',
  }),
  successFeedback: '¡Excelente! Tu primer trigger se disparó automáticamente y registró el cambio en auditoria_productos.',
  emptyExecHint: 'Creá auditoria_productos, el trigger tr_productos_update y ejecutá un UPDATE de precio.',
});

export const validateTrIntroReto2 = createTriggerValidator({
  requiredPatterns: [
    {
      label: 'Usa referencias OLD y NEW',
      regex: /\bold\./i,
      failMsg: 'Compará OLD.precio y NEW.precio dentro del cuerpo del trigger.',
    },
  ],
  verifyState: (session) => {
    const tr = Object.values(session.triggers).find(
      (t) => t.table === 'productos' && t.event === 'UPDATE'
    );
    return {
      ok: Boolean(tr && /\bnew\./i.test(tr.body) && /\bold\./i.test(tr.body)),
      label: 'Trigger compara OLD y NEW',
      failMsg: 'Definí un trigger UPDATE sobre productos que compare OLD.precio != NEW.precio.',
    };
  },
  successFeedback: '¡Muy bien! Dominás la diferencia entre OLD y NEW en eventos UPDATE.',
  emptyExecHint: 'Usá OLD.precio y NEW.precio dentro de un trigger UPDATE.',
});

export const validateTrIntroReto3 = createTriggerValidator({
  requiredPatterns: [
    {
      label: 'Crea trigger y luego ejecuta SHOW TRIGGERS',
      regex: /\bcreate\s+trigger\b[\s\S]*\bshow\s+triggers\b/i,
      failMsg: 'Creá un trigger y verificalo listándolo con SHOW TRIGGERS;.',
    },
  ],
  verifyState: (_s, res) => ({
    ok: res.ok && res.kind === 'rows' && res.rows.length >= 1,
    label: 'SHOW TRIGGERS lista el trigger creado',
    failMsg: 'Asegurate de terminar el script con SHOW TRIGGERS;.',
  }),
  successFeedback: '¡Perfecto! Verificaste el trigger activo mediante SHOW TRIGGERS.',
  emptyExecHint: 'Creá un trigger sobre productos y ejecutá SHOW TRIGGERS;.',
});

// ---------------------------------------------------------------------------
// 15.1 BEFORE INSERT
// ---------------------------------------------------------------------------
export const validateBiReto1 = createTriggerValidator({
  requiredPatterns: [
    {
      label: 'Usa BEFORE INSERT ON productos',
      regex: /\bbefore\s+insert\s+on\s+productos\b/i,
      failMsg: 'Definí el trigger como BEFORE INSERT ON productos FOR EACH ROW.',
    },
    {
      label: 'Usa TRIM(NEW.nombre)',
      regex: /\bset\s+new\.nombre\s*=\s*trim\s*\(\s*new\.nombre\s*\)/i,
      failMsg: 'Limpiá espacios con SET NEW.nombre = TRIM(NEW.nombre);.',
    },
  ],
  verifyState: (session) => {
    const prod = (session.tables.productos ?? []).find(
      (r) => String(r.nombre) === 'Producto Test'
    );
    return {
      ok: Boolean(prod),
      label: 'Inserción normalizada a "Producto Test"',
      failMsg: "Insertá '  Producto Test  ' y verificá que se guardó sin espacios extra.",
    };
  },
  successFeedback: '¡Genial! El trigger BEFORE INSERT limpió los espacios y redondeó valores antes de guardar.',
  emptyExecHint: 'Creá tr_productos_before_insert e insertá un producto con espacios.',
});

export const validateBiReto2 = createTriggerValidator({
  requiredPatterns: [
    {
      label: 'Usa SIGNAL SQLSTATE \'45000\'',
      regex: /\bsignal\s+sqlstate\s+'45000'/i,
      failMsg: "Cancelá pedidos negativos usando SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = '...';.",
    },
  ],
  verifyState: (session) => {
    const tr = session.triggers.tr_pedidos_before_insert;
    if (!tr) {
      return {
        ok: false,
        label: 'tr_pedidos_before_insert creado',
        failMsg: 'No se encontró tr_pedidos_before_insert.',
      };
    }
    const badInsert = executeSqlQuery(
      "INSERT INTO pedidos (cliente_id, empleado_id, total, estado) VALUES (1, 1, -50, 'pendiente');",
      session
    );
    return {
      ok: !badInsert.ok && String(badInsert.error).includes('1644'),
      label: 'Rechaza pedidos con total negativo',
      failMsg: 'Probá que IF NEW.total < 0 THEN SIGNAL SQLSTATE \'45000\' ... cancele la inserción.',
    };
  },
  successFeedback: '¡Excelente! Usaste SIGNAL SQLSTATE para proteger la integridad del total del pedido.',
  emptyExecHint: 'Creá tr_pedidos_before_insert validando NEW.total < 0 con SIGNAL.',
});

export const validateBiReto3 = createTriggerValidator({
  requiredPatterns: [
    {
      label: 'Asigna valores calculados a NEW',
      regex: /\bset\s+new\.codigo\b[\s\S]*\bset\s+new\.fecha_creacion\b/i,
      failMsg: 'Generá NEW.codigo y asigná NEW.fecha_creacion = NOW(); dentro del trigger.',
    },
  ],
  verifyState: (session) => {
    const rows = session.tables.codigos_descuento ?? [];
    return {
      ok: rows.length >= 1 && String(rows[0].codigo ?? '').startsWith('DESC'),
      label: 'Código autogenerado al insertar',
      failMsg: 'Insertá en codigos_descuento (porcentaje) VALUES (15); y verificá que se genere codigo con prefijo DESC.',
    };
  },
  successFeedback: '¡Perfecto! El trigger autogeneró código y fecha antes de guardar la fila.',
  emptyExecHint: 'Creá codigos_descuento, el trigger BEFORE INSERT e insertá un registro.',
});

// ---------------------------------------------------------------------------
// 15.2 AFTER INSERT
// ---------------------------------------------------------------------------
export const validateAiReto1 = createTriggerValidator({
  requiredPatterns: [
    {
      label: 'Usa AFTER INSERT ON productos',
      regex: /\bafter\s+insert\s+on\s+productos\b/i,
      failMsg: 'Definí el trigger como AFTER INSERT ON productos FOR EACH ROW.',
    },
  ],
  verifyState: (session) => ({
    ok: (session.tables.log_actividad?.length ?? 0) >= 1,
    label: 'log_actividad registra el nuevo producto',
    failMsg: 'Creá log_actividad, el trigger AFTER INSERT e insertá un nuevo producto.',
  }),
  successFeedback: '¡Excelente! El trigger AFTER INSERT auditó el nuevo producto con su id final.',
  emptyExecHint: 'Creá log_actividad, tr_productos_after_insert e insertá un producto.',
});

export const validateAiReto2 = createTriggerValidator({
  requiredPatterns: [
    {
      label: 'Usa NEW.id dentro de AFTER INSERT',
      regex: /\bnew\.id\b/i,
      failMsg: 'Guardá NEW.id como registro_id en log_actividad.',
    },
  ],
  verifyState: (session) => {
    const logs = session.tables.log_actividad ?? [];
    return {
      ok: logs.length >= 1 && Number(logs[0].registro_id) > 0,
      label: 'NEW.id AUTO_INCREMENT guardado en auditoría',
      failMsg: 'En AFTER INSERT, NEW.id ya tiene el valor AUTO_INCREMENT asignado. Guardalo en registro_id.',
    };
  },
  successFeedback: '¡Muy bien! Aprovechaste que en AFTER INSERT el AUTO_INCREMENT (NEW.id) ya existe.',
  emptyExecHint: 'Insertá en productos o pedidos y guardá NEW.id en log_actividad.',
});

export const validateAiReto3 = createTriggerValidator({
  requiredPatterns: [
    {
      label: 'Trigger AFTER INSERT ON pedidos',
      regex: /\bafter\s+insert\s+on\s+pedidos\b/i,
      failMsg: 'Creá tr_pedidos_after_insert AFTER INSERT ON pedidos.',
    },
  ],
  verifyState: (session) => {
    const logs = session.tables.log_actividad ?? [];
    return {
      ok: logs.some((r) => String(r.tabla_afectada) === 'pedidos'),
      label: 'Registro de nuevo pedido guardado',
      failMsg: 'Insertá un pedido nuevo para disparar el trigger y verificar log_actividad.',
    };
  },
  successFeedback: '¡Perfecto! Registraste automáticamente cada nuevo pedido en log_actividad.',
  emptyExecHint: 'Creá log_actividad, tr_pedidos_after_insert e insertá un pedido.',
});

// ---------------------------------------------------------------------------
// 15.3 BEFORE UPDATE
// ---------------------------------------------------------------------------
export const validateBuReto1 = createTriggerValidator({
  requiredPatterns: [
    {
      label: 'Usa BEFORE UPDATE ON productos',
      regex: /\bbefore\s+update\s+on\s+productos\b/i,
      failMsg: 'Definí el trigger como BEFORE UPDATE ON productos FOR EACH ROW.',
    },
    {
      label: 'Valida con SIGNAL y corrige stock',
      regex: /\bsignal\s+sqlstate\s+'45000'[\s\S]*\bset\s+new\.stock\s*=\s*0/i,
      failMsg: 'Rechazá precios negativos con SIGNAL y corregí stock negativo con SET NEW.stock = 0;.',
    },
  ],
  verifyState: (session) => {
    const tr = session.triggers.tr_productos_before_update;
    if (!tr) {
      return { ok: false, label: 'Trigger creado', failMsg: 'No se encontró tr_productos_before_update.' };
    }
    const negRes = executeSqlQuery('UPDATE productos SET precio = -10 WHERE id = 1;', session);
    const stockRes = executeSqlQuery('UPDATE productos SET stock = -5 WHERE id = 2;', session);
    const p2 = (session.tables.productos ?? []).find((r) => Number(r.id) === 2);
    return {
      ok: !negRes.ok && stockRes.ok && Number(p2?.stock) === 0,
      label: 'Rechaza precio negativo y ajusta stock a 0',
      failMsg: 'El trigger debe bloquear precio < 0 con SIGNAL y convertir stock < 0 a 0.',
    };
  },
  successFeedback: '¡Excelente! Combinaste rechazo con SIGNAL y corrección automática sobre NEW.',
  emptyExecHint: 'Creá tr_productos_before_update con validación de precio y stock.',
});

export const validateBuReto2 = createTriggerValidator({
  requiredPatterns: [
    {
      label: 'Usa BEFORE UPDATE ON pedidos',
      regex: /\bbefore\s+update\s+on\s+pedidos\b/i,
      failMsg: 'Definí el trigger sobre pedidos con BEFORE UPDATE.',
    },
    {
      label: 'Protege cliente_id o estado cancelado',
      regex: /\bold\.cliente_id\b|\bold\.estado\b/i,
      failMsg: 'Compará OLD.cliente_id != NEW.cliente_id o OLD.estado = \'cancelado\'.',
    },
  ],
  verifyState: (session) => {
    const tr = Object.values(session.triggers).find(
      (t) => t.table === 'pedidos' && t.timing === 'BEFORE' && t.event === 'UPDATE'
    );
    if (!tr) {
      return { ok: false, label: 'Trigger sobre pedidos creado', failMsg: 'Creá el trigger BEFORE UPDATE ON pedidos.' };
    }
    const changeClient = executeSqlQuery('UPDATE pedidos SET cliente_id = 2 WHERE id = 1;', session);
    return {
      ok: !changeClient.ok && String(changeClient.error).includes('1644'),
      label: 'Impide cambiar cliente_id de un pedido',
      failMsg: 'Bloqueá cambios de cliente_id usando SIGNAL SQLSTATE \'45000\'.',
    };
  },
  successFeedback: '¡Muy bien! Protegiste campos inmutables en pedidos con BEFORE UPDATE.',
  emptyExecHint: 'Creá tr_pedidos_before_update impidiendo modificar OLD.cliente_id.',
});

export const validateBuReto3 = createTriggerValidator({
  requiredPatterns: [
    {
      label: 'Normaliza email con LOWER(TRIM(...))',
      regex: /\blower\s*\(\s*trim\s*\(\s*new\.email\s*\)\s*\)/i,
      failMsg: 'Normalizá el correo con SET NEW.email = LOWER(TRIM(NEW.email));.',
    },
  ],
  verifyState: (session) => {
    const c1 = (session.tables.clientes ?? []).find((r) => Number(r.id) === 1);
    return {
      ok: Boolean(c1 && String(c1.email) === String(c1.email).toLowerCase().trim()),
      label: 'Email normalizado en clientes',
      failMsg: "Probá actualizar el email del cliente 1 con espacios y mayúsculas (ej. '  NUEVO@EMAIL.COM  ').",
    };
  },
  successFeedback: '¡Perfecto! El email quedó normalizado automáticamente antes de guardarse.',
  emptyExecHint: 'Creá tr_clientes_normalizar y probalo con un UPDATE en clientes.',
});

// ---------------------------------------------------------------------------
// 15.4 AFTER UPDATE
// ---------------------------------------------------------------------------
export const validateAuReto1 = createTriggerValidator({
  requiredPatterns: [
    {
      label: 'Usa AFTER UPDATE ON productos',
      regex: /\bafter\s+update\s+on\s+productos\b/i,
      failMsg: 'Definí el trigger como AFTER UPDATE ON productos FOR EACH ROW.',
    },
  ],
  verifyState: (session) => ({
    ok: (session.tables.auditoria_precios?.length ?? 0) >= 1,
    label: 'auditoria_precios registra la diferencia de precio',
    failMsg: 'Creá auditoria_precios, tr_audit_precio y cambiá el precio de un producto.',
  }),
  successFeedback: '¡Excelente! Registraste el precio anterior, nuevo, diferencia y porcentaje de cambio.',
  emptyExecHint: 'Creá auditoria_precios, tr_audit_precio y ejecutá UPDATE productos SET precio = ...',
});

export const validateAuReto2 = createTriggerValidator({
  requiredPatterns: [
    {
      label: 'Compara OLD.precio != NEW.precio',
      regex: /\bold\.precio\s*(!=|<>)\s*new\.precio/i,
      failMsg: 'Usá IF OLD.precio != NEW.precio THEN para auditar solo cambios reales de precio.',
    },
  ],
  verifyState: (session) => {
    const before = session.tables.auditoria_precios?.length ?? 0;
    const sameRes = executeSqlQuery('UPDATE productos SET stock = stock WHERE id = 1;', session);
    const after = session.tables.auditoria_precios?.length ?? 0;
    return {
      ok: sameRes.ok && before === after,
      label: 'No inserta auditoría si el precio no cambió',
      failMsg: 'Asegurate de envolver el INSERT en IF OLD.precio != NEW.precio THEN ... END IF;.',
    };
  },
  successFeedback: '¡Muy bien! Evitaste duplicar registros cuando se actualizan columnas distintas a precio.',
  emptyExecHint: 'Implementá auditoría selectiva comparando OLD.precio != NEW.precio.',
});

export const validateAuReto3 = createTriggerValidator({
  requiredPatterns: [
    {
      label: 'Usa AFTER UPDATE ON pedidos',
      regex: /\bafter\s+update\s+on\s+pedidos\b/i,
      failMsg: 'Definí tr_pedidos_historial como AFTER UPDATE ON pedidos.',
    },
  ],
  verifyState: (session) => ({
    ok: (session.tables.historial_pedidos?.length ?? 0) >= 1,
    label: 'historial_pedidos registra cambio de estado',
    failMsg: 'Creá historial_pedidos, el trigger y cambiá el estado de un pedido.',
  }),
  successFeedback: '¡Perfecto! Tenés un historial automático de transiciones de estado en pedidos.',
  emptyExecHint: 'Creá historial_pedidos, tr_pedidos_historial y actualizá el estado de un pedido.',
});

// ---------------------------------------------------------------------------
// 15.5 BEFORE DELETE
// ---------------------------------------------------------------------------
export const validateBdReto1 = createTriggerValidator({
  requiredPatterns: [
    {
      label: 'Usa BEFORE DELETE ON clientes',
      regex: /\bbefore\s+delete\s+on\s+clientes\b/i,
      failMsg: 'Creá tr_clientes_before_delete como BEFORE DELETE ON clientes FOR EACH ROW.',
    },
    {
      label: 'Usa SIGNAL para cancelar',
      regex: /\bsignal\s+sqlstate\s+'45000'/i,
      failMsg: 'Bloqueá la eliminación lanzando SIGNAL SQLSTATE \'45000\'.',
    },
  ],
  verifyState: (session) => {
    const tr = session.triggers.tr_clientes_before_delete;
    if (!tr) {
      return { ok: false, label: 'Trigger creado', failMsg: 'No se encontró tr_clientes_before_delete.' };
    }
    const delRes = executeSqlQuery('DELETE FROM clientes WHERE id = 1;', session);
    return {
      ok: !delRes.ok && String(delRes.error).includes('1644'),
      label: 'Cancela eliminación de cliente con pedidos',
      failMsg: 'Consultá pedidos WHERE cliente_id = OLD.id y cancelá con SIGNAL si COUNT(*) > 0.',
    };
  },
  successFeedback: '¡Excelente! Impediste borrar clientes con pedidos asociados antes de que ocurra el DELETE.',
  emptyExecHint: 'Creá tr_clientes_before_delete con SELECT COUNT(*) INTO y SIGNAL.',
});

export const validateBdReto2 = createTriggerValidator({
  requiredPatterns: [
    {
      label: 'Archiva OLD en productos_archivados',
      regex: /\binsert\s+into\s+productos_archivados\b/i,
      failMsg: 'Insertá los datos de OLD en productos_archivados antes de eliminar.',
    },
  ],
  verifyState: (session) => ({
    ok: (session.tables.productos_archivados?.length ?? 0) >= 1,
    label: 'Producto archivado automáticamente al eliminarse',
    failMsg: 'Creá productos_archivados, el trigger BEFORE DELETE y eliminá un producto.',
  }),
  successFeedback: '¡Muy bien! Respaldaste la fila en productos_archivados justo antes de borrarla.',
  emptyExecHint: 'Creá productos_archivados, tr_archivar_producto y ejecutá DELETE FROM productos.',
});

export const validateBdReto3 = createTriggerValidator({
  requiredPatterns: [
    {
      label: 'Implementa soft delete con SIGNAL',
      regex: /\bbefore\s+delete\s+on\s+productos\b[\s\S]*\bsignal\s+sqlstate\s+'45000'/i,
      failMsg: 'Creá un trigger BEFORE DELETE ON productos que siempre lance SIGNAL.',
    },
  ],
  verifyState: (session) => {
    const tr = session.triggers.tr_soft_delete;
    if (!tr) {
      return { ok: false, label: 'tr_soft_delete creado', failMsg: 'Llamá al trigger tr_soft_delete.' };
    }
    const delRes = executeSqlQuery('DELETE FROM productos WHERE id = 11;', session);
    return {
      ok: !delRes.ok && String(delRes.error).includes('1644'),
      label: 'Bloquea DELETE físico en productos',
      failMsg: 'Verificá que tr_soft_delete lance SIGNAL SQLSTATE \'45000\' sin condiciones.',
    };
  },
  successFeedback: '¡Perfecto! Forzaste una política de borrado lógico mediante BEFORE DELETE.',
  emptyExecHint: 'Creá tr_soft_delete para prohibir DELETE físico en productos.',
});

// ---------------------------------------------------------------------------
// 15.6 AFTER DELETE
// ---------------------------------------------------------------------------
export const validateAdReto1 = createTriggerValidator({
  requiredPatterns: [
    {
      label: 'Usa AFTER DELETE ON productos',
      regex: /\bafter\s+delete\s+on\s+productos\b/i,
      failMsg: 'Definí tr_productos_after_delete como AFTER DELETE ON productos FOR EACH ROW.',
    },
  ],
  verifyState: (session) => ({
    ok: (session.tables.log_eliminaciones?.length ?? 0) >= 1,
    label: 'Eliminación auditada en log_eliminaciones',
    failMsg: 'Creá log_eliminaciones, tr_productos_after_delete y eliminá un producto.',
  }),
  successFeedback: '¡Excelente! Tu trigger AFTER DELETE registró el rastro completo del registro borrado.',
  emptyExecHint: 'Creá log_eliminaciones, tr_productos_after_delete y borrá un producto.',
});

export const validateAdReto2 = createTriggerValidator({
  requiredPatterns: [
    {
      label: 'Usa CONCAT con OLD para el detalle',
      regex: /\bconcat\s*\([\s\S]*\bold\./i,
      failMsg: 'Construí datos_eliminados concatenando campos de OLD con CONCAT(...).',
    },
  ],
  verifyState: (session) => {
    const logs = session.tables.log_eliminaciones ?? [];
    return {
      ok: logs.length >= 1 && String(logs[0].datos_eliminados ?? '').length > 5,
      label: 'datos_eliminados contiene los valores borrados',
      failMsg: 'Guardá CONCAT(\'nombre=\', OLD.nombre, \', precio=\', OLD.precio) en datos_eliminados.',
    };
  },
  successFeedback: '¡Muy bien! El log guarda un resumen legible de la fila eliminada.',
  emptyExecHint: 'Registrá OLD.nombre y OLD.precio con CONCAT en log_eliminaciones.',
});

export const validateAdReto3 = createTriggerValidator({
  requiredPatterns: [
    {
      label: 'Trigger AFTER DELETE actualiza resumen',
      regex: /\bafter\s+delete\s+on\s+pedidos\b[\s\S]*\bupdate\s+resumen_clientes\b/i,
      failMsg: 'Usá UPDATE resumen_clientes SET ... dentro de AFTER DELETE ON pedidos.',
    },
  ],
  verifyState: (session) => {
    const row = (session.tables.resumen_clientes ?? []).find((r) => Number(r.cliente_id) === 1);
    return {
      ok: Boolean(row),
      label: 'Resumen actualizado automáticamente',
      failMsg: 'Creá resumen_clientes, cargá la fila del cliente 1 y borrá un pedido suyo para recalcular.',
    };
  },
  successFeedback: '¡Perfecto! Mantuviste una tabla derivada sincronizada con AFTER DELETE.',
  emptyExecHint: 'Creá resumen_clientes y un trigger AFTER DELETE ON pedidos que descuente el pedido.',
});

// ---------------------------------------------------------------------------
// 15.7 SHOW TRIGGERS
// ---------------------------------------------------------------------------
export const validateShowTrReto1 = createTriggerValidator({
  requiredPatterns: [
    {
      label: 'Usa SHOW TRIGGERS WHERE `Table`',
      regex: /\bshow\s+triggers\s+where\b/i,
      failMsg: "Filtrá los triggers con SHOW TRIGGERS WHERE `Table` = 'productos';.",
    },
  ],
  verifyState: (_s, res) => ({
    ok: res.ok && res.kind === 'rows' && res.rows.length >= 1,
    label: 'Muestra triggers de la tabla productos',
    failMsg: 'Creá un trigger sobre productos y ejecutá SHOW TRIGGERS WHERE `Table` = \'productos\';.',
  }),
  successFeedback: '¡Excelente! Filtraste los triggers asociados a una tabla específica.',
  emptyExecHint: 'Creá un trigger sobre productos y usá SHOW TRIGGERS WHERE `Table` = \'productos\';.',
});

export const validateShowTrReto2 = createTriggerValidator({
  requiredPatterns: [
    {
      label: 'Usa SHOW CREATE TRIGGER',
      regex: /\bshow\s+create\s+trigger\b/i,
      failMsg: 'Inspeccioná la definición con SHOW CREATE TRIGGER nombre_trigger;.',
    },
  ],
  verifyState: (_s, res) => ({
    ok:
      res.ok &&
      res.kind === 'rows' &&
      res.columns.includes('SQL Original Statement') &&
      res.rows.length === 1,
    label: 'Devuelve SQL Original Statement del trigger',
    failMsg: 'Ejecutá SHOW CREATE TRIGGER tr_productos_before_insert;.',
  }),
  successFeedback: '¡Muy bien! Revisaste el código original almacenado del trigger.',
  emptyExecHint: 'Creá un trigger y ejecutá SHOW CREATE TRIGGER sobre él.',
});

export const validateShowTrReto3 = createTriggerValidator({
  requiredPatterns: [
    {
      label: 'Consulta information_schema.TRIGGERS',
      regex: /\binformation_schema\.triggers\b/i,
      failMsg: 'Consultá information_schema.TRIGGERS filtrando TRIGGER_SCHEMA = \'tienda_mysql\'.',
    },
  ],
  verifyState: (_s, res) => ({
    ok: res.ok && res.kind === 'rows' && res.rows.length >= 1,
    label: 'Lista triggers desde information_schema.TRIGGERS',
    failMsg: 'Creá al menos un trigger y agrupalos o listalos desde information_schema.TRIGGERS.',
  }),
  successFeedback: '¡Perfecto! Ya sabés auditar triggers usando el diccionario information_schema.TRIGGERS.',
  emptyExecHint: 'Consultá EVENT_OBJECT_TABLE y COUNT(*) desde information_schema.TRIGGERS.',
});

// ---------------------------------------------------------------------------
// 15.8 DROP TRIGGER
// ---------------------------------------------------------------------------
export const validateDropTrReto1 = createTriggerValidator({
  requiredPatterns: [
    {
      label: 'Usa DROP TRIGGER IF EXISTS',
      regex: /\bdrop\s+trigger\s+if\s+exists\s+tr_test\b/i,
      failMsg: 'Eliminá el trigger usando DROP TRIGGER IF EXISTS tr_test;.',
    },
  ],
  verifyState: (session) => ({
    ok: !session.triggers.tr_test,
    label: 'tr_test eliminado correctamente',
    failMsg: 'Asegurate de eliminar tr_test al final del script.',
  }),
  successFeedback: '¡Excelente! Eliminaste tr_test de forma segura con IF EXISTS.',
  emptyExecHint: 'Creá tr_test y eliminalo con DROP TRIGGER IF EXISTS tr_test;.',
});

export const validateDropTrReto2 = createTriggerValidator({
  requiredPatterns: [
    {
      label: 'Ejecuta DROP TRIGGER IF EXISTS + SHOW WARNINGS',
      regex: /\bdrop\s+trigger\s+if\s+exists\b[\s\S]*\bshow\s+warnings\b/i,
      failMsg: 'Ejecutá DROP TRIGGER IF EXISTS tr_inexistente; seguido de SHOW WARNINGS;.',
    },
  ],
  verifyState: (_s, res) => ({
    ok:
      res.ok &&
      res.kind === 'rows' &&
      res.rows.some((r) => String(r.Code) === '1360'),
    label: 'Muestra Note 1360 en SHOW WARNINGS',
    failMsg: 'Probá DROP TRIGGER IF EXISTS tr_inexistente; y luego SHOW WARNINGS;.',
  }),
  successFeedback: '¡Muy bien! Confirmaste que MySQL devuelve Note 1360 cuando el trigger no existe.',
  emptyExecHint: 'Escribí DROP TRIGGER IF EXISTS tr_inexistente; y SHOW WARNINGS;.',
});

export const validateDropTrReto3 = createTriggerValidator({
  requiredPatterns: [
    {
      label: 'Usa patrón DROP + CREATE',
      regex: /\bdrop\s+trigger\s+if\s+exists\s+tr_productos_before_insert\b[\s\S]*\bcreate\s+trigger\s+tr_productos_before_insert\b/i,
      failMsg: 'Primero eliminá con DROP TRIGGER IF EXISTS tr_productos_before_insert; y luego recrealo.',
    },
  ],
  verifyState: (session) => {
    const tr = session.triggers.tr_productos_before_insert;
    if (!tr) {
      return { ok: false, label: 'Trigger recreado', failMsg: 'No se encontró tr_productos_before_insert.' };
    }
    const badPrice = executeSqlQuery(
      "INSERT INTO productos (nombre, precio, stock, categoria_id) VALUES ('Bad', -5, 10, 1);",
      session
    );
    return {
      ok: !badPrice.ok && String(badPrice.error).includes('1644'),
      label: 'Nueva versión valida precio positivo',
      failMsg: 'En la versión recreada agregá IF NEW.precio <= 0 THEN SIGNAL SQLSTATE \'45000\' ...',
    };
  },
  successFeedback: '¡Perfecto! Actualizaste el trigger con DROP + CREATE, ya que MySQL no tiene ALTER TRIGGER.',
  emptyExecHint: 'Eliminá y recreá tr_productos_before_insert validando precio > 0.',
});
