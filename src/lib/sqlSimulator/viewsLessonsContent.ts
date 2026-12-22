import type { SqlWorkbenchLessonConfig } from '../../components/lessons/SqlWorkbenchLesson';
import {
  validateAlgorithmsReto1,
  validateAlgorithmsReto2,
  validateAlgorithmsReto3,
  validateAlterViewReto1,
  validateAlterViewReto2,
  validateAlterViewReto3,
  validateCreateViewReto1,
  validateCreateViewReto2,
  validateCreateViewReto3,
  validateDropViewReto1,
  validateDropViewReto2,
  validateDropViewReto3,
  validateRenameViewReto1,
  validateRenameViewReto2,
  validateRenameViewReto3,
  validateUpdatableReto1,
  validateUpdatableReto2,
  validateUpdatableReto3,
  validateViewsIntroReto1,
  validateViewsIntroReto2,
  validateViewsIntroReto3,
} from './viewsValidators';

export type ViewsLessonKey =
  | 'intro'
  | 'create-view'
  | 'updatable'
  | 'algorithms'
  | 'alter-view'
  | 'rename-view'
  | 'drop-view';

export interface ViewsLessonMeta {
  key: ViewsLessonKey;
  path: string;
  aliasPath: string;
  code: string;
  title: string;
  subtitle: string;
  headerBadge: string;
  config: SqlWorkbenchLessonConfig;
}

