import type { SqlWorkbenchLessonConfig } from '../../components/lessons/SqlWorkbenchLesson';
import {
  validateDeleteReto1,
  validateDeleteReto2,
  validateDeleteReto3,
  validateInsertMultiReto1,
  validateInsertMultiReto2,
  validateInsertMultiReto3,
  validateInsertReto1,
  validateInsertReto2,
  validateInsertReto3,
  validateReplaceReto1,
  validateReplaceReto2,
  validateReplaceReto3,
  validateTruncateReto1,
  validateTruncateReto2,
  validateTruncateReto3,
  validateUpdateReto1,
  validateUpdateReto2,
  validateUpdateReto3,
} from './dmlValidators';

export type DmlLessonKey =
  | 'insert'
  | 'insert-multiple'
  | 'update'
  | 'delete'
  | 'replace'
  | 'truncate';

export interface DmlLessonMeta {
  key: DmlLessonKey;
  path: string;
  aliasPath: string;
  code: string;
  title: string;
  subtitle: string;
  headerBadge: string;
  config: SqlWorkbenchLessonConfig;
}

export const DML_LESSONS: DmlLessonMeta[] = [
  {
    key: 'insert',
    path: '/campus/leccion-9-1',
    aliasPath: '/leccion-9-1',
    code: '9.1',
    title: 'Lección 9.1 · INSERT',
    subtitle: 'Añadir nuevas filas, DEFAULT, IGNORE y LAST_INSERT_ID',
    headerBadge: 'DML Manipulación de Datos · Lección 9.1',
    config: {
      lessonHeaderLabel: 'Lección 9.1 · INSERT',
      moduleSubtitle: 'DML Manipulación de Datos',
      completedTitle: 'Lección 9.1 completada',
      defaultQuery: '-- Escribí tu sentencia INSERT acá (podés encadenar un SELECT para verificar)\n',
      allowDml: true,
      stepShortLabels: [
        'INSERT básico',
        'DEFAULT y expr.',
        'INSERT IGNORE',
        'LAST_INSERT_ID',
        'Errores comunes',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_9_1_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_9_1_completed',
      nextLesson: {
        label: 'Ir a Lección 9.2 · INSERT múltiples filas',
        to: '/campus/leccion-9-2',
      },
      sections: [
        {
          id: 'insert-basico',
          number: '01',
          title: 'Insertar una fila en MySQL',
          summary: 'INSERT INTO agrega un nuevo registro a la tabla (la C de CRUD).',
          paragraphs: [
            'Siempre conviene listar las columnas explícitamente después del nombre de la tabla para que la sentencia no se rompa si en el futuro se agrega o reordena alguna columna.',
            'Como la columna id es AUTO_INCREMENT, no necesitás incluirla: MySQL asigna automáticamente el siguiente número disponible. En este módulo el simulador ejecuta un sandbox real en memoria: podés correr un INSERT seguido de un SELECT para verificar el cambio.',
          ],
          examples: [
            {
              label: 'Sintaxis general',
              sql: 'INSERT INTO tabla (columna1, columna2, ...)\nVALUES (valor1, valor2, ...);',
            },
            {
              label: 'Insertar y verificar una categoría',
              sql: "INSERT INTO categorias (nombre, descripcion, categoria_padre_id)\nVALUES ('Tablets', 'Tablets y accesorios para tablets', 1);\n\nSELECT * FROM categorias WHERE nombre = 'Tablets';",
            },
          ],
        },
        {
          id: 'insert-default-expresiones',
          number: '02',
          title: 'Valores DEFAULT y expresiones',
          summary: 'Omití columnas opcionales o usá expresiones como NOW() y cálculos.',
          paragraphs: [
            'Las columnas con valor por defecto o que aceptan NULL se pueden omitir en el INSERT, o usar la palabra clave DEFAULT de manera explícita.',
            'También podés pasar expresiones aritméticas o funciones: MySQL las evalúa antes de guardar el resultado.',
          ],
          examples: [
            {
              label: 'Producto con stock explícito',
              sql: "INSERT INTO productos (nombre, precio, stock, categoria_id)\nVALUES ('iPad Air', 699.00, 30, 6);",
            },
            {
              label: 'Pedido con NOW() e IVA',
              sql: "INSERT INTO pedidos (cliente_id, empleado_id, fecha_pedido, estado, total)\nVALUES (1, 4, NOW(), 'pendiente', ROUND(699.00 * 1.21, 2));",
            },
          ],
        },
        {
          id: 'insert-ignore',
          number: '03',
          title: 'INSERT IGNORE y SHOW WARNINGS',
          summary: 'Convierte errores de restricción en advertencias sin frenar la ejecución.',
          paragraphs: [
            'Si intentás insertar un email que ya existe en clientes (columna UNIQUE), MySQL devuelve ERROR 1062. Con INSERT IGNORE la fila se omite, el script continúa y podés inspeccionar la advertencia con SHOW WARNINGS.',
          ],
          examples: [
            {
              label: 'Omitir duplicado y ver advertencia',
              sql: "INSERT IGNORE INTO clientes (nombre, apellidos, email)\nVALUES ('María', 'García López', 'maria.garcia@email.com');\n\nSHOW WARNINGS;",
            },
          ],
          callout: {
            title: 'Usalo con criterio',
            text: 'INSERT IGNORE también ignora errores de NOT NULL y clave foránea, así que revisá siempre SHOW WARNINGS para confirmar qué se omitió.',
            tone: 'warning',
          },
        },
        {
          id: 'last-insert-id',
          number: '04',
          title: 'Obtener el ID con LAST_INSERT_ID()',
          summary: 'Recuperá el último ID autoincremental generado en tu sesión.',
          paragraphs: [
            'Es el patrón clásico para insertar registros padre e hijo: primero insertás el registro principal, consultás LAST_INSERT_ID() y usás ese número como clave foránea.',
          ],
          examples: [
            {
              label: 'Insertar y leer su ID',
              sql: "INSERT INTO categorias (nombre, descripcion)\nVALUES ('Música', 'Instrumentos musicales y sonido');\n\nSELECT LAST_INSERT_ID();",
            },
          ],
        },
        {
          id: 'insert-errores-comunes',
          number: '05',
          title: 'Errores más frecuentes en INSERT',
          summary: 'Conocé los códigos 1062, 1452 y 1048 antes de verlos en producción.',
          paragraphs: [
            'ERROR 1062: valor duplicado en PRIMARY KEY o UNIQUE (ej: email repetido). ERROR 1452: clave foránea inexistente (ej: categoria_id = 999). ERROR 1048: columna NOT NULL sin valor ni DEFAULT.',
          ],
          examples: [],
          callout: {
            title: 'Reiniciar sandbox',
            text: 'En cualquier momento podés apretar "Reiniciar" para volver tienda_mysql a su estado inicial.',
            tone: 'info',
          },
        },
      ],
      challenges: [
        {
          id: 'insert-reto-1',
          number: 1,
          title: 'Reto 1: Insertar la categoría Tablets',
          description:
            "Insertá en categorias la fila ('Tablets', 'Tablets y accesorios', 1) usando las columnas (nombre, descripcion, categoria_padre_id).",
          starterSql: '-- Escribí tu INSERT acá\n',
          conceptualHint:
            'No incluyas la columna id porque es AUTO_INCREMENT.',
          structureSkeleton:
            "INSERT INTO categorias (nombre, descripcion, categoria_padre_id)\nVALUES ('___', '___', ___);",
          solutionSql:
            "INSERT INTO categorias (nombre, descripcion, categoria_padre_id)\nVALUES ('Tablets', 'Tablets y accesorios', 1);",
          validate: validateInsertReto1,
        },
        {
          id: 'insert-reto-2',
          number: 2,
          title: 'Reto 2: Insertar el producto iPad Air',
          description:
            "Insertá en productos el registro ('iPad Air', 699.00, 30, 6) indicando las columnas nombre, precio, stock y categoria_id.",
          starterSql: '-- Escribí tu INSERT acá\n',
          conceptualHint:
            'La categoría 6 (Smartphones) existe en nuestro dataset base.',
          structureSkeleton:
            "INSERT INTO productos (nombre, precio, stock, categoria_id)\nVALUES ('___', ___, ___, ___);",
          solutionSql:
            "INSERT INTO productos (nombre, precio, stock, categoria_id)\nVALUES ('iPad Air', 699.00, 30, 6);",
          validate: validateInsertReto2,
        },
        {
          id: 'insert-reto-3',
          number: 3,
          title: 'Reto 3: INSERT IGNORE con email duplicado',
          description:
            "Usá INSERT IGNORE INTO clientes para intentar insertar ('María', 'García López', 'maria.garcia@email.com') sin que falle por clave duplicada.",
          starterSql: '-- Escribí tu INSERT IGNORE acá\n',
          conceptualHint:
            'Agregá la palabra IGNORE entre INSERT e INTO.',
          structureSkeleton:
            "INSERT ___ INTO clientes (nombre, apellidos, email)\nVALUES ('___', '___', '___');",
          solutionSql:
            "INSERT IGNORE INTO clientes (nombre, apellidos, email)\nVALUES ('María', 'García López', 'maria.garcia@email.com');",
          validate: validateInsertReto3,
        },
      ],
    },
  },
  {
    key: 'insert-multiple',
    path: '/campus/leccion-9-2',
    aliasPath: '/leccion-9-2',
    code: '9.2',
    title: 'Lección 9.2 · INSERT múltiples filas',
    subtitle: 'Cargar lotes de filas en una sola sentencia atómica',
    headerBadge: 'DML Manipulación de Datos · Lección 9.2',
    config: {
      lessonHeaderLabel: 'Lección 9.2 · INSERT múltiples filas',
      moduleSubtitle: 'DML Manipulación de Datos',
      completedTitle: 'Lección 9.2 completada',
      defaultQuery: '-- Insertá múltiples filas separadas por coma acá\n',
      allowDml: true,
      stepShortLabels: [
        'Multi-fila',
        'Datos parciales',
        'Rendimiento',
        'LAST_INSERT_ID',
        'Límites',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_9_2_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_9_2_completed',
      nextLesson: {
        label: 'Ir a Lección 9.3 · UPDATE',
        to: '/campus/leccion-9-3',
      },
      sections: [
        {
          id: 'insert-multi-sintaxis',
          number: '01',
          title: 'Insertar varias filas en un solo viaje',
          summary: 'Separá cada tupla de VALUES con coma: si una falla, ninguna se inserta.',
          paragraphs: [
            'Una sentencia INSERT multi-fila analiza el SQL una sola vez y escribe en lote, logrando mejoras de hasta 10x frente a ejecutar cientos de INSERT individuales.',
            'Además es atómica: sin IGNORE, si la tercera fila viola una restricción, tampoco se insertan las dos primeras.',
          ],
          examples: [
            {
              label: 'Tres subcategorías de Deportes',
              sql: "INSERT INTO categorias (nombre, descripcion, categoria_padre_id) VALUES\n  ('Natación', 'Equipamiento para natación', 4),\n  ('Ciclismo', 'Bicicletas y accesorios', 4),\n  ('Yoga', 'Accesorios para yoga y meditación', 4);\n\nSELECT * FROM categorias WHERE categoria_padre_id = 4;",
            },
          ],
        },
        {
          id: 'insert-multi-parciales',
          number: '02',
          title: 'Filas con datos opcionales (NULL)',
          summary: 'Todas las tuplas deben traer la misma cantidad de columnas.',
          paragraphs: [
            'Si un cliente no tiene teléfono registrado, indicá NULL explícitamente en esa posición para mantener la alineación de columnas en el lote.',
          ],
          examples: [
            {
              label: 'Clientes con teléfono opcional',
              sql: "INSERT INTO clientes (nombre, apellidos, email, telefono, ciudad) VALUES\n  ('Raquel', 'Iglesias Pardo', 'raquel.iglesias@email.com', '612000001', 'Sevilla'),\n  ('Tomás', 'Pardo Crespo', 'tomas.pardo@email.com', NULL, 'Valencia');",
            },
          ],
        },
        {
          id: 'insert-multi-rendimiento',
          number: '03',
          title: 'Por qué rinde mucho más',
          summary: 'Menos round-trips de red, un solo parseo y actualización eficiente de índices.',
          paragraphs: [
            'Para cargas masivas de decenas de miles de registros, la buena práctica es dividir en lotes de entre 1000 y 5000 filas por sentencia.',
          ],
          examples: [],
          callout: {
            title: 'Combiná con INSERT IGNORE',
            text: 'En lotes donde puede haber duplicados, INSERT IGNORE saltea solo las filas repetidas e inserta todas las demás.',
            tone: 'info',
          },
        },
        {
          id: 'insert-multi-last-id',
          number: '04',
          title: 'LAST_INSERT_ID() con múltiples filas',
          summary: 'Devuelve el ID de la PRIMERA fila insertada del lote.',
          paragraphs: [
            'Si insertás 2 filas y MySQL asigna los IDs 11 y 12, LAST_INSERT_ID() devuelve 11. Como los IDs se asignan consecutivos, podés calcular el resto fácilmente.',
          ],
          examples: [
            {
              label: 'Ver primer ID del lote',
              sql: "INSERT INTO categorias (nombre, descripcion) VALUES\n  ('Jardinería', 'Herramientas de jardín'),\n  ('Mascotas', 'Productos para mascotas');\n\nSELECT LAST_INSERT_ID();",
            },
          ],
        },
        {
          id: 'insert-multi-limites',
          number: '05',
          title: 'Consultar el límite max_allowed_packet',
          summary: 'Cada paquete SQL no puede superar el tamaño configurado en el servidor.',
          paragraphs: [
            'Podés consultar el valor actual (normalmente 64 MB = 67108864 bytes) con SHOW VARIABLES LIKE.',
          ],
          examples: [
            {
              label: 'Consultar max_allowed_packet',
              sql: "SHOW VARIABLES LIKE 'max_allowed_packet';",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'insert-multi-reto-1',
          number: 1,
          title: 'Reto 1: Tres subcategorías de Deportes',
          description:
            "En una sola sentencia INSERT INTO categorias (nombre, descripcion, categoria_padre_id), insertá 'Natación', 'Ciclismo' y 'Yoga' bajo categoria_padre_id = 4.",
          starterSql: '-- Escribí un solo INSERT multi-fila\n',
          conceptualHint:
            'Separá cada paréntesis con una coma después de VALUES.',
          structureSkeleton:
            "INSERT INTO categorias (nombre, descripcion, categoria_padre_id) VALUES\n  ('Natación', '___', 4),\n  ('Ciclismo', '___', ___),\n  ('___', '___', 4);",
          solutionSql:
            "INSERT INTO categorias (nombre, descripcion, categoria_padre_id) VALUES\n  ('Natación', 'Equipamiento para natación', 4),\n  ('Ciclismo', 'Bicicletas y accesorios', 4),\n  ('Yoga', 'Accesorios para yoga y meditación', 4);",
          validate: validateInsertMultiReto1,
        },
        {
          id: 'insert-multi-reto-2',
          number: 2,
          title: 'Reto 2: Dos tablets en un lote',
          description:
            "Insertá en una sola sentencia de productos: ('Samsung Galaxy Tab S9', 549.00, 25, 6) y ('Lenovo Tab P12', 349.00, 40, 6).",
          starterSql: '-- Escribí un solo INSERT multi-fila\n',
          conceptualHint:
            'Especificá (nombre, precio, stock, categoria_id).',
          structureSkeleton:
            "INSERT INTO productos (nombre, precio, stock, categoria_id) VALUES\n  ('___', ___, ___, ___),\n  ('___', ___, ___, ___);",
          solutionSql:
            "INSERT INTO productos (nombre, precio, stock, categoria_id) VALUES\n  ('Samsung Galaxy Tab S9', 549.00, 25, 6),\n  ('Lenovo Tab P12', 349.00, 40, 6);",
          validate: validateInsertMultiReto2,
        },
        {
          id: 'insert-multi-reto-3',
          number: 3,
          title: 'Reto 3: Dos clientes con teléfono NULL',
          description:
            "Insertá en clientes a Raquel ('raquel.iglesias@email.com', teléfono '612000001', ciudad 'Sevilla') y Tomás ('tomas.pardo@email.com', teléfono NULL, ciudad 'Valencia') en una sola sentencia.",
          starterSql: '-- Usá NULL explícito para el teléfono de Tomás\n',
          conceptualHint:
            'Escribí NULL sin comillas para que sea un valor nulo real.',
          structureSkeleton:
            "INSERT INTO clientes (nombre, apellidos, email, telefono, ciudad) VALUES\n  ('Raquel', 'Iglesias Pardo', 'raquel.iglesias@email.com', '612000001', 'Sevilla'),\n  ('Tomás', 'Pardo Crespo', '___', ___, 'Valencia');",
          solutionSql:
            "INSERT INTO clientes (nombre, apellidos, email, telefono, ciudad) VALUES\n  ('Raquel', 'Iglesias Pardo', 'raquel.iglesias@email.com', '612000001', 'Sevilla'),\n  ('Tomás', 'Pardo Crespo', 'tomas.pardo@email.com', NULL, 'Valencia');",
          validate: validateInsertMultiReto3,
        },
      ],
    },
  },
  {
    key: 'update',
    path: '/campus/leccion-9-3',
    aliasPath: '/leccion-9-3',
    code: '9.3',
    title: 'Lección 9.3 · UPDATE',
    subtitle: 'Modificar filas existentes con WHERE, expresiones, LIMIT y CASE',
    headerBadge: 'DML Manipulación de Datos · Lección 9.3',
    config: {
      lessonHeaderLabel: 'Lección 9.3 · UPDATE',
      moduleSubtitle: 'DML Manipulación de Datos',
      completedTitle: 'Lección 9.3 completada',
      defaultQuery: '-- Verificá primero con SELECT antes de ejecutar UPDATE\n',
      allowDml: true,
      stepShortLabels: [
        'UPDATE básico',
        'Expresiones',
        'LIMIT',
        'CASE WHEN',
        'Modo seguro',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_9_3_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_9_3_completed',
      nextLesson: {
        label: 'Ir a Lección 9.4 · DELETE',
        to: '/campus/leccion-9-4',
      },
      sections: [
        {
          id: 'update-basico',
          number: '01',
          title: 'Actualizar una o varias columnas',
          summary: 'SET define los nuevos valores y WHERE decide exactamente qué filas cambian.',
          paragraphs: [
            'MySQL distingue entre Rows matched (cuántas filas cumplieron el WHERE) y Changed (cuántas tenían un valor distinto antes del UPDATE).',
          ],
          examples: [
            {
              label: 'Cambiar precio del iPhone 15 Pro',
              sql: 'UPDATE productos\nSET precio = 1199.99\nWHERE id = 1;\n\nSELECT id, nombre, precio FROM productos WHERE id = 1;',
            },
            {
              label: 'Cambiar precio y stock a la vez',
              sql: 'UPDATE productos\nSET precio = 849.99, stock = 70\nWHERE id = 2;',
            },
          ],
          callout: {
            title: 'Nunca te olvides del WHERE',
            text: 'Un UPDATE sin WHERE modifica TODAS las filas de la tabla. Siempre corré primero un SELECT con el mismo WHERE para confirmar.',
            tone: 'warning',
          },
        },
        {
          id: 'update-expresiones',
          number: '02',
          title: 'Actualizar con expresiones',
          summary: 'Podés referenciar el valor actual de la columna (aumentos, descuentos, stock).',
          paragraphs: [
            'MySQL evalúa precio * 1.10 usando el valor vigente de cada fila antes de sobrescribirlo.',
          ],
          examples: [
            {
              label: 'Subir 10% a los Smartphones',
              sql: 'UPDATE productos\nSET precio = precio * 1.10\nWHERE categoria_id = 6;\n\nSELECT nombre, precio FROM productos WHERE categoria_id = 6;',
            },
          ],
        },
        {
          id: 'update-limit',
          number: '03',
          title: 'UPDATE con ORDER BY y LIMIT',
          summary: 'Restringí la actualización a un subconjunto exacto (ej: solo el más caro).',
          paragraphs: [
            'Ordenar descendente y poner LIMIT 1 asegura que el descuento del 10% solo afecte al ASUS ROG Zephyrus.',
          ],
          examples: [
            {
              label: '10% OFF solo al portátil más caro',
              sql: 'UPDATE productos\nSET precio = precio * 0.90\nWHERE categoria_id = 7\nORDER BY precio DESC\nLIMIT 1;\n\nSELECT id, nombre, precio FROM productos WHERE categoria_id = 7 ORDER BY precio DESC;',
            },
          ],
        },
        {
          id: 'update-case',
          number: '04',
          title: 'Actualizaciones condicionales con CASE',
          summary: 'Aplicá reglas distintas por rango de valores en una sola sentencia.',
          paragraphs: [
            'Cada fila evalúa los WHEN en orden y aplica el primer resultado que coincide.',
          ],
          examples: [
            {
              label: 'Aumentos escalonados por precio',
              sql: 'UPDATE productos\nSET precio = CASE\n  WHEN precio < 50 THEN precio * 1.15\n  WHEN precio BETWEEN 50 AND 500 THEN precio * 1.10\n  ELSE precio * 1.05\nEND\nWHERE categoria_id IN (6, 7);',
            },
          ],
        },
        {
          id: 'update-modo-seguro',
          number: '05',
          title: 'Modo seguro: sql_safe_updates',
          summary: 'Evitá desastres activando la protección contra UPDATE sin WHERE.',
          paragraphs: [
            'Con SET sql_safe_updates = 1, MySQL bloquea cualquier UPDATE o DELETE sin cláusula WHERE devolviendo ERROR 1175.',
          ],
          examples: [
            {
              label: 'Activar modo seguro',
              sql: 'SET sql_safe_updates = 1;\n-- Ahora UPDATE productos SET precio = 0; lanzará ERROR 1175',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'update-reto-1',
          number: 1,
          title: 'Reto 1: Actualizar precio del producto 1',
          description:
            'Cambiá el precio del producto con id = 1 a 1199.99 usando UPDATE ... SET ... WHERE.',
          starterSql: '-- Escribí tu UPDATE acá\n',
          conceptualHint: 'Asegurate de filtrar con WHERE id = 1.',
          structureSkeleton:
            'UPDATE productos\nSET precio = ___\nWHERE id = ___;',
          solutionSql:
            'UPDATE productos\nSET precio = 1199.99\nWHERE id = 1;',
          validate: validateUpdateReto1,
        },
        {
          id: 'update-reto-2',
          number: 2,
          title: 'Reto 2: Aumentar 10% los Smartphones',
          description:
            'Aumentá en un 10% el precio (precio * 1.10) únicamente de los productos con categoria_id = 6.',
          starterSql: '-- Escribí tu UPDATE acá\n',
          conceptualHint: 'Multiplicá la columna precio por 1.10 en el SET.',
          structureSkeleton:
            'UPDATE productos\nSET precio = ___ * ___\nWHERE categoria_id = ___;',
          solutionSql:
            'UPDATE productos\nSET precio = precio * 1.10\nWHERE categoria_id = 6;',
          validate: validateUpdateReto2,
        },
        {
          id: 'update-reto-3',
          number: 3,
          title: 'Reto 3: Descuento al portátil más caro',
          description:
            'Aplicá un descuento del 10% (precio * 0.90) únicamente al producto más caro de categoria_id = 7 usando ORDER BY precio DESC LIMIT 1.',
          starterSql: '-- Escribí tu UPDATE con ORDER BY y LIMIT 1\n',
          conceptualHint: 'Combiná WHERE categoria_id = 7, ORDER BY precio DESC y LIMIT 1.',
          structureSkeleton:
            'UPDATE productos\nSET precio = precio * ___\nWHERE categoria_id = ___\nORDER BY ___ DESC\nLIMIT ___;',
          solutionSql:
            'UPDATE productos\nSET precio = precio * 0.90\nWHERE categoria_id = 7\nORDER BY precio DESC\nLIMIT 1;',
          validate: validateUpdateReto3,
        },
      ],
    },
  },
  {
    key: 'delete',
    path: '/campus/leccion-9-4',
    aliasPath: '/leccion-9-4',
    code: '9.4',
    title: 'Lección 9.4 · DELETE',
    subtitle: 'Eliminar filas selectivamente respetando claves foráneas',
    headerBadge: 'DML Manipulación de Datos · Lección 9.4',
    config: {
      lessonHeaderLabel: 'Lección 9.4 · DELETE',
      moduleSubtitle: 'DML Manipulación de Datos',
      completedTitle: 'Lección 9.4 completada',
      defaultQuery: '-- Probá siempre SELECT con el mismo WHERE antes de DELETE\n',
      allowDml: true,
      stepShortLabels: [
        'DELETE básico',
        'WHERE compuesto',
        'ORDER BY / LIMIT',
        'Claves foráneas',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_9_4_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_9_4_completed',
      nextLesson: {
        label: 'Ir a Lección 9.5 · REPLACE',
        to: '/campus/leccion-9-5',
      },
      sections: [
        {
          id: 'delete-basico',
          number: '01',
          title: 'Eliminar filas con DELETE FROM',
          summary: 'Sin WHERE elimina todas las filas, manteniendo estructura y AUTO_INCREMENT.',
          paragraphs: [
            'DELETE es una operación DML: a diferencia de TRUNCATE, permite filtrar qué filas borrar y se puede deshacer dentro de una transacción con ROLLBACK.',
          ],
          examples: [
            {
              label: 'Eliminar el pedido cancelado 10',
              sql: 'DELETE FROM pedidos\nWHERE id = 10;\n\nSELECT id, estado, total FROM pedidos;',
            },
          ],
          callout: {
            title: 'Regla de oro antes de borrar',
            text: 'Corré primero un SELECT con el mismo WHERE para confirmar exactamente qué registros vas a eliminar.',
            tone: 'warning',
          },
        },
        {
          id: 'delete-where-compuesto',
          number: '02',
          title: 'DELETE con WHERE compuesto',
          summary: 'Combiná AND, OR y fechas para borrados precisos.',
          paragraphs: [
            'Podés apuntar exactamente a pedidos viejos o de bajo importe sin afectar los demás registros.',
          ],
          examples: [
            {
              label: 'Pedidos pendientes menores a 50',
              sql: "DELETE FROM pedidos\nWHERE estado = 'pendiente'\n  AND total < 50;",
            },
          ],
        },
        {
          id: 'delete-limit',
          number: '03',
          title: 'DELETE con ORDER BY y LIMIT',
          summary: 'Ideal para eliminar en lotes controlados o solo el registro extremo.',
          paragraphs: [
            'Ordenando por precio ASC y poniendo LIMIT 1 eliminás solo el artículo más económico del catálogo.',
          ],
          examples: [
            {
              label: 'Eliminar solo el producto más barato',
              sql: 'DELETE FROM productos\nORDER BY precio ASC\nLIMIT 1;',
            },
          ],
        },
        {
          id: 'delete-fk',
          number: '04',
          title: 'Protección de integridad: ERROR 1451',
          summary: 'ON DELETE RESTRICT impide borrar padres que todavía tienen registros hijos.',
          paragraphs: [
            'En nuestro simulador, intentar borrar la categoría 6 (Smartphones) falla porque hay 4 productos referenciándola.',
            'En bases con ON DELETE CASCADE (por ejemplo, detalle_pedidos respecto a pedidos), borrar el padre elimina automáticamente las líneas hijas.',
          ],
          examples: [
            {
              label: 'Intentar borrar categoría con productos (ERROR 1451)',
              sql: 'DELETE FROM categorias WHERE id = 6;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'delete-reto-1',
          number: 1,
          title: 'Reto 1: Eliminar el pedido 10',
          description:
            'Eliminá únicamente el pedido con id = 10 de la tabla pedidos.',
          starterSql: '-- Escribí tu DELETE acá\n',
          conceptualHint: 'Usá DELETE FROM pedidos WHERE id = 10;',
          structureSkeleton: 'DELETE FROM ___\nWHERE id = ___;',
          solutionSql: 'DELETE FROM pedidos\nWHERE id = 10;',
          validate: validateDeleteReto1,
        },
        {
          id: 'delete-reto-2',
          number: 2,
          title: 'Reto 2: Borrado con condición compuesta',
          description:
            "Eliminá de pedidos únicamente los registros con estado = 'pendiente' AND total < 50.",
          starterSql: '-- Escribí tu DELETE con AND acá\n',
          conceptualHint: 'Combiná ambas condiciones en el WHERE usando AND.',
          structureSkeleton:
            "DELETE FROM pedidos\nWHERE estado = '___'\n  AND total < ___;",
          solutionSql:
            "DELETE FROM pedidos\nWHERE estado = 'pendiente'\n  AND total < 50;",
          validate: validateDeleteReto2,
        },
        {
          id: 'delete-reto-3',
          number: 3,
          title: 'Reto 3: Eliminar el producto más barato',
          description:
            'Eliminá exactamente 1 fila de productos correspondiente al precio más bajo usando ORDER BY precio ASC LIMIT 1.',
          starterSql: '-- Escribí tu DELETE con ORDER BY y LIMIT acá\n',
          conceptualHint: 'No necesitás WHERE: ordená por precio ASC y limitá a 1.',
          structureSkeleton:
            'DELETE FROM productos\nORDER BY ___ ASC\nLIMIT ___;',
          solutionSql:
            'DELETE FROM productos\nORDER BY precio ASC\nLIMIT 1;',
          validate: validateDeleteReto3,
        },
      ],
    },
  },
  {
    key: 'replace',
    path: '/campus/leccion-9-5',
    aliasPath: '/leccion-9-5',
    code: '9.5',
    title: 'Lección 9.5 · REPLACE',
    subtitle: 'Insertar o reemplazar (DELETE + INSERT) ante claves duplicadas',
    headerBadge: 'DML Manipulación de Datos · Lección 9.5',
    config: {
      lessonHeaderLabel: 'Lección 9.5 · REPLACE',
      moduleSubtitle: 'DML Manipulación de Datos',
      completedTitle: 'Lección 9.5 completada',
      defaultQuery: '-- Probá REPLACE INTO sobre una clave existente y sobre una nueva\n',
      allowDml: true,
      stepShortLabels: [
        'Cómo funciona',
        'Vs ON DUPLICATE',
        'Riesgo CASCADE',
        'Cuándo usarlo',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_9_5_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_9_5_completed',
      nextLesson: {
        label: 'Ir a Lección 9.6 · TRUNCATE TABLE',
        to: '/campus/leccion-9-6',
      },
      sections: [
        {
          id: 'replace-basico',
          number: '01',
          title: 'Cómo funciona REPLACE INTO',
          summary: 'Si la clave PRIMARY o UNIQUE ya existe, borra la fila vieja e inserta la nueva.',
          paragraphs: [
            'Por eso cuando reemplaza una fila existente MySQL informa "2 rows affected" (1 eliminada + 1 insertada). Si la fila no existía, informa "1 row affected" igual que un INSERT.',
          ],
          examples: [
            {
              label: 'Reemplazar categoría 10',
              sql: "REPLACE INTO categorias (id, nombre, descripcion, categoria_padre_id)\nVALUES (10, 'Muebles de oficina', 'Escritorios y sillas', 3);\n\nSELECT * FROM categorias WHERE id = 10;",
            },
          ],
        },
        {
          id: 'replace-vs-on-dup',
          number: '02',
          title: 'REPLACE vs INSERT ... ON DUPLICATE KEY',
          summary: 'REPLACE destruye y recrea; ON DUPLICATE KEY actualiza en el lugar.',
          paragraphs: [
            'Con REPLACE las columnas no especificadas se reinician a su valor DEFAULT, cambian los IDs autoincrementales y se disparan triggers de DELETE + INSERT.',
            'ON DUPLICATE KEY UPDATE conserva el ID original y las columnas que no mencionás.',
          ],
          examples: [
            {
              label: 'Sintaxis comparada',
              sql: "-- REPLACE elimina y recrea\nREPLACE INTO categorias (id, nombre, categoria_padre_id)\nVALUES (10, 'Muebles', 3);",
            },
          ],
        },
        {
          id: 'replace-cascade',
          number: '03',
          title: 'El peligro del ON DELETE CASCADE',
          summary: 'El DELETE implícito de REPLACE puede borrar filas hijas relacionadas.',
          paragraphs: [
            'Si una tabla padre tiene hijos con ON DELETE CASCADE (por ejemplo, reseñas de un producto), hacer REPLACE sobre el padre borra todas sus reseñas permanentemente.',
          ],
          examples: [],
          callout: {
            title: 'Preferí ON DUPLICATE KEY UPDATE',
            text: 'En tablas relacionadas evitá REPLACE: usalo solo en tablas simples de configuración o caché sin claves foráneas.',
            tone: 'warning',
          },
        },
        {
          id: 'replace-cuando-usar',
          number: '04',
          title: '¿Cuándo conviene usar REPLACE?',
          summary: 'En tablas simples sin dependencias donde querés sustituir la fila entera.',
          paragraphs: [
            'Cuando insertás un registro cuya clave todavía no existe, se comporta exactamente igual a INSERT y devuelve 1 row affected.',
          ],
          examples: [
            {
              label: 'REPLACE sin conflicto (1 row affected)',
              sql: "REPLACE INTO clientes (nombre, apellidos, email, ciudad)\nVALUES ('Sofía', 'Núñez', 'sofia.nuevo@email.com', 'Córdoba');",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'replace-reto-1',
          number: 1,
          title: 'Reto 1: Reemplazar la categoría 10',
          description:
            "Usá REPLACE INTO categorias (id, nombre, descripcion, categoria_padre_id) para reemplazar el id 10 por ('Muebles de oficina', 'Escritorios y sillas', 3).",
          starterSql: '-- Escribí tu REPLACE INTO acá\n',
          conceptualHint: 'Incluí id = 10 para que REPLACE detecte el conflicto con la fila existente.',
          structureSkeleton:
            "REPLACE INTO categorias (id, nombre, descripcion, categoria_padre_id)\nVALUES (10, '___', '___', ___);",
          solutionSql:
            "REPLACE INTO categorias (id, nombre, descripcion, categoria_padre_id)\nVALUES (10, 'Muebles de oficina', 'Escritorios y sillas', 3);",
          validate: validateReplaceReto1,
        },
        {
          id: 'replace-reto-2',
          number: 2,
          title: 'Reto 2: Reemplazar el producto 11',
          description:
            "Usá REPLACE INTO productos para reemplazar el id 11 por ('Camiseta algodón premium', 29.99, 400, 9).",
          starterSql: '-- Escribí tu REPLACE INTO acá\n',
          conceptualHint: 'Especificá las 5 columnas (id, nombre, precio, stock, categoria_id).',
          structureSkeleton:
            "REPLACE INTO productos (id, nombre, precio, stock, categoria_id)\nVALUES (___, '___', ___, ___, ___);",
          solutionSql:
            "REPLACE INTO productos (id, nombre, precio, stock, categoria_id)\nVALUES (11, 'Camiseta algodón premium', 29.99, 400, 9);",
          validate: validateReplaceReto2,
        },
        {
          id: 'replace-reto-3',
          number: 3,
          title: 'Reto 3: REPLACE sobre una fila nueva',
          description:
            "Insertá un cliente nuevo con email 'sofia.nuevo@email.com' usando REPLACE INTO clientes y verificá que informa 1 row affected.",
          starterSql: '-- Escribí tu REPLACE INTO acá\n',
          conceptualHint: 'Incluí nombre, apellidos, email y ciudad.',
          structureSkeleton:
            "REPLACE INTO clientes (nombre, apellidos, email, ciudad)\nVALUES ('___', '___', 'sofia.nuevo@email.com', '___');",
          solutionSql:
            "REPLACE INTO clientes (nombre, apellidos, email, ciudad)\nVALUES ('Sofía', 'Núñez', 'sofia.nuevo@email.com', 'Córdoba');",
          validate: validateReplaceReto3,
        },
      ],
    },
  },
  {
    key: 'truncate',
    path: '/campus/leccion-9-6',
    aliasPath: '/leccion-9-6',
    code: '9.6',
    title: 'Lección 9.6 · TRUNCATE TABLE',
    subtitle: 'Vaciar tablas rápido y reiniciar el contador AUTO_INCREMENT',
    headerBadge: 'DML Manipulación de Datos · Lección 9.6',
    config: {
      lessonHeaderLabel: 'Lección 9.6 · TRUNCATE TABLE',
      moduleSubtitle: 'DML Manipulación de Datos',
      completedTitle: 'Lección 9.6 completada',
      defaultQuery: '-- Creá una tabla temporal, cargá filas y probá TRUNCATE TABLE\n',
      allowDml: true,
      stepShortLabels: [
        'Ejemplo práctico',
        'TRUNCATE vs DELETE',
        'Claves foráneas',
        'Cuándo usar / Limpiar',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_9_6_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_9_6_completed',
      nextLesson: {
        label: 'Ir a Lección 10.1 · CREATE TABLE',
        to: '/campus/leccion-10-1',
      },
      sections: [
        {
          id: 'truncate-ejemplo',
          number: '01',
          title: 'Vaciar una tabla al instante',
          summary: 'TRUNCATE descarta los datos y recrea la estructura vacía.',
          paragraphs: [
            'La palabra TABLE es opcional, pero escribir TRUNCATE TABLE deja la intención más clara. Como es una operación DDL, hace COMMIT implícito y no admite WHERE.',
          ],
          examples: [
            {
              label: 'Crear, poblar y vaciar log_temporal',
              sql: "CREATE TABLE log_temporal (\n  id INT AUTO_INCREMENT PRIMARY KEY,\n  mensaje VARCHAR(200),\n  fecha DATETIME DEFAULT CURRENT_TIMESTAMP\n);\n\nINSERT INTO log_temporal (mensaje) VALUES\n  ('Inicio del proceso'),\n  ('Procesando datos'),\n  ('Fin del proceso');\n\nTRUNCATE TABLE log_temporal;\n\nSELECT COUNT(*) AS total FROM log_temporal;",
            },
          ],
        },
        {
          id: 'truncate-vs-delete',
          number: '02',
          title: 'TRUNCATE vs DELETE',
          summary: 'Velocidad, reinicio de AUTO_INCREMENT, transacciones y triggers.',
          paragraphs: [
            'TRUNCATE reinicia el contador AUTO_INCREMENT a 1, no activa triggers, no acepta WHERE y no se puede revertir con ROLLBACK.',
            'DELETE borra fila por fila, conserva el AUTO_INCREMENT, dispara triggers, acepta WHERE y se puede deshacer en una transacción.',
          ],
          examples: [
            {
              label: 'Comprobar que el ID vuelve a 1',
              sql: "CREATE TABLE log_temporal (\n  id INT AUTO_INCREMENT PRIMARY KEY,\n  mensaje VARCHAR(200)\n);\nINSERT INTO log_temporal (mensaje) VALUES ('Uno'), ('Dos');\nTRUNCATE TABLE log_temporal;\nINSERT INTO log_temporal (mensaje) VALUES ('Después de TRUNCATE');\nSELECT * FROM log_temporal;",
            },
          ],
        },
        {
          id: 'truncate-fk',
          number: '03',
          title: 'Restricciones con claves foráneas (ERROR 1701)',
          summary: 'MySQL bloquea TRUNCATE sobre tablas referenciadas por otra tabla.',
          paragraphs: [
            'Como pedidos referencia a clientes, ejecutar TRUNCATE TABLE clientes devuelve ERROR 1701 incluso si pedidos estuviera vacía.',
          ],
          examples: [
            {
              label: 'Probar restricción FK',
              sql: 'TRUNCATE TABLE clientes;',
            },
          ],
          callout: {
            title: 'Cuidado con FOREIGN_KEY_CHECKS = 0',
            text: 'Desactivar el chequeo permite truncar rápido, pero si quedan filas en tablas hijas vas a generar registros huérfanos.',
            tone: 'warning',
          },
        },
        {
          id: 'truncate-limpiar',
          number: '04',
          title: 'Cuándo usar TRUNCATE y cómo limpiar',
          summary: 'Perfecto para logs, staging y cachés temporales.',
          paragraphs: [
            'Cuando terminás de usar una tabla temporal podés eliminarla completamente con DROP TABLE IF EXISTS.',
          ],
          examples: [
            {
              label: 'Eliminar tabla temporal',
              sql: 'DROP TABLE IF EXISTS log_temporal;',
            },
          ],
          callout: {
            title: 'Fin de DML Manipulación de Datos',
            text: 'Ya completaste INSERT, INSERT multi-fila, UPDATE, DELETE, REPLACE y TRUNCATE TABLE en un entorno real.',
            tone: 'info',
          },
        },
      ],
      challenges: [
        {
          id: 'truncate-reto-1',
          number: 1,
          title: 'Reto 1: Crear, cargar y truncar log_temporal',
          description:
            "En un mismo bloque: creá log_temporal (id INT AUTO_INCREMENT PRIMARY KEY, mensaje VARCHAR(200)), insertá al menos una fila y vaciala con TRUNCATE TABLE log_temporal;.",
          starterSql: '-- Escribí las 3 sentencias separadas por punto y coma\n',
          conceptualHint:
            'CREATE TABLE ...; INSERT INTO log_temporal ...; TRUNCATE TABLE log_temporal;',
          structureSkeleton:
            "CREATE TABLE log_temporal (\n  id INT AUTO_INCREMENT PRIMARY KEY,\n  mensaje VARCHAR(200)\n);\nINSERT INTO log_temporal (mensaje) VALUES ('___');\n___ TABLE log_temporal;",
          solutionSql:
            "CREATE TABLE log_temporal (\n  id INT AUTO_INCREMENT PRIMARY KEY,\n  mensaje VARCHAR(200)\n);\nINSERT INTO log_temporal (mensaje) VALUES ('Inicio');\nTRUNCATE TABLE log_temporal;",
          validate: validateTruncateReto1,
        },
        {
          id: 'truncate-reto-2',
          number: 2,
          title: 'Reto 2: Verificar que AUTO_INCREMENT vuelve a 1',
          description:
            "Creá log_temporal, insertá filas ('A') y ('B'), ejecutá TRUNCATE TABLE log_temporal; e insertá una única fila nueva para comprobar que recibe id = 1.",
          starterSql: '-- Verificá que el nuevo registro vuelva a tener id = 1\n',
          conceptualHint:
            'Ejecutá INSERT después de TRUNCATE y consultá con SELECT * FROM log_temporal;.',
          structureSkeleton:
            "CREATE TABLE log_temporal (id INT AUTO_INCREMENT PRIMARY KEY, mensaje VARCHAR(200));\nINSERT INTO log_temporal (mensaje) VALUES ('A'), ('B');\n___ TABLE log_temporal;\nINSERT INTO log_temporal (mensaje) VALUES ('___');\nSELECT * FROM log_temporal;",
          solutionSql:
            "CREATE TABLE log_temporal (id INT AUTO_INCREMENT PRIMARY KEY, mensaje VARCHAR(200));\nINSERT INTO log_temporal (mensaje) VALUES ('A'), ('B');\nTRUNCATE TABLE log_temporal;\nINSERT INTO log_temporal (mensaje) VALUES ('Después');\nSELECT * FROM log_temporal;",
          validate: validateTruncateReto2,
        },
        {
          id: 'truncate-reto-3',
          number: 3,
          title: 'Reto 3: Limpiar con DROP TABLE IF EXISTS',
          description:
            'Eliminá de forma segura la tabla log_temporal usando DROP TABLE IF EXISTS log_temporal;.',
          starterSql: '-- Escribí tu DROP TABLE IF EXISTS acá\n',
          conceptualHint: 'Usá IF EXISTS para que no falle aunque la tabla no exista.',
          structureSkeleton: 'DROP TABLE ___ log_temporal;',
          solutionSql: 'DROP TABLE IF EXISTS log_temporal;',
          validate: validateTruncateReto3,
        },
      ],
    },
  },
];

export function getDmlLesson(key: DmlLessonKey): DmlLessonMeta {
  const found = DML_LESSONS.find((l) => l.key === key);
  if (!found) {
    throw new Error(`DML lesson not found: ${key}`);
  }
  return found;
}
