import type { SqlWorkbenchLessonConfig } from '../../components/lessons/SqlWorkbenchLesson';
import {
  validateAdReto1,
  validateAdReto2,
  validateAdReto3,
  validateAiReto1,
  validateAiReto2,
  validateAiReto3,
  validateAuReto1,
  validateAuReto2,
  validateAuReto3,
  validateBdReto1,
  validateBdReto2,
  validateBdReto3,
  validateBiReto1,
  validateBiReto2,
  validateBiReto3,
  validateBuReto1,
  validateBuReto2,
  validateBuReto3,
  validateDropTrReto1,
  validateDropTrReto2,
  validateDropTrReto3,
  validateShowTrReto1,
  validateShowTrReto2,
  validateShowTrReto3,
  validateTrIntroReto1,
  validateTrIntroReto2,
  validateTrIntroReto3,
} from './triggersValidators';

export type TriggersLessonKey =
  | 'intro'
  | 'before-insert'
  | 'after-insert'
  | 'before-update'
  | 'after-update'
  | 'before-delete'
  | 'after-delete'
  | 'show-triggers'
  | 'drop-trigger';

export interface TriggersLessonMeta {
  key: TriggersLessonKey;
  path: string;
  aliasPath: string;
  code: string;
  title: string;
  subtitle: string;
  headerBadge: string;
  config: SqlWorkbenchLessonConfig;
}