export const VIEWS_LESSONS: ViewsLessonMeta[] = [
  {
    key: 'intro',
    path: '/campus/leccion-12-0',
    aliasPath: '/leccion-12-0',
    code: '12.0',
    title: 'Lección 12.0 · Introducción a las vistas',
    subtitle: 'Qué es una vista, para qué sirve y mapa completo del módulo',
    headerBadge: 'Vistas · Lección 12.0',
    config: {
      lessonHeaderLabel: 'Lección 12.0 · Introducción a las vistas',
      moduleSubtitle: 'Vistas en MySQL',
      completedTitle: 'Lección 12.0 completada',
      allowDml: true,
      defaultQuery:
        '-- Creá tu primera tabla virtual y consultala como una tabla real\n',
      stepShortLabels: [
        'Qué es una vista',
        'Para qué sirven',
        'Tabla vs Vista',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_12_0_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_12_0_completed',
      nextLesson: {
        label: 'Ir a Lección 12.1 · CREATE VIEW',
        to: '/campus/leccion-12-1',
      },
      sections: [
        {
          id: 'views-intro-que-es',
          number: '01',
          title: '¿Qué es una vista en SQL?',
          summary:
            'Una vista es una tabla virtual basada en el resultado de una consulta SELECT: no guarda datos propios, guarda la consulta.',
          paragraphs: [
            'Cuando hacés SELECT sobre una vista, MySQL ejecuta la consulta subyacente en ese mismo instante y te devuelve los resultados actualizados de las tablas reales.',
            'Pensala como una "ventana guardada" o un "acceso directo" con nombre propio sobre tus datos: si cambia un precio o se agrega un cliente en la tabla original, la vista refleja ese cambio automáticamente.',
          ],
          examples: [
            {
              label: 'Tu primera vista sobre productos',
              sql: 'CREATE VIEW v_catalogo_basico AS\nSELECT id, nombre, precio\nFROM productos\nWHERE stock > 0;\n\nSELECT * FROM v_catalogo_basico LIMIT 5;',
            },
          ],
        },
        {
          id: 'views-intro-para-que',
          number: '02',
          title: '¿Para qué sirven en proyectos reales?',
          summary:
            'Las vistas simplifican consultas repetitivas, protegen columnas sensibles y centralizan reglas de negocio.',
          paragraphs: [
            '1. Simplicidad: en vez de escribir cinco JOINs cada vez que necesitás un reporte, consultás SELECT * FROM v_resumen_pedidos.',
            '2. Reutilización: reportes, paneles de BI y distintas aplicaciones comparten exactamente la misma definición.',
            '3. Seguridad: podés dar acceso a una vista de clientes sin exponer columnas privadas como telefono o email.',
            '4. Consistencia y compatibilidad: si una tabla cambia de estructura, actualizás la vista en un solo lugar sin romper todas las consultas existentes.',
          ],
          examples: [
            {
              label: 'Ocultar datos sensibles con una vista pública',
              sql: 'CREATE VIEW v_clientes_publico AS\nSELECT id, nombre, ciudad\nFROM clientes;\n\nSELECT * FROM v_clientes_publico;',
            },
          ],
        },
        {
          id: 'views-intro-tabla-vs-vista',
          number: '03',
          title: 'Tabla física vs Vista y recorrido del módulo',
          summary:
            'Una tabla ocupa espacio con filas reales; una vista solo almacena la definición SELECT y se evalúa al consultarla.',
          paragraphs: [
            'En este módulo vamos a recorrer el ciclo de vida completo de una vista en MySQL:',
            '• 12.1 CREATE VIEW: crear vistas simples, con JOIN y con GROUP BY.\n• 12.2 Vistas actualizables: cuándo podés ejecutar INSERT, UPDATE o DELETE sobre una vista y qué hace WITH CHECK OPTION.\n• 12.3 Algoritmos de procesamiento: cómo elige MySQL entre MERGE, TEMPTABLE y UNDEFINED.\n• 12.4 ALTER VIEW: modificar definiciones con ALTER VIEW y CREATE OR REPLACE VIEW.\n• 12.5 RENAME VIEW: por qué MySQL usa RENAME TABLE para renombrar vistas.\n• 12.6 DROP VIEW: eliminar vistas de forma segura y qué pasa con las vistas dependientes.',
          ],
          examples: [
            {
              label: 'Ver qué objetos son tablas y cuáles son vistas',
              sql: "CREATE VIEW v_productos_caros AS\nSELECT nombre, precio FROM productos WHERE precio > 500;\n\nSHOW FULL TABLES;",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'views-intro-reto-1',
          number: 1,
          title: 'Reto 1: Crear tu primera vista simple',
          description:
            'Creá la vista v_productos_simples que devuelva nombre y precio de todos los registros de productos.',
          starterSql: '-- Creá una vista sobre productos\n',
          conceptualHint:
            'Usá CREATE VIEW v_productos_simples AS SELECT nombre, precio FROM productos;',
          structureSkeleton:
            'CREATE VIEW ___ AS\nSELECT nombre, precio\nFROM productos;',
          solutionSql:
            'CREATE VIEW v_productos_simples AS\nSELECT nombre, precio\nFROM productos;',
          validate: validateViewsIntroReto1,
        },
        {
          id: 'views-intro-reto-2',
          number: 2,
          title: 'Reto 2: Crear y consultar v_clientes_ciudad',
          description:
            'Creá la vista v_clientes_ciudad con nombre y ciudad desde clientes, y luego consultala con SELECT * FROM v_clientes_ciudad;.',
          starterSql:
            '-- Podés escribir ambas sentencias separadas por punto y coma\n',
          conceptualHint:
            'Primero CREATE VIEW v_clientes_ciudad AS SELECT nombre, ciudad FROM clientes; y después SELECT * FROM v_clientes_ciudad;',
          structureSkeleton:
            'CREATE VIEW v_clientes_ciudad AS\nSELECT nombre, ciudad\nFROM clientes;\n\nSELECT * FROM ___;',
          solutionSql:
            'CREATE VIEW v_clientes_ciudad AS\nSELECT nombre, ciudad\nFROM clientes;\n\nSELECT * FROM v_clientes_ciudad;',
          validate: validateViewsIntroReto2,
        },
        {
          id: 'views-intro-reto-3',
          number: 3,
          title: 'Reto 3: Listar solo las vistas',
          description:
            "Creá una vista de prueba y listá únicamente los objetos de tipo VIEW usando SHOW FULL TABLES WHERE Table_type = 'VIEW';.",
          starterSql:
            'CREATE VIEW v_productos_simples AS\nSELECT nombre, precio FROM productos;\n\n-- Listá solo las vistas\n',
          conceptualHint:
            "Agregá SHOW FULL TABLES WHERE Table_type = 'VIEW'; al final.",
          structureSkeleton:
            "CREATE VIEW v_productos_simples AS\nSELECT nombre, precio FROM productos;\n\nSHOW FULL TABLES WHERE Table_type = '___';",
          solutionSql:
            "CREATE VIEW v_productos_simples AS\nSELECT nombre, precio FROM productos;\n\nSHOW FULL TABLES WHERE Table_type = 'VIEW';",
          validate: validateViewsIntroReto3,
        },
      ],
    },
  },
  {
    key: 'create-view',
    path: '/campus/leccion-12-1',
    aliasPath: '/leccion-12-1',
    code: '12.1',
    title: 'Lección 12.1 · CREATE VIEW',
    subtitle: 'Vistas con JOIN, GROUP BY, ventajas, inspección y limpieza',
    headerBadge: 'Vistas · Lección 12.1',
    config: {
      lessonHeaderLabel: 'Lección 12.1 · CREATE VIEW',
      moduleSubtitle: 'Vistas en MySQL',
      completedTitle: 'Lección 12.1 completada',
      allowDml: true,
      defaultQuery:
        '-- Creá vistas reutilizables sobre tienda_mysql\n',
      stepShortLabels: [
        'Sintaxis y ejemplo',
        'Vistas con JOIN/GROUP',
        'Usar e inspeccionar',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_12_1_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_12_1_completed',
      nextLesson: {
        label: 'Ir a Lección 12.2 · Vistas actualizables',
        to: '/campus/leccion-12-2',
      },
      sections: [
        {
          id: 'create-view-basico',
          number: '01',
          title: 'Sintaxis y ejemplo básico',
          summary:
            'CREATE VIEW guarda una consulta SELECT bajo un nombre que después podés usar en FROM, WHERE, ORDER BY y JOIN.',
          paragraphs: [
            'Por convención, muchos equipos anteponen el prefijo v_ a los nombres de vistas (por ejemplo v_productos_con_stock) para distinguirlas visualmente de las tablas físicas.',
            'Nota sobre el dataset: en tienda_mysql practicamos con las 5 tablas reales (categorias, productos, clientes, empleados y pedidos).',
          ],
          examples: [
            {
              label: 'Vista de productos con su categoría',
              sql: 'CREATE VIEW v_productos_con_stock AS\nSELECT p.id, p.nombre, p.precio, p.stock, c.nombre AS categoria\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nWHERE p.stock > 0;\n\nSELECT * FROM v_productos_con_stock WHERE precio > 500;',
            },
          ],
        },
        {
          id: 'create-view-complejas',
          number: '02',
          title: 'Vistas con JOINs y agregaciones',
          summary:
            'Podés encapsular consultas con múltiples JOIN, CONCAT, COUNT, SUM o GROUP BY.',
          paragraphs: [
            'Cuando una consulta de negocio se repite en distintos reportes, guardarla como vista garantiza que todos calculen los mismos totales con la misma lógica.',
          ],
          examples: [
            {
              label: 'Resumen de pedidos con cliente y empleado',
              sql: "CREATE VIEW v_resumen_pedidos AS\nSELECT\n  p.id AS pedido_id,\n  CONCAT(c.nombre, ' ', c.apellidos) AS cliente,\n  CONCAT(e.nombre, ' ', e.apellidos) AS empleado,\n  p.fecha_pedido,\n  p.estado,\n  p.total\nFROM pedidos p\nJOIN clientes c ON p.cliente_id = c.id\nLEFT JOIN empleados e ON p.empleado_id = e.id;\n\nSELECT pedido_id, cliente, estado, total\nFROM v_resumen_pedidos\nORDER BY pedido_id DESC\nLIMIT 5;",
            },
            {
              label: 'Estadísticas por categoría',
              sql: 'CREATE VIEW v_stats_categoria AS\nSELECT\n  c.nombre AS categoria,\n  COUNT(p.id) AS cantidad_productos,\n  ROUND(AVG(p.precio), 2) AS precio_promedio,\n  SUM(p.stock) AS stock_total\nFROM categorias c\nJOIN productos p ON p.categoria_id = c.id\nGROUP BY c.id, c.nombre;\n\nSELECT * FROM v_stats_categoria ORDER BY stock_total DESC;',
            },
          ],
        },
        {
          id: 'create-view-inspeccion',
          number: '03',
          title: 'Vistas en JOINs, inspección y limpieza',
          summary:
            'Las vistas se combinan con tablas normales en JOIN, se listan con SHOW FULL TABLES y se inspeccionan con SHOW CREATE VIEW.',
          paragraphs: [
            'Ventajas principales: Simplicidad (un nombre corto para consultas largas), Reutilización (una vista en múltiples reportes), Seguridad (ocultar columnas), Consistencia (lógica centralizada) y Compatibilidad (aislar cambios de esquema).',
          ],
          examples: [
            {
              label: 'JOIN entre una vista y una tabla real',
              sql: 'CREATE VIEW v_productos_caros AS\nSELECT id, nombre, precio FROM productos WHERE precio > 500;\n\nSELECT v.nombre, v.precio, c.nombre AS categoria\nFROM v_productos_caros v\nJOIN productos p ON v.id = p.id\nJOIN categorias c ON p.categoria_id = c.id\nORDER BY v.precio DESC;',
            },
            {
              label: 'Inspeccionar definición y limpiar',
              sql: "CREATE VIEW v_productos_activos AS\nSELECT id, nombre, precio FROM productos WHERE stock > 0;\n\nSHOW FULL TABLES WHERE Table_type = 'VIEW';\nSHOW CREATE VIEW v_productos_activos;",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'create-view-reto-1',
          number: 1,
          title: 'Reto 1: Vista v_productos_categoria',
          description:
            'Creá la vista v_productos_categoria uniendo productos y categorias con JOIN, mostrando p.id, p.nombre, p.precio y c.nombre AS categoria.',
          starterSql: '-- Usá CREATE VIEW y JOIN\n',
          conceptualHint:
            'Uní productos p con categorias c ON p.categoria_id = c.id.',
          structureSkeleton:
            'CREATE VIEW v_productos_categoria AS\nSELECT p.id, p.nombre, p.precio, c.nombre AS categoria\nFROM productos p\nJOIN ___ c ON p.categoria_id = c.id;',
          solutionSql:
            'CREATE VIEW v_productos_categoria AS\nSELECT p.id, p.nombre, p.precio, c.nombre AS categoria\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id;',
          validate: validateCreateViewReto1,
        },
        {
          id: 'create-view-reto-2',
          number: 2,
          title: 'Reto 2: Vista v_resumen_pedidos',
          description:
            "Creá la vista v_resumen_pedidos uniendo pedidos y clientes, devolviendo p.id, CONCAT(c.nombre, ' ', c.apellidos) AS cliente, p.estado y p.total.",
          starterSql: '-- Encapsulá el JOIN de pedidos y clientes\n',
          conceptualHint:
            "Usá CONCAT(c.nombre, ' ', c.apellidos) AS cliente con JOIN clientes c ON p.cliente_id = c.id.",
          structureSkeleton:
            "CREATE VIEW v_resumen_pedidos AS\nSELECT p.id, CONCAT(c.nombre, ' ', c.apellidos) AS cliente, p.estado, p.total\nFROM pedidos p\nJOIN clientes c ON p.cliente_id = c.id;",
          solutionSql:
            "CREATE VIEW v_resumen_pedidos AS\nSELECT p.id, CONCAT(c.nombre, ' ', c.apellidos) AS cliente, p.estado, p.total\nFROM pedidos p\nJOIN clientes c ON p.cliente_id = c.id;",
          validate: validateCreateViewReto2,
        },
        {
          id: 'create-view-reto-3',
          number: 3,
          title: 'Reto 3: Vista agregada v_ventas_categoria',
          description:
            'Creá v_ventas_categoria uniendo categorias y productos con GROUP BY c.id, c.nombre para mostrar categoria, COUNT(p.id) AS total_productos y SUM(p.stock) AS stock_total.',
          starterSql: '-- Encapsulá una consulta con GROUP BY\n',
          conceptualHint:
            'SELECT c.nombre AS categoria, COUNT(p.id) AS total_productos, SUM(p.stock) AS stock_total FROM categorias c JOIN productos p ON p.categoria_id = c.id GROUP BY c.id, c.nombre;',
          structureSkeleton:
            'CREATE VIEW v_ventas_categoria AS\nSELECT c.nombre AS categoria, COUNT(p.id) AS total_productos, SUM(p.stock) AS stock_total\nFROM categorias c\nJOIN productos p ON p.categoria_id = c.id\nGROUP BY c.id, c.nombre;',
          solutionSql:
            'CREATE VIEW v_ventas_categoria AS\nSELECT c.nombre AS categoria, COUNT(p.id) AS total_productos, SUM(p.stock) AS stock_total\nFROM categorias c\nJOIN productos p ON p.categoria_id = c.id\nGROUP BY c.id, c.nombre;',
          validate: validateCreateViewReto3,
        },
      ],
    },
  },
  {
    key: 'updatable',
    path: '/campus/leccion-12-2',
    aliasPath: '/leccion-12-2',
    code: '12.2',
    title: 'Lección 12.2 · Vistas actualizables',
    subtitle: 'Cuándo permiten INSERT/UPDATE/DELETE, CHECK OPTION e IS_UPDATABLE',
    headerBadge: 'Vistas · Lección 12.2',
    config: {
      lessonHeaderLabel: 'Lección 12.2 · Vistas actualizables',
      moduleSubtitle: 'Vistas en MySQL',
      completedTitle: 'Lección 12.2 completada',
      allowDml: true,
      defaultQuery:
        '-- Probá qué vistas aceptan cambios y cuáles no\n',
      stepShortLabels: [
        'Requisitos',
        'No actualizables',
        'CHECK OPTION',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_12_2_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_12_2_completed',
      nextLesson: {
        label: 'Ir a Lección 12.3 · Algoritmos de procesamiento',
        to: '/campus/leccion-12-3',
      },
      sections: [
        {
          id: 'updatable-req',
          number: '01',
          title: 'Requisitos para que una vista sea actualizable',
          summary:
            'Si existe una relación 1 a 1 entre cada fila de la vista y una fila de la tabla base, podés ejecutar INSERT, UPDATE y DELETE sobre ella.',
          paragraphs: [
            'Una vista NO es actualizable si usa: funciones de agregación (COUNT, SUM, AVG, MIN, MAX), DISTINCT, GROUP BY, HAVING, UNION, subconsultas en SELECT o ALGORITHM = TEMPTABLE.',
            'En cambio, una vista simple sobre una sola tabla (incluso con WHERE) SÍ es actualizable y cada cambio impacta directamente en la tabla subyacente.',
          ],
          examples: [
            {
              label: 'UPDATE sobre vista actualizable',
              sql: 'CREATE VIEW v_productos_electronicos AS\nSELECT id, nombre, precio, stock, categoria_id\nFROM productos\nWHERE categoria_id = 6;\n\nUPDATE v_productos_electronicos\nSET stock = 55\nWHERE id = 1;\n\nSELECT id, nombre, stock FROM productos WHERE id = 1;',
            },
          ],
        },
        {
          id: 'updatable-no',
          number: '02',
          title: 'Vistas no actualizables y diccionario de datos',
          summary:
            'Podés consultar information_schema.VIEWS para comprobar qué vistas tienen IS_UPDATABLE = YES o NO.',
          paragraphs: [
            'Cuando intentás modificar una vista con GROUP BY, agregados o DISTINCT, MySQL devuelve ERROR 1288 (The target table ... is not updatable).',
            'Nota sobre JOIN: en MySQL algunas vistas con JOIN simple permiten UPDATE sobre columnas de una sola tabla a la vez, pero nunca DELETE ni INSERT. En este simulador tratamos las vistas con JOIN como no actualizables (IS_UPDATABLE = NO) para que el criterio sea claro y consistente.',
          ],
          examples: [
            {
              label: 'Comparar IS_UPDATABLE en information_schema.VIEWS',
              sql: "CREATE VIEW v_productos_simple AS\nSELECT id, nombre, precio FROM productos;\n\nCREATE VIEW v_stats_categoria AS\nSELECT categoria_id, COUNT(*) AS total\nFROM productos\nGROUP BY categoria_id;\n\nSELECT TABLE_NAME, IS_UPDATABLE\nFROM information_schema.VIEWS\nWHERE TABLE_SCHEMA = 'tienda_mysql';",
            },
          ],
        },
        {
          id: 'updatable-check',
          number: '03',
          title: 'Proteger el filtro con WITH CHECK OPTION',
          summary:
            'WITH CHECK OPTION impide insertar o actualizar filas que dejarían de cumplir el WHERE de la vista.',
          paragraphs: [
            'Sin esta cláusula, podrías cambiar el precio de un producto desde una vista de productos caros (precio > 500) a 10 y la fila "desaparecería" de la vista. Con WITH CHECK OPTION, MySQL rechaza la operación con ERROR 1369.',
          ],
          examples: [
            {
              label: 'Vista protegida con WITH CHECK OPTION',
              sql: 'CREATE VIEW v_productos_premium AS\nSELECT id, nombre, precio, stock\nFROM productos\nWHERE precio >= 500\nWITH CHECK OPTION;\n\nSELECT * FROM v_productos_premium;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'updatable-reto-1',
          number: 1,
          title: 'Reto 1: Actualizar la tabla base desde una vista',
          description:
            'Creá v_productos_caros sobre productos (WHERE precio > 500) y actualizá el stock del producto id = 1 a un valor distinto de 45 usando UPDATE v_productos_caros.',
          starterSql:
            'CREATE VIEW v_productos_caros AS\nSELECT id, nombre, precio, stock\nFROM productos\nWHERE precio > 500;\n\n-- Ejecutá UPDATE sobre v_productos_caros\n',
          conceptualHint:
            'Usá UPDATE v_productos_caros SET stock = 60 WHERE id = 1;',
          structureSkeleton:
            'CREATE VIEW v_productos_caros AS\nSELECT id, nombre, precio, stock\nFROM productos\nWHERE precio > 500;\n\nUPDATE v_productos_caros\nSET stock = ___\nWHERE id = 1;',
          solutionSql:
            'CREATE VIEW v_productos_caros AS\nSELECT id, nombre, precio, stock\nFROM productos\nWHERE precio > 500;\n\nUPDATE v_productos_caros\nSET stock = 60\nWHERE id = 1;',
          validate: validateUpdatableReto1,
        },
        {
          id: 'updatable-reto-2',
          number: 2,
          title: 'Reto 2: Consultar IS_UPDATABLE',
          description:
            "Con ambas vistas creadas, consultá TABLE_NAME e IS_UPDATABLE desde information_schema.VIEWS WHERE TABLE_SCHEMA = 'tienda_mysql'.",
          starterSql:
            'CREATE VIEW v_productos_simple AS\nSELECT id, nombre, precio, stock FROM productos;\n\nCREATE VIEW v_stats_categoria AS\nSELECT categoria_id, COUNT(*) AS total FROM productos GROUP BY categoria_id;\n\n-- Consultá information_schema.VIEWS\n',
          conceptualHint:
            "SELECT TABLE_NAME, IS_UPDATABLE FROM information_schema.VIEWS WHERE TABLE_SCHEMA = 'tienda_mysql';",
          structureSkeleton:
            "CREATE VIEW v_productos_simple AS\nSELECT id, nombre, precio, stock FROM productos;\n\nCREATE VIEW v_stats_categoria AS\nSELECT categoria_id, COUNT(*) AS total FROM productos GROUP BY categoria_id;\n\nSELECT TABLE_NAME, ___\nFROM information_schema.VIEWS\nWHERE TABLE_SCHEMA = 'tienda_mysql';",
          solutionSql:
            "CREATE VIEW v_productos_simple AS\nSELECT id, nombre, precio, stock FROM productos;\n\nCREATE VIEW v_stats_categoria AS\nSELECT categoria_id, COUNT(*) AS total FROM productos GROUP BY categoria_id;\n\nSELECT TABLE_NAME, IS_UPDATABLE\nFROM information_schema.VIEWS\nWHERE TABLE_SCHEMA = 'tienda_mysql';",
          validate: validateUpdatableReto2,
        },
        {
          id: 'updatable-reto-3',
          number: 3,
          title: 'Reto 3: Proteger con WITH CHECK OPTION',
          description:
            'Creá la vista v_stock_alto con id, nombre y stock de productos donde stock >= 20, agregando WITH CHECK OPTION.',
          starterSql: '-- Incluí WITH CHECK OPTION al final\n',
          conceptualHint:
            'CREATE VIEW v_stock_alto AS SELECT id, nombre, stock FROM productos WHERE stock >= 20 WITH CHECK OPTION;',
          structureSkeleton:
            'CREATE VIEW v_stock_alto AS\nSELECT id, nombre, stock\nFROM productos\nWHERE stock >= 20\nWITH ___;',
          solutionSql:
            'CREATE VIEW v_stock_alto AS\nSELECT id, nombre, stock\nFROM productos\nWHERE stock >= 20\nWITH CHECK OPTION;',
          validate: validateUpdatableReto3,
        },
      ],
    },
  },
  {
    key: 'algorithms',
    path: '/campus/leccion-12-3',
    aliasPath: '/leccion-12-3',
    code: '12.3',
    title: 'Lección 12.3 · Algoritmos de procesamiento',
    subtitle: 'MERGE, TEMPTABLE, UNDEFINED e impacto en EXPLAIN',
    headerBadge: 'Vistas · Lección 12.3',
    config: {
      lessonHeaderLabel: 'Lección 12.3 · Algoritmos de procesamiento',
      moduleSubtitle: 'Vistas en MySQL',
      completedTitle: 'Lección 12.3 completada',
      allowDml: true,
      defaultQuery:
        '-- Probá CREATE ALGORITHM = MERGE / TEMPTABLE y EXPLAIN\n',
      stepShortLabels: [
        'MERGE vs TEMPTABLE',
        'Cuándo fuerza TEMP',
        'EXPLAIN y tips',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_12_3_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_12_3_completed',
      nextLesson: {
        label: 'Ir a Lección 12.4 · ALTER VIEW',
        to: '/campus/leccion-12-4',
      },
      sections: [
        {
          id: 'alg-tipos',
          number: '01',
          title: 'Los tres algoritmos de MySQL',
          summary:
            'MySQL resuelve una vista con MERGE (fusiona la consulta), TEMPTABLE (materializa una tabla temporal) o UNDEFINED (decide automáticamente).',
          paragraphs: [
            'MERGE: reemplaza el nombre de la vista por su consulta dentro de tu SELECT externo. Es más rápido, aprovecha índices de la tabla base y permite vistas actualizables.',
            'TEMPTABLE: ejecuta primero la vista, guarda el resultado en una tabla temporal interna y después aplica tu WHERE/ORDER BY externo. Hace que la vista NO sea actualizable.',
            'UNDEFINED (por defecto): MySQL intenta usar MERGE cuando es posible y recurre a TEMPTABLE cuando no lo es.',
          ],
          examples: [
            {
              label: 'Crear vistas con MERGE y TEMPTABLE',
              sql: "CREATE ALGORITHM = MERGE VIEW v_productos_merge AS\nSELECT id, nombre, precio FROM productos WHERE precio > 100;\n\nCREATE ALGORITHM = TEMPTABLE VIEW v_productos_temp AS\nSELECT id, nombre, precio FROM productos WHERE precio > 100;\n\nSELECT TABLE_NAME, ALGORITHM, IS_UPDATABLE\nFROM information_schema.VIEWS\nWHERE TABLE_SCHEMA = 'tienda_mysql';",
            },
          ],
        },
        {
          id: 'alg-forzado',
          number: '02',
          title: 'Cuándo MySQL fuerza TEMPTABLE',
          summary:
            'Aunque no lo pidas, ciertas cláusulas impiden fusionar la vista y obligan a usar tabla temporal.',
          paragraphs: [
            'MySQL requiere TEMPTABLE cuando la vista usa funciones de agregación (SUM, COUNT, AVG, MIN, MAX), DISTINCT, GROUP BY, HAVING, UNION, LIMIT o subconsultas en la lista SELECT.',
          ],
          examples: [
            {
              label: 'Vista agregada materializada en EXPLAIN',
              sql: 'CREATE VIEW v_conteo_categoria AS\nSELECT categoria_id, COUNT(*) AS total\nFROM productos\nGROUP BY categoria_id;\n\nEXPLAIN SELECT * FROM v_conteo_categoria;',
            },
          ],
        },
        {
          id: 'alg-explain',
          number: '03',
          title: 'Verificar el plan con EXPLAIN y recomendaciones',
          summary:
            'Con EXPLAIN podés ver si MySQL fusiona (SIMPLE) o crea una tabla derivada (PRIMARY + DERIVED).',
          paragraphs: [
            'Recomendación práctica: en la mayoría de los casos dejá UNDEFINED (el valor por defecto). Forzá MERGE solo cuando necesites confirmar que una vista se pueda actualizar o indexar; usá TEMPTABLE cuando quieras liberar bloqueos rápido o evitar recalcular una subconsulta costosa.',
          ],
          examples: [
            {
              label: 'Comparar EXPLAIN de MERGE vs TEMPTABLE',
              sql: 'CREATE ALGORITHM = MERGE VIEW v_prod_merge AS\nSELECT id, nombre, precio FROM productos WHERE precio > 100;\n\nEXPLAIN SELECT * FROM v_prod_merge WHERE precio > 500;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'alg-reto-1',
          number: 1,
          title: 'Reto 1: Crear vista con ALGORITHM = MERGE',
          description:
            'Creá la vista v_productos_merge especificando ALGORITHM = MERGE con id, nombre y precio de productos donde precio > 100.',
          starterSql: '-- Incluí ALGORITHM = MERGE\n',
          conceptualHint:
            'CREATE ALGORITHM = MERGE VIEW v_productos_merge AS SELECT id, nombre, precio FROM productos WHERE precio > 100;',
          structureSkeleton:
            'CREATE ALGORITHM = ___ VIEW v_productos_merge AS\nSELECT id, nombre, precio\nFROM productos\nWHERE precio > 100;',
          solutionSql:
            'CREATE ALGORITHM = MERGE VIEW v_productos_merge AS\nSELECT id, nombre, precio\nFROM productos\nWHERE precio > 100;',
          validate: validateAlgorithmsReto1,
        },
        {
          id: 'alg-reto-2',
          number: 2,
          title: 'Reto 2: Crear vista con ALGORITHM = TEMPTABLE',
          description:
            'Creá v_resumen_temp usando ALGORITHM = TEMPTABLE para contar productos por categoria_id.',
          starterSql: '-- Incluí ALGORITHM = TEMPTABLE\n',
          conceptualHint:
            'CREATE ALGORITHM = TEMPTABLE VIEW v_resumen_temp AS SELECT categoria_id, COUNT(*) AS total FROM productos GROUP BY categoria_id;',
          structureSkeleton:
            'CREATE ALGORITHM = ___ VIEW v_resumen_temp AS\nSELECT categoria_id, COUNT(*) AS total\nFROM productos\nGROUP BY categoria_id;',
          solutionSql:
            'CREATE ALGORITHM = TEMPTABLE VIEW v_resumen_temp AS\nSELECT categoria_id, COUNT(*) AS total\nFROM productos\nGROUP BY categoria_id;',
          validate: validateAlgorithmsReto2,
        },
        {
          id: 'alg-reto-3',
          number: 3,
          title: 'Reto 3: Inspeccionar con EXPLAIN',
          description:
            'Creá v_productos_merge con ALGORITHM = MERGE y ejecutá EXPLAIN SELECT * FROM v_productos_merge; para comprobar select_type = SIMPLE.',
          starterSql:
            'CREATE ALGORITHM = MERGE VIEW v_productos_merge AS\nSELECT id, nombre, precio FROM productos WHERE precio > 100;\n\n-- Ejecutá EXPLAIN\n',
          conceptualHint:
            'Agregá EXPLAIN SELECT * FROM v_productos_merge;',
          structureSkeleton:
            'CREATE ALGORITHM = MERGE VIEW v_productos_merge AS\nSELECT id, nombre, precio FROM productos WHERE precio > 100;\n\nEXPLAIN SELECT * FROM ___;',
          solutionSql:
            'CREATE ALGORITHM = MERGE VIEW v_productos_merge AS\nSELECT id, nombre, precio FROM productos WHERE precio > 100;\n\nEXPLAIN SELECT * FROM v_productos_merge;',
          validate: validateAlgorithmsReto3,
        },
      ],
    },
  },
  {
    key: 'alter-view',
    path: '/campus/leccion-12-4',
    aliasPath: '/leccion-12-4',
    code: '12.4',
    title: 'Lección 12.4 · ALTER VIEW',
    subtitle: 'ALTER VIEW vs CREATE OR REPLACE VIEW, opciones y SHOW CREATE VIEW',
    headerBadge: 'Vistas · Lección 12.4',
    config: {
      lessonHeaderLabel: 'Lección 12.4 · ALTER VIEW',
      moduleSubtitle: 'Vistas en MySQL',
      completedTitle: 'Lección 12.4 completada',
      allowDml: true,
      defaultQuery:
        '-- Modificá vistas existentes sin perder sus permisos\n',
      stepShortLabels: [
        'ALTER VIEW',
        'CREATE OR REPLACE',
        'Opciones e inspección',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_12_4_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_12_4_completed',
      nextLesson: {
        label: 'Ir a Lección 12.5 · RENAME VIEW',
        to: '/campus/leccion-12-5',
      },
      sections: [
        {
          id: 'alter-view-basico',
          number: '01',
          title: 'Modificar una vista existente con ALTER VIEW',
          summary:
            'ALTER VIEW reemplaza la consulta y las opciones de una vista que ya existe, preservando los permisos otorgados.',
          paragraphs: [
            'A diferencia de borrar y volver a crear la vista con DROP + CREATE, ALTER VIEW conserva los privilegios GRANT asociados al objeto. Si la vista todavía no existe, devuelve ERROR 1146.',
          ],
          examples: [
            {
              label: 'Agregar una columna con ALTER VIEW',
              sql: 'CREATE VIEW v_productos_activos AS\nSELECT id, nombre, precio FROM productos;\n\nALTER VIEW v_productos_activos AS\nSELECT id, nombre, precio, stock FROM productos;\n\nSELECT * FROM v_productos_activos LIMIT 5;',
            },
          ],
        },
        {
          id: 'alter-view-replace',
          number: '02',
          title: 'ALTER VIEW vs CREATE OR REPLACE VIEW',
          summary:
            'CREATE OR REPLACE VIEW es idempotente: crea la vista si no existe y la actualiza si ya existe.',
          paragraphs: [
            'Por eso es el patrón favorito en scripts de despliegue y migraciones: podés ejecutarlo una y otra vez sin recibir error si la vista ya estaba creada o si el entorno es nuevo.',
          ],
          examples: [
            {
              label: 'Definición idempotente con CREATE OR REPLACE VIEW',
              sql: 'CREATE OR REPLACE VIEW v_productos_activos AS\nSELECT id, nombre, precio, stock\nFROM productos\nWHERE precio > 200;\n\nSELECT * FROM v_productos_activos;',
            },
          ],
        },
        {
          id: 'alter-view-opciones',
          number: '03',
          title: 'Cambiar ALGORITHM y WITH CHECK OPTION',
          summary:
            'También podés actualizar el algoritmo y la validación CHECK OPTION y verificar el resultado con SHOW CREATE VIEW.',
          paragraphs: [
            'Antes de alterar una vista en producción, es buena práctica correr SHOW CREATE VIEW para guardar una copia exacta de su definición anterior.',
          ],
          examples: [
            {
              label: 'Activar CHECK OPTION y revisar el DDL',
              sql: 'CREATE VIEW v_productos_activos AS\nSELECT id, nombre, precio FROM productos;\n\nALTER ALGORITHM = MERGE VIEW v_productos_activos AS\nSELECT id, nombre, precio FROM productos WHERE precio > 100\nWITH CHECK OPTION;\n\nSHOW CREATE VIEW v_productos_activos;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'alter-view-reto-1',
          number: 1,
          title: 'Reto 1: Agregar stock con ALTER VIEW',
          description:
            'Partiendo de v_productos_activos (id, nombre, precio), modificala con ALTER VIEW para incluir también la columna stock.',
          starterSql:
            'CREATE VIEW v_productos_activos AS\nSELECT id, nombre, precio FROM productos;\n\n-- Modificá la vista con ALTER VIEW\n',
          conceptualHint:
            'ALTER VIEW v_productos_activos AS SELECT id, nombre, precio, stock FROM productos;',
          structureSkeleton:
            'CREATE VIEW v_productos_activos AS\nSELECT id, nombre, precio FROM productos;\n\nALTER VIEW v_productos_activos AS\nSELECT id, nombre, precio, ___ FROM productos;',
          solutionSql:
            'CREATE VIEW v_productos_activos AS\nSELECT id, nombre, precio FROM productos;\n\nALTER VIEW v_productos_activos AS\nSELECT id, nombre, precio, stock FROM productos;',
          validate: validateAlterViewReto1,
        },
        {
          id: 'alter-view-reto-2',
          number: 2,
          title: 'Reto 2: Usar CREATE OR REPLACE VIEW',
          description:
            'Usá CREATE OR REPLACE VIEW v_productos_activos para mostrar id, nombre y precio solo de productos con precio > 200.',
          starterSql: '-- Creá o reemplazá la vista de forma idempotente\n',
          conceptualHint:
            'CREATE OR REPLACE VIEW v_productos_activos AS SELECT id, nombre, precio FROM productos WHERE precio > 200;',
          structureSkeleton:
            'CREATE OR REPLACE VIEW v_productos_activos AS\nSELECT id, nombre, precio\nFROM productos\nWHERE precio > ___;',
          solutionSql:
            'CREATE OR REPLACE VIEW v_productos_activos AS\nSELECT id, nombre, precio\nFROM productos\nWHERE precio > 200;',
          validate: validateAlterViewReto2,
        },
        {
          id: 'alter-view-reto-3',
          number: 3,
          title: 'Reto 3: Activar CHECK OPTION e inspeccionar',
          description:
            'Modificá v_productos_activos con ALTER VIEW agregando WHERE precio > 100 WITH CHECK OPTION, y verificá su definición con SHOW CREATE VIEW v_productos_activos;.',
          starterSql:
            'CREATE VIEW v_productos_activos AS\nSELECT id, nombre, precio FROM productos;\n\n-- Alterá la vista con WITH CHECK OPTION y revisá SHOW CREATE VIEW\n',
          conceptualHint:
            'Ejecutá ALTER VIEW ... WITH CHECK OPTION; y luego SHOW CREATE VIEW v_productos_activos;',
          structureSkeleton:
            'CREATE VIEW v_productos_activos AS\nSELECT id, nombre, precio FROM productos;\n\nALTER VIEW v_productos_activos AS\nSELECT id, nombre, precio FROM productos WHERE precio > 100\nWITH CHECK OPTION;\n\nSHOW CREATE VIEW ___;',
          solutionSql:
            'CREATE VIEW v_productos_activos AS\nSELECT id, nombre, precio FROM productos;\n\nALTER VIEW v_productos_activos AS\nSELECT id, nombre, precio FROM productos WHERE precio > 100\nWITH CHECK OPTION;\n\nSHOW CREATE VIEW v_productos_activos;',
          validate: validateAlterViewReto3,
        },
      ],
    },
  },
  {
    key: 'rename-view',
    path: '/campus/leccion-12-5',
    aliasPath: '/leccion-12-5',
    code: '12.5',
    title: 'Lección 12.5 · RENAME VIEW',
    subtitle: 'Renombrado con RENAME TABLE, operación atómica y alternativa CREATE + DROP',
    headerBadge: 'Vistas · Lección 12.5',
    config: {
      lessonHeaderLabel: 'Lección 12.5 · RENAME VIEW',
      moduleSubtitle: 'Vistas en MySQL',
      completedTitle: 'Lección 12.5 completada',
      allowDml: true,
      defaultQuery:
        '-- En MySQL las vistas se renombren con RENAME TABLE\n',
      stepShortLabels: [
        'RENAME TABLE',
        'Renombrado múltiple',
        'Alternativa y riesgos',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_12_5_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_12_5_completed',
      nextLesson: {
        label: 'Ir a Lección 12.6 · DROP VIEW',
        to: '/campus/leccion-12-6',
      },
      sections: [
        {
          id: 'rename-view-comando',
          number: '01',
          title: 'No existe RENAME VIEW: usá RENAME TABLE',
          summary:
            'En MySQL no existe el comando RENAME VIEW; para renombrar una vista se usa RENAME TABLE nombre_viejo TO nombre_nuevo.',
          paragraphs: [
            'MySQL trata tablas y vistas en el mismo espacio de nombres dentro de una base de datos, por eso RENAME TABLE funciona exactamente igual sobre vistas y preserva su definición.',
          ],
          examples: [
            {
              label: 'Renombrar una vista individual',
              sql: "CREATE VIEW v_productos_old AS\nSELECT id, nombre, precio FROM productos;\n\nRENAME TABLE v_productos_old TO v_catalogo_nuevo;\n\nSHOW FULL TABLES WHERE Table_type = 'VIEW';",
            },
          ],
        },
        {
          id: 'rename-view-atomico',
          number: '02',
          title: 'Renombrado múltiple atómico',
          summary:
            'Podés renombrar o intercambiar varias vistas en una sola sentencia RENAME TABLE separadas por coma.',
          paragraphs: [
            'La operación es atómica: o se aplican todos los renombrados juntos, o ninguno. Esto es ideal para despliegues sin interrupciones (por ejemplo intercambiar v_reporte por v_reporte_nuevo).',
          ],
          examples: [
            {
              label: 'Renombrar dos vistas atómicamente',
              sql: "CREATE VIEW v_temp_a AS SELECT id, nombre FROM productos;\nCREATE VIEW v_temp_b AS SELECT id, nombre FROM categorias;\n\nRENAME TABLE v_temp_a TO v_prod_ok, v_temp_b TO v_cat_ok;\n\nSHOW FULL TABLES WHERE Table_type = 'VIEW';",
            },
          ],
        },
        {
          id: 'rename-view-alternativa',
          number: '03',
          title: 'Alternativa CREATE + DROP y cuidados',
          summary:
            'También podés crear una vista con el nuevo nombre y eliminar la anterior, pero revisá permisos y vistas dependientes.',
          paragraphs: [
            'Recordá dos precauciones clave: 1) RENAME TABLE no actualiza otras vistas ni consultas de la aplicación que referencien al nombre viejo (quedaran rotas hasta actualizarlas). 2) Si elegís CREATE VIEW + DROP VIEW, acordate de volver a asignar los permisos GRANT.',
          ],
          examples: [
            {
              label: 'Alternativa CREATE VIEW + DROP VIEW',
              sql: "CREATE VIEW v_cli_old AS SELECT id, nombre, email FROM clientes;\n\nCREATE VIEW v_clientes_email AS SELECT id, nombre, email FROM clientes;\nDROP VIEW v_cli_old;\n\nSHOW FULL TABLES WHERE Table_type = 'VIEW';",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'rename-view-reto-1',
          number: 1,
          title: 'Reto 1: Renombrar con RENAME TABLE',
          description:
            'Creá v_productos_old y renombrala a v_catalogo_nuevo usando RENAME TABLE.',
          starterSql:
            'CREATE VIEW v_productos_old AS\nSELECT id, nombre, precio FROM productos;\n\n-- Renombrala a v_catalogo_nuevo\n',
          conceptualHint:
            'RENAME TABLE v_productos_old TO v_catalogo_nuevo;',
          structureSkeleton:
            'CREATE VIEW v_productos_old AS\nSELECT id, nombre, precio FROM productos;\n\nRENAME TABLE ___ TO ___;',
          solutionSql:
            'CREATE VIEW v_productos_old AS\nSELECT id, nombre, precio FROM productos;\n\nRENAME TABLE v_productos_old TO v_catalogo_nuevo;',
          validate: validateRenameViewReto1,
        },
        {
          id: 'rename-view-reto-2',
          number: 2,
          title: 'Reto 2: Renombrado múltiple atómico',
          description:
            'Renombrá v_temp_a a v_prod_ok y v_temp_b a v_cat_ok en una única sentencia RENAME TABLE.',
          starterSql:
            'CREATE VIEW v_temp_a AS SELECT id, nombre FROM productos;\nCREATE VIEW v_temp_b AS SELECT id, nombre FROM categorias;\n\n-- Renombrá ambas en la misma sentencia\n',
          conceptualHint:
            'RENAME TABLE v_temp_a TO v_prod_ok, v_temp_b TO v_cat_ok;',
          structureSkeleton:
            'CREATE VIEW v_temp_a AS SELECT id, nombre FROM productos;\nCREATE VIEW v_temp_b AS SELECT id, nombre FROM categorias;\n\nRENAME TABLE v_temp_a TO ___, v_temp_b TO ___;',
          solutionSql:
            'CREATE VIEW v_temp_a AS SELECT id, nombre FROM productos;\nCREATE VIEW v_temp_b AS SELECT id, nombre FROM categorias;\n\nRENAME TABLE v_temp_a TO v_prod_ok, v_temp_b TO v_cat_ok;',
          validate: validateRenameViewReto2,
        },
        {
          id: 'rename-view-reto-3',
          number: 3,
          title: 'Reto 3: Alternativa CREATE VIEW + DROP VIEW',
          description:
            'Creá v_clientes_email con id, nombre y email de clientes, y eliminá v_cli_old con DROP VIEW.',
          starterSql:
            'CREATE VIEW v_cli_old AS SELECT id, nombre, email FROM clientes;\n\n-- Creá v_clientes_email y eliminá v_cli_old\n',
          conceptualHint:
            'CREATE VIEW v_clientes_email AS SELECT id, nombre, email FROM clientes; DROP VIEW v_cli_old;',
          structureSkeleton:
            'CREATE VIEW v_cli_old AS SELECT id, nombre, email FROM clientes;\n\nCREATE VIEW v_clientes_email AS SELECT id, nombre, email FROM clientes;\nDROP VIEW ___;',
          solutionSql:
            'CREATE VIEW v_cli_old AS SELECT id, nombre, email FROM clientes;\n\nCREATE VIEW v_clientes_email AS SELECT id, nombre, email FROM clientes;\nDROP VIEW v_cli_old;',
          validate: validateRenameViewReto3,
        },
      ],
    },
  },
  {
    key: 'drop-view',
    path: '/campus/leccion-12-6',
    aliasPath: '/leccion-12-6',
    code: '12.6',
    title: 'Lección 12.6 · DROP VIEW',
    subtitle: 'IF EXISTS, Note 1051, vistas dependientes y DROP VIEW vs DROP TABLE',
    headerBadge: 'Vistas · Lección 12.6',
    config: {
      lessonHeaderLabel: 'Lección 12.6 · DROP VIEW',
      moduleSubtitle: 'Vistas en MySQL',
      completedTitle: '¡Módulo de Vistas completado!',
      allowDml: true,
      defaultQuery:
        '-- Eliminá vistas de forma segura sin afectar las tablas base\n',
      stepShortLabels: [
        'DROP VIEW e IF EXISTS',
        'Dependencias',
        'VIEW vs TABLE',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_12_6_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_12_6_completed',
      nextLesson: {
        label: 'Ir a Lección 13.0 · Introducción a procedimientos',
        to: '/campus/leccion-13-0',
      },
      sections: [
        {
          id: 'drop-view-basico',
          number: '01',
          title: 'Sintaxis, IF EXISTS y SHOW WARNINGS',
          summary:
            'DROP VIEW elimina la definición de la vista (nunca borra los datos de las tablas reales). Con IF EXISTS evitás errores si no existe.',
          paragraphs: [
            'Podés eliminar varias vistas en una sola sentencia separándolas con comas.',
            'Si usás DROP VIEW IF EXISTS sobre una vista inexistente, MySQL no detiene el script: registra una nota informativa con código 1051 que podés ver con SHOW WARNINGS.',
          ],
          examples: [
            {
              label: 'Eliminar múltiples vistas y probar IF EXISTS',
              sql: 'CREATE VIEW v_temp_1 AS SELECT id FROM productos;\nCREATE VIEW v_temp_2 AS SELECT id FROM categorias;\n\nDROP VIEW IF EXISTS v_temp_1, v_temp_2, v_no_existe;\nSHOW WARNINGS;',
            },
          ],
        },
        {
          id: 'drop-view-deps',
          number: '02',
          title: 'Dependencias entre vistas',
          summary:
            'MySQL permite eliminar una vista base aunque otras vistas dependan de ella, dejándolas inválidas.',
          paragraphs: [
            'Si v_derivada consulta a v_base y borrás v_base, el comando DROP VIEW v_base funciona sin avisarte. Recién cuando alguien ejecute SELECT * FROM v_derivada, MySQL devolverá ERROR 1356 (references invalid table(s) or column(s)).',
          ],
          examples: [
            {
              label: 'Vista dependiente que queda rota (probá correr el SELECT final)',
              sql: 'CREATE VIEW v_base AS SELECT id, nombre, precio FROM productos;\nCREATE VIEW v_derivada AS SELECT nombre, precio FROM v_base WHERE precio > 500;\n\nDROP VIEW v_base;\n-- Esta línea ahora da ERROR 1356:\n-- SELECT * FROM v_derivada;\nSHOW FULL TABLES WHERE Table_type = \'VIEW\';',
            },
          ],
        },
        {
          id: 'drop-view-vs-table',
          number: '03',
          title: 'DROP VIEW vs DROP TABLE',
          summary:
            'DROP VIEW solo borra una consulta guardada; DROP TABLE elimina estructura y datos reales.',
          paragraphs: [
            'Antes de borrar una vista en producción, exportá su definición con SHOW CREATE VIEW para poder restaurarla si hace falta. Y si borrás la vista incorrecta, los datos en tus tablas siguen intactos.',
          ],
          examples: [
            {
              label: 'Verificar que productos sigue intacta tras DROP VIEW',
              sql: 'CREATE VIEW v_prueba AS SELECT id, nombre FROM productos;\nDROP VIEW v_prueba;\n\nSELECT COUNT(*) AS productos_intactos FROM productos;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'drop-view-reto-1',
          number: 1,
          title: 'Reto 1: Eliminar v_temporal de forma segura',
          description:
            'Creá v_temporal sobre productos y luego eliminala usando DROP VIEW IF EXISTS v_temporal;.',
          starterSql:
            'CREATE VIEW v_temporal AS SELECT id, nombre FROM productos;\n\n-- Eliminá v_temporal con IF EXISTS\n',
          conceptualHint: 'DROP VIEW IF EXISTS v_temporal;',
          structureSkeleton:
            'CREATE VIEW v_temporal AS SELECT id, nombre FROM productos;\n\nDROP VIEW IF EXISTS ___;',
          solutionSql:
            'CREATE VIEW v_temporal AS SELECT id, nombre FROM productos;\n\nDROP VIEW IF EXISTS v_temporal;',
          validate: validateDropViewReto1,
        },
        {
          id: 'drop-view-reto-2',
          number: 2,
          title: 'Reto 2: Eliminar varias vistas a la vez',
          description:
            'Creá v_uno y v_dos, y luego eliminalas juntas en un único DROP VIEW IF EXISTS v_uno, v_dos;.',
          starterSql:
            'CREATE VIEW v_uno AS SELECT id FROM productos;\nCREATE VIEW v_dos AS SELECT id FROM categorias;\n\n-- Eliminalas en una sola sentencia\n',
          conceptualHint: 'DROP VIEW IF EXISTS v_uno, v_dos;',
          structureSkeleton:
            'CREATE VIEW v_uno AS SELECT id FROM productos;\nCREATE VIEW v_dos AS SELECT id FROM categorias;\n\nDROP VIEW IF EXISTS ___, ___;',
          solutionSql:
            'CREATE VIEW v_uno AS SELECT id FROM productos;\nCREATE VIEW v_dos AS SELECT id FROM categorias;\n\nDROP VIEW IF EXISTS v_uno, v_dos;',
          validate: validateDropViewReto2,
        },
        {
          id: 'drop-view-reto-3',
          number: 3,
          title: 'Reto 3: Observar la Note 1051',
          description:
            'Ejecutá DROP VIEW IF EXISTS v_no_existe; seguido de SHOW WARNINGS; para inspeccionar la nota generada.',
          starterSql: '-- Usá DROP VIEW IF EXISTS y SHOW WARNINGS\n',
          conceptualHint:
            'DROP VIEW IF EXISTS v_no_existe;\nSHOW WARNINGS;',
          structureSkeleton:
            'DROP VIEW IF EXISTS v_no_existe;\nSHOW ___;',
          solutionSql:
            'DROP VIEW IF EXISTS v_no_existe;\nSHOW WARNINGS;',
          validate: validateDropViewReto3,
        },
      ],
    },
  },
];

export function getViewsLesson(key: ViewsLessonKey): ViewsLessonMeta {
  return VIEWS_LESSONS.find((l) => l.key === key) ?? VIEWS_LESSONS[0];
}