export const TRIGGERS_LESSONS: TriggersLessonMeta[] = [
  {
    key: 'intro',
    path: '/campus/leccion-15-0',
    aliasPath: '/leccion-15-0',
    code: '15.0',
    title: 'Lección 15.0 · Introducción a triggers',
    subtitle: 'Qué son, BEFORE/AFTER, OLD/NEW y primer trigger de auditoría',
    headerBadge: 'Triggers · Lección 15.0',
    config: {
      lessonHeaderLabel: 'Lección 15.0 · Introducción a los triggers',
      moduleSubtitle: 'Triggers',
      completedTitle: 'Lección 15.0 completada',
      allowDml: true,
      defaultQuery: '-- Creá una tabla de auditoría y tu primer trigger\n',
      stepShortLabels: [
        'Qué son y los 6 tipos',
        'OLD y NEW',
        'Primer ejemplo y restricciones',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_15_0_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_15_0_completed',
      nextLesson: {
        label: 'Ir a Lección 15.1 · BEFORE INSERT',
        to: '/campus/leccion-15-1',
      },
      sections: [
        {
          id: 'tr-intro-que-es',
          number: '01',
          title: '¿Qué es un trigger y cuándo se dispara?',
          summary:
            'Un trigger es un bloque SQL asociado a una tabla que MySQL ejecuta automáticamente ante un INSERT, UPDATE o DELETE.',
          paragraphs: [
            'No se llama con CALL ni dentro de SELECT: vive unido a una tabla y reacciona solo cada vez que una fila se inserta, modifica o elimina. Por eso es ideal para auditoría, validación de reglas de negocio, normalización y sincronización.',
            '• Momento: BEFORE (antes de guardar; permite modificar NEW o cancelar con SIGNAL) vs AFTER (después de guardar; ideal para auditoría).',
            '• Eventos: INSERT, UPDATE y DELETE → 6 combinaciones posibles.',
            '• FOR EACH ROW: se ejecuta una vez por cada fila afectada.',
          ],
          examples: [],
        },
        {
          id: 'tr-intro-old-new',
          number: '02',
          title: 'Los pseudoregistros OLD y NEW',
          summary:
            'Dentro del trigger accedés a los valores antes y después del cambio mediante OLD.columna y NEW.columna.',
          paragraphs: [
            '• INSERT: solo NEW está disponible (no hay fila anterior).',
            '• UPDATE: OLD tiene los valores anteriores (solo lectura) y NEW los nuevos (modificables solo en BEFORE).',
            '• DELETE: solo OLD está disponible (no hay fila nueva).',
          ],
          examples: [],
        },
        {
          id: 'tr-intro-ejemplo',
          number: '03',
          title: 'Primer ejemplo: auditoría de precios',
          summary:
            'Creamos auditoria_productos y un trigger AFTER UPDATE que registra cada cambio de precio automáticamente.',
          paragraphs: [
            'Los triggers no pueden devolver result sets con SELECT, ni usar transacciones explícitas, ni activarse por CASCADE de claves foráneas.',
          ],
          examples: [
            {
              label: 'Auditar cambios de precio en productos',
              sql: "CREATE TABLE auditoria_productos (\n    id INT AUTO_INCREMENT PRIMARY KEY,\n    producto_id INT,\n    accion VARCHAR(10),\n    campo VARCHAR(50),\n    valor_anterior VARCHAR(200),\n    valor_nuevo VARCHAR(200),\n    usuario VARCHAR(100),\n    fecha DATETIME DEFAULT NOW()\n);\n\nDELIMITER //\nCREATE TRIGGER tr_productos_update\nAFTER UPDATE ON productos\nFOR EACH ROW\nBEGIN\n    IF OLD.precio != NEW.precio THEN\n        INSERT INTO auditoria_productos (producto_id, accion, campo, valor_anterior, valor_nuevo, usuario)\n        VALUES (NEW.id, 'UPDATE', 'precio', OLD.precio, NEW.precio, USER());\n    END IF;\nEND //\nDELIMITER ;\n\nUPDATE productos SET precio = 1349.99 WHERE id = 1;\nSELECT * FROM auditoria_productos;",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'tr-intro-reto-1',
          number: 1,
          title: 'Reto 1: Tu primer trigger de auditoría',
          description:
            'Creá auditoria_productos, el trigger tr_productos_update (AFTER UPDATE ON productos) y actualizá el precio del producto 1 para dispararlo.',
          starterSql: '-- Creá tabla + trigger + UPDATE productos\n',
          conceptualHint:
            'Dentro del trigger insertá en auditoria_productos cuando OLD.precio != NEW.precio.',
          structureSkeleton:
            "CREATE TABLE auditoria_productos (\n    id INT AUTO_INCREMENT PRIMARY KEY,\n    producto_id INT,\n    valor_anterior VARCHAR(50),\n    valor_nuevo VARCHAR(50)\n);\n\nDELIMITER //\nCREATE TRIGGER tr_productos_update\nAFTER UPDATE ON productos\nFOR EACH ROW\nBEGIN\n    IF OLD.precio != NEW.precio THEN\n        INSERT INTO auditoria_productos (producto_id, valor_anterior, valor_nuevo)\n        VALUES (NEW.id, OLD.precio, NEW.precio);\n    END IF;\nEND //\nDELIMITER ;\n\nUPDATE productos SET precio = 1349.99 WHERE id = 1;\nSELECT * FROM auditoria_productos;",
          solutionSql:
            "CREATE TABLE auditoria_productos (\n    id INT AUTO_INCREMENT PRIMARY KEY,\n    producto_id INT,\n    valor_anterior VARCHAR(50),\n    valor_nuevo VARCHAR(50)\n);\n\nDELIMITER //\nCREATE TRIGGER tr_productos_update\nAFTER UPDATE ON productos\nFOR EACH ROW\nBEGIN\n    IF OLD.precio != NEW.precio THEN\n        INSERT INTO auditoria_productos (producto_id, valor_anterior, valor_nuevo)\n        VALUES (NEW.id, OLD.precio, NEW.precio);\n    END IF;\nEND //\nDELIMITER ;\n\nUPDATE productos SET precio = 1349.99 WHERE id = 1;\nSELECT * FROM auditoria_productos;",
          validate: validateTrIntroReto1,
        },
        {
          id: 'tr-intro-reto-2',
          number: 2,
          title: 'Reto 2: Comparar OLD y NEW',
          description:
            'Creá un trigger AFTER UPDATE ON productos que compare OLD.precio != NEW.precio antes de registrar.',
          starterSql: '-- Definí tr_cmp_precio con OLD y NEW\n',
          conceptualHint: 'IF OLD.precio != NEW.precio THEN ... END IF;',
          structureSkeleton:
            'CREATE TABLE log_precios (id INT AUTO_INCREMENT PRIMARY KEY, antes DECIMAL(10,2), despues DECIMAL(10,2));\n\nDELIMITER //\nCREATE TRIGGER tr_cmp_precio\nAFTER UPDATE ON productos\nFOR EACH ROW\nBEGIN\n    IF OLD.precio != NEW.precio THEN\n        INSERT INTO log_precios (antes, despues) VALUES (OLD.precio, NEW.precio);\n    END IF;\nEND //\nDELIMITER ;',
          solutionSql:
            'CREATE TABLE log_precios (id INT AUTO_INCREMENT PRIMARY KEY, antes DECIMAL(10,2), despues DECIMAL(10,2));\n\nDELIMITER //\nCREATE TRIGGER tr_cmp_precio\nAFTER UPDATE ON productos\nFOR EACH ROW\nBEGIN\n    IF OLD.precio != NEW.precio THEN\n        INSERT INTO log_precios (antes, despues) VALUES (OLD.precio, NEW.precio);\n    END IF;\nEND //\nDELIMITER ;',
          validate: validateTrIntroReto2,
        },
        {
          id: 'tr-intro-reto-3',
          number: 3,
          title: 'Reto 3: Verificar con SHOW TRIGGERS',
          description:
            'Creá cualquier trigger sobre productos y ejecutá SHOW TRIGGERS; para verificar que quedó activo.',
          starterSql: '-- Creá un trigger y listalo\n',
          conceptualHint: 'Al final del script ejecutá SHOW TRIGGERS;.',
          structureSkeleton:
            'DELIMITER //\nCREATE TRIGGER tr_demo\nBEFORE INSERT ON productos\nFOR EACH ROW\nBEGIN\n    SET NEW.nombre = TRIM(NEW.nombre);\nEND //\nDELIMITER ;\n\nSHOW TRIGGERS;',
          solutionSql:
            'DELIMITER //\nCREATE TRIGGER tr_demo\nBEFORE INSERT ON productos\nFOR EACH ROW\nBEGIN\n    SET NEW.nombre = TRIM(NEW.nombre);\nEND //\nDELIMITER ;\n\nSHOW TRIGGERS;',
          validate: validateTrIntroReto3,
        },
      ],
    },
  },
  {
    key: 'before-insert',
    path: '/campus/leccion-15-1',
    aliasPath: '/leccion-15-1',
    code: '15.1',
    title: 'Lección 15.1 · BEFORE INSERT',
    subtitle: 'Modificar NEW, validar con SIGNAL y calcular valores por defecto',
    headerBadge: 'Triggers · Lección 15.1',
    config: {
      lessonHeaderLabel: 'Lección 15.1 · Trigger BEFORE INSERT',
      moduleSubtitle: 'Triggers',
      completedTitle: 'Lección 15.1 completada',
      allowDml: true,
      defaultQuery: '-- Practicá BEFORE INSERT sobre productos, pedidos y codigos_descuento\n',
      stepShortLabels: [
        'Transformar NEW',
        'Validar con SIGNAL',
        'Defaults calculados',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_15_1_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_15_1_completed',
      nextLesson: {
        label: 'Ir a Lección 15.2 · AFTER INSERT',
        to: '/campus/leccion-15-2',
      },
      sections: [
        {
          id: 'bi-transformar',
          number: '01',
          title: 'Modificar valores antes de insertar',
          summary:
            'Un trigger BEFORE INSERT se ejecuta antes de persistir la fila: podés limpiar espacios, poner stock = 0 si llega NULL o redondear precios.',
          paragraphs: [
            'Todo ajuste realizado sobre NEW.columna se guarda directamente en la nueva fila sin necesidad de un UPDATE posterior.',
          ],
          examples: [
            {
              label: 'Normalizar nombre, stock y precio',
              sql: "DELIMITER //\nCREATE TRIGGER tr_productos_before_insert\nBEFORE INSERT ON productos\nFOR EACH ROW\nBEGIN\n    SET NEW.nombre = TRIM(NEW.nombre);\n    IF NEW.stock IS NULL THEN\n        SET NEW.stock = 0;\n    END IF;\n    SET NEW.precio = ROUND(NEW.precio, 2);\nEND //\nDELIMITER ;\n\nINSERT INTO productos (nombre, precio, stock, categoria_id)\nVALUES ('  Producto Test  ', 99.999, NULL, 1);\n\nSELECT nombre, precio, stock FROM productos WHERE nombre = 'Producto Test';",
            },
          ],
        },
        {
          id: 'bi-signal',
          number: '02',
          title: 'Validar datos con SIGNAL SQLSTATE',
          summary:
            "Para cancelar una inserción inválida se lanza SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = '...';.",
          paragraphs: [
            'El código SQLSTATE 45000 representa una excepción definida por el usuario que aborta por completo la sentencia INSERT.',
          ],
          examples: [
            {
              label: 'Validar pedidos antes de insertar',
              sql: "DELIMITER //\nCREATE TRIGGER tr_pedidos_before_insert\nBEFORE INSERT ON pedidos\nFOR EACH ROW\nBEGIN\n    IF NEW.total < 0 THEN\n        SIGNAL SQLSTATE '45000'\n        SET MESSAGE_TEXT = 'El total del pedido no puede ser negativo';\n    END IF;\n    IF NEW.estado NOT IN ('pendiente', 'procesando', 'enviado', 'entregado', 'cancelado') THEN\n        SIGNAL SQLSTATE '45000'\n        SET MESSAGE_TEXT = 'Estado de pedido no válido';\n    END IF;\nEND //\nDELIMITER ;\n\nSHOW TRIGGERS WHERE `Table` = 'pedidos';",
            },
          ],
        },
        {
          id: 'bi-defaults',
          number: '03',
          title: 'Valores por defecto calculados',
          summary:
            'Podés generar códigos únicos, fecha de creación y expiración automáticamente cuando la app solo envía el porcentaje.',
          paragraphs: [
            'Esto garantiza consistencia sin depender de que cada aplicación cliente genere los valores calculados.',
          ],
          examples: [
            {
              label: 'Autogenerar código de descuento',
              sql: "CREATE TABLE codigos_descuento (\n    id INT AUTO_INCREMENT PRIMARY KEY,\n    codigo VARCHAR(20),\n    porcentaje DECIMAL(5,2),\n    fecha_creacion DATETIME,\n    fecha_expiracion DATETIME\n);\n\nDELIMITER //\nCREATE TRIGGER tr_codigos_before_insert\nBEFORE INSERT ON codigos_descuento\nFOR EACH ROW\nBEGIN\n    IF NEW.codigo IS NULL OR NEW.codigo = '' THEN\n        SET NEW.codigo = CONCAT('DESC', UPPER(LEFT(MD5(RAND()), 8)));\n    END IF;\n    SET NEW.fecha_creacion = NOW();\n    IF NEW.fecha_expiracion IS NULL THEN\n        SET NEW.fecha_expiracion = DATE_ADD(NOW(), INTERVAL 30 DAY);\n    END IF;\n    IF NEW.porcentaje <= 0 OR NEW.porcentaje > 100 THEN\n        SIGNAL SQLSTATE '45000'\n        SET MESSAGE_TEXT = 'El porcentaje debe estar entre 0 y 100';\n    END IF;\nEND //\nDELIMITER ;\n\nINSERT INTO codigos_descuento (porcentaje) VALUES (15);\nSELECT codigo, porcentaje, fecha_creacion, fecha_expiracion FROM codigos_descuento;",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'bi-reto-1',
          number: 1,
          title: 'Reto 1: Limpiar NEW.nombre y redondear precio',
          description:
            "Creá tr_productos_before_insert (TRIM, stock 0 si NULL, ROUND precio a 2 decimales) e insertá '  Producto Test  ' con precio 99.999.",
          starterSql: '-- Creá el trigger e insertá el producto\n',
          conceptualHint: 'SET NEW.nombre = TRIM(NEW.nombre);',
          structureSkeleton:
            "DELIMITER //\nCREATE TRIGGER tr_productos_before_insert\nBEFORE INSERT ON productos\nFOR EACH ROW\nBEGIN\n    SET NEW.nombre = TRIM(NEW.nombre);\n    IF NEW.stock IS NULL THEN\n        SET NEW.stock = 0;\n    END IF;\n    SET NEW.precio = ROUND(NEW.precio, 2);\nEND //\nDELIMITER ;\n\nINSERT INTO productos (nombre, precio, stock, categoria_id)\nVALUES ('  Producto Test  ', 99.999, NULL, 1);\nSELECT nombre, precio, stock FROM productos WHERE nombre = 'Producto Test';",
          solutionSql:
            "DELIMITER //\nCREATE TRIGGER tr_productos_before_insert\nBEFORE INSERT ON productos\nFOR EACH ROW\nBEGIN\n    SET NEW.nombre = TRIM(NEW.nombre);\n    IF NEW.stock IS NULL THEN\n        SET NEW.stock = 0;\n    END IF;\n    SET NEW.precio = ROUND(NEW.precio, 2);\nEND //\nDELIMITER ;\n\nINSERT INTO productos (nombre, precio, stock, categoria_id)\nVALUES ('  Producto Test  ', 99.999, NULL, 1);\nSELECT nombre, precio, stock FROM productos WHERE nombre = 'Producto Test';",
          validate: validateBiReto1,
        },
        {
          id: 'bi-reto-2',
          number: 2,
          title: 'Reto 2: Validar total >= 0 en pedidos',
          description:
            "Creá tr_pedidos_before_insert que lance SIGNAL SQLSTATE '45000' si NEW.total < 0.",
          starterSql: '-- Usá SIGNAL dentro de BEFORE INSERT ON pedidos\n',
          conceptualHint:
            "IF NEW.total < 0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El total del pedido no puede ser negativo'; END IF;",
          structureSkeleton:
            "DELIMITER //\nCREATE TRIGGER tr_pedidos_before_insert\nBEFORE INSERT ON pedidos\nFOR EACH ROW\nBEGIN\n    IF NEW.total < 0 THEN\n        SIGNAL SQLSTATE '45000'\n        SET MESSAGE_TEXT = 'El total del pedido no puede ser negativo';\n    END IF;\nEND //\nDELIMITER ;",
          solutionSql:
            "DELIMITER //\nCREATE TRIGGER tr_pedidos_before_insert\nBEFORE INSERT ON pedidos\nFOR EACH ROW\nBEGIN\n    IF NEW.total < 0 THEN\n        SIGNAL SQLSTATE '45000'\n        SET MESSAGE_TEXT = 'El total del pedido no puede ser negativo';\n    END IF;\nEND //\nDELIMITER ;",
          validate: validateBiReto2,
        },
        {
          id: 'bi-reto-3',
          number: 3,
          title: 'Reto 3: Autogenerar código de descuento',
          description:
            'Creá codigos_descuento, tr_codigos_before_insert que genere codigo DESC... y fecha_creacion = NOW(), e insertá porcentaje = 15.',
          starterSql: '-- Creá tabla + trigger + INSERT\n',
          conceptualHint:
            "SET NEW.codigo = CONCAT('DESC', UPPER(LEFT(MD5(RAND()), 8)));",
          structureSkeleton:
            "CREATE TABLE codigos_descuento (\n    id INT AUTO_INCREMENT PRIMARY KEY,\n    codigo VARCHAR(20),\n    porcentaje DECIMAL(5,2),\n    fecha_creacion DATETIME\n);\n\nDELIMITER //\nCREATE TRIGGER tr_codigos_before_insert\nBEFORE INSERT ON codigos_descuento\nFOR EACH ROW\nBEGIN\n    IF NEW.codigo IS NULL OR NEW.codigo = '' THEN\n        SET NEW.codigo = CONCAT('DESC', UPPER(LEFT(MD5(RAND()), 8)));\n    END IF;\n    SET NEW.fecha_creacion = NOW();\nEND //\nDELIMITER ;\n\nINSERT INTO codigos_descuento (porcentaje) VALUES (15);\nSELECT * FROM codigos_descuento;",
          solutionSql:
            "CREATE TABLE codigos_descuento (\n    id INT AUTO_INCREMENT PRIMARY KEY,\n    codigo VARCHAR(20),\n    porcentaje DECIMAL(5,2),\n    fecha_creacion DATETIME\n);\n\nDELIMITER //\nCREATE TRIGGER tr_codigos_before_insert\nBEFORE INSERT ON codigos_descuento\nFOR EACH ROW\nBEGIN\n    IF NEW.codigo IS NULL OR NEW.codigo = '' THEN\n        SET NEW.codigo = CONCAT('DESC', UPPER(LEFT(MD5(RAND()), 8)));\n    END IF;\n    SET NEW.fecha_creacion = NOW();\nEND //\nDELIMITER ;\n\nINSERT INTO codigos_descuento (porcentaje) VALUES (15);\nSELECT * FROM codigos_descuento;",
          validate: validateBiReto3,
        },
      ],
    },
  },
  {
    key: 'after-insert',
    path: '/campus/leccion-15-2',
    aliasPath: '/leccion-15-2',
    code: '15.2',
    title: 'Lección 15.2 · AFTER INSERT',
    subtitle: 'Auditoría de altas, NEW.id AUTO_INCREMENT y comparación con BEFORE',
    headerBadge: 'Triggers · Lección 15.2',
    config: {
      lessonHeaderLabel: 'Lección 15.2 · Trigger AFTER INSERT',
      moduleSubtitle: 'Triggers',
      completedTitle: 'Lección 15.2 completada',
      allowDml: true,
      defaultQuery: '-- Auditá nuevas inserciones con AFTER INSERT\n',
      stepShortLabels: [
        'Auditoría de productos',
        'Registro de pedidos',
        'AFTER vs BEFORE INSERT',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_15_2_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_15_2_completed',
      nextLesson: {
        label: 'Ir a Lección 15.3 · BEFORE UPDATE',
        to: '/campus/leccion-15-3',
      },
      sections: [
        {
          id: 'ai-audit',
          number: '01',
          title: 'Auditoría de inserciones con NEW.id real',
          summary:
            'AFTER INSERT corre cuando la fila ya fue confirmada y ya cuenta con su valor AUTO_INCREMENT en NEW.id. No puede modificar NEW ni cancelar el INSERT.',
          paragraphs: [
            'Por eso es el lugar indicado para registrar un log de actividad o insertar filas relacionadas usando el nuevo id.',
          ],
          examples: [
            {
              label: 'Log de nuevos productos',
              sql: "CREATE TABLE log_actividad (\n    id INT AUTO_INCREMENT PRIMARY KEY,\n    tabla_afectada VARCHAR(50),\n    accion VARCHAR(10),\n    registro_id INT,\n    detalle VARCHAR(500),\n    usuario VARCHAR(100),\n    fecha DATETIME DEFAULT NOW()\n);\n\nDELIMITER //\nCREATE TRIGGER tr_productos_after_insert\nAFTER INSERT ON productos\nFOR EACH ROW\nBEGIN\n    INSERT INTO log_actividad (tabla_afectada, accion, registro_id, detalle, usuario)\n    VALUES ('productos', 'INSERT', NEW.id, CONCAT('Nuevo producto: ', NEW.nombre, ' - Precio: ', NEW.precio), USER());\nEND //\nDELIMITER ;\n\nINSERT INTO productos (nombre, precio, stock, categoria_id)\nVALUES ('Monitor UltraWide', 549.99, 15, 1);\n\nSELECT * FROM log_actividad;",
            },
          ],
        },
        {
          id: 'ai-pedidos',
          number: '02',
          title: 'Registro automático de nuevos pedidos',
          summary:
            'El mismo log_actividad puede recibir eventos de varias tablas creando un trigger AFTER INSERT por cada una.',
          paragraphs: [
            'Guardando tabla_afectada, accion y registro_id centralizás toda la auditoría del sistema en una sola tabla.',
          ],
          examples: [
            {
              label: 'Auditar altas en pedidos',
              sql: "CREATE TABLE log_actividad (\n    id INT AUTO_INCREMENT PRIMARY KEY,\n    tabla_afectada VARCHAR(50),\n    accion VARCHAR(10),\n    registro_id INT,\n    detalle VARCHAR(500),\n    usuario VARCHAR(100)\n);\n\nDELIMITER //\nCREATE TRIGGER tr_pedidos_after_insert\nAFTER INSERT ON pedidos\nFOR EACH ROW\nBEGIN\n    INSERT INTO log_actividad (tabla_afectada, accion, registro_id, detalle, usuario)\n    VALUES ('pedidos', 'INSERT', NEW.id, CONCAT('Cliente: ', NEW.cliente_id, ' - Total: ', NEW.total, ' - Estado: ', NEW.estado), USER());\nEND //\nDELIMITER ;\n\nINSERT INTO pedidos (cliente_id, empleado_id, total, estado)\nVALUES (1, 1, 299.99, 'pendiente');\n\nSELECT * FROM log_actividad;",
            },
          ],
        },
        {
          id: 'ai-vs-bi',
          number: '03',
          title: 'AFTER INSERT vs BEFORE INSERT',
          summary:
            'Elegí BEFORE para validar/transformar datos antes de guardar; elegí AFTER para registrar auditoría o sincronizar otra tabla con el id definitivo.',
          paragraphs: [
            '• Modificar NEW: sí en BEFORE, no en AFTER.',
            '• Cancelar con SIGNAL: sí en BEFORE, no en AFTER.',
            '• AUTO_INCREMENT disponible en NEW.id: definitivo en AFTER.',
          ],
          examples: [],
        },
      ],
      challenges: [
        {
          id: 'ai-reto-1',
          number: 1,
          title: 'Reto 1: Auditar nuevo producto',
          description:
            'Creá log_actividad, tr_productos_after_insert e insertá un nuevo producto en productos.',
          starterSql: '-- Creá tabla + trigger + INSERT\n',
          conceptualHint: 'AFTER INSERT ON productos inserta en log_actividad.',
          structureSkeleton:
            "CREATE TABLE log_actividad (id INT AUTO_INCREMENT PRIMARY KEY, tabla_afectada VARCHAR(50), accion VARCHAR(10), registro_id INT, detalle VARCHAR(200));\n\nDELIMITER //\nCREATE TRIGGER tr_productos_after_insert\nAFTER INSERT ON productos\nFOR EACH ROW\nBEGIN\n    INSERT INTO log_actividad (tabla_afectada, accion, registro_id, detalle)\n    VALUES ('productos', 'INSERT', NEW.id, CONCAT('Nuevo: ', NEW.nombre));\nEND //\nDELIMITER ;\n\nINSERT INTO productos (nombre, precio, stock, categoria_id) VALUES ('Teclado Pro', 89.99, 20, 1);\nSELECT * FROM log_actividad;",
          solutionSql:
            "CREATE TABLE log_actividad (id INT AUTO_INCREMENT PRIMARY KEY, tabla_afectada VARCHAR(50), accion VARCHAR(10), registro_id INT, detalle VARCHAR(200));\n\nDELIMITER //\nCREATE TRIGGER tr_productos_after_insert\nAFTER INSERT ON productos\nFOR EACH ROW\nBEGIN\n    INSERT INTO log_actividad (tabla_afectada, accion, registro_id, detalle)\n    VALUES ('productos', 'INSERT', NEW.id, CONCAT('Nuevo: ', NEW.nombre));\nEND //\nDELIMITER ;\n\nINSERT INTO productos (nombre, precio, stock, categoria_id) VALUES ('Teclado Pro', 89.99, 20, 1);\nSELECT * FROM log_actividad;",
          validate: validateAiReto1,
        },
        {
          id: 'ai-reto-2',
          number: 2,
          title: 'Reto 2: Guardar NEW.id en log_actividad',
          description:
            'Usá NEW.id como registro_id en log_actividad al insertar un producto.',
          starterSql: '-- Asegurate de insertar NEW.id\n',
          conceptualHint: 'VALUES (..., NEW.id, ...)',
          structureSkeleton:
            "CREATE TABLE log_actividad (id INT AUTO_INCREMENT PRIMARY KEY, registro_id INT, detalle VARCHAR(200));\n\nDELIMITER //\nCREATE TRIGGER tr_prod_id_log\nAFTER INSERT ON productos\nFOR EACH ROW\nBEGIN\n    INSERT INTO log_actividad (registro_id, detalle) VALUES (NEW.id, NEW.nombre);\nEND //\nDELIMITER ;\n\nINSERT INTO productos (nombre, precio, stock, categoria_id) VALUES ('Mouse Pro', 49.99, 30, 1);\nSELECT * FROM log_actividad;",
          solutionSql:
            "CREATE TABLE log_actividad (id INT AUTO_INCREMENT PRIMARY KEY, registro_id INT, detalle VARCHAR(200));\n\nDELIMITER //\nCREATE TRIGGER tr_prod_id_log\nAFTER INSERT ON productos\nFOR EACH ROW\nBEGIN\n    INSERT INTO log_actividad (registro_id, detalle) VALUES (NEW.id, NEW.nombre);\nEND //\nDELIMITER ;\n\nINSERT INTO productos (nombre, precio, stock, categoria_id) VALUES ('Mouse Pro', 49.99, 30, 1);\nSELECT * FROM log_actividad;",
          validate: validateAiReto2,
        },
        {
          id: 'ai-reto-3',
          number: 3,
          title: 'Reto 3: Log de nuevos pedidos',
          description:
            "Creá tr_pedidos_after_insert guardando 'pedidos' en tabla_afectada, e insertá un pedido.",
          starterSql: '-- Creá log_actividad + trigger sobre pedidos + INSERT\n',
          conceptualHint: "VALUES ('pedidos', 'INSERT', NEW.id, ...)",
          structureSkeleton:
            "CREATE TABLE log_actividad (id INT AUTO_INCREMENT PRIMARY KEY, tabla_afectada VARCHAR(50), registro_id INT, detalle VARCHAR(200));\n\nDELIMITER //\nCREATE TRIGGER tr_pedidos_after_insert\nAFTER INSERT ON pedidos\nFOR EACH ROW\nBEGIN\n    INSERT INTO log_actividad (tabla_afectada, registro_id, detalle)\n    VALUES ('pedidos', NEW.id, CONCAT('Total: ', NEW.total));\nEND //\nDELIMITER ;\n\nINSERT INTO pedidos (cliente_id, empleado_id, total, estado) VALUES (1, 1, 199.00, 'pendiente');\nSELECT * FROM log_actividad;",
          solutionSql:
            "CREATE TABLE log_actividad (id INT AUTO_INCREMENT PRIMARY KEY, tabla_afectada VARCHAR(50), registro_id INT, detalle VARCHAR(200));\n\nDELIMITER //\nCREATE TRIGGER tr_pedidos_after_insert\nAFTER INSERT ON pedidos\nFOR EACH ROW\nBEGIN\n    INSERT INTO log_actividad (tabla_afectada, registro_id, detalle)\n    VALUES ('pedidos', NEW.id, CONCAT('Total: ', NEW.total));\nEND //\nDELIMITER ;\n\nINSERT INTO pedidos (cliente_id, empleado_id, total, estado) VALUES (1, 1, 199.00, 'pendiente');\nSELECT * FROM log_actividad;",
          validate: validateAiReto3,
        },
      ],
    },
  },
  {
    key: 'before-update',
    path: '/campus/leccion-15-3',
    aliasPath: '/leccion-15-3',
    code: '15.3',
    title: 'Lección 15.3 · BEFORE UPDATE',
    subtitle: 'Reglas de precio, campos protegidos, máquina de estados y normalización',
    headerBadge: 'Triggers · Lección 15.3',
    config: {
      lessonHeaderLabel: 'Lección 15.3 · Trigger BEFORE UPDATE',
      moduleSubtitle: 'Triggers',
      completedTitle: 'Lección 15.3 completada',
      allowDml: true,
      defaultQuery: '-- Interceptá cambios con BEFORE UPDATE\n',
      stepShortLabels: [
        'Validar cambios de precio',
        'Proteger campos y estados',
        'Normalización y errores comunes',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_15_3_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_15_3_completed',
      nextLesson: {
        label: 'Ir a Lección 15.4 · AFTER UPDATE',
        to: '/campus/leccion-15-4',
      },
      sections: [
        {
          id: 'bu-precio',
          number: '01',
          title: 'Validar cambios de precio y ajustar stock',
          summary:
            'BEFORE UPDATE te permite comparar OLD vs NEW y elegir entre rechazar un valor inválido con SIGNAL o corregirlo automáticamente sobre NEW.',
          paragraphs: [
            'Por ejemplo: rechazar precios negativos o rebajas mayores al 50%, pero corregir silenciosamente un stock negativo a 0.',
          ],
          examples: [
            {
              label: 'Impedir precios negativos o rebajas > 50%',
              sql: "DELIMITER //\nCREATE TRIGGER tr_productos_before_update\nBEFORE UPDATE ON productos\nFOR EACH ROW\nBEGIN\n    IF NEW.precio < 0 THEN\n        SIGNAL SQLSTATE '45000'\n        SET MESSAGE_TEXT = 'El precio no puede ser negativo';\n    END IF;\n    IF NEW.precio < OLD.precio * 0.5 THEN\n        SIGNAL SQLSTATE '45000'\n        SET MESSAGE_TEXT = 'No se puede reducir el precio más del 50%';\n    END IF;\n    IF NEW.stock < 0 THEN\n        SET NEW.stock = 0;\n    END IF;\nEND //\nDELIMITER ;\n\nUPDATE productos SET stock = -5 WHERE id = 2;\nSELECT id, nombre, precio, stock FROM productos WHERE id = 2;",
            },
          ],
        },
        {
          id: 'bu-estados',
          number: '02',
          title: 'Prevenir cambios en campos protegidos',
          summary:
            'Podés impedir que cambie cliente_id en un pedido existente o evitar que un pedido cancelado/entregado retroceda de estado.',
          paragraphs: [
            'Así implementás una máquina de estados garantizada directamente desde el motor de base de datos.',
          ],
          examples: [
            {
              label: 'Máquina de estados en pedidos',
              sql: "DELIMITER //\nCREATE TRIGGER tr_pedidos_before_update\nBEFORE UPDATE ON pedidos\nFOR EACH ROW\nBEGIN\n    IF OLD.cliente_id != NEW.cliente_id THEN\n        SIGNAL SQLSTATE '45000'\n        SET MESSAGE_TEXT = 'No se puede cambiar el cliente de un pedido existente';\n    END IF;\n    IF OLD.estado = 'cancelado' AND NEW.estado != 'cancelado' THEN\n        SIGNAL SQLSTATE '45000'\n        SET MESSAGE_TEXT = 'No se puede reactivar un pedido cancelado';\n    END IF;\n    IF OLD.estado = 'entregado' AND NEW.estado = 'pendiente' THEN\n        SIGNAL SQLSTATE '45000'\n        SET MESSAGE_TEXT = 'No se puede volver a pendiente un pedido entregado';\n    END IF;\nEND //\nDELIMITER ;\n\nSHOW TRIGGERS WHERE `Table` = 'pedidos';",
            },
          ],
        },
        {
          id: 'bu-normalizar',
          number: '03',
          title: 'Normalizar datos y errores frecuentes',
          summary:
            'Centralizá la limpieza de email, nombre y teléfono en el trigger. Nunca intentes modificar OLD (es de solo lectura) ni crear bucles entre tablas.',
          paragraphs: [
            'Si intentás SET OLD.columna = ..., MySQL lanza ERROR 1362.',
          ],
          examples: [
            {
              label: 'Normalizar clientes antes de guardar',
              sql: "DELIMITER //\nCREATE TRIGGER tr_clientes_normalizar\nBEFORE UPDATE ON clientes\nFOR EACH ROW\nBEGIN\n    SET NEW.email = LOWER(TRIM(NEW.email));\n    SET NEW.nombre = CONCAT(UPPER(LEFT(NEW.nombre, 1)), LOWER(SUBSTRING(NEW.nombre, 2)));\n    SET NEW.telefono = REPLACE(REPLACE(COALESCE(NEW.telefono, ''), ' ', ''), '-', '');\nEND //\nDELIMITER ;\n\nUPDATE clientes\nSET nombre = 'PEDRO', email = '  PEDRO@OUTLOOK.ES  ', telefono = '612-345-678'\nWHERE id = 1;\n\nSELECT nombre, email, telefono FROM clientes WHERE id = 1;",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'bu-reto-1',
          number: 1,
          title: 'Reto 1: Validar precio y corregir stock',
          description:
            'Creá tr_productos_before_update: rechazá NEW.precio < 0 con SIGNAL y corregí NEW.stock < 0 a 0.',
          starterSql: '-- Creá tr_productos_before_update\n',
          conceptualHint: "SIGNAL SQLSTATE '45000' para precio < 0; SET NEW.stock = 0; para stock < 0.",
          structureSkeleton:
            "DELIMITER //\nCREATE TRIGGER tr_productos_before_update\nBEFORE UPDATE ON productos\nFOR EACH ROW\nBEGIN\n    IF NEW.precio < 0 THEN\n        SIGNAL SQLSTATE '45000'\n        SET MESSAGE_TEXT = 'El precio no puede ser negativo';\n    END IF;\n    IF NEW.stock < 0 THEN\n        SET NEW.stock = 0;\n    END IF;\nEND //\nDELIMITER ;",
          solutionSql:
            "DELIMITER //\nCREATE TRIGGER tr_productos_before_update\nBEFORE UPDATE ON productos\nFOR EACH ROW\nBEGIN\n    IF NEW.precio < 0 THEN\n        SIGNAL SQLSTATE '45000'\n        SET MESSAGE_TEXT = 'El precio no puede ser negativo';\n    END IF;\n    IF NEW.stock < 0 THEN\n        SET NEW.stock = 0;\n    END IF;\nEND //\nDELIMITER ;",
          validate: validateBuReto1,
        },
        {
          id: 'bu-reto-2',
          number: 2,
          title: 'Reto 2: Proteger cliente_id en pedidos',
          description:
            'Creá tr_pedidos_before_update que lance SIGNAL si OLD.cliente_id != NEW.cliente_id.',
          starterSql: '-- Protegé cliente_id en pedidos\n',
          conceptualHint: "IF OLD.cliente_id != NEW.cliente_id THEN SIGNAL SQLSTATE '45000' ... END IF;",
          structureSkeleton:
            "DELIMITER //\nCREATE TRIGGER tr_pedidos_before_update\nBEFORE UPDATE ON pedidos\nFOR EACH ROW\nBEGIN\n    IF OLD.cliente_id != NEW.cliente_id THEN\n        SIGNAL SQLSTATE '45000'\n        SET MESSAGE_TEXT = 'No se puede cambiar el cliente';\n    END IF;\nEND //\nDELIMITER ;",
          solutionSql:
            "DELIMITER //\nCREATE TRIGGER tr_pedidos_before_update\nBEFORE UPDATE ON pedidos\nFOR EACH ROW\nBEGIN\n    IF OLD.cliente_id != NEW.cliente_id THEN\n        SIGNAL SQLSTATE '45000'\n        SET MESSAGE_TEXT = 'No se puede cambiar el cliente';\n    END IF;\nEND //\nDELIMITER ;",
          validate: validateBuReto2,
        },
        {
          id: 'bu-reto-3',
          number: 3,
          title: 'Reto 3: Normalizar email de clientes',
          description:
            "Creá tr_clientes_normalizar usando LOWER(TRIM(NEW.email)) y actualizá el email del cliente 1.",
          starterSql: '-- Normalizá NEW.email y probá con UPDATE clientes\n',
          conceptualHint: 'SET NEW.email = LOWER(TRIM(NEW.email));',
          structureSkeleton:
            "DELIMITER //\nCREATE TRIGGER tr_clientes_normalizar\nBEFORE UPDATE ON clientes\nFOR EACH ROW\nBEGIN\n    SET NEW.email = LOWER(TRIM(NEW.email));\nEND //\nDELIMITER ;\n\nUPDATE clientes SET email = '  NUEVO@EMAIL.COM  ' WHERE id = 1;\nSELECT id, email FROM clientes WHERE id = 1;",
          solutionSql:
            "DELIMITER //\nCREATE TRIGGER tr_clientes_normalizar\nBEFORE UPDATE ON clientes\nFOR EACH ROW\nBEGIN\n    SET NEW.email = LOWER(TRIM(NEW.email));\nEND //\nDELIMITER ;\n\nUPDATE clientes SET email = '  NUEVO@EMAIL.COM  ' WHERE id = 1;\nSELECT id, email FROM clientes WHERE id = 1;",
          validate: validateBuReto3,
        },
      ],
    },
  },
  {
    key: 'after-update',
    path: '/campus/leccion-15-4',
    aliasPath: '/leccion-15-4',
    code: '15.4',
    title: 'Lección 15.4 · AFTER UPDATE',
    subtitle: 'Auditoría de precios con % de cambio e historial de estados',
    headerBadge: 'Triggers · Lección 15.4',
    config: {
      lessonHeaderLabel: 'Lección 15.4 · Trigger AFTER UPDATE',
      moduleSubtitle: 'Triggers',
      completedTitle: 'Lección 15.4 completada',
      allowDml: true,
      defaultQuery: '-- Auditá cambios confirmados con AFTER UPDATE\n',
      stepShortLabels: [
        'Auditoría de precios',
        'Historial de pedidos',
        'AFTER vs BEFORE UPDATE',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_15_4_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_15_4_completed',
      nextLesson: {
        label: 'Ir a Lección 15.5 · BEFORE DELETE',
        to: '/campus/leccion-15-5',
      },
      sections: [
        {
          id: 'au-precios',
          number: '01',
          title: 'Auditoría de cambios de precio',
          summary:
            'AFTER UPDATE tiene acceso tanto a OLD como a NEW en modo solo lectura: ideal para calcular la diferencia y el porcentaje real de variación.',
          paragraphs: [
            'Al usar IF OLD.precio != NEW.precio evitás llenar la tabla de auditoría cuando se actualizan otros campos como el stock.',
          ],
          examples: [
            {
              label: 'Registrar diferencia y % de cambio',
              sql: "CREATE TABLE auditoria_precios (\n    id INT AUTO_INCREMENT PRIMARY KEY,\n    producto_id INT,\n    nombre_producto VARCHAR(100),\n    precio_anterior DECIMAL(10,2),\n    precio_nuevo DECIMAL(10,2),\n    diferencia DECIMAL(10,2),\n    porcentaje_cambio DECIMAL(5,2),\n    usuario VARCHAR(100)\n);\n\nDELIMITER //\nCREATE TRIGGER tr_audit_precio\nAFTER UPDATE ON productos\nFOR EACH ROW\nBEGIN\n    IF OLD.precio != NEW.precio THEN\n        INSERT INTO auditoria_precios (producto_id, nombre_producto, precio_anterior, precio_nuevo, diferencia, porcentaje_cambio, usuario)\n        VALUES (NEW.id, NEW.nombre, OLD.precio, NEW.precio, NEW.precio - OLD.precio, ROUND((NEW.precio - OLD.precio) / OLD.precio * 100, 2), USER());\n    END IF;\nEND //\nDELIMITER ;\n\nUPDATE productos SET precio = 1399.99 WHERE id = 1;\nSELECT * FROM auditoria_precios;",
            },
          ],
        },
        {
          id: 'au-estados',
          number: '02',
          title: 'Historial de estados en pedidos',
          summary:
            'Cada transición de estado queda asentada en historial_pedidos, evitando duplicados con IF OLD.estado != NEW.estado.',
          paragraphs: [
            'Es un patrón muy común para trazabilidad logística y soporte al cliente.',
          ],
          examples: [
            {
              label: 'Auditar transiciones de estado',
              sql: "CREATE TABLE historial_pedidos (\n    id INT AUTO_INCREMENT PRIMARY KEY,\n    pedido_id INT,\n    estado_anterior VARCHAR(20),\n    estado_nuevo VARCHAR(20),\n    fecha DATETIME DEFAULT NOW()\n);\n\nDELIMITER //\nCREATE TRIGGER tr_pedidos_historial\nAFTER UPDATE ON pedidos\nFOR EACH ROW\nBEGIN\n    IF OLD.estado != NEW.estado THEN\n        INSERT INTO historial_pedidos (pedido_id, estado_anterior, estado_nuevo)\n        VALUES (NEW.id, OLD.estado, NEW.estado);\n    END IF;\nEND //\nDELIMITER ;\n\nUPDATE pedidos SET estado = 'enviado' WHERE id = 1;\nSELECT * FROM historial_pedidos;",
            },
          ],
        },
        {
          id: 'au-vs-bu',
          number: '03',
          title: 'AFTER UPDATE vs BEFORE UPDATE',
          summary:
            'BEFORE valida y modifica NEW antes de confirmar; AFTER audita y sincroniza cambios ya definitivos.',
          paragraphs: [
            '• En AFTER UPDATE ni OLD ni NEW pueden modificarse (ERROR 1362).',
            '• Como la fila ya se guardó, tampoco podés cancelar el cambio con SIGNAL en AFTER.',
          ],
          examples: [],
        },
      ],
      challenges: [
        {
          id: 'au-reto-1',
          number: 1,
          title: 'Reto 1: Auditoría de precios',
          description:
            'Creá auditoria_precios, tr_audit_precio y actualizá el precio del producto 1.',
          starterSql: '-- Creá tabla + trigger + UPDATE precio\n',
          conceptualHint: 'Calculá NEW.precio - OLD.precio en auditoria_precios.',
          structureSkeleton:
            "CREATE TABLE auditoria_precios (id INT AUTO_INCREMENT PRIMARY KEY, producto_id INT, precio_anterior DECIMAL(10,2), precio_nuevo DECIMAL(10,2), diferencia DECIMAL(10,2));\n\nDELIMITER //\nCREATE TRIGGER tr_audit_precio\nAFTER UPDATE ON productos\nFOR EACH ROW\nBEGIN\n    IF OLD.precio != NEW.precio THEN\n        INSERT INTO auditoria_precios (producto_id, precio_anterior, precio_nuevo, diferencia)\n        VALUES (NEW.id, OLD.precio, NEW.precio, NEW.precio - OLD.precio);\n    END IF;\nEND //\nDELIMITER ;\n\nUPDATE productos SET precio = 1399.99 WHERE id = 1;\nSELECT * FROM auditoria_precios;",
          solutionSql:
            "CREATE TABLE auditoria_precios (id INT AUTO_INCREMENT PRIMARY KEY, producto_id INT, precio_anterior DECIMAL(10,2), precio_nuevo DECIMAL(10,2), diferencia DECIMAL(10,2));\n\nDELIMITER //\nCREATE TRIGGER tr_audit_precio\nAFTER UPDATE ON productos\nFOR EACH ROW\nBEGIN\n    IF OLD.precio != NEW.precio THEN\n        INSERT INTO auditoria_precios (producto_id, precio_anterior, precio_nuevo, diferencia)\n        VALUES (NEW.id, OLD.precio, NEW.precio, NEW.precio - OLD.precio);\n    END IF;\nEND //\nDELIMITER ;\n\nUPDATE productos SET precio = 1399.99 WHERE id = 1;\nSELECT * FROM auditoria_precios;",
          validate: validateAuReto1,
        },
        {
          id: 'au-reto-2',
          number: 2,
          title: 'Reto 2: Auditoría selectiva',
          description:
            'Envolvé el INSERT en IF OLD.precio != NEW.precio THEN para no auditar cuando solo cambia el stock.',
          starterSql: '-- Agregá IF OLD.precio != NEW.precio\n',
          conceptualHint: 'IF OLD.precio != NEW.precio THEN INSERT INTO ... END IF;',
          structureSkeleton:
            "CREATE TABLE auditoria_precios (id INT AUTO_INCREMENT PRIMARY KEY, producto_id INT, precio_anterior DECIMAL(10,2), precio_nuevo DECIMAL(10,2));\n\nDELIMITER //\nCREATE TRIGGER tr_audit_sel\nAFTER UPDATE ON productos\nFOR EACH ROW\nBEGIN\n    IF OLD.precio != NEW.precio THEN\n        INSERT INTO auditoria_precios (producto_id, precio_anterior, precio_nuevo)\n        VALUES (NEW.id, OLD.precio, NEW.precio);\n    END IF;\nEND //\nDELIMITER ;",
          solutionSql:
            "CREATE TABLE auditoria_precios (id INT AUTO_INCREMENT PRIMARY KEY, producto_id INT, precio_anterior DECIMAL(10,2), precio_nuevo DECIMAL(10,2));\n\nDELIMITER //\nCREATE TRIGGER tr_audit_sel\nAFTER UPDATE ON productos\nFOR EACH ROW\nBEGIN\n    IF OLD.precio != NEW.precio THEN\n        INSERT INTO auditoria_precios (producto_id, precio_anterior, precio_nuevo)\n        VALUES (NEW.id, OLD.precio, NEW.precio);\n    END IF;\nEND //\nDELIMITER ;",
          validate: validateAuReto2,
        },
        {
          id: 'au-reto-3',
          number: 3,
          title: 'Reto 3: Historial de estados en pedidos',
          description:
            'Creá historial_pedidos, tr_pedidos_historial y actualizá el estado de un pedido.',
          starterSql: '-- Creá tabla + trigger + UPDATE pedidos SET estado = ...\n',
          conceptualHint: 'IF OLD.estado != NEW.estado THEN INSERT INTO historial_pedidos ...',
          structureSkeleton:
            "CREATE TABLE historial_pedidos (id INT AUTO_INCREMENT PRIMARY KEY, pedido_id INT, estado_anterior VARCHAR(20), estado_nuevo VARCHAR(20));\n\nDELIMITER //\nCREATE TRIGGER tr_pedidos_historial\nAFTER UPDATE ON pedidos\nFOR EACH ROW\nBEGIN\n    IF OLD.estado != NEW.estado THEN\n        INSERT INTO historial_pedidos (pedido_id, estado_anterior, estado_nuevo)\n        VALUES (NEW.id, OLD.estado, NEW.estado);\n    END IF;\nEND //\nDELIMITER ;\n\nUPDATE pedidos SET estado = 'enviado' WHERE id = 1;\nSELECT * FROM historial_pedidos;",
          solutionSql:
            "CREATE TABLE historial_pedidos (id INT AUTO_INCREMENT PRIMARY KEY, pedido_id INT, estado_anterior VARCHAR(20), estado_nuevo VARCHAR(20));\n\nDELIMITER //\nCREATE TRIGGER tr_pedidos_historial\nAFTER UPDATE ON pedidos\nFOR EACH ROW\nBEGIN\n    IF OLD.estado != NEW.estado THEN\n        INSERT INTO historial_pedidos (pedido_id, estado_anterior, estado_nuevo)\n        VALUES (NEW.id, OLD.estado, NEW.estado);\n    END IF;\nEND //\nDELIMITER ;\n\nUPDATE pedidos SET estado = 'enviado' WHERE id = 1;\nSELECT * FROM historial_pedidos;",
          validate: validateAuReto3,
        },
      ],
    },
  },
  {
    key: 'before-delete',
    path: '/campus/leccion-15-5',
    aliasPath: '/leccion-15-5',
    code: '15.5',
    title: 'Lección 15.5 · BEFORE DELETE',
    subtitle: 'Prevenir eliminaciones, archivar filas y forzar soft delete',
    headerBadge: 'Triggers · Lección 15.5',
    config: {
      lessonHeaderLabel: 'Lección 15.5 · Trigger BEFORE DELETE',
      moduleSubtitle: 'Triggers',
      completedTitle: 'Lección 15.5 completada',
      allowDml: true,
      defaultQuery: '-- Protegé y archivá filas antes de borrarlas\n',
      stepShortLabels: [
        'Prevenir eliminaciones',
        'Archivar antes de borrar',
        'Soft delete con SIGNAL',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_15_5_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_15_5_completed',
      nextLesson: {
        label: 'Ir a Lección 15.6 · AFTER DELETE',
        to: '/campus/leccion-15-6',
      },
      sections: [
        {
          id: 'bd-prevenir',
          number: '01',
          title: 'Prevenir eliminaciones con relaciones',
          summary:
            'BEFORE DELETE solo tiene disponible OLD. Permite validar dependencias y abortar el borrado con SIGNAL antes de que se elimine la fila.',
          paragraphs: [
            'También es útil para mostrar mensajes de negocio más claros que el error genérico de clave foránea.',
          ],
          examples: [
            {
              label: 'Evitar borrar clientes con pedidos',
              sql: "DELIMITER //\nCREATE TRIGGER tr_clientes_before_delete\nBEFORE DELETE ON clientes\nFOR EACH ROW\nBEGIN\n    DECLARE v_pedidos INT;\n    SELECT COUNT(*) INTO v_pedidos FROM pedidos WHERE cliente_id = OLD.id;\n    IF v_pedidos > 0 THEN\n        SIGNAL SQLSTATE '45000'\n        SET MESSAGE_TEXT = 'No se puede eliminar un cliente con pedidos asociados';\n    END IF;\nEND //\nDELIMITER ;\n\nSHOW TRIGGERS WHERE `Table` = 'clientes';",
            },
          ],
        },
        {
          id: 'bd-archivar',
          number: '02',
          title: 'Archivar filas antes de eliminar',
          summary:
            'Copiá la fila de OLD hacia una tabla histórica productos_archivados antes de permitir el DELETE.',
          paragraphs: [
            'Así conservás respaldo histórico aunque el registro ya no esté en la tabla principal.',
          ],
          examples: [
            {
              label: 'Respaldar producto eliminado',
              sql: 'CREATE TABLE productos_archivados (\n    id INT,\n    nombre VARCHAR(100),\n    precio DECIMAL(10,2),\n    stock INT,\n    categoria_id INT,\n    fecha_archivado DATETIME DEFAULT NOW()\n);\n\nDELIMITER //\nCREATE TRIGGER tr_archivar_producto\nBEFORE DELETE ON productos\nFOR EACH ROW\nBEGIN\n    INSERT INTO productos_archivados (id, nombre, precio, stock, categoria_id)\n    VALUES (OLD.id, OLD.nombre, OLD.precio, OLD.stock, OLD.categoria_id);\nEND //\nDELIMITER ;\n\nDELETE FROM productos WHERE id = 11;\nSELECT * FROM productos_archivados;',
            },
          ],
        },
        {
          id: 'bd-soft',
          number: '03',
          title: 'Forzar borrado lógico (soft delete)',
          summary:
            'Un trigger BEFORE DELETE sin condiciones prohíbe el borrado físico y guía al usuario a desactivar el registro con UPDATE.',
          paragraphs: [
            'Muy usado en tablas maestras donde la integridad referencial y el historial son críticos.',
          ],
          examples: [
            {
              label: 'Trigger tr_soft_delete',
              sql: "DELIMITER //\nCREATE TRIGGER tr_soft_delete\nBEFORE DELETE ON productos\nFOR EACH ROW\nBEGIN\n    SIGNAL SQLSTATE '45000'\n    SET MESSAGE_TEXT = 'Use desactivación lógica en lugar de DELETE';\nEND //\nDELIMITER ;\n\nSHOW TRIGGERS WHERE `Table` = 'productos';",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'bd-reto-1',
          number: 1,
          title: 'Reto 1: Bloquear borrado de clientes con pedidos',
          description:
            'Creá tr_clientes_before_delete consultando pedidos WHERE cliente_id = OLD.id y lanzando SIGNAL si v_pedidos > 0.',
          starterSql: '-- Usá DECLARE, SELECT COUNT(*) INTO y SIGNAL\n',
          conceptualHint: "IF v_pedidos > 0 THEN SIGNAL SQLSTATE '45000' ... END IF;",
          structureSkeleton:
            "DELIMITER //\nCREATE TRIGGER tr_clientes_before_delete\nBEFORE DELETE ON clientes\nFOR EACH ROW\nBEGIN\n    DECLARE v_pedidos INT;\n    SELECT COUNT(*) INTO v_pedidos FROM pedidos WHERE cliente_id = OLD.id;\n    IF v_pedidos > 0 THEN\n        SIGNAL SQLSTATE '45000'\n        SET MESSAGE_TEXT = 'Cliente con pedidos asociados';\n    END IF;\nEND //\nDELIMITER ;",
          solutionSql:
            "DELIMITER //\nCREATE TRIGGER tr_clientes_before_delete\nBEFORE DELETE ON clientes\nFOR EACH ROW\nBEGIN\n    DECLARE v_pedidos INT;\n    SELECT COUNT(*) INTO v_pedidos FROM pedidos WHERE cliente_id = OLD.id;\n    IF v_pedidos > 0 THEN\n        SIGNAL SQLSTATE '45000'\n        SET MESSAGE_TEXT = 'Cliente con pedidos asociados';\n    END IF;\nEND //\nDELIMITER ;",
          validate: validateBdReto1,
        },
        {
          id: 'bd-reto-2',
          number: 2,
          title: 'Reto 2: Archivar producto al borrar',
          description:
            'Creá productos_archivados, tr_archivar_producto y eliminá el producto 11.',
          starterSql: '-- Creá tabla + trigger + DELETE FROM productos WHERE id = 11\n',
          conceptualHint: 'INSERT INTO productos_archivados VALUES (OLD.id, OLD.nombre, OLD.precio, OLD.stock, OLD.categoria_id);',
          structureSkeleton:
            'CREATE TABLE productos_archivados (id INT, nombre VARCHAR(100), precio DECIMAL(10,2), stock INT, categoria_id INT);\n\nDELIMITER //\nCREATE TRIGGER tr_archivar_producto\nBEFORE DELETE ON productos\nFOR EACH ROW\nBEGIN\n    INSERT INTO productos_archivados (id, nombre, precio, stock, categoria_id)\n    VALUES (OLD.id, OLD.nombre, OLD.precio, OLD.stock, OLD.categoria_id);\nEND //\nDELIMITER ;\n\nDELETE FROM productos WHERE id = 11;\nSELECT * FROM productos_archivados;',
          solutionSql:
            'CREATE TABLE productos_archivados (id INT, nombre VARCHAR(100), precio DECIMAL(10,2), stock INT, categoria_id INT);\n\nDELIMITER //\nCREATE TRIGGER tr_archivar_producto\nBEFORE DELETE ON productos\nFOR EACH ROW\nBEGIN\n    INSERT INTO productos_archivados (id, nombre, precio, stock, categoria_id)\n    VALUES (OLD.id, OLD.nombre, OLD.precio, OLD.stock, OLD.categoria_id);\nEND //\nDELIMITER ;\n\nDELETE FROM productos WHERE id = 11;\nSELECT * FROM productos_archivados;',
          validate: validateBdReto2,
        },
        {
          id: 'bd-reto-3',
          number: 3,
          title: 'Reto 3: Forzar soft delete',
          description:
            "Creá tr_soft_delete (BEFORE DELETE ON productos) que siempre cancele con SIGNAL SQLSTATE '45000'.",
          starterSql: '-- Bloqueá DELETE físico sobre productos\n',
          conceptualHint: "SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = '...';",
          structureSkeleton:
            "DELIMITER //\nCREATE TRIGGER tr_soft_delete\nBEFORE DELETE ON productos\nFOR EACH ROW\nBEGIN\n    SIGNAL SQLSTATE '45000'\n    SET MESSAGE_TEXT = 'Use desactivación lógica en lugar de DELETE';\nEND //\nDELIMITER ;",
          solutionSql:
            "DELIMITER //\nCREATE TRIGGER tr_soft_delete\nBEFORE DELETE ON productos\nFOR EACH ROW\nBEGIN\n    SIGNAL SQLSTATE '45000'\n    SET MESSAGE_TEXT = 'Use desactivación lógica en lugar de DELETE';\nEND //\nDELIMITER ;",
          validate: validateBdReto3,
        },
      ],
    },
  },
  {
    key: 'after-delete',
    path: '/campus/leccion-15-6',
    aliasPath: '/leccion-15-6',
    code: '15.6',
    title: 'Lección 15.6 · AFTER DELETE',
    subtitle: 'Auditoría de eliminaciones y actualización de tablas derivadas',
    headerBadge: 'Triggers · Lección 15.6',
    config: {
      lessonHeaderLabel: 'Lección 15.6 · Trigger AFTER DELETE',
      moduleSubtitle: 'Triggers',
      completedTitle: 'Lección 15.6 completada',
      allowDml: true,
      defaultQuery: '-- Auditá y sincronizá después de cada DELETE\n',
      stepShortLabels: [
        'Auditoría de eliminaciones',
        'Actualizar datos derivados',
        'AFTER vs BEFORE DELETE',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_15_6_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_15_6_completed',
      nextLesson: {
        label: 'Ir a Lección 15.7 · SHOW TRIGGERS',
        to: '/campus/leccion-15-7',
      },
      sections: [
        {
          id: 'ad-audit',
          number: '01',
          title: 'Auditoría de eliminaciones confirmadas',
          summary:
            'AFTER DELETE solo accede a OLD y no puede cancelar la operación porque la fila ya fue borrada. Es perfecto para dejar un log inmutable.',
          paragraphs: [
            'Usá CONCAT() sobre OLD para conservar un resumen legible de los datos eliminados.',
          ],
          examples: [
            {
              label: 'Log de productos eliminados',
              sql: "CREATE TABLE log_eliminaciones (\n    id INT AUTO_INCREMENT PRIMARY KEY,\n    tabla_afectada VARCHAR(50),\n    registro_id INT,\n    datos_eliminados TEXT,\n    usuario VARCHAR(100)\n);\n\nDELIMITER //\nCREATE TRIGGER tr_productos_after_delete\nAFTER DELETE ON productos\nFOR EACH ROW\nBEGIN\n    INSERT INTO log_eliminaciones (tabla_afectada, registro_id, datos_eliminados, usuario)\n    VALUES ('productos', OLD.id, CONCAT('nombre=', OLD.nombre, ', precio=', OLD.precio, ', stock=', OLD.stock), USER());\nEND //\nDELIMITER ;\n\nDELETE FROM productos WHERE id = 11;\nSELECT * FROM log_eliminaciones;",
            },
          ],
        },
        {
          id: 'ad-sync',
          number: '02',
          title: 'Recalcular una tabla de resumen',
          summary:
            'Cuando se elimina un pedido, podés actualizar automáticamente una tabla de resumen por cliente con COALESCE.',
          paragraphs: [
            'COALESCE(SUM(total), 0) asegura que si el cliente se queda sin pedidos su total pase a 0 en lugar de NULL.',
          ],
          examples: [
            {
              label: 'Sincronizar resumen_clientes tras borrar pedido',
              sql: "CREATE TABLE resumen_clientes (cliente_id INT PRIMARY KEY, total_gastado DECIMAL(10,2));\nINSERT INTO resumen_clientes (cliente_id, total_gastado)\nSELECT cliente_id, SUM(total) FROM pedidos GROUP BY cliente_id;\n\nDELIMITER //\nCREATE TRIGGER tr_pedido_after_delete\nAFTER DELETE ON pedidos\nFOR EACH ROW\nBEGIN\n    UPDATE resumen_clientes\n    SET total_gastado = (SELECT COALESCE(SUM(total), 0) FROM pedidos WHERE cliente_id = OLD.cliente_id)\n    WHERE cliente_id = OLD.cliente_id;\nEND //\nDELIMITER ;\n\nDELETE FROM pedidos WHERE id = 1;\nSELECT * FROM resumen_clientes WHERE cliente_id = 1;",
            },
          ],
        },
        {
          id: 'ad-vs-bd',
          number: '03',
          title: 'AFTER DELETE vs BEFORE DELETE',
          summary:
            'Usá BEFORE para validar, cancelar con SIGNAL o archivar; usá AFTER para auditar y recalcular tablas derivadas.',
          paragraphs: [
            '• Ambos disponen de OLD (no existe NEW en DELETE).',
            '• Solo BEFORE puede cancelar la eliminación con SIGNAL.',
          ],
          examples: [],
        },
      ],
      challenges: [
        {
          id: 'ad-reto-1',
          number: 1,
          title: 'Reto 1: Auditar DELETE en productos',
          description:
            'Creá log_eliminaciones, tr_productos_after_delete y borrá el producto 11.',
          starterSql: '-- Creá log + trigger AFTER DELETE + DELETE\n',
          conceptualHint: 'AFTER DELETE ON productos inserta en log_eliminaciones.',
          structureSkeleton:
            "CREATE TABLE log_eliminaciones (id INT AUTO_INCREMENT PRIMARY KEY, tabla_afectada VARCHAR(50), registro_id INT, datos_eliminados TEXT);\n\nDELIMITER //\nCREATE TRIGGER tr_productos_after_delete\nAFTER DELETE ON productos\nFOR EACH ROW\nBEGIN\n    INSERT INTO log_eliminaciones (tabla_afectada, registro_id, datos_eliminados)\n    VALUES ('productos', OLD.id, CONCAT('nombre=', OLD.nombre, ', precio=', OLD.precio));\nEND //\nDELIMITER ;\n\nDELETE FROM productos WHERE id = 11;\nSELECT * FROM log_eliminaciones;",
          solutionSql:
            "CREATE TABLE log_eliminaciones (id INT AUTO_INCREMENT PRIMARY KEY, tabla_afectada VARCHAR(50), registro_id INT, datos_eliminados TEXT);\n\nDELIMITER //\nCREATE TRIGGER tr_productos_after_delete\nAFTER DELETE ON productos\nFOR EACH ROW\nBEGIN\n    INSERT INTO log_eliminaciones (tabla_afectada, registro_id, datos_eliminados)\n    VALUES ('productos', OLD.id, CONCAT('nombre=', OLD.nombre, ', precio=', OLD.precio));\nEND //\nDELIMITER ;\n\nDELETE FROM productos WHERE id = 11;\nSELECT * FROM log_eliminaciones;",
          validate: validateAdReto1,
        },
        {
          id: 'ad-reto-2',
          number: 2,
          title: 'Reto 2: Detalle con CONCAT(OLD...)',
          description:
            'Guardá un texto descriptivo construido con CONCAT y campos de OLD en log_eliminaciones.',
          starterSql: '-- Construí datos_eliminados con CONCAT\n',
          conceptualHint: "CONCAT('nombre=', OLD.nombre, ', precio=', OLD.precio)",
          structureSkeleton:
            "CREATE TABLE log_eliminaciones (id INT AUTO_INCREMENT PRIMARY KEY, datos_eliminados TEXT);\n\nDELIMITER //\nCREATE TRIGGER tr_log_del\nAFTER DELETE ON productos\nFOR EACH ROW\nBEGIN\n    INSERT INTO log_eliminaciones (datos_eliminados)\n    VALUES (CONCAT('nombre=', OLD.nombre, ', precio=', OLD.precio));\nEND //\nDELIMITER ;\n\nDELETE FROM productos WHERE id = 11;\nSELECT * FROM log_eliminaciones;",
          solutionSql:
            "CREATE TABLE log_eliminaciones (id INT AUTO_INCREMENT PRIMARY KEY, datos_eliminados TEXT);\n\nDELIMITER //\nCREATE TRIGGER tr_log_del\nAFTER DELETE ON productos\nFOR EACH ROW\nBEGIN\n    INSERT INTO log_eliminaciones (datos_eliminados)\n    VALUES (CONCAT('nombre=', OLD.nombre, ', precio=', OLD.precio));\nEND //\nDELIMITER ;\n\nDELETE FROM productos WHERE id = 11;\nSELECT * FROM log_eliminaciones;",
          validate: validateAdReto2,
        },
        {
          id: 'ad-reto-3',
          number: 3,
          title: 'Reto 3: Actualizar resumen_clientes',
          description:
            'Creá resumen_clientes, poblala desde pedidos, definí un trigger AFTER DELETE ON pedidos y borrá el pedido 1.',
          starterSql: '-- Creá resumen_clientes + trigger + DELETE FROM pedidos WHERE id = 1\n',
          conceptualHint: 'UPDATE resumen_clientes SET total_gastado = total_gastado - OLD.total WHERE cliente_id = OLD.cliente_id;',
          structureSkeleton:
            'CREATE TABLE resumen_clientes (cliente_id INT PRIMARY KEY, total_gastado DECIMAL(10,2));\nINSERT INTO resumen_clientes (cliente_id, total_gastado)\nSELECT cliente_id, SUM(total) FROM pedidos GROUP BY cliente_id;\n\nDELIMITER //\nCREATE TRIGGER tr_pedido_del_res\nAFTER DELETE ON pedidos\nFOR EACH ROW\nBEGIN\n    UPDATE resumen_clientes\n    SET total_gastado = total_gastado - OLD.total\n    WHERE cliente_id = OLD.cliente_id;\nEND //\nDELIMITER ;\n\nDELETE FROM pedidos WHERE id = 1;\nSELECT * FROM resumen_clientes WHERE cliente_id = 1;',
          solutionSql:
            'CREATE TABLE resumen_clientes (cliente_id INT PRIMARY KEY, total_gastado DECIMAL(10,2));\nINSERT INTO resumen_clientes (cliente_id, total_gastado)\nSELECT cliente_id, SUM(total) FROM pedidos GROUP BY cliente_id;\n\nDELIMITER //\nCREATE TRIGGER tr_pedido_del_res\nAFTER DELETE ON pedidos\nFOR EACH ROW\nBEGIN\n    UPDATE resumen_clientes\n    SET total_gastado = total_gastado - OLD.total\n    WHERE cliente_id = OLD.cliente_id;\nEND //\nDELIMITER ;\n\nDELETE FROM pedidos WHERE id = 1;\nSELECT * FROM resumen_clientes WHERE cliente_id = 1;',
          validate: validateAdReto3,
        },
      ],
    },
  },
  {
    key: 'show-triggers',
    path: '/campus/leccion-15-7',
    aliasPath: '/leccion-15-7',
    code: '15.7',
    title: 'Lección 15.7 · SHOW TRIGGERS',
    subtitle: 'Listar triggers, SHOW CREATE TRIGGER e information_schema.TRIGGERS',
    headerBadge: 'Triggers · Lección 15.7',
    config: {
      lessonHeaderLabel: 'Lección 15.7 · SHOW TRIGGERS',
      moduleSubtitle: 'Triggers',
      completedTitle: 'Lección 15.7 completada',
      allowDml: true,
      defaultQuery: '-- Inspeccioná los triggers de tienda_mysql\n',
      stepShortLabels: [
        'SHOW TRIGGERS',
        'SHOW CREATE TRIGGER',
        'information_schema.TRIGGERS',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_15_7_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_15_7_completed',
      nextLesson: {
        label: 'Ir a Lección 15.8 · DROP TRIGGER',
        to: '/campus/leccion-15-8',
      },
      sections: [
        {
          id: 'str-basico',
          number: '01',
          title: 'SHOW TRIGGERS y filtrado por tabla',
          summary:
            'SHOW TRIGGERS devuelve nombre, evento, tabla, cuerpo (Statement), momento (Timing), fecha de creación y definidor.',
          paragraphs: [
            "Usá backticks en `Table` al filtrar porque TABLE es una palabra reservada de SQL.",
          ],
          examples: [
            {
              label: 'Crear y filtrar triggers de productos',
              sql: "DELIMITER //\nCREATE TRIGGER tr_productos_before_insert\nBEFORE INSERT ON productos\nFOR EACH ROW\nBEGIN\n    SET NEW.nombre = TRIM(NEW.nombre);\nEND //\nDELIMITER ;\n\nSHOW TRIGGERS WHERE `Table` = 'productos';",
            },
          ],
        },
        {
          id: 'str-create',
          number: '02',
          title: 'SHOW CREATE TRIGGER',
          summary:
            'Muestra la sentencia CREATE TRIGGER completa almacenada por MySQL.',
          paragraphs: [
            'Sirve como respaldo rápido antes de modificar un trigger con DROP + CREATE.',
          ],
          examples: [
            {
              label: 'Inspeccionar definición original',
              sql: 'DELIMITER //\nCREATE TRIGGER tr_productos_before_insert\nBEFORE INSERT ON productos\nFOR EACH ROW\nBEGIN\n    SET NEW.nombre = TRIM(NEW.nombre);\nEND //\nDELIMITER ;\n\nSHOW CREATE TRIGGER tr_productos_before_insert;',
            },
          ],
        },
        {
          id: 'str-meta',
          number: '03',
          title: 'Consultas en information_schema.TRIGGERS',
          summary:
            'Permite agrupar triggers por tabla, filtrar por timing/evento o verificar si un trigger específico existe.',
          paragraphs: [
            'Con GROUP BY EVENT_OBJECT_TABLE obtenés un inventario claro de qué tablas tienen automatizaciones.',
          ],
          examples: [
            {
              label: 'Contar triggers por tabla',
              sql: "DELIMITER //\nCREATE TRIGGER tr_p_bi BEFORE INSERT ON productos FOR EACH ROW BEGIN SET NEW.nombre = TRIM(NEW.nombre); END //\nCREATE TRIGGER tr_c_bu BEFORE UPDATE ON clientes FOR EACH ROW BEGIN SET NEW.email = LOWER(TRIM(NEW.email)); END //\nDELIMITER ;\n\nSELECT EVENT_OBJECT_TABLE AS tabla, COUNT(*) AS total_triggers\nFROM information_schema.TRIGGERS\nWHERE TRIGGER_SCHEMA = 'tienda_mysql'\nGROUP BY EVENT_OBJECT_TABLE\nORDER BY total_triggers DESC;",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'str-reto-1',
          number: 1,
          title: 'Reto 1: Filtrar triggers de productos',
          description:
            "Creá un trigger en productos y listalo con SHOW TRIGGERS WHERE `Table` = 'productos';.",
          starterSql: '-- Creá un trigger y filtralo\n',
          conceptualHint: "SHOW TRIGGERS WHERE `Table` = 'productos';",
          structureSkeleton:
            "DELIMITER //\nCREATE TRIGGER tr_productos_before_insert\nBEFORE INSERT ON productos\nFOR EACH ROW\nBEGIN\n    SET NEW.nombre = TRIM(NEW.nombre);\nEND //\nDELIMITER ;\n\nSHOW TRIGGERS WHERE `Table` = 'productos';",
          solutionSql:
            "DELIMITER //\nCREATE TRIGGER tr_productos_before_insert\nBEFORE INSERT ON productos\nFOR EACH ROW\nBEGIN\n    SET NEW.nombre = TRIM(NEW.nombre);\nEND //\nDELIMITER ;\n\nSHOW TRIGGERS WHERE `Table` = 'productos';",
          validate: validateShowTrReto1,
        },
        {
          id: 'str-reto-2',
          number: 2,
          title: 'Reto 2: Usar SHOW CREATE TRIGGER',
          description:
            'Creá tr_productos_before_insert y consultá su código con SHOW CREATE TRIGGER tr_productos_before_insert;.',
          starterSql: '-- SHOW CREATE TRIGGER\n',
          conceptualHint: 'SHOW CREATE TRIGGER tr_productos_before_insert;',
          structureSkeleton:
            'DELIMITER //\nCREATE TRIGGER tr_productos_before_insert\nBEFORE INSERT ON productos\nFOR EACH ROW\nBEGIN\n    SET NEW.nombre = TRIM(NEW.nombre);\nEND //\nDELIMITER ;\n\nSHOW CREATE TRIGGER tr_productos_before_insert;',
          solutionSql:
            'DELIMITER //\nCREATE TRIGGER tr_productos_before_insert\nBEFORE INSERT ON productos\nFOR EACH ROW\nBEGIN\n    SET NEW.nombre = TRIM(NEW.nombre);\nEND //\nDELIMITER ;\n\nSHOW CREATE TRIGGER tr_productos_before_insert;',
          validate: validateShowTrReto2,
        },
        {
          id: 'str-reto-3',
          number: 3,
          title: 'Reto 3: Consultar information_schema.TRIGGERS',
          description:
            'Creá un trigger y listá TRIGGER_NAME, EVENT_MANIPULATION y ACTION_TIMING desde information_schema.TRIGGERS.',
          starterSql: '-- Consultá information_schema.TRIGGERS\n',
          conceptualHint: "WHERE TRIGGER_SCHEMA = 'tienda_mysql'",
          structureSkeleton:
            "DELIMITER //\nCREATE TRIGGER tr_demo_meta\nBEFORE INSERT ON productos\nFOR EACH ROW\nBEGIN\n    SET NEW.nombre = TRIM(NEW.nombre);\nEND //\nDELIMITER ;\n\nSELECT TRIGGER_NAME, EVENT_MANIPULATION, ACTION_TIMING\nFROM information_schema.TRIGGERS\nWHERE TRIGGER_SCHEMA = 'tienda_mysql';",
          solutionSql:
            "DELIMITER //\nCREATE TRIGGER tr_demo_meta\nBEFORE INSERT ON productos\nFOR EACH ROW\nBEGIN\n    SET NEW.nombre = TRIM(NEW.nombre);\nEND //\nDELIMITER ;\n\nSELECT TRIGGER_NAME, EVENT_MANIPULATION, ACTION_TIMING\nFROM information_schema.TRIGGERS\nWHERE TRIGGER_SCHEMA = 'tienda_mysql';",
          validate: validateShowTrReto3,
        },
      ],
    },
  },
  {
    key: 'drop-trigger',
    path: '/campus/leccion-15-8',
    aliasPath: '/leccion-15-8',
    code: '15.8',
    title: 'Lección 15.8 · DROP TRIGGER',
    subtitle: 'IF EXISTS, Note 1360, patrón DROP + CREATE y DROP TABLE',
    headerBadge: 'Triggers · Lección 15.8',
    config: {
      lessonHeaderLabel: 'Lección 15.8 · DROP TRIGGER',
      moduleSubtitle: 'Triggers',
      completedTitle: 'Lección 15.8 completada · ¡Triggers dominado!',
      allowDml: true,
      defaultQuery: '-- Practicá DROP TRIGGER y actualización con DROP + CREATE\n',
      stepShortLabels: [
        'DROP TRIGGER e IF EXISTS',
        'Actualizar con DROP + CREATE',
        'DROP TABLE y consideraciones',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_15_8_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_15_8_completed',
      sections: [
        {
          id: 'dtr-basico',
          number: '01',
          title: 'Eliminar triggers con DROP TRIGGER',
          summary:
            'DROP TRIGGER elimina un trigger de la base. Sin IF EXISTS devuelve ERROR 1360; con IF EXISTS solo genera una Note 1360.',
          paragraphs: [
            'Necesitás el privilegio TRIGGER sobre la tabla asociada para eliminar un trigger.',
          ],
          examples: [
            {
              label: 'Crear, listar, eliminar y probar IF EXISTS',
              sql: "DELIMITER //\nCREATE TRIGGER tr_test\nBEFORE INSERT ON productos\nFOR EACH ROW\nBEGIN\n    SET NEW.nombre = TRIM(NEW.nombre);\nEND //\nDELIMITER ;\n\nDROP TRIGGER tr_test;\nDROP TRIGGER IF EXISTS tr_inexistente;\nSHOW WARNINGS;",
            },
          ],
        },
        {
          id: 'dtr-recrear',
          number: '02',
          title: 'Actualizar un trigger (DROP + CREATE)',
          summary:
            'MySQL no tiene ALTER TRIGGER: para modificar un trigger se consulta su definición, se elimina y se recrea con los cambios.',
          paragraphs: [
            'Revisá siempre la definición actual con SHOW CREATE TRIGGER antes de recrearlo.',
          ],
          examples: [
            {
              label: 'Agregar validación de precio > 0',
              sql: "DROP TRIGGER IF EXISTS tr_productos_before_insert;\n\nDELIMITER //\nCREATE TRIGGER tr_productos_before_insert\nBEFORE INSERT ON productos\nFOR EACH ROW\nBEGIN\n    SET NEW.nombre = TRIM(NEW.nombre);\n    IF NEW.stock IS NULL THEN\n        SET NEW.stock = 0;\n    END IF;\n    IF NEW.precio <= 0 THEN\n        SIGNAL SQLSTATE '45000'\n        SET MESSAGE_TEXT = 'El precio debe ser positivo';\n    END IF;\nEND //\nDELIMITER ;\n\nSHOW TRIGGERS WHERE `Table` = 'productos';",
            },
          ],
        },
        {
          id: 'dtr-consideraciones',
          number: '03',
          title: 'Generar comandos masivos y consideraciones',
          summary:
            'Al eliminar una tabla con DROP TABLE se eliminan sus triggers automáticamente; en cambio, TRUNCATE TABLE no dispara ni borra triggers.',
          paragraphs: [
            'Usando CONCAT() sobre information_schema.TRIGGERS podés generar automáticamente todas las sentencias DROP TRIGGER necesarias.',
          ],
          examples: [
            {
              label: 'Generar DROP TRIGGER para cada trigger de productos',
              sql: "DELIMITER //\nCREATE TRIGGER tr_p_1 BEFORE INSERT ON productos FOR EACH ROW BEGIN SET NEW.nombre = TRIM(NEW.nombre); END //\nDELIMITER ;\n\nSELECT CONCAT('DROP TRIGGER IF EXISTS ', TRIGGER_NAME, ';') AS comando\nFROM information_schema.TRIGGERS\nWHERE TRIGGER_SCHEMA = 'tienda_mysql'\nAND EVENT_OBJECT_TABLE = 'productos';",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'dtr-reto-1',
          number: 1,
          title: 'Reto 1: Eliminar tr_test con IF EXISTS',
          description:
            'Creá tr_test y eliminalo usando DROP TRIGGER IF EXISTS tr_test;.',
          starterSql:
            'DELIMITER //\nCREATE TRIGGER tr_test\nBEFORE INSERT ON productos\nFOR EACH ROW\nBEGIN\n    SET NEW.nombre = TRIM(NEW.nombre);\nEND //\nDELIMITER ;\n\n-- Eliminá tr_test\n',
          conceptualHint: 'DROP TRIGGER IF EXISTS tr_test;',
          structureSkeleton:
            'DELIMITER //\nCREATE TRIGGER tr_test\nBEFORE INSERT ON productos\nFOR EACH ROW\nBEGIN\n    SET NEW.nombre = TRIM(NEW.nombre);\nEND //\nDELIMITER ;\n\nDROP TRIGGER IF EXISTS ___;',
          solutionSql:
            'DELIMITER //\nCREATE TRIGGER tr_test\nBEFORE INSERT ON productos\nFOR EACH ROW\nBEGIN\n    SET NEW.nombre = TRIM(NEW.nombre);\nEND //\nDELIMITER ;\n\nDROP TRIGGER IF EXISTS tr_test;',
          validate: validateDropTrReto1,
        },
        {
          id: 'dtr-reto-2',
          number: 2,
          title: 'Reto 2: Comprobar la Note 1360',
          description:
            'Ejecutá DROP TRIGGER IF EXISTS tr_inexistente; seguido de SHOW WARNINGS;.',
          starterSql: '-- Probá IF EXISTS en un trigger inexistente\n',
          conceptualHint: 'DROP TRIGGER IF EXISTS tr_inexistente;\nSHOW WARNINGS;',
          structureSkeleton: 'DROP TRIGGER IF EXISTS tr_inexistente;\nSHOW ___;',
          solutionSql: 'DROP TRIGGER IF EXISTS tr_inexistente;\nSHOW WARNINGS;',
          validate: validateDropTrReto2,
        },
        {
          id: 'dtr-reto-3',
          number: 3,
          title: 'Reto 3: Recrear tr_productos_before_insert',
          description:
            'Usá DROP TRIGGER IF EXISTS tr_productos_before_insert; y recrealo validando que NEW.precio <= 0 lance SIGNAL.',
          starterSql: '-- Patrón DROP + CREATE\n',
          conceptualHint:
            "IF NEW.precio <= 0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El precio debe ser positivo'; END IF;",
          structureSkeleton:
            "DROP TRIGGER IF EXISTS tr_productos_before_insert;\n\nDELIMITER //\nCREATE TRIGGER tr_productos_before_insert\nBEFORE INSERT ON productos\nFOR EACH ROW\nBEGIN\n    SET NEW.nombre = TRIM(NEW.nombre);\n    IF NEW.precio <= 0 THEN\n        SIGNAL SQLSTATE '45000'\n        SET MESSAGE_TEXT = 'El precio debe ser positivo';\n    END IF;\nEND //\nDELIMITER ;",
          solutionSql:
            "DROP TRIGGER IF EXISTS tr_productos_before_insert;\n\nDELIMITER //\nCREATE TRIGGER tr_productos_before_insert\nBEFORE INSERT ON productos\nFOR EACH ROW\nBEGIN\n    SET NEW.nombre = TRIM(NEW.nombre);\n    IF NEW.precio <= 0 THEN\n        SIGNAL SQLSTATE '45000'\n        SET MESSAGE_TEXT = 'El precio debe ser positivo';\n    END IF;\nEND //\nDELIMITER ;",
          validate: validateDropTrReto3,
        },
      ],
    },
  },
];

export function getTriggersLesson(key: TriggersLessonKey): TriggersLessonMeta {
  return TRIGGERS_LESSONS.find((l) => l.key === key) ?? TRIGGERS_LESSONS[0];
}
